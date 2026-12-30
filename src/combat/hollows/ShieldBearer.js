import * as THREE from 'three';
import { Hollow } from './Hollow.js';
import { BARK, GLOW, LEAF, PALE, part, upright } from './HollowBody.js';
import { GUARD, blockBlow } from '../combatMath.js';
import { isFacing, yawTo } from '../tactics.js';

// Hollow shieldbearer: walks straight at you behind a door of living wood, and
// everyone else walks behind it. Bolts to the front only chip the shield. Shove
// it, freeze it, send its own side's shots back at it, or get round it: it
// turns slowly, and it drops its guard for a moment after every blow.

const MOSS = 0x8fd06a;
const REACH = 3.1;
const WINDUP = 0.75;
const RECOVER = 1.0;      // guard down after swinging
const BROKEN_FOR = 3.6;   // guard down after the shield is knocked aside
const HALF_COVER = 1.15;  // radians either side of straight ahead
const DAMAGE = 17;

function dress(root, { armL, armR, head }) {
  // The door, strapped along the forearm so that raising the arm presents it
  const shield = new THREE.CylinderGeometry(0.62, 0.52, 0.1, 7);
  part(armL, shield, BARK, [0.12, -0.72, 0.05], [0, 0.3, 0], [0.95, 1, 1.25]);
  part(armL, new THREE.TorusGeometry(0.55, 0.05, 5, 7), PALE,
    [0.12, -0.78, 0.05], [Math.PI / 2, 0, 0.3], [0.95, 1.25, 1]);
  part(armL, new THREE.OctahedronGeometry(0.16, 0), GLOW, [0.12, -0.78, 0.05], [0, 0, 0], [1, 0.5, 1.4]);
  // A club that is mostly a root ball
  part(armR, new THREE.CylinderGeometry(0.045, 0.06, 0.75, 5), PALE, [0, -0.74, 0.3], [Math.PI / 2, 0, 0]);
  part(armR, new THREE.DodecahedronGeometry(0.2, 0), BARK, [0, -0.74, 0.7]);
  // Broader than the rest, and helmeted
  for (const side of [-1, 1]) {
    part(root, new THREE.DodecahedronGeometry(0.24, 0), BARK, [side * 0.36, 1.5, 0], [0, side, 0], [1.1, 0.8, 1]);
  }
  part(root, new THREE.CylinderGeometry(0.4, 0.3, 0.5, 7), BARK, [0, 1.3, -0.04]);
  part(head, new THREE.CylinderGeometry(0.2, 0.25, 0.22, 7), PALE, [0, 0.27, 0]);
  part(head, new THREE.ConeGeometry(0.08, 0.3, 5), LEAF, [0, 0.5, -0.05], [-0.3, 0, 0]);
}

export class ShieldBearer extends Hollow {
  constructor(scene, world, x, z) {
    super(scene, world, x, z, {
      kind: 'shield', glow: MOSS, build: upright(dress), notice: 30, turnSpeed: 1.9, weight: 0.4,
    });
    this.group.scale.setScalar(1.14);
    this.guard = GUARD;
    this.openTimer = 0; // seconds until the shield is up again
    this.windup = 0;
    this.cooldown = 1;
    this.raised = 0;    // how far up the shield looks, 0 to 1
    this._front = new THREE.Vector3();
  }

  get guarding() {
    return !this.dead && this.openTimer <= 0 && this.frozenTimer <= 0 && this.state === 'fight';
  }

  soften(damage, fromDir, force) {
    if (damage <= 0 || !this.guarding) return damage;
    const comesFrom = Math.atan2(-fromDir.x, -fromDir.z);
    if (!isFacing(this.facing, comesFrom, HALF_COVER)) return damage;

    const blow = blockBlow(this.guard, damage, force);
    this.guard = blow.guard;
    const spark = this._ahead(0.7, 1.3);
    if (blow.broken) {
      this.openTimer = BROKEN_FOR;
      this.guard = GUARD;
      this.windup = 0;
      this.staggerTimer = Math.max(this.staggerTimer, 1.1);
      this.field.spells.spawnBurst(spark, 34, 7, 0xc8b090, 1);
      this.field.spells.audio?.impact(1.2, spark);
    } else {
      this.field.spells.spawnBurst(spark, 8, 4, MOSS, 0.6);
    }
    return blow.felt;
  }

  interrupted() { this.windup = 0; }

  _ahead(metres, height) {
    return this._front.set(
      this.position.x + Math.sin(this.facing) * metres,
      this.position.y + height,
      this.position.z + Math.cos(this.facing) * metres,
    );
  }

  think(dt, _elapsed, player, distance) {
    this.cooldown -= dt;
    if (this.windup > 0) {
      this.windup -= dt;
      if (this.windup > 0) return;
      this.windup = 0;
      this.openTimer = Math.max(this.openTimer, RECOVER);
      this.cooldown = 2.4;
      this.field.strike(this, this._ahead(1.7, 1), 1.9, DAMAGE);
      return;
    }
    this.turnTo(player.position, dt);
    if (distance > REACH * 0.85) {
      this.move(Math.sin(this.facing), Math.cos(this.facing), this.guarding ? 2.7 : 1.4, dt);
    }
    if (distance < REACH && this.cooldown <= 0
      && isFacing(this.facing, yawTo(this.position, player.position), 0.5)) {
      this.windup = WINDUP;
    }
  }

  pose(dt) {
    const { armL, armR } = this.body;
    this.openTimer -= dt; // runs whether or not it is reeling
    this.raised += ((this.guarding ? 1 : 0) - this.raised) * (1 - Math.exp(-9 * dt));
    armL.rotation.set(-1.45 * this.raised, 0, 0.42 * this.raised);
    if (this.windup > 0) armR.rotation.x = -2.6 * (1 - this.windup / WINDUP);
    else if (this.cooldown > 2.1) armR.rotation.x = 0.7; // the end of the swing
  }
}
