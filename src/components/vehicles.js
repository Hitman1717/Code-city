import * as THREE from "three"
import { sculpt } from "./sculpt"

// Vehicles face +Z. White parts take each car's own colour through instancing.
const WHITE = "#ffffff"
const GLASS = "#27344d"
const TYRE = "#23262f"
const HUB = "#cfd5de"
const BUMPER = "#4a5163"

function wheels(halfWidth, front, back, size) {
  return [[-1, front], [1, front], [-1, back], [1, back]].flatMap(([side, z]) => [
    ["cylinder", TYRE, [size, 0.2, size], [side * halfWidth, size / 2, z], [0, 0, Math.PI / 2]],
    ["cylinder", HUB, [size * 0.5, 0.22, size * 0.5], [side * halfWidth, size / 2, z], [0, 0, Math.PI / 2]],
  ])
}

function lights(halfWidth, y, front, back) {
  return sculpt([-1, 1].flatMap((side) => [
    ["ball", "#fff3cf", [0.2, 0.15, 0.08], [side * halfWidth, y, front]],
    ["box", "#ff4a3d", [0.2, 0.1, 0.05], [side * halfWidth, y + 0.04, back]],
  ]))
}

const car = {
  body: sculpt([
    ["round", WHITE, [0.98, 0.38, 2.05], [0, 0.42, 0]],
    ["box", GLASS, [0.88, 0.36, 1.2], [0, 0.76, -0.12], [0, 0, 0], 0.78],
    ["round", WHITE, [0.72, 0.1, 0.96], [0, 0.96, -0.12]],
    ["round", BUMPER, [1, 0.13, 0.14], [0, 0.3, 1.0]],
    ["round", BUMPER, [1, 0.13, 0.14], [0, 0.3, -1.0]],
    ...wheels(0.44, 0.62, -0.62, 0.42),
  ]),
  lights: lights(0.32, 0.46, 1.02, -1.03),
  length: 2.1,
}

const van = {
  body: sculpt([
    ["round", WHITE, [1.05, 0.95, 2.4], [0, 0.78, -0.05]],
    ["box", GLASS, [0.92, 0.36, 0.1], [0, 0.98, 1.13]],
    ["box", GLASS, [1.07, 0.32, 0.5], [0, 0.98, 0.66]],
    ["box", GLASS, [1.07, 0.32, 0.8], [0, 0.98, -0.3]],
    ["round", BUMPER, [1.07, 0.14, 0.14], [0, 0.36, 1.13]],
    ...wheels(0.47, 0.72, -0.78, 0.46),
  ]),
  lights: lights(0.36, 0.56, 1.16, -1.25),
  length: 2.5,
}

const bus = {
  body: sculpt([
    ["round", WHITE, [1.2, 1.25, 3.7], [0, 0.95, 0]],
    ["box", GLASS, [1.22, 0.42, 3.1], [0, 1.18, -0.05]],
    ["box", GLASS, [1.0, 0.5, 0.08], [0, 1.15, 1.83]],
    ["box", "#fff6e8", [1.215, 0.1, 3.2], [0, 0.78, 0]],
    ...wheels(0.53, 1.15, -1.15, 0.5),
  ]),
  lights: lights(0.42, 0.55, 1.85, -1.86),
  length: 3.8,
}

export const VEHICLES = { car, van, bus }

export const PLAYER_BODY = sculpt([
  ["round", "#ff7a1a", [1.04, 0.36, 2.15], [0, 0.42, 0]],
  ["box", GLASS, [0.88, 0.34, 1.05], [0, 0.74, -0.2], [0, 0, 0], 0.76],
  ["round", "#ff7a1a", [0.7, 0.09, 0.82], [0, 0.93, -0.2]],
  ["box", "#fff6e8", [0.26, 0.03, 0.8], [0, 0.6, 0.66]],
  ["box", "#fff6e8", [0.26, 0.03, 0.7], [0, 0.98, -0.2]],
  ["round", "#ff7a1a", [1.0, 0.06, 0.26], [0, 0.82, -1.0]],
  ["box", BUMPER, [0.06, 0.2, 0.1], [-0.34, 0.7, -0.98]],
  ["box", BUMPER, [0.06, 0.2, 0.1], [0.34, 0.7, -0.98]],
  ["round", BUMPER, [1.06, 0.13, 0.14], [0, 0.29, 1.05]],
])
export const PLAYER_LIGHTS = lights(0.35, 0.46, 1.07, -1.08)
export const PLAYER_WHEEL = sculpt(wheels(0, 0, 0, 0.44).slice(0, 2)).translate(0, -0.22, 0)

export const BEAM = new THREE.PlaneGeometry(2, 4.4).rotateX(-Math.PI / 2).translate(0, 0.06, 2.9)

const LEATHER = "#2d3550"
export const BIKE_BODY = sculpt([
  ["round", "#e8384f", [0.3, 0.3, 0.62], [0, 0.72, 0.16]],
  ["round", "#22252e", [0.28, 0.12, 0.7], [0, 0.76, -0.38]],
  ["round", "#e8384f", [0.2, 0.14, 0.3], [0, 0.84, -0.74], [0.35, 0, 0]],
  ["round", "#7c8496", [0.32, 0.34, 0.5], [0, 0.44, 0.02]],
  ["cylinder", "#c9d0dc", [0.09, 0.8, 0.09], [0.2, 0.34, -0.42], [Math.PI / 2, 0, 0]],
  ["cylinder", "#c9d0dc", [0.07, 0.8, 0.07], [0.1, 0.6, 0.66], [-0.42, 0, 0]],
  ["cylinder", "#c9d0dc", [0.07, 0.8, 0.07], [-0.1, 0.6, 0.66], [-0.42, 0, 0]],
  ["cylinder", "#22252e", [0.05, 0.76, 0.05], [0, 1.0, 0.46], [0, 0, Math.PI / 2]],
  ["round", "#e8384f", [0.2, 0.06, 0.5], [0, 0.6, 0.86], [0.2, 0, 0]],
  // The rider
  ["round", LEATHER, [0.36, 0.52, 0.26], [0, 1.12, -0.24], [0.34, 0, 0]],
  ["bead", "#ffa116", [0.36, 0.36, 0.38], [0, 1.56, -0.08]],
  ["box", GLASS, [0.26, 0.12, 0.08], [0, 1.57, 0.09]],
  ...[-1, 1].flatMap((side) => [
    ["round", LEATHER, [0.1, 0.1, 0.62], [side * 0.25, 1.16, 0.14], [0.35, side * 0.12, 0]],
    ["round", "#46506e", [0.14, 0.16, 0.56], [side * 0.2, 0.84, -0.1], [0.15, 0, 0]],
    ["round", "#46506e", [0.12, 0.44, 0.14], [side * 0.22, 0.58, 0.12], [0.25, 0, 0]],
    ["round", "#22252e", [0.12, 0.1, 0.26], [side * 0.22, 0.34, 0.1]],
  ]),
])
export const BIKE_LIGHTS = sculpt([
  ["bead", "#fff3cf", [0.2, 0.2, 0.12], [0, 0.88, 0.64]],
  ["box", "#ff4a3d", [0.14, 0.08, 0.05], [0, 0.8, -0.9]],
])
export const BIKE_WHEEL = sculpt([
  ["cylinder", TYRE, [0.62, 0.16, 0.62], [0, 0, 0], [0, 0, Math.PI / 2]],
  ["cylinder", HUB, [0.34, 0.18, 0.34], [0, 0, 0], [0, 0, Math.PI / 2]],
])

// Also used for the ones moored at the pier, so the rider is separate.
export const JETSKI_BODY = sculpt([
  ["round", "#ffffff", [0.86, 0.42, 2.3], [0, 0.2, 0]],
  ["round", "#18b5c9", [0.7, 0.3, 1.5], [0, 0.5, 0.2]],
  ["gable", "#18b5c9", [0.7, 0.4, 0.9], [0, 0.62, 0.66]],
  ["round", "#22252e", [0.36, 0.2, 0.95], [0, 0.72, -0.42]],
  ["box", "#ffa116", [0.88, 0.07, 2.0], [0, 0.28, -0.05]],
  ["cylinder", "#22252e", [0.06, 0.7, 0.06], [0, 1.0, 0.34], [0, 0, Math.PI / 2]],
  ["round", "#22252e", [0.12, 0.34, 0.12], [0, 0.86, 0.38], [-0.3, 0, 0]],
])
export const JETSKI_RIDER = sculpt([
  ["round", "#ffa116", [0.38, 0.5, 0.28], [0, 1.1, -0.3], [0.22, 0, 0]],
  ["bead", "#e0a67c", [0.3, 0.32, 0.3], [0, 1.52, -0.2]],
  ["bead", "#2b211e", [0.33, 0.24, 0.33], [0, 1.61, -0.23]],
  ...[-1, 1].flatMap((side) => [
    ["round", "#e0a67c", [0.1, 0.1, 0.62], [side * 0.26, 1.12, 0.06], [0.2, side * 0.1, 0]],
    ["round", "#2d3550", [0.16, 0.17, 0.6], [side * 0.24, 0.84, -0.12]],
    ["round", "#2d3550", [0.13, 0.4, 0.15], [side * 0.3, 0.6, 0.12]],
  ]),
])
export const JETSKI_LIGHTS = sculpt([["bead", "#fff3cf", [0.2, 0.14, 0.1], [0, 0.46, 1.12]]])
