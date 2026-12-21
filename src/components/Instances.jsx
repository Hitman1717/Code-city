import { useLayoutEffect, useRef } from "react"
import * as THREE from "three"
import { PAINT } from "./materials"

// Many copies of one geometry in a single draw call. items: [{ x, y, z, rotation }]
export function Instances({ geometry, material = PAINT, items, ...props }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    if (!ref.current) return
    const dummy = new THREE.Object3D()
    items.forEach((item, i) => {
      dummy.position.set(item.x, item.y, item.z)
      dummy.rotation.y = item.rotation
      dummy.updateMatrix()
      ref.current.setMatrixAt(i, dummy.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.computeBoundingSphere()
  }, [items])
  if (!items.length) return null
  return <instancedMesh key={items.length} ref={ref} args={[geometry, material, items.length]} dispose={null} {...props} />
}
