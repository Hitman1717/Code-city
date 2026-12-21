import { useMemo, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"
import { mulberry32 } from "../utils/random"
import { heightAt, WATER_Y } from "../utils/terrain"
import { uniforms } from "./materials"
import { sculpt } from "./sculpt"

const CLOUDS = 58 // where bolts start
const STEPS = 11
const SHOWN = 0.45 // seconds a bolt stays visible
const FLASH_SKY = new THREE.Color("#dfe9ff")

const BOLT = new THREE.MeshBasicMaterial({ color: "#f3f6ff", transparent: true, fog: false, depthWrite: false })

// A jagged path of thin boxes from the origin (the ground) up to y = 1, with a few branches.
function createBolt(seed) {
  const rand = mulberry32(seed)
  const parts = []
  const link = (from, to, thick) => {
    const dx = to[0] - from[0]
    const dy = to[1] - from[1]
    parts.push([
      "box", "#ffffff", [thick, Math.hypot(dx, dy) * 1.06, thick],
      [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 0], [0, 0, -Math.atan2(dx, dy)],
    ])
  }
  let at = [0, 0]
  for (let i = 1; i <= STEPS; i++) {
    const next = [at[0] + (rand() - 0.5) * 0.13, i / STEPS]
    link(at, next, 0.009 + (i / STEPS) * 0.005)
    if (i > 3 && rand() < 0.45) {
      let tip = next
      const side = rand() < 0.5 ? -1 : 1
      for (let j = 0; j < 3; j++) {
        const end = [tip[0] + side * (0.03 + rand() * 0.05), tip[1] - 0.04 - rand() * 0.05]
        link(tip, end, 0.006 - j * 0.0015)
        tip = end
      }
    }
    at = next
  }
  return sculpt(parts)
}

const BOLTS = [3, 14, 15, 92, 65].map(createBolt)

// Bolts hit the mountains behind the city or the sea around it, never the city itself.
function pickTarget() {
  const x = (Math.random() - 0.5) * 170
  const z = -38 - Math.random() * 45
  return [x, Math.max(WATER_Y, heightAt(x, z)), z]
}

// Lightning every few seconds, each with one soft flash and thunder that follows after a moment.
export default function Storm({ effects }) {
  const bolt = useRef(null)
  const light = useRef(null)
  const next = useRef({ wait: 2.5, age: SHOWN })
  const calm = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, [])

  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.05)
    const storm = next.current
    const mesh = bolt.current
    storm.wait -= dt
    storm.age += dt

    if (storm.wait <= 0) {
      storm.wait = 5 + Math.random() * 6
      storm.age = 0
      mesh.geometry = BOLTS[Math.floor(Math.random() * BOLTS.length)]
      mesh.position.set(...pickTarget())
      const height = CLOUDS - mesh.position.y
      mesh.scale.set(height * (Math.random() < 0.5 ? -1 : 1), height, height)
      // The bolt is flat, so turn it to the camera.
      mesh.rotation.y = Math.atan2(camera.position.x - mesh.position.x, camera.position.z - mesh.position.z)
      if (!calm) {
        light.current.intensity = 2.6
        // Atmosphere.jsx eases the sky back to normal by itself.
        uniforms.uTop.value.lerp(FLASH_SKY, 0.45)
        uniforms.uHorizon.value.lerp(FLASH_SKY, 0.6)
      }
      effects.thunder(0.5 + Math.random() * 0.9)
    }

    mesh.visible = storm.age < SHOWN
    BOLT.opacity = 1 - (storm.age / SHOWN) ** 3
    light.current.intensity = THREE.MathUtils.damp(light.current.intensity, 0, 5, dt)
  })

  return (
    <>
      <mesh ref={bolt} geometry={BOLTS[0]} material={BOLT} visible={false} frustumCulled={false} dispose={null} />
      <ambientLight ref={light} color="#cfdcff" intensity={0} />
    </>
  )
}
