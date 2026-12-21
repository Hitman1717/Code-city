import { CITY_D, districtX } from "./layout"
import { lerp, mulberry32 } from "./random"
import { heightAt, isMeadow, ZONES } from "./terrain"

// The month names on the ground, plus the space in front where a tree would hide them.
function coversSign(x, z) {
  return z > 0 && z < CITY_D / 2 + 8 && [0, 1, 2].some((month) => Math.abs(x - districtX(month)) < 8)
}

// Places a climate's scenery around the city without overlaps.
export function scatterScenery(scenery, seed) {
  const rand = mulberry32(seed)
  const placed = []

  for (const entry of scenery) {
    for (let i = 0; i < entry.count; i++) {
      const zone = ZONES[i % ZONES.length]
      for (let attempt = 0; attempt < 14; attempt++) {
        const x = lerp(zone.x0, zone.x1, rand())
        const z = lerp(zone.z0, zone.z1, rand())
        if (!isMeadow(x, z) || coversSign(x, z)) continue
        if (placed.some((p) => Math.hypot(p.x - x, p.z - z) < p.radius + entry.radius)) continue
        placed.push({
          x,
          y: heightAt(x, z) - 0.05,
          z,
          radius: entry.radius,
          tint: entry.tint,
          model: entry.models[Math.floor(rand() * entry.models.length)],
          scale: lerp(entry.scale[0], entry.scale[1], rand()),
          rotation: rand() * Math.PI * 2,
        })
        break
      }
    }
  }
  return placed
}
