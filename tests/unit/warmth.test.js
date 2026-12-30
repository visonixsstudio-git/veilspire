import '../setup-localstorage.js';
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Warmth, stageOf, warmthRate } from '../../src/systems/Warmth.js';
import { CAIRNS, Cairns, fireWarmth } from '../../src/world/frostpeak/Cairns.js';
import { distanceToTrail } from '../../src/world/frostpeak/mountain.js';

const player = () => ({ health: 100, maxHealth: 100, flying: false, mods: {} });

describe('Warmth', () => {
  it('only drains in the cold, and faster in the wind', () => {
    const calm = warmthRate({ frost: 1 });
    assert.ok(warmthRate({ frost: 0 }) > 0);
    assert.ok(calm < 0);
    assert.ok(warmthRate({ frost: 0.5 }) > calm);
    assert.ok(warmthRate({ frost: 1, squall: 1 }) < calm);
    assert.ok(warmthRate({ frost: 1, flying: true }) < calm);
    assert.ok(warmthRate({ frost: 1, coat: 0.5 }) > calm);
    assert.ok(warmthRate({ frost: 1, squall: 1, sheltered: true }) > 0);
    assert.ok(warmthRate({ frost: 1, squall: 1, fire: 0.5 }) > 0);
  });

  it('gives time to get from one fire to the next', () => {
    const w = new Warmth(player());
    for (let s = 0; s < 45; s++) w.update(1, { frost: 1 });
    assert.equal(w.stage, 'warm');
    for (let s = 0; s < 62; s++) w.update(1, { frost: 1 });
    assert.equal(w.stage, 'frozen');
  });

  it('hurts once there is none left, but never kills', () => {
    const p = player();
    const w = new Warmth(p);
    w.bite(200);
    assert.equal(p.health, 100);
    for (let s = 0; s < 200; s++) w.update(1, { frost: 1 });
    assert.equal(p.health, 20);
    p.health = 5;
    w.update(1, { frost: 1 });
    assert.equal(p.health, 5);
    assert.equal(p.chill, 1);
  });

  it('says when it changes, and which way', () => {
    const w = new Warmth(player());
    const heard = [];
    w.onStage = (stage, colder) => heard.push([stage, colder]);
    w.add(-55);
    w.add(-30);
    w.add(100);
    assert.deepEqual(heard, [['cold', true], ['freezing', true], ['warm', false]]);
    assert.equal(stageOf(0), 'frozen');
  });
});

describe('Cairns', () => {
  beforeEach(() => localStorage.clear());
  const build = () => new Cairns(new THREE.Group(), new THREE.Scene());

  it('stand beside the trail, within reach of each other', () => {
    CAIRNS.forEach((c, i) => {
      if (!c.great) assert.ok(distanceToTrail(c.x, c.z) > 3 && distanceToTrail(c.x, c.z) < 11, c.id);
      const next = CAIRNS[i + 1];
      if (next) assert.ok(Math.hypot(c.x - next.x, c.z - next.z) < 125, c.id);
    });
  });

  it('stay lit, even after coming back another day', () => {
    const cairns = build();
    const lit = [];
    cairns.onLit = (c) => lit.push(c.id);
    const [foot] = cairns.all;
    assert.equal(cairns.warmthAt(foot.position), 0);
    assert.equal(cairns.nearestCold(foot.position), foot);
    assert.ok(cairns.igniteAt(foot.position, 6));
    assert.ok(!cairns.igniteAt(foot.position, 6));
    assert.deepEqual(lit, ['foot']);
    assert.equal(cairns.warmthAt(foot.position), 1);
    assert.equal(cairns.nearestCold(foot.position), null);
    const later = build();
    assert.equal(later.lit, 1);
    assert.ok(later.all[0].lit);
  });

  it('warm less the further off you stand', () => {
    assert.equal(fireWarmth(2), 1);
    assert.ok(fireWarmth(7) > 0 && fireWarmth(7) < 1);
    assert.equal(fireWarmth(12), 0);
    assert.ok(fireWarmth(12, 1.7) > 0);
  });
});
