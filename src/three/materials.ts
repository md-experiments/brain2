import * as THREE from 'three'
import { NO_REGION } from '../engine/regionFields'

/**
 * Shared uniforms for one "subject" (one brain instance). The engine writes
 * region levels/colours here every frame; the cortex shader combines them
 * per vertex using the 4 region slots baked into the geometry.
 */
export interface SubjectUniforms {
  uLevels: { value: THREE.Vector4[] }
  uColors: { value: THREE.Color[] }
  uMode: { value: number }
  uGlass: { value: number }
  uSelected: { value: number }
  uTime: { value: number }
}

export function createSubjectUniforms(): SubjectUniforms {
  return {
    uLevels: { value: Array.from({ length: 16 }, () => new THREE.Vector4()) },
    uColors: { value: Array.from({ length: 64 }, () => new THREE.Color(0, 0, 0)) },
    uMode: { value: 0 },
    uGlass: { value: 0 },
    uSelected: { value: -1 },
    uTime: { value: 0 },
  }
}

export function writeLevels(u: SubjectUniforms, level: Float32Array, color: Float32Array) {
  const L = u.uLevels.value
  for (let i = 0; i < 64; i++) {
    const v = i < level.length && i !== NO_REGION ? level[i] : 0
    const vec = L[i >> 2]
    const c = i & 3
    if (c === 0) vec.x = v
    else if (c === 1) vec.y = v
    else if (c === 2) vec.z = v
    else vec.w = v
    if (i < level.length) u.uColors.value[i].setRGB(color[i * 3], color[i * 3 + 1], color[i * 3 + 2], THREE.SRGBColorSpace)
  }
}

/** fMRI-style "hot" colour map, shared by GLSL and JS. */
export const HEAT_GLSL = /* glsl */ `
vec3 heatmap(float t) {
  t = clamp(t, 0.0, 1.0);
  vec3 c0 = vec3(0.42, 0.03, 0.03);
  vec3 c1 = vec3(0.85, 0.16, 0.05);
  vec3 c2 = vec3(1.00, 0.52, 0.10);
  vec3 c3 = vec3(1.00, 0.90, 0.55);
  if (t < 0.33) return mix(c0, c1, t / 0.33);
  if (t < 0.66) return mix(c1, c2, (t - 0.33) / 0.33);
  return mix(c2, c3, (t - 0.66) / 0.34);
}
`

export function heatColor(t: number, out = new THREE.Color()): THREE.Color {
  const stops: [number, number, number][] = [
    [0.42, 0.03, 0.03],
    [0.85, 0.16, 0.05],
    [1.0, 0.52, 0.1],
    [1.0, 0.9, 0.55],
  ]
  t = Math.min(1, Math.max(0, t))
  const seg = t < 0.33 ? 0 : t < 0.66 ? 1 : 2
  const local = seg === 0 ? t / 0.33 : seg === 1 ? (t - 0.33) / 0.33 : (t - 0.66) / 0.34
  const a = stops[seg], b = stops[seg + 1]
  return out.setRGB(a[0] + (b[0] - a[0]) * local, a[1] + (b[1] - a[1]) * local, a[2] + (b[2] - a[2]) * local)
}

export const TISSUE = new THREE.Color('#bba198')

export function createCortexMaterial(u: SubjectUniforms): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    color: TISSUE,
    roughness: 0.62,
    metalness: 0,
    envMapIntensity: 0.05,
  })
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u)
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
attribute float aSulc;
attribute float aMedial;
attribute vec4 aRegIdx;
attribute vec4 aRegW;
uniform vec4 uLevels[16];
uniform vec3 uColors[64];
uniform float uSelected;
varying float vAct;
varying vec3 vActColor;
varying float vSulc;
varying float vMedial;
varying float vSel;
float regionLevel(float fi) { int i = int(fi + 0.5); return uLevels[i >> 2][i & 3]; }
`,
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `#include <begin_vertex>
{
  float keep = 1.0;
  vec3 csum = vec3(0.0);
  float wsum = 0.0;
  float sel = 0.0;
  for (int k = 0; k < 4; k++) {
    float idx = aRegIdx[k];
    float w = aRegW[k];
    float x = clamp(regionLevel(idx) * w, 0.0, 1.0);
    keep *= 1.0 - x;
    csum += uColors[int(idx + 0.5)] * x;
    wsum += x;
    if (abs(idx - uSelected) < 0.5) sel = max(sel, w);
  }
  vAct = 1.0 - keep;
  vActColor = wsum > 1e-4 ? csum / wsum : vec3(0.0);
  vSulc = aSulc;
  vMedial = aMedial;
  vSel = sel;
}
`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
uniform float uMode;
uniform float uGlass;
uniform float uTime;
varying float vAct;
varying vec3 vActColor;
varying float vSulc;
varying float vMedial;
varying float vSel;
${HEAT_GLSL}
`,
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
// Sulcal depth: gyral crowns lighter, sulcal fundi darker (ambient-occlusion-like).
float sulcShade = mix(1.12, 0.42, smoothstep(-0.7, 0.9, vSulc));
vec3 tissue = diffuseColor.rgb * sulcShade;
// The medial wall is a cut surface (corpus callosum, midbrain): paler, flatter.
tissue = mix(tissue, vec3(0.9, 0.86, 0.8), vMedial * 0.55);
float actAlpha = smoothstep(0.05, 0.55, vAct);
vec3 actCol = uMode < 0.5 ? heatmap(vAct) : vActColor;
diffuseColor.rgb = mix(tissue, actCol * 0.8, actAlpha * 0.9);
`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `#include <emissivemap_fragment>
totalEmissiveRadiance += actCol * actAlpha * (0.22 + 0.5 * vAct);
float selBand = smoothstep(0.25, 0.6, vSel);
totalEmissiveRadiance += vec3(0.35, 0.62, 1.0) * selBand * (0.22 + 0.12 * sin(uTime * 4.0));
`,
      )
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `{
  vec3 vdir = normalize(vViewPosition);
  float fr = 1.0 - abs(dot(normal, vdir));
  float glassA = clamp(0.06 + 0.6 * pow(fr, 2.2) + 0.8 * actAlpha + 0.4 * selBand, 0.0, 1.0);
  diffuseColor.a = mix(1.0, glassA, uGlass);
}
#include <opaque_fragment>`,
      )
  }
  m.customProgramCacheKey = () => 'cortex-v1'
  return m
}

/** Cerebellum: procedural folia (fine parallel folds) via normal perturbation. */
export function createCerebellumMaterial(center: THREE.Vector3): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color('#b0948b'), roughness: 0.66, envMapIntensity: 0.05 })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uCenter = { value: center }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform vec3 uCenter;\nvarying vec3 vRel;\nvarying vec3 vRadView;`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvRel = position - uCenter;\nvRadView = normalize(normalMatrix * normalize(position - uCenter));`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vRel;\nvarying vec3 vRadView;`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>\nfloat folPh = length(vRel) * 1.7;\ndiffuseColor.rgb *= 0.78 + 0.22 * (0.5 + 0.5 * sin(folPh));`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>\n{\n  vec3 rad = normalize(vRadView);\n  vec3 tang = rad - normal * dot(normal, rad);\n  normal = normalize(normal + 0.55 * cos(folPh) * tang);\n}`,
      )
  }
  m.customProgramCacheKey = () => 'cerebellum-v1'
  return m
}

let glowTexture: THREE.Texture | null = null
export function getGlowTexture(): THREE.Texture {
  if (glowTexture) return glowTexture
  const s = 128
  const c = document.createElement('canvas')
  c.width = c.height = s
  const g = c.getContext('2d')!
  const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
  grd.addColorStop(0, 'rgba(255,255,255,1)')
  grd.addColorStop(0.25, 'rgba(255,255,255,0.55)')
  grd.addColorStop(0.6, 'rgba(255,255,255,0.12)')
  grd.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, s, s)
  glowTexture = new THREE.CanvasTexture(c)
  glowTexture.colorSpace = THREE.SRGBColorSpace
  return glowTexture
}
