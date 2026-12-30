import * as THREE from 'three';
import { FLOOR, STAIR, isUnderground } from './plan.js';
import { Halls } from './Halls.js';
import { Furnishings } from './Furnishings.js';
import { Carvings } from './Carvings.js';
import { FoundersLock } from './FoundersLock.js';
import { Spikes } from './Spikes.js';
import { Mason } from './Mason.js';

// Everything under the graveyard, as one piece of the world. Nothing of it is
// drawn, or moves, until somebody goes down the stair.

const AT_THE_STAIR = 2.4;

export class Catacombs {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.visible = false;
    this.halls = new Halls(this.group);
    this.furnishings = new Furnishings(this.group);
    this.carvings = new Carvings(new Mason(this.group));
    this.lock = new FoundersLock(this.group);
    this.spikes = new Spikes(this.group);
    this.colliders = [this.halls, this.furnishings, this.lock].flatMap((part) => part.colliders);
    scene.add(this.group);
  }

  isInside(pos) { return isUnderground(pos.x); }

  // The end of the stair somebody is standing at, if they are
  stairNear(pos) {
    const near = (end) => Math.hypot(pos.x - end.x, pos.z - end.z) < AT_THE_STAIR;
    if (this.isInside(pos)) return near(STAIR.up) ? STAIR.up : null;
    return near(STAIR.down) && pos.y < FLOOR ? STAIR.down : null;
  }

  // Whatever is close enough to use, and what the prompt should call it
  reach(pos) {
    const stair = this.stairNear(pos);
    if (stair) {
      return { stair, offer: this.isInside(pos) ? 'climb back up' : 'go down into the catacombs' };
    }
    if (!this.isInside(pos)) return null;
    if (this.lock.chainNear(pos)) return { chain: true, offer: 'pull the chain' };
    const carving = this.carvings.nearest(pos);
    return carving && { carving, offer: 'read the carving' };
  }

  update(dt, elapsed, playerPos) {
    this.lock.update(dt, elapsed);
    this.group.visible = !!playerPos && this.isInside(playerPos);
    if (!this.group.visible) return;
    this.halls.update(elapsed);
    this.furnishings.update(elapsed, playerPos);
    this.carvings.update(elapsed);
    this.spikes.update(elapsed, playerPos);
  }
}
