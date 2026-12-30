import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  behind, closestOnPath, isFacing, leadTarget, pickPatient, rangeStep, ringSpot, turnToward, yawTo,
} from '../../src/combat/tactics.js';
import { canSee, insideCollider } from '../../src/combat/sight.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);

describe('tactics', () => {
  it('turns the short way round and never past the mark', () => {
    near(turnToward(0, 1, 0.25), 0.25);
    near(turnToward(0, 0.1, 0.25), 0.1);
    // From just under half a turn to just over it is a small step onwards
    assert.ok(turnToward(3, -3, 0.1) > 3);
  });

  it('knows what is in front of it', () => {
    const yaw = yawTo({ x: 0, z: 0 }, { x: 5, z: 0 });
    near(yaw, Math.PI / 2);
    assert.ok(isFacing(1.2, yaw, 0.5));
    assert.ok(!isFacing(-1.2, yaw, 0.5));
    assert.ok(isFacing(3.1, -3.1, 0.2));
  });

  it('keeps its distance', () => {
    assert.equal(rangeStep(5, 10, 20), -1);
    assert.equal(rangeStep(15, 10, 20), 0);
    assert.equal(rangeStep(25, 10, 20), 1);
  });

  it('hides on the far side of its cover', () => {
    assert.deepEqual(behind({ x: 0, z: 10 }, { x: 0, z: 0 }, 5), { x: 0, z: 15 });
  });

  it('shares a ring out evenly', () => {
    const spots = [0, 1, 2, 3].map((i) => ringSpot({ x: 1, z: 1 }, 4, i, 4));
    near(spots.reduce((sum, s) => sum + s.x, 0) / 4, 1);
    near(spots.reduce((sum, s) => sum + s.z, 0) / 4, 1);
    for (const s of spots) near(Math.hypot(s.x - 1, s.z - 1), 4);
    near(Math.hypot(spots[0].x - spots[1].x, spots[0].z - spots[1].z), 4 * Math.SQRT2);
  });

  it('mends whoever is worst off, and sees it through', () => {
    const at = (x, hp, more) => ({ kind: 'archer', position: { x, z: 0 }, hp, maxHp: 100, ...more });
    const mender = { kind: 'mender', position: { x: 0, z: 0 } };
    const scratched = at(1, 98), hurt = at(2, 60), worse = at(3, 50);
    const others = [
      at(4, 0, { dead: true }), at(5, 10, { isBoss: true }), at(50, 5), at(6, 5, { kind: 'mender' }),
    ];
    assert.equal(pickPatient(mender, [scratched, ...others], 17), null);
    assert.equal(pickPatient(mender, [scratched, hurt, worse, ...others], 17), worse);
    assert.equal(pickPatient({ ...mender, patient: hurt }, [hurt, worse], 17), hurt);
    assert.equal(pickPatient({ ...mender, patient: hurt }, [at(1, 100), at(3, 20)], 17).hp, 20);
  });

  it('aims ahead of someone who is running', () => {
    const from = { x: 0, y: 0, z: 0 }, target = { x: 0, y: 0, z: 40 };
    const running = { x: 5, z: 0 };
    assert.deepEqual(leadTarget(from, target, running, 40), { x: 5, y: 0, z: 40 });
    assert.equal(leadTarget(from, target, running, 40, 0.5).x, 2.5);
    assert.equal(leadTarget(from, target, { x: 0, z: 0 }, 40).x, 0);
  });

  it('catches an arrow that passes between two frames', () => {
    const p = { x: 0.2, y: 0, z: 1 };
    assert.deepEqual(closestOnPath({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 2 }, p), { x: 0, y: 0, z: 1 });
    assert.deepEqual(closestOnPath({ x: 0, y: 0, z: 2 }, { x: 0, y: 0, z: 4 }, p), { x: 0, y: 0, z: 2 });
    assert.deepEqual(closestOnPath(p, p, p), p);
  });
});

describe('sight', () => {
  const world = (colliders, ground = () => 0) => ({
    collidersNear: () => colliders, groundHeight: ground,
  });
  const at = (x, y, z) => new THREE.Vector3(x, y, z);
  const trunk = { type: 'cylinder', x: 5, z: 0, r: 1, topY: 4 };

  it('is stopped by a trunk, but not over the top of it', () => {
    assert.ok(canSee(world([]), at(0, 1, 0), at(10, 1, 0)));
    assert.ok(!canSee(world([trunk]), at(0, 1, 0), at(10, 1, 0)));
    assert.ok(canSee(world([trunk]), at(0, 6, 0), at(10, 6, 0)));
  });

  it('is stopped by a rise in the ground', () => {
    const hill = (x) => (x > 4 && x < 6 ? 3 : 0);
    assert.ok(!canSee(world([], hill), at(0, 1, 0), at(10, 1, 0)));
  });

  it('is stopped by walls', () => {
    const wall = { type: 'box', box: new THREE.Box3(at(4, 0, -2), at(6, 3, 2)) };
    assert.ok(insideCollider(world([wall]), at(5, 1, 0)));
    assert.ok(!insideCollider(world([wall]), at(8, 1, 0)));
  });
});
