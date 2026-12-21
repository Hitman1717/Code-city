import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"

// A box whose top is pinched into a ridge along Z.
function gable() {
  const geometry = new THREE.BoxGeometry(1, 1, 1).toNonIndexed()
  const p = geometry.attributes.position
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setX(i, 0)
  geometry.computeVertexNormals()
  return geometry
}

const SHAPES = {
  gable,
  box: () => new THREE.BoxGeometry(1, 1, 1),
  ball: () => new THREE.SphereGeometry(0.5, 16, 10),
  bead: () => new THREE.SphereGeometry(0.5, 8, 6), // for things seen from afar
  blob: () => new THREE.IcosahedronGeometry(0.5, 1),
  cylinder: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 14),
  cone: () => new THREE.ConeGeometry(0.5, 1, 14),
}

export function paintGeometry(geometry, color) {
  const { r, g, b } = new THREE.Color(color)
  const colors = new Float32Array(geometry.attributes.position.count * 3)
  for (let i = 0; i < colors.length; i += 3) colors.set([r, g, b], i)
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3))
  return geometry
}

// Merges simple shapes into one coloured geometry, so a whole model is a single draw call.
// Each part: [shape, color, [w, h, d], [x, y, z], [rx, ry, rz], taper]
// "round" is a box with soft edges; taper shrinks the top of a part.
export function sculpt(parts) {
  const merged = mergeGeometries(
    parts.map(([shape, color, size, position = [0, 0, 0], rotation = [0, 0, 0], taper]) => {
      let geometry =
        shape === "round"
          ? new RoundedBoxGeometry(...size, 1, Math.min(...size) * 0.3)
          : SHAPES[shape]().scale(...size)
      if (taper) {
        const p = geometry.attributes.position
        for (let i = 0; i < p.count; i++) {
          if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * taper, p.getY(i), p.getZ(i) * taper)
        }
        geometry.computeVertexNormals()
      }
      if (geometry.index) geometry = geometry.toNonIndexed()
      geometry.deleteAttribute("uv")
      geometry.applyMatrix4(
        new THREE.Matrix4().compose(
          new THREE.Vector3(...position),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),
          new THREE.Vector3(1, 1, 1),
        ),
      )
      return paintGeometry(geometry, color)
    }),
  )
  return merged
}
