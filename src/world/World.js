import { Sky } from './Sky.js';
import { Terrain, terrainHeight } from './Terrain.js';

// Aggregates all world content and answers height queries for gameplay.

export class World {
  constructor(scene) {
    this.scene = scene;
    this.sky = new Sky(scene);
    this.terrain = new Terrain(scene);
  }

  groundHeight(x, z) { return terrainHeight(x, z); }

  update(dt, elapsed) {
    this.sky.update(dt, elapsed);
  }
}
