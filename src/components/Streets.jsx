import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import * as THREE from "three"
import { LAMPS } from "../utils/cityPlan"
import {
  BLOCKS, BLOCKS_X, BLOCKS_Z, BLOCK_D, BLOCK_W, CITY_D, CITY_W, districtX,
  PLOT, PLOT_Y, ROAD, ROAD_Y, roadX, roadZ, WALK_Y,
} from "../utils/layout"
import { GLOW, LIGHT_POOL, PAINT } from "./materials"
import { sculpt } from "./sculpt"
import { useDispose } from "./useDispose"

const PAINT_COLOR = "#f4f1ea"

function roadMarkings() {
  const marks = []
  const mark = (x, z, w, d) => marks.push(["box", PAINT_COLOR, [w, 0.02, d], [x, ROAD_Y + 0.005, z]])

  // Dashed centre lines, then a zebra crossing at each end of every stretch of road.
  for (let j = 0; j <= BLOCKS_Z; j++) {
    for (const { x } of BLOCKS.slice(0, BLOCKS_X)) {
      for (const dash of [-1.5, -0.5, 0.5, 1.5]) mark(x + dash * 2.5, roadZ(j), 1.2, 0.12)
      for (const end of [-1, 1]) {
        for (let s = -1.5; s <= 1.5; s++) mark(x + end * (BLOCK_W / 2 - 0.45), roadZ(j) + s * 0.85, 0.75, 0.42)
      }
    }
  }
  for (let i = 0; i <= BLOCKS_X; i++) {
    for (let j = 0; j < BLOCKS_Z; j++) {
      const z = roadZ(j) + (ROAD + BLOCK_D) / 2
      for (const dash of [-1, 0, 1]) mark(roadX(i), z + dash * 2.3, 0.12, 1.1)
      for (const end of [-1, 1]) {
        for (let s = -1.5; s <= 1.5; s++) mark(roadX(i) + s * 0.85, z + end * (BLOCK_D / 2 - 0.45), 0.42, 0.75)
      }
    }
  }
  return marks
}

function createStreets(plots, colors) {
  return sculpt([
    ["round", colors.asphalt, [CITY_W, 0.3, CITY_D], [0, ROAD_Y - 0.15, 0]],
    ...roadMarkings(),
    ...BLOCKS.map(({ x, z }) => ["round", colors.walk, [BLOCK_W, 0.4, BLOCK_D], [x, WALK_Y - 0.2, z]]),
    ...plots.map(({ x, z, count }) => [
      "box",
      count ? colors.paving : colors.lawn,
      // Lawns meet edge to edge, so neighbouring days off join into one park.
      [count ? PLOT - 0.16 : PLOT, 0.1, count ? PLOT - 0.16 : PLOT],
      [x, WALK_Y - 0.01, z],
    ]),
  ])
}

export function Instances({ geometry, material = PAINT, items, ...props }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    if (!ref.current) return
    const dummy = new THREE.Object3D()
    items.forEach((item, i) => {
      dummy.position.set(item.x, item.y, item.z)
      dummy.rotation.y = item.rotation
      dummy.updateMatrix()
      ref.current.setMatrixAt(i, dummy.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.computeBoundingSphere()
  }, [items])
  if (!items.length) return null
  return <instancedMesh key={items.length} ref={ref} args={[geometry, material, items.length]} dispose={null} {...props} />
}

const POST = "#3d4660"
const LAMP = sculpt([
  ["cylinder", POST, [0.2, 0.14, 0.2], [0, 0.07, 0]],
  ["cylinder", POST, [0.07, 1.9, 0.07], [0, 0.95, 0]],
  ["box", POST, [0.06, 0.06, 0.6], [0, 1.9, 0.25]],
])
const BULB = sculpt([["ball", "#ffd9a0", [0.24, 0.2, 0.24], [0, 1.8, 0.5]]])
const POOL = new THREE.PlaneGeometry(4.6, 4.6).rotateX(-Math.PI / 2).translate(0, -0.08, 0.7)

const WOOD = "#c98d5a"
const BENCH = sculpt([
  ["round", WOOD, [1.2, 0.07, 0.4], [0, 0.32, 0]],
  ["round", WOOD, [1.2, 0.3, 0.06], [0, 0.58, -0.2], [-0.15, 0, 0]],
  ["box", POST, [0.07, 0.3, 0.34], [-0.45, 0.15, 0]],
  ["box", POST, [0.07, 0.3, 0.34], [0.45, 0.15, 0]],
])
const FOUNTAIN = sculpt([
  ["cylinder", "#f2ebe0", [2.5, 0.36, 2.5], [0, 0.18, 0]],
  ["cylinder", "#74d3ea", [2.15, 0.06, 2.15], [0, 0.36, 0]],
  ["cylinder", "#f2ebe0", [0.32, 0.9, 0.32], [0, 0.6, 0]],
  ["cylinder", "#f2ebe0", [1.1, 0.14, 1.1], [0, 1, 0]],
  ["cylinder", "#74d3ea", [0.9, 0.05, 0.9], [0, 1.08, 0]],
  ["ball", "#c5f1fa", [0.32, 0.7, 0.32], [0, 1.3, 0]],
])

const RUBBLE = sculpt([
  ["box", "#b9aca4", [1.3, 0.5, 1], [-0.6, 0.18, 0.3], [0.2, 0.5, 0.3]],
  ["box", "#a3968f", [1, 0.6, 0.9], [0.7, 0.2, -0.4], [0.4, 1.1, -0.2]],
  ["box", "#d8ccc0", [0.8, 0.4, 0.7], [0.4, 0.2, 0.8], [-0.3, 0.2, 0.4]],
  ["box", "#8f8480", [0.7, 0.7, 0.7], [-0.5, 0.25, -0.8], [0.6, 0.4, 0.1]],
  ["box", "#c9bcb1", [0.5, 1.3, 0.16], [0.1, 0.5, -0.1], [0.3, 0.4, 0.35]],
  ["box", "#a3968f", [0.4, 0.35, 0.5], [1.2, 0.12, 0.7], [0.1, 0.8, 0.2]],
])

// The month's name, painted on the ground in front of its district.
function GroundSign({ text, x, color = "#ffffff" }) {
  const [texture, setTexture] = useState(null)

  useEffect(() => {
    let created
    let stale = false
    const font = '700 150px "Bricolage Grotesque Variable"'
    document.fonts.load(font).then(() => {
      if (stale) return
      const canvas = document.createElement("canvas")
      canvas.width = 1024
      canvas.height = 192
      const context = canvas.getContext("2d")
      context.font = font
      context.textAlign = "center"
      context.textBaseline = "middle"
      context.fillStyle = "#fff"
      context.fillText(text, 512, 100)
      created = new THREE.CanvasTexture(canvas)
      created.colorSpace = THREE.SRGBColorSpace
      created.anisotropy = 8
      setTexture(created)
    })
    return () => {
      stale = true
      created?.dispose()
    }
  }, [text])

  if (!texture) return null
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.16, CITY_D / 2 + 2.6]}>
      <planeGeometry args={[22, 4.1]} />
      <meshBasicMaterial map={texture} color={color} transparent depthWrite={false} />
    </mesh>
  )
}

export default function Streets({ plan, months, climate, ruins }) {
  const rubble = useMemo(
    () => plan.plots.filter((p) => ruins.has(p.id)).map((p) => ({ x: p.x, y: PLOT_Y, z: p.z, rotation: p.seed })),
    [plan, ruins],
  )
  const geometry = useMemo(() => createStreets(plan.plots, climate.streets), [plan, climate])
  useDispose(geometry)

  return (
    <>
      <mesh geometry={geometry} material={PAINT} receiveShadow dispose={null} />
      <Instances geometry={LAMP} items={LAMPS} castShadow />
      <Instances geometry={BULB} material={GLOW} items={LAMPS} />
      <Instances geometry={POOL} material={LIGHT_POOL} items={LAMPS} renderOrder={2} />
      <Instances geometry={BENCH} items={plan.benches} castShadow receiveShadow />
      <Instances geometry={FOUNTAIN} items={plan.fountains} castShadow receiveShadow />
      <Instances geometry={RUBBLE} items={rubble} castShadow receiveShadow />
      {months.map(({ name }, i) => <GroundSign key={name} text={name} x={districtX(i)} color={climate.sign} />)}
    </>
  )
}
