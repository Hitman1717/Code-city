import { BLOCKS, BLOCK_D, BLOCK_W, CITY_D, CITY_W, ROAD_Y, WALK_Y } from "./layout"

export const WATER_Y = -0.9
export const ISLAND = { halfX: 80, halfZ: 47, z: -8, corner: 36 }

const PEAKS = [
  { x: -52, z: -41, height: 15, radius: 15 },
  { x: -34, z: -43, height: 20, radius: 16 },
  { x: -15, z: -44, height: 11, radius: 13 },
  { x: 24, z: -43, height: 9, radius: 13 },
  { x: 44, z: -40, height: 14, radius: 15 },
]

export function smoothstep(a, b, v) {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// Distance inland from the shoreline, negative in the sea. Water.jsx repeats this in GLSL.
export function shoreDistance(x, z) {
  const { halfX, halfZ, corner } = ISLAND
  const qx = Math.abs(x) - halfX + corner
  const qz = Math.abs(z - ISLAND.z) - halfZ + corner
  const box = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - corner
  const wobble = 1.8 * Math.sin(x * 0.09 + 1) + 1.4 * Math.sin(z * 0.17 + 2) + 0.9 * Math.sin((x + z) * 0.23)
  return wobble - box
}

export function heightAt(x, z) {
  const shore = shoreDistance(x, z)
  if (shore < 0) return Math.max(-5, WATER_Y + shore * 0.4)

  let height = WATER_Y * (1 - smoothstep(0, 7, shore))
  const outside = Math.hypot(
    Math.max(Math.abs(x) - CITY_W / 2 - 2, 0),
    Math.max(Math.abs(z) - CITY_D / 2 - 2, 0),
  )
  const hills = smoothstep(0, 14, outside) * smoothstep(5, 15, shore)
  height += hills * (1.3 + Math.sin(x * 0.17) + 0.8 * Math.sin(z * 0.23 + x * 0.06))

  for (const peak of PEAKS) {
    const near = 1 - Math.hypot(x - peak.x, z - peak.z) / peak.radius
    if (near <= 0) continue
    const crags = 1 + 0.16 * Math.sin(x * 1.1 + z * 0.7) + 0.1 * Math.sin(z * 1.7 - x * 0.6)
    height += peak.height * near ** 1.35 * crags * smoothstep(0, 9, shore) * smoothstep(0, 7, outside)
  }
  return height
}

export function inCity(x, z, margin = 0) {
  return Math.abs(x) < CITY_W / 2 + margin && Math.abs(z) < CITY_D / 2 + margin
}

// What a car drives on: roads and pavements inside the city, terrain outside.
export function groundAt(x, z) {
  if (!inCity(x, z)) return heightAt(x, z)
  const paved = BLOCKS.some((b) => Math.abs(x - b.x) < BLOCK_W / 2 && Math.abs(z - b.z) < BLOCK_D / 2)
  return paved ? WALK_Y : ROAD_Y
}

// Gentle open land: no beach, no mountainside.
export function isMeadow(x, z) {
  return !inCity(x, z, 1.5) && shoreDistance(x, z) > 6 && heightAt(x, z) < 4.5
}

// Countryside around the city, where scenery and animals go.
export const ZONES = [
  { x0: -74, x1: -CITY_W / 2 - 2, z0: -34, z1: 24 },
  { x0: CITY_W / 2 + 2, x1: 74, z0: -34, z1: 24 },
  { x0: -50, x1: 50, z0: CITY_D / 2 + 2, z1: 33 },
  { x0: -50, x1: 50, z0: -46, z1: -CITY_D / 2 - 2 },
]
