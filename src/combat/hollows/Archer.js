import * as THREE from 'three';
import { Hollow } from './Hollow.js';
import { BARK, GLOW, LEAF, PALE, part, upright } from './HollowBody.js';
import { canSee } from '../sight.js';
import { behind, flatDistance, leadTarget, rangeStep } from '../tactics.js';

// Hollow archer: keeps its distance and looses one hard, fast arrow at a time.
// A thin line shows where the arrow will go. It follows you while the bow is
// drawn and stops just before the shot, which is the moment to step aside.

const AMBER = 0xffb04a;
const NEAR = 13, FAR = 28, REACH = 36;
const DRAW = 1.35;
const HOLD = 0.4;       // of the draw, how long the aim no longer follows
const ARROW_SPEED = 44;

const LINE_GEO = new THREE.CylinderGeometry(0.018, 0.018, 1, 5, 1, true)
  .translate(0, 0.5, 0).rotateX(Math.PI / 2);
const LINE_MAT = new THREE.MeshBasicMaterial({
  color: AMBER, transparent: true, opacity: 0, depthWrite: false,
  blending: THREE.AdditiveBlending, toneMapped: false,
});

export const ARROW = {
  geometry: new THREE.ConeGeometry(0.05, 0.95, 5).rotateX(Math.PI / 2),
  material: new THREE.MeshBasicMaterial({ color: 0xffd08a, toneMapped: false }),
  color: AMBER, brightness: 4, reach: 6, damage: 15, life: 1.6, stopsAtWalls: true,
};

function dress(root, { armL, armR, head }) {
  // Set along the arm, so that the bow stands upright once the arm is raised
  part(armL, new THREE.TorusGeometry(0.62, 0.028, 5, 14, Math.PI * 0.86), PALE,
    [0, -0.36, 0], [0, Math.PI / 2, Math.PI * 1.07], [1, 0.62, 1]);
  part(armL, new THREE.CylinderGeometry(0.006, 0.006, 1.2, 4), PALE,
    [0, -0.36, 0], [Math.PI / 2, 0, 0]);
  part(armR, new THREE.DodecahedronGeometry(0.075, 0), BARK, [0, -0.74, 0.02]);
  // Quiver, and a hood of leaves
  part(root, new THREE.CylinderGeometry(0.09, 0.07, 0.55, 6), PALE, [0.12, 1.32, -0.28], [0.15, 0, 0.35]);
  for (const x of [-0.03, 0.04]) {
    part(root, new THREE.ConeGeometry(0.03, 0.2, 4), GLOW, [0.02 + x, 1.66, -0.32], [0.15, 0, 0.35]);
  }
  part(head, new THREE.ConeGeometry(0.27, 0.42, 7, 1, true), LEAF, [0, 0.3, -0.05], [-0.25, 0, 0]);
}

export class HollowArcher extends Hollow {
  constructor(scene, world, x, z) {
    super(scene, world, x, z, { kind: 'archer', glow: AMBER, build: upright(dress), notice: 38 });
    this.cooldown = 1 + Math.random() * 1.5;
    this.draw = 0; // seconds the bow has been drawn for
    this.drawing = false;
    this.side = Math.random() < 0.5 ? -1 : 1;
    this.aim = new THREE.Vector3();
    this.bow = new THREE.Vector3();
    this.line = new THREE.Mesh(LINE_GEO, LINE_MAT.clone());
    this.line.visible = false;
    scene.add(this.line);
  }

  interrupted() {
    if (!this.drawing) return;
    this.drawing = false;
    this.line.visible = false;
    this.cooldown = Math.max(this.cooldown, 1.2);
  }

  leave() {
    this.scene.remove(this.line);
    this.line.material.dispose();
  }

  think(dt, _elapsed, player, distance) {
    this.cooldown -= dt;
    this.bow.copy(this.position);
    this.bow.y += 1.4;
    if (this.drawing) {
      this._drawBow(dt, player);
      return;
    }

    this.turnTo(player.position, dt);
    const dx = (player.position.x - this.position.x) / (distance || 1);
    const dz = (player.position.z - this.position.z) / (distance || 1);
    const step = rangeStep(distance, NEAR, FAR);
    if (this.cooldown <= 0 && distance < REACH) {
      this.cooldown = 0.5; // look again soon if something is in the way
      if (canSee(this.world, this.bow, this._chestOf(player))) {
        this.drawing = true;
        this.draw = 0;
        this.field.sound(1.9, this.position);
        return;
      }
      this.side = -this.side;
    }
    // With a shield to stand behind, that is where it stays
    if (this.coverAlly && distance > NEAR * 0.6) {
      const spot = behind(this.coverAlly.position, player.position, 5);
      if (flatDistance(this.position, spot) > 1.2) {
        this.move(spot.x - this.position.x, spot.z - this.position.z, 4, dt);
      }
      return;
    }
    // Backs away faster than it comes, and drifts sideways between shots
    if (step < 0) this.move(-dx, -dz, 4.2, dt);
    else if (step > 0) this.move(dx, dz, 3.4, dt);
    else this.move(-dz * this.side, dx * this.side, 1.8, dt);
  }

  _chestOf(player) {
    return this._step.copy(player.position).setY(player.position.y + 1.1);
  }

  _drawBow(dt, player) {
    this.draw += dt;
    const held = this.draw > DRAW - HOLD;
    if (!held) {
      const target = leadTarget(this.bow, this._chestOf(player), player.velocity, ARROW_SPEED, 0.75);
      this.aim.set(target.x, target.y, target.z);
    }
    this.turnTo(this.aim, dt);

    const { line } = this;
    line.visible = true;
    line.position.copy(this.bow);
    line.lookAt(this.aim);
    line.scale.set(held ? 2 : 1, held ? 2 : 1, this.bow.distanceTo(this.aim));
    line.material.opacity = held ? 0.85 : 0.12 + 0.3 * (this.draw / DRAW);

    if (this.draw < DRAW) return;
    this.interrupted();
    this.cooldown = 2 + Math.random();
    this.side = -this.side;
    const velocity = this.aim.clone().sub(this.bow).setLength(ARROW_SPEED);
    this.field.fireEnemyBolt(this.bow, velocity, this, ARROW);
    this.field.sound(2.6, this.position);
  }

  pose() {
    this.body.armR.position.z = 0;
    if (!this.drawing) return;
    const pull = Math.min(this.draw / DRAW, 1);
    this.body.armL.rotation.set(-Math.PI / 2, 0, 0);
    this.body.armR.rotation.set(-Math.PI / 2, 0, -0.5 + pull * 0.2);
    this.body.armR.position.z = -0.3 * pull;
  }
}
