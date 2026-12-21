import * as THREE from "three"
import { BLOCKS_X, BLOCKS_Z, ROAD, ROAD_Y, roadX, roadZ } from "../utils/layout"
import { mulberry32 } from "../utils/random"
import { GLOW, LIGHT_POOL, PAINT } from "./materials"
import { BEAM, VEHICLES } from "./vehicles"

const DRIVE_ON = 1 // 1 = left-hand traffic (India, UK), -1 = right-hand (US, Europe)
const LANE = ROAD / 4
const COLORS = ["#ff6b5e", "#ffc94d", "#4fb3e8", "#ffffff", "#6fcf97", "#b18cf0", "#ff9f68", "#4b5a78"]
const FLEET = { car: 17, van: 6, bus: 3 }
const DIRECTIONS = [[1, 0], [-1, 0], [0, 1], [0, -1]]

function stretch(node, [dx, dz]) {
  const side = [dz * LANE * DRIVE_ON, -dx * LANE * DRIVE_ON]
  const from = [roadX(node[0]), roadZ(node[1])]
  const to = [roadX(node[0] + dx), roadZ(node[1] + dz)]
  const gap = ROAD / 2
  return {
    end: [node[0] + dx, node[1] + dz],
    a: new THREE.Vector2(from[0] + dx * gap + side[0], from[1] + dz * gap + side[1]),
    b: new THREE.Vector2(to[0] - dx * gap + side[0], to[1] - dz * gap + side[1]),
  }
}

// Cars roam the street grid, turning at random. avoid is an optional { x, z } to stop for.
export function createTraffic(seed) {
  const rand = mulberry32(seed)
  const group = new THREE.Group()

  const nextDirection = (node, current) => {
    const options = DIRECTIONS.filter(([dx, dz]) => {
      const i = node[0] + dx
      const j = node[1] + dz
      const uTurn = current && dx === -current[0] && dz === -current[1]
      return i >= 0 && i <= BLOCKS_X && j >= 0 && j <= BLOCKS_Z && !uTurn
    })
    return options[Math.floor(rand() * options.length)]
  }

  const cars = []
  for (const [type, count] of Object.entries(FLEET)) {
    const { body, lights, length } = VEHICLES[type]
    const meshes = [[body, PAINT], [lights, GLOW], [BEAM, LIGHT_POOL]].map(([geometry, material]) => {
      const mesh = new THREE.InstancedMesh(geometry, material, count)
      mesh.frustumCulled = false
      group.add(mesh)
      return mesh
    })
    meshes[0].castShadow = true

    for (let index = 0; index < count; index++) {
      const node = [Math.floor(rand() * (BLOCKS_X + 1)), Math.floor(rand() * (BLOCKS_Z + 1))]
      const direction = nextDirection(node)
      const road = stretch(node, direction)
      const colors = type === "bus" ? ["#ff6b5e", "#4fb3e8"] : COLORS
      meshes[0].setColorAt(index, new THREE.Color(colors[Math.floor(rand() * colors.length)]))
      cars.push({
        meshes,
        index,
        direction,
        road,
        turn: null, // the curve through a junction, while on one
        s: rand() * road.a.distanceTo(road.b),
        speed: 0,
        top: type === "bus" ? 3.2 : 4 + rand() * 2,
        length,
        position: road.a.clone(),
        forward: new THREE.Vector2(...direction),
        waited: 0,
        patience: 0,
      })
    }
  }

  function blocked(car, avoid) {
    const ahead = (x, z, reach) => {
      const dx = x - car.position.x
      const dz = z - car.position.y
      const along = dx * car.forward.x + dz * car.forward.y
      return along > 0 && along < reach && Math.abs(dx * car.forward.y - dz * car.forward.x) < 1
    }
    // After a while, edge forward regardless, so junctions can't deadlock.
    if (car.patience > 0) return false
    if (avoid && ahead(avoid.x, avoid.z, car.length / 2 + 2.6)) return true
    return cars.some(
      (other) => other !== car && ahead(other.position.x, other.position.y, (car.length + other.length) / 2 + 1),
    )
  }

  function follow(car) {
    if (!car.turn) {
      const length = car.road.a.distanceTo(car.road.b)
      if (car.s < length) {
        car.position.lerpVectors(car.road.a, car.road.b, car.s / length)
        car.forward.set(...car.direction)
        return
      }
      car.s -= length
      const direction = nextDirection(car.road.end, car.direction)
      const road = stretch(car.road.end, direction)
      const straight = direction[0] === car.direction[0] && direction[1] === car.direction[1]
      const from = car.road.b
      const reach = road.a.clone().sub(from).dot(car.forward)
      const corner = straight ? from.clone().lerp(road.a, 0.5) : from.clone().addScaledVector(car.forward, reach)
      const curve = new THREE.QuadraticBezierCurve(from, corner, road.a)
      car.turn = { curve, length: curve.getLength(), road, direction }
    }
    const { curve, length, road, direction } = car.turn
    if (car.s >= length) {
      Object.assign(car, { s: car.s - length, road, direction, turn: null })
      follow(car)
      return
    }
    curve.getPoint(car.s / length, car.position)
    curve.getTangent(car.s / length, car.forward)
  }

  const dummy = new THREE.Object3D()

  function update(dt, avoid) {
    for (const car of cars) {
      const stop = blocked(car, avoid)
      car.waited = stop ? car.waited + dt : 0
      if (car.waited > 2.5) {
        car.patience = 1.6
        car.waited = 0
      }
      car.patience = Math.max(0, car.patience - dt)
      const goal = stop ? 0 : car.turn ? car.top * 0.6 : car.top
      car.speed = THREE.MathUtils.damp(car.speed, goal, stop ? 9 : 2.5, dt)
      car.s += car.speed * dt
      follow(car)

      dummy.position.set(car.position.x, ROAD_Y, car.position.y)
      dummy.rotation.y = Math.atan2(car.forward.x, car.forward.y)
      dummy.updateMatrix()
      for (const mesh of car.meshes) {
        mesh.setMatrixAt(car.index, dummy.matrix)
        mesh.instanceMatrix.needsUpdate = true
      }
    }
  }

  update(0)
  return { group, update }
}
