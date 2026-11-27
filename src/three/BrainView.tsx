import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import * as THREE from 'three'
import { PROFILE_BY_ID } from '../data/profiles'
import { processLabel } from '../data/processes'
import { REGIONS, REGION_INDEX } from '../data/regions'
import { SCENARIO_BY_ID } from '../data/scenarios'
import { buildTimeline, createFrame, evaluate } from '../engine/simulate'
import { useApp } from '../state/store'
import type { Anchor, BrainAssets, DeepAsset } from './assets'
import type { LabelItem, LabelLayerHandle } from './LabelLayer'
import {
  createCerebellumMaterial,
  createCortexMaterial,
  createSubjectUniforms,
  getGlowTexture,
  heatColor,
  writeLevels,
} from './materials'

const DEEP_TONE: Record<string, string> = {
  amygdala: '#d79c8c',
  hippocampus: '#d8b08a',
  thalamus: '#c9b2a6',
  caudate: '#bfa7a0',
  putamen: '#bfa7a0',
  pallidum: '#c4b4ae',
  accumbens: '#d2a49a',
  ventraldc: '#c7aaa0',
  brainstem: '#c8b0a6',
  nucleus: '#d9a08f',
}

/** Cortex that sits inside the Sylvian fissure, hidden by the overlying operculum. */
const BURIED = new Set(['ains', 'pins', 'a1'])

interface Props {
  /** Space reserved at the top of the view (toolbar), in px. */
  topInset: number
  profileId: string
  labelRef: RefObject<LabelLayerHandle | null>
  assets: BrainAssets
}

const _v = new THREE.Vector3()
const _n = new THREE.Vector3()
const _c = new THREE.Color()

export function BrainView({ profileId, labelRef, assets, topInset }: Props) {
  const scenarioId = useApp((s) => s.scenarioId)
  const hemi = useApp((s) => s.hemi)
  const glass = useApp((s) => s.glass)
  const colorMode = useApp((s) => s.colorMode)
  const selectedRegion = useApp((s) => s.selectedRegion)
  const selectRegion = useApp((s) => s.selectRegion)
  const { camera, size } = useThree()

  const timeline = useMemo(
    () => buildTimeline(SCENARIO_BY_ID[scenarioId], PROFILE_BY_ID[profileId]),
    [scenarioId, profileId],
  )
  const uniforms = useMemo(() => createSubjectUniforms(), [])
  const cortexMat = useMemo(() => createCortexMaterial(uniforms), [uniforms])
  const cerebMat = useMemo(() => createCerebellumMaterial(assets.fourthVentricle), [assets])
  const frame = useMemo(() => createFrame(), [])
  const brain = useRef<THREE.Group>(null)

  const deepMats = useMemo(() => {
    const m = new Map<string, THREE.MeshStandardMaterial>()
    for (const d of assets.deep) {
      if (d.structure === 'cerebellum') continue
      m.set(
        d.id,
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(DEEP_TONE[d.structure] ?? '#c9b2a6'),
          roughness: 0.6,
          envMapIntensity: 0.05,
          emissive: new THREE.Color(0, 0, 0),
        }),
      )
    }
    return m
  }, [assets])

  const glowMats = useMemo(() => {
    const tex = getGlowTexture()
    const m = new Map<string, THREE.SpriteMaterial>()
    for (const d of assets.deep) {
      if (!d.regionId || d.exterior) continue
      m.set(
        d.id,
        new THREE.SpriteMaterial({
          map: tex,
          color: 0xffffff,
          transparent: true,
          opacity: 0,
          depthTest: false,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      )
    }
    return m
  }, [assets])
  const sprites = useRef(new Map<string, THREE.Sprite>())

  // Glow sprites for cortical activity that is out of sight from the current
  // viewpoint (inner surface, far hemisphere, inside a fissure).
  const cortexGlows = useMemo(() => {
    const tex = getGlowTexture()
    const out: { key: string; regionId: string; ri: number; anchor: Anchor; mat: THREE.SpriteMaterial }[] = []
    for (const [rid, list] of assets.anchors)
      for (const a of list) {
        if (!a.normal) continue
        out.push({
          key: `${rid}-${a.hemi}`,
          regionId: rid,
          ri: REGION_INDEX[rid],
          anchor: a,
          mat: new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }),
        })
      }
    return out
  }, [assets])
  const cortexSprites = useRef(new Map<string, THREE.Sprite>())

  useEffect(() => {
    uniforms.uGlass.value = glass ? 1 : 0
    cortexMat.transparent = glass
    cortexMat.depthWrite = !glass
    cortexMat.needsUpdate = true
  }, [glass, cortexMat, uniforms])

  useEffect(() => {
    uniforms.uMode.value = colorMode === 'heat' ? 0 : 1
  }, [colorMode, uniforms])

  useEffect(() => {
    uniforms.uSelected.value = selectedRegion ? REGION_INDEX[selectedRegion] : -1
  }, [selectedRegion, uniforms])

  const visibleHemi = (h: 'L' | 'R' | 'B') => hemi === 'both' || h === 'B' || h === hemi

  const lastLabel = useRef(0)
  const isCompact = size.width < 520

  useFrame((state) => {
    const t = useApp.getState().t
    evaluate(timeline, t, frame)
    writeLevels(uniforms, frame.level, frame.color)
    uniforms.uTime.value = state.clock.elapsedTime
    const heat = uniforms.uMode.value < 0.5

    // Deep structures: emissive tint + glow sprite that shows through cortex.
    for (const d of assets.deep) {
      if (!d.regionId) continue
      const ri = REGION_INDEX[d.regionId]
      const lv = frame.level[ri]
      const col = heat ? heatColor(0.25 + 0.55 * lv, _c) : _c.setRGB(frame.color[ri * 3], frame.color[ri * 3 + 1], frame.color[ri * 3 + 2])
      const mat = d.structure === 'cerebellum' ? cerebMat : deepMats.get(d.id)
      if (mat) mat.emissive.copy(col).multiplyScalar(Math.min(1, lv * 1.4))
      const sp = sprites.current.get(d.id)
      const gm = glowMats.get(d.id)
      if (sp && gm) {
        const on = lv > 0.04
        sp.visible = on && visibleHemi(d.hemi)
        if (on) {
          gm.color.copy(col)
          gm.opacity = Math.min(0.9, lv * (glass ? 0.7 : 0.85))
          const s = (d.radius * 1.9 + 8) * (0.7 + 0.45 * lv)
          sp.scale.set(s, s, s)
        }
      }
    }

    // Out-of-sight cortical activity glows through the surface.
    if (brain.current) {
      const mw = brain.current.matrixWorld
      const nmat = new THREE.Matrix3().getNormalMatrix(mw)
      const hemiMode = useApp.getState().hemi
      for (const g of cortexGlows) {
        const sp = cortexSprites.current.get(g.key)
        if (!sp) continue
        const lv = frame.level[g.ri]
        if (lv < 0.06 || glass || !visibleHemi(g.anchor.hemi)) {
          sp.visible = false
          continue
        }
        _v.copy(g.anchor.pos).applyMatrix4(mw)
        _n.copy(g.anchor.normal!).applyMatrix3(nmat).normalize()
        const facing = _n.dot(camera.position.clone().sub(_v).normalize())
        const medial = Math.abs(g.anchor.pos.x) < 18 && hemiMode === 'both'
        const buried = BURIED.has(g.regionId)
        const hiddenAmt = medial || buried ? 1 : facing < -0.2 ? 0.55 : 0
        sp.visible = hiddenAmt > 0
        if (!sp.visible) continue
        const col = heat ? heatColor(0.25 + 0.55 * lv, _c) : _c.setRGB(frame.color[g.ri * 3], frame.color[g.ri * 3 + 1], frame.color[g.ri * 3 + 2])
        g.mat.color.copy(col)
        g.mat.opacity = Math.min(0.8, lv * 0.7 * hiddenAmt)
        const s = 26 * (0.7 + 0.5 * lv)
        sp.scale.set(s, s, s)
      }
    }

    // Labels, throttled.
    const layer = labelRef.current
    if (!layer) return
    const now = state.clock.elapsedTime
    if (now - lastLabel.current < 0.08) return
    lastLabel.current = now
    const st = useApp.getState()
    if (!st.labels || !brain.current) {
      layer.update([], size.width, size.height)
      return
    }
    const order = REGIONS.map((r, i) => ({ r, i, lv: frame.level[i] }))
      .filter((x) => x.lv >= 0.3 && frame.process[x.i])
      .sort((a, b) => b.lv - a.lv)
      .slice(0, size.height < 330 ? 2 : isCompact ? 3 : 6)
    const mw = brain.current.matrixWorld
    const nm = new THREE.Matrix3().getNormalMatrix(mw)
    const camPos = camera.position
    const items: LabelItem[] = []
    for (const { r, i } of order) {
      const anchors = (assets.anchors.get(r.id) ?? []).filter((a) => visibleHemi(a.hemi))
      if (!anchors.length) continue
      let best = anchors[0]
      let bestScore = -Infinity
      let bestFacing = 0
      for (const a of anchors) {
        _v.copy(a.pos).applyMatrix4(mw)
        let score: number
        let facing = 1
        if (a.normal) {
          _n.copy(a.normal).applyMatrix3(nm).normalize()
          facing = _n.dot(camPos.clone().sub(_v).normalize())
          score = facing
        } else {
          score = -_v.distanceTo(camPos) / 1000
        }
        if (score > bestScore) {
          bestScore = score
          best = a
          bestFacing = facing
        }
      }
      _v.copy(best.pos).applyMatrix4(mw).project(camera)
      if (_v.z > 1) continue
      const x = (_v.x * 0.5 + 0.5) * size.width
      const y = (-_v.y * 0.5 + 0.5) * size.height
      // Midline anchors sit inside the longitudinal fissure when both hemispheres are shown.
      const medial = !!best.normal && Math.abs(best.pos.x) < 18 && st.hemi === 'both'
      const depth: LabelItem['depth'] = best.deep
        ? 'deep'
        : medial
          ? 'inner'
          : BURIED.has(r.id) && best.normal
            ? 'fissure'
            : bestFacing < -0.2
              ? 'far'
              : 'surface'
      const hidden = !st.glass && depth !== 'surface'
      const c = heat ? heatColor(frame.level[i], _c) : _c.setRGB(frame.color[i * 3], frame.color[i * 3 + 1], frame.color[i * 3 + 2])
      items.push({
        key: r.id,
        x,
        y,
        title: r.short,
        process: processLabel(frame.process[i] ?? undefined, r.id),
        hidden,
        depth,
        color: `#${c.getHexString()}`,
      })
    }
    layer.update(items, size.width, size.height, topInset)
  })

  const onPick = (e: ThreeEvent<MouseEvent>, deep?: DeepAsset) => {
    if (e.delta > 6) return
    e.stopPropagation()
    if (deep?.regionId) {
      selectRegion(deep.regionId)
      return
    }
    const geo = (e.object as THREE.Mesh).geometry
    const face = e.face
    if (!face) return
    const idx = geo.getAttribute('aRegIdx') as THREE.BufferAttribute
    const w = geo.getAttribute('aRegW') as THREE.BufferAttribute
    let bestR = -1
    let bestW = 0.2
    for (const v of [face.a, face.b, face.c]) {
      for (let k = 0; k < 4; k++) {
        const wi = w.array[v * 4 + k] as number
        const ri = idx.array[v * 4 + k] as number
        if (wi > bestW && ri < REGIONS.length) {
          // Prefer regions that are currently active.
          const score = wi * (0.35 + frame.level[ri])
          if (score > bestW) {
            bestW = score
            bestR = ri
          }
        }
      }
    }
    selectRegion(bestR >= 0 ? REGIONS[bestR].id : null)
  }

  return (
    <group rotation-x={-Math.PI / 2}>
      <group ref={brain} position={[-assets.center.x, -assets.center.y, -assets.center.z]}>
        {(['L', 'R'] as const).map((h) => (
          <mesh
            key={h}
            geometry={assets.cortex[h].geometry}
            material={cortexMat}
            visible={visibleHemi(h)}
            renderOrder={2}
            onClick={(e) => onPick(e)}
          />
        ))}
        {assets.deep.map((d) => (
          <mesh
            key={d.id}
            geometry={d.geometry}
            material={d.structure === 'cerebellum' ? cerebMat : deepMats.get(d.id)}
            visible={visibleHemi(d.hemi)}
            renderOrder={1}
            onClick={glass || d.exterior ? (e) => onPick(e, d) : undefined}
          />
        ))}
        {assets.deep
          .filter((d) => d.regionId && !d.exterior)
          .map((d) => (
            <sprite
              key={`g-${d.id}`}
              ref={(s) => {
                if (s) sprites.current.set(d.id, s)
                else sprites.current.delete(d.id)
              }}
              position={d.centroid}
              material={glowMats.get(d.id)}
              renderOrder={10}
              visible={false}
            />
          ))}
        {cortexGlows.map((g) => (
          <sprite
            key={`cg-${g.key}`}
            ref={(s) => {
              if (s) cortexSprites.current.set(g.key, s)
              else cortexSprites.current.delete(g.key)
            }}
            position={g.anchor.pos.clone().addScaledVector(g.anchor.normal!, -3)}
            material={g.mat}
            renderOrder={9}
            visible={false}
          />
        ))}
      </group>
    </group>
  )
}
