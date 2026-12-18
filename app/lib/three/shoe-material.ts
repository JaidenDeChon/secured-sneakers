// A material for the shoe that can show any colorway. It takes one of the
// three painted textures and, in the fragment shader, rotates the hue of the
// colored panels, scales their saturation and optionally swaps black and white
// panels. tools/preview_colorways.py mirrors this math to preview colorways.

import * as THREE from 'three'
import type { Colorway } from '../colorways'
import type { ShoeAssets } from './shoe-assets'

const GLSL_HELPERS = /* glsl */ `
uniform float uHue;
uniform float uSat;
uniform float uInvert;

vec3 shoeRgbToHsv(vec3 c) {
  vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
  vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
  float d = q.x - min(q.w, q.y);
  float e = 1.0e-10;
  return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + e)), d / (q.x + e), q.x);
}

vec3 shoeHsvToRgb(vec3 c) {
  vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}
`

const GLSL_COLORWAY = /* glsl */ `
{
  // Work in display (gamma) space so thresholds match what the eye sees.
  vec3 g = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(1.0 / 2.2));
  vec3 hsv = shoeRgbToHsv(g);
  float colored = smoothstep(0.08, 0.22, hsv.y);
  vec3 shifted = shoeHsvToRgb(vec3(fract(hsv.x + uHue), clamp(hsv.y * uSat, 0.0, 1.0), hsv.z));
  float swapped = clamp(0.94 - hsv.z * 0.88, 0.04, 0.95);
  vec3 neutral = mix(g, vec3(swapped), uInvert);
  diffuseColor.rgb = pow(mix(neutral, shifted, colored), vec3(2.2));
}
`

export interface ShoeMaterial {
  material: THREE.MeshStandardMaterial
  setColorway(colorway: Colorway): void
  dispose(): void
}

export function createShoeMaterial(assets: ShoeAssets): ShoeMaterial {
  const source = assets.template.material as THREE.MeshStandardMaterial
  const material = source.clone()
  material.roughness = 1
  material.envMapIntensity = 1

  const uniforms = {
    uHue: { value: 0 },
    uSat: { value: 1 },
    uInvert: { value: 0 },
  }

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${GLSL_HELPERS}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\n${GLSL_COLORWAY}`)
  }
  material.customProgramCacheKey = () => 'shoe-colorway-v1'

  return {
    material,
    setColorway(colorway) {
      const map = assets.textures[colorway.base]
      if (material.map !== map) {
        material.map = map
        material.needsUpdate = true
      }
      uniforms.uHue.value = colorway.hue / 360
      uniforms.uSat.value = colorway.saturation
      uniforms.uInvert.value = colorway.invertNeutrals ? 1 : 0
    },
    dispose: () => material.dispose(),
  }
}
