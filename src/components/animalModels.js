import * as THREE from "three"

// Low-poly animals built from shared shapes. They all face +Z and stand on y = 0.
// Limbs that move are listed in userData, and herd.js animates them.

const BOX = new THREE.BoxGeometry(1, 1, 1)
const BALL = new THREE.IcosahedronGeometry(0.5, 1)
const CONE = new THREE.ConeGeometry(0.5, 1, 5)

const materials = new Map()
function paint(color) {
  if (!materials.has(color)) {
    materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true }))
  }
  return materials.get(color)
}

function add(parent, geometry, color, size, position, rotation = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geometry, paint(color))
  mesh.scale.set(...size)
  mesh.position.set(...position)
  mesh.rotation.set(...rotation)
  mesh.castShadow = true
  parent.add(mesh)
}

function pivot(parent, position) {
  const group = new THREE.Group()
  group.position.set(...position)
  parent.add(group)
  return group
}

function quadruped({
  color,
  accent = color,
  legColor = color,
  body, // [width, height, length]
  leg, // [thickness, height]
  neck, // [up, forward] from the front of the body to the head
  head, // [width, height, length]
  snout = [0.5, 0.45, 0.5], // relative to the head
  ears,
  tail = "stub",
  extra,
}) {
  const animal = new THREE.Group()
  const [bw, bh, bl] = body
  const [lt, lh] = leg
  const bodyY = lh + bh / 2

  add(animal, BOX, color, body, [0, bodyY, 0])

  const legs = []
  for (const [side, end] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const hip = pivot(animal, [side * (bw / 2 - lt / 2), lh, end * (bl / 2 - lt / 2)])
    add(hip, BOX, legColor, [lt, lh, lt], [0, -lh / 2, 0])
    // Diagonal pairs swing together.
    legs.push({ limb: hip, phase: side * end > 0 ? 0 : Math.PI })
  }

  const neckY = bodyY + bh * 0.2
  const neckZ = bl / 2 - 0.05
  const headPivot = pivot(animal, [0, neckY + neck[0], neckZ + neck[1]])
  if (neck[0] > 0.2) {
    add(
      animal,
      BOX,
      color,
      [bw * 0.45, Math.hypot(...neck) + 0.15, bw * 0.45],
      [0, neckY + neck[0] / 2, neckZ + neck[1] / 2],
      [Math.atan2(neck[1], neck[0]), 0, 0],
    )
  }

  const [hw, hh, hl] = head
  add(headPivot, BOX, color, head, [0, 0, hl / 2])
  add(headPivot, BOX, accent, [hw * snout[0], hh * snout[1], hl * snout[2]], [0, -hh * 0.2, hl * (1 + snout[2] / 2)])
  add(headPivot, BOX, "#2a2320", [hw * 0.24, hh * 0.16, 0.04], [0, -hh * 0.06, hl * (1 + snout[2])])
  for (const side of [-1, 1]) {
    add(headPivot, BOX, "#1d1a19", [0.03, hh * 0.18, hl * 0.16], [side * hw * 0.5, hh * 0.15, hl * 0.7])
    const x = side * hw * 0.32
    const y = hh / 2
    const z = hl * 0.2
    if (ears === "pointy") add(headPivot, CONE, color, [hw * 0.35, hh * 0.6, hw * 0.25], [x, y + hh * 0.25, z])
    if (ears === "big") add(headPivot, CONE, color, [hw * 0.5, hh * 1.2, hw * 0.25], [x * 1.3, y + hh * 0.5, z], [0, 0, -side * 0.25])
    if (ears === "round") add(headPivot, BALL, color, [hw * 0.32, hw * 0.32, hw * 0.18], [x * 1.2, y, z])
    if (ears === "long") add(headPivot, BOX, color, [hw * 0.24, hh * 1.3, hw * 0.14], [x * 0.8, y + hh * 0.6, z], [-0.2, 0, -side * 0.1])
    if (ears === "floppy") add(headPivot, BOX, accent, [hw * 0.5, hh * 0.2, hl * 0.25], [side * hw * 0.65, hh * 0.2, z], [0, 0, -side * 0.3])
  }

  const tailPivot = pivot(animal, [0, bodyY + bh * 0.25, -bl / 2])
  if (tail === "stub") add(tailPivot, BALL, accent, [bw * 0.3, bw * 0.3, bw * 0.3], [0, 0, 0])
  if (tail === "thin") add(tailPivot, BOX, color, [0.08, lh * 0.7, 0.08], [0, -lh * 0.3, -0.06], [0.15, 0, 0])
  if (tail === "bushy") {
    add(tailPivot, BOX, color, [bw * 0.5, bw * 0.5, bl * 0.5], [0, 0.05, -bl * 0.25], [0.35, 0, 0])
    add(tailPivot, BOX, accent, [bw * 0.38, bw * 0.38, bl * 0.2], [0, 0.05 + bl * 0.11, -bl * 0.55], [0.35, 0, 0])
  }

  extra?.({ animal, headPivot, bodyY })

  animal.userData = { legs, head: headPivot, tail: tailPivot }
  return animal
}

function fox(color, accent, legColor, ears) {
  return quadruped({
    color,
    accent,
    legColor,
    body: [0.5, 0.45, 1.05],
    leg: [0.13, 0.45],
    neck: [0.2, 0.05],
    head: [0.46, 0.4, 0.4],
    snout: [0.45, 0.45, 0.7],
    ears,
    tail: "bushy",
  })
}

function bear(color, accent) {
  return quadruped({
    color,
    accent,
    body: [1.15, 1.05, 1.9],
    leg: [0.38, 0.65],
    neck: [0.2, 0],
    head: [0.75, 0.68, 0.6],
    ears: "round",
  })
}

function penguin() {
  const dark = "#252b38"
  const orange = "#f2a035"
  const animal = new THREE.Group()
  add(animal, BALL, dark, [0.75, 1.15, 0.7], [0, 0.68, 0])
  add(animal, BALL, "#ffffff", [0.55, 0.9, 0.35], [0, 0.63, 0.22])
  const head = pivot(animal, [0, 1.3, 0])
  add(head, BALL, dark, [0.5, 0.48, 0.5], [0, 0, 0])
  add(head, CONE, orange, [0.15, 0.26, 0.13], [0, -0.03, 0.33], [Math.PI / 2, 0, 0])
  const legs = []
  for (const side of [-1, 1]) {
    add(head, BALL, "#ffffff", [0.13, 0.15, 0.08], [side * 0.12, 0.05, 0.21])
    add(head, BALL, "#111111", [0.06, 0.07, 0.05], [side * 0.12, 0.05, 0.255])
    add(animal, BOX, dark, [0.08, 0.6, 0.28], [side * 0.42, 0.75, 0], [0, 0, side * 0.3])
    const foot = pivot(animal, [side * 0.18, 0.15, 0])
    add(foot, BOX, orange, [0.22, 0.08, 0.34], [0, -0.1, 0.12])
    legs.push({ limb: foot, phase: side > 0 ? 0 : Math.PI })
  }
  animal.userData = { legs, head, waddle: 0.13 }
  return animal
}

function tortoise() {
  return quadruped({
    color: "#8d9a56",
    body: [0.85, 0.22, 1.1],
    leg: [0.24, 0.22],
    neck: [0.12, 0.1],
    head: [0.3, 0.26, 0.32],
    snout: [0.7, 0.6, 0.2],
    extra: ({ animal, bodyY }) => {
      add(animal, BALL, "#6d5230", [1.15, 1, 1.35], [0, bodyY + 0.12, 0])
    },
  })
}

function camel() {
  return quadruped({
    color: "#c58f52",
    accent: "#dcb27a",
    body: [0.8, 0.8, 1.75],
    leg: [0.2, 1.35],
    neck: [0.95, 0.5],
    head: [0.4, 0.4, 0.5],
    snout: [0.8, 0.65, 0.5],
    ears: "round",
    tail: "thin",
    extra: ({ animal, bodyY }) => {
      for (const z of [-0.42, 0.38]) add(animal, BALL, "#a87440", [0.7, 1, 0.72], [0, bodyY + 0.45, z])
    },
  })
}

function deer() {
  return quadruped({
    color: "#a8703f",
    accent: "#ecd9be",
    legColor: "#8a5930",
    body: [0.6, 0.62, 1.3],
    leg: [0.14, 0.95],
    neck: [0.65, 0.28],
    head: [0.38, 0.36, 0.42],
    ears: "floppy",
    extra: ({ headPivot }) => {
      const horn = "#e6d3ae"
      for (const side of [-1, 1]) {
        add(headPivot, BOX, horn, [0.06, 0.6, 0.06], [side * 0.22, 0.45, 0.05], [0, 0, -side * 0.35])
        add(headPivot, BOX, horn, [0.05, 0.3, 0.05], [side * 0.24, 0.52, 0.16], [0.8, 0, 0])
        add(headPivot, BOX, horn, [0.05, 0.28, 0.05], [side * 0.4, 0.62, 0.05], [0, 0, -side * 1.1])
      }
    },
  })
}

function sheep() {
  return quadruped({
    color: "#3e3936",
    accent: "#4a4441",
    body: [0.6, 0.5, 0.95],
    leg: [0.14, 0.45],
    neck: [0.2, 0.22],
    head: [0.36, 0.38, 0.36],
    ears: "floppy",
    extra: ({ animal, headPivot, bodyY }) => {
      const wool = "#f7f3ea"
      add(animal, BALL, wool, [1.05, 0.98, 1.4], [0, bodyY + 0.08, 0])
      add(animal, BALL, wool, [0.85, 0.75, 0.7], [0, bodyY + 0.22, -0.4])
      add(headPivot, BALL, wool, [0.4, 0.28, 0.36], [0, 0.22, 0.1])
    },
  })
}

function rabbit() {
  const animal = quadruped({
    color: "#cdb59b",
    accent: "#ffffff",
    body: [0.42, 0.42, 0.6],
    leg: [0.13, 0.16],
    neck: [0.2, 0],
    head: [0.34, 0.34, 0.32],
    snout: [0.5, 0.45, 0.25],
    ears: "long",
  })
  animal.userData.hop = 0.35
  return animal
}

function winged(color, [length, thickness, width], spacing) {
  const animal = new THREE.Group()
  const wings = [-1, 1].map((side) => {
    const shoulder = pivot(animal, [side * spacing, 0, 0])
    add(shoulder, BOX, color, [length, thickness, width], [(side * length) / 2, 0, 0])
    return { limb: shoulder, side }
  })
  animal.userData = { wings }
  return animal
}

function butterfly(index) {
  const color = ["#ff8c42", "#5aa9ff", "#ffd447", "#d77bff"][index % 4]
  const animal = winged(color, [0.36, 0.02, 0.42], 0.03)
  add(animal, BOX, "#2b2622", [0.07, 0.07, 0.42], [0, 0, 0])
  return animal
}

function bird() {
  const animal = winged("#e9edf0", [1.1, 0.05, 0.4], 0.1)
  add(animal, BALL, "#ffffff", [0.34, 0.32, 0.95], [0, 0, 0])
  add(animal, BALL, "#ffffff", [0.28, 0.28, 0.3], [0, 0.1, 0.5])
  add(animal, CONE, "#f2a035", [0.1, 0.24, 0.1], [0, 0.08, 0.72], [Math.PI / 2, 0, 0])
  add(animal, BOX, "#c9d1d6", [0.3, 0.04, 0.35], [0, 0, -0.55])
  return animal
}

function frog() {
  const animal = new THREE.Group()
  const green = "#6fbf3a"
  add(animal, BALL, green, [0.6, 0.38, 0.7], [0, 0.26, 0])
  add(animal, BALL, "#d9ecaa", [0.5, 0.26, 0.5], [0, 0.2, 0.12])
  for (const side of [-1, 1]) {
    add(animal, BALL, "#57a02c", [0.22, 0.28, 0.46], [side * 0.32, 0.18, -0.16])
    add(animal, BOX, "#57a02c", [0.2, 0.06, 0.3], [side * 0.34, 0.04, 0.1])
  }
  const head = pivot(animal, [0, 0.38, 0.2])
  add(head, BALL, green, [0.5, 0.3, 0.4], [0, 0, 0.06])
  for (const side of [-1, 1]) {
    add(head, BALL, "#f7f7e8", [0.17, 0.17, 0.17], [side * 0.15, 0.16, 0.1])
    add(head, BALL, "#1f2320", [0.09, 0.1, 0.08], [side * 0.16, 0.17, 0.18])
  }
  animal.userData = { legs: [], head, hop: 0.55 }
  return animal
}

function peacock() {
  const animal = new THREE.Group()
  add(animal, BALL, "#1f6fc4", [0.5, 0.52, 0.8], [0, 0.72, 0])
  const legs = [-1, 1].map((side) => {
    const hip = pivot(animal, [side * 0.12, 0.5, 0])
    add(hip, BOX, "#8a7a5c", [0.06, 0.5, 0.06], [0, -0.25, 0])
    return { limb: hip, phase: side > 0 ? 0 : Math.PI }
  })
  const head = pivot(animal, [0, 0.9, 0.3])
  add(head, BOX, "#1c5fb0", [0.16, 0.6, 0.16], [0, 0.22, 0.06], [0.15, 0, 0])
  add(head, BALL, "#2580d8", [0.26, 0.26, 0.3], [0, 0.56, 0.12])
  add(head, CONE, "#e8c25a", [0.09, 0.2, 0.09], [0, 0.54, 0.32], [Math.PI / 2, 0, 0])
  for (const x of [-0.07, 0, 0.07]) add(head, BOX, "#2fc0a8", [0.025, 0.2, 0.025], [x, 0.76, 0.08], [0, 0, -x * 4])
  // The open fan, with an eye on every feather
  const tail = pivot(animal, [0, 0.7, -0.3])
  for (let i = 0; i < 11; i++) {
    const angle = ((i - 5) / 5) * 1.35
    const at = (r, z) => [Math.sin(angle) * r, Math.cos(angle) * r, z]
    add(tail, BOX, i % 2 ? "#1f9a72" : "#2bb585", [0.24, 1.3, 0.04], at(0.68, 0), [0, 0, -angle])
    add(tail, BALL, "#f0c34a", [0.24, 0.24, 0.07], at(1.22, 0.03))
    add(tail, BALL, "#2347b8", [0.14, 0.14, 0.09], at(1.22, 0.05))
  }
  animal.userData = { legs, head, tail }
  return animal
}

// move: "walk" wanders on the ground, "flutter" drifts just above it, "soar" circles the city.
export const SPECIES = {
  penguin: { create: penguin, move: "walk", speed: 0.9, scale: 1.15 },
  polarBear: { create: () => bear("#f4f1e6", "#e4dfcf"), move: "walk", speed: 0.9, scale: 1.2 },
  arcticFox: { create: () => fox("#dfe6ec", "#ffffff", "#c3cdd6", "pointy"), move: "walk", speed: 1.9, scale: 1.2 },
  rabbit: { create: rabbit, move: "walk", speed: 1.8, scale: 1.25 },
  sheep: { create: sheep, move: "walk", speed: 0.7, scale: 1.15 },
  deer: { create: deer, move: "walk", speed: 1.4, scale: 1.1 },
  butterfly: { create: butterfly, move: "flutter", speed: 1.5, scale: 1.3 },
  camel: { create: camel, move: "walk", speed: 0.9, scale: 1.2 },
  fennecFox: { create: () => fox("#d99f5f", "#fbeed6", "#c98f52", "big"), move: "walk", speed: 2, scale: 1.05 },
  tortoise: { create: tortoise, move: "walk", speed: 0.3, scale: 1.1 },
  redFox: { create: () => fox("#d8652a", "#fff4e6", "#3f2a22", "pointy"), move: "walk", speed: 1.9, scale: 1.2 },
  brownBear: { create: () => bear("#6f4a2f", "#a67c55"), move: "walk", speed: 0.9, scale: 1.15 },
  frog: { create: frog, move: "walk", speed: 1.3, scale: 1 },
  peacock: { create: peacock, move: "walk", speed: 0.6, scale: 1.05 },
  bird: { create: bird, move: "soar", speed: 4, scale: 1.1 },
}
