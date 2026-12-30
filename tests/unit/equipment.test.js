import '../setup-localstorage.js';
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { Equipment } from '../../src/systems/Equipment.js';
import { Progression } from '../../src/systems/Progression.js';

function setup() {
  const player = { health: 100, maxHealth: 100, mods: {} };
  const progression = new Progression(player);
  const equipment = new Equipment(player);
  progression.equipment = equipment;
  equipment.onEquip = () => progression.apply();
  progression.apply();
  return { player, equipment };
}

describe('Equipment', () => {
  beforeEach(() => localStorage.clear());

  it('works from the moment it is put on, and stops when it is taken off', () => {
    const { player, equipment } = setup();
    assert.ok(equipment.buy('wandYew', { crowns: 500 }));
    assert.equal(player.mods.boltDamage, 1.35);
    equipment.equip('wandAsh');
    assert.equal(player.mods.boltDamage, 1);
  });

  it('cannot be worn before it is owned', () => {
    const { player, equipment } = setup();
    assert.equal(equipment.equip('wandHollow'), false);
    assert.equal(player.mods.boltDamage, 1);
    assert.ok(equipment.grant('wandHollow'));
    assert.equal(equipment.grant('wandHollow'), false);
    assert.ok(equipment.equip('wandHollow'));
    assert.equal(player.mods.boltDamage, 1.75);
  });
});
