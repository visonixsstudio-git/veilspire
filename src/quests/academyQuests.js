import { CASTLE_PLATEAU } from '../world/Terrain.js';
import { RUINS, VILLAGE } from '../world/Settlements.js';

// Work from the people who keep the academy standing and lit. See
// mirefallQuests.js for what the parts of `talk` are.

export const ACADEMY_QUESTS = [
  {
    id: 'stones',
    kind: 'side',
    title: 'Break the Stones',
    giver: 'hesk',
    summary: 'Golems have walked out of the deep woods, and wisps gather behind them like ' +
      'soldiers behind a wall. Hesk wants the wall gone.',
    goals: [{ type: 'kill', what: 'golem', count: 2, text: 'Bring down stone golems' }],
    reward: { crowns: 150, xp: 160, virtue: 8 },
    returnText: 'Report to Hesk at the gate',
    gossip: 'The golems are gravel. We are using some of it on the path.',
    talk: {
      ask: 'Any trouble from the stone ones?',
      offer: 'Two of them close enough to count the cracks in. One I would leave to its own ' +
        'business. Two is a siege with bad manners. I cannot leave the gate. You can.',
      yes: 'Two golems. I will see to it.',
      accepted: 'They swing slow and they mean it. When the fist goes up, be elsewhere. ' +
        'Freezing them helps. Running helps more.',
      waiting: 'I can still hear them. Like a cellar being moved.',
      report: 'They are gravel now.',
      thanks: 'I felt the second one go down through my boots. Fine work. That is a warden’s ' +
        'wage, and a warden’s nod, which is rarer.',
    },
  },
  {
    id: 'nightwatch',
    kind: 'side',
    title: 'The Night Watch',
    giver: 'hesk',
    after: ['stones'],
    summary: 'The wisps are bolder in the dark, and Hesk has not slept in four days. Thin ' +
      'them between dusk and dawn so that the old warden can close both eyes.',
    goals: [{
      type: 'kill', what: 'wisp', count: 4, night: true, text: 'Slay wisps after dark',
    }],
    reward: { crowns: 170, xp: 190, virtue: 10 },
    returnText: 'Relieve Hesk at the gate',
    gossip: 'Hesk slept a whole night. Nobody knew what to do.',
    talk: {
      ask: 'What comes to the gate after dark?',
      offer: 'Wisps. By day they skulk. By night they come right up and look at me. Four ' +
        'nights now. I have started giving them names, and that is no way for a warden to go.',
      yes: 'Sleep. I will take the watch.',
      accepted: 'After seven, before five. In daylight they scatter, and it does no good. ' +
        'If one of them answers to Margery, be quick about it.',
      waiting: 'Not yet? Then I am still awake. This is me, being awake.',
      report: 'It will be a quiet night.',
      thanks: 'Quiet. Listen to that. Nothing at all. Take this before I fall over — and if ' +
        'anyone asks, I was inspecting the ground.',
    },
  },
  {
    id: 'lamps',
    kind: 'side',
    title: 'Light in the Glass',
    giver: 'tobin',
    summary: 'Tobin’s newest lamps burn on aether, and he has run out of it. Shards lie all ' +
      'over the valley for anyone who will climb, swim or fly to them.',
    goals: [{ type: 'find', what: 'shard', count: 5, text: 'Find aether shards' }],
    reward: { crowns: 100, xp: 150, virtue: 5, mana: 10 },
    returnText: 'Take word of the shards to Tobin',
    gossip: 'Have you seen Tobin’s new lamps? They hum.',
    talk: {
      ask: 'Why all the empty lamps?',
      offer: 'Because I am a genius with no aether. Five shards would light this whole ' +
        'court. You need not even give them up. Hold them near the glass and it learns.',
      yes: 'I will bring you shards.',
      accepted: 'They glow, they hum, and they are always somewhere inconvenient. If you ' +
        'think “surely not up there”, look up there.',
      waiting: 'Any shards? I have been polishing the same lamp since you left. It is very ' +
        'clean, and very dark.',
      report: 'Five shards. Fetch your glass.',
      thanks: 'Closer — closer — there! Did you feel that? It took a little and gave a ' +
        'little back. You will find you carry more than you did.',
    },
  },
  {
    id: 'round',
    kind: 'side',
    title: 'The Lamplighter’s Round',
    giver: 'tobin',
    after: ['lamps'],
    summary: 'Tobin wants to know whether his lamps can be seen from the air. Fly over the ' +
      'academy, Mirefall and the Sunken Ring, and tell him what you saw.',
    goals: [
      {
        type: 'visit', air: true, text: 'Fly over the academy',
        place: { x: CASTLE_PLATEAU.x, z: CASTLE_PLATEAU.z, r: 40 },
      },
      {
        type: 'visit', air: true, text: 'Fly over Mirefall',
        place: { x: VILLAGE.x, z: VILLAGE.z, r: 30 },
      },
      {
        type: 'visit', air: true, text: 'Fly over the Sunken Ring',
        place: { x: RUINS.x, z: RUINS.z, r: 30 },
      },
    ],
    reward: { crowns: 130, xp: 200, virtue: 6, items: { manaPotion: 1, aetherDust: 2 } },
    returnText: 'Tell Tobin how his lamps look from above',
    gossip: 'Tobin says you can see his lamps from the sky. He says it often.',
    talk: {
      ask: 'Are the lamps lit now?',
      offer: 'Every one! But are they any good? From here I can see six and a wall. Someone ' +
        'ought to look from above, all the way round: here, the village, the old stones.',
      yes: 'I have a broom. Say no more.',
      accepted: 'Stay on it the whole way, mind. From the ground a lamp is only a lamp.',
      waiting: 'Have you been all the way round? Did they twinkle? No — do not tell me until ' +
        'you are done.',
      report: 'Every one of them, all the way out to the stones.',
      thanks: 'All the way out to … oh. Oh, that is a long way for a small light to go. Thank ' +
        'you. I am going to sit down and be insufferable about this.',
    },
  },
  {
    id: 'fires',
    kind: 'side',
    title: 'Put Out the Fires',
    giver: 'hesk',
    after: ['nightwatch'],
    summary: 'The Hollow have stopped wandering and started settling. Hesk can see their fires ' +
      'from the wall, and wants to see fewer of them.',
    goals: [{ type: 'clear', what: 'camp', count: 3, text: 'Clear camps and nests of the Hollow' }],
    reward: { crowns: 280, xp: 320, virtue: 14, items: { healPotion: 1, aetherDust: 2 } },
    returnText: 'Tell Hesk what is left of the camps',
    gossip: 'Hesk counted the fires from the wall last night. It did not take long.',
    talk: {
      ask: 'What are you counting?',
      offer: 'Fires. There were none in spring. Things that wander I can wait out, but these ' +
        'have put up stakes. You do not put up stakes unless you mean to stay. Three camps ' +
        'gone would make them think again.',
      yes: 'Three camps. Leave them to me.',
      accepted: 'Wake one and you have woken them all, so pick your ground first. The shield ' +
        'comes at you, the bows stay back, and the one with the staff undoes your work. You ' +
        'choose the order. Choose well.',
      waiting: 'I am still counting more than I would like.',
      report: 'Three fires fewer.',
      thanks: 'I watched the last one go out. Nineteen winters on this gate, and I have never ' +
        'enjoyed the dark so much. This is from the whole watch, which is me.',
    },
  },
];
