import { useEffect, useLayoutEffect, useMemo, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import { board, held, listenToKeys, player, RIDES, stepJetski, stepPlayer } from "./drive"
import { GLOW, LIGHT_POOL, PAINT } from "./materials"
import {
  BEAM, BIKE_BODY, BIKE_LIGHTS, BIKE_WHEEL, JETSKI_BODY, JETSKI_LIGHTS, JETSKI_RIDER, PLAYER_BODY, PLAYER_LIGHTS, PLAYER_WHEEL,
} from "./vehicles"

// Front wheels first: those with a positive z steer.
const LOOKS = {
  car: {
    body: PLAYER_BODY, lights: PLAYER_LIGHTS, wheel: PLAYER_WHEEL, size: 0.22,
    wheels: [[-0.47, 0.66], [0.47, 0.66], [-0.47, -0.66], [0.47, -0.66]],
  },
  bike: { body: BIKE_BODY, lights: BIKE_LIGHTS, wheel: BIKE_WHEEL, size: 0.31, wheels: [[0, 0.8], [0, -0.66]] },
  jetski: { body: JETSKI_BODY, rider: JETSKI_RIDER, lights: JETSKI_LIGHTS, wheels: [] },
}

function pose(car, wheels, look, dt) {
  car.position.set(player.x, player.y, player.z)
  car.rotation.set(player.pitch, player.yaw, player.roll, "YXZ")
  look.wheels.forEach(([, z], i) => {
    const wheel = wheels[i]
    wheel.rotation.order = "YXZ"
    wheel.rotation.x += (player.speed * dt) / look.size
    if (z > 0) wheel.rotation.y = player.steer * 0.45
  })
}

// The car, bike or jet ski the user drives. onPlace gets the plot it is passing, or null in the
// countryside; onRam, set in destruction mode, gets a building hit at speed.
export default function PlayerCar({ driving, vehicle, plan, scenery, ruins, effects, onPlace, onRam }) {
  const look = LOOKS[vehicle]
  const car = useRef(null)
  const wheels = useRef([])
  const place = useRef(null)

  const obstacles = useMemo(
    () => ({
      buildings: plan.plots.filter((p) => p.count > 0 && !ruins.has(p.id)),
      trees: [...plan.greenery, ...scenery].filter((t) => t.radius >= 0.3 && t.radius !== 0.6),
    }),
    [plan, scenery, ruins],
  )

  useEffect(() => {
    if (driving) return listenToKeys()
  }, [driving])

  useLayoutEffect(() => board(vehicle), [vehicle])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    if (!driving) held.clear()
    if (vehicle === "jetski") stepJetski(dt, effects.spray)
    else stepPlayer(dt, RIDES[vehicle], obstacles, onRam)
    pose(car.current, wheels.current, look, dt)

    if (!driving) return
    let nearest = null
    let best = 4.6
    for (const plot of plan.plots) {
      const distance = Math.hypot(plot.x - player.x, plot.z - player.z)
      if (plot.day && distance < best) {
        best = distance
        nearest = plot
      }
    }
    if (nearest !== place.current) {
      place.current = nearest
      onPlace(nearest)
    }
  })

  return (
    <group ref={car} dispose={null}>
      <mesh geometry={look.body} material={PAINT} castShadow />
      {look.rider && <mesh geometry={look.rider} material={PAINT} castShadow />}
      <mesh geometry={look.lights} material={GLOW} />
      <mesh geometry={BEAM} material={LIGHT_POOL} />
      {look.wheels.map(([x, z], i) => (
        <mesh
          key={`${vehicle}-${i}`}
          ref={(mesh) => { if (mesh) wheels.current[i] = mesh }}
          geometry={look.wheel}
          material={PAINT}
          position={[x, look.size, z]}
          castShadow
        />
      ))}
    </group>
  )
}
