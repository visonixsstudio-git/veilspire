import * as THREE from 'three';
import { terrainHeight } from '../Terrain.js';
import { readSection, writeSection } from '../../systems/SaveStore.js';
import { makeRng } from '../../util/noise.js';
import { SUMMIT } from './mountain.js';

// Fire baskets on piles of stone, one at each stage of the climb. They stand
// cold until somebody brings them fire magic, and then they stay lit for good.
// The last, on the summit, can be seen from the whole valley.

export const CAIRNS = [
  { id: 'foot', name: 'The Foot Cairn', x: -313, z: -207 },
  { id: 'pines', name: 'The Pine Cairn', x: -399, z: -259 },
  { id: 'bend', name: 'The Bend Cairn', x: -378, z: -302 },
  { id: 'shoulder', name: 'The Shoulder Cairn', x: -382, z: -398 },
  { id: 'tarn', name: 'The Tarn Cairn', x: -428, z: -428 },
  { id: 'ridge', name: 'The Ridge Cairn', x: -435, z: -368 },
  { id: 'summit', name: 'The Last Cairn', x: SUMMIT.x, z: SUMMIT.z, great: true },
];

const SLAB = new THREE.MeshStandardMaterial({ color: 0x5b606b, roughness: 0.95, flatShading: true });
const RIME = new THREE.MeshStandardMaterial({ color: 0xc9d4e2, roughness: 0.9, flatShading: true });
const IRON = new THREE.MeshStandardMaterial({ color: 0x2c2b2d, roughness: 0.55, metalness: 0.6 });

const NEAR = 5;  // metres from the fire where it warms you through
const FAR = 9.5; // and where it stops

// How much good a fire does from so far away, 0 to 1
export function fireWarmth(distance, size = 1) {
  return Math.max(0, Math.min(1, (FAR * size - distance) / ((FAR - NEAR) * size)));
}

export class Cairns {
  constructor(group, scene) {
    this.group = group;
    this.colliders = [];
    this.onLit = null; // (cairn)
    const saved = readSection('cairns');
    const lit = new Set(Array.isArray(saved) ? saved : []);
    const rng = makeRng(8080);
    this.all = CAIRNS.map((data) => this._build(data, lit.has(data.id), rng));
    this._buildBeacon(scene);
  }

  get lit() { return this.all.filter((c) => c.lit).length; }

  _build(data, lit, rng) {
    const { x, z, great = false } = data;
    const size = great ? 1.7 : 1;
    const y = terrainHeight(x, z);
    const root = new THREE.Group();
    root.position.set(x, y, z);
    root.scale.setScalar(size);
    this.group.add(root);

    const add = (geometry, material, at, turn = 0) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...at);
      mesh.rotation.y = turn;
      mesh.castShadow = mesh.receiveShadow = true;
      root.add(mesh);
      return mesh;
    };
    // Flat stones, each a little smaller than the one it lies on
    let top = 0;
    for (let i = 0; i < 6; i++) {
      const wide = 0.98 - i * 0.12 + rng() * 0.08;
      const thick = 0.2 + rng() * 0.08;
      add(new THREE.CylinderGeometry(wide * 0.92, wide, thick, 7), SLAB,
        [(rng() - 0.5) * 0.12, top + thick / 2, (rng() - 0.5) * 0.12], rng() * 3);
      top += thick;
    }
    const cap = add(new THREE.CylinderGeometry(0.4, 0.52, 0.07, 7), RIME, [0, top + 0.03, 0], 1);
    // An iron basket with something in it that will burn
    add(new THREE.CylinderGeometry(0.4, 0.24, 0.34, 8, 1, true), IRON, [0, top + 0.24, 0]);
    add(new THREE.TorusGeometry(0.4, 0.035, 5, 14).rotateX(Math.PI / 2), IRON, [0, top + 0.42, 0]);

    const fire = new THREE.Group();
    fire.position.y = top + 0.4;
    root.add(fire);
    const flames = [[0.27, 0.95, 0xffb24a], [0.17, 0.62, 0xfff0b8]].map(([r, tall, color]) => {
      const material = new THREE.MeshBasicMaterial({
        color, transparent: true, opacity: 0.88, depthWrite: false, toneMapped: false,
      });
      material.color.multiplyScalar(1.5);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(r, tall, 7).translate(0, tall / 2, 0), material);
      fire.add(flame);
      return flame;
    });
    const light = new THREE.PointLight(0xff9a48, 0, 17 * size, 2);
    light.position.y = top + 1.2;
    root.add(light);

    this.colliders.push({
      type: 'cylinder', x, z, r: 0.95 * size, topY: y + top * size, camBlock: false,
    });
    return {
      ...data, size, position: new THREE.Vector3(x, y, z), lit, heat: lit ? 1 : 0,
      fire, flames, light, cap,
    };
  }

  // A thread of light over the summit. It hangs outside the mountain's own
  // group, because that is hidden from far away and this is the opposite.
  _buildBeacon(scene) {
    const { position } = this.all.at(-1);
    this.beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 1, 210, 24, 1, true).translate(0, 105, 0),
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uHeat: { value: 0 } },
        vertexShader: `
          varying float vUp;
          varying float vFacing;
          void main() {
            vUp = uv.y;
            vec3 eye = normalize((modelViewMatrix * vec4(position, 1.0)).xyz);
            vFacing = abs(dot(normalize(normalMatrix * normal), eye));
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: `
          varying float vUp;
          varying float vFacing;
          uniform float uHeat;
          void main() {
            // Soft at the sides, and gone before it reaches the top
            float body = vFacing * vFacing * pow(1.0 - vUp, 1.4) * smoothstep(0.0, 0.03, vUp);
            gl_FragColor = vec4(1.0, 0.72, 0.36, uHeat * body);
          }`,
      }),
    );
    this.beacon.position.copy(position);
    this.beacon.position.y += 3;
    scene.add(this.beacon);
  }

  // Fire magic going off nearby. Returns whether it lit anything.
  igniteAt(point, radius) {
    let caught = false;
    for (const cairn of this.all) {
      if (cairn.lit || cairn.position.distanceTo(point) > radius + cairn.size) continue;
      cairn.lit = caught = true;
      writeSection('cairns', this.all.filter((c) => c.lit).map((c) => c.id));
      this.onLit?.(cairn);
    }
    return caught;
  }

  // The nearest cairn still waiting for a flame
  nearestCold(point, range = 5) {
    return this.all.find((c) => !c.lit && c.position.distanceTo(point) < range) ?? null;
  }

  warmthAt(point) {
    return this.all.reduce((most, c) => (
      c.lit ? Math.max(most, fireWarmth(c.position.distanceTo(point), c.size)) : most), 0);
  }

  update(dt, elapsed, wind, playerPos) {
    for (const cairn of this.all) {
      cairn.heat += ((cairn.lit ? 1 : 0) - cairn.heat) * (1 - Math.exp(-2.5 * dt));
      const { heat, fire, flames, light, cap } = cairn;
      fire.visible = heat > 0.02;
      cap.visible = heat < 0.5; // the snow on it does not last
      if (!fire.visible) continue;
      flames.forEach((flame, i) => {
        const lick = Math.sin(elapsed * (9 + i * 4) + cairn.x) * 0.12 + Math.sin(elapsed * 23) * 0.05;
        flame.scale.set(heat, heat * (1 + lick), heat);
        flame.rotation.set(0, elapsed * (i ? -2 : 1.4), -wind * 0.55);
      });
      light.intensity = heat * 34 * cairn.size * (0.9 + Math.sin(elapsed * 11 + cairn.z) * 0.1);
    }
    this.updateBeacon(dt, elapsed, playerPos);
  }

  // A thread up close, but broad enough to be seen from the other end of the
  // valley, where a thread would be thinner than a pixel
  updateBeacon(dt, elapsed, playerPos = null) {
    const { uHeat } = this.beacon.material.uniforms;
    const glow = this.all.at(-1).lit ? 0.9 + Math.sin(elapsed * 1.7) * 0.1 : 0;
    const away = playerPos ? playerPos.distanceTo(this.beacon.position) : 0;
    const wide = 0.35 + away * 0.0075;
    this.beacon.scale.set(wide, 1, wide);
    uHeat.value += (glow - uHeat.value) * (1 - Math.exp(-0.8 * dt));
    this.beacon.visible = uHeat.value > 0.01;
  }
}
