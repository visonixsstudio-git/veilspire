import { HIGHREST, TARN } from './mountain.js';

// Who lives on Frostpeak. The same shape as everybody else in villagers.js.

export const MOUNTAIN_FOLK = [
  {
    id: 'marit',
    fullName: 'Marit',
    title: 'MARIT, KEEPER OF HIGHREST',
    x: HIGHREST.x + 13.6, z: HIGHREST.z + 2.2, facing: -1.9,
    look: { robe: 0x6b2f2a, trim: 0xe0d6c0, hair: 0xb8683a, skin: 0xe0b090 },
    greeting: 'In, in, and leave the weather where it is. Boots by the fire. No, nearer than that.',
    topics: [
      {
        ask: 'What is this place?',
        answer: 'Highrest. As high as anyone sensible goes, and where the others get carried ' +
          'back to. There is a fire, a bed and soup. The soup is mostly fire.',
      },
      {
        ask: 'How do you live in this cold?',
        answer: 'By not standing in it. When you hear the wind get up, you have as long as it ' +
          'takes to say so. Be next to something burning before it arrives.',
      },
      {
        ask: 'The Last Cairn is burning.',
        when: (ws) => ws.has('summitLit'),
        answer: 'I went out in my socks to look. My mother told me about that light. I had ' +
          'always thought she was being kind.',
      },
    ],
  },
  {
    id: 'joss',
    fullName: 'Joss',
    title: 'JOSS, THE GUIDE',
    x: HIGHREST.x - 6, z: HIGHREST.z + 9, facing: -1.1,
    look: { robe: 0x2f4d58, trim: 0xc0392f, hair: 0x1c1c1c, skin: 0x8a6248 },
    greeting: 'You came up the trail, so you can follow a flag. That puts you ahead of most.',
    topics: [
      {
        ask: 'What are the flags for?',
        answer: 'For when you cannot see your own feet. Find one, keep a hand on it, and wait ' +
          'until you can see the next. People die of being in a hurry up here.',
      },
      {
        ask: 'Who built the cairns?',
        answer: 'Whoever climbed before us. You bring one stone up and leave it. Fire you have ' +
          'to bring as well, and mine keeps going out. Yours looks as if it would not.',
      },
      {
        ask: 'What hunts on the mountain?',
        answer: 'Hounds, or what the cold left of them. They go for whatever is running. So ' +
          'naturally, everybody runs.',
      },
    ],
  },
  {
    id: 'ivo',
    fullName: 'Ivo',
    title: 'IVO, WHO FISHES THE ICE',
    x: TARN.x + 13, z: TARN.z + 14, facing: -2.4,
    look: { robe: 0x39424f, trim: 0x9ab0b8, hair: 0xe4e4e4, skin: 0xd9a988 },
    greeting: 'Mind the ice. It minds you. And if you have come from my brother, I am not in.',
    topics: [
      {
        ask: 'Your brother?',
        answer: 'Fenn. He has the lake and I have the tarn. We agreed it was better for the ' +
          'fish. That was thirty years ago, and I believe we are both still thinking about it.',
      },
      {
        ask: 'Is anything alive under there?',
        answer: 'Something takes the bait. It has never once taken the hook. I have come to ' +
          'respect that a great deal.',
      },
      {
        ask: 'How do you walk on it?',
        answer: 'You do not walk. You make a suggestion and then you see how it turns out. ' +
          'Think about stopping well before you want to.',
      },
    ],
  },
];
