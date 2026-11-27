import * as THREE from 'three'
import { REGIONS, REGION_INDEX } from '../data/regions'
import type { Hemi, SubStructure } from '../data/types'
import { loadBrain, type BrainManifest, type DecodedMesh } from '../engine/brainData'
import { buildAdjacency, computeCortexFields, type CortexFields } from '../engine/regionFields'

export interface CortexAsset {
  hemi: Hemi
  geometry: THREE.BufferGeometry
  fields: CortexFields
  mesh: DecodedMesh
}

export interface DeepAsset {
  id: string
  structure: SubStructure | 'nucleus'
  hemi: 'L' | 'R' | 'B'
  regionId: string | null
  geometry: THREE.BufferGeometry
  centroid: THREE.Vector3
  radius: number
  /** Visible from outside (cerebellum, brainstem) vs. hidden inside. */
  exterior: boolean
}

export interface Anchor {
  hemi: 'L' | 'R' | 'B'
  /** Position in brain (RAS mm) space. */
  pos: THREE.Vector3
  /** Outward normal for cortical anchors (null for deep structures). */
  normal: THREE.Vector3 | null
  deep: boolean
}

export interface BrainAssets {
  manifest: BrainManifest
  cortex: Record<Hemi, CortexAsset>
  deep: DeepAsset[]
  anchors: Map<string, Anchor[]>
  center: THREE.Vector3
  fourthVentricle: THREE.Vector3
}

const STRUCTURE_REGION: Partial<Record<SubStructure, string>> = {}
for (const r of REGIONS) if (r.loc.kind === 'sub') for (const s of r.loc.structures) STRUCTURE_REGION[s] = r.id

function cortexGeometry(m: DecodedMesh, fields: CortexFields, medialIds: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(m.position, 3))
  g.setIndex(new THREE.BufferAttribute(m.index, 1))
  g.computeVertexNormals()
  g.setAttribute('aSulc', new THREE.BufferAttribute(m.sulc!, 1))
  const medial = new Float32Array(m.spec.vertexCount)
  for (let v = 0; v < medial.length; v++) medial[v] = medialIds.includes(m.aparc![v]) ? 1 : 0
  g.setAttribute('aMedial', new THREE.BufferAttribute(medial, 1))
  g.setAttribute('aRegIdx', new THREE.BufferAttribute(fields.slotIdx, 4))
  g.setAttribute('aRegW', new THREE.BufferAttribute(fields.slotW, 4))
  g.computeBoundingSphere()
  return g
}

function plainGeometry(m: DecodedMesh): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(m.position, 3))
  g.setIndex(new THREE.BufferAttribute(m.index, 1))
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}

let promise: Promise<BrainAssets> | null = null

export function loadAssets(): Promise<BrainAssets> {
  if (!promise) promise = build()
  return promise
}

async function build(): Promise<BrainAssets> {
  const { manifest, meshes } = await loadBrain()
  const names = manifest.labelNames
  const medialIds = ['unknown', 'corpuscallosum'].map((n) => names.aparc.indexOf(n)).filter((i) => i >= 0)

  const L = meshes.find((m) => m.spec.id === 'cortex_L')!
  const R = meshes.find((m) => m.spec.id === 'cortex_R')!
  // Yield to the browser between heavy steps so the loading UI stays responsive.
  const tick = () => new Promise((r) => setTimeout(r, 0))
  const adj = buildAdjacency(L.index, L.spec.vertexCount)
  await tick()
  const fL = computeCortexFields(L, 'L', names, adj)
  await tick()
  const fR = computeCortexFields(R, 'R', names, adj)
  await tick()

  const cortex: Record<Hemi, CortexAsset> = {
    L: { hemi: 'L', geometry: cortexGeometry(L, fL, medialIds), fields: fL, mesh: L },
    R: { hemi: 'R', geometry: cortexGeometry(R, fR, medialIds), fields: fR, mesh: R },
  }

  const deep: DeepAsset[] = []
  for (const m of meshes) {
    if (m.spec.kind !== 'sub') continue
    const g = plainGeometry(m)
    const c = new THREE.Vector3()
    const p = m.position
    for (let i = 0; i < p.length; i += 3) c.add(new THREE.Vector3(p[i], p[i + 1], p[i + 2]))
    c.divideScalar(p.length / 3)
    const structure = m.spec.structure as SubStructure
    deep.push({
      id: m.spec.id,
      structure,
      hemi: m.spec.hemi,
      regionId: STRUCTURE_REGION[structure] ?? null,
      geometry: g,
      centroid: c,
      radius: g.boundingSphere!.radius,
      exterior: structure === 'cerebellum' || structure === 'brainstem',
    })
  }
  // Small nuclei not present in the segmentation: ellipsoids at literature coordinates.
  for (const r of REGIONS) {
    if (r.loc.kind !== 'nucleus') continue
    r.loc.centers.forEach((c, i) => {
      const g = new THREE.SphereGeometry(1, 20, 14)
      const [rx, ry, rz] = (r.loc as { radius: [number, number, number] }).radius
      g.scale(rx, ry, rz)
      g.translate(c[0], c[1], c[2])
      g.computeBoundingSphere()
      deep.push({
        id: `${r.id}_${i}`,
        structure: 'nucleus',
        hemi: c[0] < -1 ? 'L' : c[0] > 1 ? 'R' : 'B',
        regionId: r.id,
        geometry: g,
        centroid: new THREE.Vector3(...c),
        radius: Math.max(rx, ry, rz),
        exterior: false,
      })
    })
  }

  // Label anchors
  const anchors = new Map<string, Anchor[]>()
  for (const h of ['L', 'R'] as Hemi[]) {
    const nrm = cortex[h].geometry.getAttribute('normal') as THREE.BufferAttribute
    for (const [rid, a] of cortex[h].fields.anchors) {
      const v = a.vertex
      const p = cortex[h].mesh.position
      const list = anchors.get(rid) ?? []
      list.push({
        hemi: h,
        pos: new THREE.Vector3(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]),
        normal: new THREE.Vector3(nrm.getX(v), nrm.getY(v), nrm.getZ(v)).normalize(),
        deep: false,
      })
      anchors.set(rid, list)
    }
  }
  for (const d of deep) {
    if (!d.regionId) continue
    const list = anchors.get(d.regionId) ?? []
    // For bilateral subcortical regions keep one anchor per hemisphere.
    const pos = d.structure === 'cerebellum'
      ? d.centroid.clone().add(new THREE.Vector3(0, -10, 0))
      : d.centroid.clone()
    list.push({ hemi: d.hemi, pos, normal: null, deep: !d.exterior })
    anchors.set(d.regionId, list)
  }

  const box = new THREE.Box3()
  for (const h of ['L', 'R'] as Hemi[]) {
    cortex[h].geometry.computeBoundingBox()
    box.union(cortex[h].geometry.boundingBox!)
  }
  const cb = deep.find((d) => d.structure === 'cerebellum')
  if (cb) {
    cb.geometry.computeBoundingBox()
    box.union(cb.geometry.boundingBox!)
  }
  const center = box.getCenter(new THREE.Vector3())

  return {
    manifest,
    cortex,
    deep,
    anchors,
    center,
    fourthVentricle: new THREE.Vector3(...manifest.fourthVentricle),
  }
}

export function regionIndex(id: string): number {
  return REGION_INDEX[id]
}
