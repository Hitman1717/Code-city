import { useRef } from "react"
import { useFrame } from "@react-three/fiber"
import { Stars } from "@react-three/drei"
import * as THREE from "three"
import { setNight, uniforms } from "./materials"

const skyMaterial = new THREE.ShaderMaterial({
  uniforms,
  side: THREE.BackSide,
  depthWrite: false,
  vertexShader: `
    varying vec3 vDir;
    void main() {
      vDir = normalize(position);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `
    uniform vec3 uTop, uHorizon, uSunDir, uSunColor;
    uniform float uNight;
    varying vec3 vDir;
    void main() {
      vec3 dir = normalize(vDir);
      vec3 color = mix(uHorizon, uTop, pow(clamp(dir.y * 1.5, 0.0, 1.0), 0.65));
      float sun = max(dot(dir, uSunDir), 0.0);
      color += uSunColor * (pow(sun, 8.0) * 0.16 + pow(sun, 90.0) * 0.35);
      color += uSunColor * smoothstep(0.9991, 0.9995, sun) * 2.0;
      gl_FragColor = vec4(color, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
})

const target = new THREE.Color()

// Eases the whole scene towards an atmosphere from climates.js.
function ease(goal, dt, { scene, sun, sky }) {
  const k = 1 - Math.exp(-dt * 2.6)
  const blend = (color, value) => color.lerp(target.set(value), k)

  uniforms.uTime.value += dt
  blend(uniforms.uTop.value, goal.sky.top)
  blend(uniforms.uHorizon.value, goal.sky.horizon)
  blend(uniforms.uShallow.value, goal.water.shallow)
  blend(uniforms.uDeep.value, goal.water.deep)
  blend(uniforms.uSunColor.value, goal.sunColor)
  setNight(THREE.MathUtils.lerp(uniforms.uNight.value, goal.night, k))
  scene.fog.color.copy(uniforms.uHorizon.value)

  sun.position.x += (goal.sun[0] - sun.position.x) * k
  sun.position.y += (goal.sun[1] - sun.position.y) * k
  sun.position.z += (goal.sun[2] - sun.position.z) * k
  uniforms.uSunDir.value.copy(sun.position).normalize()
  blend(sun.color, goal.sunColor)
  sun.intensity += (goal.sunPower - sun.intensity) * k
  blend(sky.color, goal.skyLight)
  blend(sky.groundColor, goal.groundLight)
  sky.intensity += (goal.ambient - sky.intensity) * k
}

export default function Atmosphere({ atmosphere }) {
  const sun = useRef(null)
  const sky = useRef(null)

  const frame = useRef(0)

  useFrame(({ scene, gl }, dt) => {
    ease(atmosphere, Math.min(dt, 0.1), { scene, sun: sun.current, sky: sky.current })
    // Redrawing shadows every other frame looks the same and nearly halves their cost.
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = frame.current++ % 2 === 0
  })

  return (
    <>
      <fog attach="fog" args={["#d9f1fb", 170, 520]} />
      <mesh material={skyMaterial} renderOrder={-1} dispose={null}>
        <sphereGeometry args={[700, 32, 24]} />
      </mesh>
      {atmosphere.night === 1 && <Stars radius={320} depth={60} count={2500} factor={9} saturation={0} fade />}
      <hemisphereLight ref={sky} intensity={1.7} />
      <directionalLight
        ref={sun}
        position={[48, 70, 46]}
        intensity={3}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.06}
        shadow-camera-near={1}
        shadow-camera-far={240}
        shadow-camera-left={-88}
        shadow-camera-right={88}
        shadow-camera-top={66}
        shadow-camera-bottom={-66}
      />
    </>
  )
}
