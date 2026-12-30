import { KINDS } from './kinds.js';

// The places enemies come from. A lair stays quiet for a while after its
// keeper falls and fills again only when nobody is near enough to watch. The
// lairs of a camp fill together, and not before the whole camp has fallen.

const OUT_OF_SIGHT = 80;
const CAMP_QUIET = 480; // seconds a cleared camp stands empty

export class Lairs {
  // Each spot is [kind, x, z] or [kind, x, z, camp]
  constructor(spots, create) {
    this.create = create;
    this.lairs = spots.map(([kind, x, z, camp = null]) => ({
      kind, x, z, camp, quiet: 0, enemy: create(kind, x, z, camp),
    }));
  }

  // Returns whoever has just come back
  update(dt, playerPos) {
    const returned = [];
    for (const lair of this.lairs) {
      if (!lair.enemy.dead || (lair.camp && !lair.camp.cleared && lair.quiet === 0)) continue;
      lair.quiet += dt;
      if (lair.quiet < (lair.camp ? CAMP_QUIET : KINDS[lair.kind].quiet)) continue;
      const from = lair.camp ?? lair; // a camp is watched, or not, as a whole
      if (Math.hypot(playerPos.x - from.x, playerPos.z - from.z) < OUT_OF_SIGHT) continue;
      lair.quiet = 0;
      lair.enemy = this.create(lair.kind, lair.x, lair.z, lair.camp);
      returned.push(lair.enemy);
    }
    return returned;
  }
}
