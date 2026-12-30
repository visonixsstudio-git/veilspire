import * as THREE from 'three';
import { PEAK } from './mountain.js';
import { Slopes } from './Slopes.js';

// Everything built on the mountain, as one piece of the world. The shape of the
// ground itself is in mountain.js and drawn with the rest of the terrain.

const IN_VIEW = 430; // from the peak; past this the mountain is only a shape

export class Frostpeak {
  constructor(scene) {
    this.group = new THREE.Group();
    this.slopes = new Slopes(this.group);
    this.colliders = [...this.slopes.colliders];
    scene.add(this.group);
  }

  update(dt, elapsed, playerPos, weather) {
    if (playerPos) {
      this.group.visible = Math.hypot(playerPos.x - PEAK.x, playerPos.z - PEAK.z) < IN_VIEW;
    }
    if (!this.group.visible) return;
    this.slopes.update(elapsed, weather?.squall ?? 0);
  }
}
