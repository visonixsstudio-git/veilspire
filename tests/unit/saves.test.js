import '../setup-localstorage.js';
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { Inventory } from '../../src/systems/Inventory.js';
import { Karma } from '../../src/systems/Karma.js';
import { Progression } from '../../src/systems/Progression.js';
import {
  activeSlot, eraseSlot, openSlot, readSection, slotInfo, writeSection,
} from '../../src/systems/SaveStore.js';
import { WorldState } from '../../src/systems/WorldState.js';

function fakePlayer() {
  return { health: 50, maxHealth: 100, mana: 50, maxMana: 100 };
}

describe('Saved progress', () => {
  beforeEach(() => localStorage.clear());

  it('remembers crowns and items', () => {
    const first = new Inventory(fakePlayer());
    first.addCrowns(40);
    first.add('emberCap', 3);
    first.add('healPotion', 1);
    first.remove('emberCap', 1);

    const second = new Inventory(fakePlayer());
    assert.equal(second.crowns, 100);
    assert.equal(second.count('emberCap'), 2);
    assert.equal(second.count('healPotion'), 1);
  });

  it('remembers crowns spent straight from the purse', () => {
    const first = new Inventory(fakePlayer());
    first.crowns -= 25;
    assert.equal(new Inventory(fakePlayer()).crowns, 35);
  });

  it('ignores items the game does not know', () => {
    const first = new Inventory(fakePlayer());
    first.slots.moonCheese = 4;
    first.save();
    assert.equal(new Inventory(fakePlayer()).count('moonCheese'), 0);
  });

  it('remembers story flags and kills', () => {
    const first = new WorldState();
    first.set('bossFelled');
    first.set('ringHonest', false);
    first.recordKill();

    const second = new WorldState();
    assert.equal(second.has('bossFelled'), true);
    assert.equal(second.flags.ringHonest, false);
    assert.equal(second.wispsSlain, 1);
  });
});

describe('Save document', () => {
  beforeEach(() => localStorage.clear());

  it('carries over progress from the old separate keys', () => {
    localStorage.setItem('veilspire.progress.v1', JSON.stringify({
      level: 7, xp: 12, points: 2, ranks: { atk1: 3 },
    }));
    localStorage.setItem('veilspire.karma.v1', JSON.stringify({ virtue: 30 }));
    localStorage.setItem('veilspire.caches.v1', JSON.stringify(['northridge']));

    const progression = new Progression(fakePlayer());
    assert.equal(progression.level, 7);
    assert.equal(progression.rank('atk1'), 3);
    assert.equal(new Karma().virtue, 30);
    assert.deepEqual(readSection('caches'), ['northridge']);
    assert.equal(localStorage.getItem('veilspire.progress.v1'), null);
  });

  it('skips an old key it cannot read and keeps the rest', () => {
    localStorage.setItem('veilspire.gear.v1', '{oops');
    localStorage.setItem('veilspire.karma.v1', JSON.stringify({ virtue: 8 }));
    assert.equal(readSection('gear'), null);
    assert.equal(readSection('karma').virtue, 8);
  });

  it('keeps sections apart', () => {
    writeSection('one', { a: 1 });
    writeSection('two', { b: 2 });
    assert.deepEqual(readSection('one'), { a: 1 });
    assert.equal(readSection('three'), null);
  });

  it('starts fresh from a broken save but keeps a copy', () => {
    localStorage.setItem('veilspire.save.1', 'not json');
    assert.equal(new Progression(fakePlayer()).level, 1);
    assert.equal(localStorage.getItem('veilspire.save.1.broken'), 'not json');
  });

  it('plays on when storage refuses to write', () => {
    const real = localStorage.setItem;
    localStorage.setItem = () => { throw new Error('full'); };
    try {
      assert.equal(writeSection('one', 1), false);
    } finally {
      localStorage.setItem = real;
    }
  });
});

describe('Save slots', () => {
  beforeEach(() => {
    localStorage.clear();
    openSlot(1);
  });

  it('keeps three journeys apart', () => {
    new Progression(fakePlayer()).addXp(80, 'test');
    openSlot(2);
    assert.equal(new Progression(fakePlayer()).level, 1);
    new Inventory(fakePlayer()).addCrowns(500);
    openSlot(1);
    assert.equal(new Progression(fakePlayer()).level, 2);
    assert.equal(new Inventory(fakePlayer()).crowns, 60);
  });

  it('describes a slot without opening it', () => {
    openSlot(3);
    writeSection('progress', { level: 9 });
    writeSection('meta', { place: 'Mirefall', playTime: 3700, savedAt: 5 });
    openSlot(1);
    assert.deepEqual(slotInfo(3), {
      slot: 3, empty: false, level: 9, place: 'Mirefall', playTime: 3700, savedAt: 5,
    });
    assert.equal(slotInfo(2).empty, true);
    assert.equal(activeSlot(), 1);
  });

  it('erases one slot and leaves the others', () => {
    writeSection('progress', { level: 4 });
    openSlot(2);
    writeSection('progress', { level: 5 });
    eraseSlot(2);
    assert.equal(slotInfo(2).empty, true);
    assert.equal(slotInfo(1).level, 4);
  });

  it('puts an old save in the first slot only', () => {
    localStorage.setItem('veilspire.progress.v1', JSON.stringify({ level: 3 }));
    assert.equal(slotInfo(2).empty, true);
    assert.equal(slotInfo(1).level, 3);
  });

  it('does not bring an old save back after erasing it', () => {
    localStorage.setItem('veilspire.progress.v1', JSON.stringify({ level: 3 }));
    eraseSlot(1);
    assert.equal(slotInfo(1).empty, true);
  });

  it('refuses a slot that does not exist', () => {
    assert.equal(openSlot(9), false);
    assert.equal(activeSlot(), 1);
  });
});
