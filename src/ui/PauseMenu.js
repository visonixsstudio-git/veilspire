// The pause menu. It only draws itself and reports what was chosen; stopping
// and restarting the game is main's business.

// Escape first releases the mouse, and some browsers then deliver the key as
// well. Without this the menu would close in the same breath it opened.
const IGNORE_ESCAPE = 0.3;

export class PauseMenu {
  constructor(container, { onResume, onSettings, onQuit }) {
    this.open = false;
    this.onResume = onResume;
    this._shownFor = 0;

    const el = document.createElement('div');
    el.id = 'pausemenu';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Game paused');
    el.innerHTML = `
      <style>
        #pausemenu { position: absolute; inset: 0; z-index: 70; display: none;
          align-items: center; justify-content: center; font-family: Georgia, serif;
          background: rgba(4,7,14,0.66); backdrop-filter: blur(4px); }
        #pausemenu.open { display: flex; }
        #pausemenu .sheet { width: min(330px, 88vw); padding: 26px 28px 28px; text-align: center;
          border-radius: 16px; border: 1px solid rgba(190,210,235,0.35); color: #e8f0fa;
          background: linear-gradient(180deg, rgba(18,26,44,0.96), rgba(9,13,24,0.96));
          box-shadow: 0 20px 70px rgba(0,0,0,0.7); }
        #pausemenu h2 { font-weight: normal; font-variant: small-caps; font-size: 24px;
          letter-spacing: 8px; margin: 0 0 6px 8px; }
        #pausemenu .where { font-size: 12.5px; color: #93a8c4; margin-bottom: 20px; }
        #pausemenu button { display: block; width: 100%; margin-top: 10px; padding: 12px;
          border-radius: 10px; border: 1px solid rgba(190,210,235,0.32); cursor: pointer;
          background: rgba(90,130,190,0.18); color: #e8f0fa; font: 15px Georgia, serif;
          letter-spacing: 1px; }
        #pausemenu button:hover, #pausemenu button:focus-visible {
          background: rgba(90,130,190,0.42); border-color: rgba(225,238,255,0.75); outline: none; }
      </style>
      <div class="sheet">
        <h2>paused</h2>
        <div class="where"></div>
        <button type="button" class="resume">Resume</button>
        <button type="button" class="settings">Settings</button>
        <button type="button" class="quit">Save and Quit to Title</button>
      </div>
    `;
    container.appendChild(el);
    this.el = el;
    this.whereEl = el.querySelector('.where');
    this.resumeBtn = el.querySelector('.resume');
    this.resumeBtn.addEventListener('click', () => this.onResume());
    el.querySelector('.settings').addEventListener('click', () => onSettings());
    el.querySelector('.quit').addEventListener('click', () => onQuit());
  }

  show(where = '') {
    this.open = true;
    this._shownFor = 0;
    this.whereEl.textContent = where;
    this.el.classList.add('open');
    this.resumeBtn.focus();
  }

  hide() {
    this.open = false;
    this.el.classList.remove('open');
    document.activeElement?.blur?.();
  }

  update(dt, input) {
    this._shownFor += dt;
    if (this._shownFor > IGNORE_ESCAPE && input.wasPressed('Escape')) this.onResume();
  }
}
