import * as THREE from "three"
import { BARS, JETTY, PARASOLS } from "../utils/beach"
import { WATER_Y } from "../utils/terrain"
import { Instances } from "./Instances"
import { GLOW, LIGHT_POOL } from "./materials"
import { sculpt } from "./sculpt"
import { JETSKI_BODY } from "./vehicles"

const WOOD = "#c98d5a"
const DARK_WOOD = "#8f5d3b"
const STRAW = "#e9c46f"
const BOTTLES = ["#ff6b5e", "#58b7e8", "#7fd1a0", "#ffc94d", "#b893f2"]

const guest = (x, z, shirt, skin, turn) => [
  ["round", shirt, [0.3, 0.38, 0.2], [x, 0.92, z]],
  ["bead", skin, [0.25, 0.26, 0.25], [x, 1.26, z]],
  ["bead", "#4d3022", [0.28, 0.2, 0.28], [x, 1.33, z - 0.03 * turn]],
  ["round", "#3c4a6b", [0.28, 0.14, 0.36], [x, 0.72, z - 0.12 * turn]],
]

const BAR = sculpt([
  ["round", WOOD, [6.4, 0.7, 4.6], [0, -0.23, 0]],
  // Posts and thatched roof
  ...[-1.7, 1.7].flatMap((x) => [-1.1, 1].map((z) => ["cylinder", DARK_WOOD, [0.16, 2.3, 0.16], [x, 1.25, z]])),
  ["cone", STRAW, [5.6, 1.5, 4.4], [0, 2.95, 0]],
  ["cone", "#d9ae55", [3.4, 1.2, 2.7], [0, 3.6, 0]],
  // Counter, shelf and bottles
  ["round", DARK_WOOD, [3.3, 0.8, 0.45], [0, 0.5, 0.75]],
  ["round", "#fff0d6", [3.6, 0.1, 0.7], [0, 0.94, 0.8]],
  ["box", DARK_WOOD, [3, 1.5, 0.2], [0, 0.85, -1.1]],
  ["box", WOOD, [2.8, 0.07, 0.4], [0, 1.0, -0.95]],
  ["box", WOOD, [2.8, 0.07, 0.4], [0, 1.45, -0.95]],
  ...Array.from({ length: 14 }, (_, i) => [
    "cylinder", BOTTLES[i % 5], [0.12, 0.28, 0.12], [-1.2 + (i % 7) * 0.4, i < 7 ? 1.18 : 1.63, -0.93],
  ]),
  ...[-1.1, 0.2, 1.2].map((x, i) => ["cylinder", BOTTLES[i + 1], [0.12, 0.2, 0.12], [x, 1.08, 0.85]]),
  // Stools, two guests and the bartender
  ...[-1.2, -0.4, 0.4, 1.2].flatMap((x) => [
    ["cylinder", "#ff7a5c", [0.38, 0.1, 0.38], [x, 0.62, 1.5]],
    ["cylinder", DARK_WOOD, [0.08, 0.5, 0.08], [x, 0.36, 1.5]],
  ]),
  ...guest(-1.2, 1.5, "#58b7e8", "#e0a67c", -1),
  ...guest(0.4, 1.5, "#ff9fc0", "#8a5636", -1),
  ...guest(0.1, -0.2, "#ffffff", "#f6d0b1", 1),
])

// BAR in block letters: [centre x, centre y, width, height] on a small grid.
const STROKES = [
  [-0.86, 0, 0.12, 0.8], [-0.62, 0.34, 0.42, 0.12], [-0.62, 0, 0.42, 0.12], [-0.62, -0.34, 0.42, 0.12],
  [-0.42, 0.17, 0.12, 0.26], [-0.42, -0.17, 0.12, 0.26],
  [-0.2, 0, 0.12, 0.8], [0, 0.34, 0.42, 0.12], [0, -0.02, 0.42, 0.12], [0.2, 0, 0.12, 0.8],
  [0.44, 0, 0.12, 0.8], [0.66, 0.34, 0.42, 0.12], [0.66, 0, 0.42, 0.12], [0.86, 0.17, 0.12, 0.26],
  [0.8, -0.22, 0.12, 0.42],
]
const BAR_LIGHTS = sculpt([
  ...STROKES.map(([x, y, w, h]) => ["box", "#ff5c8a", [w * 1.3, h * 1.3, 0.08], [x * 1.3, 2.75 + y * 1.3, 2.06]]),
  ...Array.from({ length: 9 }, (_, i) => ["bead", "#ffd98a", [0.14, 0.14, 0.14], [-2 + i * 0.5, 2.02 - Math.sin((i / 8) * Math.PI) * 0.18, 1.35]]),
])
const BAR_POOL = new THREE.PlaneGeometry(9, 8).rotateX(-Math.PI / 2).translate(0, 0.16, 0.8)

const PARASOL_COLORS = ["#ff6b5e", "#4fb3e8", "#ffc94d"]
const PARASOL_SETS = PARASOL_COLORS.map((color, i) => ({
  items: PARASOLS.filter((_, n) => n % PARASOL_COLORS.length === i),
  geometry: sculpt([
    ["cylinder", "#f7f1e6", [0.09, 2.2, 0.09], [0, 1, 0]],
    ["cone", color, [2.6, 0.62, 2.6], [0, 2.15, 0]],
    ["cone", "#fffaf0", [1.3, 0.4, 1.3], [0, 2.36, 0]],
    ...[-0.75, 0.75].flatMap((x) => [
      ["round", "#fffaf0", [0.62, 0.12, 1.5], [x, 0.3, 0.3]],
      ["round", "#fffaf0", [0.62, 0.12, 0.7], [x, 0.5, -0.62], [0.7, 0, 0]],
      ["round", color, [0.5, 0.05, 0.9], [x, 0.38, 0.45]],
    ]),
  ]),
}))

const PIER = sculpt([
  ["round", WOOD, [1.5, 0.16, 9], [0, 0.02, 3.6]],
  ...[0, 2.6, 5.2, 7.8].flatMap((z) => [-0.75, 0.75].map((x) => ["cylinder", DARK_WOOD, [0.2, 2.4, 0.2], [x, -0.75, z]])),
])
const MOORED = [[1.7, 5.4, 0.12], [1.7, 7.6, -0.1], [-1.7, 6.6, 0.08]].map(([x, z, rotation]) => ({
  x: JETTY.x + x, y: WATER_Y + 0.05, z: JETTY.z + z, rotation,
}))

export default function Beach() {
  return (
    <>
      <Instances geometry={BAR} items={BARS} castShadow receiveShadow />
      <Instances geometry={BAR_LIGHTS} material={GLOW} items={BARS} />
      <Instances geometry={BAR_POOL} material={LIGHT_POOL} items={BARS} renderOrder={2} />
      {PARASOL_SETS.map(({ geometry, items }, i) => (
        <Instances key={i} geometry={geometry} items={items} castShadow receiveShadow />
      ))}
      <Instances geometry={PIER} items={[JETTY]} castShadow receiveShadow />
      <Instances geometry={JETSKI_BODY} items={MOORED} castShadow />
    </>
  )
}
