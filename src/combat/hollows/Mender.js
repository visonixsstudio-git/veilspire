import * as THREE from 'three';
import { Hollow } from './Hollow.js';
import { Beam } from './Beam.js';
import { GLOW, LEAF, PALE, part, upright } from './HollowBody.js';
import { chestOf } from '../kinds.js';
import { behind, flatDistance, pickPatient, rangeStep } from '../tactics.js';

// Hollow mender: never the danger, always the reason the danger is still
// standing. It pours itself into whichever friend is worst off, and any real
// blow breaks the thread. Left alone it throws thorns, badly.

const GREEN = 0x7affb0;
const REACH = 17;        // furthest friend it can help
const CARES = 34;        // furthest friend it will go to
const BESIDE = 9;        // how near to them it likes to be
const PER_SECOND = 13;   // health given back
const NEAR = 15, FAR = 26;
const STAFF_LEAN = 0.35;
const REST = 2.6;        // seconds before it can start again once interrupted

const THORN = {
  geometry: new THREE.OctahedronGeometry(0.15, 0),
  material: new THREE.MeshBasicMaterial({ color: GREEN, toneMapped: false }),
  color: GREEN, brightness: 4, reach: 6, damage: 7, life: 3, stopsAtWalls: true,
};

function dress(root, { armR, head }) {
  // A staff with a lit seed pod in a fork at the top. It leans against the arm
  // so as to stand straight when the arm is held a little forward.
  part(armR, new THREE.CylinderGeometry(0.03, 0.04, 1.9, 5), PALE, [0, -0.53, 0.15], [STAFF_LEAN, 0, 0]);
  part(armR, new THREE.TorusGeometry(0.16, 0.028, 5, 9, Math.PI * 1.4), PALE, [0, 0.46, 0.51], [STAFF_LEAN, 0, 2.3]);
  part(armR, new THREE.IcosahedronGeometry(0.11, 0), GLOW, [0, 0.46, 0.51]);
  // Robes of leaves in three tiers, and a crown of twigs
  for (const [y, wide, tall] of [[0.62, 0.5, 0.75], [0.9, 0.42, 0.5], [1.38, 0.42, 0.36]]) {
    part(root, new THREE.ConeGeometry(wide, tall, 8, 1, true), LEAF, [0, y, 0], [0, y * 3, 0]);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    part(head, new THREE.ConeGeometry(0.025, 0.32, 4), PALE,
      [Math.cos(a) * 0.15, 0.4, Math.sin(a) * 0.15], [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4]);
  }
}

export class HollowMender extends Hollow {
  constructor(scene, world, x, z) {
    super(scene, world, x, z, {
      kind: 'mender', glow: GREEN, build: upright(dress), notice: 32,
    });
    this.beam = new Beam(scene, GREEN);
    this.worry = null;   // the friend it wants to help
    this.patient = null; // the friend it is helping
    this.rest = 1;
    this.sparkle = 0;
    this.thornCooldown = 2;
    this._from = new THREE.Vector3();
    this._to = new THREE.Vector3();
  }

  interrupted() {
    if (this.patient) this.rest = REST;
    this._letGo();
  }

  leave() { this.beam.dispose(); }

  _letGo() {
    this.patient = null;
    this.beam.hide();
  }

  think(dt, elapsed, player, distance) {
    this.rest -= dt;
    this.thornCooldown -= dt;
    this.worry = pickPatient(this, this.field.enemies, CARES);
    if (this.rest <= 0) this._mend(dt, elapsed);
    this._keepAway(dt, player, distance);
    this.turnTo(this.patient?.position ?? player.position, dt);
    if (!this.patient && this.thornCooldown <= 0 && distance < FAR) this._throwThorn(player);
  }

  _mend(dt, elapsed) {
    const near = this.worry && flatDistance(this.position, this.worry.position) < REACH;
    const patient = near ? this.worry : null;
    if (patient !== this.patient) {
      this._letGo();
      this.patient = patient;
      if (patient) this.field.sound(2.1, this.position);
    }
    if (!patient) return;
    patient.hp = Math.min(patient.maxHp, patient.hp + PER_SECOND * dt);

    this._from.copy(this.position).setY(this.position.y + 1.95);
    chestOf(patient, this._to);
    this.beam.show(this._from, this._to, 0.55 + Math.sin(elapsed * 9) * 0.2, 2.4);
    this.sparkle -= dt;
    if (this.sparkle <= 0) {
      this.sparkle = 0.35;
      this.field.spells.spawnBurst(this._to, 5, 2, GREEN, 0.7);
    }
  }

  // To a friend in need, or behind a shield, or simply elsewhere. It walks slowly
  // while mending, so a determined chase will catch it.
  _keepAway(dt, player, distance) {
    const speed = this.patient ? 1.7 : 3.9;
    const { worry } = this;
    if (worry && distance > NEAR * 0.5 && flatDistance(this.position, worry.position) > BESIDE) {
      this.move(worry.position.x - this.position.x, worry.position.z - this.position.z, 3.6, dt);
      return;
    }
    if (this.coverAlly && distance > NEAR * 0.5) {
      const spot = behind(this.coverAlly.position, player.position, 7);
      if (flatDistance(this.position, spot) > 1.2) {
        this.move(spot.x - this.position.x, spot.z - this.position.z, speed, dt);
      }
      return;
    }
    const step = rangeStep(distance, NEAR, FAR);
    if (step === 0) return;
    this.move((player.position.x - this.position.x) * step,
      (player.position.z - this.position.z) * step, speed, dt);
  }

  _throwThorn(player) {
    this.thornCooldown = 3.2 + Math.random();
    this._from.copy(this.position).setY(this.position.y + 1.95);
    this._to.copy(player.position).setY(player.position.y + 1.1).sub(this._from).setLength(15);
    this.field.fireEnemyBolt(this._from, this._to, this, THORN);
  }

  pose(_dt, elapsed) {
    const { armL, armR } = this.body;
    armR.rotation.x = -STAFF_LEAN;
    if (!this.patient) return;
    armL.rotation.set(-1.5 + Math.sin(elapsed * 4) * 0.12, 0, 0.2);
  }
}
