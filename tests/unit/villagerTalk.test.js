import '../setup-localstorage.js';
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { GEAR } from '../../src/systems/Equipment.js';
import { ITEMS } from '../../src/systems/Inventory.js';
import { DialogueRunner } from '../../src/systems/DialogueTree.js';
import { QuestLog } from '../../src/quests/QuestLog.js';
import { QUESTS } from '../../src/quests/quests.js';
import { KINDS } from '../../src/combat/kinds.js';
import { questsFrom, villagerTree } from '../../src/quests/villagerTalk.js';
import { MERCHANT, VILLAGERS } from '../../src/world/villagers.js';

const person = (id) => [MERCHANT, ...VILLAGERS].find((v) => v.id === id);

function setup() {
  const slots = {};
  const flags = {};
  const worldState = { flags, has: (f) => !!flags[f], set: (f) => { flags[f] = true; } };
  const quests = new QuestLog(QUESTS, {
    worldState,
    inventory: { count: (id) => slots[id] ?? 0, remove: (id, n) => { slots[id] -= n; } },
  });
  const runner = new DialogueRunner({ quests, worldState });
  const talkTo = (id, extra = {}) => {
    runner.start(villagerTree(person(id), { worldState, quests, ...extra }));
    return runner.visibleChoices(runner.tree.start).map((c) => c.label);
  };
  const say = (part) => {
    const choices = runner.visibleChoices(runner.tree[runner.nodeId]);
    const i = choices.findIndex((c) => c.label.includes(part));
    assert.ok(i >= 0, `nobody offered "${part}"`);
    runner.choose(i);
  };
  return { quests, slots, talkTo, say, runner };
}

describe('Talking to villagers', () => {
  beforeEach(() => localStorage.clear());

  it('takes a quest from the first word to the reward', () => {
    const { quests, slots, talkTo, say } = setup();
    talkTo('orla');
    say('worried');
    say('I will find it');
    assert.equal(quests.status('remedy'), 'active');
    assert.ok(talkTo('orla').some((label) => label.includes('A Cold Remedy')));
    slots.frostLeaf = 5;
    assert.match(talkTo('orla')[0], /Four leaves/);
    say('Four leaves');
    assert.equal(quests.status('remedy'), 'done');
    assert.equal(slots.frostLeaf, 1);
  });

  it('can turn work down', () => {
    const { quests, talkTo, say, runner } = setup();
    talkTo('orla');
    say('worried');
    say('Not today');
    assert.equal(runner.active, false);
    assert.equal(quests.status('remedy'), 'available');
  });

  it('carries a question from one brother to the other', () => {
    const { quests, talkTo, say } = setup();
    assert.ok(!talkTo('fenn').some((label) => label.includes('net')));
    talkTo('ivo');
    say('from down below');
    say('happen to be passing');
    talkTo('fenn');
    say('Who had the net');
    assert.equal(quests.status('brothers'), 'ready');
    talkTo('ivo');
    say('you had the net');
    assert.equal(quests.status('brothers'), 'done');
    const later = talkTo('fenn');
    assert.ok(later.includes('Has your brother been?'));
    assert.ok(!later.some((label) => label.includes('the net')));
  });

  it('sends you to the founders only once the guards and the walls are dealt with', () => {
    const { quests, talkTo } = setup();
    const asks = () => talkTo('aldith').some((label) => label.includes('behind the gate'));
    assert.ok(!asks());
    quests.finish('restless');
    assert.ok(!asks());
    quests.finish('wallwords');
    assert.ok(asks());
  });

  it('still lets Bramwell trade', () => {
    const { talkTo, say } = setup();
    let trading = false;
    talkTo('bramwell', { onTrade: () => { trading = true; } });
    say('wares');
    assert.equal(trading, true);
  });
});

describe('Quest data', () => {
  beforeEach(() => localStorage.clear());

  it('names real people, items and quests', () => {
    const ids = new Set(QUESTS.map((q) => q.id));
    assert.equal(ids.size, QUESTS.length);
    for (const quest of QUESTS) {
      assert.ok(quest.giver === 'maelis' || person(quest.giver), quest.id);
      assert.ok(quest.returnText && quest.summary, quest.id);
      for (const other of quest.after ?? []) assert.ok(ids.has(other), quest.id);
      for (const id of Object.keys(quest.reward.items ?? {})) assert.ok(ITEMS[id], quest.id);
      if (quest.reward.gear) assert.ok(GEAR[quest.reward.gear]?.found, quest.id);
      for (const goal of quest.goals) {
        assert.ok(goal.text, quest.id);
        if (goal.type === 'bring') assert.ok(ITEMS[goal.item], quest.id);
        if (goal.type === 'kill') assert.ok(KINDS[goal.what], quest.id);
      }
      if (quest.kind !== 'side') continue;
      for (const part of ['ask', 'offer', 'yes', 'accepted', 'waiting', 'report', 'thanks']) {
        assert.ok(quest.talk[part], `${quest.id} has no ${part}`);
      }
    }
  });

  it('never leaves a villager out of number keys', () => {
    const { quests } = setup();
    for (const v of [MERCHANT, ...VILLAGERS]) {
      const all = questsFrom(v.id, quests).length + v.topics.length + 2;
      assert.ok(all <= 9, v.id);
    }
  });
});
