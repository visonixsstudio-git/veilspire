import * as THREE from 'three';
import { terrainHeight } from '../Terrain.js';
import { makeRng } from '../../util/noise.js';
import { mergeStatics } from '../../util/mergeStatics.js';
import { TARN } from './mountain.js';

// A lake too high up to have thawed in anyone's memory. The ice is clear, a
// little cracked, and has no interest in helping you stop.

const ICE_RADIUS = 23;

const ICE = new THREE.MeshStandardMaterial({
  color: 0x5f9fc0, roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.9,
});
const CRACK = new THREE.MeshBasicMaterial({
  color: 0xdff2ff, transparent: true, opacity: 0.5, side: THREE.DoubleSide,
});
const FALLS = new THREE.MeshStandardMaterial({
  color: 0xa9d6ee, roughness: 0.15, metalness: 0.1, flatShading: true,
  emissive: 0x2a6f9a, emissiveIntensity: 0.25,
});
const DEEP = new THREE.MeshStandardMaterial({ color: 0x061620, roughness: 0.2 });
const SNOW = new THREE.MeshStandardMaterial({ color: 0xd3dce8, roughness: 0.95, flatShading: true });

export const isOnTarn = (x, z) => Math.hypot(x - TARN.x, z - TARN.z) < ICE_RADIUS;

export class Tarn {
  constructor(group) {
    this.group = new THREE.Group();
    this.colliders = [];
    this.y = terrainHeight(TARN.x, TARN.z);
    group.add(this.group);
    const rng = makeRng(2402);

    const ice = new THREE.Mesh(new THREE.CircleGeometry(ICE_RADIUS, 56).rotateX(-Math.PI / 2), ICE);
    ice.position.set(TARN.x, this.y + 0.05, TARN.z);
    ice.receiveShadow = true;
    this.group.add(ice);

    this._crack(rng);
    this._bank(rng);
    this._freezeFalls(rng);
    this._cutHole();
    mergeStatics(this.group, { cellSize: 1e6 });
  }

  // Cracks wander outwards from a few places, and fork
  _crack(rng) {
    const corners = [];
    const line = (x, z, yaw, length, wide) => {
      while (length > 0) {
        const step = 1.2 + rng() * 2;
        const nx = x + Math.sin(yaw) * step, nz = z + Math.cos(yaw) * step;
        if (Math.hypot(nx, nz) > ICE_RADIUS - 0.5) return;
        const sx = Math.cos(yaw) * wide, sz = -Math.sin(yaw) * wide;
        corners.push(x - sx, 0, z - sz, nx - sx, 0, nz - sz, x + sx, 0, z + sz);
        corners.push(nx - sx, 0, nz - sz, nx + sx, 0, nz + sz, x + sx, 0, z + sz);
        if (rng() < 0.22) line(nx, nz, yaw + (rng() < 0.5 ? 0.8 : -0.8), length * 0.5, wide * 0.6);
        x = nx;
        z = nz;
        yaw += (rng() - 0.5) * 0.9;
        length -= step;
      }
    };
    for (let i = 0; i < 9; i++) {
      const from = rng() * Math.PI * 2, away = rng() * 12;
      line(Math.sin(from) * away, Math.cos(from) * away, rng() * 6.28, 9 + rng() * 14, 0.03);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
    const mesh = new THREE.Mesh(geometry, CRACK);
    mesh.position.set(TARN.x, this.y + 0.065, TARN.z);
    this.group.add(mesh);
  }

  // Snow blown up against the edge, so that the ice has a shore
  _bank(rng) {
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * Math.PI * 2;
      const away = ICE_RADIUS + 0.2 + rng() * 0.7;
      const drift = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), SNOW);
      drift.scale.set(1.5 + rng(), 0.2 + rng() * 0.16, 1 + rng() * 0.6);
      drift.position.set(TARN.x + Math.cos(a) * away, this.y + 0.02, TARN.z + Math.sin(a) * away);
      drift.rotation.y = -a + Math.PI / 2;
      drift.receiveShadow = true;
      this.group.add(drift);
    }
  }

  // The stream that used to feed it, stopped halfway down the rock
  _freezeFalls(rng) {
    const away = Math.atan2(-0.9, -0.75); // the high side, to the northwest
    for (let i = 0; i < 26; i++) {
      const a = away + (i / 25 - 0.5) * 0.52;
      const out = ICE_RADIUS + 3.5 + rng() * 5;
      const x = TARN.x + Math.sin(a) * out, z = TARN.z + Math.cos(a) * out;
      const foot = terrainHeight(x, z);
      const tall = 5 + rng() * 7 - Math.abs(i / 25 - 0.5) * 6;
      const column = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35 + rng() * 0.4, 0.7 + rng() * 0.6, tall, 6), FALLS);
      column.position.set(x, foot + tall / 2 - 0.6, z);
      column.rotation.set((rng() - 0.5) * 0.08, rng() * 3, (rng() - 0.5) * 0.08);
      column.castShadow = true;
      this.group.add(column);
      const point = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.6 + rng(), 6), FALLS);
      point.position.set(x, foot + tall - 0.1, z);
      this.group.add(point);
      this.colliders.push({ type: 'cylinder', x, z, r: 0.95, topY: foot + tall, camBlock: false });
    }
  }

  // Ivo's hole. It is smaller than it looks and you cannot fall in.
  _cutHole() {
    const x = TARN.x + 10.6, z = TARN.z + 11.6;
    const water = new THREE.Mesh(new THREE.CircleGeometry(0.5, 18).rotateX(-Math.PI / 2), DEEP);
    water.position.set(x, this.y + 0.075, z);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.09, 5, 18).rotateX(Math.PI / 2), SNOW);
    rim.position.set(x, this.y + 0.07, z);
    this.group.add(water, rim);
  }
}
