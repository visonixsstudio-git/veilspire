import '../setup-localstorage.js';
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { Autosave, placeName } from '../../src/systems/Autosave.js';
import { readSection } from '../../src/systems/SaveStore.js';

const LANDMARKS = [{ name: 'Mirefall', x: 100, z: 100 }];

function vector(x, y, z) {
  return {
    x, y, z,
    set(a, b, c) { this.x = a; this.y = b; this.z = c; },
  };
}

function setup() {
  const player = {
    position: vector(0, 5, 0),
    velocity: vector(0, 0, 0),
    facing: 0,
    health: 100, maxHealth: 100, mana: 100, maxMana: 100,
    grounded: true, flying: false, swimming: false, climbing: false,
  };
  const sky = { timeOfDay: 15 };
  const autosave = new Autosave({ player, sky, landmarks: LANDMARKS });
  autosave.start();
  return { player, sky, autosave };
}

describe('Autosave', () => {
  beforeEach(() => localStorage.clear());

  it('puts the player back where they were', () => {
    const before = setup();
    before.player.position.set(90, 7, 110);
    before.player.health = 40;
    before.sky.timeOfDay = 21;
    before.autosave.update(31);

    const after = setup();
    assert.equal(after.autosave.restore(), true);
    assert.equal(after.player.position.x, 90);
    assert.equal(after.player.health, 40);
    assert.equal(after.sky.timeOfDay, 21);
    assert.equal(after.autosave.playTime, 31);
    assert.equal(readSection('meta').place, 'Mirefall');
  });

  it('remembers the last footing rather than a spot in the air', () => {
    const { player, autosave } = setup();
    player.position.set(10, 5, 10);
    autosave.update(0.1);
    player.flying = true;
    player.grounded = false;
    player.position.set(60, 80, 60);
    autosave.update(0.1);
    autosave.save();
    assert.deepEqual(
      [readSection('player').x, readSection('player').y], [10, 5],
    );
  });

  it('saves soon after an important moment and says so once', () => {
    const { autosave } = setup();
    let shown = 0;
    autosave.onSaved = () => { shown++; };
    autosave.mark();
    autosave.mark();
    autosave.update(0.02);
    autosave.update(0.02);
    assert.equal(shown, 1);
    assert.ok(readSection('player'));
  });

  it('writes nothing before the game starts', () => {
    const { autosave } = setup();
    autosave.running = false;
    autosave.mark();
    autosave.update(60);
    assert.equal(autosave.save(), false);
    assert.equal(readSection('player'), null);
  });

  it('starts a new game at the gate', () => {
    const { player, autosave } = setup();
    assert.equal(autosave.restore(), false);
    assert.equal(player.position.y, 5);
  });

  it('names the nearest landmark', () => {
    assert.equal(placeName(110, 95, LANDMARKS), 'Mirefall');
    assert.equal(placeName(-200, 0, LANDMARKS), 'Out in the valley');
    const small = [...LANDMARKS, { name: 'The Well', x: 120, z: 100, near: 5 }];
    assert.equal(placeName(118, 100, small), 'The Well');
    assert.equal(placeName(112, 100, small), 'Mirefall');
  });
});
