// Which key does what. The game always asks about the default key — KeyF means
// "interact" everywhere in the code — and Input passes every real key press
// through here first, so nothing else has to know that keys can move.

export const ACTIONS = [
  { code: 'KeyW', label: 'Move forward' },
  { code: 'KeyS', label: 'Move back' },
  { code: 'KeyA', label: 'Move left' },
  { code: 'KeyD', label: 'Move right' },
  { code: 'ShiftLeft', label: 'Sprint' },
  { code: 'Space', label: 'Jump / fly up' },
  { code: 'KeyQ', label: 'Dodge' },
  { code: 'KeyG', label: 'Broom' },
  { code: 'KeyF', label: 'Interact' },
  { code: 'Tab', label: 'Lock on' },
  { code: 'KeyI', label: 'Character' },
  { code: 'KeyJ', label: 'Journal' },
  { code: 'KeyP', label: 'Pause' },
  { code: 'KeyZ', label: 'Arc Bolt / fly down' },
  { code: 'KeyX', label: 'Ward' },
  { code: 'KeyE', label: 'Force Push' },
  { code: 'KeyR', label: 'Ember Burst' },
  { code: 'KeyC', label: 'Frost Lash' },
  { code: 'KeyV', label: 'Levitate' },
  { code: 'KeyT', label: 'Veilbreak' },
  { code: 'KeyB', label: 'Oathlight' },
  { code: 'KeyN', label: 'Bloodtithe' },
];

const IS_ACTION = new Set(ACTIONS.map((a) => a.code));

const NAMES = {
  Space: 'Space', Tab: 'Tab',
  ShiftLeft: 'Shift', ShiftRight: 'Right Shift',
  ControlLeft: 'Ctrl', ControlRight: 'Right Ctrl',
  Comma: ',', Period: '.', Semicolon: ';', Minus: '-', Equal: '=',
  BracketLeft: '[', BracketRight: ']', Backslash: '\\', Backquote: '`',
};

// Arrows, numbers, Escape, / and the function keys already have fixed jobs, and
// Alt and the Windows key belong to the system.
export function canBind(code) {
  return code in NAMES || /^Key[A-Z]$/.test(code) || /^Numpad[0-9]$/.test(code);
}

export function keyName(code) {
  if (NAMES[code]) return NAMES[code];
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Numpad')) return `Num ${code.slice(6)}`;
  return code;
}

export class KeyBindings {
  constructor(settings) {
    this.settings = settings;
    this.onChange = null;
    this._build(settings.get('keys'));
    settings.onChange((name, value) => {
      if (name !== 'keys') return;
      this._build(value);
      this.onChange?.();
    });
  }

  // saved holds only the actions that were moved
  _build(saved) {
    this.keys = {};
    for (const { code } of ACTIONS) {
      this.keys[code] = canBind(String(saved[code])) ? saved[code] : code;
    }
    // Two actions on one key would leave one of them unreachable
    if (new Set(Object.values(this.keys)).size < ACTIONS.length) {
      for (const { code } of ACTIONS) this.keys[code] = code;
    }
    this._actions = new Map(Object.entries(this.keys).map(([action, key]) => [key, action]));
  }

  // The action a real key stands for, the key itself if it has a fixed job, or
  // null for a default key whose action has moved elsewhere
  resolve(key) {
    return this._actions.get(key) ?? (IS_ACTION.has(key) ? null : key);
  }

  name(action) { return keyName(this.keys[action] ?? action); }

  // Put an action on a key. If something else was there the two trade places,
  // and that other action is returned so the player can be told.
  rebind(action, key) {
    if (!IS_ACTION.has(action) || !canBind(key)) return { ok: false, swapped: null };
    const swapped = ACTIONS.find((a) => a.code !== action && this.keys[a.code] === key) ?? null;
    const next = { ...this.keys, [action]: key };
    if (swapped) next[swapped.code] = this.keys[action];
    this.settings.set('keys', Object.fromEntries(
      Object.entries(next).filter(([code, to]) => code !== to),
    ));
    return { ok: true, swapped };
  }

  reset() { this.settings.set('keys', {}); }
}
