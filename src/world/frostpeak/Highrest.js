import * as THREE from 'three';
import { terrainHeight } from '../Terrain.js';
import { makeRng } from '../../util/noise.js';
import { mergeStatics } from '../../util/mergeStatics.js';
import { HIGHREST, TARN } from './mountain.js';

// Highrest: the lodge halfway up, where there is always a fire. Two cabins
// stand beside it, and Ivo's lean-to is a little further on, by the tarn.

const LOG = new THREE.MeshStandardMaterial({ color: 0x6b4a30, roughness: 0.95, flatShading: true });
const DARK = new THREE.MeshStandardMaterial({ color: 0x3f2c1e, roughness: 0.9 });
const PLANK = new THREE.MeshStandardMaterial({ color: 0x80603f, roughness: 0.9 });
const SHINGLE = new THREE.MeshStandardMaterial({
  color: 0x453a35, roughness: 0.95, side: THREE.DoubleSide,
});
const SNOW = new THREE.MeshStandardMaterial({ color: 0xd3dce8, roughness: 0.9 });
const STONE = new THREE.MeshStandardMaterial({ color: 0x5b606b, roughness: 0.95, flatShading: true });
const HIDE = new THREE.MeshStandardMaterial({
  color: 0x9c8260, roughness: 1, side: THREE.DoubleSide,
});
const BLANKET = new THREE.MeshStandardMaterial({ color: 0x8a2f2a, roughness: 1 });
const PANE = new THREE.MeshStandardMaterial({
  color: 0x3a2c18, roughness: 0.4, emissive: 0xffb04a, emissiveIntensity: 1.1,
});

// The lodge: the middle of its floor, and half its length and width
export const LODGE = { x: HIGHREST.x + 11, z: HIGHREST.z, halfX: 7, halfZ: 5, walls: 3.3 };
const DOOR = 1.7; // half the width of the way in, on the west side
const LOG_THICK = 0.42;
const HEARTH = 20; // how brightly it burns
const PENNANTS = [0xc0392f, 0xe0b04a, 0x4a86b4, 0xd3dce8, 0x5a8a4a];

export class Highrest {
  constructor(group) {
    this.group = new THREE.Group();
    group.add(this.group);
    this.colliders = [];
    this.y = terrainHeight(LODGE.x, LODGE.z);
    this._rng = makeRng(70707);

    this._buildLodge();
    this._furnish();
    this._buildCabin(HIGHREST.x + 3, HIGHREST.z - 15);
    this._buildCabin(HIGHREST.x + 4, HIGHREST.z + 16);
    this._buildYard();
    this._buildLeanTo();
    this._buildFires();
    mergeStatics(this.group, { cellSize: 60 });
  }

  _add(geometry, material, x, y, z, turn = [0, 0, 0]) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(...turn);
    mesh.castShadow = mesh.receiveShadow = true;
    this.group.add(mesh);
    return mesh;
  }

  _box(material, x, y, z, w, h, d, turn) {
    return this._add(new THREE.BoxGeometry(w, h, d), material, x, y, z, turn);
  }

  // Something nobody can walk through
  _block(x, y, z, w, h, d, camBlock = true) {
    this.colliders.push({
      type: 'box',
      camBlock,
      box: new THREE.Box3().setFromCenterAndSize(
        new THREE.Vector3(x, y + h / 2, z), new THREE.Vector3(w, h, d)),
    });
  }

  // A wall of logs from one point to another, along x or along z
  _logs(x, y, z, length, tall, alongX) {
    const rows = Math.round(tall / LOG_THICK);
    for (let i = 0; i < rows; i++) {
      const log = new THREE.CylinderGeometry(LOG_THICK / 2, LOG_THICK / 2, length, 7).rotateY(i);
      this._add(log, LOG, x, y + (i + 0.5) * LOG_THICK, z,
        alongX ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0]);
    }
    // Moss packed between them, or daylight shows through
    const [w, d] = alongX ? [length - 0.7, 0.16] : [0.16, length - 0.7];
    this._box(DARK, x, y + tall / 2, z, w, tall, d);
    this._block(x, y, z, alongX ? length : LOG_THICK, tall, alongX ? LOG_THICK : length);
  }

  // A pitched roof with its ridge along x, and the snow lying on it
  _roof(x, y, z, halfX, halfZ, rise) {
    const slope = Math.hypot(halfZ, rise), pitch = Math.atan2(rise, halfZ);
    for (const side of [-1, 1]) {
      const at = [x, y + rise / 2, z + side * halfZ / 2];
      this._box(SHINGLE, ...at, halfX * 2, 0.14, slope, [side * pitch, 0, 0]);
      this._box(SNOW, at[0], at[1] + 0.2, at[2] - side * 0.06, halfX * 2 - 0.3, 0.26, slope * 0.94,
        [side * pitch, 0, 0]);
    }
    // The ends under the ridge
    const gable = new THREE.Shape([
      new THREE.Vector2(-halfZ * 0.86, 0), new THREE.Vector2(halfZ * 0.86, 0),
      new THREE.Vector2(0, rise * 0.86),
    ]);
    const inset = halfX * 0.86;
    for (const end of [-1, 1]) {
      const wall = new THREE.ExtrudeGeometry(gable, { depth: 0.2, bevelEnabled: false });
      this._add(wall, DARK, x + end * inset - 0.1, y, z, [0, Math.PI / 2, 0]);
    }
  }

  _buildLodge() {
    const { x, z, halfX, halfZ, walls } = LODGE;
    const { y } = this;
    this._box(PLANK, x, y - 0.05, z, halfX * 2, 0.2, halfZ * 2).castShadow = false;
    this._logs(x, y, z - halfZ, halfX * 2 + 0.6, walls, true);
    this._logs(x, y, z + halfZ, halfX * 2 + 0.6, walls, true);
    this._logs(x + halfX, y, z, halfZ * 2 + 0.6, walls, false);
    const side = halfZ - DOOR;
    for (const s of [-1, 1]) this._logs(x - halfX, y, z + s * (DOOR + side / 2), side, walls, false);
    // Over the door
    this._box(DARK, x - halfX, y + walls - 0.3, z, 0.5, 0.6, DOOR * 2 + 0.4);
    for (const s of [-1, 1]) this._box(DARK, x - halfX, y + walls / 2, z + s * DOOR, 0.5, walls, 0.26);
    this._roof(x, y + walls - 0.1, z, halfX + 1.1, halfZ + 1.1, 3.6);
    for (const at of [-4, 0, 4]) this._box(DARK, x + at, y + walls, z, 0.28, 0.28, halfZ * 2);
    // Lit windows down both long sides
    for (const at of [-3.6, 0.4]) {
      for (const s of [-1, 1]) {
        this._box(PANE, x + at, y + 1.9, z + s * (halfZ + 0.02), 1.1, 0.8, LOG_THICK + 0.08);
        this._box(DARK, x + at, y + 1.9, z + s * (halfZ + 0.02), 0.09, 0.86, LOG_THICK + 0.14);
        this._box(DARK, x + at, y + 1.43, z + s * (halfZ + 0.05), 1.35, 0.12, LOG_THICK + 0.24);
      }
    }
  }

  _furnish() {
    const { x, z, halfX, halfZ, walls } = LODGE;
    const { y } = this;
    // The hearth against the far wall, and its chimney
    const back = x + halfX - 0.9;
    for (const s of [-1, 1]) this._box(STONE, back, y + 0.7, z + s * 1.15, 1.3, 1.4, 0.5);
    this._box(STONE, back, y + 1.6, z, 1.4, 0.45, 2.9);
    this._box(STONE, back + 0.2, y + 2.7, z, 0.95, 1.9, 1.8);
    this._box(STONE, back + 0.3, y + 5.4, z, 0.9, 4.4, 1.2);
    this._box(SNOW, back + 0.3, y + 7.66, z, 1, 0.14, 1.3);
    this._block(back, y, z, 1.4, walls, 2.9);
    for (const [dz, turn] of [[-0.25, 0.3], [0.2, -0.25], [0, 0.9]]) {
      this._add(new THREE.CylinderGeometry(0.1, 0.11, 1, 6), DARK, back - 0.1, y + 0.2, z + dz,
        [Math.PI / 2, turn, 0]);
    }
    // One long table, and benches down both sides of it
    this._box(PLANK, x - 0.6, y + 0.86, z, 4.6, 0.12, 1.15);
    for (const end of [-1.9, 1.9]) this._box(DARK, x - 0.6 + end, y + 0.42, z, 0.16, 0.8, 0.9);
    this._block(x - 0.6, y, z, 4.6, 0.92, 1.15, false);
    for (const s of [-1, 1]) this._box(PLANK, x - 0.6, y + 0.45, z + s * 1.15, 4.2, 0.1, 0.4);
    for (const [dx, dz] of [[-1.7, 0.2], [-0.4, -0.25], [0.8, 0.22]]) {
      this._add(new THREE.CylinderGeometry(0.15, 0.09, 0.12, 9), STONE, x - 0.6 + dx, y + 0.98, z + dz);
    }
    // Beds in the corners by the door, under the eaves
    this.beds = [];
    for (const s of [-1, 1]) {
      const bx = x - halfX + 1.9, bz = z + s * (halfZ - 1);
      this._box(DARK, bx, y + 0.28, bz, 2.3, 0.36, 1.15);
      this._box(BLANKET, bx + 0.25, y + 0.52, bz, 1.75, 0.16, 1.2);
      this._box(HIDE, bx - 0.85, y + 0.55, bz, 0.45, 0.2, 0.9);
      this._block(bx, y, bz, 2.3, 0.55, 1.15, false);
      this.beds.push(new THREE.Vector3(bx, y, bz));
    }
    // Rugs, and a shelf with whatever Marit has bottled
    this._box(HIDE, x + 3.6, y + 0.07, z, 1.8, 0.05, 2.6).castShadow = false;
    this._box(DARK, x + 3.4, y + 1.7, z - halfZ + 0.42, 2.6, 0.08, 0.34);
    for (let i = 0; i < 7; i++) {
      this._add(new THREE.CylinderGeometry(0.08, 0.1, 0.24, 7), i % 3 ? STONE : BLANKET,
        x + 2.3 + i * 0.36, y + 1.86, z - halfZ + 0.42);
    }
  }

  // Closed up: somebody lives there and is keeping the heat in
  _buildCabin(x, z) {
    const y = terrainHeight(x, z);
    const half = 2.6, tall = 2.5;
    for (const s of [-1, 1]) {
      this._logs(x, y, z + s * half, half * 2 + 0.5, tall, true);
      this._logs(x + s * half, y, z, half * 2 + 0.5, tall, false);
    }
    this._roof(x, y + tall - 0.1, z, half + 0.7, half + 0.7, 2.3);
    this._block(x, y, z, half * 2, tall + 1, half * 2);
    this._box(DARK, x - half - 0.1, y + 0.95, z + 0.6, LOG_THICK, 1.9, 1);
    this._box(PANE, x - half - 0.1, y + 1.4, z - 1, LOG_THICK, 0.6, 0.7);
  }

  _buildYard() {
    const rng = this._rng;
    const { x, z } = HIGHREST;
    // Firewood, stacked against the lodge
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 9 - row; i++) {
        const wood = new THREE.CylinderGeometry(0.15, 0.16, 0.9, 6);
        this._add(wood, rng() < 0.3 ? DARK : LOG, LODGE.x - 1.4 + i * 0.33 + row * 0.16,
          this.y + 0.16 + row * 0.27, z + LODGE.halfZ + 0.95, [Math.PI / 2, rng() * 3, 0]);
      }
    }
    this._block(LODGE.x, this.y, z + LODGE.halfZ + 0.95, 3.2, 1.1, 0.95, false);

    // A sled with its runners in the snow
    const sx = x - 1, sz = z - 6.5, sy = terrainHeight(sx, sz);
    this._box(PLANK, sx, sy + 0.42, sz, 2.4, 0.08, 0.9, [0, 0.4, 0]);
    this._box(HIDE, sx - 0.3, sy + 0.62, sz + 0.1, 1.2, 0.36, 0.7, [0, 0.4, 0]);
    for (const s of [-1, 1]) {
      this._box(DARK, sx + Math.sin(0.4) * s * 0.4, sy + 0.2, sz + Math.cos(0.4) * s * 0.4,
        2.7, 0.08, 0.07, [0, 0.4, 0]);
    }
    this._block(sx, sy, sz, 2.4, 0.8, 1.6, false);

    // Two poles by the trail with pennants strung between them and the lodge
    const poles = [[x - 9, z - 7], [x - 9, z + 7]].map(([px, pz]) => {
      const py = terrainHeight(px, pz);
      this._add(new THREE.CylinderGeometry(0.09, 0.13, 4.8, 6), DARK, px, py + 2.3, pz);
      this.colliders.push({ type: 'cylinder', x: px, z: pz, r: 0.2, topY: py + 4.7, camBlock: false });
      return new THREE.Vector3(px, py + 4.5, pz);
    });
    poles.forEach((from, i) => {
      const eaves = new THREE.Vector3(
        LODGE.x - LODGE.halfX - 1, this.y + 6.2, z + (i ? 0.3 : -0.3));
      this._pennants(from, eaves);
    });
    this._pennants(...poles);
  }

  _pennants(from, to) {
    const cloth = PENNANTS.map((color) => new THREE.MeshStandardMaterial({
      color, roughness: 1, side: THREE.DoubleSide,
    }));
    const count = Math.round(from.distanceTo(to) / 0.8);
    const yaw = Math.atan2(from.z - to.z, to.x - from.x);
    const at = new THREE.Vector3();
    for (let i = 1; i < count; i++) {
      const t = i / count;
      at.lerpVectors(from, to, t);
      at.y -= Math.sin(t * Math.PI) * 1.1; // the line sags
      const flag = new THREE.PlaneGeometry(0.42, 0.5).translate(0, -0.25, 0);
      this._add(flag, cloth[i % cloth.length], at.x, at.y, at.z, [0, yaw, 0]).castShadow = false;
    }
  }

  // Ivo's place: a hide stretched over poles, open towards the ice
  _buildLeanTo() {
    const x = TARN.x + 17, z = TARN.z + 17;
    const y = terrainHeight(x, z);
    const facing = Math.atan2(TARN.x - x, TARN.z - z);
    const root = new THREE.Group();
    root.position.set(x, y, z);
    root.rotation.y = facing;
    this.group.add(root);
    const add = (geometry, material, at, turn = [0, 0, 0]) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...at);
      mesh.rotation.set(...turn);
      mesh.castShadow = mesh.receiveShadow = true;
      root.add(mesh);
    };
    for (const s of [-1, 1]) {
      add(new THREE.CylinderGeometry(0.07, 0.08, 2.5, 6), DARK, [s * 1.6, 1.2, 0.9]);
      add(new THREE.CylinderGeometry(0.05, 0.06, 3.5, 6), DARK, [s * 1.6, 1.15, -0.4], [0.82, 0, 0]);
    }
    add(new THREE.PlaneGeometry(3.6, 3.5).rotateY(Math.PI), HIDE, [0, 1.22, -0.35], [0.82, 0, 0]);
    add(new THREE.BoxGeometry(2, 0.3, 0.9), HIDE, [-0.4, 0.15, -0.5]);
    add(new THREE.BoxGeometry(0.7, 0.45, 0.5), PLANK, [1.1, 0.22, 0]);
    add(new THREE.CylinderGeometry(0.02, 0.035, 2.8, 5), LOG, [2.1, 0.9, 1.1], [0.9, 0, -0.2]);
    this.colliders.push({ type: 'cylinder', x, z, r: 1.2, topY: y + 1.9, camBlock: false });
  }

  // Everything that moves: the hearth, a lantern over the door, and the smoke
  _buildFires() {
    const { x, z, halfX } = LODGE;
    const live = new THREE.Group();
    live.userData.dynamic = true;
    this.group.add(live);
    const flameMat = (color) => {
      const m = new THREE.MeshBasicMaterial({
        color, transparent: true, opacity: 0.88, depthWrite: false, toneMapped: false,
      });
      return m;
    };
    this.flames = [[-0.4, 0.3, 0xff9a3a], [0.35, 0.27, 0xff9a3a], [0, 0.4, 0xffd98a]].map(([dz, r, color]) => {
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(r, r * 3, 7).translate(0, r * 1.5, 0), flameMat(color));
      flame.position.set(x + halfX - 1.05, this.y + 0.2, z + dz);
      live.add(flame);
      return flame;
    });
    this.hearthLight = new THREE.PointLight(0xff9a4a, HEARTH, 17, 2);
    this.hearthLight.position.set(x + halfX - 4, this.y + 2.1, z);
    const lantern = new THREE.PointLight(0xffc070, 9, 13, 2);
    lantern.position.set(x - halfX - 1.2, this.y + 2.4, z + DOOR + 0.7);
    live.add(this.hearthLight, lantern);
    this._box(PANE, x - halfX - 0.5, this.y + 2.3, z + DOOR + 0.7, 0.24, 0.34, 0.24);

    const puff = new THREE.IcosahedronGeometry(0.42, 1);
    this.smoke = Array.from({ length: 7 }, () => {
      const mesh = new THREE.Mesh(puff, new THREE.MeshBasicMaterial({
        color: 0xaab2bd, transparent: true, depthWrite: false,
      }));
      live.add(mesh);
      return mesh;
    });
    this.chimney = new THREE.Vector3(x + halfX - 0.6, this.y + 7.8, z);
  }

  isInside({ x, y, z }) {
    return Math.abs(x - LODGE.x) < LODGE.halfX && Math.abs(z - LODGE.z) < LODGE.halfZ
      && y > this.y - 1 && y < this.y + 5;
  }

  // The bed someone is standing next to, if any
  nearestBed(point, range = 1.9) {
    return this.beds.find((bed) => bed.distanceTo(point) < range) ?? null;
  }

  update(elapsed, wind) {
    this.flames.forEach((flame, i) => {
      flame.scale.set(1, 1 + Math.sin(elapsed * (8 + i * 3) + i) * 0.16, 1);
      flame.rotation.y = elapsed * (i - 1);
    });
    this.hearthLight.intensity = HEARTH + Math.sin(elapsed * 10) * 1.2 + Math.sin(elapsed * 23) * 0.7;
    this.smoke.forEach((puff, i) => {
      const t = (elapsed * 0.13 + i / this.smoke.length) % 1;
      puff.position.copy(this.chimney);
      puff.position.x += t * (1.5 + wind * 12);
      puff.position.y += t * (7 - wind * 5);
      puff.scale.setScalar(0.6 + t * 2.4);
      puff.material.opacity = 0.32 * Math.sin(Math.PI * Math.min(1, t * 1.05));
    });
  }
}
