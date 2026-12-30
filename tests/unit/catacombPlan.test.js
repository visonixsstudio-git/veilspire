import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { resolveCapsuleColliders } from '../../src/util/collisionMath.js';
import { Catacombs } from '../../src/world/catacombs/Catacombs.js';
import { Halls } from '../../src/world/catacombs/Halls.js';
import {
  FLOOR, ROOMS, STAIR, centreOf, clearWalk, inRoom, isUnderground, openCells, roofAt, roomAt,
  roomOfCell, towards, wayTo,
} from '../../src/world/catacombs/plan.js';

const landing = inRoom('landing');

describe('Catacomb plan', () => {
  it('has a way to every room, without going through a wall', () => {
    for (const { id } of ROOMS) {
      const goal = inRoom(id);
      let at = { ...landing };
      for (let turns = 0; Math.hypot(at.x - goal.x, at.z - goal.z) > 0.1; turns++) {
        assert.ok(turns < 30, `lost on the way to ${id}`);
        const next = wayTo(at, goal);
        assert.ok(Math.hypot(next.x - at.x, next.z - at.z) > 0.01, `stuck on the way to ${id}`);
        assert.ok(clearWalk(at, next, 0.4), id);
        at = next;
      }
    }
  });

  it('gives no two rooms the same ground', () => {
    const cells = ROOMS.reduce((sum, r) => sum + r.w * r.h, 0);
    assert.equal(openCells().length, cells);
  });

  it('is walled in all the way round', () => {
    const { colliders } = new Halls(new THREE.Group());
    for (const [col, row] of openCells()) {
      if (roomOfCell(col, row).id === 'well') continue; // all steps
      const { x, z } = centreOf(col, row);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (roomOfCell(col + dx, row + dz)) continue;
        const at = { x: x + dx * 2.2, y: FLOOR, z: z + dz * 2.2 };
        resolveCapsuleColliders(at, 0.42, 1.75, colliders);
        const back = roomAt(at.x, at.z);
        assert.ok(back && Math.abs(at.x - x) < 1.8 && Math.abs(at.z - z) < 1.8, `${col},${row}`);
      }
    }
  });

  it('has a stair that leads both ways', () => {
    assert.ok(isUnderground(STAIR.down.to.x) && !isUnderground(STAIR.down.x));
    assert.ok(!isUnderground(STAIR.up.to.x) && isUnderground(STAIR.up.x));
    assert.equal(roomAt(STAIR.up.x, STAIR.up.z).id, 'landing');
    const deep = inRoom('tomb');
    assert.equal(towards(deep, { x: 0, z: 0 }), STAIR.down);
    assert.equal(towards({ x: 0, z: 0 }, deep), STAIR.up);
    assert.equal(towards(deep, landing), deep);
  });

  it('has its highest roofs over its largest rooms', () => {
    const over = (id) => { const { x, z } = inRoom(id); return roofAt(x, z) - FLOOR; };
    assert.ok(over('hall') > over('landing') && over('landing') > over('gallery'));
  });
});

describe('Catacomb furniture', () => {
  it('leaves room to walk from one end to the other', () => {
    const { colliders, lock } = new Catacombs(new THREE.Scene());
    lock.open = true;
    lock.update(60, 0);
    const stops = ['landing', 'hall', 'westway', 'ossuary', 'vaultway', 'vault', 'vaultway', 'ossuary',
      'westway', 'hall', 'eastway', 'chapel', 'cellway', 'cells', 'cellway', 'chapel', 'eastway', 'hall',
      'gallery', 'tomb'].map((id) => inRoom(id));
    const at = { ...stops[0], y: FLOOR };
    for (const stop of stops.slice(1)) {
      let steps = 0;
      while (Math.hypot(at.x - stop.x, at.z - stop.z) > 1) {
        assert.ok(steps++ < 1200, `never got to ${roomAt(stop.x, stop.z).id}`);
        const next = wayTo(at, stop);
        const far = Math.hypot(next.x - at.x, next.z - at.z);
        at.x += (next.x - at.x) / far * 0.15;
        at.z += (next.z - at.z) / far * 0.15;
        resolveCapsuleColliders(at, 0.42, 1.75, colliders);
      }
    }
  });
});
