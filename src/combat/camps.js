import { ringSpot } from './tactics.js';

// Where the Hollow have settled, as plain data. A camp fights as one, and fills
// again only after everyone in it has fallen and it has stood empty a while.
//
//   keepers  [kind, x, z] measured from the middle of the camp
//   purse    crowns for clearing it, on top of what its keepers carried
//   fire     what burns in the middle; nests have none

// A pack asleep in a ring
const nest = (count) => Array.from({ length: count }, (_, i) => {
  const spot = ringSpot({ x: 0, z: 0 }, 3.2, i, count);
  return ['gnawling', spot.x, spot.z];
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
];
