import * as THREE from 'three';
import { CELL, FLOOR, centreOf, room } from './plan.js';
import { Mason } from './Mason.js';

// The floor of the Long Gallery bites. Three beds of spikes come up by turns:
// first only the points, as a warning, and then all the rest.

const PLATE = new THREE.MeshStandardMaterial({ color: 0x3a3230, roughness: 0.9 });
const RUST = new THREE.MeshStandardMaterial({ color: 0xc2b4a4, roughness: 0.5, metalness: 0.15, flatShading: true });

const REST = 1.8, WARN = 0.8, BITE = 0.7;
export const CYCLE = REST + WARN + BITE;
const TALL = 1.2, PEEP = 0.16;
const DEEP = 2.2;   // metres of floor in each bed
const HEARD = 16;

// Where a bed is in its round, given how far into it: how far the spikes stand
// out of the floor, and whether they hurt
export function spikesAt(seconds) {
  const t = ((seconds % CYCLE) + CYCLE) % CYCLE;
  if (t < REST) return { out: Math.max(0, TALL * (1 - t / 0.35)), biting: false };
  if (t < REST + WARN) return { out: PEEP * Math.min(1, (t - REST) / 0.15), biting: false };
  return { out: Math.min(TALL, PEEP + (t - REST - WARN) * 14), biting: true };
}

export class Spikes {
  constructor(group) {
    this.onBite = null; // somebody was standing there
    this.onSnap = null; // (position)
    const { col, row } = room('gallery');
    this.beds = [5, 3, 1].map((down, i) => this._lay(group, centreOf(col, row + down), i * CYCLE / 3));
  }

  _lay(group, { x, z }, late) {
    new Mason(group).box(PLATE, x, FLOOR - 0.01, z, CELL - 0.4, 0.05, DEEP).castShadow = false;
    const teeth = new THREE.Group();
    group.add(teeth);
    const pieces = [];
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 5; j++) {
        pieces.push({ at: [x - 1.54 + i * 0.44, FLOOR - TALL / 2, z - 0.88 + j * 0.44], turn: i + j });
      }
    }
    new Mason(teeth).stamp(new THREE.ConeGeometry(0.075, TALL, 5), RUST, pieces);
    return { position: new THREE.Vector3(x, FLOOR, z), late, teeth, biting: false, bitten: false };
  }

  _isOn(bed, pos) {
    return Math.abs(pos.z - bed.position.z) < DEEP / 2 + 0.15
      && Math.abs(pos.x - bed.position.x) < CELL / 2 && pos.y < FLOOR + 0.9;
  }

  update(elapsed, playerPos) {
    for (const bed of this.beds) {
      const { out, biting } = spikesAt(elapsed + bed.late);
      bed.teeth.position.y = out;
      bed.teeth.visible = out > 0;
      if (biting && !bed.biting && bed.position.distanceTo(playerPos) < HEARD) this.onSnap?.(bed.position);
      if (!biting) bed.bitten = false;
      bed.biting = biting;
      if (biting && !bed.bitten && this._isOn(bed, playerPos)) {
        bed.bitten = true; // once is enough
        this.onBite?.();
      }
    }
  }
}
