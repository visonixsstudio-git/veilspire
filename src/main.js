import { Engine } from './core/Engine.js';
import { World } from './world/World.js';
import { Weather } from './world/Weather.js';

const container = document.getElementById('app');
const engine = new Engine(container);

const world = new World(engine.scene);
const weather = new Weather(engine.scene, engine.camera);

// Fixed view of the approach until there is a player to follow
engine.camera.position.set(6, 22, -40);
engine.camera.lookAt(0, 24, -120);

// Refresh IBL environment as the sky changes (every ~6s real time)
let envTimer = 0;
world.sky.update(0, 0); // prime sky colors before first env bake
world.sky.refreshEnvironment(engine.renderer);

engine.addSystem({
  update(dt, elapsed) {
    weather.indoors = world.castle.isInsideHall(engine.camera.position);
    weather.update(dt, elapsed);
    world.update(dt, elapsed, weather, engine.camera.position);
    world.sky.setFocus(engine.camera.position);
    envTimer += dt;
    if (envTimer > 6) {
      envTimer = 0;
      world.sky.refreshEnvironment(engine.renderer);
    }
  },
});

engine.start();
