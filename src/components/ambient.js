import * as THREE from "three"
import { ISLAND, WATER_Y } from "../utils/terrain"
import { lerp, mulberry32 } from "../utils/random"
import { FLAT_PAINT, PAINT } from "./materials"
import { sculpt } from "./sculpt"

const cloudShape = (rand) =>
  sculpt(
    Array.from({ length: 7 }, (_, i) => {
      const size = lerp(4, 8, rand()) * (1 - Math.abs(i - 3) * 0.13)
      return ["blob", "#ffffff", [size * 1.25, size * 0.8, size], [(i - 3) * 2.7, size * 0.18, lerp(-1.6, 1.6, rand())]]
    }),
  )

const boatShape = (sail) =>
  sculpt([
    ["round", "#fffaf0", [1.5, 0.8, 4], [0, 0.25, 0]],
    ["round", "#c98d5a", [1.2, 0.1, 3.3], [0, 0.66, 0]],
    ["cylinder", "#8a5a3c", [0.12, 5, 0.12], [0, 3, 0.3]],
    ["gable", sail, [2.2, 3.9, 0.06], [0, 3.1, -0.75], [0, Math.PI / 2, 0]],
    ["gable", "#ffffff", [1.3, 2.9, 0.06], [0, 2.6, 1.2], [0, Math.PI / 2, 0]],
  ])

const balloonShape = (a, b) =>
  sculpt([
    ["ball", a, [5.4, 6, 5.4], [0, 6.2, 0]],
    ["cylinder", b, [5.5, 0.7, 5.5], [0, 6.2, 0]],
    ["cylinder", b, [4.9, 0.6, 4.9], [0, 7.6, 0]],
    ["cone", a, [3.6, 2.2, 3.6], [0, 3.6, 0], [Math.PI, 0, 0]],
    ["round", "#b57a48", [1.1, 0.9, 1.1], [0, 1.2, 0]],
    ...[-1, 1].flatMap((x) => [-1, 1].map((z) => ["box", "#7a5236", [0.05, 1.5, 0.05], [x * 0.48, 2.2, z * 0.48]])),
  ])

// Drifting clouds, sailing boats and hot air balloons.
export function createAmbient() {
  const rand = mulberry32(31)
  const group = new THREE.Group()
  const add = (geometry, material) => {
    const mesh = new THREE.Mesh(geometry, material)
    group.add(mesh)
    return mesh
  }

  const clouds = Array.from({ length: 11 }, (_, i) => {
    const mesh = add(cloudShape(rand), FLAT_PAINT)
    mesh.position.set(lerp(-190, 190, (i + rand()) / 11), lerp(24, 42, rand()), lerp(-150, -68, rand()))
    mesh.scale.setScalar(lerp(0.9, 1.7, rand()))
    return { mesh, speed: lerp(0.6, 1.4, rand()) }
  })

  const boats = ["#ff7a5c", "#ffd166", "#4fb3e8", "#ffffff"].map((sail, i) => {
    const mesh = add(boatShape(sail), PAINT)
    mesh.castShadow = true
    return { mesh, angle: (i / 4) * Math.PI * 2 + 0.7, x: ISLAND.halfX + 16 + i * 6, z: ISLAND.halfZ + 13 + i * 5 }
  })

  const balloons = [
    ["#ff7a6b", "#fff3dc", -60, 25, -22],
    ["#ffc94d", "#ff8f5a", 62, 30, -30],
    ["#7fb6f5", "#ffffff", 22, 34, -58],
  ].map(([a, b, x, y, z], i) => ({ mesh: add(balloonShape(a, b), PAINT), x, y, z, phase: i * 2.1 }))

  let time = 0
  function update(dt) {
    time += dt
    for (const { mesh, speed } of clouds) {
      mesh.position.x += speed * dt
      if (mesh.position.x > 200) mesh.position.x = -200
    }
    for (const boat of boats) {
      boat.angle += (dt * 2.2) / boat.x
      const sin = Math.sin(boat.angle)
      const cos = Math.cos(boat.angle)
      boat.mesh.position.set(sin * boat.x, WATER_Y + 0.12 * Math.sin(time * 1.4 + boat.x), ISLAND.z + cos * boat.z)
      boat.mesh.rotation.y = Math.atan2(cos * boat.x, -sin * boat.z)
      boat.mesh.rotation.z = Math.sin(time * 1.1 + boat.x) * 0.06
    }
    for (const { mesh, x, y, z, phase } of balloons) {
      mesh.position.set(x + Math.sin(time * 0.05 + phase) * 9, y + Math.sin(time * 0.35 + phase) * 1.4, z + Math.cos(time * 0.04 + phase) * 6)
      mesh.rotation.y = time * 0.06 + phase
    }
  }

  update(0)
  return { group, update }
}
