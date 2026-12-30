import { ringSpot } from './tactics.js';
import { SHELVES } from '../world/frostpeak/mountain.js';
import { inRoom } from '../world/catacombs/plan.js';

// Where the Hollow have settled, as plain data. A camp fights as one, and fills
// again only after everyone in it has fallen and it has stood empty a while.
//
//   keepers  [kind, x, z] measured from the middle of the camp
//   purse    crowns for clearing it, on top of what its keepers carried
//   fire     what burns in the middle; nests have none
//   buried   down in the catacombs, where there are already furnishings
//   rime     made of ice and bones instead of brambles, for up on Frostpeak

// A pack asleep in a ring
const nest = (count, kind = 'gnawling') => Array.from({ length: count }, (_, i) => {
  const spot = ringSpot({ x: 0, z: 0 }, 3.2, i, count);
  return [kind, spot.x, spot.z];
});

export const CAMPS = [
  {
    id: 'meadow', name: 'The Meadow Nest', x: 14, z: 108,
    keepers: nest(6), purse: 25, xp: 30,
  },
  {
    id: 'west', name: 'The Toll', x: -138, z: -34, fire: 0xffb04a,
    keepers: [['shield', 0, 7], ['archer', -6, -3], ['archer', 6, -4]],
    purse: 60, xp: 70,
  },
  {
    id: 'east', name: 'Rootwatch', x: 124, z: -56, fire: 0x7affb0,
    keepers: [['shield', -6, 5], ['archer', 5, 5], ['archer', 7, -3], ['mender', -1, -7]],
    purse: 80, xp: 90,
  },
  {
    id: 'copse', name: 'The Copse Nest', x: -144, z: 156,
    keepers: nest(8), purse: 35, xp: 40,
  },
  {
    id: 'shore', name: 'The Nursery', x: 80, z: 190, fire: 0xff5a4a,
    keepers: [...nest(5), ['mender', 0, 8], ['mender', 0, -8]],
    purse: 75, xp: 90,
  },
  {
    id: 'north', name: 'The Last Fire', x: 24, z: -240, fire: 0xffb04a,
    keepers: [
      ['shield', -5, 7], ['shield', 5, 7], ['archer', -8, -2], ['archer', 8, -2],
      ['archer', 0, -8], ['mender', 3, -5],
    ],
    purse: 160, xp: 180,
  },
  {
    id: 'den', name: 'The Den', x: SHELVES.den.x, z: SHELVES.den.z, rime: true,
    keepers: nest(4, 'hound'), purse: 70, xp: 90,
  },
  {
    id: 'watch', name: 'The White Fire', x: SHELVES.watch.x, z: SHELVES.watch.z, fire: 0x9fe2ff, rime: true,
    keepers: [['rimecaller', -3, 5], ['shield', 5, 5], ['archer', 7, -2], ['archer', -6, -4]],
    purse: 110, xp: 130,
  },
  {
    id: 'windward', name: 'The Windward Pack', x: -494, z: -418, rime: true,
    keepers: [...nest(3, 'hound'), ['rimecaller', 0, -6]], purse: 120, xp: 150,
  },
  {
    id: 'hall', name: 'The Hall of Names', ...inRoom('hall'), buried: true,
    keepers: [['guard', -3.5, -5], ['guard', 3.5, -5]], purse: 40, xp: 50,
  },
  {
    id: 'ossuary', name: 'The Ossuary', ...inRoom('ossuary'), buried: true,
    keepers: [['guard', -3, -5], ['guard', 2, 3], ['guard', -8, 2], ['guard', 1, 8]],
    purse: 90, xp: 110,
  },
  {
    id: 'vault', name: 'The Merchants’ Vault', ...inRoom('vault'), buried: true,
    keepers: [['guard', -3, 0], ['guard', 3, 0]], purse: 140, xp: 70,
  },
  {
    id: 'chapel', name: 'The Quiet Chapel', ...inRoom('chapel'), buried: true,
    keepers: [['shade', -6, -8], ['shade', 6, -8], ['shade', 0, 0]], purse: 80, xp: 120,
  },
  {
    id: 'cells', name: 'The Scholars’ Rest', ...inRoom('cells'), buried: true,
    keepers: [['shade', -3, 2], ['shade', 3, 2], ['guard', 0, 0]], purse: 110, xp: 110,
  },
  {
    id: 'tomb', name: 'The Founders’ Tomb', ...inRoom('tomb'), buried: true,
    keepers: [['guard', -5, 0], ['guard', 5, 0], ['guard', 0, 1], ['shade', -9, 3], ['shade', 9, 3]],
    purse: 260, xp: 260,
  },
];
