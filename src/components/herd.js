import * as THREE from "three"
import { lerp, mulberry32 } from "../utils/random"
import { heightAt, isMeadow, ZONES } from "../utils/terrain"
import { SPECIES } from "./animalModels"
import { bake } from "./bake"

// Animal models are built larger than the city's people and cars.
const SCALE = 0.66

function distanceToPath(point, ax, az, bx, bz) {
  const dx = bx - ax
  const dz = bz - az
  const lengthSq = dx * dx + dz * dz || 1
  const t = THREE.MathUtils.clamp(((point.x - ax) * dx + (point.z - az) * dz) / lengthSq, 0, 1)
  return Math.hypot(point.x - (ax + dx * t), point.z - (az + dz * t))
}

function turnTowards(current, target, amount) {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current))
  return current + THREE.MathUtils.clamp(diff, -amount, amount)
}

// Spawns a climate's animals in the countryside and returns { group, update(dt) }.
export function createHerd({ animals, obstacles, seed }) {
  const rand = mulberry32(seed)
  const group = new THREE.Group()
  // Flowers and grass (small radius) can be walked over.
  const solid = obstacles.filter((o) => o.radius >= 0.9)

  function randomPoint(zone) {
    let x, z
    for (let i = 0; i < 80; i++) {
      x = lerp(zone.x0, zone.x1, rand())
      z = lerp(zone.z0, zone.z1, rand())
      if (isMeadow(x, z) && solid.every((o) => Math.hypot(o.x - x, o.z - z) > o.radius + 0.4)) break
    }
    return { x, z }
  }

  // A nearby spot reachable in a straight line, or null when boxed in.
  function pickTarget({ zone, object, move }) {
    const { x, z } = object.position
    for (let i = 0; i < 12; i++) {
      const angle = rand() * Math.PI * 2
      const reach = lerp(2, 9, rand())
      const tx = x + Math.sin(angle) * reach
      const tz = z + Math.cos(angle) * reach
      if (tx < zone.x0 || tx > zone.x1 || tz < zone.z0 || tz > zone.z1) continue
      if (!isMeadow(tx, tz) || !isMeadow((x + tx) / 2, (z + tz) / 2)) continue
      if (
        move === "flutter" ||
        solid.every((o) => distanceToPath(o, x, z, tx, tz) > o.radius * 0.5 + 0.25)
      ) {
        return { x: tx, z: tz }
      }
    }
    return null
  }

  const agents = Object.entries(animals).flatMap(([name, count]) =>
    Array.from({ length: count }, (_, i) => {
      const { create, move, speed, scale } = SPECIES[name]
      const object = bake(create(i), `${name} ${i}`)
      object.scale.setScalar(SCALE * scale * lerp(0.88, 1.12, rand()))
      const zone = ZONES[i % ZONES.length]
      const start = randomPoint(zone)
      object.position.set(start.x, heightAt(start.x, start.z), start.z)
      object.rotation.y = rand() * Math.PI * 2
      group.add(object)
      return {
        object,
        move,
        zone,
        speed: speed * 0.75 * lerp(0.85, 1.15, rand()),
        target: null,
        rest: rand() * 3,
        clock: rand() * 100,
        stride: 0,
        orbit: {
          angle: rand() * Math.PI * 2,
          x: lerp(25, 66, rand()),
          z: lerp(16, 38, rand()),
          y: lerp(20, 27, rand()),
        },
      }
    }),
  )

  // Moves towards the target; returns whether the animal is moving.
  function wander(agent, dt) {
    const { position, rotation } = agent.object
    if (!agent.target) {
      agent.rest -= dt
      if (agent.rest > 0) return false
      agent.target = pickTarget(agent)
      if (!agent.target) agent.rest = 1
      return false
    }

    const dx = agent.target.x - position.x
    const dz = agent.target.z - position.z
    const distance = Math.hypot(dx, dz)
    if (distance < 0.2) {
      agent.target = null
      agent.rest = agent.move === "flutter" ? 0 : lerp(1, 5, rand())
      return false
    }

    const heading = Math.atan2(dx, dz)
    rotation.y = turnTowards(rotation.y, heading, dt * 3)
    // Turn on the spot first, so animals never slide sideways.
    if (Math.abs(Math.sin((heading - rotation.y) / 2)) > 0.15) return true
    const step = Math.min(distance, agent.speed * dt)
    position.x += (dx / distance) * step
    position.z += (dz / distance) * step
    return true
  }

  function soar(agent, dt) {
    const { object, orbit } = agent
    orbit.angle += (agent.speed * dt) / ((orbit.x + orbit.z) / 2)
    const sin = Math.sin(orbit.angle)
    const cos = Math.cos(orbit.angle)
    object.position.set(
      sin * orbit.x,
      orbit.y + Math.sin(agent.clock * 0.6),
      cos * orbit.z,
    )
    object.rotation.y = Math.atan2(cos * orbit.x, -sin * orbit.z)
  }

  function flap(agent, rate, range) {
    const angle = Math.sin(agent.clock * rate) * range
    for (const { limb, side } of agent.object.userData.wings) limb.rotation.z = side * angle
  }

  function update(dt) {
    for (const agent of agents) {
      const { object } = agent
      agent.clock += dt

      if (agent.move === "soar") {
        soar(agent, dt)
        flap(agent, 6, 0.5)
        continue
      }

      const moving = wander(agent, dt)

      if (agent.move === "flutter") {
        object.position.y = heightAt(object.position.x, object.position.z) + 1.2 + Math.sin(agent.clock * 2.2) * 0.4
        flap(agent, 16, 1)
        continue
      }

      const { legs, head, tail, hop, waddle } = object.userData
      // Ease the walk cycle in and out rather than snapping the legs straight.
      agent.stride = THREE.MathUtils.damp(agent.stride, moving ? 1 : 0, 8, dt)
      const pace = agent.clock * (4 + agent.speed * 3)
      for (const { limb, phase } of legs) limb.rotation.x = Math.sin(pace + phase) * 0.5 * agent.stride
      object.position.y = heightAt(object.position.x, object.position.z)
      if (hop) object.position.y += Math.abs(Math.sin(pace * 0.6)) * hop * agent.stride
      if (waddle) object.rotation.z = Math.sin(pace) * waddle * agent.stride
      head.rotation.y = Math.sin(agent.clock * 0.7) * 0.45 * (1 - agent.stride)
      if (tail) tail.rotation.y = Math.sin(agent.clock * 3) * 0.25
    }
  }

  return { group, update }
}
