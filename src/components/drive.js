import * as THREE from "three"
import { ROAD, roadZ } from "../utils/layout"
import { BEACH_SOLIDS, beachPoint } from "../utils/beach"
import { groundAt, heightAt, inCity, shoreDistance, WATER_Y } from "../utils/terrain"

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

// Where the land vehicle and the jet ski each wait while the other is in use.
const parked = { water: { ...beachPoint(5, -7), y: WATER_Y, yaw: Math.PI / 2 } }
let element = "land"

export function board(vehicle) {
  const next = vehicle === "jetski" ? "water" : "land"
  if (next === element) return
  parked[element] = { x: player.x, y: player.y, z: player.z, yaw: player.yaw }
  Object.assign(player, parked[next], { speed: 0, steer: 0, pitch: 0, roll: 0 })
  element = next
}

// lean: how far it rolls in a turn. Cars tip outwards a little, bikes lean right in.
export const RIDES = {
  car: { radius: 0.75, top: 11, boost: 19, pull: 1.3, turn: 2.7, lean: 0.006 },
  bike: { radius: 0.45, top: 14, boost: 24, pull: 1.7, turn: 3.1, lean: -0.045 },
  jetski: { radius: 0.6, top: 17, boost: 28, pull: 1.1, turn: 2.6, lean: -0.035 },
}

const RAM_SPEED = 6
const BUILDING = 1.35

// Speed and heading from the held controls, the same for every vehicle.
function steer(dt, ride) {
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
}

let swell = 0

// The jet ski stays between the beach and the open sea. onSpray gets where foam flies up.
export function stepJetski(dt, onSpray) {
  const p = player
  const ride = RIDES.jetski
  steer(dt, ride)
  const x = p.x + Math.sin(p.yaw) * p.speed * dt
  const z = p.z + Math.cos(p.yaw) * p.speed * dt
  const shore = shoreDistance(x, z)
  if (shore > -1.6 || shore < -95) {
    p.speed *= -0.4
  } else {
    p.x = x
    p.z = z
  }

  swell += dt * (2 + Math.abs(p.speed) * 0.35)
  const plane = Math.min(1, Math.abs(p.speed) / 14)
  p.y = WATER_Y + 0.05 + Math.sin(swell) * (0.05 + plane * 0.1)
  p.pitch = THREE.MathUtils.damp(p.pitch, -plane * 0.13 + Math.cos(swell) * 0.04, 6, dt)
  p.roll = THREE.MathUtils.damp(p.roll, p.steer * p.speed * ride.lean, 7, dt)
  if (Math.abs(p.speed) > 4) {
    onSpray(p.x - Math.sin(p.yaw) * 1.3, WATER_Y + 0.1, p.z - Math.cos(p.yaw) * 1.3)
  }
}

// Moves a car or bike one step. onRam, when given, is called with a building hit at speed.
export function stepPlayer(dt, ride, { buildings, trees }, onRam) {
  const p = player
  steer(dt, ride)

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
  for (const thing of [...trees, ...BEACH_SOLIDS]) {
    if (pushFrom(thing.x, thing.z, ride.radius + (thing.solid ?? 0.25))) p.speed *= 1 - Math.min(1, dt * 5)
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
