import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { GraveGuard } from '../../src/combat/buried/GraveGuard.js';
import { Shade } from '../../src/combat/buried/Shade.js';
import { insideCollider } from '../../src/combat/sight.js';
import { resolveCapsuleColliders } from '../../src/util/collisionMath.js';
import { Catacombs } from '../../src/world/catacombs/Catacombs.js';
import { CAMPS } from '../../src/combat/camps.js';
import { FLOOR, inRoom, roomAt } from '../../src/world/catacombs/plan.js';

const STEP = 1 / 60;
const PUSH = new THREE.Vector3(0, 0, -1);
const { colliders } = new Catacombs(new THREE.Scene());
const world = {
  waterLevel: -10, groundHeight: () => FLOOR, collidersNear: () => colliders,
  resolveCollisions: (p, r, h) => resolveCapsuleColliders(p, r, h, colliders),
};

function meet(Kind, from, to) {
  const player = {
    position: new THREE.Vector3(to.x, FLOOR, to.z), velocity: new THREE.Vector3(), flying: false,
    mana: 100,
  };
  const enemy = new Kind(new THREE.Scene(), world, from.x, from.z);
  const blows = [];
  enemy.field = {
    player,
    sound() {},
    spells: { lights: { flash() {} }, spawnBurst() {} },
    strike(_owner, point, radius, damage) {
      const near = player.position.clone().setY(FLOOR + 1).distanceTo(point) <= radius;
      if (near) blows.push(damage);
      return near;
    },
  };
  let elapsed = 0;
  const until = (done, seconds = 6) => {
    for (let t = 0; t < seconds; t += STEP) {
      elapsed += STEP;
      enemy.update(STEP, elapsed, player, null, () => {});
      if (done()) return true;
    }
    return false;
  };
  return { player, enemy, blows, until };
}

describe('Grave guard', () => {
  const near = () => meet(GraveGuard, inRoom('hall', 0, -4), inRoom('hall', 0, 4));

  it('walks up and swings, with time to step back', () => {
    const { enemy, blows, until } = near();
    assert.ok(until(() => enemy.raising > 0));
    assert.equal(blows.length, 0);
    assert.ok(until(() => blows.length === 1, 1));
  });

  it('gets up again if it is left in a heap', () => {
    const { enemy, until } = near();
    enemy.takeHit(50, PUSH);
    enemy.takeHit(40, PUSH);
    assert.ok(!enemy.dead && enemy.heap > 0);
    assert.ok(!until(() => enemy.heap <= 0, 4));
    assert.ok(until(() => enemy.heap <= 0, 2));
    assert.equal(enemy.hp, enemy.maxHp / 2);
  });

  it('stays down when the heap is hit, or when it was on fire', () => {
    const first = near().enemy;
    first.takeHit(50, PUSH);
    first.takeHit(40, PUSH);
    first.takeHit(5, PUSH);
    assert.ok(first.dead);
    const second = near().enemy;
    second.applyBurn(3);
    second.takeHit(50, PUSH);
    second.takeHit(40, PUSH);
    assert.ok(second.dead);
    const third = near().enemy;
    third.takeHit(200, PUSH);
    assert.ok(third.dead, 'and when hardly anything is left');
  });

  it('does not notice anyone on the other side of a wall', () => {
    const { enemy, player, until } = meet(GraveGuard, inRoom('hall', -12, 5), inRoom('ossuary', 12, 5));
    assert.ok(!until(() => enemy.state === 'fight', 1));
    Object.assign(player.position, inRoom('hall', -4, 5));
    assert.ok(until(() => enemy.state === 'fight', 1));
  });

  it('follows round corners', () => {
    const { enemy, player, until } = near();
    until(() => enemy.state === 'fight', 1);
    Object.assign(player.position, inRoom('westway'));
    assert.ok(until(() => roomAt(enemy.position.x, enemy.position.z).id !== 'hall'
      || enemy.position.distanceTo(player.position) < 3));
  });
});

describe('Buried camps', () => {
  it('stand on the floor of the room they are named after', () => {
    const buried = CAMPS.filter((c) => c.buried);
    assert.ok(buried.length >= 3);
    for (const { id, x, z, keepers } of buried) {
      for (const [kind, dx, dz] of keepers) {
        assert.equal(roomAt(x + dx, z + dz)?.id, id, kind);
        assert.ok(!insideCollider(world, new THREE.Vector3(x + dx, FLOOR + 1, z + dz), 0.3), `${id} ${dx},${dz}`);
      }
    }
  });
});

describe('Shade', () => {
  const near = () => meet(Shade, inRoom('chapel', 0, -11), inRoom('chapel', 0, -4));

  it('has to come back before it can touch anyone', () => {
    const { player, enemy, blows, until } = near();
    enemy.cooldown = 0;
    assert.ok(until(() => enemy.doing === 'gather'));
    assert.equal(blows.length, 0);
    assert.ok(until(() => enemy.doing === 'linger', 3));
    assert.equal(blows.length, 1);
    assert.ok(player.mana < 100);
    assert.ok(enemy.here);
  });

  it('can hardly be hurt while it is hardly there', () => {
    const { enemy } = near();
    enemy.takeHit(50, PUSH);
    assert.ok(enemy.hp > enemy.maxHp - 10);
    enemy.applyBurn(2);
    assert.equal(enemy.soften(50), 50);
    enemy.burnTimer = 0;
    enemy.applyFreeze(2);
    assert.equal(enemy.soften(50), 50);
  });

  it('is caught out by a blow while it gathers', () => {
    const { enemy, blows, until } = near();
    enemy.cooldown = 0;
    until(() => enemy.doing === 'gather');
    until(() => enemy.here, 1);
    enemy.takeHit(20, PUSH);
    assert.equal(enemy.doing, 'linger');
    assert.ok(!until(() => blows.length, 1));
  });

  it('goes through walls', () => {
    const { enemy } = near();
    const { x, z } = inRoom('eastway');
    enemy.position.set(x, FLOOR, z);
    enemy.goTo({ x, z: z + 40 }, 5, 1);
    assert.ok(!roomAt(enemy.position.x, enemy.position.z));
  });
});
