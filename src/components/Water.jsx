import * as THREE from "three"
import { ISLAND, WATER_Y } from "../utils/terrain"
import { uniforms } from "./materials"

const f = (n) => n.toFixed(2)

const material = new THREE.ShaderMaterial({
  uniforms,
  vertexShader: `
    varying vec3 vWorld;
    void main() {
      vec4 world = modelMatrix * vec4(position, 1.0);
      vWorld = world.xyz;
      gl_Position = projectionMatrix * viewMatrix * world;
    }`,
  fragmentShader: `
    uniform float uTime, uNight;
    uniform vec3 uShallow, uDeep, uHorizon, uSunDir, uSunColor;
    varying vec3 vWorld;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), u = fract(p);
      u = u * u * (3.0 - 2.0 * u);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
    }
    // Matches shoreDistance() in terrain.js, but positive out at sea.
    float offshore(vec2 p) {
      vec2 q = abs(p - vec2(0.0, ${f(ISLAND.z)})) - vec2(${f(ISLAND.halfX)}, ${f(ISLAND.halfZ)}) + ${f(ISLAND.corner)};
      float box = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - ${f(ISLAND.corner)};
      return box - 1.8 * sin(p.x * 0.09 + 1.0) - 1.4 * sin(p.y * 0.17 + 2.0) - 0.9 * sin((p.x + p.y) * 0.23);
    }

    void main() {
      vec2 p = vWorld.xz;
      float sea = offshore(p);
      float ripple = noise(p * 0.35 + uTime * 0.25) * 0.6 + noise(p * 0.9 - uTime * 0.35) * 0.4;
      vec3 color = mix(uShallow, uDeep, smoothstep(0.0, 34.0, sea + ripple * 5.0));
      color *= mix(1.0, 0.32, uNight);
      color += (ripple - 0.5) * 0.07;

      // Foam rolls towards the beach in bands and breaks up with the noise.
      float reach = 1.0 - smoothstep(0.0, 9.0, sea);
      float band = smoothstep(0.72, 0.95, sin(sea * 1.25 + uTime * 1.1 + ripple * 3.0) * 0.5 + 0.5);
      float foam = max(band * reach * smoothstep(0.35, 0.6, ripple), 1.0 - smoothstep(0.2, 1.1, sea + ripple * 0.6));
      color = mix(color, vec3(mix(1.0, 0.45, uNight)), foam * 0.8);

      vec3 view = normalize(cameraPosition - vWorld);
      vec3 normal = normalize(vec3(
        noise(p * 1.1 + uTime * 0.5) - 0.5, 2.4, noise(p * 1.1 + 40.0 - uTime * 0.4) - 0.5));
      float glint = pow(max(dot(reflect(-uSunDir, normal), view), 0.0), 220.0);
      color += uSunColor * glint * 0.9;
      color = mix(color, uHorizon, 0.22 * pow(1.0 - max(view.y, 0.0), 4.0));
      color = mix(color, uHorizon, smoothstep(190.0, 560.0, distance(cameraPosition, vWorld)));

      gl_FragColor = vec4(color, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
})

export default function Water() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, WATER_Y, 0]} material={material} dispose={null}>
      <circleGeometry args={[690, 64]} />
    </mesh>
  )
}
