import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Highrest, LODGE } from '../../src/world/frostpeak/Highrest.js';
import { MOUNTAIN_FOLK } from '../../src/world/frostpeak/people.js';
import { terrainHeight } from '../../src/world/Terrain.js';
import { resolveCapsuleColliders } from '../../src/util/collisionMath.js';

const highrest = new Highrest(new THREE.Group());
const step = (pos) => resolveCapsuleColliders(pos, 0.42, 1.75, highrest.colliders);

describe('Highrest', () => {
  it('can be walked into through the door, and not through a wall', () => {
    const { x, z, halfX } = LODGE;
    const walk = (startZ) => {
      const pos = { x: x - halfX - 3, y: highrest.y, z: startZ };
      for (let i = 0; i < 60; i++) {
        pos.x += 0.1;
        step(pos);
      }
      return pos;
    };
    assert.ok(highrest.isInside(walk(z)));
    assert.ok(!highrest.isInside(walk(z + 3.4)));
  });

  it('has a level floor under it', () => {
    for (const dx of [-1, 1]) {
      for (const dz of [-1, 1]) {
        const h = terrainHeight(LODGE.x + dx * LODGE.halfX, LODGE.z + dz * LODGE.halfZ);
        assert.ok(Math.abs(h - highrest.y) < 0.05);
      }
    }
  });

  it('has beds that can be reached', () => {
    for (const bed of highrest.beds) {
      const beside = { x: bed.x, y: highrest.y, z: bed.z + Math.sign(LODGE.z - bed.z) * 1.1 };
      const at = step({ ...beside });
      assert.ok(Math.hypot(at.x - beside.x, at.z - beside.z) < 0.2);
      assert.equal(highrest.nearestBed(new THREE.Vector3(at.x, at.y, at.z)), bed);
    }
    assert.equal(highrest.nearestBed(new THREE.Vector3(0, 0, 0)), null);
  });

  it('leaves its people standing in the open, not inside something', () => {
    for (const { id, x, z } of MOUNTAIN_FOLK) {
      const pos = { x, y: terrainHeight(x, z), z };
      step(pos);
      assert.ok(Math.hypot(pos.x - x, pos.z - z) < 0.01, id);
    }
  });
});
