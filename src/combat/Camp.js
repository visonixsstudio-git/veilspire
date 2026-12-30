import * as THREE from 'three';
import { BARK, GLOW, LEAF, PALE, RIME, part } from './hollows/HollowBody.js';
import { mergeStatics } from '../util/mergeStatics.js';

// One settlement of the Hollow: the people in it, the fire they keep, and what
// passes between them once somebody has seen you.

const BETWEEN_SHOTS = 1.1; // seconds one archer waits for another
const SHOUT = 0.35;        // seconds for word to cross ten metres

export class Camp {
  constructor(scene, world, data) {
    Object.assign(this, data);
    this.position = new THREE.Vector3(data.x, world.groundHeight(data.x, data.z), data.z);
    this.members = [];
    this.shotTimer = 0;
    this.cleared = false;
    this.warmth = 1; // the fire dies down once nobody is left to feed it
    this._build(scene, world);
  }

  _build(scene, world) {
    const root = new THREE.Group();
    root.position.copy(this.position);
    const height = (x, z) => world.groundHeight(this.x + x, this.z + z) - this.position.y;

    if (this.fire) this._buildHearth(root, height);
    else if (!this.buried) this._buildNest(root, height);
    mergeStatics(root, { descend: false });
    scene.add(root);
    this.root = root;
  }

  _buildHearth(root, height) {
    // Leaning stakes all the way round, with gaps to walk through
    for (let i = 0; i < 18; i++) {
      if (i % 6 === 0) continue;
      const a = (i / 18) * Math.PI * 2;
      const x = Math.cos(a) * 11.5, z = Math.sin(a) * 11.5;
      const tall = 1.7 + ((i * 7) % 5) * 0.22;
      part(root, new THREE.ConeGeometry(0.16, tall, 5), this.rime ? RIME : i % 3 ? BARK : PALE,
        [x, height(x, z) + tall * 0.42, z], [Math.sin(a) * 0.32, a, -Math.cos(a) * 0.32]);
    }
    // The hearth: a bowl of roots with something burning in it that is not wood
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      part(root, new THREE.CylinderGeometry(0.05, 0.13, 1.15, 5), BARK,
        [Math.cos(a) * 0.55, 0.42, Math.sin(a) * 0.55], [Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55]);
    }
    this.flameMat = GLOW.clone();
    this.flameMat.emissive.setHex(this.fire);
    this.flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), this.flameMat);
    this.flame.scale.y = 1.7;
    this.flame.position.y = 1.05;
    // Not merged with the rest, because it moves
    const holder = new THREE.Group();
    holder.add(this.flame);
    this.light = new THREE.PointLight(this.fire, 26, 20, 2);
    this.light.position.y = 1.9;
    holder.add(this.light);
    root.add(holder);
  }

  _buildNest(root, height) {
    // Trampled ground ringed with brambles, or up in the snow with ribs and ice
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + (i % 3) * 0.1;
      const r = 5.4 + (i % 4) * 0.5;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      part(root, new THREE.ConeGeometry(0.2, 0.95, 5), i % 2 ? (this.rime ? RIME : LEAF) : (this.rime ? PALE : BARK),
        [x, height(x, z) + 0.32, z], [Math.sin(a) * 0.85, a * 3, -Math.cos(a) * 0.85]);
    }
    part(root, new THREE.TorusGeometry(1.5, 0.24, 5, 12), this.rime ? RIME : BARK, [0, height(0, 0) + 0.1, 0], [Math.PI / 2, 0, 0]);
    part(root, new THREE.TorusGeometry(1.1, 0.2, 5, 10), PALE, [0, height(0, 0) + 0.2, 0], [Math.PI / 2, 0, 0.4]);
  }

  // Someone has moved in, now or after the camp stood empty
  join(enemy) {
    enemy.camp = this;
    this.members = this.members.filter((m) => !m.removed);
    this.members.push(enemy);
    this.cleared = false;
  }

  // One of them has seen the player, or felt it. The rest hear in a moment.
  rouse(by) {
    for (const member of this.members) {
      if (member === by || member.dead || member.state !== 'idle' || member.heard > 0) continue;
      member.heard = 0.1 + SHOUT * (member.position.distanceTo(by.position) / 10);
    }
  }

  // Archers of one camp shoot in turn, so that there is always a gap to move in
  mayShoot() {
    if (this.shotTimer > 0) return false;
    this.shotTimer = BETWEEN_SHOTS;
    return true;
  }

  get empty() {
    return this.members.every((m) => m.removed);
  }

  update(dt, elapsed) {
    this.shotTimer -= dt;
    if (!this.flame) return;
    this.warmth += ((this.cleared ? 0 : 1) - this.warmth) * (1 - Math.exp(-1.5 * dt));
    const flicker = 0.85 + Math.sin(elapsed * 9 + this.x) * 0.1 + Math.sin(elapsed * 23) * 0.05;
    this.flame.scale.set(this.warmth, 1.7 * flicker * this.warmth + 0.01, this.warmth);
    this.flame.rotation.y = elapsed * 0.8;
    this.flameMat.emissiveIntensity = 1.3 * this.warmth;
    this.light.intensity = 26 * this.warmth * flicker;
  }
}
