// What the journal has to say about the valley's creatures. `about` is written
// down on first meeting one; each of the `facts` is learned by bringing down
// that many of them.

export const CREATURES = {
  wisp: {
    about: 'A corrupted spirit with a shell of broken stone circling it. They haunt the ' +
      'forest’s edge and throw what is left of their light at anyone who carries more.',
    facts: [
      [1, 'It throws a bolt every two or three seconds, and drifts sideways in between.'],
      [4, 'Raise the ward at the last moment and the bolt goes back to its owner, twice as angry.'],
      [10, 'Near something large it will hide behind it and shoot past its shoulder.'],
    ],
  },
  golem: {
    about: 'Boulders that have remembered how to stand. Slow, patient, and not interested in ' +
      'being talked to.',
    facts: [
      [1, 'Both fists go up before the slam. That is the time to be somewhere else.'],
      [2, 'Its stone turns almost half of any blow. Frozen, it turns none.'],
      [4, 'One heavy hit while the fists are up and it forgets what it was doing.'],
    ],
  },
  archer: {
    about: 'A Hollow with a hood of leaves and a bow taller than you are. It would rather you ' +
      'stayed over there.',
    facts: [
      [1, 'The amber line is where the arrow will go. When the line brightens it stops ' +
        'following you: step aside then, not before.'],
      [4, 'Any solid blow while it draws spoils the shot. So does a tree trunk between you.'],
      [8, 'It backs away if you come close, but not as fast as you can run.'],
    ],
  },
  shield: {
    about: 'A Hollow that carries a door of living wood and walks behind it. The others walk ' +
      'behind that.',
    facts: [
      [1, 'Bolts hardly mark it from the front. Its back is only bark, and it turns slowly.'],
      [2, 'Force Push knocks the shield aside for a few seconds. So does a shot sent back by ' +
        'a well-timed ward.'],
      [5, 'It lowers the shield for a moment after every swing. Let it miss.'],
    ],
  },
  gnawling: {
    about: 'A knot of roots with teeth, no higher than your knee. Where you see one, count ' +
      'again.',
    facts: [
      [1, 'They spread into a ring and only two will jump at a time. It crouches first.'],
      [6, 'One bolt is enough for any of them. One Ember Burst is enough for all of them.'],
      [16, 'Each waits for its turn. Keep moving, and the ring has to keep up with you first.'],
    ],
  },
  mender: {
    about: 'A Hollow in robes of leaves, leaning on a lit staff. It does not want to fight. It ' +
      'wants everyone else to, for as long as possible.',
    facts: [
      [1, 'While the green thread holds, whoever is on the end of it is healing. Any real blow ' +
        'to the mender cuts it.'],
      [2, 'It cannot mend another mender, or itself.'],
      [4, 'It hurries to whoever is hurt worst, which tells you where it will be.'],
    ],
  },
  boss: {
    about: 'The keeper of the deep wood, grown around a heart that burns. The ring slept, and ' +
      'so did it.',
    facts: [
      [1, 'It is gone. The wood is only a wood again, though nobody has told the Hollow.'],
    ],
  },
};
