import '../setup-localstorage.js';
import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Bestiary } from '../../src/systems/Bestiary.js';
import { CREATURES } from '../../src/combat/creatures.js';
import { KINDS } from '../../src/combat/kinds.js';
import { writeSection } from '../../src/systems/SaveStore.js';

describe('Bestiary', () => {
  beforeEach(() => localStorage.clear());

  it('has something to say about every kind of enemy', () => {
    assert.deepEqual(Object.keys(CREATURES).sort(), Object.keys(KINDS).sort());
    for (const { about, facts } of Object.values(CREATURES)) {
      assert.ok(about.length > 20);
      const counts = facts.map(([after]) => after);
      assert.deepEqual(counts, [...new Set(counts)].sort((a, b) => a - b));
    }
  });

  it('writes down whoever comes near, once', () => {
    const book = new Bestiary();
    const met = [];
    book.onMet = (kind) => met.push(kind);
    const player = { position: new THREE.Vector3() };
    const at = (kind, x) => ({ kind, position: new THREE.Vector3(x, 0, 0) });
    const enemies = [at('wisp', 5), at('wisp', 6), at('golem', 90)];
    book.update(1, enemies, player);
    book.update(1, enemies, player);
    assert.deepEqual(met, ['wisp']);
    assert.equal(book.felled.wisp, 0);
  });

  it('learns by bringing them down', () => {
    const book = new Bestiary();
    const learned = [];
    book.onLearned = (kind) => learned.push(kind);
    for (let i = 0; i < 3; i++) book.fell('wisp');
    assert.deepEqual(learned, ['wisp']);
    const [first, second] = book.facts('wisp');
    assert.ok(first.known && first.text);
    assert.deepEqual(second, { known: false, left: 1 });
  });

  it('is there again after a reload', () => {
    const book = new Bestiary();
    book.fell('golem');
    book.meet('mender');
    assert.deepEqual(new Bestiary().felled, { golem: 1, mender: 0 });
  });

  it('ignores a save it cannot use', () => {
    writeSection('bestiary', { felled: { dragon: 3, wisp: 'many', golem: 2 } });
    assert.deepEqual(new Bestiary().felled, { golem: 2 });
  });
});
