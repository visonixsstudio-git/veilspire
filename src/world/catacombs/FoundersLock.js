import * as THREE from 'three';
import { readSection, writeSection } from '../../systems/SaveStore.js';
import { OpenFire } from '../OpenFire.js';
import { FLOOR, inRoom, room } from './plan.js';
import { Mason } from './Mason.js';

// What keeps people out of the founders' tomb. Four fires stand in the chapel,
// and have to be lit in the order the carving in the hall gives. That frees a
// chain in the ossuary, and the chain lifts the gate across the Long Gallery.

const PLINTH = new THREE.MeshStandardMaterial({ color: 0x77736b, roughness: 0.9, flatShading: true });
const SLATE = new THREE.MeshStandardMaterial({ color: 0x35343a, roughness: 0.8 });
const BRASS = new THREE.MeshStandardMaterial({ color: 0xd2a44e, roughness: 0.45, metalness: 0.5 });
const IRON = new THREE.MeshStandardMaterial({ color: 0x2f3036, roughness: 0.5, metalness: 0.6 });

export const FIRES = [
  { id: 'spade', off: [10, 7] },
  { id: 'bell', off: [-10, -7] },
  { id: 'book', off: [10, -7] },
  { id: 'key', off: [-10, 7] },
];

const GATE = inRoom('gallery', 0, 14.8);
const CHAIN = inRoom('ossuary', 13.45, 4.4);
const REACH = 2.4;
const LIFTS_IN = 4; // seconds

// Each sign is a few flat pieces: [x, y, wide, tall, tilt]
const SIGNS = {
  spade: [[0, 0.12, 0.07, 0.42, 0], [0, 0.34, 0.26, 0.07, 0], [0, -0.2, 0.3, 0.26, 0], [0, -0.33, 0.2, 0.2, Math.PI / 4]],
  bell: [[0, 0.3, 0.1, 0.1, 0], [0, 0.17, 0.22, 0.2, 0], [0, 0, 0.32, 0.22, 0], [0, -0.16, 0.48, 0.1, 0], [0, -0.28, 0.12, 0.1, 0]],
  book: [[-0.17, 0, 0.3, 0.46, 0.1], [0.17, 0, 0.3, 0.46, -0.1]],
  key: [[-0.14, 0.32, 0.07, 0.24, 0], [0.14, 0.32, 0.07, 0.24, 0], [0, 0.42, 0.34, 0.07, 0], [0, 0.21, 0.34, 0.07, 0],
    [0, -0.1, 0.08, 0.56, 0], [0.12, -0.32, 0.2, 0.07, 0], [0.1, -0.18, 0.15, 0.07, 0]],
};

export class FoundersLock {
  constructor(group) {
    this.group = new THREE.Group();
    group.add(this.group);
    this.mason = new Mason(this.group);
    this.colliders = this.mason.colliders;
    this.onLit = null;      // (fire, how many burn now)
    this.onWrong = null;    // (fire)
    this.onStuck = null;    // the chain was pulled too soon
    this.onOpened = null;

    const saved = readSection('founders') ?? {};
    this.open = saved.open === true;
    const order = FIRES.map((f) => f.id);
    const lit = Array.isArray(saved.lit) ? saved.lit : [];
    this.lit = this.open ? order : order.filter((id, i) => lit[i] === id);
    this.raised = this.open ? 1 : 0;

    this.fires = FIRES.map((data) => this._buildFire(data));
    this._buildChain();
    this._buildGate();
    this._setGate();
  }

  _buildFire({ id, off }) {
    const { mason } = this;
    const { x, z } = inRoom('chapel', ...off);
    mason.add(new THREE.CylinderGeometry(0.62, 0.8, 0.24, 8), PLINTH, x, FLOOR + 0.12, z);
    mason.add(new THREE.CylinderGeometry(0.36, 0.44, 0.8, 8), PLINTH, x, FLOOR + 0.6, z);
    mason.add(new THREE.CylinderGeometry(0.68, 0.4, 0.34, 10), IRON, x, FLOOR + 1.15, z);
    mason.post(x, FLOOR, z, 0.75, 1.3);
    // Its sign leans against the foot, facing whoever comes in from the middle
    const sign = new THREE.Group();
    const middle = inRoom('chapel');
    const turn = Math.atan2(middle.x - x, middle.z - z);
    sign.position.set(x + Math.sin(turn) * 0.72, FLOOR + 0.62, z + Math.cos(turn) * 0.72);
    sign.rotation.set(-0.12, turn, 0, 'YXZ');
    const cut = new Mason(sign);
    cut.box(SLATE, 0, 0, 0, 0.86, 1.1, 0.08);
    for (const [sx, sy, wide, tall, tilt] of SIGNS[id]) cut.box(BRASS, sx, sy, 0.05, wide, tall, 0.05, [0, 0, tilt]);
    this.group.add(sign);

    const base = new THREE.Group();
    base.position.set(x, FLOOR, z);
    this.group.add(base);
    const fire = new OpenFire(base, { y: 1.28, bright: 30, reach: 15, phase: x + z });
    return {
      id, called: `fire of the ${id}`, position: new THREE.Vector3(x, FLOOR, z), fire,
      heat: this.lit.includes(id) ? 1 : 0,
    };
  }

  _buildChain() {
    const { x, z } = CHAIN;
    const top = FLOOR + room('ossuary').tall - 0.9;
    this.mason.box(IRON, x + 0.1, top, z, 0.5, 0.16, 0.5);
    this.mason.add(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 12), IRON, x, top - 0.12, z, [Math.PI / 2, 0, 0]);
    this.chain = new THREE.Group();
    this.chain.position.set(x, 0, z);
    this.group.add(this.chain);
    const links = [];
    for (let y = top - 0.2, i = 0; y > FLOOR + 1.35; y -= 0.15, i++) {
      links.push({ at: [0, y, 0], turn: i % 2 ? Math.PI / 2 : 0, size: [1, 1.5, 1] });
    }
    const hanging = new Mason(this.chain);
    hanging.stamp(new THREE.TorusGeometry(0.065, 0.02, 5, 9), IRON, links);
    hanging.add(new THREE.TorusGeometry(0.17, 0.035, 6, 14), BRASS, 0, FLOOR + 1.16, 0, [0, Math.PI / 2, 0]);
    this.chainAt = new THREE.Vector3(x, FLOOR, z);
    this.pulled = 0;
  }

  _buildGate() {
    const { x, z } = GATE;
    const { tall } = room('gallery');
    this.gate = new THREE.Group();
    this.group.add(this.gate);
    const bars = [];
    for (let d = -1.75; d <= 1.76; d += 0.35) {
      bars.push({ at: [x + d, FLOOR + tall / 2 + 0.1, z], size: [0.09, tall, 0.09] });
      bars.push({ at: [x + d, FLOOR + 0.06, z], turn: Math.PI / 4, size: [0.07, 0.16, 0.07] });
    }
    for (let up = 0.6; up < tall; up += 0.9) bars.push({ at: [x, FLOOR + up, z], size: [3.7, 0.1, 0.14] });
    new Mason(this.gate).stamp(new THREE.BoxGeometry(1, 1, 1), IRON, bars);
    for (const s of [-1, 1]) this.mason.box(PLINTH, x + s * 1.82, FLOOR + tall / 2, z, 0.34, tall, 0.6);
    this.barrier = this.mason.block(x, FLOOR, z, 4, tall, 0.5, false);
    this.gateAt = new THREE.Vector3(x, FLOOR, z);
  }

  // The gate slides up into the rock, and you can duck under before it is all
  // the way there
  _setGate() {
    const up = this.raised * room('gallery').tall;
    this.gate.position.y = up;
    this.gate.visible = this.raised < 1;
    this.barrier.box.min.y = FLOOR + up;
    this.barrier.box.max.y = FLOOR + up + room('gallery').tall;
  }

  get ready() { return this.lit.length === FIRES.length; }

  // The nearest fire still waiting to be lit
  nearestCold(point, range = 4.5) {
    let best = null, nearest = range;
    for (const fire of this.fires) {
      const away = fire.position.distanceTo(point);
      if (this.lit.includes(fire.id) || away >= nearest) continue;
      best = fire;
      nearest = away;
    }
    return best;
  }

  // Fire magic going off nearby. One fire out of turn puts out all the rest.
  igniteAt(point) {
    const fire = this.nearestCold(point);
    if (!fire) return false;
    fire.heat = 1.4; // it always catches, even if it does not last
    const right = fire.id === FIRES[this.lit.length].id;
    this.lit = right ? [...this.lit, fire.id] : [];
    this._save();
    if (right) this.onLit?.(fire, this.lit.length);
    else this.onWrong?.(fire);
    return right;
  }

  chainNear(point) { return !this.open && this.chainAt.distanceTo(point) < REACH; }

  pull() {
    this.pulled = 1;
    if (!this.ready) {
      this.onStuck?.();
      return false;
    }
    this.open = true;
    this._save();
    this.onOpened?.();
    return true;
  }

  _save() { writeSection('founders', { lit: this.lit, open: this.open }); }

  update(dt, elapsed) {
    for (const one of this.fires) {
      const want = this.lit.includes(one.id) ? 1 : 0;
      one.heat += (want - one.heat) * (1 - Math.exp(-(want ? 3 : 1.6) * dt));
      one.fire.update(one.heat, elapsed);
    }
    this.pulled = Math.max(0, this.pulled - dt * 1.1);
    this.chain.position.y = -Math.sin(this.pulled * Math.PI) * (this.ready ? 0.45 : 0.08);
    if (this.open && this.raised < 1) {
      this.raised = Math.min(1, this.raised + dt / LIFTS_IN);
      this._setGate();
    }
  }
}
