import * as THREE from 'three';
import { Hollow } from '../hollows/Hollow.js';
import { BARK, GLOW, RIME, part, upright } from '../hollows/HollowBody.js';
import { flatDistance, rangeStep } from '../tactics.js';
import { IceBurst } from './IceBurst.js';

// Rimecaller: a Hollow that wintered on the mountain and never came down. It
// points at the ground you are about to be standing on, and shortly afterwards
// there is ice coming up through it.

const COLD_WHITE = 0xbfeaff;
const COAT = 0x6d7f92;
const NEAR = 12, FAR = 22, REACH = 30;
const CALL = 1.25;     // from the ring on the ground to the ice
const RADIUS = 2.7;
const DAMAGE = 13;
const CHILL = 30;
const LEAD = 0.45;     // how much of the way ahead of you it aims

function dress(root, { armL, armR, head }) {
  // Icicles for a beard and a crown, and more of them hung from the arms
  for (let i = 0; i < 5; i++) {
    const a = (i - 2) * 0.42;
    part(head, new THREE.ConeGeometry(0.035, 0.26 + (i % 2) * 0.1, 4), RIME,
      [Math.sin(a) * 0.15, 0.4, Math.cos(a) * 0.1 - 0.04], [0, 0, -a * 0.5]);
    part(head, new THREE.ConeGeometry(0.03, 0.24 - Math.abs(i - 2) * 0.05, 4), RIME,
      [Math.sin(a) * 0.13, -0.1, 0.1 + Math.cos(a) * 0.06], [Math.PI, 0, 0]);
  }
  for (const arm of [armL, armR]) {
    for (const y of [-0.25, -0.4, -0.55]) {
      part(arm, new THREE.ConeGeometry(0.03, 0.22, 4), RIME, [0, y - 0.1, -0.06], [Math.PI, 0, 0]);
    }
    part(arm, new THREE.OctahedronGeometry(0.07, 0), GLOW, [0, -0.8, 0.02]);
  }
  part(root, new THREE.ConeGeometry(0.4, 1, 7, 1, true), BARK, [0, 0.62, 0]);
  for (const x of [-0.24, 0, 0.24]) {
    part(root, new THREE.ConeGeometry(0.07, 0.5, 4), RIME, [x, 1.62, -0.24], [-0.4, 0, -x]);
  }
}

export class Rimecaller extends Hollow {
  constructor(scene, world, x, z) {
    super(scene, world, x, z, {
      kind: 'rimecaller', glow: COLD_WHITE, coat: COAT, build: upright(dress), notice: 34,
    });
    this.cooldown = 1.2 + Math.random() * 1.5;
    this.calling = 0; // seconds until the ice arrives
    this.side = Math.random() < 0.5 ? -1 : 1;
    this.burst = new IceBurst(scene, (px, pz) => world.groundHeight(px, pz), RADIUS);
  }

  soften(damage) { return damage * (this.burnTimer > 0 ? 1.4 : 1); }

  applyFreeze(seconds) { super.applyFreeze(seconds * 0.35); }

  interrupted() {
    if (this.calling <= 0) return;
    this.calling = 0;
    this.burst.cancel();
    this.cooldown = Math.max(this.cooldown, 1.6);
  }

  leave() { this.burst.dispose(); }

  update(dt, ...rest) {
    this.burst.update(dt);
    super.update(dt, ...rest);
  }

  think(dt, _elapsed, player, distance) {
    this.cooldown -= dt;
    if (this.calling > 0) {
      this._call(dt);
      return;
    }
    this.turnTo(player.position, dt);
    if (this.cooldown <= 0 && distance < REACH && !player.flying) {
      this.calling = CALL;
      const { position, velocity } = player;
      this.burst.mark(position.x + velocity.x * CALL * LEAD, position.z + velocity.z * CALL * LEAD, CALL);
      this.field.sound(0.75, this.burst.centre);
      return;
    }
    const dx = (player.position.x - this.position.x) / (distance || 1);
    const dz = (player.position.z - this.position.z) / (distance || 1);
    const step = rangeStep(distance, NEAR, FAR);
    if (step) this.move(dx * step, dz * step, 3.4, dt);
    else this.move(-dz * this.side, dx * this.side, 1.4, dt);
  }

  _call(dt) {
    this.calling -= dt;
    this.turnTo(this.burst.centre, dt);
    if (this.calling > 0) return;
    this.cooldown = 2.8 + Math.random() * 1.4;
    this.side = -this.side;
    this.burst.erupt();
    const { player, spells } = this.field;
    const { centre } = this.burst;
    spells.lights.flash(centre.clone().setY(centre.y + 1.2), COLD_WHITE, 22, 12, 0.45);
    spells.spawnBurst(centre.clone().setY(centre.y + 0.4), 26, 6, COLD_WHITE, 0.8);
    this.field.sound(2.4, centre);
    if (flatDistance(player.position, centre) > RADIUS || player.position.y > centre.y + 2.2) return;
    // As a blow at the player's own height, so that the ward can turn it
    const chest = this._step.copy(player.position).setY(player.position.y + 1);
    if (this.field.strike(this, chest, 0.5, DAMAGE)) player.warmth?.bite(CHILL);
  }

  pose(_dt, elapsed) {
    if (this.calling <= 0) return;
    // Both hands come up as the ice does
    const lift = 1 - this.calling / CALL;
    const reach = -0.9 - lift * 1.7 + Math.sin(elapsed * 30) * 0.03;
    this.body.armL.rotation.set(reach, 0, -0.35);
    this.body.armR.rotation.set(reach, 0, 0.35);
  }
}
