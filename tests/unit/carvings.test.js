import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Catacombs } from '../../src/world/catacombs/Catacombs.js';
import { CARVINGS } from '../../src/world/catacombs/Carvings.js';
import { roomAt, wallFaces } from '../../src/world/catacombs/plan.js';
import { insideCollider } from '../../src/combat/sight.js';

describe('Carvings', () => {
  const catacombs = new Catacombs(new THREE.Scene());
  const { carvings } = catacombs;

  it('are each on a whole piece of wall, in the room they belong to', () => {
    const faces = wallFaces().filter((f) => f.from === 0);
    for (const { room, position, out: [nx, nz], id } of carvings.all) {
      assert.equal(roomAt(position.x, position.z)?.id, room, id);
      const x = position.x - nx, z = position.z - nz;
      assert.ok(faces.some((f) => f.nx === nx && f.nz === nz
        && Math.abs(f.x - x) + Math.abs(f.z - z) < 1.1), id);
    }
  });

  it('are not hidden behind a torch', () => {
    for (const { position, id } of carvings.all) {
      for (const { at } of catacombs.halls.torches) {
        assert.ok(Math.hypot(at[0] - position.x, at[2] - position.z) > 1.8, id);
      }
    }
  });

  it('can be walked up to', () => {
    const world = { collidersNear: () => catacombs.colliders };
    for (const { position, out: [nx, nz], id } of carvings.all) {
      const feet = position.clone().add(new THREE.Vector3(nx * 0.4, 0.5, nz * 0.4));
      assert.ok(!insideCollider(world, feet, 0.4), id);
      assert.equal(catacombs.reach(feet)?.carving?.id, id);
    }
  });

  it('are counted the first time they are read, and not again', () => {
    let told = 0;
    carvings.onRead = () => told++;
    const [first] = carvings.all;
    assert.equal(carvings.read(first).start.text, CARVINGS[0].text);
    carvings.read(first);
    assert.equal(told, 1);
    assert.equal(carvings.found, 1);
    assert.equal(carvings.unread.length, CARVINGS.length - 1);
  });
});
