import { useMemo } from "react"
import * as THREE from "three"
import { mulberry32 } from "../utils/random"
import { heightAt, inCity, shoreDistance } from "../utils/terrain"
import { FLAT_PAINT } from "./materials"
import { useDispose } from "./useDispose"

const CELL = 1.35
const X0 = -96
const Z0 = -68
const COLS = Math.ceil(192 / CELL)
const ROWS = Math.ceil(118 / CELL)

function createIsland(land) {
  const rand = mulberry32(5)
  // Nudge grid points so the facets look natural rather than like graph paper.
  const points = Array.from({ length: (COLS + 1) * (ROWS + 1) }, (_, n) => {
    let x = X0 + (n % (COLS + 1)) * CELL
    let z = Z0 + Math.floor(n / (COLS + 1)) * CELL
    const jitter = inCity(x, z, 3) ? 0 : CELL * 0.55
    x += (rand() - 0.5) * jitter
    z += (rand() - 0.5) * jitter
    return [x, heightAt(x, z), z]
  })

  const positions = []
  const colors = []
  const grass = land.grass.map((c) => new THREE.Color(c))
  const sand = new THREE.Color(land.sand)
  const rock = new THREE.Color(land.rock)
  const snow = new THREE.Color("#ffffff")
  const color = new THREE.Color()

  const triangle = (a, b, c) => {
    const x = (a[0] + b[0] + c[0]) / 3
    const y = (a[1] + b[1] + c[1]) / 3
    const z = (a[2] + b[2] + c[2]) / 3
    if (y < -4.5 || inCity(x, z, -3)) return
    const drop = Math.max(a[1], b[1], c[1]) - Math.min(a[1], b[1], c[1])

    if (shoreDistance(x, z) < 5.5) color.copy(sand)
    else if (y > land.snowLine && y > 6) color.copy(snow)
    else if (drop > 1.15 || y > 8) color.copy(rock)
    else color.copy(grass[0]).lerp(grass[1], 0.5 + 0.5 * Math.sin(x * 0.21 + Math.sin(z * 0.16) * 2))
    color.multiplyScalar(0.97 + rand() * 0.06)

    positions.push(...a, ...b, ...c)
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b)
  }

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const n = row * (COLS + 1) + col
      const [a, b, c, d] = [points[n], points[n + 1], points[n + COLS + 1], points[n + COLS + 2]]
      triangle(a, c, b)
      triangle(b, c, d)
    }
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

export default function Island({ land }) {
  const geometry = useMemo(() => createIsland(land), [land])
  useDispose(geometry)
  return <mesh geometry={geometry} material={FLAT_PAINT} castShadow receiveShadow dispose={null} />
}
