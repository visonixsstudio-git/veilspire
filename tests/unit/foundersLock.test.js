import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Catacombs } from '../../src/world/catacombs/Catacombs.js';
import { FIRES, FoundersLock } from '../../src/world/catacombs/FoundersLock.js';
import { CARVINGS } from '../../src/world/catacombs/Carvings.js';
import { FLOOR, inRoom } from '../../src/world/catacombs/plan.js';
import { resolveCapsuleColliders } from '../../src/util/collisionMath.js';
import { insideCollider } from '../../src/combat/sight.js';

const make = () => new FoundersLock(new THREE.Group());
const light = (lock, id) => lock.igniteAt(lock.fires.find((f) => f.id === id).position);
const order = FIRES.map((f) => f.id);

// Walk up the gallery from the hall, and say how far it was possible to go
function walkNorth(colliders) {
  const pos = new THREE.Vector3(900, FLOOR, 0);
  for (let i = 0; i < 80; i++) {
    pos.z -= 0.1;
    resolveCapsuleColliders(pos, 0.4, 1.8, colliders);
  }
  return pos.z;
}

describe('The lock on the founders’ tomb', () => {
  it('goes by the order carved in the hall', () => {
    const { text } = CARVINGS.find((c) => c.id === 'order');
    const places = order.map((id) => text.indexOf(id));
    assert.ok(places.every((p) => p >= 0));
    assert.deepEqual(places, [...places].sort((a, b) => a - b));
  });

  it('puts every fire out when one is lit out of turn', () => {
    const lock = make();
    let wrong = 0;
    lock.onWrong = () => wrong++;
    assert.equal(light(lock, order[0]), true);
    assert.equal(light(lock, order[1]), true);
    assert.equal(light(lock, order[3]), false);
    assert.deepEqual(lock.lit, []);
    assert.equal(wrong, 1);
  });

  it('lifts for the chain, but only once all four burn', () => {
    const { lock, colliders } = new Catacombs(new THREE.Scene());
    assert.ok(walkNorth(colliders) > -3.2);
    for (const id of order) {
      assert.equal(lock.pull(), false);
      light(lock, id);
    }
    assert.ok(lock.chainNear(lock.chainAt));
    assert.equal(lock.pull(), true);
    assert.ok(!lock.chainNear(lock.chainAt));
    for (let i = 0; i < 300; i++) lock.update(1 / 60, i / 60);
    assert.ok(walkNorth(colliders) < -7);
  });

  it('keeps its fires and its chain where people can get at them', () => {
    const catacombs = new Catacombs(new THREE.Scene());
    const world = { collidersNear: () => catacombs.colliders };
    for (const { position } of catacombs.lock.fires) {
      const middle = inRoom('chapel');
      const beside = position.clone().lerp(new THREE.Vector3(middle.x, FLOOR, middle.z), 0.16).setY(FLOOR + 0.5);
      assert.ok(!insideCollider(world, beside, 0.4));
      assert.ok(catacombs.lock.nearestCold(beside));
    }
    const beside = catacombs.lock.chainAt.clone().add(new THREE.Vector3(-0.9, 0.5, 0));
    assert.ok(!insideCollider(world, beside, 0.4));
    assert.ok(catacombs.reach(beside)?.chain);
  });
});
