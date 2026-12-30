import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { KINDS, HERBS, chestOf, dropsFrom } from '../../src/combat/kinds.js';

describe('enemy kinds', () => {
  it('all say what the target plate, the map and the spells need', () => {
    for (const [id, kind] of Object.entries(KINDS)) {
      assert.ok(kind.name, id);
      for (const field of ['chest', 'girth', 'plate']) assert.equal(typeof kind[field], 'number', `${id}.${field}`);
      assert.ok(kind.plate > kind.chest, `${id}: the plate hangs over its head`);
      if (id === 'boss') continue;
      for (const field of ['quiet', 'xp', 'virtue', 'crowns']) assert.ok(kind[field] > 0, `${id}.${field}`);
    }
  });

  it('put the chest above the feet, and leave people as they are', () => {
    const at = { position: new THREE.Vector3(1, 2, 3) };
    const out = new THREE.Vector3();
    assert.equal(chestOf({ ...at, kind: 'golem' }, out).y, 2 + KINDS.golem.chest);
    assert.equal(chestOf(at, out).y, 2);
    assert.equal(at.position.y, 2);
  });

  it('drop what they should', () => {
    assert.deepEqual(dropsFrom('golem', () => 0.5), { aetherDust: 1 });
    assert.deepEqual(dropsFrom('wisp', () => 0.9), {});
    assert.deepEqual(dropsFrom('wisp', () => 0), { [HERBS[0]]: 1 });
  });
});
