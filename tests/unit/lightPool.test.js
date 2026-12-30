import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { LightPool, LIT, MAGIC, brightest } from '../../src/core/LightPool.js';

const lit = (scene) => {
  let n = 0;
  scene.traverseVisible((o) => { if (o.isPointLight) n++; });
  return n;
};

function scene(lamps) {
  const s = new THREE.Scene();
  for (let i = 0; i < lamps; i++) {
    const lamp = new THREE.PointLight();
    lamp.position.set(i * 10, 0, 0);
    s.add(lamp);
  }
  return s;
}
const camera = new THREE.PerspectiveCamera();

describe('LightPool', () => {
  it('keeps the number of lit lights the same whatever is cast', () => {
    const s = scene(20);
    const pool = new LightPool(s);
    pool.update(0.016, camera);
    assert.equal(lit(s), LIT);
    const bolts = Array.from({ length: 8 }, () => {
      const mesh = new THREE.Object3D();
      s.add(mesh);
      return pool.follow(mesh, 0xffffff, 10, 10);
    });
    pool.update(0.016, camera);
    assert.equal(lit(s), LIT);
    bolts.forEach((b) => pool.putOut(b));
    pool.update(0.016, camera);
    assert.equal(lit(s), LIT);
  });

  it('makes up the number when lamps are few or leave', () => {
    const s = scene(4);
    const pool = new LightPool(s);
    pool.update(0.016, camera);
    assert.equal(lit(s), LIT);
    s.remove(pool.lamps[0].light);
    pool.update(1, camera);
    assert.equal(pool.lamps.length, 3);
    assert.equal(lit(s), LIT);
  });

  it('takes the furthest lamps, never the nearest', () => {
    const s = scene(8);
    const pool = new LightPool(s);
    for (let i = 0; i < 9; i++) pool.flash(new THREE.Vector3(), 0xffffff, 5, 5, 1);
    pool.update(0.016, camera);
    assert.deepEqual(pool.lamps.map((l) => l.light.visible),
      Array.from({ length: 8 }, (_, i) => i < LIT - MAGIC));
  });

  it('fades a flash and then forgets it', () => {
    const pool = new LightPool(scene(8));
    const flash = pool.flash(new THREE.Vector3(), 0xffffff, 10, 5, 1);
    pool.update(0.5, camera);
    assert.equal(flash.intensity, 5);
    pool.update(0.6, camera);
    assert.equal(pool.glows.size, 0);
  });

  it('prefers a near glow to an equal one far away', () => {
    const at = (x) => ({ intensity: 10, position: new THREE.Vector3(x, 0, 0) });
    const near = at(5);
    assert.deepEqual(brightest([at(90), near], new THREE.Vector3(), 1), [near]);
  });
});
