import * as THREE from 'three';
import { Hollow } from '../hollows/Hollow.js';
import { flatDistance } from '../tactics.js';
import { canSee } from '../sight.js';
import { wayTo } from '../../world/catacombs/plan.js';

// What the dead of the catacombs have in common. Between walls it matters who
// can see whom: they do not stir until they have seen you, they know their way
// round every corner, and they give up some time after losing you.

const SIGHT = 19;
const LOOK_EVERY = 0.25;
const GIVES_UP = 7; // seconds without a glimpse

export class Buried extends Hollow {
  constructor(scene, world, x, z, options) {
    super(scene, world, x, z, options);
    this.sees = false;
    this.lost = 0;
    this._look = Math.random() * LOOK_EVERY;
    this._eye = new THREE.Vector3();
    this._them = new THREE.Vector3();
  }

  update(dt, elapsed, player, ...rest) {
    this._look -= dt;
    if (this._look <= 0 && !this.dead) {
      this._look = LOOK_EVERY;
      this.sees = flatDistance(this.position, player.position) < SIGHT
        && canSee(this.world, this._at(this.position, this._eye), this._at(player.position, this._them));
    }
    this.lost = this.sees ? 0 : this.lost + dt;
    if (this.state === 'fight' && this.lost > GIVES_UP) {
      this.state = 'returning';
      this.interrupted();
    }
    this.notice = this.sees || this.state === 'fight' ? SIGHT : 0;
    super.update(dt, elapsed, player, ...rest);
  }

  _at(from, out) { return out.copy(from).setY(from.y + 1.3); }

  // Head for somewhere, by way of the doors. Returns how far it still is.
  goTo(point, speed, dt) {
    const next = wayTo(this.position, point);
    this.turnTo(next, dt);
    this.move(next.x - this.position.x, next.z - this.position.z, speed, dt);
    return flatDistance(this.position, point);
  }

  _walkTo(point, speed, dt) {
    return !point || flatDistance(this.position, point) < 0.8 || this.goTo(point, speed, dt) < 0.8;
  }
}
