import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FrostHound } from '../../src/combat/frost/FrostHound.js';
import { Rimecaller } from '../../src/combat/frost/Rimecaller.js';

const STEP = 1 / 60;
const world = {
  waterLevel: -10, groundHeight: () => 0, resolveCollisions() {}, collidersNear: () => [],
};

function fight(Kind, { warded = false } = {}) {
  const player = {
    position: new THREE.Vector3(0, 0, 12), velocity: new THREE.Vector3(), flying: false,
    bitten: 0, warmth: { bite: (n) => { player.bitten += n; } },
  };
  const enemy = new Kind(new THREE.Scene(), world, 0, 0);
  const blows = [];
  enemy.field = {
    player,
    sound() {},
    spells: { lights: { flash() {} }, spawnBurst() {} },
    strike(_owner, point, radius, damage) {
      const near = player.position.clone().setY(1).distanceTo(point) <= radius;
      if (near) blows.push(damage);
      return near && !warded;
    },
  };
  enemy.cooldown = 0;
  let elapsed = 0;
  // Runs until something is true, and says whether it ever was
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

describe('Frost hound', () => {
  it('bites whoever stands still, once a charge, and the cold gets in', () => {
    const { player, enemy, blows, until } = fight(FrostHound);
    assert.ok(until(() => enemy.doing === 'crouch'));
    assert.equal(blows.length, 0);
    assert.ok(until(() => enemy.doing === 'skid'));
    assert.equal(blows.length, 1);
    assert.ok(player.bitten > 0);
  });

  it('runs straight past anyone who steps aside at the last moment', () => {
    const { player, enemy, blows, until } = fight(FrostHound);
    assert.ok(until(() => enemy.doing === 'charge'));
    player.position.x += 4;
    assert.ok(until(() => enemy.doing === 'skid'));
    assert.equal(blows.length, 0);
    assert.ok(enemy.soften(10) > 10, 'open while it slides');
    assert.ok(until(() => enemy.doing === 'circle'));
  });

  it('hears someone running from further off than someone walking', () => {
    const { player, enemy, until } = fight(FrostHound);
    player.position.set(0, 0, 32);
    assert.ok(!until(() => enemy.state === 'fight', 0.5));
    player.velocity.set(8, 0, 0);
    assert.ok(until(() => enemy.state === 'fight', 0.5));
  });
});

describe('Rimecaller', () => {
  it('gives warning before the ice comes', () => {
    const { player, enemy, blows, until } = fight(Rimecaller);
    player.position.z = 18;
    assert.ok(until(() => enemy.calling > 0));
    assert.ok(enemy.burst.rim.visible);
    assert.ok(!until(() => blows.length, 1));
    assert.ok(until(() => blows.length, 0.5));
    assert.ok(player.bitten > 0);
    assert.ok(until(() => !enemy.burst.group.visible, 2));
  });

  it('misses whoever has moved off, and stops when it is hit', () => {
    const { player, enemy, blows, until } = fight(Rimecaller);
    player.position.z = 18;
    until(() => enemy.calling > 0);
    player.position.x = 5;
    until(() => enemy.calling <= 0);
    assert.equal(blows.length, 0);
    enemy.cooldown = 0;
    until(() => enemy.calling > 0);
    until(() => false, 0.2);
    enemy.takeHit(30, new THREE.Vector3(0, 0, -1));
    assert.equal(enemy.calling, 0);
    assert.ok(!until(() => blows.length, 1));
  });

  it('is turned aside by a ward, cold and all', () => {
    const { player, blows, until } = fight(Rimecaller, { warded: true });
    player.position.z = 18;
    until(() => blows.length);
    assert.equal(blows.length, 1);
    assert.equal(player.bitten, 0);
  });

  it('burns better than it freezes', () => {
    const { enemy } = fight(Rimecaller);
    const plain = enemy.soften(10);
    enemy.applyFreeze(2);
    assert.ok(enemy.frozenTimer < 1);
    enemy.applyBurn(3);
    assert.ok(enemy.soften(10) > plain);
  });
});
