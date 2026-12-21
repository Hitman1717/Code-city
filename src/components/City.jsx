import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { Html, PerformanceMonitor } from "@react-three/drei"
import { Bloom, EffectComposer, ToneMapping } from "@react-three/postprocessing"
import { ToneMappingMode } from "postprocessing"
import * as THREE from "three"
import { planCity } from "../utils/cityPlan"
import { atmosphereFor } from "../utils/climates"
import { PLOT, PLOT_Y } from "../utils/layout"
import { scatterScenery } from "../utils/scatter"
import Atmosphere from "./Atmosphere"
import Beach from "./Beach"
import Buildings from "./Buildings"
import CameraRig from "./CameraRig"
import { createDestruction } from "./destruction"
import Island from "./Island"
import Living from "./Living"
import { GLOW } from "./materials"
import PlayerCar from "./PlayerCar"
import Scenery from "./Scenery"
import { sculpt } from "./sculpt"
import Storm from "./Storm"
import Streets from "./Streets"
import Water from "./Water"
import Weather from "./Weather"

// Renders at up to 60 frames a second, or 30 while the user is in another window. Fast
// monitors would otherwise keep the GPU flat out for no visible gain.
function Ticker() {
  const invalidate = useThree((state) => state.invalidate)
  useEffect(() => {
    let last = 0
    let request
    const tick = (now) => {
      request = requestAnimationFrame(tick)
      const interval = document.hasFocus() ? 1000 / 60 : 1000 / 30
      if (now - last < interval - 2) return
      // Carry the remainder over, so the average rate stays right on any monitor.
      last = Math.max(last + interval, now - interval)
      invalidate()
    }
    request = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(request)
  }, [invalidate])
  return null
}

function Effects({ effects }) {
  useFrame((_, dt) => effects.update(Math.min(dt, 0.05)))
  return <primitive object={effects.group} dispose={null} />
}

// Invisible boxes over every plot tell us which day the pointer is on.
// onStrike, set in destruction mode, gets a clicked building.
function DayPicker({ plots, ruins, describe, onStrike }) {
  const boxes = useRef(null)
  const [index, setIndex] = useState(null)

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()
    plots.forEach(({ id, x, z, height }, i) => {
      const tall = ruins.has(id) ? 0.8 : Math.max(height, 0.8)
      dummy.position.set(x, PLOT_Y + tall / 2, z)
      dummy.scale.set(PLOT * 0.9, tall, PLOT * 0.9)
      dummy.updateMatrix()
      boxes.current.setMatrixAt(i, dummy.matrix)
    })
    boxes.current.instanceMatrix.needsUpdate = true
    boxes.current.computeBoundingSphere()
  }, [plots, ruins])

  const plot = index === null ? null : plots[index]
  const tall = plot && !ruins.has(plot.id) ? plot.height : 0

  return (
    <>
      <instancedMesh
        ref={boxes}
        args={[null, null, plots.length]}
        visible={false}
        onPointerMove={(e) => {
          // Only the nearest building counts, not the ones behind it.
          e.stopPropagation()
          setIndex(e.instanceId)
        }}
        onPointerOut={() => setIndex(null)}
        onClick={(e) => {
          e.stopPropagation()
          // A drag that turns the camera isn't a click.
          if (e.delta < 6) onStrike?.(plots[e.instanceId])
        }}
      >
        <boxGeometry />
        <meshBasicMaterial />
      </instancedMesh>
      {plot?.day && (
        <>
          <mesh position={[plot.x, PLOT_Y + 0.05, plot.z]} rotation={[-Math.PI / 2, 0, Math.PI / 4]}>
            <ringGeometry args={[PLOT * 0.62, PLOT * 0.7, 4]} />
            <meshBasicMaterial color={onStrike ? "#ff3b30" : "#ffa116"} />
          </mesh>
          <Html position={[plot.x, PLOT_Y + tall + 1.6, plot.z]} center zIndexRange={[5, 0]} className="tip-anchor">
            <DayTip {...describe(plot)} />
          </Html>
        </>
      )}
    </>
  )
}

function DayTip({ title, detail }) {
  return (
    <div className="tip">
      <strong>{detail}</strong>
      <span>{title}</span>
    </div>
  )
}

const TROPHY = sculpt([
  ["cone", "#ffc63d", [1, 0.9, 1], [0, 0.45, 0]],
  ["cone", "#ffc63d", [1, 0.9, 1], [0, -0.45, 0], [Math.PI, 0, 0]],
])

// Floats above the busiest day of the year.
function BestDay({ plot }) {
  const ref = useRef(null)
  useFrame(({ clock }) => {
    ref.current.rotation.y = clock.elapsedTime * 1.5
    ref.current.position.y = PLOT_Y + plot.height + 2 + Math.sin(clock.elapsedTime * 2) * 0.25
  })
  return <mesh ref={ref} position={[plot.x, 0, plot.z]} geometry={TROPHY} material={GLOW} dispose={null} />
}

// months: three of { name, days: [submissions per day] }
// mode: "landing" | "explore" | "drive" (see CameraRig)
// ruins: ids of destroyed plots; wrecking: whether destruction mode is on
export default function City({
  months, cityKey, best, climate, time, mode, vehicle, ruins, wrecking, describe, onPlace, onDestroy,
}) {
  const plan = useMemo(() => planCity(months, climate, 4242), [months, climate])
  const scenery = useMemo(() => scatterScenery(climate.scenery, 1337), [climate])
  const plants = useMemo(() => [...scenery, ...plan.greenery], [scenery, plan])
  const atmosphere = useMemo(() => atmosphereFor(climate, time), [climate, time])
  // Sharpness follows the frame rate, so slower machines stay smooth.
  const maxDpr = Math.min(window.devicePixelRatio, 1.5)
  const [dpr, setDpr] = useState(maxDpr * 0.85)
  const effects = useMemo(() => createDestruction(), [])

  const wreck = useCallback(
    (plot) => {
      effects.burst(plot, climate.facades[plot.seed % climate.facades.length])
      onDestroy(plot.id)
    },
    [effects, climate, onDestroy],
  )
  const strike = useCallback(
    (plot) => {
      if (plot.count && !ruins.has(plot.id)) effects.strike(plot, () => wreck(plot))
    },
    [effects, ruins, wreck],
  )

  const bestPlot = best > 1 ? plan.plots.find((p) => p.count === best && !ruins.has(p.id)) : null

  return (
    <Canvas
      shadows="percentage"
      dpr={dpr}
      gl={{ toneMapping: THREE.NeutralToneMapping, powerPreference: "high-performance" }}
      camera={{ position: [75, 95, 170], fov: 32, near: 0.5, far: 1500 }}
      frameloop="demand"
    >
      <Ticker />
      <PerformanceMonitor
        bounds={() => (document.hasFocus() ? [42, 56] : [0, Infinity])}
        factor={0.6}
        step={0.2}
        flipflops={4}
        onChange={({ factor }) => setDpr(maxDpr * (0.6 + 0.4 * factor))}
      />
      <Atmosphere atmosphere={atmosphere} />
      <Water />
      <Beach />
      <Island land={climate.land} />
      <Streets plan={plan} months={months} climate={climate} ruins={ruins} />
      <Suspense fallback={null}>
        <Buildings plots={plan.plots} climate={climate} cityKey={cityKey} ruins={ruins} />
      </Suspense>
      <Suspense fallback={null}>
        <Scenery climate={climate} items={plants} />
      </Suspense>
      <Living
        animals={climate.animals}
        raining={Boolean(climate.umbrellas)}
        obstacles={scenery}
        effects={effects}
        onRoad={mode === "drive" && vehicle !== "jetski"}
      />
      <PlayerCar
        driving={mode === "drive"}
        vehicle={vehicle}
        plan={plan}
        scenery={scenery}
        ruins={ruins}
        effects={effects}
        onPlace={onPlace}
        onRam={wrecking ? wreck : undefined}
      />
      <Effects effects={effects} />
      {bestPlot && <BestDay plot={bestPlot} />}
      {mode === "explore" && <DayPicker plots={plan.plots} ruins={ruins} describe={describe} onStrike={wrecking ? strike : undefined} />}
      {climate.storm && <Storm effects={effects} />}
      <Weather key={climate.label} weather={climate.weather} width={170} depth={110} />
      <CameraRig mode={mode} effects={effects} />

      {/* The glow only shows on lit lamps and windows, so skip its cost by day. */}
      {time !== "day" && (
        <EffectComposer multisampling={2}>
          <Bloom mipmapBlur luminanceThreshold={1.05} luminanceSmoothing={0.2} intensity={0.7} resolutionScale={0.5} />
          <ToneMapping mode={ToneMappingMode.NEUTRAL} />
        </EffectComposer>
      )}
    </Canvas>
  )
}
