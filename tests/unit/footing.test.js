import '../setup-localstorage.js';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Footprints } from '../../src/world/Footprints.js';
import { Tarn, isOnTarn } from '../../src/world/frostpeak/Tarn.js';
import { Frostpeak } from '../../src/world/frostpeak/Frostpeak.js';
import { LODGE } from '../../src/world/frostpeak/Highrest.js';
import { SUMMIT, TARN } from '../../src/world/frostpeak/mountain.js';
import { terrainHeight } from '../../src/world/Terrain.js';

describe('Footprints', () => {
  it('come in pairs, one foot at a time, and fill in again', () => {
    const prints = new Footprints(new THREE.Scene(), () => 0);
    prints.add({ x: 0, z: 0 }, 0);
    prints.add({ x: 0, z: 1 }, 0);
    assert.ok(prints.prints[0].x * prints.prints[1].x < 0);
    prints.update(1);
    assert.equal(prints.mesh.count, 2);
    prints.update(30);
    assert.equal(prints.mesh.count, 2);
    prints.update(60);
    assert.equal(prints.mesh.count, 0);
  });

  it('never use more than their share', () => {
    const prints = new Footprints(new THREE.Scene(), () => 0);
    for (let i = 0; i < 500; i++) prints.add({ x: i, z: 0 }, 0);
    prints.update(0.1);
    assert.equal(prints.prints.length, prints.mesh.instanceMatrix.count);
  });
});

describe('What is underfoot', () => {
  const peak = new Frostpeak(new THREE.Scene());
  const at = (x, z, up = 0) => peak.surfaceAt({ x, y: terrainHeight(x, z) + up, z });

  it('is ice on the tarn, snow on the mountain, and boards indoors', () => {
    assert.equal(at(TARN.x, TARN.z), 'ice');
    assert.equal(at(TARN.x, TARN.z, 20), 'snow');
    assert.equal(at(SUMMIT.x + 8, SUMMIT.z), 'snow');
    assert.equal(at(LODGE.x, LODGE.z), null);
    assert.equal(at(0, 0), null);
  });

  it('is flat all the way across the ice', () => {
    const { y } = new Tarn(new THREE.Group());
    for (let x = TARN.x - 24; x <= TARN.x + 24; x += 4) {
      for (let z = TARN.z - 24; z <= TARN.z + 24; z += 4) {
        if (isOnTarn(x, z)) assert.ok(Math.abs(terrainHeight(x, z) - y) < 0.05, `${x}, ${z}`);
      }
    }
  });
});
