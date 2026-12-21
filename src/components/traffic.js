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

const CRASH_SPEED = 5
const FLIGHT = 1.15 // seconds in the air before the explosion
const FIRE = ["#ff7a1a", "#ffd166", "#6b5f63", "#ff4b2b"]

// Cars roam the street grid, turning at random, and stop for the player. A car hit at speed
// is thrown into the air, explodes, and comes back later somewhere else.
export function createTraffic(seed, effects) {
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
      const color = colors[Math.floor(rand() * colors.length)]
      meshes[0].setColorAt(index, new THREE.Color(color))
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
        color,
        flight: null, // set while thrown into the air
        away: 0, // seconds until a destroyed car returns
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
      (other) => other !== car && !other.flight && !other.away && ahead(other.position.x, other.position.y, (car.length + other.length) / 2 + 1),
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

  // Handles the player touching a car: a shove at low speed, a launch at high speed.
  function collide(car, player) {
    const dx = player.x - car.position.x
    const dz = player.z - car.position.y
    const { x: fx, y: fz } = car.forward
    const along = dx * fx + dz * fz
    const across = dx * fz - dz * fx
    const deepAlong = car.length / 2 + 0.75 - Math.abs(along)
    const deepAcross = 1.15 - Math.abs(across)
    if (deepAlong <= 0 || deepAcross <= 0) return

    if (Math.abs(player.speed) > CRASH_SPEED) {
      const push = player.speed * 0.9 + Math.sign(player.speed) * 6
      car.flight = {
        age: 0, y: ROAD_Y, vy: 14,
        vx: Math.sin(player.yaw) * push, vz: Math.cos(player.yaw) * push,
        yaw: Math.atan2(fx, fz), spin: rand() < 0.5 ? 5 : -5,
      }
      player.speed *= 0.45
      effects.thump()
      return
    }
    // Separate along whichever side is closest.
    if (deepAcross < deepAlong) {
      const side = Math.sign(across) || 1
      player.x += fz * side * deepAcross
      player.z -= fx * side * deepAcross
    } else {
      const end = Math.sign(along) || 1
      player.x += fx * end * deepAlong
      player.z += fz * end * deepAlong
    }
    player.speed *= 0.6
  }

  function fly(car, dt) {
    const { flight, position } = car
    flight.age += dt
    flight.vy -= 19 * dt
    flight.y += flight.vy * dt
    position.x += flight.vx * dt
    position.y += flight.vz * dt
    if (flight.age < FLIGHT) return
    effects.burst({ x: position.x, y: flight.y, z: position.y, height: 5 }, car.color, FIRE)
    car.flight = null
    car.away = 5
  }

  // Puts a destroyed car back on a road well away from the player.
  function comeBack(car, player) {
    let road
    let direction
    for (let i = 0; i < 12; i++) {
      const node = [Math.floor(rand() * (BLOCKS_X + 1)), Math.floor(rand() * (BLOCKS_Z + 1))]
      direction = nextDirection(node)
      road = stretch(node, direction)
      if (Math.hypot(road.a.x - player.x, road.a.y - player.z) > 28) break
    }
    Object.assign(car, { road, direction, turn: null, s: 0, speed: 0, away: 0 })
    follow(car)
  }

  const dummy = new THREE.Object3D()

  function place(car) {
    dummy.updateMatrix()
    for (const mesh of car.meshes) {
      mesh.setMatrixAt(car.index, dummy.matrix)
      mesh.instanceMatrix.needsUpdate = true
    }
  }

  // driving: whether the player is on the road, and so can crash into things
  function update(dt, player, driving) {
    for (const car of cars) {
      dummy.scale.setScalar(1)
      dummy.rotation.set(0, 0, 0)

      if (car.away) {
        car.away = Math.max(0, car.away - dt)
        if (car.away === 0) comeBack(car, player)
        dummy.scale.setScalar(0)
        place(car)
        continue
      }
      if (driving && !car.flight) collide(car, player)
      if (car.flight) {
        const { flight, position } = car
        dummy.position.set(position.x, flight.y, position.y)
        dummy.rotation.set(flight.age * flight.spin, flight.yaw, flight.age * flight.spin * 0.6)
        place(car)
        fly(car, dt)
        continue
      }

      const stop = blocked(car, player)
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
      place(car)
    }
  }

  return { group, update }
}
