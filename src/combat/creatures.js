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
  hound: {
    about: 'A wolf the cold got into and did not leave. They hunt on Frostpeak, and can hear ' +
      'somebody running from one side of it to the other.',
    facts: [
      [1, 'It drops its head before it charges, and the pale line is where it will go. It ' +
        'cannot turn once it is moving.'],
      [3, 'After a miss it slides, side on to you, and every blow counts for half as much again.'],
      [8, 'Walk, and it may never notice you. Stand in front of a rock, and it will notice the rock.'],
    ],
  },
  rimecaller: {
    about: 'A Hollow that went up the mountain one autumn and was still there in spring. It ' +
      'does not throw anything. It asks the ground to.',
    facts: [
      [1, 'When the ring on the ground is full, the ice comes. It aims for where you are ' +
        'going, so change your mind.'],
      [2, 'Any real blow while its arms are raised and the ice stays where it was.'],
      [5, 'Frost hardly slows the things that live up here. Fire upsets all of them.'],
    ],
  },
  guard: {
    about: 'Bones in the livery of a house that has no other servants left. Whoever buried it ' +
      'gave it a sword and an order, and it has only ever needed the one.',
    facts: [
      [1, 'Cut down, it lies in a heap for five seconds and then gets up. Any blow to the heap ' +
        'settles the matter.'],
      [4, 'One that is on fire when it falls does not get up at all.'],
      [8, 'When the sword goes up it has already decided where. Sometimes there is a second cut, ' +
        'so do not step straight back in.'],
    ],
  },
  shade: {
    about: 'What is left when even the bones have gone. It drifts through the walls as if they ' +
      'were somebody else’s, and wants the warmth back that you are carrying about.',
    facts: [
      [1, 'While you can see through it, so do your spells. It has to become solid to touch you, ' +
        'and stays solid for two seconds after.'],
      [3, 'Fire and frost both hold it here. Light it up, and then hit it.'],
      [7, 'It drinks mana. A ward raised as it reaches you sends it off with nothing.'],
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
