import { RUINS } from '../world/Settlements.js';
import { BOSS_ARENA } from '../combat/Boss.js';
import { MIREFALL_QUESTS } from './mirefallQuests.js';
import { ACADEMY_QUESTS } from './academyQuests.js';
import { FROSTPEAK_QUESTS } from './frostpeakQuests.js';
import { CATACOMB_QUESTS } from './catacombQuests.js';

// Every quest in the valley, as plain data. QuestLog keeps score, and whoever
// `giver` names hands the quest out and takes the report at the end.
//
// Goals, all of which must be met:
//   kill   what: any kind listed in combat/kinds.js, count, night: only counts after dark
//   clear  what: camp, count — camps of the Hollow with nobody left in them
//   find   what: shard | cache | cairn | carving, count — anything found before counts as well
//   bring  item, count — handed over when the quest is finished
//   visit  place: { name, x, z, r }, air: must be on the broom
//   flag   flag — something WorldState remembers, with a place to point at
//
// `after` lists quests that must be finished before this one is offered.
// Rewards are crowns, xp, virtue, mana, items and one piece of gear.

export const QUESTS = [
  {
    id: 'cull',
    kind: 'main',
    title: 'Cull the Corruption',
    giver: 'maelis',
    summary: 'Corrupted wisps gather at the forest’s edge, remnants of something older than ' +
      'the academy. Professor Maelis wants their number thinned.',
    goals: [{ type: 'kill', what: 'wisp', count: 5, text: 'Slay corrupted wisps' }],
    reward: { crowns: 120, xp: 150, virtue: 18, mana: 25 },
    offerText: 'Meet Professor Maelis',
    returnText: 'Return to Professor Maelis',
  },
  {
    id: 'ring',
    kind: 'main',
    title: 'The Sunken Ring',
    giver: 'maelis',
    after: ['cull'],
    summary: 'West of the old treeline stands a ring of stones the maps refuse to name. ' +
      'Something beneath it has begun to stir. Four braziers wait for fire.',
    goals: [{
      type: 'flag', flag: 'ringAwakened', text: 'Awaken the Sunken Ring',
      place: { x: RUINS.x, z: RUINS.z },
    }],
    // What the professor pays depends on how honestly you answer
    reward: { virtue: 18 },
    offerText: 'Ask about the old ring',
    returnText: 'Report the awakened ring',
  },
  {
    id: 'warden',
    kind: 'main',
    title: 'The Hollow Warden',
    giver: 'maelis',
    after: ['ring'],
    summary: 'Waking the ring woke its keeper too. The Warden walks the deep wood, and it ' +
      'will not stop at the trees.',
    goals: [{
      type: 'flag', flag: 'bossFelled', text: 'Face the Hollow Warden',
      place: { x: BOSS_ARENA.x, z: BOSS_ARENA.z },
    }],
    reward: { crowns: 400, xp: 300, virtue: 18 },
    returnText: 'Report the Warden’s fall',
  },
  ...MIREFALL_QUESTS,
  ...ACADEMY_QUESTS,
  ...FROSTPEAK_QUESTS,
  ...CATACOMB_QUESTS,
];
