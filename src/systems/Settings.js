// How the player likes the game to look, sound and handle. These belong to the
// person and the machine rather than to a journey, so they sit outside the save
// slots and survive starting over.

const SETTINGS_KEY = 'veilspire.settings';

export const GRAPHICS = ['auto', 'ultra', 'high', 'medium', 'low'];
export const TOUCH_MODES = ['auto', 'on', 'off'];

const oneOf = (list) => (v) => list.includes(v);
const between = (lo, hi) => (v) => Number.isFinite(v) && v >= lo && v <= hi;

const RULES = {
  volume: { start: 0.5, ok: between(0, 1) },
  graphics: { start: 'auto', ok: oneOf(GRAPHICS) },
  touch: { start: 'auto', ok: oneOf(TOUCH_MODES) },
  sensitivity: { start: 1, ok: between(0.2, 3) },
  invertY: { start: false, ok: (v) => typeof v === 'boolean' },
  // Moved keys, by action. KeyBindings knows which ones make sense.
  keys: { start: {}, ok: (v) => !!v && typeof v === 'object' && !Array.isArray(v) },
};

export class Settings {
  constructor() {
    this.values = {};
    this._watchers = [];
    for (const [name, rule] of Object.entries(RULES)) this.values[name] = rule.start;
    this._load();
  }

  get(name) { return this.values[name]; }

  // Returns false for a value that makes no sense, which leaves the old one
  set(name, value) {
    if (!RULES[name]?.ok(value)) return false;
    if (this.values[name] === value) return true;
    this.values[name] = value;
    this._save();
    for (const watcher of this._watchers) watcher(name, value);
    return true;
  }

  onChange(watcher) { this._watchers.push(watcher); }

  reset() {
    for (const [name, rule] of Object.entries(RULES)) this.set(name, rule.start);
  }

  _save() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.values));
    } catch { /* storage unavailable — they last until the page closes */ }
  }

  _load() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(SETTINGS_KEY)); } catch { /* start over */ }
    for (const [name, value] of Object.entries(saved ?? {})) {
      if (RULES[name]?.ok(value)) this.values[name] = value;
    }
  }
}

export const settings = new Settings();
