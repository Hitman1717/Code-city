import * as THREE from "three"
import { BLOCKS, BLOCK_D, BLOCK_W, WALK_Y } from "../utils/layout"
import { lerp, mulberry32 } from "../utils/random"
import { groundAt } from "../utils/terrain"
import { createAfterlife, RISE } from "./afterlife"
import { PAINT } from "./materials"
import { sculpt } from "./sculpt"

const COUNT = 84
const SKIN = ["#f6d0b1", "#e0a67c", "#b97a50", "#8a5636", "#5f3a26"]
const HAIR = ["#2b211e", "#4d3022", "#8a5a34", "#d9b36c", "#a9a5a4"]
const TOPS = ["#ff7a6b", "#ffcf5c", "#58b7e8", "#7fd1a0", "#b893f2", "#ffffff", "#ff9fc0", "#3f5c8a"]
const UMBRELLAS = ["#ff5c5c", "#ffc940", "#3fa9f5", "#ff8fc0", "#48c78e", "#7b61d9"]
const LEGS = ["#3c4a6b", "#5b4a43", "#2f3440", "#8d93a6", "#c9a77c"]

// Limbs hang from the origin, so rotating them swings them from the hip or shoulder.
const PARTS = {
  legL: { geometry: sculpt([["round", "#ffffff", [0.1, 0.32, 0.12], [0, -0.16, 0]]]), at: [-0.065, 0.32, 0], palette: LEGS, swing: 0.6 },
  legR: { geometry: sculpt([["round", "#ffffff", [0.1, 0.32, 0.12], [0, -0.16, 0]]]), at: [0.065, 0.32, 0], palette: LEGS, swing: -0.6 },
  body: { geometry: sculpt([["round", "#ffffff", [0.28, 0.34, 0.18], [0, 0.17, 0]]]), at: [0, 0.3, 0], palette: TOPS },
  armL: { geometry: sculpt([["round", "#ffffff", [0.08, 0.28, 0.1], [0, -0.13, 0]]]), at: [-0.18, 0.61, 0], palette: TOPS, swing: -0.55 },
  armR: { geometry: sculpt([["round", "#ffffff", [0.08, 0.28, 0.1], [0, -0.13, 0]]]), at: [0.18, 0.61, 0], palette: TOPS, swing: 0.55 },
  head: { geometry: sculpt([["bead", "#ffffff", [0.24, 0.25, 0.24], [0, 0.12, 0]]]), at: [0, 0.65, 0], palette: SKIN },
  // Held up in the right hand, only when it rains
  umbrella: {
    geometry: sculpt([
      ["cylinder", "#d8d8d8", [0.03, 0.62, 0.03], [0, 0.3, 0]],
      ["cone", "#ffffff", [0.86, 0.24, 0.86], [0, 0.68, 0]],
      ["cylinder", "#ffffff", [0.03, 0.1, 0.03], [0, 0.83, 0]],
    ]),
    at: [0.16, 0.55, 0.14],
    palette: UMBRELLAS,
  },
  hair: { geometry: sculpt([["bead", "#ffffff", [0.27, 0.2, 0.27], [0, 0.18, -0.025]]]), at: [0, 0.65, 0], palette: HAIR },
}

const HIT_SPEED = 3
const HIT_REACH = 1
const ANGEL = new Map([[TOPS, "#ffffff"], [LEGS, "#fff4d6"]])
const SINNER = new Map([[TOPS, "#7a1410"], [LEGS, "#3a0d0b"], [SKIN, "#d8321f"], [HAIR, "#2a0b0b"]])

// Keeps a point out of the buildings by moving it to the nearest pavement.
function ontoPavement(x, z) {
  for (const block of BLOCKS) {
    const dx = x - block.x
    const dz = z - block.z
    const w = BLOCK_W / 2 - 0.4
    const d = BLOCK_D / 2 - 0.4
    if (Math.abs(dx) >= w || Math.abs(dz) >= d) continue
    return w - Math.abs(dx) < d - Math.abs(dz)
      ? { x: block.x + (dx < 0 ? -w : w), z }
      : { x, z: block.z + (dz < 0 ? -d : d) }
  }
  return { x, z }
}

// People stroll around the pavement of their own block. Anyone the player runs into floats
// up and goes to heaven or hell, and someone new takes their place a little later.
export function createCrowd(seed, effects) {
  const rand = mulberry32(seed)
  const group = new THREE.Group()
  const afterlife = createAfterlife(effects)
  group.add(afterlife.group)
  const meshes = Object.entries(PARTS).map(([name, part]) => {
    const mesh = new THREE.InstancedMesh(part.geometry, PAINT, COUNT)
    mesh.castShadow = name === "body" || name.startsWith("leg")
    mesh.frustumCulled = false
    group.add(mesh)
    return { name, mesh, ...part }
  })

  function dress(i, outfit, over) {
    for (const { mesh, palette } of meshes) {
      mesh.setColorAt(i, new THREE.Color(over?.get(palette) ?? outfit.get(palette)))
      mesh.instanceColor.needsUpdate = true
    }
  }

  const people = Array.from({ length: COUNT }, (_, i) => {
    const outfit = new Map([TOPS, LEGS, SKIN, HAIR, UMBRELLAS].map((p) => [p, p[Math.floor(rand() * p.length)]]))
    dress(i, outfit)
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
      outfit,
      flight: null, // set from being hit until heaven or hell has them
      away: 0, // seconds until someone takes their place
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
  root.rotation.order = "YXZ" // tumble forwards and backwards, whichever way they face
  const limb = new THREE.Object3D()
  const matrix = new THREE.Matrix4()

  const umbrella = meshes.find(({ name }) => name === "umbrella").mesh

  // arms: how far both are raised; without it they swing, or hold the umbrella.
  function pose(i, swing, arms) {
    root.updateMatrix()
    for (const part of meshes) {
      limb.position.set(...part.at)
      const flying = arms !== undefined
      limb.rotation.x = part.swing ? swing * part.swing : 0
      if (flying && part.name.startsWith("arm")) limb.rotation.x = arms
      else if (umbrella.visible && part.name === "armR") limb.rotation.x = -1.1
      // Anyone sent flying lets go of theirs.
      limb.scale.setScalar(flying && part.name === "umbrella" ? 0 : 1)
      limb.updateMatrix()
      part.mesh.setMatrixAt(i, matrix.multiplyMatrices(root.matrix, limb.matrix))
    }
  }

  function hit(person, x, z, player) {
    const verdict = afterlife.claim()
    if (!verdict) return
    const throwBy = player.speed * 1.1 + Math.sign(player.speed) * 4
    const to = ontoPavement(x + Math.sin(player.yaw) * throwBy, z + Math.cos(player.yaw) * throwBy)
    // They end up facing the player.
    person.flight = { ...verdict, age: 0, from: { x, z }, to, ground: groundAt(to.x, to.z), yaw: player.yaw + Math.PI }
    player.speed *= 0.7
    effects.thump()
  }

  function flyAway(person, i, dt) {
    const { flight } = person
    const judged = flight.age >= RISE
    const limbs = afterlife.step(flight, dt, root, person.size)
    if (!limbs) {
      person.flight = null
      person.away = 4
      person.yaw = null
      dress(i, person.outfit)
      root.scale.setScalar(0)
      pose(i, 0)
      return
    }
    if (!judged && flight.age >= RISE) dress(i, person.outfit, flight.saved ? ANGEL : SINNER)
    pose(i, limbs.kick, limbs.arms)
  }

  // driving: whether the player is on land, and so can run into people
  function update(dt, player, driving, raining) {
    umbrella.visible = raining
    people.forEach((person, i) => {
      if (person.flight) return flyAway(person, i, dt)
      if (person.away > 0) {
        person.away -= dt
        return
      }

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
      root.rotation.set(0, person.yaw, 0)
      root.scale.setScalar(person.size)
      pose(i, swing)

      if (!driving || Math.abs(player.speed) < HIT_SPEED) return
      const { x: px, z: pz } = root.position
      if (Math.hypot(px - player.x, pz - player.z) < HIT_REACH) hit(person, px, pz, player)
    })
    for (const { mesh } of meshes) mesh.instanceMatrix.needsUpdate = true
  }

  update(0)
  return { group, update }
}
