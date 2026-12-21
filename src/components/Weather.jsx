import { useMemo, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"
import { mulberry32 } from "../utils/random"
import { DOT } from "./materials"

const HEIGHT = 34

function Particles({ weather, width, depth }) {
  const ref = useRef(null)
  const { count, colors, size, fall, drift } = weather

  const { positions, tints } = useMemo(() => {
    const rand = mulberry32(99)
    const positions = new Float32Array(count * 3)
    const tints = new Float32Array(count * 3)
    const palette = colors.map((c) => new THREE.Color(c))
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * width
      positions[i * 3 + 1] = rand() * HEIGHT
      positions[i * 3 + 2] = (rand() - 0.5) * depth
      palette[i % palette.length].toArray(tints, i * 3)
    }
    return { positions, tints }
  }, [count, colors, width, depth])

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1)
    const attribute = ref.current.geometry.attributes.position
    const p = attribute.array
    const time = clock.elapsedTime
    for (let i = 0; i < p.length; i += 3) {
      // Vary by index so particles don't move in lockstep.
      p[i] += (drift + Math.sin(time + i) * drift * 0.7) * dt
      p[i + 1] -= fall * (0.7 + (i % 7) * 0.1) * dt
      p[i + 2] += Math.cos(time * 0.8 + i) * drift * 0.4 * dt
      if (p[i + 1] < 0) p[i + 1] += HEIGHT
      if (p[i] > width / 2) p[i] -= width
    }
    attribute.needsUpdate = true
  })

  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[tints, 3]} />
      </bufferGeometry>
      <pointsMaterial map={DOT} vertexColors size={size} transparent depthWrite={false} />
    </points>
  )
}

// Rain is short slanted lines, two points each.
function Rain({ weather, width, depth }) {
  const ref = useRef(null)
  const { count, colors, fall, drift, streak } = weather

  const positions = useMemo(() => {
    const rand = mulberry32(7)
    const positions = new Float32Array(count * 6)
    for (let i = 0; i < positions.length; i += 6) {
      const x = (rand() - 0.5) * width
      const y = rand() * HEIGHT
      const z = (rand() - 0.5) * depth
      positions.set([x, y, z, x - (drift / fall) * streak, y + streak, z], i)
    }
    return positions
  }, [count, width, depth, fall, drift, streak])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    const attribute = ref.current.geometry.attributes.position
    const p = attribute.array
    for (let i = 0; i < p.length; i += 6) {
      const pace = 0.8 + (i % 5) * 0.1
      let dx = drift * pace * dt
      let dy = -fall * pace * dt
      if (p[i + 1] + dy < 0) {
        dy += HEIGHT
        dx -= (HEIGHT * drift) / fall
      }
      p[i] += dx
      p[i + 3] += dx
      p[i + 1] += dy
      p[i + 4] += dy
    }
    attribute.needsUpdate = true
  })

  return (
    <lineSegments ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color={colors[0]} transparent opacity={0.45} depthWrite={false} />
    </lineSegments>
  )
}

// Rain, snow, petals, leaves or blowing dust, depending on the climate's settings.
export default function Weather(props) {
  return props.weather.streak ? <Rain {...props} /> : <Particles {...props} />
}
