import * as THREE from "three"
import { PLOT_Y } from "../utils/layout"
import { FLAT_PAINT, GLOW } from "./materials"
import { sculpt } from "./sculpt"

const DEBRIS = 520
const DUST = 200
const GRAVITY = 24
const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0)

const ROCK = sculpt([["blob", "#5b4a4a", [1.7, 1.6, 1.8]]])
const FLAME = sculpt([
  ["cone", "#ff8a2b", [1.6, 4.4, 1.6], [0, 2.2, 0]],
  ["cone", "#ffe08a", [1, 2.8, 1], [0, 1.5, 0]],
])
const WHITE_BOX = sculpt([["box", "#ffffff", [1, 1, 1]]])
const PUFF = sculpt([["blob", "#ffffff", [1, 1, 1]]])
const RING = new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2)

const between = (a, b) => a + Math.random() * (b - a)

let audio
function boom(size) {
  audio ??= new AudioContext()
  const length = 0.7 + size * 0.5
  const buffer = audio.createBuffer(1, audio.sampleRate * length, audio.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** 3
  const source = audio.createBufferSource()
  const filter = audio.createBiquadFilter()
  const gain = audio.createGain()
  source.buffer = buffer
  filter.type = "lowpass"
  filter.frequency.setValueAtTime(900, audio.currentTime)
  filter.frequency.exponentialRampToValueAtTime(60, audio.currentTime + length)
  gain.gain.value = 0.35 + size * 0.25
  source.connect(filter).connect(gain).connect(audio.destination)
  source.start()
}

// A long, low roll that swells and fades unevenly.
function rumble(delay) {
  audio ??= new AudioContext()
  const length = 3.2
  const start = audio.currentTime + delay
  const buffer = audio.createBuffer(1, audio.sampleRate * length, audio.sampleRate)
  const samples = buffer.getChannelData(0)
  const wobble = Math.random() * 6
  for (let i = 0; i < samples.length; i++) {
    const t = i / samples.length
    const swell = Math.min(1, t * 14) * (1 - t) ** 2 * (0.65 + 0.35 * Math.sin(t * 24 + wobble))
    samples[i] = (Math.random() * 2 - 1) * swell
  }
  const source = audio.createBufferSource()
  const filter = audio.createBiquadFilter()
  const gain = audio.createGain()
  source.buffer = buffer
  filter.type = "lowpass"
  filter.frequency.setValueAtTime(420, start)
  filter.frequency.exponentialRampToValueAtTime(70, start + length)
  gain.gain.value = 0.4
  source.connect(filter).connect(gain).connect(audio.destination)
  source.start(start)
}

// A single note that slides from one pitch to another.
function tone(type, from, to, delay, length, volume) {
  audio ??= new AudioContext()
  const start = audio.currentTime + delay
  const source = audio.createOscillator()
  const gain = audio.createGain()
  source.type = type
  source.frequency.setValueAtTime(from, start)
  source.frequency.exponentialRampToValueAtTime(to, start + length)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.06)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
  source.connect(gain).connect(audio.destination)
  source.start(start)
  source.stop(start + length)
}

// A fixed pool of instances; the oldest are reused when it runs out.
function createPool(geometry, count, castShadow) {
  const mesh = new THREE.InstancedMesh(geometry, FLAT_PAINT, count)
  mesh.frustumCulled = false
  mesh.castShadow = castShadow
  const color = new THREE.Color("#ffffff")
  for (let i = 0; i < count; i++) {
    mesh.setMatrixAt(i, HIDDEN)
    mesh.setColorAt(i, color)
  }
  const items = Array.from({ length: count }, () => ({ age: 1, life: 0 }))
  let next = 0
  return {
    mesh,
    items,
    spawn(item, tint) {
      items[next] = { age: 0, ...item }
      mesh.setColorAt(next, color.set(tint))
      mesh.instanceColor.needsUpdate = true
      next = (next + 1) % count
    },
  }
}

// Meteors, flying debris, dust and shockwaves. Buildings.jsx makes the building itself collapse.
export function createDestruction() {
  const group = new THREE.Group()
  const debris = createPool(WHITE_BOX, DEBRIS, true)
  const dust = createPool(PUFF, DUST, false)
  group.add(debris.mesh, dust.mesh)

  const rings = Array.from({ length: 6 }, () => {
    const material = new THREE.MeshBasicMaterial({ color: "#fff3dc", transparent: true, opacity: 0, depthWrite: false })
    const mesh = new THREE.Mesh(RING, material)
    mesh.visible = false
    group.add(mesh)
    return { mesh, age: 1, reach: 1 }
  })
  let nextRing = 0
  const meteors = []
  const effect = { group, shake: 0 }

  // y is the ground, or how high up it happens; smoke is a list of dust colours.
  effect.burst = ({ x, z, height, y = PLOT_Y }, facade, smoke = ["#f1e6d8", "#ddd0c2", "#cbbfb6"]) => {
    const size = Math.min(1, height / 30)
    const colors = [facade, facade, "#fff6e8", "#a9d8f0", "#9a8f8c"]
    for (let i = 0; i < 26 + size * 110; i++) {
      const angle = Math.random() * Math.PI * 2
      const push = between(2, 9)
      debris.spawn(
        {
          life: between(1.6, 3),
          x: x + between(-1.2, 1.2),
          y: y + Math.random() * height,
          z: z + between(-1.2, 1.2),
          vx: Math.sin(angle) * push,
          vy: between(2, 11),
          vz: Math.cos(angle) * push,
          spin: between(-9, 9),
          size: between(0.15, 0.6),
        },
        colors[Math.floor(Math.random() * colors.length)],
      )
    }
    for (let i = 0; i < 16 + size * 30; i++) {
      const angle = Math.random() * Math.PI * 2
      const push = between(1, 6)
      dust.spawn(
        {
          life: between(1.2, 2.6),
          x,
          y: y + Math.random() * Math.min(4, height * 0.4),
          z,
          vx: Math.sin(angle) * push,
          vy: between(0.4, 2.6),
          vz: Math.cos(angle) * push,
          spin: 0.6,
          size: between(1, 2.6),
        },
        smoke[i % smoke.length],
      )
    }
    const ring = rings[nextRing]
    nextRing = (nextRing + 1) % rings.length
    ring.age = 0
    ring.reach = 7 + size * 12
    ring.mesh.position.set(x, y + 0.13, z)
    effect.shake = Math.min(1, effect.shake + 0.35 + size * 0.6)
    boom(size)
  }

  // The thump of a crash, before anything explodes.
  effect.thump = () => {
    effect.shake = Math.min(1, effect.shake + 0.4)
    boom(0)
  }

  // A rising chord for heaven, a falling growl for hell.
  effect.judge = (saved) => {
    if (saved) [523, 659, 784, 1047].forEach((note, i) => tone("sine", note, note, i * 0.16, 1.8, 0.09))
    else [150, 107].forEach((note) => tone("sawtooth", note, 32, 0, 1.8, 0.08))
  }

  // Distant thunder. Browsers block sound until the user has clicked something.
  effect.thunder = (delay) => {
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return
    rumble(delay)
  }

  // One small puff of light, fire or smoke around a point.
  effect.puff = ({ x, y, z }, color, size, rise) => {
    dust.spawn(
      {
        life: between(0.6, 1.1), x: x + between(-0.35, 0.35), y: y + between(0, 1), z: z + between(-0.35, 0.35),
        vx: 0, vy: rise, vz: 0, spin: 1, size: between(0.6, 1.2) * size,
      },
      color,
    )
  }

  // Foam thrown up behind the jet ski.
  effect.spray = (x, y, z) => {
    dust.spawn(
      {
        life: between(0.35, 0.8), x: x + between(-0.3, 0.3), y, z: z + between(-0.3, 0.3),
        vx: between(-1.6, 1.6), vy: between(1, 3), vz: between(-1.6, 1.6), spin: 1, size: between(0.1, 0.32),
      },
      "#ffffff",
    )
  }

  // Drops a meteor on a plot and calls onHit when it lands.
  effect.strike = (plot, onHit) => {
    const mesh = new THREE.Group()
    mesh.add(new THREE.Mesh(ROCK, FLAT_PAINT), new THREE.Mesh(FLAME, GLOW))
    const from = new THREE.Vector3(plot.x - 26, 62, plot.z - 18)
    const to = new THREE.Vector3(plot.x, PLOT_Y + plot.height * 0.7, plot.z)
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), from.clone().sub(to).normalize())
    mesh.position.copy(from)
    group.add(mesh)
    meteors.push({ mesh, from, to, age: 0, onHit })
  }

  const dummy = new THREE.Object3D()
  function updatePool({ mesh, items }, dt, move) {
    let moved = false
    items.forEach((item, i) => {
      if (item.age >= item.life) return
      moved = true
      item.age += dt
      if (item.age >= item.life) {
        mesh.setMatrixAt(i, HIDDEN)
        return
      }
      item.x += item.vx * dt
      item.y += item.vy * dt
      item.z += item.vz * dt
      move(item)
      dummy.position.set(item.x, item.y, item.z)
      dummy.rotation.set(item.age * item.spin, item.age * item.spin * 0.7, i)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    })
    if (moved) mesh.instanceMatrix.needsUpdate = true
  }

  effect.update = (dt) => {
    effect.shake = Math.max(0, effect.shake - dt * 1.5)

    updatePool(debris, dt, (chunk) => {
      chunk.vy -= GRAVITY * dt
      const floor = 0.2 + chunk.size * 0.4
      if (chunk.y < floor) {
        chunk.y = floor
        chunk.vy *= -0.35
        chunk.vx *= 0.6
        chunk.vz *= 0.6
        chunk.spin *= 0.5
      }
      dummy.scale.setScalar(chunk.size * Math.min(1, (chunk.life - chunk.age) * 3))
    })
    updatePool(dust, dt, (puff) => {
      const slow = Math.exp(-dt * 1.8)
      puff.vx *= slow
      puff.vz *= slow
      const t = puff.age / puff.life
      dummy.scale.setScalar(Math.max(0.001, puff.size * Math.min(1, t * 6) * (1 - t ** 3)))
    })

    for (const ring of rings) {
      ring.age = Math.min(1, ring.age + dt * 1.7)
      ring.mesh.visible = ring.age < 1
      ring.mesh.scale.setScalar(0.5 + ring.reach * (1 - (1 - ring.age) ** 3))
      ring.mesh.material.opacity = 0.75 * (1 - ring.age)
    }

    for (let i = meteors.length - 1; i >= 0; i--) {
      const meteor = meteors[i]
      meteor.age += dt / 0.75
      if (meteor.age >= 1) {
        group.remove(meteor.mesh)
        meteors.splice(i, 1)
        meteor.onHit()
      } else {
        meteor.mesh.position.lerpVectors(meteor.from, meteor.to, meteor.age ** 1.6)
      }
    }
  }

  return effect
}
