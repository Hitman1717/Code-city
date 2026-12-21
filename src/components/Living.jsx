import { useMemo } from "react"
import { useFrame } from "@react-three/fiber"
import { createAmbient } from "./ambient"
import { createCrowd } from "./crowd"
import { player } from "./drive"
import { createHerd } from "./herd"
import { createTraffic } from "./traffic"

// Everything that moves by itself: traffic, people, boats, balloons, clouds and animals.
// onRoad: whether the user is driving a car or bike, which can hit traffic and people.
export default function Living({ animals, obstacles, effects, onRoad, raining }) {
  const crowd = useMemo(() => createCrowd(11, effects), [effects])
  const ambient = useMemo(() => createAmbient(), [])
  const traffic = useMemo(() => createTraffic(77, effects), [effects])
  const herd = useMemo(() => createHerd({ animals, obstacles, seed: 2024 }), [animals, obstacles])

  useFrame((_, delta) => {
    // Cap dt so nothing teleports after the tab has been in the background.
    const dt = Math.min(delta, 0.05)
    ambient.update(dt)
    crowd.update(dt, player, onRoad, raining)
    traffic.update(dt, player, onRoad)
    herd.update(dt)
  })

  return [crowd, ambient, traffic, herd].map(({ group }) => (
    <primitive key={group.uuid} object={group} dispose={null} />
  ))
}
