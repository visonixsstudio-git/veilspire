import * as THREE from 'three';
import { FLOOR, STAIR, isUnderground } from './plan.js';
import { Halls } from './Halls.js';
import { Furnishings } from './Furnishings.js';

// Everything under the graveyard, as one piece of the world. Nothing of it is
// drawn, or moves, until somebody goes down the stair.

const AT_THE_STAIR = 2.4;

export class Catacombs {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.visible = false;
    this.halls = new Halls(this.group);
    this.furnishings = new Furnishings(this.group);
    this.colliders = [...this.halls.colliders, ...this.furnishings.colliders];
    scene.add(this.group);
  }

  isInside(pos) { return isUnderground(pos.x); }

  // The end of the stair somebody is standing at, if they are
  stairNear(pos) {
    const near = (end) => Math.hypot(pos.x - end.x, pos.z - end.z) < AT_THE_STAIR;
    if (this.isInside(pos)) return near(STAIR.up) ? STAIR.up : null;
    return near(STAIR.down) && pos.y < FLOOR ? STAIR.down : null;
  }

  update(dt, elapsed, playerPos) {
    this.group.visible = !!playerPos && this.isInside(playerPos);
    if (!this.group.visible) return;
    this.halls.update(elapsed);
    this.furnishings.update(elapsed, playerPos);
  }
}
