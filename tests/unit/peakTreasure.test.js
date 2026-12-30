import '../setup-localstorage.js';
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Equipment, GEAR } from '../../src/systems/Equipment.js';
import { ITEMS } from '../../src/systems/Inventory.js';
import { CACHES } from '../../src/world/Caches.js';
import { SHARD_SPOTS } from '../../src/world/Collectibles.js';
import { PLANT_NODES } from '../../src/world/Plants.js';
import { terrainHeight } from '../../src/world/Terrain.js';
import { LODGE } from '../../src/world/frostpeak/Highrest.js';
import { Slopes } from '../../src/world/frostpeak/Slopes.js';
import { frostAt } from '../../src/world/frostpeak/mountain.js';

const isUpThere = ({ x, z }) => frostAt(x, z, 60) > 0;
const hidden = [
  ...CACHES.map(([name, x, z, , , indoors]) => ({ name, x, z, indoors })),
  ...PLANT_NODES.map(([name, x, z]) => ({ name, x, z })),
  ...SHARD_SPOTS.map(([x, z]) => ({ name: 'shard', x, z })),
].filter((spot) => !spot.indoors && isUpThere(spot));

describe('Treasure on Frostpeak', () => {
  beforeEach(() => localStorage.clear());

  it('can be walked up to', () => {
    const { colliders } = new Slopes(new THREE.Group());
    assert.ok(hidden.length >= 12);
    for (const { name, x, z } of hidden) {
      for (const c of colliders) assert.ok(Math.hypot(c.x - x, c.z - z) > c.r + 1, name);
      const inLodge = Math.abs(x - LODGE.x) < LODGE.halfX + 1 && Math.abs(z - LODGE.z) < LODGE.halfZ + 1;
      assert.ok(!inLodge, name);
      const rise = Math.abs(terrainHeight(x + 1, z) - terrainHeight(x - 1, z)) / 2;
      assert.ok(rise < 1.2, `${name}: ${rise}`);
    }
  });

  it('holds things that exist', () => {
    assert.equal(new Set(CACHES.map(([id]) => id)).size, CACHES.length);
    for (const [name, , , , reward] of CACHES) {
      if (reward.gear) assert.ok(GEAR[reward.gear]?.found, name);
      for (const id of Object.keys(reward.items ?? {})) assert.ok(ITEMS[id], name);
    }
  });

  it('keeps the cold out, and more so together', () => {
    const equipment = new Equipment({});
    assert.equal(equipment.mods.coat, 1);
    equipment.grant('robeFur');
    equipment.equip('robeFur');
    assert.equal(equipment.mods.coat, 0.5);
    equipment.grant('amuletHearth');
    equipment.equip('amuletHearth');
    assert.ok(equipment.mods.coat < 0.4 && equipment.mods.coat > 0);
  });
});
