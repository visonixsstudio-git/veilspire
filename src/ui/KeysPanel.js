import { ACTIONS, keyName } from '../core/KeyBindings.js';

// Anything in the interface that names a key marks it with data-key and the
// action's default code; this writes in the key it is really on.
export function labelKeys(root, bindings) {
  for (const el of root.querySelectorAll('[data-key]')) {
    el.textContent = bindings.name(el.dataset.key);
  }
}

// The list of keys, opened from the settings. Click an action, press a key.
export class KeysPanel {
  constructor(container, bindings) {
    this.bindings = bindings;
    this.open = false;
    this._waiting = null;
    this._returnTo = null;

    const el = document.createElement('div');
    el.id = 'keyspanel';
    el.className = 'over-title';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Change keys');
    el.innerHTML = `
      <style>
        #keyspanel { position: absolute; inset: 0; z-index: 90; display: none;
          align-items: safe center; justify-content: center; overflow-y: auto; padding: 16px;
          touch-action: pan-y; font-family: Georgia, serif; background: rgba(4,7,14,0.8); }
        #keyspanel.open { display: flex; }
        #keyspanel .sheet { width: min(720px, 94vw); padding: 24px 28px; color: #e8f0fa;
          border-radius: 16px; border: 1px solid rgba(190,210,235,0.35);
          background: linear-gradient(180deg, rgba(18,26,44,0.99), rgba(9,13,24,0.99)); }
        #keyspanel h2 { font-weight: normal; font-variant: small-caps; font-size: 22px;
          letter-spacing: 7px; }
        #keyspanel .say { min-height: 20px; margin: 8px 0 12px; font-size: 13px; color: #ffd27a; }
        #keyspanel .list { display: grid; gap: 6px 26px;
          grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); }
        #keyspanel .bind { display: flex; align-items: center; justify-content: space-between;
          font-size: 14px; }
        #keyspanel button { padding: 7px 12px; border-radius: 8px; cursor: pointer;
          border: 1px solid rgba(190,210,235,0.32); background: rgba(90,130,190,0.18);
          color: #e8f0fa; font: 13.5px Georgia, serif; }
        #keyspanel .bind button { min-width: 104px; }
        #keyspanel .bind button.moved { color: #ffd27a; }
        #keyspanel button:hover, #keyspanel button:focus-visible { background: rgba(90,130,190,0.42); }
        #keyspanel button.waiting { background: rgba(200,150,60,0.35); border-color: #ffd27a; }
        #keyspanel .buttons { display: flex; gap: 10px; margin-top: 20px; }
        #keyspanel .buttons button { flex: 1; padding: 11px; }
      </style>
      <div class="sheet">
        <h2>keys</h2>
        <div class="say" role="status"></div>
        <div class="list"></div>
        <div class="buttons">
          <button type="button" class="reset">Default Keys</button>
          <button type="button" class="done">Done</button>
        </div>
      </div>
    `;
    container.appendChild(el);
    this.el = el;
    this.sayEl = el.querySelector('.say');
    this.doneBtn = el.querySelector('.done');
    this.buttons = new Map();

    const list = el.querySelector('.list');
    for (const { code, label } of ACTIONS) {
      const row = document.createElement('div');
      row.className = 'bind';
      row.innerHTML = '<span></span><button type="button"></button>';
      row.firstElementChild.textContent = label;
      const button = row.lastElementChild;
      button.setAttribute('aria-label', `Change key for ${label}`);
      button.addEventListener('click', () => this._wait(code));
      this.buttons.set(code, button);
      list.appendChild(row);
    }
    el.querySelector('.reset').addEventListener('click', () => {
      this._waiting = null;
      bindings.reset();
      this._say('All keys are back to normal.');
      this.refresh();
    });
    this.doneBtn.addEventListener('click', () => this.hide());

    // Ahead of every other listener: while waiting, the next key press belongs
    // to this panel alone
    window.addEventListener('keydown', (e) => this._onKey(e), true);
  }

  show() {
    this.open = true;
    this._waiting = null;
    this._returnTo = document.activeElement;
    this.el.classList.add('open');
    this._say('Choose an action, then press its new key.');
    this.refresh();
    this.doneBtn.focus();
  }

  hide() {
    this.open = false;
    this._waiting = null;
    this.el.classList.remove('open');
    this._returnTo?.focus?.();
  }

  refresh() {
    for (const [code, button] of this.buttons) {
      const waiting = code === this._waiting;
      button.textContent = waiting ? 'Press a key…' : this.bindings.name(code);
      button.classList.toggle('waiting', waiting);
      button.classList.toggle('moved', this.bindings.keys[code] !== code);
    }
  }

  update(input) {
    if (input.wasPressed('Escape')) this.hide();
  }

  _say(text) { this.sayEl.textContent = text; }

  _wait(code) {
    this._waiting = code;
    this._say('Press the new key, or Esc to leave it as it is.');
    this.refresh();
  }

  _onKey(e) {
    if (!this.open || !this._waiting) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat) return;
    const action = this._waiting;
    if (e.code === 'Escape') {
      this._waiting = null;
      this._say('Left as it was.');
      this.refresh();
      return;
    }
    const { ok, swapped } = this.bindings.rebind(action, e.code);
    if (!ok) {
      this._say('That key is needed for something else. Try another.');
      return;
    }
    this._waiting = null;
    this._say(swapped
      ? `${swapped.label} was on ${keyName(e.code)}, so it moved to ${this.bindings.name(swapped.code)}.`
      : 'Saved.');
    this.refresh();
  }
}
