import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SQUALL_CYCLE, onTheMountain, squallAt } from '../../src/world/frostpeak/climate.js';

const clear = { rain: 0, dim: 0, cloud: 0, fogMult: 1, snow: 0 };
const storm = { rain: 1.6, dim: 0.75, cloud: 1, fogMult: 2.8, snow: 0 };

describe('Mountain weather', () => {
  it('blows up, blows over, and leaves time in between', () => {
    let blowing = 0, last = 0;
    for (let s = 0; s < SQUALL_CYCLE * 6; s++) {
      const now = squallAt(s);
      assert.ok(now >= 0 && now <= 1);
      assert.ok(Math.abs(now - last) < 0.2, `jumps at ${s}`);
      if (now > 0) blowing++;
      last = now;
    }
    const share = blowing / (SQUALL_CYCLE * 6);
    assert.ok(share > 0.2 && share < 0.45, `${share}`);
  });

  it('stays on the mountain', () => {
    assert.deepEqual(onTheMountain(storm, 0, 1, {}), storm);
  });

  it('turns rain to snow and thickens the air', () => {
    const up = onTheMountain(storm, 1, 0, {});
    assert.equal(up.rain, 0);
    assert.equal(up.snow, 1);
    assert.equal(up.dim, storm.dim);
    const calm = onTheMountain(clear, 1, 0, {});
    const squall = onTheMountain(clear, 1, 1, {});
    assert.ok(calm.snow > 0);
    assert.ok(squall.fogMult > calm.fogMult * 4);
  });
});
