import '../setup-localstorage.js';
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { Settings } from '../../src/systems/Settings.js';

describe('Settings', () => {
  beforeEach(() => localStorage.clear());

  it('remembers changes', () => {
    const first = new Settings();
    first.set('volume', 0.2);
    first.set('graphics', 'low');
    const second = new Settings();
    assert.equal(second.get('volume'), 0.2);
    assert.equal(second.get('graphics'), 'low');
    assert.equal(second.get('touch'), 'auto');
  });

  it('refuses values that make no sense', () => {
    const settings = new Settings();
    assert.equal(settings.set('volume', 7), false);
    assert.equal(settings.set('graphics', 'cinema'), false);
    assert.equal(settings.set('nonsense', 1), false);
    assert.equal(settings.get('volume'), 0.5);
  });

  it('drops bad saved values one at a time', () => {
    localStorage.setItem('veilspire.settings', JSON.stringify({
      volume: 'loud', sensitivity: 2,
    }));
    const settings = new Settings();
    assert.equal(settings.get('volume'), 0.5);
    assert.equal(settings.get('sensitivity'), 2);
  });

  it('tells watchers only about real changes', () => {
    const settings = new Settings();
    const seen = [];
    settings.onChange((name, value) => seen.push([name, value]));
    settings.set('invertY', true);
    settings.set('invertY', true);
    settings.reset();
    assert.deepEqual(seen, [['invertY', true], ['invertY', false]]);
  });
});
