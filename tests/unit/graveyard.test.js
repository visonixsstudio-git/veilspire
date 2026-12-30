import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { resolveCapsuleColliders } from '../../src/util/collisionMath.js';
import { terrainHeight } from '../../src/world/Terrain.js';
import { DOORSTEP, GRAVEYARD, Graveyard } from '../../src/world/catacombs/Graveyard.js';
import { GRAVE_FOLK } from '../../src/world/catacombs/people.js';

describe('Graveyard', () => {
  const { colliders } = new Graveyard(new THREE.Scene());

  it('has a clear path from the gate to the door of the mausoleum', () => {
    for (let x = GRAVEYARD.x + 20; x >= DOORSTEP.x; x -= 0.5) {
      const at = { x, y: terrainHeight(x, DOORSTEP.z), z: DOORSTEP.z };
      resolveCapsuleColliders(at, 0.42, 1.75, colliders);
      assert.ok(Math.hypot(at.x - x, at.z - DOORSTEP.z) < 0.01, `something in the way at ${x}`);
    }
  });

  it('does not make the sexton stand in a grave', () => {
    const [{ x, z }] = GRAVE_FOLK;
    const at = { x, y: terrainHeight(x, z), z };
    resolveCapsuleColliders(at, 0.6, 1.75, colliders);
    assert.equal(at.x, x);
    assert.equal(at.z, z);
  });

  it('does not let anyone walk through the building', () => {
    const at = { x: DOORSTEP.x - 3, y: terrainHeight(DOORSTEP.x, 0), z: DOORSTEP.z };
    resolveCapsuleColliders(at, 0.42, 1.75, colliders);
    assert.ok(at.x > DOORSTEP.x - 1.6);
  });
});
