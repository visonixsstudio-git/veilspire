import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { drawnHeight, terrainHeight, valleyHeight } from '../../src/world/Terrain.js';
import { poleSpots } from '../../src/world/frostpeak/Slopes.js';
import {
  SHELVES, SUMMIT, TRAIL, distanceToTrail, frostAt, isReshaped,
} from '../../src/world/frostpeak/mountain.js';

describe('Frostpeak', () => {
  it('leaves the rest of the valley exactly as it was', () => {
    for (let x = -600; x <= 600; x += 40) {
      for (let z = -600; z <= 600; z += 40) {
        if (x < -232 && z < -170) continue;
        assert.equal(terrainHeight(x, z), valleyHeight(x, z));
        assert.equal(isReshaped(x, z), false);
        assert.equal(frostAt(x, z, 200), 0);
      }
    }
  });

  it('can be climbed: no stretch of the trail is steep or broken', () => {
    let last = null;
    for (let i = 0; i < TRAIL.length - 1; i++) {
      const [ax, az] = TRAIL[i], [bx, bz] = TRAIL[i + 1];
      const metres = Math.round(Math.hypot(bx - ax, bz - az));
      for (let m = 0; m < metres; m++) {
        const h = terrainHeight(ax + (bx - ax) * m / metres, az + (bz - az) * m / metres);
        if (last !== null) assert.ok(Math.abs(h - last) < 0.8, `stretch ${i}: ${h - last}`);
        last = h;
      }
    }
    assert.ok(distanceToTrail(SUMMIT.x, SUMMIT.z) < SUMMIT.r);
  });

  it('is walked on exactly where it is drawn', () => {
    for (let i = 0; i < 200; i++) {
      const x = -300 - (i * 37) % 260, z = -200 - (i * 53) % 330;
      assert.equal(terrainHeight(x, z), drawnHeight(x, z));
    }
    // and nowhere else is the difference worth noticing
    assert.ok(Math.abs(drawnHeight(150, 245) - terrainHeight(150, 245)) < 0.3);
  });

  it('is level where things are built', () => {
    for (const [name, { x, z, r }] of Object.entries(SHELVES)) {
      const middle = terrainHeight(x, z);
      for (let a = 0; a < 6.28; a += 0.4) {
        const h = terrainHeight(x + Math.cos(a) * r * 0.7, z + Math.sin(a) * r * 0.7);
        assert.ok(Math.abs(h - middle) < 1.6, `${name}: ${h - middle}`);
      }
    }
  });

  it('is marked all the way to the summit, beside the trail and not on it', () => {
    const poles = poleSpots(16);
    assert.ok(poles.length > 20);
    for (const { x, z } of poles) {
      const d = distanceToTrail(x, z);
      assert.ok(d > 1.4 && d < 4, `${d}`);
    }
    for (let i = 1; i < poles.length; i++) {
      const gap = Math.hypot(poles[i].x - poles[i - 1].x, poles[i].z - poles[i - 1].z);
      assert.ok(gap < 20, `${gap}`);
    }
  });

  it('gets colder on the way up', () => {
    const cold = TRAIL.map(([x, z, y]) => frostAt(x, z, y));
    assert.equal(cold[0], 0);
    assert.equal(cold.at(-1), 1);
    cold.reduce((before, now) => { assert.ok(now >= before - 0.01); return now; });
  });
});
