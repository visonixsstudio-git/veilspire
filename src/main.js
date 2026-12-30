import * as THREE from 'three';
import { Engine } from './core/Engine.js';
import { World } from './world/World.js';

const container = document.getElementById('app');
const engine = new Engine(container);

const world = new World(engine.scene);

engine.scene.background = new THREE.Color(0xa8c8e8);
const sun = new THREE.DirectionalLight(0xffffff, 3);
sun.position.set(40, 80, 60);
engine.scene.add(sun, new THREE.HemisphereLight(0xbdd7ee, 0x6b7a52, 1));

// Fixed view of the approach until there is a player to follow
engine.camera.position.set(6, 22, -40);
engine.camera.lookAt(0, 24, -120);

engine.start();
