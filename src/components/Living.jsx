import { useMemo } from "react"
import { useFrame } from "@react-three/fiber"
import { createAmbient } from "./ambient"
import { createCrowd } from "./crowd"
import { player } from "./drive"
import { createHerd } from "./herd"
import { createTraffic } from "./traffic"

// Everything that moves by itself: traffic, people, boats, balloons, clouds and animals.
export default function Living({ animals, obstacles }) {
  const town = useMemo(() => [createCrowd(11), createAmbient()], [])
  const traffic = useMemo(() => createTraffic(77), [])
  const herd = useMemo(() => createHerd({ animals, obstacles, seed: 2024 }), [animals, obstacles])

  useFrame((_, delta) => {
    // Cap dt so nothing teleports after the tab has been in the background.
    const dt = Math.min(delta, 0.05)
    town.forEach((part) => part.update(dt))
    traffic.update(dt, player)
    herd.update(dt)
  })

  return [...town, traffic, herd].map(({ group }) => (
    <primitive key={group.uuid} object={group} dispose={null} />
  ))
}
