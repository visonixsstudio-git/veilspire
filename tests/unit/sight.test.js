import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { canSee } from '../../src/combat/sight.js';

const at = (x) => new THREE.Vector3(x, 1.3, 0);
const beyond = (...colliders) => canSee(
  { groundHeight: () => 0, collidersNear: () => colliders }, at(0), at(12));

describe('Seeing', () => {
  it('is stopped by walls and trunks, and not by low things', () => {
    const wall = (tall) => ({
      type: 'box', box: new THREE.Box3(new THREE.Vector3(4, 0, -5), new THREE.Vector3(8, tall, 5)),
    });
    assert.ok(beyond());
    assert.ok(!beyond(wall(5)));
    assert.ok(beyond(wall(1)));
    assert.ok(!beyond({ type: 'cylinder', x: 6, z: 0, r: 1, topY: 4 }));
  });
});
