// The places enemies come from. A lair stays quiet for a while after its
// keeper falls and fills again only when nobody is near enough to watch.

const OUT_OF_SIGHT = 80;
const QUIET_FOR = { wisp: 240, golem: 420 };

export class Lairs {
  constructor(spots, create) {
    this.create = create;
    this.lairs = spots.map(([kind, x, z]) => ({
      kind, x, z, quiet: 0, enemy: create(kind, x, z),
    }));
  }

  // Returns whoever has just come back
  update(dt, playerPos) {
    const returned = [];
    for (const lair of this.lairs) {
      if (!lair.enemy.dead) continue;
      lair.quiet += dt;
      if (lair.quiet < QUIET_FOR[lair.kind]) continue;
      if (Math.hypot(playerPos.x - lair.x, playerPos.z - lair.z) < OUT_OF_SIGHT) continue;
      lair.quiet = 0;
      lair.enemy = this.create(lair.kind, lair.x, lair.z);
      returned.push(lair.enemy);
    }
    return returned;
  }
}
