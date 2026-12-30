import { Sky } from './Sky.js';
import { Terrain, terrainHeight, WATER_LEVEL } from './Terrain.js';
import { Vegetation } from './Vegetation.js';
import { Water } from './Water.js';

// Aggregates all world content and answers height queries for gameplay.

export class World {
  constructor(scene) {
    this.scene = scene;
    this.sky = new Sky(scene);
    this.terrain = new Terrain(scene);
    this.vegetation = new Vegetation(scene);
    this.water = new Water(scene);
  }

  groundHeight(x, z) { return terrainHeight(x, z); }

  get waterLevel() { return WATER_LEVEL; }

  update(dt, elapsed, playerPos = null) {
    this.sky.update(dt, elapsed);
    this.vegetation.update(dt, elapsed, playerPos);
    this.water.update(dt, elapsed);
  }
}
