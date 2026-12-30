import * as THREE from 'three';
import { Engine } from './core/Engine.js';
import { World } from './world/World.js';
import { Weather } from './world/Weather.js';
import { Player } from './player/Player.js';
import { ThirdPersonCamera } from './player/ThirdPersonCamera.js';

const container = document.getElementById('app');
const engine = new Engine(container);

const world = new World(engine.scene);
const weather = new Weather(engine.scene, engine.camera);

const player = new Player(engine.scene, world, engine.input, engine.camera);
const camera = new ThirdPersonCamera(engine.camera, player, world, engine.input);

// Refresh IBL environment as the sky changes (every ~6s real time)
let envTimer = 0;
world.sky.update(0, 0); // prime sky colors before first env bake
world.sky.refreshEnvironment(engine.renderer);

engine.addSystem({
  update(dt, elapsed) {
    weather.indoors = world.castle.isInsideHall(player.position);
    weather.update(dt, elapsed);
    world.update(dt, elapsed, weather, player.position);
    world.sky.setFocus(player.position);
    envTimer += dt;
    if (envTimer > 6) {
      envTimer = 0;
      world.sky.refreshEnvironment(engine.renderer);
    }
    player.update(dt);
    // Cinematic grade follows the hour and the sky
    const elev = world.sky.sunElevation ?? 0.5;
    const dayness = Math.max(0, Math.min(1, (elev + 0.05) * 4));
    const duskness = Math.max(0, 1 - Math.abs(elev) / 0.28) * (elev > -0.12 ? 1 : 0);
    engine.grading.applyMood(dayness, duskness, weather.cur.dim, weather.snowCover);
  },
  lateUpdate(dt) {
    camera.update(dt);
    // Flight widens the lens for a sense of speed
    const wantFov = player.flying ? 68 : 55;
    if (Math.abs(engine.camera.fov - wantFov) > 0.05) {
      engine.camera.fov = THREE.MathUtils.lerp(engine.camera.fov, wantFov, 1 - Math.exp(-3 * dt));
      engine.camera.updateProjectionMatrix();
    }
    // Underwater: deep teal fog swallows the view
    if (engine.camera.position.y < world.waterLevel) {
      engine.scene.fog.color.setHex(0x0d3540);
      engine.scene.fog.density = 0.045;
    }
  },
});

engine.start();
