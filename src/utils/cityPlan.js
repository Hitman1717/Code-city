import { BLOCKS, BLOCK_D, BLOCK_W, buildingHeight, PLOT_Y, SLOTS, slotPosition, WALK_Y } from "./layout"
import { lerp, mulberry32 } from "./random"

// Two lamps on each long side of every block.
export const LAMPS = BLOCKS.flatMap((block) =>
  [-1, 1].flatMap((sx) =>
    [-1, 1].map((sz) => ({
      x: block.x + (sx * BLOCK_W) / 3.4,
      y: WALK_Y,
      z: block.z + sz * (BLOCK_D / 2 - 0.2),
      rotation: sz > 0 ? 0 : Math.PI,
    })),
  ),
)

// Decides what stands on every plot: a building for each active day, a small park otherwise.
export function planCity(months, climate, seed) {
  const rand = mulberry32(seed)
  const plots = []
  const greenery = []
  const benches = []
  const fountains = []

  months.forEach(({ days }, month) => {
    for (let slot = 0; slot < SLOTS; slot++) {
      const { x, z, rotation } = slotPosition(month, slot)
      const count = days[slot] ?? 0
      const isDay = slot < days.length
      plots.push({ id: plots.length, x, z, rotation, month, day: isDay ? slot + 1 : null, count, height: count ? buildingHeight(count) : 0, seed: Math.floor(rand() * 1e9) })
      if (count) continue

      const plant = (entry, dx, dz, radius) =>
        greenery.push({
          x: x + dx,
          y: PLOT_Y,
          z: z + dz,
          radius,
          tint: entry.tint,
          model: entry.models[Math.floor(rand() * entry.models.length)],
          scale: lerp(entry.scale[0], entry.scale[1], rand()),
          rotation: rand() * Math.PI * 2,
        })
      const { trees, plants } = climate.park
      const tree = trees[Math.floor(rand() * trees.length)]
      const spot = () => lerp(-1.25, 1.25, rand())
      const kind = rand()

      if (kind < 0.1) {
        fountains.push({ x, y: PLOT_Y, z, rotation: 0 })
      } else if (kind < 0.35) {
        benches.push({ x, y: PLOT_Y, z: z + (rotation ? -1 : 1) * 0.7, rotation })
        plant(tree, -0.95, rotation ? 0.8 : -0.8, 0.3)
      } else if (kind < 0.7) {
        plant(tree, spot() * 0.4, spot() * 0.4, 0.3)
      } else {
        plant(tree, -0.9, spot() * 0.7, 0.3)
        plant(tree, 0.9, spot() * 0.7, 0.3)
      }
      for (let i = 0; i < 3; i++) plant(plants, spot(), spot(), 0.1)
    }
  })

  return { plots, greenery, benches, fountains }
}
