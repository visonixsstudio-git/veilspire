import '../setup-localstorage.js';
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { Inventory } from '../../src/systems/Inventory.js';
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
