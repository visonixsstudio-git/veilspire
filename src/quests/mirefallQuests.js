import { LAKE } from '../world/Terrain.js';
import { CAVERN } from '../world/Cavern.js';
import { RUINS } from '../world/Settlements.js';

// Work from the village and the lake shore.
//
// `talk` is what is said about a quest: how you ask for it, how it is offered
// and accepted, what they say while they wait, and how it ends.

export const MIREFALL_QUESTS = [
  {
    id: 'stall',
    kind: 'side',
    title: 'Embers for the Stall',
    giver: 'bramwell',
    summary: 'Bramwell’s fingers are going blue and so is his trade. Ember Caps grow in the ' +
      'meadow and along the forest’s edge, and wisps drop them too.',
    goals: [{ type: 'bring', item: 'emberCap', count: 3, text: 'Gather Ember Caps' }],
    reward: { crowns: 95, xp: 70, virtue: 5, items: { healPotion: 1 } },
    returnText: 'Bring the Ember Caps to Bramwell',
    gossip: 'Bramwell has feeling in his fingers again. His prices have noticed.',
    talk: {
      ask: 'You look cold.',
      offer: 'Cold? I sold a man his own gloves this morning because I could not feel which ' +
        'pair was mine. Three Ember Caps under the counter would see me through to spring.',
      yes: 'Three Ember Caps. Easily done.',
      accepted: 'Bless you. The meadow has them, if the wisps have left any. If you buy them ' +
        'from me I will know, and I will still charge you.',
      waiting: 'Any caps yet? I have started talking to the soup to keep warm.',
      report: 'Three Ember Caps, still smouldering.',
      thanks: 'Oh, that is the stuff. I can feel my thumbs. Here, and take a draught as well — ' +
        'it was going to freeze anyway.',
    },
  },
  {
    id: 'consignments',
    kind: 'side',
    title: 'Lost Consignments',
    giver: 'bramwell',
    after: ['stall'],
    summary: 'Three carriers left Bramwell’s goods around the valley rather than carry them ' +
      'past the wisps. He wants to know the caches are found, not what was in them.',
    goals: [{ type: 'find', what: 'cache', count: 3, text: 'Open hidden caches' }],
    reward: { crowns: 180, xp: 120, virtue: 6 },
    returnText: 'Tell Bramwell what became of his goods',
    gossip: 'Someone found the lost caches. The carriers are pretending they are pleased.',
    talk: {
      ask: 'Business still slow?',
      offer: 'Slow? Half my stock is sitting in boxes out in the wild, because three grown ' +
        'carriers met one small wisp. Find the caches. Keep what is in them. I only want ' +
        'to stop lying awake.',
      yes: 'I will find your boxes.',
      accepted: 'Look where a frightened man would put something down: behind walls, under ' +
        'trees, anywhere but the road.',
      waiting: 'I dreamt of a strongbox last night. It was disappointed in me.',
      report: 'Three caches, all opened.',
      thanks: 'Then it is a loss, and a loss I can write down. You have no idea how restful ' +
        'that is. Take a finder’s share.',
    },
  },
  {
    id: 'remedy',
    kind: 'side',
    title: 'A Cold Remedy',
    giver: 'orla',
    summary: 'Fever has come to Mirefall. Orla can break it with Frost Leaf, which grows by ' +
      'the lake and in the shade of the northern woods.',
    goals: [{ type: 'bring', item: 'frostLeaf', count: 4, text: 'Gather Frost Leaves' }],
    reward: { crowns: 60, xp: 110, virtue: 12, items: { manaPotion: 2 } },
    returnText: 'Bring the Frost Leaves to Orla',
    gossip: 'The fever in Mirefall broke. That was you, wasn’t it?',
    talk: {
      ask: 'You look worried.',
      offer: 'Two children with fever, and one old man who says he is fine, which is how I ' +
        'know he is not. I need Frost Leaf. Four would do. I cannot leave them to look.',
      yes: 'I will find it. Stay with them.',
      accepted: 'By the lake, where the ground stays wet. Pick them whole. And quickly, ' +
        'please.',
      waiting: 'The fever has not turned. Nor have I sat down. Have you found any?',
      report: 'Four leaves, whole, as you asked.',
      thanks: 'Good. Good. Let me crush these before I thank you properly. There — take these ' +
        'draughts. If you ever say you are fine, I will know.',
    },
  },
  {
    id: 'lakekeeps',
    kind: 'side',
    title: 'What the Lake Keeps',
    giver: 'fenn',
    summary: 'Old Fenn’s knees no longer carry him past the dock. He wants someone to stand ' +
      'in three places he remembers, and tell him whether they are still there.',
    goals: [
      {
        type: 'visit', text: 'Stand on the far shore of the lake',
        place: { x: LAKE.x + 70, z: LAKE.z - 65, r: 16 },
      },
      {
        type: 'visit', text: 'Look into the Crystal Cavern',
        place: { x: CAVERN.x, z: CAVERN.z, r: 34 },
      },
      {
        type: 'visit', text: 'Walk among the ring stones',
        place: { x: RUINS.x, z: RUINS.z, r: 16 },
      },
    ],
    reward: { crowns: 110, xp: 160, virtue: 8, items: { aetherDust: 1 } },
    returnText: 'Tell Old Fenn what you saw',
    gossip: 'Old Fenn was telling everyone about the far shore. As if he had just been.',
    talk: {
      ask: 'You keep looking across the water.',
      offer: 'I walked all of it once. The far shore, the shining cave, the stones out west. ' +
        'Knees will not have it now. If someone stood there for me, and told me it was still ' +
        'there, I think that would do.',
      yes: 'I will go and look for you.',
      accepted: 'No hurry. They waited for me well enough. Stand a moment in each. That is ' +
        'the part people leave out.',
      waiting: 'Do not tell me yet. Tell me when you have seen all three.',
      report: 'They are all still there, Fenn.',
      thanks: 'Are they. … Are they, now. Well. Then I have not been making it up. This was ' +
        'in the second boot. You have it.',
    },
  },
  {
    id: 'bitten',
    kind: 'side',
    title: 'Something in the Long Grass',
    giver: 'orla',
    after: ['remedy'],
    summary: 'Orla has bandaged five ankles this week, all bitten by the same small teeth. ' +
      'Gnawlings are nesting in the meadow and the western copse.',
    goals: [{ type: 'kill', what: 'gnawling', count: 8, text: 'Bring down gnawlings' }],
    reward: { crowns: 110, xp: 140, virtue: 9, items: { healPotion: 2 } },
    returnText: 'Tell Orla the grass is safer',
    gossip: 'You can cross the meadow in short socks again. Nobody has, but you can.',
    talk: {
      ask: 'Another patient?',
      offer: 'The fifth this week, and every one bitten at the ankle. Something is nesting ' +
        'in the long grass. I can keep bandaging, or somebody can go and ask it to stop.',
      yes: 'I will ask it firmly.',
      accepted: 'They go round behind you, all of the bitten say so. Keep turning. And wear ' +
        'proper boots.',
      waiting: 'Two more since you left. One of them had gone to look for the others.',
      report: 'Eight fewer sets of teeth.',
      thanks: 'Then I might get to the end of a cup of tea. Let me see your ankles. Hm. Take ' +
        'these anyway.',
    },
  },
  {
    id: 'shorelights',
    kind: 'side',
    title: 'Lights on the Shore',
    giver: 'fenn',
    after: ['lakekeeps'],
    summary: 'Old Fenn has seen green lights moving among the trees at night. They belong to ' +
      'the menders, who keep the rest of the Hollow on their feet.',
    goals: [{ type: 'kill', what: 'mender', count: 2, text: 'Bring down Hollow menders' }],
    reward: { crowns: 160, xp: 190, virtue: 10, items: { manaPotion: 1, aetherDust: 1 } },
    returnText: 'Tell Old Fenn the lights are out',
    gossip: 'Old Fenn says the shore is properly dark again. He sounded pleased about it.',
    talk: {
      ask: 'Seen anything new out there?',
      offer: 'Green lights, down the shore. I took them for fishermen until one of them put ' +
        'its hand on a broken thing and the broken thing got up. I should not like that to ' +
        'become usual.',
      yes: 'I will put the lights out.',
      accepted: 'See to the one with the staff before anybody else, or you will be there all ' +
        'night. My father said that about geese, but it holds.',
      waiting: 'Still green out there. I counted.',
      report: 'It is dark on the shore, Fenn.',
      thanks: 'Dark. Good. A lake ought to be dark at night, it is most of the point of one. ' +
        'Here. It was in with the hooks.',
    },
  },
];
