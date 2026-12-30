import * as THREE from 'three';
import { Buried } from './Buried.js';
import { BARK, GLOW, addJoints, part } from '../hollows/HollowBody.js';
import { chargeSeconds, ringSpot, yawTo } from '../tactics.js';

// Shade: what is left when even the bones have gone. It drifts through walls
// and is hardly there, so hardly anything touches it. To touch you it has to
// come all the way back, and for a moment afterwards it cannot leave again.

const GRIEF = 0xb49cff;
const COAT = 0x232a42;
const RING = 7.5;
const GATHER = 0.85;      // coming back, in plain sight
const SPEED = 11;
const LINGER = 2;         // too solid to leave
const DAMAGE = 11;
const THIRST = 22;        // mana it takes with it
const FAINT = 0.12;       // share of a blow that lands on something hardly there

function build(root) {
  const { head, armL, armR } = addJoints(root, {
    armL: [-0.24, 1.36, 0.02], armR: [0.24, 1.36, 0.02], head: [0, 1.5, 0.05],
  });
  // Robes that stop before the floor does
  part(root, new THREE.CylinderGeometry(0.22, 0.42, 0.85, 8, 1, true), BARK, [0, 1.05, 0]);
  part(root, new THREE.DodecahedronGeometry(0.27, 0), BARK, [0, 1.38, 0], [0, 0, 0], [1.15, 0.75, 0.85]);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    part(root, new THREE.ConeGeometry(0.15, 0.5 + (i % 3) * 0.16, 4), BARK,
      [Math.sin(a) * 0.32, 0.46, Math.cos(a) * 0.32], [Math.PI + Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2]);
  }
  part(head, new THREE.ConeGeometry(0.25, 0.56, 8), BARK, [0, 0.2, -0.05], [-0.25, 0, 0]);
  part(head, new THREE.IcosahedronGeometry(0.17, 0), BARK, [0, 0.08, 0], [0, 0, 0], [0.9, 1, 0.8]);
  for (const side of [-1, 1]) {
    part(head, new THREE.OctahedronGeometry(0.042, 0), GLOW, [side * 0.07, 0.1, 0.17], [0, 0, side * 0.4], [1.4, 0.7, 0.6]);
    const arm = side < 0 ? armL : armR;
    part(arm, new THREE.CylinderGeometry(0.06, 0.13, 0.62, 6), BARK, [0, -0.3, 0]);
    for (const spread of [-0.05, 0, 0.05]) {
      part(arm, new THREE.ConeGeometry(0.018, 0.3, 4), GLOW, [spread, -0.72, 0], [Math.PI, 0, spread * 3]);
    }
  }
}

export class Shade extends Buried {
  constructor(scene, world, x, z) {
    super(scene, world, x, z, {
      kind: 'shade', glow: GRIEF, coat: COAT, build, turnSpeed: 7, weight: 0.9,
    });
    this.doing = 'drift'; // drift | gather | rush | linger
    this.timer = 0;
    this.cooldown = 1.5 + Math.random() * 2;
    this.place = Math.random();
    this.side = Math.random() < 0.5 ? -1 : 1;
    this.yaw = 0;
    this.solid = 0; // how much of it is here, 0 to 1
    for (const material of [this.body.bark, this.body.glow]) {
      material.transparent = true;
      material.side = THREE.DoubleSide;
    }
    this.group.traverse((o) => { o.castShadow = false; });
    this._hand = new THREE.Vector3();
  }

  // Frost and fire both hold it here for as long as they last
  get held() { return this.burnTimer > 0 || this.frozenTimer > 0; }

  get here() { return this.held || this.solid > 0.55; }

  soften(damage) { return this.here ? damage : damage * FAINT; }

  interrupted() {
    if (this.doing === 'drift' || this.doing === 'linger') return;
    // Struck while it gathers: it is stuck between, which suits nobody but you
    this.doing = 'linger';
    this.timer = LINGER;
  }

  // Walls are for other people
  _settle() { this.position.y = this.world.groundHeight(this.position.x, this.position.z); }

  goTo(point, speed, dt) {
    this.turnTo(point, dt);
    this.move(point.x - this.position.x, point.z - this.position.z, speed, dt);
    return Math.hypot(point.x - this.position.x, point.z - this.position.z);
  }

  think(dt, elapsed, player, distance) {
    this.cooldown -= dt;
    this.timer -= dt;
    this[`_${this.doing}`](dt, elapsed, player, distance);
  }

  _drift(dt, elapsed, player, distance) {
    const spot = ringSpot(player.position, RING, this.place, 1, elapsed * 0.35 * this.side + this.place * 6);
    this.goTo(spot, Math.min(5, 1 + Math.hypot(spot.x - this.position.x, spot.z - this.position.z)), dt);
    if (distance < RING * 1.4) this.turnTo(player.position, dt, 14);
    if (this.cooldown > 0 || distance > 13 || !this.sees || (this.camp && !this.camp.mayShoot())) return;
    this.doing = 'gather';
    this.timer = GATHER;
    this.field.sound(0.34, this.position);
  }

  _gather(dt, _elapsed, player, distance) {
    this.turnTo(player.position, dt, 10);
    if (this.timer > 0) return;
    this.doing = 'rush';
    this.yaw = yawTo(this.position, player.position);
    this.timer = chargeSeconds(distance, SPEED, 3);
    this.touched = false;
    this.field.sound(1.2, this.position);
  }

  _rush(dt, _elapsed, player, distance) {
    this.facing = this.yaw;
    this.move(Math.sin(this.yaw), Math.cos(this.yaw), SPEED, dt);
    if (!this.touched && distance < 1.4) {
      this.touched = true;
      const reach = this._hand.copy(this.position).setY(this.position.y + 1.2);
      if (this.field.strike(this, reach, 1.6, DAMAGE)) player.mana = Math.max(0, player.mana - THIRST);
      if (this.doing !== 'rush') return; // a ward threw it back
    }
    if (this.timer > 0) return;
    this.doing = 'linger';
    this.timer = LINGER;
  }

  _linger(dt, _elapsed, player) {
    this.turnTo(player.position, dt, 2);
    if (this.timer > 0) return;
    this.doing = 'drift';
    this.side = -this.side;
    this.cooldown = 2.4 + Math.random() * 1.8;
  }

  update(dt, ...rest) {
    super.update(dt, ...rest);
    if (this.dead || !this.group.visible) return;
    // Seen to here, because it goes on while frozen
    const want = this.held || (this.state === 'fight' && this.doing !== 'drift') ? 1 : 0;
    this.solid += (want - this.solid) * (1 - Math.exp(-(want ? 4.5 : 2.5) * dt));
    this.body.bark.opacity = 0.1 + this.solid * 0.82;
    this.body.glow.opacity = 0.3 + this.solid * 0.7;
    this.body.bark.depthWrite = this.solid > 0.5;
  }

  pose(_dt, elapsed) {
    const { armL, armR, head } = this.body;
    this.lift = 0.22 + Math.sin(elapsed * 1.7 + this.home.x) * 0.1;
    this.group.rotation.x = this.doing === 'rush' ? 0.42 : 0;
    head.rotation.x = this.doing === 'linger' ? 0.5 : 0;
    const reach = { drift: -0.35, gather: -2.5, rush: -1.7, linger: -0.1 }[this.doing];
    for (const arm of [armL, armR]) arm.rotation.x += (reach - arm.rotation.x) * 0.5;
    armL.rotation.z = this.doing === 'gather' ? 0.5 : -0.15;
    armR.rotation.z = -armL.rotation.z;
  }
}
