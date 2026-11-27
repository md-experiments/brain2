import { OrbitControls } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { useApp, type HemiView } from '../state/store'
import type { BrainAssets } from './assets'
import { BrainView } from './BrainView'
import { LabelLayer, type LabelLayerHandle } from './LabelLayer'

/** Shared camera state so the two brains in compare mode move together. */
const sync = { version: 0, from: '', pos: new THREE.Vector3(), target: new THREE.Vector3() }

/** View direction (three.js space: x right, y up, -z anterior) per hemisphere mode. */
function viewDir(hemi: HemiView): THREE.Vector3 {
  if (hemi === 'L') return new THREE.Vector3(0.92, 0.18, 0.12).normalize() // medial surface of left
  if (hemi === 'R') return new THREE.Vector3(-0.92, 0.18, 0.12).normalize() // medial surface of right
  return new THREE.Vector3(-0.82, 0.34, -0.46).normalize() // left anterolateral, slightly above
}

function fitDistance(aspect: number, fovDeg: number) {
  const t = Math.tan(THREE.MathUtils.degToRad(fovDeg / 2))
  return Math.max(92 / t, 112 / (t * aspect))
}

function Rig({ id }: { id: string }) {
  const controls = useRef<OrbitControlsImpl>(null)
  const { camera, size } = useThree()
  const hemi = useApp((s) => s.hemi)
  const anim = useRef<{ from: THREE.Vector3; to: THREE.Vector3; t: number } | null>(null)
  const seen = useRef(0)
  const user = useRef(false)

  // Initial framing and re-framing on hemisphere change.
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    const d = fitDistance(size.width / size.height, cam.fov)
    const to = viewDir(hemi).multiplyScalar(d)
    if (!anim.current && cam.position.lengthSq() < 1) {
      cam.position.copy(to)
      cam.lookAt(0, 0, 0)
    } else {
      anim.current = { from: cam.position.clone(), to, t: 0 }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hemi])

  // Keep the brain framed when the viewport aspect changes a lot (rotation, compare toggle).
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    const d = fitDistance(size.width / size.height, cam.fov) * (size.width < 520 ? 1.08 : 1)
    cam.position.setLength(d)
    const shift = Math.round(Math.min(26, size.height * 0.04))
    cam.setViewOffset(size.width, size.height, 0, -shift, size.width, size.height)
    cam.updateProjectionMatrix()
  }, [size.width, size.height, camera])

  useFrame((_, dt) => {
    const c = controls.current
    if (!c) return
    if (anim.current) {
      const a = anim.current
      a.t = Math.min(1, a.t + dt / 0.7)
      const k = a.t * a.t * (3 - 2 * a.t)
      // slerp on the sphere for a nice orbit
      const len = THREE.MathUtils.lerp(a.from.length(), a.to.length(), k)
      const dir = a.from.clone().normalize().lerp(a.to.clone().normalize(), k).normalize()
      camera.position.copy(dir.multiplyScalar(len))
      c.target.set(0, 0, 0)
      c.update()
      if (a.t >= 1) anim.current = null
    } else if (sync.version !== seen.current && sync.from !== id) {
      camera.position.copy(sync.pos)
      c.target.copy(sync.target)
      c.update()
    }
    seen.current = sync.version
    if (user.current) {
      sync.version++
      sync.from = id
      sync.pos.copy(camera.position)
      sync.target.copy(c.target)
      seen.current = sync.version
    }
  })

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.12}
      rotateSpeed={0.7}
      minDistance={180}
      maxDistance={900}
      onStart={() => {
        user.current = true
        anim.current = null
      }}
      onEnd={() => {
        // let damping finish syncing
        setTimeout(() => (user.current = false), 600)
      }}
    />
  )
}

/** Key / fill / rim lights that keep the same relation to the viewer as the brain is orbited. */
function CameraLights() {
  const { camera } = useThree()
  const key = useRef<THREE.DirectionalLight>(null)
  const fill = useRef<THREE.DirectionalLight>(null)
  const rim = useRef<THREE.DirectionalLight>(null)
  const offs = useRef([
    new THREE.Vector3(-0.55, 0.75, 0.6),
    new THREE.Vector3(0.8, -0.1, 0.5),
    new THREE.Vector3(0.1, 0.4, -1),
  ])
  useFrame(() => {
    ;[key, fill, rim].forEach((l, i) => {
      if (!l.current) return
      l.current.position.copy(offs.current[i]).applyQuaternion(camera.quaternion).multiplyScalar(500)
    })
  })
  return (
    <>
      <directionalLight ref={key} intensity={2.5} color="#fff4ec" />
      <directionalLight ref={fill} intensity={0.8} color="#dfe8ff" />
      <directionalLight ref={rim} intensity={1.3} color="#ffd9c9" />
    </>
  )
}

function Environment() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = env
    // Subtle specular sheen only; the directional lights do the modelling.
    scene.environmentIntensity = 0.12
    return () => {
      env.dispose()
      pmrem.dispose()
    }
  }, [gl, scene])
  return null
}

export function BrainCanvas({ assets, profileId, id, caption }: { assets: BrainAssets; profileId: string; id: string; caption?: string }) {
  const labelRef = useRef<LabelLayerHandle>(null)
  return (
    <div className="brain-canvas">
      <Canvas
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        camera={{ fov: 30, near: 10, far: 3000, position: [0, 0, 0] }}
        onCreated={({ gl, scene }) => {
          if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__brain = { gl, scene, THREE }
          gl.toneMapping = THREE.NeutralToneMapping
          gl.toneMappingExposure = 1.0
        }}
      >
        <Environment />
        <hemisphereLight args={['#fff6f0', '#2a1f1f', 0.75]} />
        <CameraLights />
        <BrainView profileId={profileId} labelRef={labelRef} assets={assets} topInset={id === 'A' ? 54 : 8} />
        <Rig id={id} />
      </Canvas>
      <LabelLayer ref={labelRef} />
      {caption && <div className="canvas-caption">{caption}</div>}
    </div>
  )
}
