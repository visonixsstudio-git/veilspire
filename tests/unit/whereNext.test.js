import '../setup-localstorage.js';
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { QuestLog } from '../../src/quests/QuestLog.js';
import { QUESTS } from '../../src/quests/quests.js';
import { whereNext } from '../../src/quests/whereNext.js';

const HERE = { x: 0, z: 0 };
const professor = { fullName: 'Professor Maelis', position: { x: 5, z: -60 } };
const npcs = { person: (id) => (id === 'maelis' ? professor : null) };

function setup() {
  const flags = {};
  const quests = new QuestLog(QUESTS, {
    worldState: { flags, has: (f) => !!flags[f] },
    inventory: { count: () => 0, remove() {} },
  });
  const world = {
    enemies: {
      enemies: [
        { kind: 'wisp', position: { x: 50, z: 0 } },
        { kind: 'wisp', position: { x: 9, z: 0 }, dead: true },
        { kind: 'wisp', position: { x: 20, z: 0 } },
        { kind: 'golem', position: { x: 3, z: 0 } },
      ],
    },
  };
  return { quests, flags, world };
}

describe('Where to go next', () => {
  beforeEach(() => localStorage.clear());

  it('starts at the professor', () => {
    const { quests, world } = setup();
    const next = whereNext(quests, npcs, world, HERE);
    assert.equal(next.label, 'Meet Professor Maelis');
    assert.equal(next.at, professor.position);
  });

  it('points at the nearest cairn that is still cold', () => {
    const { quests, world } = setup();
    world.cairns = {
      all: [
        { lit: true, position: { x: 4, z: 0 } },
        { lit: false, position: { x: 90, z: 0 } },
        { lit: false, position: { x: 30, z: 0 } },
      ],
    };
    quests.accept('firstfires');
    assert.equal(whereNext(quests, npcs, world, HERE).at.x, 30);
  });

  it('points at the nearest living enemy of the right kind', () => {
    const { quests, world } = setup();
    quests.accept('cull');
    assert.equal(whereNext(quests, npcs, world, HERE).at.x, 20);
    world.enemies.enemies = [];
    const next = whereNext(quests, npcs, world, HERE);
    assert.equal(next.at, null);
    assert.match(next.label, /0\/5/);
  });

  it('points at the nearest camp that is still lived in', () => {
    const { quests, world } = setup();
    for (const id of ['stones', 'nightwatch']) quests.finish(id);
    quests.accept('fires');
    quests.track('fires');
    world.enemies.camps = [
      { position: { x: 10, z: 0 }, cleared: true },
      { position: { x: 90, z: 0 }, cleared: false },
      { position: { x: 40, z: 0 }, cleared: false },
    ];
    assert.equal(whereNext(quests, npcs, world, HERE).at.x, 40);
  });

  it('leads back when the work is done, and stops when the story does', () => {
    const { quests, world } = setup();
    quests.accept('cull');
    for (let i = 0; i < 5; i++) quests.record('kill', 'wisp');
    assert.equal(whereNext(quests, npcs, world, HERE).label, 'Return to Professor Maelis');
    for (const id of ['cull', 'ring', 'warden']) quests.finish(id);
    assert.equal(whereNext(quests, npcs, world, HERE), null);
  });
});
