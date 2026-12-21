import * as THREE from "three"

// Values shared by every shader. Atmosphere.jsx eases them towards the current climate and time.
export const uniforms = {
  uTime: { value: 0 },
  uNight: { value: 0 },
  uTop: { value: new THREE.Color("#4aa3ea") },
  uHorizon: { value: new THREE.Color("#d9f1fb") },
  uShallow: { value: new THREE.Color("#7fe3d8") },
  uDeep: { value: new THREE.Color("#2b8fc4") },
  uSunDir: { value: new THREE.Vector3(0.5, 0.7, 0.4) },
  uSunColor: { value: new THREE.Color("#fff2dc") },
}

// Models built with sculpt() carry their colours in the vertices, so they share one material.
export const PAINT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })
export const FLAT_PAINT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })

// Lamps and headlights: brighter than white at night, so the bloom effect picks them up.
export const GLOW = new THREE.MeshBasicMaterial({ vertexColors: true })

function radialTexture(stops) {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 64
  const context = canvas.getContext("2d")
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32)
  stops.forEach(([at, alpha]) => gradient.addColorStop(at, `rgba(255,255,255,${alpha})`))
  context.fillStyle = gradient
  context.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(canvas)
}

export const DOT = radialTexture([[0, 1], [0.6, 0.95], [1, 0]])

// Fake light on the ground, far cheaper than a real light per lamp.
export const LIGHT_POOL = new THREE.MeshBasicMaterial({
  map: radialTexture([[0, 0.8], [0.4, 0.35], [1, 0]]),
  color: "#ffbf73",
  transparent: true,
  opacity: 0,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
})

export function setNight(value) {
  uniforms.uNight.value = value
  GLOW.color.setScalar(0.9 + value * 2.6)
  LIGHT_POOL.opacity = value * 0.55
}

// Glass split into panes, some of which light up at night.
export const WINDOWS = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.1 })
WINDOWS.onBeforeCompile = (shader) => {
  shader.uniforms.uNight = uniforms.uNight
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vSpot;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpot = position;")
  shader.fragmentShader = shader.fragmentShader
    .replace(
      "#include <common>",
      `#include <common>
      varying vec3 vSpot;
      uniform float uNight;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`,
    )
    .replace(
      "#include <color_fragment>",
      `#include <color_fragment>
      vec2 cell = vec2((vSpot.x + vSpot.z) / 0.5, vSpot.y / 0.62);
      vec2 inCell = fract(cell);
      float pane = step(0.09, inCell.x) * step(inCell.x, 0.91) * step(0.1, inCell.y) * step(inCell.y, 0.9);
      diffuseColor.rgb *= mix(0.62, 0.9 + 0.25 * hash(floor(cell) + 7.0), pane);`,
    )
    .replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
      float lit = step(0.45, hash(floor(cell)));
      totalEmissiveRadiance += vec3(1.0, 0.66, 0.3) * lit * pane * uNight * 1.7;`,
    )
}
