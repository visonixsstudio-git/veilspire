import { Engine } from './core/Engine.js';
import { World } from './world/World.js';
import { Weather } from './world/Weather.js';
import { WizardModel } from './player/WizardModel.js';

const container = document.getElementById('app');
const engine = new Engine(container);

const world = new World(engine.scene);
const weather = new Weather(engine.scene, engine.camera);

const wizard = new WizardModel();
wizard.root.position.set(21, world.groundHeight(21, 37), 37);
wizard.root.rotation.y = 0.5;
engine.scene.add(wizard.root);

// Fixed view of the wizard until the camera can follow
engine.camera.position.copy(wizard.root.position).add({ x: 0, y: 2, z: 5 });
engine.camera.lookAt(21, wizard.root.position.y + 1.2, 37);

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
    wizard.animate(dt, { mode: 'idle' });
    envTimer += dt;
    if (envTimer > 6) {
      envTimer = 0;
      world.sky.refreshEnvironment(engine.renderer);
    }
    // Cinematic grade follows the hour and the sky
    const elev = world.sky.sunElevation ?? 0.5;
    const dayness = Math.max(0, Math.min(1, (elev + 0.05) * 4));
    const duskness = Math.max(0, 1 - Math.abs(elev) / 0.28) * (elev > -0.12 ? 1 : 0);
    engine.grading.applyMood(dayness, duskness, weather.cur.dim, weather.snowCover);
  },
});

engine.start();
