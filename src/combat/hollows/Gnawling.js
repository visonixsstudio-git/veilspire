import * as THREE from 'three';
import { Hollow } from './Hollow.js';
import { BARK, GLOW, LEAF, PALE, addJoints, part } from './HollowBody.js';
import { ringSpot, yawTo } from '../tactics.js';

// Gnawling: a knot of roots with teeth. One is nothing. They never come as one.
// The pack spreads out into a ring and takes turns at darting in, so there is
// always something behind you, and never quite too much at once.

const RED = 0xff5a4a;
const RING = 4.6;
const CROUCH = 0.42;  // the warning before a leap
const LEAP = 0.38;
const LEAP_SPEED = 11;
const DAMAGE = 5;

function build(root) {
  const joints = addJoints(root, {
    head: [0, 0.4, 0.26],
    legL: [0, 0.34, 0], legR: [0, 0.34, 0], // each pair is a corner and the one opposite
  });
  part(root, new THREE.DodecahedronGeometry(0.27, 0), BARK, [0, 0.4, -0.04], [0.2, 0, 0], [0.85, 0.75, 1.25]);
  for (const [z, tall] of [[-0.24, 0.26], [-0.06, 0.34], [0.12, 0.24]]) {
    part(root, new THREE.ConeGeometry(0.07, tall, 4), LEAF, [0, 0.6, z], [-0.45, 0, 0]);
  }
  part(root, new THREE.ConeGeometry(0.05, 0.5, 5), BARK, [0, 0.46, -0.52], [-1.9, 0, 0]);

  const { head } = joints;
  part(head, new THREE.DodecahedronGeometry(0.17, 0), BARK, [0, 0.03, 0.08], [0, 0, 0], [1, 0.8, 1.15]);
  for (const side of [-1, 1]) {
    part(head, new THREE.OctahedronGeometry(0.035, 0), GLOW, [side * 0.08, 0.1, 0.2]);
    part(head, new THREE.ConeGeometry(0.022, 0.13, 4), PALE, [side * 0.06, -0.1, 0.22], [Math.PI, 0, 0]);
    part(head, new THREE.ConeGeometry(0.05, 0.2, 4), BARK, [side * 0.11, 0.18, 0], [-0.3, 0, -side * 0.5]);
    for (const end of [-1, 1]) {
      part(side === end ? joints.legL : joints.legR, new THREE.CylinderGeometry(0.045, 0.02, 0.38, 5),
        BARK, [side * 0.2, -0.16, end * 0.2], [0, 0, side * 0.35]);
    }
  }
}

export class Gnawling extends Hollow {
  constructor(scene, world, x, z) {
    super(scene, world, x, z, {
      kind: 'gnawling', glow: RED, build, notice: 24, turnSpeed: 10, weight: 1.3,
    });
    this.group.scale.setScalar(0.9 + Math.random() * 0.35);
    this.cooldown = 0.8 + Math.random() * 1.6;
    this.crouch = 0;
    this.leap = 0;
    this.place = 0;      // in the ring, handed out by the EnemyManager
    this.packSize = 1;
    this.leapYaw = 0;
  }

  get lunging() { return this.crouch > 0 || this.leap > 0; }

  interrupted() {
    this.crouch = this.leap = 0;
    this.lift = 0;
    this.cooldown = Math.max(this.cooldown, 0.9);
  }

  think(dt, elapsed, player, distance) {
    this.cooldown -= dt;
    if (this.leap > 0) {
      this._leap(dt, distance);
      return;
    }
    if (this.crouch > 0) {
      this.turnTo(player.position, dt);
      this.crouch -= dt;
      if (this.crouch <= 0) {
        this.leap = LEAP;
        this.leapYaw = yawTo(this.position, player.position);
        this.bitten = false;
        this.field.sound(2.2 + Math.random() * 0.4, this.position);
      }
      return;
    }

    if (distance < RING + 1.6 && this.cooldown <= 0 && this.field.mayLunge()) {
      this.crouch = CROUCH;
      return;
    }
    // The ring turns slowly, which keeps all of them moving
    const spot = ringSpot(player.position, RING, this.place, this.packSize, elapsed * 0.35);
    const dx = spot.x - this.position.x, dz = spot.z - this.position.z;
    const off = Math.hypot(dx, dz);
    if (off > 0.4) this.move(dx, dz, Math.min(6.4, 1.5 + off * 2), dt);
    this.turnTo(distance < RING + 4 ? player.position : spot, dt);
  }

  _leap(dt, distance) {
    this.leap -= dt;
    this.facing = this.leapYaw;
    this.move(Math.sin(this.leapYaw), Math.cos(this.leapYaw), LEAP_SPEED, dt);
    const t = 1 - Math.max(this.leap, 0) / LEAP;
    this.lift = Math.sin(t * Math.PI) * 0.8;
    // Snaps as it arrives, or at thin air if you have stepped aside
    if (!this.bitten && (distance < 1.4 || t >= 1)) {
      this.bitten = true;
      const jaws = this._step.copy(this.position);
      jaws.y += 0.7;
      this.field.strike(this, jaws, 1.5, DAMAGE);
    }
    if (this.leap <= 0) {
      this.lift = 0;
      this.cooldown = 1.6 + Math.random() * 1.4;
    }
  }

  pose(_dt, elapsed) {
    const { head, legL, legR } = this.body;
    head.rotation.x = this.leap > 0 ? -0.5 : Math.sin(elapsed * 7 + this.home.x) * 0.08;
    // Down on its haunches just before it jumps
    this.group.rotation.x = this.crouch > 0 ? 0.22 : 0;
    if (this.leap > 0) legL.rotation.x = legR.rotation.x = 0.8;
  }
}
