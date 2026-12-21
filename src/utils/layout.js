// The street plan. Each month is a district of 2 x 3 blocks, and each block holds 3 x 2 days.
export const PLOT = 3.6
export const SIDEWALK = 1.1
export const ROAD = 4.2
export const BLOCK_W = 3 * PLOT + 2 * SIDEWALK
export const BLOCK_D = 2 * PLOT + 2 * SIDEWALK
export const BLOCKS_X = 6
export const BLOCKS_Z = 3
export const CITY_W = BLOCKS_X * BLOCK_W + (BLOCKS_X + 1) * ROAD
export const CITY_D = BLOCKS_Z * BLOCK_D + (BLOCKS_Z + 1) * ROAD
export const SLOTS = 36 // plots per district; the ones after the last day are parkland

export const ROAD_Y = 0.05
export const WALK_Y = 0.18
export const PLOT_Y = 0.22

// Centre lines of the roads; a junction is a pair (i, j).
export const roadX = (i) => -CITY_W / 2 + ROAD / 2 + i * (BLOCK_W + ROAD)
export const roadZ = (j) => -CITY_D / 2 + ROAD / 2 + j * (BLOCK_D + ROAD)
export const blockX = (i) => roadX(i) + (ROAD + BLOCK_W) / 2
export const blockZ = (j) => roadZ(j) + (ROAD + BLOCK_D) / 2

export const BLOCKS = Array.from({ length: BLOCKS_X * BLOCKS_Z }, (_, n) => ({
  x: blockX(n % BLOCKS_X),
  z: blockZ(Math.floor(n / BLOCKS_X)),
}))

export const districtX = (month) => (blockX(month * 2) + blockX(month * 2 + 1)) / 2

export function slotPosition(month, slot) {
  const col = slot % 6
  const row = Math.floor(slot / 6)
  return {
    x: blockX(month * 2 + Math.floor(col / 3)) + ((col % 3) - 1) * PLOT,
    z: blockZ(Math.floor(row / 2)) + ((row % 2) - 0.5) * PLOT,
    // Fronts face the nearest street.
    rotation: row % 2 ? 0 : Math.PI,
  }
}

// Days with at least this many submissions get a giant glass tower.
export const MEGA = 15

// Height depends on the count alone, so a busier day is never shorter.
export function buildingHeight(count) {
  if (count >= MEGA) return 24 + Math.min(18, (count - MEGA) * 0.5)
  return Math.min(19, 2 * count ** 0.76)
}
