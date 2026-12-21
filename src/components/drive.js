import * as THREE from "three"
import { ROAD, roadZ } from "../utils/layout"
import { groundAt, heightAt, inCity, shoreDistance } from "../utils/terrain"

// Held controls: "up", "down", "left", "right", "boost". Filled by the keyboard and touch buttons.
export const held = new Set()

const KEYS = {
  ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  ShiftLeft: "boost", ShiftRight: "boost", Space: "boost",
}

export function listenToKeys() {
  const press = (e) => {
    const key = KEYS[e.code]
    if (!key || /^(INPUT|SELECT)$/.test(e.target.tagName)) return
    e.preventDefault()
    held.add(key)
  }
  const release = (e) => held.delete(KEYS[e.code])
  const clear = () => held.clear()
  window.addEventListener("keydown", press)
  window.addEventListener("keyup", release)
  window.addEventListener("blur", clear)
  return () => {
    clear()
    window.removeEventListener("keydown", press)
    window.removeEventListener("keyup", release)
    window.removeEventListener("blur", clear)
  }
}

export const player = {
  x: 0, y: 0, z: roadZ(3) + ROAD / 2 + 1.1, yaw: Math.PI / 2, speed: 0, steer: 0, pitch: 0, roll: 0,
}

// lean: how far it rolls in a turn. Cars tip outwards a little, bikes lean right in.
export const RIDES = {
  car: { radius: 0.75, top: 11, boost: 19, pull: 1.3, turn: 2.7, lean: 0.006 },
  bike: { radius: 0.45, top: 14, boost: 24, pull: 1.7, turn: 3.1, lean: -0.045 },
}

const RAM_SPEED = 6
const BUILDING = 1.35

// Moves the player one step. onRam, when given, is called with a building hit at speed.
export function stepPlayer(dt, ride, { buildings, trees }, onRam) {
  const p = player
  const gas = (held.has("up") ? 1 : 0) - (held.has("down") ? 1 : 0)
  const wheel = (held.has("left") ? 1 : 0) - (held.has("right") ? 1 : 0)
  const top = held.has("boost") ? ride.boost : ride.top

  if (gas > 0) p.speed = THREE.MathUtils.damp(p.speed, top, ride.pull, dt)
  else if (gas < 0) p.speed = THREE.MathUtils.damp(p.speed, -5, p.speed > 0 ? 3 : 1.5, dt)
  else p.speed = THREE.MathUtils.damp(p.speed, 0, 1.4, dt)

  p.steer = THREE.MathUtils.damp(p.steer, wheel, 7, dt)
  // No turning on the spot, and less twitchy at speed.
  const grip = Math.min(1, Math.abs(p.speed) / 3) / (1 + Math.abs(p.speed) * 0.045)
  p.yaw += p.steer * grip * Math.sign(p.speed) * ride.turn * dt

  let x = p.x + Math.sin(p.yaw) * p.speed * dt
  let z = p.z + Math.cos(p.yaw) * p.speed * dt

  // Push out of anything solid along the shortest way, which lets the car slide past corners.
  const pushFrom = (cx, cz, reach) => {
    const dx = x - cx
    const dz = z - cz
    const distance = Math.hypot(dx, dz)
    if (distance >= reach || distance === 0) return false
    x = cx + (dx / distance) * reach
    z = cz + (dz / distance) * reach
    return true
  }
  for (const b of buildings) {
    if (Math.abs(x - b.x) > 3 || Math.abs(z - b.z) > 3) continue
    const speed = Math.abs(p.speed)
    const hit = pushFrom(
      THREE.MathUtils.clamp(x, b.x - BUILDING, b.x + BUILDING),
      THREE.MathUtils.clamp(z, b.z - BUILDING, b.z + BUILDING),
      ride.radius,
    )
    if (!hit) continue
    if (onRam && speed > RAM_SPEED) {
      p.speed *= 0.55
      onRam(b)
    } else {
      p.speed *= 1 - Math.min(1, dt * 5)
    }
  }
  for (const tree of trees) {
    if (pushFrom(tree.x, tree.z, ride.radius + 0.25)) p.speed *= 1 - Math.min(1, dt * 5)
  }

  // The sea and the mountains are the edge of the world.
  if (shoreDistance(x, z) < 2 || (!inCity(x, z) && heightAt(x, z) > 7)) {
    p.speed *= -0.35
  } else {
    p.x = x
    p.z = z
  }

  const fx = Math.sin(p.yaw)
  const fz = Math.cos(p.yaw)
  const front = groundAt(p.x + fx, p.z + fz)
  const back = groundAt(p.x - fx, p.z - fz)
  const left = groundAt(p.x + fz * 0.5, p.z - fx * 0.5)
  const right = groundAt(p.x - fz * 0.5, p.z + fx * 0.5)
  p.y = THREE.MathUtils.damp(p.y, Math.max((front + back) / 2, groundAt(p.x, p.z)), 14, dt)
  p.pitch = THREE.MathUtils.damp(p.pitch, Math.atan2(back - front, 2), 9, dt)
  p.roll = THREE.MathUtils.damp(p.roll, Math.atan2(left - right, 1) + p.steer * THREE.MathUtils.clamp(p.speed, -12, 12) * ride.lean, 9, dt)
}
