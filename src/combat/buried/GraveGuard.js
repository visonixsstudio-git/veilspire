import * as THREE from 'three';
import { Buried } from './Buried.js';
import { BARK, GLOW, addJoints, part } from '../hollows/HollowBody.js';
import { isFacing, yawTo } from '../tactics.js';

// Grave guard: buried with a sword so as to have something to do. Cut one down
// and it falls into a heap, and the heap thinks it over and gets up again. Any
// blow while it lies there puts an end to that, and so does fire.

const WATCHLIGHT = 0x8fd4ff;
const BONES = 0xc4b593;
const REACH = 2.5;
const RAISE = 0.6;        // the sword goes up: time to leave
const SECOND_CUT = 0.5;
const LIES_FOR = 5;       // seconds in a heap
const HOLDS = 60;         // more than this at once, and nothing is left to get up
const DAMAGE = 15;

const RUST = new THREE.MeshStandardMaterial({
  color: 0x6b4a38, roughness: 0.65, metalness: 0.45, flatShading: true,
});
const SHROUD = new THREE.MeshStandardMaterial({
  color: 0x3a3440, roughness: 1, side: THREE.DoubleSide,
});

const STANDING = {
  legL: [-0.13, 0.9, 0], legR: [0.13, 0.9, 0],
  armL: [-0.29, 1.42, 0], armR: [0.29, 1.42, 0],
  trunk: [0, 0.9, 0], head: [0, 1.56, 0.03],
};
// Where each piece ends up in the heap, and how it is turned
const HEAPED = {
  legL: [[-0.4, 0.12, 0.3], [1.5, 0, 0.8]], legR: [[0.42, 0.12, 0.1], [1.5, 0, -1.1]],
  armL: [[-0.3, 0.16, -0.3], [1.4, 0.9, 0]], armR: [[0.5, 0.14, 0.5], [1.5, -0.7, 0]],
  trunk: [[0, 0.16, -0.05], [-1.35, 0, 0.3]], head: [[0.12, 0.2, 0.42], [0.1, 0.5, 0.5]],
};

function bone(joint, length, thick, at, turn = [0, 0, 0]) {
  part(joint, new THREE.CylinderGeometry(thick, thick * 0.8, length, 5), BARK, at, turn);
  part(joint, new THREE.IcosahedronGeometry(thick * 1.7, 0), BARK, [at[0], at[1] - length / 2, at[2]]);
}

function build(root) {
  const { trunk, head, ...limbs } = addJoints(root, STANDING);
  // Spine, ribs and hips
  part(trunk, new THREE.CylinderGeometry(0.045, 0.055, 0.66, 5), BARK, [0, 0.3, -0.05]);
  for (const [up, wide] of [[0.26, 0.17], [0.36, 0.21], [0.46, 0.22], [0.55, 0.18]]) {
    part(trunk, new THREE.TorusGeometry(wide, 0.026, 4, 10), BARK, [0, up, 0.02], [Math.PI / 2, 0, 0], [1, 0.74, 1]);
  }
  part(trunk, new THREE.CylinderGeometry(0.03, 0.03, 0.62, 5), BARK, [0, 0.6, 0], [0, 0, Math.PI / 2]);
  part(trunk, new THREE.DodecahedronGeometry(0.15, 0), BARK, [0, 0, 0], [0, 0, 0], [1.2, 0.6, 0.8]);
  part(trunk, new THREE.OctahedronGeometry(0.07, 0), GLOW, [0, 0.42, 0.02]);
  // What is left of the livery
  part(trunk, new THREE.PlaneGeometry(0.34, 0.62), SHROUD, [0, -0.28, 0.13], [0.08, 0, 0]);
  part(trunk, new THREE.PlaneGeometry(0.4, 0.8), SHROUD, [0, -0.2, -0.15], [-0.08, 0, 0]);

  part(head, new THREE.IcosahedronGeometry(0.17, 1), BARK, [0, 0.13, 0], [0, 0, 0], [0.88, 1, 1.05]);
  part(head, new THREE.BoxGeometry(0.15, 0.08, 0.15), BARK, [0, -0.03, 0.07]);
  part(head, new THREE.CylinderGeometry(0.17, 0.2, 0.13, 8), RUST, [0, 0.22, -0.01]);
  part(head, new THREE.ConeGeometry(0.17, 0.14, 8), RUST, [0, 0.35, -0.01]);
  for (const side of [-1, 1]) {
    part(head, new THREE.OctahedronGeometry(0.04, 0), GLOW, [side * 0.065, 0.13, 0.15]);
    const leg = limbs[side < 0 ? 'legL' : 'legR'], arm = limbs[side < 0 ? 'armL' : 'armR'];
    bone(leg, 0.42, 0.045, [0, -0.22, 0]);
    bone(leg, 0.42, 0.038, [0, -0.64, 0]);
    part(leg, new THREE.BoxGeometry(0.1, 0.06, 0.25), BARK, [0, -0.87, 0.06]);
    bone(arm, 0.34, 0.036, [0, -0.18, 0]);
    bone(arm, 0.34, 0.03, [0, -0.52, 0]);
    part(arm, new THREE.DodecahedronGeometry(0.11, 0), RUST, [0, 0.02, 0], [0, 0, 0], [1.1, 0.8, 1.1]);
  }
  // The sword, held out in front
  part(limbs.armR, new THREE.BoxGeometry(0.075, 0.022, 1.05), RUST, [0, -0.72, 0.62]);
  part(limbs.armR, new THREE.BoxGeometry(0.28, 0.04, 0.05), RUST, [0, -0.72, 0.1]);
}

export class GraveGuard extends Buried {
  constructor(scene, world, x, z) {
    super(scene, world, x, z, {
      kind: 'guard', glow: WATCHLIGHT, coat: BONES, build, turnSpeed: 4.5, weight: 0.55,
    });
    this.group.scale.setScalar(1.05 + Math.random() * 0.1);
    this.cooldown = 0.6;
    this.raising = 0; // seconds until the sword comes down
    this.again = false;
    this.heap = 0;    // seconds it will go on lying there
    this.rises = 2;   // how many times it can be bothered
    this.fallen = 0;  // how far down it looks, 0 to 1
    this._front = new THREE.Vector3();
  }

  interrupted() { this.raising = 0; this.again = false; }

  takeHit(damage, fromDir, force) {
    if (this.dead) return;
    if (this.heap > 0) {
      this.heap = 0;
      this.hp = 0; // scattered for good
    } else if (damage >= this.hp && damage < HOLDS && this.burnTimer <= 0 && this.rises > 0) {
      this._fallApart();
      return;
    }
    super.takeHit(damage, fromDir, force);
  }

  applyBurn(seconds) {
    super.applyBurn(seconds);
    if (this.heap > 0) this.takeHit(1, this._step.set(0, 0, 0), 0);
  }

  _fallApart() {
    this.rises--;
    this.hp = 1;
    this.heap = LIES_FOR;
    this.knockback.set(0, 0, 0);
    this.interrupted();
    this.alert();
    this.field.spells.spawnBurst(this._ahead(0, 0.8), 18, 4, BONES, 0.8);
    this.field.sound(0.42, this.position);
  }

  _ahead(metres, height) {
    return this._front.set(
      this.position.x + Math.sin(this.facing) * metres,
      this.position.y + height,
      this.position.z + Math.cos(this.facing) * metres,
    );
  }

  _act(dt, ...rest) {
    if (this.heap <= 0) return super._act(dt, ...rest);
    this.heap -= dt;
    if (this.heap <= 0) {
      this.hp = this.maxHp * 0.5;
      this.cooldown = 1;
      this.field.sound(0.7, this.position);
    }
    return 0;
  }

  think(dt, _elapsed, player, distance) {
    this.cooldown -= dt;
    if (this.raising > 0) {
      this.turnTo(player.position, dt, 1.6);
      this.raising -= dt;
      if (this.raising > 0) return;
      this.field.strike(this, this._ahead(1.5, 1.1), 1.7, DAMAGE);
      if (this.again && distance < REACH * 1.3) {
        this.again = false;
        this.raising = SECOND_CUT;
      } else this.cooldown = 1.5 + Math.random() * 0.8;
      return;
    }
    if (distance > REACH * 0.8) this.goTo(player.position, this.sees ? 3.7 : 3, dt);
    else this.turnTo(player.position, dt);
    if (distance < REACH && this.cooldown <= 0
      && isFacing(this.facing, yawTo(this.position, player.position), 0.6)
      && (!this.camp || this.camp.mayShoot())) {
      this.raising = RAISE;
      this.again = Math.random() < 0.4;
    }
  }

  pose(dt, elapsed) {
    const { armL, armR, head } = this.body;
    this.fallen += ((this.heap > 0.5 ? 1 : 0) - this.fallen) * (1 - Math.exp(-(this.heap > 0 ? 12 : 5) * dt));
    head.rotation.set(0, Math.sin(elapsed * 0.7 + this.home.x) * 0.2, 0);
    if (this.state === 'fight') armL.rotation.x = -0.5;
    armR.rotation.x = this.raising > 0 ? -2.3 : this.cooldown > 1.2 ? 0.45 : armR.rotation.x * 0.4 - 0.2;
    for (const [name, [at, turn]] of Object.entries(HEAPED)) {
      const joint = this.body[name], rest = STANDING[name];
      joint.position.set(...rest.map((v, i) => v + (at[i] - v) * this.fallen));
      if (name === 'trunk') joint.rotation.set(0, 0, 0);
      joint.rotation.x += (turn[0] - joint.rotation.x) * this.fallen;
      joint.rotation.y += (turn[1] - joint.rotation.y) * this.fallen;
      joint.rotation.z += (turn[2] - joint.rotation.z) * this.fallen;
    }
    // About to get up: the pieces start to stir
    if (this.heap > 0 && this.heap < 1.2) head.position.y += Math.abs(Math.sin(elapsed * 22)) * 0.05;
  }
}
