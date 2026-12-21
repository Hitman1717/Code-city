import { CITY_D } from "./layout"
import { heightAt, shoreDistance } from "./terrain"

// Walks seaward from the city until the shoreline is the given distance away.
export function beachPoint(x, shore) {
  let z = CITY_D / 2 + 2
  while (shoreDistance(x, z) > shore) z += 0.1
  return { x, z }
}

export const BARS = [-29, 31].map((x) => ({ ...beachPoint(x, 4.4), y: 0, rotation: 0, solid: 2.4 }))

export const PARASOLS = [-46, -39, -20, -13, 12, 20, 40, 47].map((x, i) => {
  const point = beachPoint(x, 3.6)
  return { ...point, y: heightAt(point.x, point.z), rotation: (i % 3) * 0.25 - 0.25, solid: 0.5 }
})

export const JETTY = { ...beachPoint(0, 1.5), y: 0, rotation: 0, solid: 0.9 }

export const BEACH_SOLIDS = [...BARS, ...PARASOLS, JETTY]
