import { useEffect, useRef } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import { OrbitControls } from "@react-three/drei"
import * as THREE from "three"
import { player } from "./drive"

const HOME = new THREE.Vector3(1, 7, 0)
const DIRECTION = new THREE.Vector3(0.36, 0.56, 0.86).normalize()

// Far enough back for the whole city to fit, whatever the window's shape.
function homePosition(aspect) {
  const distance = THREE.MathUtils.clamp(212 / aspect, 116, 235)
  return DIRECTION.clone().multiplyScalar(distance).add(HOME)
}

const eye = new THREE.Vector3()
const look = new THREE.Vector3()

function chase(camera, controls, dt, aspect) {
  const fx = Math.sin(player.yaw)
  const fz = Math.cos(player.yaw)
  // Hang further back in tall, narrow windows.
  const room = Math.max(1, 1.5 / aspect) ** 0.6
  const back = (6 + Math.abs(player.speed) * 0.12) * room
  eye.set(player.x - fx * back, player.y + 3.4 * room, player.z - fz * back)
  look.set(player.x + fx * 4, player.y + 1.5, player.z + fz * 4)
  camera.position.lerp(eye, 1 - Math.exp(-dt * 4.5))
  controls.target.lerp(look, 1 - Math.exp(-dt * 8))
  camera.lookAt(controls.target)
}

function fly(camera, controls, flight, dt) {
  const k = 1 - Math.exp(-dt * 2.4)
  camera.position.lerp(flight.current, k)
  controls.target.lerp(HOME, k)
  if (camera.position.distanceTo(flight.current) < 0.5) flight.current = null
}

// mode: "landing" circles slowly, "explore" lets the user orbit, "drive" follows the car.
export default function CameraRig({ mode, effects }) {
  const controls = useRef(null)
  const flight = useRef(null)
  const aspect = useThree((state) => state.size.width / state.size.height)

  useEffect(() => {
    flight.current = mode === "drive" ? null : homePosition(aspect)
  }, [mode, aspect])

  useFrame(({ camera, clock }, delta) => {
    const dt = Math.min(delta, 0.05)
    if (mode === "drive") {
      chase(camera, controls.current, dt, aspect)
    } else if (flight.current) {
      fly(camera, controls.current, flight, dt)
    }
    // lookAt() resets the roll every frame, so this never builds up.
    if (effects.shake > 0) camera.rotateZ(Math.sin(clock.elapsedTime * 55) * effects.shake ** 2 * 0.022)
  })

  return (
    <OrbitControls
      ref={controls}
      target={HOME.toArray()}
      enabled={mode !== "drive"}
      enableZoom={mode === "explore"}
      enablePan={mode === "explore"}
      autoRotate={mode === "landing"}
      autoRotateSpeed={0.35}
      onStart={() => { flight.current = null }}
      enableDamping
      dampingFactor={0.07}
      maxPolarAngle={Math.PI / 2.25}
      minDistance={14}
      maxDistance={240}
    />
  )
}
