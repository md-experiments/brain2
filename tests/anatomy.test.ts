/**
 * Checks that every cortical region definition actually lands where the
 * literature says it should on the fsaverage template.
 */
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { REGIONS } from '../src/data/regions'
import type { Hemi } from '../src/data/types'
import { decodeAll, type BrainManifest } from '../src/engine/brainData'
import { buildAdjacency, computeCortexFields } from '../src/engine/regionFields'

const manifest: BrainManifest = JSON.parse(readFileSync('public/data/brain.json', 'utf8'))
const raw = gunzipSync(readFileSync('public/data/brain.bin.gz'))
const buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)
const meshes = decodeAll(buf, manifest)
const cortex = { L: meshes.find((m) => m.spec.id === 'cortex_L')!, R: meshes.find((m) => m.spec.id === 'cortex_R')! }
const adj = buildAdjacency(cortex.L.index, cortex.L.spec.vertexCount)
const fields = {
  L: computeCortexFields(cortex.L, 'L', manifest.labelNames, adj),
  R: computeCortexFields(cortex.R, 'R', manifest.labelNames, adj),
}

describe('brain geometry', () => {
  it('decodes to the expected sizes', () => {
    expect(cortex.L.spec.vertexCount).toBe(40962)
    expect(cortex.L.index.length).toBe(81920 * 3)
    for (const m of meshes) {
      expect(m.position.length).toBe(m.spec.vertexCount * 3)
      let max = 0
      for (const i of m.index) if (i > max) max = i
      expect(max).toBeLessThan(m.spec.vertexCount)
    }
  })

  it('left hemisphere lies left of the midline and right on the right', () => {
    const meanX = (p: Float32Array) => {
      let s = 0
      for (let i = 0; i < p.length; i += 3) s += p[i]
      return s / (p.length / 3)
    }
    expect(meanX(cortex.L.position)).toBeLessThan(-20)
    expect(meanX(cortex.R.position)).toBeGreaterThan(20)
  })

  it('contains all deep structures referenced by regions', () => {
    const have = new Set(meshes.map((m) => m.spec.structure))
    for (const r of REGIONS) if (r.loc.kind === 'sub') for (const s of r.loc.structures) expect(have.has(s), s).toBe(true)
  })
})

describe('region placement', () => {
  for (const r of REGIONS) {
    if (r.loc.kind !== 'cortex') continue
    const loc = r.loc
    it(`${r.id} covers cortex`, () => {
      const cov = (fields.L.coverage.get(r.id) ?? 0) + (fields.R.coverage.get(r.id) ?? 0)
      expect(cov, `${r.id} coverage`).toBeGreaterThan(15)
    })
    if (!loc.focus) continue
    for (const h of Object.keys(loc.focus) as Hemi[]) {
      it(`${r.id} (${h}) peaks within 12 mm of its literature coordinate`, () => {
        const a = fields[h].anchors.get(r.id)
        expect(a, `${r.id} ${h} anchor`).toBeDefined()
        const P = cortex[h].position
        const f = loc.focus![h]!
        const d = Math.hypot(P[a!.vertex * 3] - f[0], P[a!.vertex * 3 + 1] - f[1], P[a!.vertex * 3 + 2] - f[2])
        expect(d, `${r.id} ${h}: ${d.toFixed(1)} mm`).toBeLessThan(12)
      })
    }
  }
})
