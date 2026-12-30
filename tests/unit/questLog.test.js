import '../setup-localstorage.js';
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { QuestLog } from '../../src/quests/QuestLog.js';
import { QUESTS } from '../../src/quests/quests.js';
import { writeSection } from '../../src/systems/SaveStore.js';

const SAMPLE = [
  {
    id: 'hunt', title: 'Hunt', goals: [{ type: 'kill', what: 'wisp', count: 2 }],
    reward: { mana: 10 },
  },
  {
    id: 'watch', title: 'Watch', goals: [{ type: 'kill', what: 'wisp', count: 1, night: true }],
    reward: {},
  },
  {
    id: 'herbs', title: 'Herbs', after: ['hunt'],
    goals: [{ type: 'bring', item: 'frostLeaf', count: 2 }], reward: {},
  },
  {
    id: 'flight', title: 'Flight', reward: {},
    goals: [
      { type: 'visit', air: true, place: { x: 100, z: 0, r: 10 } },
      { type: 'flag', flag: 'bossFelled' },
    ],
  },
];

function setup(quests = SAMPLE) {
  const flags = {};
  const slots = {};
  const worldState = { flags, has: (f) => !!flags[f] };
  const inventory = {
    count: (id) => slots[id] ?? 0,
    remove: (id, n) => { slots[id] -= n; },
  };
  const log = new QuestLog(quests, { worldState, inventory });
  return { log, flags, slots };
}

const playerAt = (x, flying) => ({ position: { x, z: 0 }, flying });

describe('Quest log', () => {
  beforeEach(() => localStorage.clear());

  it('follows several quests at once', () => {
    const { log } = setup();
    log.accept('hunt');
    log.accept('watch');
    log.record('kill', 'wisp', { hour: 12 });
    assert.equal(log.goals('hunt')[0].have, 1);
    assert.equal(log.status('watch'), 'active');
    log.record('kill', 'wisp', { hour: 22 });
    assert.equal(log.status('hunt'), 'ready');
    assert.equal(log.status('watch'), 'ready');
  });

  it('offers a quest only after the ones before it', () => {
    const { log } = setup();
    assert.equal(log.status('herbs'), 'locked');
    assert.equal(log.accept('herbs'), false);
    log.finish('hunt');
    assert.equal(log.status('herbs'), 'available');
  });

  it('takes what it asked for and lets you change your mind', () => {
    const { log, slots } = setup();
    let ready = 0;
    log.onReady = () => { ready++; };
    log.finish('hunt');
    log.accept('herbs');
    slots.frostLeaf = 3;
    log.update(1, playerAt(0));
    assert.equal(log.status('herbs'), 'ready');
    slots.frostLeaf = 0;
    log.update(1, playerAt(0));
    assert.equal(log.status('herbs'), 'active');
    slots.frostLeaf = 3;
    log.update(1, playerAt(0));
    assert.equal(ready, 2);
    log.finish('herbs');
    assert.equal(slots.frostLeaf, 1);
  });

  it('notices places, from the broom when asked to', () => {
    const { log, flags } = setup();
    log.accept('flight');
    log.update(1, playerAt(100, false));
    assert.equal(log.goals('flight')[0].met, false);
    log.update(1, playerAt(100, true));
    assert.equal(log.goals('flight')[0].met, true);
    flags.bossFelled = true;
    assert.equal(log.status('flight'), 'ready');
  });

  it('tells about each step, then that it is ready', () => {
    const { log } = setup();
    const heard = [];
    log.onProgress = (quest, goal) => heard.push(`${quest.id} ${goal.have}`);
    log.onReady = (quest) => heard.push(`${quest.id} ready`);
    log.accept('hunt');
    log.record('kill', 'wisp');
    log.update(1, playerAt(0));
    log.record('kill', 'wisp');
    log.update(1, playerAt(0));
    assert.deepEqual(heard, ['hunt 1', 'hunt ready']);
  });

  it('counts what was found before anyone asked', () => {
    const caches = [{
      id: 'boxes', title: 'Boxes', goals: [{ type: 'find', what: 'cache', count: 3 }], reward: {},
    }];
    const log = new QuestLog(caches, {
      worldState: { flags: {}, has: () => false }, inventory: {}, found: { cache: () => 4 },
    });
    log.accept('boxes');
    assert.equal(log.status('boxes'), 'ready');
  });

  it('pays out once', () => {
    const { log } = setup();
    let paid = 0;
    log.onFinished = () => { paid++; };
    log.accept('hunt');
    assert.equal(log.finish('hunt'), true);
    assert.equal(log.finish('hunt'), false);
    assert.equal(paid, 1);
    assert.equal(log.manaEarned, 10);
  });

  it('remembers progress and what was being followed', () => {
    const first = setup().log;
    first.accept('hunt');
    first.accept('watch');
    first.record('kill', 'wisp');
    first.track('hunt');
    const second = setup().log;
    assert.equal(second.goals('hunt')[0].have, 1);
    assert.equal(second.tracked.id, 'hunt');
    second.finish('hunt');
    assert.equal(second.tracked.id, 'watch');
  });

  it('picks up a story begun before the log existed', () => {
    writeSection('quest', { state: 'active', kills: 3 });
    const flags = { questAccepted: true };
    const log = new QuestLog(QUESTS, {
      worldState: { flags, has: (f) => !!flags[f] }, inventory: { count: () => 0 },
    });
    assert.equal(log.goals('cull')[0].have, 3);
    flags.questDone = flags.ringQuest = flags.ringReported = true;
    const later = new QuestLog(QUESTS, {
      worldState: { flags, has: (f) => !!flags[f] }, inventory: { count: () => 0 },
    });
    assert.deepEqual(['cull', 'ring', 'warden'].map((id) => later.status(id)),
      ['done', 'done', 'active']);
  });
});
