import * as THREE from 'three';
import { Engine } from './core/Engine.js';

const container = document.getElementById('app');
const engine = new Engine(container);

engine.scene.background = new THREE.Color(0xa8c8e8);
const sun = new THREE.DirectionalLight(0xffffff, 3);
sun.position.set(40, 80, 60);
engine.scene.add(sun, new THREE.HemisphereLight(0xbdd7ee, 0x6b7a52, 1));

const cube = new THREE.Mesh(
  new THREE.BoxGeometry(2, 2, 2),
  new THREE.MeshStandardMaterial({ color: 0x8a7a5a }),
);
engine.scene.add(cube);
engine.camera.lookAt(cube.position);

engine.addSystem({
  update(dt) { cube.rotation.y += dt * 0.6; },
});

engine.start();
