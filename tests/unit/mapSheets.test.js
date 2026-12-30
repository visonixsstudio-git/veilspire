import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { LANDMARKS, SHEETS, placeOn, sheetFor } from '../../src/ui/mapSheets.js';
import { CAIRNS } from '../../src/world/frostpeak/Cairns.js';
import { TRAIL } from '../../src/world/frostpeak/mountain.js';

import { ROOMS, STAIR, centreOf } from '../../src/world/catacombs/plan.js';

const { valley, peak, crypt } = SHEETS;

describe('Map sheets', () => {
  it('turn over on the way up, and not while standing on the line', () => {
    assert.equal(sheetFor(0, 0), valley);
    assert.equal(sheetFor(-250, -60), valley);
    assert.equal(sheetFor(-338, -372), peak);
    assert.equal(sheetFor(-275, -200, valley), valley);
    assert.equal(sheetFor(-275, -200, peak), peak);
    assert.equal(sheetFor(-255, -200, peak), valley);
  });

  it('turn over at the stair, and back again', () => {
    assert.equal(sheetFor(STAIR.down.to.x, STAIR.down.to.z, valley), crypt);
    assert.equal(sheetFor(STAIR.up.to.x, STAIR.up.to.z, crypt), valley);
  });

  it('have room for every hall', () => {
    for (const { id, col, row, w, h } of ROOMS) {
      for (const [c, r] of [[col, row], [col + w - 1, row], [col, row + h - 1], [col + w - 1, row + h - 1]]) {
        const { x, z } = centreOf(c, r);
        const { left, top } = placeOn(crypt, x, z);
        assert.ok(Math.abs((x - crypt.x) / crypt.across * 100 - left + 50) < 0.01, id);
        assert.ok(Math.abs((z - crypt.z) / crypt.across * 100 - top + 50) < 0.01, id);
      }
    }
  });

  it('do not use a letter twice', () => {
    for (const sheet of Object.values(SHEETS)) {
      const letters = LANDMARKS.filter(({ x, z }) => placeOn(sheet, x, z).inside).map((l) => l.short);
      assert.equal(new Set(letters).size, letters.length, `${sheet.title}: ${letters}`);
    }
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

  it('show every landmark on one of them', () => {
    for (const { name, x, z } of LANDMARKS) {
      assert.ok(Object.values(SHEETS).some((sheet) => placeOn(sheet, x, z).inside), name);
    }
  });
});
