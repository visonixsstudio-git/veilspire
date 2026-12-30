import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { LANDMARKS, SHEETS, placeOn, sheetFor } from '../../src/ui/mapSheets.js';
import { CAIRNS } from '../../src/world/frostpeak/Cairns.js';
import { TRAIL } from '../../src/world/frostpeak/mountain.js';

const { valley, peak } = SHEETS;

describe('Map sheets', () => {
  it('turn over on the way up, and not while standing on the line', () => {
    assert.equal(sheetFor(0, 0), valley);
    assert.equal(sheetFor(-250, -60), valley);
    assert.equal(sheetFor(-338, -372), peak);
    assert.equal(sheetFor(-275, -200, valley), valley);
    assert.equal(sheetFor(-275, -200, peak), peak);
    assert.equal(sheetFor(-255, -200, peak), valley);
  });

  it('have room for the whole climb', () => {
    for (const { name, x, z } of CAIRNS) assert.ok(placeOn(peak, x, z).inside, name);
    for (const [x, z] of TRAIL.slice(1)) assert.ok(placeOn(peak, x, z).inside, `${x}`);
  });

  it('put north at the top, and what is too far at the rim', () => {
    assert.ok(placeOn(valley, 0, -200).top < 50);
    assert.ok(placeOn(valley, 200, 0).left > 50);
    const far = placeOn(valley, -480, -338);
    assert.equal(far.inside, false);
    assert.ok(Math.hypot(far.left - 50, far.top - 50) < 47);
    assert.ok(far.left < 50 && far.top < 50);
  });

  it('show every landmark on one or the other', () => {
    for (const { name, x, z } of LANDMARKS) {
      assert.ok(placeOn(valley, x, z).inside || placeOn(peak, x, z).inside, name);
    }
  });
});
