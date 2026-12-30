import * as THREE from 'three';
import { makeRng } from '../../util/noise.js';
import {
  CELL, FLOOR, ROOMS, STAIR, centreOf, corners, inRoom, openCells, roomOfCell, wallFaces, wallRuns,
} from './plan.js';
import { Mason } from './Mason.js';

// The bare halls: floor, walls and roof, raised from the plan. Everything is
// laid stone by stone, but as copies of one block, so it is cheap to draw.

const STONE = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true });
const MORTAR = new THREE.MeshStandardMaterial({ color: 0x1b1a1c, roughness: 1 });
const ROOF = new THREE.MeshStandardMaterial({ color: 0x2b2a2e, roughness: 1, flatShading: true });
const IRON = new THREE.MeshStandardMaterial({ color: 0x232327, roughness: 0.6, metalness: 0.5 });
const FLAME = new THREE.MeshBasicMaterial({ color: 0xffb45a, toneMapped: false });
const DAYLIGHT = new THREE.MeshBasicMaterial({ color: 0xaec4dc, toneMapped: false });

const COURSE = 0.7;       // how tall one row of stones is
const TORCH_EVERY = 3;    // cells of wall
const TORCH_UP = 2.5;

export class Halls {
  constructor(group) {
    this.group = group;
    this.mason = new Mason(group);
    this.colliders = this.mason.colliders;
    this._rng = makeRng(616);
    this._pose = new THREE.Object3D();

    this._faces = wallFaces();
    this._raiseWalls();
    this._layFloor();
    this._closeRoof();
    this._hangTorches();
    this._buildStair();
  }

  // Copies of one shape, each { at, turn, size, shade }
  _stamp(geometry, material, pieces) {
    const mesh = new THREE.InstancedMesh(geometry, material, pieces.length);
    const colour = new THREE.Color();
    pieces.forEach(({ at, turn = 0, size = [1, 1, 1], shade }, i) => {
      this._pose.position.set(...at);
      this._pose.rotation.set(0, turn, 0);
      this._pose.scale.set(...size);
      this._pose.updateMatrix();
      mesh.setMatrixAt(i, this._pose.matrix);
      if (shade) mesh.setColorAt(i, colour.setRGB(...shade));
    });
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.group.add(mesh);
    return mesh;
  }

  _shade(base) {
    const v = base * (0.78 + this._rng() * 0.4);
    return [v, v * 0.97, v * 0.93];
  }

  _raiseWalls() {
    const rng = this._rng;
    const stones = [], backs = [];
    for (const { x, z, nx, nz, from, to } of this._faces) {
      const turn = Math.atan2(nx, nz);
      const alongX = Math.cos(turn), alongZ = -Math.sin(turn);
      backs.push({ at: [x, FLOOR + (from + to) / 2, z], turn, size: [CELL, to - from, 0.1] });
      const courses = Math.round((to - from) / COURSE);
      const tall = (to - from) / courses;
      for (let i = 0; i < courses; i++) {
        // Joints never line up with the ones below
        const split = i % 2 ? [0.28, 0.72] : [0.5];
        const edges = [0, ...split.map((s) => s + (rng() - 0.5) * 0.1), 1];
        for (let s = 0; s < edges.length - 1; s++) {
          const wide = (edges[s + 1] - edges[s]) * CELL;
          const off = (edges[s] + edges[s + 1] - 1) / 2 * CELL;
          stones.push({
            at: [x + alongX * off, FLOOR + from + (i + 0.5) * tall, z + alongZ * off],
            turn,
            size: [wide - 0.05, tall - 0.05, 0.26 + rng() * 0.16],
            shade: this._shade(i === 0 ? 0.22 : 0.32),
          });
        }
      }
    }
    // One stone on top of another where a wall turns
    for (const { x, z, tall } of corners()) {
      const courses = Math.round(tall / COURSE);
      for (let i = 0; i < courses; i++) {
        const size = i % 2 ? 0.56 : 0.5;
        stones.push({
          at: [x, FLOOR + (i + 0.5) * tall / courses, z],
          size: [size, tall / courses - 0.05, size],
          shade: this._shade(0.36),
        });
      }
    }
    const block = new THREE.BoxGeometry(1, 1, 1);
    this._stamp(block, STONE, stones);
    this._stamp(block, MORTAR, backs);
    for (const [col, row, wide] of wallRuns()) {
      const { x, z } = centreOf(col + (wide - 1) / 2, row);
      // Stands a little proud, because the stones do
      this.mason.block(x, FLOOR - 2, z, wide * CELL + 0.3, 24, CELL + 0.3);
    }
  }

  _layFloor() {
    const rng = this._rng;
    const slabs = [], beds = [];
    for (const [col, row] of openCells()) {
      const { x, z } = centreOf(col, row);
      beds.push({ at: [x, FLOOR - 0.12, z], size: [CELL, 0.1, CELL] });
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        slabs.push({
          at: [x + dx, FLOOR - 0.1 + rng() * 0.03, z + dz],
          turn: Math.floor(rng() * 4) * Math.PI / 2,
          size: [1.94, 0.16, 1.94],
          shade: this._shade(0.26),
        });
      }
    }
    const block = new THREE.BoxGeometry(1, 1, 1);
    this._stamp(block, MORTAR, beds);
    this._stamp(block, STONE, slabs);
  }

  _closeRoof() {
    const slabs = [], ribs = [];
    for (const [col, row] of openCells()) {
      const { x, z } = centreOf(col, row);
      const { tall } = roomOfCell(col, row);
      slabs.push({ at: [x, FLOOR + tall + 0.15, z], size: [CELL, 0.3, CELL] });
    }
    // Ribs across the short way, one to each cell
    for (const r of ROOMS) {
      const mid = centreOf(r.col + (r.w - 1) / 2, r.row + (r.h - 1) / 2);
      const alongX = r.w > r.h;
      const many = alongX ? r.w : r.h, wide = (alongX ? r.h : r.w) * CELL;
      for (let i = 0; i <= many; i++) {
        const off = (i - many / 2) * CELL;
        ribs.push({
          at: [mid.x + (alongX ? off : 0), FLOOR + r.tall - 0.15, mid.z + (alongX ? 0 : off)],
          size: alongX ? [0.5, 0.4, wide] : [wide, 0.4, 0.5],
          shade: this._shade(0.24),
        });
      }
    }
    const block = new THREE.BoxGeometry(1, 1, 1);
    this._stamp(block, ROOF, slabs);
    this._stamp(block, STONE, ribs);
  }

  _hangTorches() {
    this.torches = [];
    const brackets = [];
    const whole = this._faces.filter((f) => f.from === 0 && f.room.id !== 'well');
    for (const { x, z, nx, nz, col, row, room } of whole) {
      if ((nx ? row : col) % TORCH_EVERY !== 1) continue;
      const narrow = Math.min(room.w, room.h) === 1;
      if (narrow && nx + nz < 0) continue; // one side is enough
      const at = [x + nx * 0.5, FLOOR + TORCH_UP, z + nz * 0.5];
      brackets.push(
        { at: [x + nx * 0.34, FLOOR + TORCH_UP - 0.35, z + nz * 0.34], size: [0.12, 0.12, 0.12] },
        { at: [at[0], at[1] - 0.25, at[2]], size: [0.2, 0.3, 0.2] },
      );
      const light = new THREE.PointLight(0xff9440, 0, 15, 1.7);
      light.position.set(x + nx * 0.8, FLOOR + TORCH_UP + 0.35, z + nz * 0.8);
      this.group.add(light);
      this.torches.push({ at, light, bright: narrow ? 9 : 17, phase: this._rng() * 20 });
    }
    // Bowls of fire on chains, or the middle of a large room would be black
    for (const r of ROOMS.filter(({ w, h }) => Math.min(w, h) > 3)) {
      const { x, z } = inRoom(r.id);
      const y = FLOOR + r.tall - 2.4;
      brackets.push(
        { at: [x, y - 0.22, z], size: [1.1, 0.16, 1.1] }, { at: [x, y - 0.36, z], size: [0.7, 0.16, 0.7] });
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        brackets.push({ at: [x + dx * 0.5, y + 1.1, z + dz * 0.5], size: [0.05, 2.6, 0.05] });
      }
      const light = new THREE.PointLight(0xffa558, 0, 27, 1.35);
      light.position.set(x, y + 0.1, z);
      this.group.add(light);
      this.torches.push({ at: [x, y, z], light, bright: 40, large: 1.9, phase: this._rng() * 20 });
    }
    this._stamp(new THREE.BoxGeometry(1, 1, 1), IRON, brackets);
    this.flames = this._stamp(new THREE.OctahedronGeometry(0.17, 0), FLAME, this.torches);
  }

  // Steps going up into daylight. Nobody climbs them; standing at the foot is enough.
  _buildStair() {
    const { x, z } = inRoom('well');
    const step = new THREE.BoxGeometry(CELL - 0.6, 0.32, 0.6);
    for (let i = 0; i < 9; i++) {
      this.mason.add(step, ROOF, x, FLOOR + 0.16 + i * 0.32, z - 1.6 + i * 0.42).castShadow = false;
    }
    this.mason.box(DAYLIGHT, x, FLOOR + 3.6, z + 1.55, 2.6, 1.2, 0.1).castShadow = false;
    this.mason.block(x, FLOOR, z, CELL, 5, CELL - 0.8);
    this.daylight = new THREE.PointLight(0xaec4dc, 16, 12, 2);
    this.daylight.position.set(x, FLOOR + 3, STAIR.up.z + 0.6);
    this.group.add(this.daylight);
  }

  update(elapsed) {
    this.torches.forEach(({ at, light, bright, large = 1, phase }, i) => {
      const flicker = Math.sin(elapsed * 9 + phase) * 0.1 + Math.sin(elapsed * 21 + phase * 2) * 0.07;
      light.intensity = bright * (1 + flicker);
      this._pose.position.set(at[0], at[1] + 0.05, at[2]);
      this._pose.rotation.set(0, elapsed * 1.5 + phase, 0);
      this._pose.scale.set(1 - flicker * 0.6, 1.9 + flicker * 3, 1 - flicker * 0.6).multiplyScalar(large);
      this._pose.updateMatrix();
      this.flames.setMatrixAt(i, this._pose.matrix);
    });
    this.flames.instanceMatrix.needsUpdate = true;
  }
}
