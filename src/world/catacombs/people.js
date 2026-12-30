import { GRAVEYARD } from './Graveyard.js';

// Who looks after the dead. The same shape as everybody else in villagers.js.

export const GRAVE_FOLK = [
  {
    id: 'aldith',
    fullName: 'Aldith',
    title: 'ALDITH, THE SEXTON',
    x: GRAVEYARD.x - 0.6, z: GRAVEYARD.z + 2.2, facing: 2.2,
    look: { robe: 0x3b3a35, trim: 0x7d8a5c, hair: 0x9a9a92, skin: 0xb07a58 },
    greeting: 'Mind the edges. Half of them are deeper than they look, and the other half are occupied.',
    topics: [
      {
        ask: 'What is under the mausoleum?',
        answer: 'Everybody. The founders first, then the scholars, then anyone who could pay. ' +
          'There is a stair behind the door. I go down on Tuesdays. I used to go down on Tuesdays.',
      },
      {
        ask: 'How do I fight something that is already dead?',
        answer: 'Knock it down, and then do not turn your back. Bones have time. Hit the heap ' +
          'before it sorts itself out, and it will not bother.',
      },
      {
        ask: 'The founders say something sleeps under the ring.',
        when: (ws) => ws.has('foundersRead'),
        answer: 'Then that is what they were so quiet about. Forty years I have swept over ' +
          'that. You had better tell somebody with a taller hat than mine.',
      },
    ],
  },
];
