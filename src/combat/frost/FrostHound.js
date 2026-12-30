import * as THREE from 'three';
import { Hollow } from '../hollows/Hollow.js';
import { BARK, GLOW, RIME, addJoints, part } from '../hollows/HollowBody.js';
import { Beam } from '../hollows/Beam.js';
import { canSee } from '../sight.js';
import { chargeSeconds, ringSpot, yawTo } from '../tactics.js';

// Frost hound: whatever the cold left of the mountain's wolves. It circles out
// of reach, drops its head, and comes straight at you, fast enough that it
// cannot turn. Step aside and it goes sliding past with its flank to you.

const GLIMMER = 0x8fe0ff;
const COAT = 0x8c9cb0;
const RING = 11;
const CROUCH = 0.7;
const SET = 0.22;      // of the crouch, how long the line no longer follows
const SPEED = 17;
const SKID = 1.1;
const STUNNED = 2;     // after running into something that did not move
const DAMAGE = 14;
const CHILL = 20;      // warmth lost to its teeth
// It hears someone running long before it notices someone walking
const HEARS = 42, SEES = 19;

function build(root) {
  const joints = addJoints(root, {
    head: [0, 0.98, 0.62],
    // The front pair walks by itself; the hind pair is put opposite it in pose
    legL: [-0.19, 0.76, 0.36], legR: [0.19, 0.76, 0.36],
    hindL: [-0.17, 0.76, -0.4], hindR: [0.17, 0.76, -0.4],
  });
  part(root, new THREE.DodecahedronGeometry(0.36, 0), BARK, [0, 0.9, 0.26], [0.1, 0, 0], [0.85, 0.95, 1.2]);
  part(root, new THREE.DodecahedronGeometry(0.29, 0), BARK, [0, 0.84, -0.36], [0, 0.3, 0], [0.8, 0.85, 1.35]);
  part(root, new THREE.ConeGeometry(0.09, 0.75, 5), BARK, [0, 0.86, -0.98], [-1.95, 0, 0]);
  // A mane of ice, and the light under it
  for (const [y, z, tall, tilt] of [
    [1.22, 0.36, 0.46, -0.5], [1.2, 0.12, 0.52, -0.6], [1.12, -0.12, 0.42, -0.75], [1.04, -0.36, 0.3, -0.8],
  ]) {
    part(root, new THREE.ConeGeometry(0.075, tall, 4), RIME, [0, y, z], [tilt, 0, 0]);
  }
  part(root, new THREE.OctahedronGeometry(0.1, 0), GLOW, [0, 0.76, 0.42], [0, 0, 0], [0.7, 0.8, 1.7]);

  const { head } = joints;
  part(head, new THREE.DodecahedronGeometry(0.21, 0), BARK, [0, 0.08, 0.06], [0, 0, 0], [0.85, 0.85, 1]);
  part(head, new THREE.CylinderGeometry(0.07, 0.12, 0.34, 6), BARK, [0, 0.02, 0.31], [Math.PI / 2, 0, 0]);
  for (const side of [-1, 1]) {
    part(head, new THREE.OctahedronGeometry(0.037, 0), GLOW, [side * 0.095, 0.14, 0.19]);
    part(head, new THREE.ConeGeometry(0.06, 0.23, 4), BARK, [side * 0.12, 0.29, -0.02], [-0.2, 0, -side * 0.2]);
    part(head, new THREE.ConeGeometry(0.022, 0.11, 4), RIME, [side * 0.05, -0.08, 0.42], [Math.PI, 0, 0]);
    for (const [leg, lean] of [['leg', 0.12], ['hind', -0.2]]) {
      const joint = joints[leg + (side < 0 ? 'L' : 'R')];
      part(joint, new THREE.CylinderGeometry(0.1, 0.055, 0.48, 5), BARK, [0, -0.16, 0], [lean, 0, 0]);
      part(joint, new THREE.CylinderGeometry(0.055, 0.04, 0.42, 5), BARK,
        [0, -0.54, -lean * 0.3], [-lean * 1.4, 0, 0]);
    }
  }
}

export class FrostHound extends Hollow {
  constructor(scene, world, x, z) {
    super(scene, world, x, z, {
      kind: 'hound', glow: GLIMMER, coat: COAT, build, notice: SEES, turnSpeed: 8, weight: 0.9,
    });
    this.group.scale.setScalar(0.95 + Math.random() * 0.2);
    this.doing = 'circle'; // circle | crouch | charge | skid
    this.timer = 0;
    this.cooldown = 1 + Math.random() * 2;
    this.side = Math.random() < 0.5 ? -1 : 1;
    this.place = Math.random();
    this.yaw = 0;
    this.speed = 0;
    this.line = new Beam(scene, GLIMMER);
    this._from = new THREE.Vector3();
    this._to = new THREE.Vector3();
  }

  // Fire goes through ice, and so does anything while it is picking itself up
  soften(damage) {
    return damage * (this.burnTimer > 0 ? 1.4 : 1) * (this.doing === 'skid' ? 1.5 : 1);
  }

  applyFreeze(seconds) { super.applyFreeze(seconds * 0.35); }

  interrupted() {
    this.line.hide();
    if (this.doing === 'crouch') this.cooldown = Math.max(this.cooldown, 1.2);
    // Nothing stops a charge halfway but a wall, or falling down dead
    if (this.doing !== 'charge' || this.dead) this.doing = 'circle';
  }

  leave() { this.line.dispose(); }

  update(dt, elapsed, player, ...rest) {
    const running = Math.hypot(player.velocity.x, player.velocity.z) > 6 && !player.flying;
    this.notice = running || this.state === 'fight' ? HEARS : SEES;
    super.update(dt, elapsed, player, ...rest);
  }

  think(dt, elapsed, player, distance) {
    this.cooldown -= dt;
    this[`_${this.doing}`](dt, elapsed, player, distance);
  }

  _circle(dt, elapsed, player, distance) {
    if (this.cooldown <= 0 && distance > 5 && distance < 20 && !player.flying) {
      this.cooldown = 0.4;
      if (canSee(this.world, this._chest(this.position, this._from), this._chest(player.position, this._to))
        && (!this.camp || this.camp.mayShoot())) {
        this.doing = 'crouch';
        this.timer = CROUCH;
        this.field.sound(0.55, this.position);
        return;
      }
    }
    const spot = ringSpot(player.position, RING, this.place, 1, elapsed * 0.42 * this.side + this.place * 6);
    const dx = spot.x - this.position.x, dz = spot.z - this.position.z;
    const off = Math.hypot(dx, dz);
    if (off > 0.6) this.move(dx, dz, Math.min(7.2, 2 + off), dt);
    this.turnTo(off > 3 ? spot : player.position, dt);
  }

  _chest(from, out) { return out.copy(from).setY(from.y + 0.9); }

  _crouch(dt, _elapsed, player, distance) {
    this.timer -= dt;
    if (this.timer > SET) {
      this.yaw = yawTo(this.position, player.position);
      this.turnTo(player.position, dt, 12);
      this.reach = distance;
    }
    const far = this.reach + 5;
    this._from.copy(this.position).setY(this.position.y + 0.5);
    this._to.set(this.position.x + Math.sin(this.yaw) * far, 0, this.position.z + Math.cos(this.yaw) * far);
    this._to.y = this.world.groundHeight(this._to.x, this._to.z) + 0.5;
    if (this.timer > SET) this.line.show(this._from, this._to, 0.35);
    else this.line.show(this._from, this._to, 0.9, 2);
    if (this.timer > 0) return;
    this.line.hide();
    this.doing = 'charge';
    this.timer = chargeSeconds(this.reach, SPEED);
    this.bitten = false;
    this.field.sound(1.5, this.position);
  }

  _charge(dt, _elapsed, _player, distance) {
    this.timer -= dt;
    this.facing = this.yaw;
    const { x, z } = this.position;
    this.move(Math.sin(this.yaw), Math.cos(this.yaw), SPEED, dt);
    const covered = Math.hypot(this.position.x - x, this.position.z - z);
    if (!this.bitten && distance < 1.7) {
      this.bitten = true;
      const jaws = this._chest(this.position, this._from);
      if (this.field.strike(this, jaws, 1.9, DAMAGE)) this.field.player.warmth?.bite(CHILL);
      if (this.doing !== 'charge') return; // a ward met it head on
    }
    const blocked = covered < SPEED * dt * 0.35;
    if (this.timer > 0 && !blocked) return;
    this.doing = 'skid';
    this.speed = blocked ? 0 : SPEED * 0.6;
    this.timer = blocked ? STUNNED : SKID;
    if (blocked) this.field.sound(0.3, this.position);
  }

  _skid(dt) {
    this.timer -= dt;
    this.speed *= Math.exp(-3.4 * dt);
    this.move(Math.sin(this.yaw), Math.cos(this.yaw), this.speed, dt);
    // Broadside on, trying to get its feet back under it
    this.facing = this.yaw + Math.min(1, (SKID - this.timer) * 3) * 1.3 * this.side;
    if (this.timer > 0) return;
    this.doing = 'circle';
    this.side = -this.side;
    this.cooldown = 1.8 + Math.random() * 1.6;
  }

  pose(_dt, elapsed) {
    const { head, legL, legR, hindL, hindR } = this.body;
    const crouching = this.doing === 'crouch';
    head.rotation.x = crouching ? 0.55 : this.doing === 'charge' ? 0.15 : Math.sin(elapsed * 2.2 + this.home.x) * 0.1;
    head.position.y = crouching ? 0.74 : 0.98;
    this.group.rotation.x = crouching ? 0.14 : 0;
    if (this.doing === 'charge') {
      // At a gallop the front legs reach together
      legL.rotation.x = legR.rotation.x = Math.sin(elapsed * 24) * 0.9;
      hindL.rotation.x = hindR.rotation.x = -legL.rotation.x;
      return;
    }
    if (this.doing === 'skid') {
      legL.rotation.x = legR.rotation.x = -0.5; // braced
    }
    hindL.rotation.x = legR.rotation.x;
    hindR.rotation.x = legL.rotation.x;
  }
}
