import { GRAPHICS, TOUCH_MODES } from '../systems/Settings.js';
import { KeysPanel } from './KeysPanel.js';

// Settings, opened over the title screen or the pause menu. Everything takes
// effect as it is changed except the touch buttons, which are laid out while
// the page loads.

const LABELS = {
  auto: 'Automatic', ultra: 'Ultra', high: 'High', medium: 'Medium', low: 'Low',
  on: 'Always on', off: 'Always off',
};

const options = (names) => names
  .map((name) => `<option value="${name}">${LABELS[name]}</option>`).join('');

export class SettingsPanel {
  constructor(container, settings, { bindings, needsReload, onReload }) {
    this.settings = settings;
    this.needsReload = needsReload;
    this.open = false;
    this._returnTo = null;

    const el = document.createElement('div');
    el.id = 'settingspanel';
    el.className = 'over-title';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Settings');
    el.innerHTML = `
      <style>
        #settingspanel { position: absolute; inset: 0; z-index: 80; display: none;
          align-items: safe center; justify-content: center; overflow-y: auto; padding: 16px;
          touch-action: pan-y; font-family: Georgia, serif; background: rgba(4,7,14,0.72);
          backdrop-filter: blur(5px); }
        #settingspanel.open { display: flex; }
        #settingspanel .sheet { width: min(520px, 94vw); padding: 24px 28px; color: #e8f0fa;
          border-radius: 16px; border: 1px solid rgba(190,210,235,0.35);
          background: linear-gradient(180deg, rgba(18,26,44,0.98), rgba(9,13,24,0.98));
          box-shadow: 0 20px 70px rgba(0,0,0,0.7); }
        #settingspanel h2 { font-weight: normal; font-variant: small-caps; font-size: 22px;
          letter-spacing: 7px; margin-bottom: 14px; }
        #settingspanel .set { display: flex; align-items: center; gap: 14px; min-height: 44px;
          border-bottom: 1px solid rgba(190,210,235,0.1); font-size: 14.5px; }
        #settingspanel .set span:first-child { flex: 1; }
        #settingspanel .val { width: 46px; text-align: right; color: #9fd0ff; font-size: 13px; }
        #settingspanel input[type=range] { width: min(170px, 34vw); accent-color: #7fb4f0;
          touch-action: none; }
        #settingspanel input[type=checkbox] { width: 20px; height: 20px; accent-color: #7fb4f0; }
        #settingspanel select { padding: 7px 10px; border-radius: 8px; color: #e8f0fa;
          background: #16203a; border: 1px solid rgba(190,210,235,0.35); font: 14px Georgia, serif; }
        #settingspanel .note { font-size: 12.5px; color: #ffd27a; padding: 10px 0 0; }
        #settingspanel .buttons { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 20px; }
        #settingspanel button { flex: 1; padding: 11px 14px; border-radius: 10px; cursor: pointer;
          border: 1px solid rgba(190,210,235,0.32); background: rgba(90,130,190,0.18);
          color: #e8f0fa; font: 14px Georgia, serif; }
        #settingspanel .set button { flex: none; padding: 7px 14px; }
        #settingspanel button:hover, #settingspanel button:focus-visible {
          background: rgba(90,130,190,0.42); }
        #settingspanel [hidden] { display: none; }
      </style>
      <div class="sheet">
        <h2>settings</h2>
        <label class="set"><span>Volume</span>
          <input type="range" data-set="volume" min="0" max="1" step="0.05">
          <span class="val"></span></label>
        <label class="set"><span>Graphics</span>
          <select data-set="graphics">${options(GRAPHICS)}</select></label>
        <label class="set"><span>Look sensitivity</span>
          <input type="range" data-set="sensitivity" min="0.2" max="3" step="0.1">
          <span class="val"></span></label>
        <label class="set"><span>Invert up and down</span>
          <input type="checkbox" data-set="invertY"></label>
        <label class="set"><span>Touch buttons</span>
          <select data-set="touch">${options(TOUCH_MODES)}</select></label>
        <div class="set"><span>Keys</span>
          <button type="button" class="keys">Change Keys</button></div>
        <div class="note" hidden>The touch buttons change when the game is loaded again.</div>
        <div class="buttons">
          <button type="button" class="reset">Reset All</button>
          <button type="button" class="reload" hidden>Reload Now</button>
          <button type="button" class="done">Done</button>
        </div>
      </div>
    `;
    container.appendChild(el);
    this.el = el;
    this.keysPanel = new KeysPanel(container, bindings);
    el.querySelector('.keys').addEventListener('click', () => this.keysPanel.show());
    this.fields = [...el.querySelectorAll('[data-set]')];
    this.noteEl = el.querySelector('.note');
    this.reloadBtn = el.querySelector('.reload');
    this.doneBtn = el.querySelector('.done');

    for (const field of this.fields) {
      field.addEventListener('input', () => {
        const value = field.type === 'checkbox' ? field.checked
          : field.type === 'range' ? Number(field.value) : field.value;
        settings.set(field.dataset.set, value);
        this.refresh();
      });
    }
    el.querySelector('.reset').addEventListener('click', () => {
      settings.reset();
      this.refresh();
    });
    this.reloadBtn.addEventListener('click', () => onReload());
    this.doneBtn.addEventListener('click', () => this.hide());
  }

  show() {
    this.open = true;
    this._returnTo = document.activeElement;
    this.el.classList.add('open');
    this.refresh();
    this.doneBtn.focus();
  }

  hide() {
    this.open = false;
    this.el.classList.remove('open');
    this._returnTo?.focus?.();
  }

  refresh() {
    for (const field of this.fields) {
      const value = this.settings.get(field.dataset.set);
      if (field.type === 'checkbox') field.checked = value;
      else field.value = String(value);
      const readout = field.parentElement.querySelector('.val');
      if (readout) readout.textContent = `${Math.round(value * 100)}%`;
    }
    const reload = this.needsReload();
    this.noteEl.hidden = !reload;
    this.reloadBtn.hidden = !reload;
  }

  update(input) {
    if (this.keysPanel.open) this.keysPanel.update(input);
    else if (input.wasPressed('Escape')) this.hide();
  }
}
