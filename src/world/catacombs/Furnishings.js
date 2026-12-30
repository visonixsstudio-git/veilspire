import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeRng } from '../../util/noise.js';
import { mergeStatics } from '../../util/mergeStatics.js';
import { CELL, FLOOR, inRoom, room } from './plan.js';
import { Mason } from './Mason.js';

// What was put in the halls by the people who dug them, and what has piled up
// there since.

const DRESSED = new THREE.MeshStandardMaterial({ color: 0x77736b, roughness: 0.9, flatShading: true });
const TOMB = new THREE.MeshStandardMaterial({ color: 0x8f8a7e, roughness: 0.85, flatShading: true });
const BONE = new THREE.MeshStandardMaterial({ color: 0xcdbf9f, roughness: 0.85, flatShading: true });
const OAK = new THREE.MeshStandardMaterial({ color: 0x4a3423, roughness: 0.9 });
const IRON = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.55, metalness: 0.6 });
const WAX = new THREE.MeshStandardMaterial({ color: 0xe6dcc0, roughness: 0.7, emissive: 0xff9a40, emissiveIntensity: 0.25 });
const CLAY = new THREE.MeshStandardMaterial({ color: 0x7a5238, roughness: 0.9 });
const WICK = new THREE.MeshBasicMaterial({ color: 0xffc874, toneMapped: false });
const CLOTH = [0x5a2028, 0x27385c, 0x2f4a34, 0x5c4a20].map((color) => new THREE.MeshStandardMaterial({
  color, roughness: 1, side: THREE.DoubleSide,
}));

const MOTES = 240;

// Skull and jaw in one, looking along +z
function skullShape() {
  const dome = new THREE.IcosahedronGeometry(0.15, 1).scale(0.86, 0.95, 1.05);
  const jaw = new THREE.IcosahedronGeometry(0.09, 0).scale(0.9, 0.9, 0.9).translate(0, -0.12, 0.07);
  return mergeGeometries([dome, jaw]);
}

function boneShape() {
  const shaft = new THREE.CylinderGeometry(0.028, 0.028, 0.44, 5).toNonIndexed();
  const ends = [-0.23, 0.23].map((y) => new THREE.IcosahedronGeometry(0.052, 0).translate(0, y, 0));
  for (const g of [shaft, ...ends]) g.deleteAttribute('uv');
  return mergeGeometries([shaft, ...ends]);
}

export class Furnishings {
  constructor(group) {
    this.group = new THREE.Group();
    group.add(this.group);
    this.mason = new Mason(this.group);
    this.colliders = this.mason.colliders;
    this._rng = makeRng(1313);
    this._skulls = [];
    this._bones = [];
    this._candles = [];

    this._furnishLanding();
    this._furnishHall();
    this._furnishOssuary();
    this._furnishChapel();
    this._furnishVault();
    this._furnishCells();
    this._furnishTomb();
    mergeStatics(this.group, { cellSize: 40 });
    this.mason.stamp(skullShape(), BONE, this._skulls);
    this.mason.stamp(boneShape(), BONE, this._bones);
    this.mason.stamp(new THREE.CylinderGeometry(0.05, 0.06, 1, 6), WAX,
      this._candles.map(({ at, tall }) => ({ at: [at[0], at[1] + tall / 2, at[2]], size: [1, tall, 1] })));
    this.mason.stamp(new THREE.OctahedronGeometry(0.035, 0).scale(1, 2, 1), WICK,
      this._candles.map(({ at, tall }) => ({ at: [at[0], at[1] + tall + 0.07, at[2]] })));
    this._raiseDust();
  }

  _pillar(x, z, tall) {
    const { mason } = this;
    mason.box(DRESSED, x, FLOOR + 0.3, z, 2, 0.6, 2);
    mason.add(new THREE.CylinderGeometry(0.66, 0.76, tall - 1.2, 10), DRESSED, x, FLOOR + tall / 2, z);
    for (const up of [0.8, tall - 0.95]) {
      mason.add(new THREE.CylinderGeometry(0.88, 0.88, 0.22, 10), DRESSED, x, FLOOR + up, z);
    }
    mason.box(DRESSED, x, FLOOR + tall - 0.45, z, 2, 0.7, 2);
    mason.block(x, FLOOR, z, 1.9, tall, 1.9, false);
  }

  // A stone coffin with a lid, and somebody carved lying on top of it
  _coffin(x, z, alongX, { effigy = false, open = false } = {}) {
    const { mason } = this;
    const size = (long, tall, wide) => (alongX ? [long, tall, wide] : [wide, tall, long]);
    mason.box(TOMB, x, FLOOR + 0.12, z, ...size(2.9, 0.24, 1.5));
    mason.box(TOMB, x, FLOOR + 0.62, z, ...size(2.5, 0.8, 1.1));
    const slid = open ? 0.55 : 0;
    mason.box(DRESSED, x + (alongX ? 0 : slid), FLOOR + 1.12, z + (alongX ? slid : 0),
      ...size(2.75, 0.2, 1.35), [0, open ? 0.22 : 0, 0]);
    if (effigy) {
      const put = (along, up, long, tall, wide) => mason.box(TOMB,
        x + (alongX ? along : 0), FLOOR + up, z + (alongX ? 0 : along), ...size(long, tall, wide));
      put(0.15, 1.36, 1.5, 0.3, 0.6);
      put(-0.85, 1.3, 0.5, 0.16, 0.7);
      mason.add(new THREE.IcosahedronGeometry(0.2, 1), TOMB,
        x + (alongX ? -0.85 : 0), FLOOR + 1.52, z + (alongX ? 0 : -0.85));
    }
    mason.block(x, FLOOR, z, ...size(2.7, 1.25, 1.3), false);
  }

  _candle(x, y, z) {
    this._candles.push({ at: [x, y, z], tall: 0.14 + this._rng() * 0.26 });
  }

  // A few candles standing in their own wax
  _candlesAt(x, z, many, up = 0) {
    for (let i = 0; i < many; i++) {
      const a = this._rng() * 6.28, r = Math.sqrt(this._rng()) * 0.5;
      this._candle(x + Math.cos(a) * r, FLOOR + up, z + Math.sin(a) * r);
    }
  }

  _heap(x, z, wide, many) {
    const rng = this._rng;
    for (let i = 0; i < many; i++) {
      const a = rng() * 6.28, r = rng() * wide;
      const up = (1 - r / wide) * wide * 0.42 * rng();
      const at = [x + Math.cos(a) * r, FLOOR + 0.08 + up, z + Math.sin(a) * r];
      const turn = [rng() * 6.28, rng() * 6.28, rng() * 6.28];
      if (rng() < 0.3) this._skulls.push({ at, turn: [turn[0] * 0.1, turn[1], turn[2] * 0.1] });
      else this._bones.push({ at, turn });
    }
  }

  _urn(x, z, size = 1) {
    const shape = new THREE.LatheGeometry(
      [[0.12, 0], [0.26, 0.2], [0.3, 0.42], [0.17, 0.66], [0.2, 0.74]].map((p) => new THREE.Vector2(...p)), 9);
    const urn = this.mason.add(shape, CLAY, x, FLOOR, z);
    urn.scale.setScalar(size);
    this.mason.post(x, FLOOR, z, 0.28 * size, 0.8 * size);
  }

  _banner(x, z, nx, nz, cloth) {
    const y = FLOOR + 5.1;
    this.mason.box(IRON, x + nx * 0.45, y + 1.3, z + nz * 0.45, nx ? 0.08 : 1.9, 0.08, nx ? 1.9 : 0.08);
    this.mason.add(new THREE.PlaneGeometry(1.6, 2.6), CLOTH[cloth], x + nx * 0.42, y, z + nz * 0.42,
      [0, Math.atan2(nx, nz), 0]);
  }

  // The sexton keeps tools here, close enough to the stair to leave in a hurry
  _furnishLanding() {
    const { mason } = this;
    const { x, z } = inRoom('landing');
    for (const [dx, dz] of [[4.7, 4.5], [4.8, 3.2], [3.6, 4.8]]) {
      mason.add(new THREE.CylinderGeometry(0.42, 0.36, 1.05, 9), OAK, x + dx, FLOOR + 0.52, z + dz);
      mason.add(new THREE.CylinderGeometry(0.43, 0.43, 0.07, 9), IRON, x + dx, FLOOR + 0.75, z + dz);
      mason.post(x + dx, FLOOR, z + dz, 0.44, 1.05);
    }
    mason.box(OAK, x - 5, FLOOR + 1, z + 4.4, 0.06, 1.9, 0.06, [0, 0, 0.16]);
    mason.box(IRON, x - 4.86, FLOOR + 0.16, z + 4.4, 0.28, 0.4, 0.05, [0, 0, 0.16]);
    this._candlesAt(x - 4.7, z - 4.6, 7);
  }

  _furnishHall() {
    const { x, z } = inRoom('hall');
    const { tall, w } = room('hall');
    for (const dx of [-7, 7]) for (const dz of [-8, 8]) this._pillar(x + dx, z + dz, tall);
    const wall = w * CELL / 2;
    [[-8, -1], [8, -1], [-8, 1], [8, 1]].forEach(([d, s], i) => this._banner(x + d, z + s * wall, 0, -s, i));
    for (const s of [-1, 1]) {
      this._coffin(x + s * 11.6, z - 6.5, false);
      this._coffin(x + s * 11.6, z + 6.5, false);
    }
    this._heap(x - 12, z + 12, 1.2, 26);
    this._urn(x + 12.6, z - 12.4, 1.3);
    this._urn(x + 11.7, z - 12.8);
    this._candlesAt(x - 7, z - 9.6, 6);
    this._candlesAt(x + 7, z + 9.6, 6);
  }

  // Shelves of the dead, sorted by somebody with a great deal of time
  _furnishOssuary() {
    const { mason, _rng: rng } = this;
    const { x, z } = inRoom('ossuary');
    const wall = 14 - 0.62;
    const shelve = (cx, cz, long, alongX, face) => {
      for (const up of [0.55, 1.15, 1.75]) {
        mason.box(DRESSED, cx, FLOOR + up - 0.24, cz, alongX ? long : 0.62, 0.1, alongX ? 0.62 : long);
        for (let d = -long / 2 + 0.25; d < long / 2 - 0.1; d += 0.38) {
          if (rng() < 0.12) continue;
          const at = alongX ? [cx + d, FLOOR + up, cz] : [cx, FLOOR + up, cz + d];
          this._skulls.push({ at, turn: face + (rng() - 0.5) * 0.7 });
        }
      }
      for (const end of [-long / 2, long / 2]) {
        mason.box(DRESSED, cx + (alongX ? end : 0), FLOOR + 1.05, cz + (alongX ? 0 : end), 0.3, 2.1, 0.3);
      }
      mason.block(cx, FLOOR, cz, alongX ? long : 0.7, 2.1, alongX ? 0.7 : long, false);
    };
    shelve(x - wall, z - 7, 9, false, Math.PI / 2);
    shelve(x - wall, z + 7, 9, false, Math.PI / 2);
    shelve(x + 7.4, z - wall, 9, true, 0);
    shelve(x - 7.4, z - wall, 9, true, 0);
    shelve(x, z + wall, 14, true, Math.PI);
    for (const [dx, dz, wide, many] of [[-5, 4, 1.7, 60], [6, -5, 1.5, 48], [8.5, 9, 1.3, 36]]) {
      this._heap(x + dx, z + dz, wide, many);
      mason.post(x + dx, FLOOR, z + dz, wide * 0.55, 0.6);
    }
    this._candlesAt(x - 11.4, z, 9);
  }

  _furnishChapel() {
    const { mason } = this;
    const { x, z } = inRoom('chapel');
    const front = z + 11.2; // the altar is as far from the way out as it can be
    mason.box(DRESSED, x, FLOOR + 0.12, front, 9, 0.24, 4);
    mason.box(TOMB, x, FLOOR + 0.75, front + 0.6, 3.6, 1.05, 1.2);
    mason.box(DRESSED, x, FLOOR + 1.35, front + 0.6, 4, 0.16, 1.5);
    mason.block(x, FLOOR, front + 0.6, 4, 1.4, 1.5, false);
    for (const dx of [-1.5, -1.2, 1.1, 1.45]) this._candle(x + dx, FLOOR + 1.43, front + 0.6);
    this._candlesAt(x - 3.6, front + 0.4, 6, 0.24);
    this._candlesAt(x + 3.6, front + 0.4, 6, 0.24);
    // Pews, some of them where they were left
    for (const row of [0, 1, 2]) {
      for (const s of [-1, 1]) {
        if (row === 2 && s === 1) continue;
        const px = x + s * 4, pz = z + 6.5 - row * 2.6;
        const askew = row === 1 && s === -1 ? 0.2 : 0;
        mason.box(OAK, px, FLOOR + 0.48, pz, 4.4, 0.1, 0.55, [0, askew, 0]);
        mason.box(OAK, px, FLOOR + 0.8, pz - 0.3, 4.4, 0.7, 0.08, [0, askew, 0]);
        for (const end of [-1.9, 1.9]) mason.box(OAK, px + end, FLOOR + 0.24, pz, 0.12, 0.48, 0.5, [0, askew, 0]);
        mason.block(px, FLOOR, pz - 0.1, 4.4, 0.95, 0.9, false);
      }
    }
  }

  _furnishVault() {
    const { mason } = this;
    const { x, z } = inRoom('vault');
    this._coffin(x - 6.5, z - 2, false, { effigy: true });
    this._coffin(x + 6.5, z - 2, false, { open: true });
    this._coffin(x, z - 5.6, true, { effigy: true });
    // Merchants took some of it with them
    for (const [dx, dz] of [[-8.4, 6], [-7.2, 6.6], [7.9, 6.2]]) {
      mason.box(OAK, x + dx, FLOOR + 0.35, z + dz, 0.95, 0.7, 0.7, [0, dx, 0]);
      mason.box(IRON, x + dx, FLOOR + 0.36, z + dz, 0.99, 0.12, 0.74, [0, dx, 0]);
      mason.post(x + dx, FLOOR, z + dz, 0.55, 0.7);
    }
    this._urn(x + 9, z - 7);
    this._heap(x + 8, z + 0.6, 0.9, 16);
  }

  _furnishCells() {
    const { mason, _rng: rng } = this;
    const { x, z } = inRoom('cells');
    for (const dx of [-10, -5.5, 5.5, 10]) this._coffin(x + dx, z - 4.6, false, { effigy: dx === -10, open: dx === 5.5 });
    // Shelves of books nobody has returned
    for (const s of [-1, 1]) {
      const cx = x + s * 8, cz = z + 7.3;
      mason.box(OAK, cx, FLOOR + 1.1, cz + 0.22, 5, 2.2, 0.08);
      for (const up of [0.1, 0.8, 1.5, 2.2]) mason.box(OAK, cx, FLOOR + up, cz, 5, 0.08, 0.5);
      for (const up of [0.14, 0.84, 1.54]) {
        for (let d = -2.35; d < 2.3; d += 0.13 + rng() * 0.12) {
          if (rng() < 0.2) { d += 0.3; continue; }
          const tall = 0.36 + rng() * 0.16;
          mason.box(CLOTH[Math.floor(rng() * 4)], cx + d, FLOOR + up + tall / 2, cz, 0.1, tall, 0.34,
            [0, 0, rng() < 0.15 ? 0.2 : 0]);
        }
      }
      mason.block(cx, FLOOR, cz, 5, 2.3, 0.7, false);
    }
    this._candlesAt(x, z - 7, 8);
  }

  _furnishTomb() {
    const { mason } = this;
    const { x, z } = inRoom('tomb');
    for (const dx of [-12, 12]) this._pillar(x + dx, z + 5, room('tomb').tall);
    // Four founders side by side, on a step of their own
    mason.box(DRESSED, x, FLOOR + 0.1, z - 5.4, 21, 0.2, 5.6);
    [-7.5, -2.5, 2.5, 7.5].forEach((dx, i) => {
      this._coffin(x + dx, z - 5.4, false, { effigy: true });
      this._banner(x + dx, z - 10, 0, 1, i);
      this._candlesAt(x + dx + 1.5, z - 3.4, 4, 0.2);
    });
    this._urn(x - 16, z - 8, 1.5);
    this._urn(x + 16, z - 8, 1.5);
    this._heap(x + 16, z + 8, 1.1, 22);
  }

  // Dust in the light, always around whoever is there to stir it up
  _raiseDust() {
    const spots = new Float32Array(MOTES * 3);
    for (let i = 0; i < MOTES; i++) {
      spots[i * 3] = (this._rng() - 0.5) * 24;
      spots[i * 3 + 1] = this._rng() * 5;
      spots[i * 3 + 2] = (this._rng() - 0.5) * 24;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(spots, 3));
    this.dust = new THREE.Points(geometry, new THREE.PointsMaterial({
      color: 0xffd9a8, size: 0.035, transparent: true, opacity: 0.4, depthWrite: false,
    }));
    this.dust.frustumCulled = false;
    this.group.add(this.dust);
  }

  update(elapsed, playerPos) {
    // The cloud moves in whole steps of its own size, so nobody sees it follow
    const snap = (v) => Math.round(v / 6) * 6;
    this.dust.position.set(snap(playerPos.x) + Math.sin(elapsed * 0.11) * 1.5,
      FLOOR + Math.sin(elapsed * 0.17) * 0.4, snap(playerPos.z) + Math.cos(elapsed * 0.13) * 1.5);
  }
}
