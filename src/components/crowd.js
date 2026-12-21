import * as THREE from "three"
import { BLOCKS, BLOCK_D, BLOCK_W, WALK_Y } from "../utils/layout"
import { lerp, mulberry32 } from "../utils/random"
import { PAINT } from "./materials"
import { sculpt } from "./sculpt"

const COUNT = 84
const SKIN = ["#f6d0b1", "#e0a67c", "#b97a50", "#8a5636", "#5f3a26"]
const HAIR = ["#2b211e", "#4d3022", "#8a5a34", "#d9b36c", "#a9a5a4"]
const TOPS = ["#ff7a6b", "#ffcf5c", "#58b7e8", "#7fd1a0", "#b893f2", "#ffffff", "#ff9fc0", "#3f5c8a"]
const LEGS = ["#3c4a6b", "#5b4a43", "#2f3440", "#8d93a6", "#c9a77c"]

// Limbs hang from the origin, so rotating them swings them from the hip or shoulder.
const PARTS = {
  legL: { geometry: sculpt([["round", "#ffffff", [0.1, 0.32, 0.12], [0, -0.16, 0]]]), at: [-0.065, 0.32, 0], palette: LEGS, swing: 0.6 },
  legR: { geometry: sculpt([["round", "#ffffff", [0.1, 0.32, 0.12], [0, -0.16, 0]]]), at: [0.065, 0.32, 0], palette: LEGS, swing: -0.6 },
  body: { geometry: sculpt([["round", "#ffffff", [0.28, 0.34, 0.18], [0, 0.17, 0]]]), at: [0, 0.3, 0], palette: TOPS },
  armL: { geometry: sculpt([["round", "#ffffff", [0.08, 0.28, 0.1], [0, -0.13, 0]]]), at: [-0.18, 0.61, 0], palette: TOPS, swing: -0.55 },
  armR: { geometry: sculpt([["round", "#ffffff", [0.08, 0.28, 0.1], [0, -0.13, 0]]]), at: [0.18, 0.61, 0], palette: TOPS, swing: 0.55 },
  head: { geometry: sculpt([["bead", "#ffffff", [0.24, 0.25, 0.24], [0, 0.12, 0]]]), at: [0, 0.65, 0], palette: SKIN },
  hair: { geometry: sculpt([["bead", "#ffffff", [0.27, 0.2, 0.27], [0, 0.18, -0.025]]]), at: [0, 0.65, 0], palette: HAIR },
}

// People stroll around the pavement of their own block.
export function createCrowd(seed) {
  const rand = mulberry32(seed)
  const group = new THREE.Group()
  const meshes = Object.entries(PARTS).map(([name, part]) => {
    const mesh = new THREE.InstancedMesh(part.geometry, PAINT, COUNT)
    mesh.castShadow = name === "body" || name.startsWith("leg")
    mesh.frustumCulled = false
    group.add(mesh)
    return { name, mesh, ...part }
  })

  const people = Array.from({ length: COUNT }, (_, i) => {
    const outfit = new Map([TOPS, LEGS, SKIN, HAIR].map((p) => [p, p[Math.floor(rand() * p.length)]]))
    for (const { mesh, palette } of meshes) mesh.setColorAt(i, new THREE.Color(outfit.get(palette)))
    const inset = lerp(0.42, 0.85, rand())
    const w = BLOCK_W - inset * 2
    const d = BLOCK_D - inset * 2
    return {
      block: BLOCKS[i % BLOCKS.length],
      w,
      d,
      s: rand() * 2 * (w + d),
      way: rand() < 0.5 ? 1 : -1,
      speed: lerp(0.55, 1, rand()),
      size: lerp(1, 1.25, rand()),
      yaw: null,
      clock: rand() * 10,
      pause: 0,
    }
  })

  // Position and direction of travel after walking s around a w x d rectangle.
  function onLoop({ w, d }, s) {
    if (s < w) return [s - w / 2, -d / 2, Math.PI / 2]
    if (s < w + d) return [w / 2, s - w - d / 2, 0]
    if (s < 2 * w + d) return [w / 2 - (s - w - d), d / 2, -Math.PI / 2]
    return [-w / 2, d / 2 - (s - 2 * w - d), Math.PI]
  }

  const root = new THREE.Object3D()
  const limb = new THREE.Object3D()
  const matrix = new THREE.Matrix4()

  function update(dt) {
    people.forEach((person, i) => {
      const walking = person.pause <= 0
      if (walking) {
        const loop = 2 * (person.w + person.d)
        person.s = (person.s + person.way * person.speed * dt + loop) % loop
        person.clock += dt * person.speed * 8
        if (rand() < dt * 0.03) person.pause = lerp(1.5, 5, rand())
      } else {
        person.pause -= dt
      }

      const [x, z, along] = onLoop(person, person.s)
      const heading = person.way > 0 ? along : along + Math.PI
      person.yaw ??= heading
      const turn = Math.atan2(Math.sin(heading - person.yaw), Math.cos(heading - person.yaw))
      person.yaw += turn * Math.min(1, dt * 7)

      const swing = walking ? Math.sin(person.clock) : 0
      root.position.set(person.block.x + x, WALK_Y + Math.abs(swing) * 0.025, person.block.z + z)
      root.rotation.y = person.yaw
      root.scale.setScalar(person.size)
      root.updateMatrix()
      for (const part of meshes) {
        limb.position.set(...part.at)
        limb.rotation.x = part.swing ? swing * part.swing : 0
        limb.updateMatrix()
        part.mesh.setMatrixAt(i, matrix.multiplyMatrices(root.matrix, limb.matrix))
      }
    })
    for (const { mesh } of meshes) mesh.instanceMatrix.needsUpdate = true
  }

  update(0)
  return { group, update }
}
