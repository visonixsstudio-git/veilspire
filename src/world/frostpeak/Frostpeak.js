import * as THREE from 'three';
import { PEAK } from './mountain.js';
import { Slopes } from './Slopes.js';
import { Cairns } from './Cairns.js';

// Everything built on the mountain, as one piece of the world. The shape of the
// ground itself is in mountain.js and drawn with the rest of the terrain.

const IN_VIEW = 430; // from the peak; past this the mountain is only a shape

export class Frostpeak {
  constructor(scene) {
    this.group = new THREE.Group();
    this.slopes = new Slopes(this.group);
    this.cairns = new Cairns(this.group, scene);
    this.colliders = [...this.slopes.colliders, ...this.cairns.colliders];
    scene.add(this.group);
  }

  update(dt, elapsed, playerPos, weather) {
    if (playerPos) {
      this.group.visible = Math.hypot(playerPos.x - PEAK.x, playerPos.z - PEAK.z) < IN_VIEW;
    }
    if (!this.group.visible) {
      this.cairns.updateBeacon(dt, elapsed, playerPos);
      return;
    }
    const wind = weather?.squall ?? 0;
    this.slopes.update(elapsed, wind);
    this.cairns.update(dt, elapsed, wind, playerPos);
  }
}
