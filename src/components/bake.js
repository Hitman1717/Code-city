import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { FLAT_PAINT } from "./materials"
import { paintGeometry } from "./sculpt"

const cache = new Map()

function mergeMeshes(meshes) {
  return mergeGeometries(
    meshes.map((mesh) => {
      mesh.updateMatrix()
      const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()
      geometry.deleteAttribute("uv")
      return paintGeometry(geometry.applyMatrix4(mesh.matrix), mesh.material.color)
    }),
  )
}

// Joins the meshes in each moving part of a model into one, for far fewer draw calls.
// key names the model, so its merged parts are kept and reused.
export function bake(model, key) {
  const parts = []
  model.traverse((object) => {
    const meshes = object.children.filter((child) => child.isMesh)
    if (meshes.length) parts.push({ object, meshes })
  })
  if (!cache.has(key)) cache.set(key, parts.map(({ meshes }) => mergeMeshes(meshes)))
  parts.forEach(({ object, meshes }, i) => {
    object.remove(...meshes)
    const mesh = new THREE.Mesh(cache.get(key)[i], FLAT_PAINT)
    mesh.castShadow = true
    object.add(mesh)
  })
  return model
}
