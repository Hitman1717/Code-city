import { useLayoutEffect, useMemo, useRef } from "react"
import { useGLTF } from "@react-three/drei"
import * as THREE from "three"
import { CLIMATES } from "../utils/climates"

// Fetch every climate's models up front, so switching seasons is instant.
for (const { park, scenery } of Object.values(CLIMATES)) {
  for (const { models } of [...scenery, ...park.trees, park.plants]) {
    models.forEach((name) => useGLTF.preload(`/models/${name}.glb`))
  }
}

const materialCache = new Map()

// The Kenney models are unlit; give them real shading, recoloured for the climate.
function litMaterial(source, overrides) {
  const color = overrides[source.name] ?? `#${source.color.getHexString()}`
  if (!materialCache.has(color)) {
    materialCache.set(color, new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true }))
  }
  return materialCache.get(color)
}

function InstancedPart({ geometry, material, matrices }) {
  const ref = useRef(null)

  useLayoutEffect(() => {
    matrices.forEach((matrix, i) => ref.current.setMatrixAt(i, matrix))
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.computeBoundingSphere()
  }, [matrices])

  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, matrices.length]}
      castShadow
      receiveShadow
      dispose={null}
    />
  )
}

function SceneryModel({ model, items, materials }) {
  const { scene } = useGLTF(`/models/${model}.glb`)

  const parts = useMemo(() => {
    const up = new THREE.Vector3(0, 1, 0)
    const placements = items.map((item) =>
      new THREE.Matrix4().compose(
        new THREE.Vector3(item.x, item.y, item.z),
        new THREE.Quaternion().setFromAxisAngle(up, item.rotation),
        new THREE.Vector3().setScalar(item.scale),
      ),
    )

    // Some models sit away from their origin; centre them on their spot.
    scene.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(scene)
    const center = box.getCenter(new THREE.Vector3())
    const recenter = new THREE.Matrix4().makeTranslation(-center.x, -box.min.y, -center.z)

    const result = []
    scene.traverse((obj) => {
      if (!obj.isMesh) return
      const local = recenter.clone().multiply(obj.matrixWorld)
      result.push({
        geometry: obj.geometry,
        material: litMaterial(obj.material, materials),
        matrices: placements.map((p) => p.clone().multiply(local)),
      })
    })
    return result
  }, [scene, items, materials])

  // An instancedMesh can't grow, so remount when the number of copies changes.
  return parts.map((part, i) => <InstancedPart key={`${i}-${items.length}`} {...part} />)
}

export default function Scenery({ climate, items }) {
  const batches = useMemo(() => {
    const byModel = new Map()
    for (const item of items) {
      const key = [climate.label, item.model, ...Object.values(item.tint ?? {})].join("|")
      if (!byModel.has(key)) {
        byModel.set(key, {
          key,
          model: item.model,
          materials: { ...climate.materials, ...item.tint },
          items: [],
        })
      }
      byModel.get(key).items.push(item)
    }
    return [...byModel.values()]
  }, [climate, items])

  return batches.map(({ key, ...batch }) => <SceneryModel key={key} {...batch} />)
}
