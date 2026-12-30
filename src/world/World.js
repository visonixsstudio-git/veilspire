import * as THREE from 'three';
import { Sky } from './Sky.js';
import { Terrain, terrainHeight, WATER_LEVEL } from './Terrain.js';
import { Castle } from './Castle.js';
import { Vegetation } from './Vegetation.js';
import { Water } from './Water.js';

// Aggregates all world content and answers height queries for gameplay.

export class World {
  constructor(scene) {
    this.scene = scene;
    this.sky = new Sky(scene);
    this.terrain = new Terrain(scene);
    this.castle = new Castle(scene);
    this.vegetation = new Vegetation(scene, this.castle.buildingRects);
    this.water = new Water(scene);
  }

  groundHeight(x, z) { return terrainHeight(x, z); }

  get waterLevel() { return WATER_LEVEL; }

  update(dt, elapsed, playerPos = null) {
    // Indoor factor eases fog/sun down inside the great hall
    if (playerPos) {
      const inside = this.castle.isInsideHall(playerPos) ? 1 : 0;
      this._interior = THREE.MathUtils.lerp(this._interior ?? 0, inside, 1 - Math.exp(-3 * dt));
      this.sky.interiorFactor = this._interior;
    }
    this.sky.update(dt, elapsed);
    this.vegetation.update(dt, elapsed, playerPos);
    this.water.update(dt, elapsed);
    this.castle.update(dt, elapsed, playerPos);
    // Window glow at night
    const night = 1 - THREE.MathUtils.smoothstep(this.sky.sunElevation ?? 1, -0.12, 0.15);
    this.castle.setNightAmount(night);
  }
}
