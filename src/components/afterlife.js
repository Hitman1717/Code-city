import * as THREE from "three"
import { GLOW, PAINT } from "./materials"
import { paintGeometry, sculpt } from "./sculpt"

export const RISE = 1.7 // seconds of slow flight before judgement
const HOVER = 1.3 // how high that flight goes
const HEAVEN = 6
const HELL = 3.8
const DRAG = 1.8 // when hell starts pulling
const SOULS = 10 // how many can be judged at once

const HOLY = new THREE.MeshStandardMaterial({
  vertexColors: true, roughness: 0.8, emissive: "#fff3d0", emissiveIntensity: 0.45,
})
const BEAM_LIGHT = new THREE.MeshBasicMaterial({
  vertexColors: true, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false,
  blending: THREE.AdditiveBlending,
})

const wing = (side) =>
  sculpt([
    ["round", "#ffffff", [0.42, 0.13, 0.05], [side * 0.22, 0.12, 0], [0, 0, side * 0.5]],
    ...[0, 1, 2, 3].map((i) => [
      "round", i % 2 ? "#fff4d6" : "#ffffff", [0.11, 0.46 - i * 0.07, 0.04],
      [side * (0.44 - i * 0.1), 0.02 - i * 0.04, 0], [0, 0, side * 0.3],
    ]),
  ])
const WINGS = [wing(-1), wing(1)]
const HALO = paintGeometry(new THREE.TorusGeometry(0.17, 0.03, 6, 20).rotateX(Math.PI / 2), "#ffd84d")
const BEAM = paintGeometry(new THREE.CylinderGeometry(1.5, 0.8, 26, 20, 1, true).translate(0, 13, 0), "#ffcf5c")
{
  // Additive light fades out as its colour goes to black towards the sky.
  const { position, color } = BEAM.attributes
  for (let i = 0; i < position.count; i++) if (position.getY(i) > 1) color.setXYZ(i, 0, 0, 0)
}

const HORNS = sculpt(
  [-1, 1].map((side) => ["cone", "#2a0b0b", [0.08, 0.2, 0.08], [side * 0.09, 0.3, 0.02], [0, 0, side * -0.4]]),
)
const PIT = sculpt([
  ["cylinder", "#ff5a14", [3, 0.05, 3], [0, 0, 0]],
  ["cylinder", "#ffb52e", [2.6, 0.05, 2.6], [0, 0.01, 0]],
  ["cylinder", "#3a0505", [2.2, 0.05, 2.2], [0, 0.02, 0]],
])
const FLAMES = sculpt(
  Array.from({ length: 14 }, (_, i) => {
    const angle = (i / 14) * Math.PI * 2
    const tall = 0.8 + (i % 3) * 0.35
    return ["cone", ["#ff5a14", "#ff8a1f", "#ffd166"][i % 3], [0.42, tall, 0.42],
      [Math.sin(angle) * 1.3, tall / 2, Math.cos(angle) * 1.3]]
  }),
)

function createSoul(group) {
  const add = (parent, geometry, material) => {
    const mesh = new THREE.Mesh(geometry, material)
    parent.add(mesh)
    return mesh
  }
  const heaven = new THREE.Group()
  const angel = new THREE.Group()
  heaven.add(angel)
  const wings = WINGS.map((geometry) => add(angel, geometry, HOLY))
  wings.forEach((mesh) => mesh.position.set(0, 0.55, -0.12))
  add(angel, HALO, GLOW).position.y = 1.02
  const beam = add(heaven, BEAM, BEAM_LIGHT)

  const hell = new THREE.Group()
  const horns = add(hell, HORNS, PAINT)
  const pit = new THREE.Group()
  hell.add(pit)
  add(pit, PIT, GLOW)
  const flames = add(pit, FLAMES, GLOW)

  heaven.visible = hell.visible = false
  group.add(heaven, hell)
  return { free: true, heaven, angel, wings, beam, hell, horns, pit, flames }
}

const smooth = (t) => THREE.MathUtils.smoothstep(t, 0, 1)

// Decides where people hit by the player end up. A flight is
// { age, saved, from: {x, z}, to: {x, z}, ground, yaw, soul }.
export function createAfterlife(effects) {
  const group = new THREE.Group()
  const souls = Array.from({ length: SOULS }, () => createSoul(group))
  let saved = false

  // Returns null when everyone up there is busy.
  function claim() {
    const soul = souls.find((s) => s.free)
    if (!soul) return null
    soul.free = false
    saved = !saved
    return { soul, saved }
  }

  // Places the person's root and returns how to pose them, or null once they're gone.
  function step(flight, dt, root, size) {
    const before = flight.age
    flight.age += dt
    const { age, from, to, ground, soul } = flight
    const flown = 1 - (1 - Math.min(1, age / RISE)) ** 2
    const x = from.x + (to.x - from.x) * flown
    const z = from.z + (to.z - from.z) * flown
    root.position.set(x, ground + HOVER * smooth(age / RISE), z)
    const tumble = -Math.PI * 2 * smooth(age / RISE)
    root.rotation.set(tumble, flight.yaw, 0)
    // Grow a little, so the ending can be seen from the car.
    const big = size * (1 + 0.9 * smooth(age / RISE))
    root.scale.setScalar(big)
    // The root is at the feet, so shift it to spin around the waist.
    const waist = 0.45 * big
    root.position.x -= Math.sin(flight.yaw) * Math.sin(tumble) * waist
    root.position.y += (1 - Math.cos(tumble)) * waist
    root.position.z -= Math.cos(flight.yaw) * Math.sin(tumble) * waist
    if (age < RISE) return { arms: -1.4, kick: Math.sin(age * 5) * 0.5 }

    const t = age - RISE
    if (before < RISE) effects.judge(flight.saved)
    return flight.saved ? ascend(soul, t, x, z, ground, root, big) : burn(soul, t, x, z, ground, root, big)
  }

  function ascend(soul, t, x, z, ground, root, big) {
    if (t >= HEAVEN) return release(soul)
    const leaving = Math.min(1, (HEAVEN - t) / 0.7)
    root.position.y += 0.2 * t + 0.13 * t * t
    root.rotation.x = 0
    root.scale.setScalar(big * leaving)

    soul.heaven.visible = true
    soul.angel.position.copy(root.position)
    soul.angel.rotation.y = root.rotation.y
    soul.angel.scale.setScalar(Math.max(0.001, big * leaving * smooth(t / 0.5)))
    const flap = Math.sin(t * 7) * 0.45
    soul.wings[0].rotation.y = -flap
    soul.wings[1].rotation.y = flap
    soul.beam.position.set(x, ground, z)
    const wide = Math.max(0.001, Math.min(smooth(t / 0.6), leaving))
    soul.beam.scale.set(wide, 1, wide)
    if (Math.random() < 0.25) effects.puff(root.position, "#ffe28a", 0.16, -0.4)
    return { arms: -2.7, kick: Math.sin(t * 2) * 0.15 }
  }

  function burn(soul, t, x, z, ground, root, big) {
    if (t >= HELL) return release(soul)
    const pull = Math.max(0, (t - DRAG) / 1.3)
    root.position.x += Math.sin(t * 47) * 0.05
    root.position.y -= (HOVER + 2.2) * Math.min(1, pull) ** 2
    root.rotation.x = 0
    if (pull >= 1) root.scale.setScalar(0)

    soul.hell.visible = true
    soul.horns.visible = pull < 1
    soul.horns.position.copy(root.position)
    soul.horns.position.y += 0.65 * big
    soul.horns.rotation.y = root.rotation.y
    soul.horns.scale.setScalar(big)
    const open = Math.max(0.001, Math.min(smooth(t / 0.5), smooth((HELL - t) / 0.5)))
    soul.pit.position.set(x, ground + 0.05, z)
    soul.pit.scale.setScalar(open)
    soul.flames.scale.y = 1 + Math.sin(t * 19) * 0.22 + Math.sin(t * 31) * 0.15
    soul.flames.rotation.y = t * 1.4
    if (pull < 1 && Math.random() < 0.6) {
      effects.puff(root.position, ["#ff5a14", "#ffb52e", "#4a3b3b"][Math.floor(Math.random() * 3)], 0.42, 2.6)
    }
    return { arms: -2.4 + Math.sin(t * 24) * 0.5, kick: Math.sin(t * 20) * 0.8 }
  }

  function release(soul) {
    soul.heaven.visible = soul.hell.visible = false
    soul.free = true
    return null
  }

  return { group, claim, step }
}
