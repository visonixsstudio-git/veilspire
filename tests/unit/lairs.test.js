import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Lairs } from '../../src/combat/Lairs.js';

const FAR = { x: 500, z: 0 };
const NEAR = { x: 10, z: 0 };

function setup() {
  return new Lairs([['wisp', 0, 0]], (kind, x, z) => ({ kind, x, z, dead: false }));
}

describe('Lairs', () => {
  it('leave the living alone', () => {
    assert.deepEqual(setup().update(9999, FAR), []);
  });

  it('fill again after a while', () => {
    const lairs = setup();
    const first = lairs.lairs[0].enemy;
    first.dead = true;
    assert.equal(lairs.update(200, FAR).length, 0);
    const [back] = lairs.update(50, FAR);
    assert.equal(back.dead, false);
    assert.notEqual(back, first);
    assert.equal(lairs.update(9999, FAR).length, 0);
  });

  it('wait until nobody is watching', () => {
    const lairs = setup();
    lairs.lairs[0].enemy.dead = true;
    assert.equal(lairs.update(300, NEAR).length, 0);
    assert.equal(lairs.update(0.1, FAR).length, 1);
  });
});
