// People with a name and a place of their own. Unlike the students they keep to
// one spot, so you can find them again.
//
// Each has a greeting and a few things to talk about; `when` can hold a topic
// back until something has happened, given what WorldState remembers and how the
// quests stand. Once a topic with `sets` is heard, WorldState remembers that too.

import { MOUNTAIN_FOLK } from './frostpeak/people.js';
import { GRAVE_FOLK } from './catacombs/people.js';

// Bramwell has his stall already; this is only what he has to say
export const MERCHANT = {
  id: 'bramwell',
  fullName: 'Bramwell',
  title: 'BRAMWELL',
  greeting: 'Welcome, welcome. Everything on the table is for sale. The table, less so.',
  topics: [],
};

export const VILLAGERS = [
  {
    id: 'hesk',
    fullName: 'Hesk',
    title: 'HESK, THE GATE WARDEN',
    x: -2, z: -52, facing: 0.2,
    look: { robe: 0x3a3f46, trim: 0x8a2f2a, hair: 0x5a5a5a, skin: 0xc98f6f },
    greeting: 'Hold there. Ah, one of ours. You would be amazed what tries the gate in a borrowed robe.',
    topics: [
      {
        ask: 'How long have you kept the gate?',
        answer: 'Nineteen winters. The gate has kept me about as well as I have kept it. ' +
          'The knees went first.',
      },
      {
        ask: 'What should I watch for out there?',
        answer: 'Wisps are cowards. They hide behind the stone ones when they can. Break the ' +
          'golem and the rest forget what they were being brave about.',
      },
      {
        ask: 'Did you feel the Warden fall?',
        when: (ws) => ws.has('bossFelled'),
        answer: 'Every hinge on this gate sang at once. I oiled them that same morning, so I ' +
          'knew it was not the hinges.',
      },
    ],
  },
  {
    id: 'tobin',
    fullName: 'Tobin',
    title: 'TOBIN, THE LAMPWRIGHT',
    x: 10, z: -92, facing: 0.4,
    look: { robe: 0x6a4a1e, trim: 0xf0ca78, hair: 0x8a3a1c, skin: 0xe8c0a0 },
    greeting: 'Mind the glass. No, the other glass. I am between shelves at the moment.',
    topics: [
      {
        ask: 'You make the lamps?',
        answer: 'I make them, light them, and apologise for them. Oil smokes and candles drip. ' +
          'Aether, now — aether just remembers being bright.',
      },
      {
        ask: 'What is it like, living up here?',
        answer: 'Draughty. But from the high windows you can watch weather arrive an hour ' +
          'before it does. Nobody down there believes me.',
      },
    ],
  },
  {
    id: 'orla',
    fullName: 'Orla',
    title: 'ORLA, THE HERBALIST',
    x: 153, z: 239, facing: 1.6,
    look: { robe: 0x3f5a34, trim: 0xd8d0b0, hair: 0xb8b0a0, skin: 0x8a6248 },
    greeting: 'If you are bleeding, sit. If you are not, stand where I can see you are not lying.',
    topics: [
      {
        ask: 'Can you teach me about herbs?',
        answer: 'Ember Cap for what is failing, Frost Leaf for what is burning. Brew them the ' +
          'other way round and you will only do it once.',
      },
      {
        ask: 'Is Mirefall always this quiet?',
        answer: 'It is quiet the way a held breath is quiet. We used to have songs on the green. ' +
          'Then the wisps came down to listen.',
      },
      {
        ask: 'Is it better now, with the wisps thinned?',
        when: (ws) => ws.has('questDone'),
        answer: 'Someone was humming by the well last night. Badly. I nearly wept.',
      },
    ],
  },
  {
    id: 'fenn',
    fullName: 'Old Fenn',
    title: 'OLD FENN',
    x: 153, z: 215, facing: Math.PI,
    look: { robe: 0x2f4a5a, trim: 0x9ab0b8, hair: 0xd8d8d8, skin: 0xd9a988 },
    greeting: 'Shh. You will wake the fish. They are the only ones round here who sleep properly.',
    topics: [
      {
        ask: 'Catching anything?',
        answer: 'Caught a boot in spring. Caught the other in autumn. Good boots. The lake is ' +
          'honest, only slow.',
      },
      {
        ask: 'What is on the far side of the lake?',
        answer: 'More lake, for a while. Then the crags, and things put away in the crags by ' +
          'people who meant to come back.',
      },
      {
        ask: 'The old ring is awake.',
        when: (ws) => ws.has('ringAwakened'),
        answer: 'I saw the light on the water. My grandmother said four fires would do it. She ' +
          'also said never to be the one who did.',
      },
      {
        ask: 'Who had the net, the day of the pike?',
        when: (ws, quests) => quests.status('brothers') === 'active',
        sets: 'fennAnswered',
        answer: 'He sent you. … He had the net. Of course he had the net, he was always the ' +
          'better hand with one. I only ever wanted him to come down here and say so. Tell him ' +
          'there is room on the dock.',
      },
      {
        ask: 'Has your brother been?',
        when: (ws, quests) => quests.isDone('brothers'),
        answer: 'He came. He sat there, I sat here. We did not say anything, and we did not say ' +
          'it for hours. It was the best day’s fishing I have had in thirty years.',
      },
    ],
  },
  ...GRAVE_FOLK,
  ...MOUNTAIN_FOLK,
];
