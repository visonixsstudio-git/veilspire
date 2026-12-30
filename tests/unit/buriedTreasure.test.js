import '../setup-localstorage.js';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CACHES } from '../../src/world/Caches.js';
import { Catacombs } from '../../src/world/catacombs/Catacombs.js';
import { FLOOR, isUnderground, roomAt } from '../../src/world/catacombs/plan.js';
import { insideCollider } from '../../src/combat/sight.js';

describe('Treasure in the catacombs', () => {
  const { colliders } = new Catacombs(new THREE.Scene());
  const world = { collidersNear: () => colliders };
  const buried = CACHES.filter(([, x]) => isUnderground(x));

  it('lies on open floor, with room to stand next to it', () => {
    assert.equal(buried.length, 5);
    for (const [id, x, z] of buried) {
      assert.ok(roomAt(x, z), id);
      assert.ok(!insideCollider(world, new THREE.Vector3(x, FLOOR + 0.3, z), 0.2), id);
      const spots = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new THREE.Vector3(
        x + Math.cos(i * Math.PI / 4) * 1.3, FLOOR + 0.5, z + Math.sin(i * Math.PI / 4) * 1.3));
      assert.ok(spots.some((p) => roomAt(p.x, p.z) && !insideCollider(world, p, 0.42)), id);
    }
  });

  it('keeps the best of it behind the founders’ gate', () => {
    const [, x, z] = CACHES.find(([, , , , reward]) => reward.gear === 'wandFounder');
    assert.equal(roomAt(x, z).id, 'tomb');
  });
});
