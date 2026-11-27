/**
 * Decoding of the compact brain geometry produced by
 * scripts/build_brain_data.py. No three.js dependency so it can be tested
 * in Node.
 */

export interface AttrSpec {
  offset: number
  type: 'delta16' | 'i8' | 'u8'
  length: number
  stride?: number
}

export interface MeshSpec {
  id: string
  kind: 'cortex' | 'sub'
  structure: string
  hemi: 'L' | 'R' | 'B'
  vertexCount: number
  attributes: Record<string, AttrSpec>
}

export interface BrainManifest {
  version: number
  posScale: number
  byteLength: number
  fourthVentricle: [number, number, number]
  labelNames: { aparc: string[]; yeo: string[]; ba: string[] }
  meshes: MeshSpec[]
}

export interface DecodedMesh {
  spec: MeshSpec
  /** Positions in mm (fsaverage surface RAS). */
  position: Float32Array
  inflated?: Float32Array
  index: Uint32Array
  sulc?: Float32Array
  aparc?: Uint8Array
  yeo?: Uint8Array
  ba?: Uint8Array
}

function decodeDelta16(buf: ArrayBuffer, a: AttrSpec): Uint16Array {
  const n = a.length
  const bytes = new Uint8Array(buf, a.offset, n * 2)
  const out = new Uint16Array(n)
  const s = a.stride ?? 1
  for (let i = 0; i < n; i++) {
    const d = bytes[i] | (bytes[n + i] << 8)
    const prev = i >= s ? out[i - s] : 0
    out[i] = (prev + d) & 0xffff
  }
  return out
}

export function decodeMesh(buf: ArrayBuffer, spec: MeshSpec, posScale: number): DecodedMesh {
  const A = spec.attributes
  const pos16 = new Int16Array(decodeDelta16(buf, A.position).buffer)
  const position = new Float32Array(pos16.length)
  for (let i = 0; i < pos16.length; i++) position[i] = pos16[i] * posScale
  const index = Uint32Array.from(decodeDelta16(buf, A.index))
  const out: DecodedMesh = { spec, position, index }
  if (A.inflated) {
    const inf16 = new Int16Array(decodeDelta16(buf, A.inflated).buffer)
    out.inflated = new Float32Array(inf16.length)
    for (let i = 0; i < inf16.length; i++) out.inflated[i] = inf16[i] * posScale
  }
  if (A.sulc) {
    const s = new Int8Array(buf, A.sulc.offset, A.sulc.length)
    out.sulc = new Float32Array(s.length)
    for (let i = 0; i < s.length; i++) out.sulc[i] = s[i] / 127
  }
  if (A.aparc) out.aparc = new Uint8Array(buf, A.aparc.offset, A.aparc.length)
  if (A.yeo) out.yeo = new Uint8Array(buf, A.yeo.offset, A.yeo.length)
  if (A.ba) out.ba = new Uint8Array(buf, A.ba.offset, A.ba.length)
  return out
}

export function decodeAll(buf: ArrayBuffer, manifest: BrainManifest): DecodedMesh[] {
  return manifest.meshes.map((m) => decodeMesh(buf, m, manifest.posScale))
}

/** Browser loader: fetch manifest + gzipped blob and decode. */
export async function loadBrain(base = '/data'): Promise<{ manifest: BrainManifest; meshes: DecodedMesh[] }> {
  const [manifest, gz] = await Promise.all([
    fetch(`${base}/brain.json`).then((r) => {
      if (!r.ok) throw new Error(`brain.json: HTTP ${r.status}`)
      return r.json() as Promise<BrainManifest>
    }),
    fetch(`${base}/brain.bin.gz`).then((r) => {
      if (!r.ok || !r.body) throw new Error(`brain.bin.gz: HTTP ${r.status}`)
      return r
    }),
  ])
  let buf: ArrayBuffer
  // Some hosts transparently decompress .gz; detect the gzip magic number.
  const raw = await gz.arrayBuffer()
  const head = new Uint8Array(raw, 0, 2)
  if (head[0] === 0x1f && head[1] === 0x8b) {
    const ds = new DecompressionStream('gzip')
    const stream = new Blob([raw]).stream().pipeThrough(ds)
    buf = await new Response(stream).arrayBuffer()
  } else {
    buf = raw
  }
  if (buf.byteLength !== manifest.byteLength) throw new Error('Brain data size mismatch')
  return { manifest, meshes: decodeAll(buf, manifest) }
}
