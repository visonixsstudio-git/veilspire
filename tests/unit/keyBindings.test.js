import '../setup-localstorage.js';
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { KeyBindings, canBind, keyName } from '../../src/core/KeyBindings.js';
import { Settings } from '../../src/systems/Settings.js';

describe('Key bindings', () => {
  beforeEach(() => localStorage.clear());

  it('start out as the keys the game was built around', () => {
    const bindings = new KeyBindings(new Settings());
    assert.equal(bindings.resolve('KeyF'), 'KeyF');
    assert.equal(bindings.resolve('ArrowUp'), 'ArrowUp');
    assert.equal(bindings.resolve('Digit1'), 'Digit1');
  });

  it('move an action to a free key', () => {
    const bindings = new KeyBindings(new Settings());
    assert.deepEqual(bindings.rebind('KeyF', 'KeyH'), { ok: true, swapped: null });
    assert.equal(bindings.resolve('KeyH'), 'KeyF');
    assert.equal(bindings.resolve('KeyF'), null);
    assert.equal(bindings.name('KeyF'), 'H');
  });

  it('trade places when the key is taken', () => {
    const bindings = new KeyBindings(new Settings());
    const { swapped } = bindings.rebind('KeyE', 'KeyR');
    assert.equal(swapped.code, 'KeyR');
    assert.equal(bindings.resolve('KeyR'), 'KeyE');
    assert.equal(bindings.resolve('KeyE'), 'KeyR');
  });

  it('leave keys with fixed jobs alone', () => {
    const bindings = new KeyBindings(new Settings());
    for (const key of ['Escape', 'Digit1', 'ArrowUp', 'F3', 'Slash', 'AltLeft']) {
      assert.equal(canBind(key), false);
      assert.equal(bindings.rebind('KeyE', key).ok, false);
    }
    assert.equal(bindings.resolve('KeyE'), 'KeyE');
  });

  it('are remembered and can be put back', () => {
    new KeyBindings(new Settings()).rebind('Space', 'ControlLeft');
    const settings = new Settings();
    const bindings = new KeyBindings(settings);
    assert.equal(bindings.resolve('ControlLeft'), 'Space');
    settings.reset();
    assert.equal(bindings.resolve('Space'), 'Space');
    assert.equal(bindings.resolve('ControlLeft'), 'ControlLeft');
  });

  it('ignore a saved layout with two actions on one key', () => {
    const settings = new Settings();
    settings.set('keys', { KeyE: 'KeyH', KeyR: 'KeyH' });
    const bindings = new KeyBindings(settings);
    assert.equal(bindings.resolve('KeyE'), 'KeyE');
    assert.equal(bindings.resolve('KeyR'), 'KeyR');
  });

  it('have readable names', () => {
    assert.deepEqual(['KeyA', 'ShiftLeft', 'Numpad4', 'BracketLeft'].map(keyName),
      ['A', 'Shift', 'Num 4', '[']);
  });
});
