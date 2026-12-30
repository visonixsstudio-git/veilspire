import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Camp } from '../../src/combat/Camp.js';
import { CAMPS } from '../../src/combat/camps.js';
import { KINDS } from '../../src/combat/kinds.js';

const world = { groundHeight: () => 0 };
const camp = () => new Camp(new THREE.Scene(), world, CAMPS.find((c) => c.fire));
const member = (x, more) => ({
  position: new THREE.Vector3(x, 0, 0), state: 'idle', heard: 0, dead: false, removed: false, ...more,
});

describe('camps', () => {
  it('are kept by enemies that exist, and are worth clearing', () => {
    assert.equal(new Set(CAMPS.map((c) => c.id)).size, CAMPS.length);
    for (const c of CAMPS) {
      assert.ok(c.keepers.length > 1 && c.purse > 0 && c.xp > 0, c.id);
      for (const [kind] of c.keepers) assert.ok(KINDS[kind], kind);
    }
  });

  it('pass the word on, nearest first', () => {
    const c = camp();
    const [scout, near, far, busy, gone] = [
      member(0, { state: 'fight' }), member(5), member(20), member(3, { state: 'fight' }), member(4, { dead: true }),
    ];
    [scout, near, far, busy, gone].forEach((m) => c.join(m));
    c.rouse(scout);
    assert.ok(near.heard > 0 && far.heard > near.heard);
    assert.equal(busy.heard, 0);
    assert.equal(gone.heard, 0);
  });

  it('let one archer shoot at a time', () => {
    const c = camp();
    assert.ok(c.mayShoot());
    assert.ok(!c.mayShoot());
    c.update(2, 0);
    assert.ok(c.mayShoot());
  });

  it('are empty when the last of them is gone, and lived in again after', () => {
    const c = camp();
    const [a, b] = [member(0), member(1)];
    c.join(a);
    c.join(b);
    a.removed = true;
    assert.ok(!c.empty);
    b.removed = true;
    assert.ok(c.empty);
    c.cleared = true;
    c.join(member(2));
    assert.ok(!c.empty && !c.cleared);
  });
});
