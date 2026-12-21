import { useEffect, useMemo, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import { useGLTF } from "@react-three/drei"
import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { MEGA, PLOT_Y } from "../utils/layout"
import { FLAT_PAINT, WINDOWS } from "./materials"
import { paintGeometry, sculpt } from "./sculpt"
import { useDispose } from "./useDispose"

const model = (name) => `/models/${name}.glb`
const MODELS = {
  small: ["Small Building", "Small Building-Rq572hdKEz", "Small Building-t9j9Lof5ul"].map(model),
  large: ["Large Building", "Large Building-1bt4yYKmuK", "Large Building-3IhrYZp6tP"].map(model),
  skyscraper: ["Skyscraper", "Skyscraper-obYD8hWLTZ", "Skyscraper-BwEXdOoUSO", "Skyscraper-PsPe0MzK0E"].map(model),
}
const ALL_MODELS = Object.values(MODELS).flat()
ALL_MODELS.forEach((path) => useGLTF.preload(path))

const GLASS = "#a9d8f0"

function cottage(facade, roof) {
  return {
    walls: sculpt([
      ["box", facade, [2, 1.1, 1.7], [0, 0.55, 0]],
      ["gable", roof, [2.5, 0.85, 2], [0, 1.5, 0]],
      ["box", "#fff6e8", [0.24, 0.7, 0.24], [0.6, 1.7, -0.4]],
      ["round", "#8a5340", [0.4, 0.72, 0.1], [0, 0.36, 0.86]],
      ["box", "#fff6e8", [0.54, 0.08, 0.3], [0, 0.8, 0.95]],
    ]),
    glass: sculpt([
      ["box", GLASS, [0.42, 0.42, 0.06], [-0.62, 0.62, 0.85]],
      ["box", GLASS, [0.42, 0.42, 0.06], [0.62, 0.62, 0.85]],
      ["box", GLASS, [2.04, 0.4, 0.5], [0, 0.62, 0]],
    ]),
  }
}

// A stepped glass giant for exceptional days.
function megaTower(seed, facade, height) {
  const tint = ["#5fc3e8", "#58d0c0", "#8fa6f2", "#ffc46b"][seed % 4]
  const cream = "#fff6e8"
  const walls = [
    ["round", facade, [3.4, 2, 3.4], [0, 1, 0]],
    ["box", "#7d4c3c", [1.1, 1.1, 0.1], [0, 0.55, 1.71]],
    ["box", cream, [1.6, 0.14, 0.7], [0, 1.25, 1.9]],
  ]
  const glass = []
  let y = 2
  for (const [width, share] of [[2.9, 0.4], [2.35, 0.27], [1.75, 0.18], [1.1, 0.09]]) {
    const tall = (height - 2) * share
    glass.push(["box", tint, [width, tall, width], [0, y + tall / 2, 0]])
    for (const x of [-1, 1]) {
      for (const z of [-1, 1]) {
        walls.push(["box", cream, [0.2, tall, 0.2], [(x * width) / 2, y + tall / 2, (z * width) / 2]])
      }
    }
    y += tall
    walls.push(["box", cream, [width + 0.3, 0.26, width + 0.3], [0, y, 0]])
    walls.push(["box", facade, [width - 0.1, 0.1, width - 0.1], [0, y + 0.15, 0]])
  }
  walls.push(["cone", "#ffc63d", [0.42, height - y + 1.5, 0.42], [0, y + (height - y + 1.5) / 2, 0]])
  return { walls: sculpt(walls), glass: sculpt(glass) }
}

// Recolours one of the .glb buildings and stretches it to the height its day deserves.
function tower(scene, facade, roof, height) {
  const colors = { window: GLASS, door: "#7d4c3c", border: "#fff6e8", trim: "#fdeedd", roof, _defaultMat: facade }
  const box = new THREE.Box3().setFromObject(scene)
  const size = box.getSize(new THREE.Vector3())
  const center = box.getCenter(new THREE.Vector3())
  const width = Math.min(2.4, 2.8 / Math.max(size.x, size.z))
  const fit = new THREE.Matrix4()
    .makeScale(width, height / size.y, width)
    .multiply(new THREE.Matrix4().makeTranslation(-center.x, -box.min.y, -center.z))

  const walls = []
  const glass = []
  scene.updateMatrixWorld(true)
  scene.traverse((mesh) => {
    if (!mesh.isMesh) return
    const source = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute("position", source.attributes.position.clone())
    geometry.setAttribute("normal", source.attributes.normal.clone())
    geometry.applyMatrix4(mesh.matrixWorld).applyMatrix4(fit)
    const { name } = mesh.material
    paintGeometry(geometry, colors[name] ?? facade)
    ;(name === "window" ? glass : walls).push(geometry)
  })
  return { walls: mergeGeometries(walls), glass: mergeGeometries(glass) }
}

// Bakes a month of buildings into two meshes, walls and glass, noting which vertices belong
// to which building so that one can collapse on its own.
function createDistrict(plots, scenes, climate) {
  const walls = []
  const glass = []
  const slices = new Map()
  const start = { walls: 0, glass: 0 }
  for (const { id, x, z, rotation, count, height, seed } of plots) {
    const facade = climate.facades[seed % climate.facades.length]
    let building
    if (count >= MEGA) {
      building = megaTower(seed, facade, height)
    } else if (count === 1) {
      building = cottage(facade, climate.roof)
    } else {
      const paths = MODELS[count >= 7 ? "skyscraper" : count >= 4 ? "large" : "small"]
      building = tower(scenes[paths[(seed >> 4) % paths.length]], facade, climate.roof, height)
    }
    const place = new THREE.Matrix4().makeRotationY(rotation).setPosition(x, 0, z)
    walls.push(building.walls.applyMatrix4(place))
    glass.push(building.glass.applyMatrix4(place))
    const size = { walls: building.walls.attributes.position.count, glass: building.glass.attributes.position.count }
    slices.set(id, { x, z, height, start: { ...start }, size })
    start.walls += size.walls
    start.glass += size.glass
  }
  const geometry = { walls: mergeGeometries(walls), glass: mergeGeometries(glass) }
  const original = {
    walls: geometry.walls.attributes.position.array.slice(),
    glass: geometry.glass.attributes.position.array.slice(),
  }
  return { ...geometry, slices, original }
}

// Moves one building's vertices to how it looks at t, from standing (0) to gone (1).
function collapse(district, id, t) {
  const { x, z, height, start, size } = district.slices.get(id)
  const sink = t * t * height
  const rattle = Math.sin(t * 70) * 0.09 * (1 - t)
  const lean = t * 0.16 * (id % 2 ? 1 : -1)
  for (const part of ["walls", "glass"]) {
    const attribute = district[part].attributes.position
    const from = district.original[part]
    const first = start[part] * 3
    const length = size[part] * 3
    for (let i = first; i < first + length; i += 3) {
      const y = Math.max(0, from[i + 1] - sink)
      attribute.array[i] = t >= 1 ? x : from[i] + rattle + y * lean
      attribute.array[i + 1] = t >= 1 ? 0 : y
      attribute.array[i + 2] = t >= 1 ? z : from[i + 2] + rattle
    }
    attribute.addUpdateRange(first, length)
    attribute.needsUpdate = true
  }
}

function District({ plots, scenes, climate, delay, ruins }) {
  const ref = useRef(null)
  const age = useRef(-delay)
  const district = useMemo(() => createDistrict(plots, scenes, climate), [plots, scenes, climate])
  const { walls, glass } = district
  const falling = useRef(new Map()) // building id -> how far it has collapsed, 0 to 1

  useEffect(() => {
    for (const id of ruins) {
      if (!district.slices.has(id)) continue
      // Already down before the district was redrawn for another climate.
      if (falling.current.get(id) >= 1) collapse(district, id, 1)
      else if (!falling.current.has(id)) falling.current.set(id, 0)
    }
  }, [district, ruins])

  useDispose(walls)
  useDispose(glass)

  // Buildings rise out of the ground with a slight overshoot.
  useFrame((_, dt) => {
    falling.current.forEach((t, id) => {
      if (t >= 1) return
      const next = Math.min(1, t + Math.min(dt, 0.05) / 1.1)
      falling.current.set(id, next)
      collapse(district, id, next)
    })
    if (age.current >= 1) return
    age.current = Math.min(1, age.current + Math.min(dt, 0.05) * 0.95)
    const t = Math.max(0, age.current) - 1
    ref.current.scale.y = Math.max(0.001, 1 + 2.3 * t ** 3 + 1.3 * t ** 2)
  })

  return (
    <group ref={ref} position-y={PLOT_Y} scale-y={0.001} dispose={null}>
      <mesh geometry={walls} material={FLAT_PAINT} castShadow receiveShadow />
      <mesh geometry={glass} material={WINDOWS} receiveShadow />
    </group>
  )
}

export default function Buildings({ plots, climate, cityKey, ruins }) {
  const models = useGLTF(ALL_MODELS)
  const scenes = useMemo(
    () => Object.fromEntries(ALL_MODELS.map((path, i) => [path, models[i].scene])),
    [models],
  )
  const districts = useMemo(
    () => [0, 1, 2].map((month) => plots.filter((p) => p.month === month && p.count > 0)),
    [plots],
  )

  return districts.map(
    (district, month) =>
      district.length > 0 && (
        <District
          key={`${cityKey}-${month}`}
          plots={district}
          scenes={scenes}
          climate={climate}
          delay={0.25 + month * 0.22}
          ruins={ruins}
        />
      ),
  )
}
