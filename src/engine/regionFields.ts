/**
 * Map functional regions onto the cortical mesh.
 *
 * Each cortical region is the union of its atlas parcels (Desikan-Killiany
 * and/or FreeSurfer Brodmann labels), optionally weighted by a Gaussian
 * blob around a literature peak coordinate — which gives activations the
 * look of an fMRI cluster rather than a flat-filled parcel.
 *
 * The result is packed into 4 (region, weight) slots per vertex so the GPU
 * can combine live region levels without re-uploading geometry each frame.
 */
import type { DecodedMesh } from './brainData'
import { REGIONS } from '../data/regions'
import type { Hemi } from '../data/types'

export const SLOTS = 4
/** Region index meaning "no region" (its level is always 0). */
export const NO_REGION = 63

export interface Adjacency {
  offsets: Uint32Array
  neighbors: Uint32Array
}

export function buildAdjacency(index: Uint32Array, nVerts: number): Adjacency {
  const sets: Set<number>[] = Array.from({ length: nVerts }, () => new Set<number>())
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    sets[a].add(b); sets[a].add(c)
    sets[b].add(a); sets[b].add(c)
    sets[c].add(a); sets[c].add(b)
  }
  const offsets = new Uint32Array(nVerts + 1)
  for (let v = 0; v < nVerts; v++) offsets[v + 1] = offsets[v] + sets[v].size
  const neighbors = new Uint32Array(offsets[nVerts])
  for (let v = 0; v < nVerts; v++) {
    let k = offsets[v]
    for (const n of sets[v]) neighbors[k++] = n
  }
  return { offsets, neighbors }
}

/** In-place neighbourhood averaging (softens parcel borders). */
function smooth(w: Float32Array, adj: Adjacency, passes: number) {
  const tmp = new Float32Array(w.length)
  for (let p = 0; p < passes; p++) {
    for (let v = 0; v < w.length; v++) {
      const o0 = adj.offsets[v], o1 = adj.offsets[v + 1]
      let s = w[v]
      for (let k = o0; k < o1; k++) s += w[adj.neighbors[k]]
      tmp[v] = s / (o1 - o0 + 1)
    }
    w.set(tmp)
  }
}

export interface RegionAnchor {
  hemi: Hemi
  vertex: number
  /** Peak weight in this hemisphere (after lateralisation). */
  weight: number
}

export interface CortexFields {
  slotIdx: Float32Array
  slotW: Float32Array
  /** Vertex count per region (weight > 0.25), for diagnostics. */
  coverage: Map<string, number>
  anchors: Map<string, RegionAnchor>
  /** Raw per-region weights for hit-testing (sparse: only non-zero vertices). */
  sparse: Map<number, { verts: Uint32Array; w: Float32Array }>
}

export function computeCortexFields(
  mesh: DecodedMesh,
  hemi: Hemi,
  labelNames: { aparc: string[]; ba: string[] },
  adj: Adjacency,
): CortexFields {
  const n = mesh.spec.vertexCount
  const P = mesh.position
  const aparc = mesh.aparc!
  const ba = mesh.ba!
  const slotIdx = new Float32Array(n * SLOTS).fill(NO_REGION)
  const slotW = new Float32Array(n * SLOTS)
  const coverage = new Map<string, number>()
  const anchors = new Map<string, RegionAnchor>()
  const sparse = new Map<number, { verts: Uint32Array; w: Float32Array }>()

  REGIONS.forEach((region, ri) => {
    const loc = region.loc
    if (loc.kind !== 'cortex') return
    const lat = loc.lat?.[hemi] ?? 1
    if (lat <= 0) return
    if (loc.focus && !loc.focus[hemi]) return
    const aparcIds = new Set((loc.aparc ?? []).map((nm) => labelNames.aparc.indexOf(nm)).filter((i) => i >= 0))
    const baIds = new Set((loc.ba ?? []).map((nm) => labelNames.ba.indexOf(nm)).filter((i) => i >= 0))
    const w = new Float32Array(n)
    const f = loc.focus?.[hemi]
    const s2 = 2 * (loc.sigma ?? 8) ** 2
    for (let v = 0; v < n; v++) {
      const member = aparcIds.has(aparc[v]) || baIds.has(ba[v])
      if (!member) continue
      if (f) {
        const dx = P[v * 3] - f[0], dy = P[v * 3 + 1] - f[1], dz = P[v * 3 + 2] - f[2]
        w[v] = Math.exp(-(dx * dx + dy * dy + dz * dz) / s2)
      } else {
        w[v] = 1
      }
    }
    smooth(w, adj, 2)
    let max = 0
    let arg = -1
    for (let v = 0; v < n; v++) if (w[v] > max) { max = w[v]; arg = v }
    if (max <= 0) return
    const verts: number[] = []
    const ws: number[] = []
    let cov = 0
    for (let v = 0; v < n; v++) {
      let x = (w[v] / max) * lat
      if (x < 0.04) continue
      if (x > 0.25) cov++
      verts.push(v)
      ws.push(x)
      // insert into the vertex's top-SLOTS list
      const base = v * SLOTS
      let minK = 0
      for (let k = 1; k < SLOTS; k++) if (slotW[base + k] < slotW[base + minK]) minK = k
      if (x > slotW[base + minK]) {
        slotW[base + minK] = x
        slotIdx[base + minK] = ri
      }
    }
    coverage.set(region.id, cov)
    anchors.set(region.id, { hemi, vertex: arg, weight: lat })
    sparse.set(ri, { verts: Uint32Array.from(verts), w: Float32Array.from(ws) })
  })
  return { slotIdx, slotW, coverage, anchors, sparse }
}
