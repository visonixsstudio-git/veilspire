import { activeSlot, slotInfo, SLOTS } from '../systems/SaveStore.js';
import { SlotList, formatPlayTime } from './SlotList.js';

// The first thing on screen: the academy at a distance, and a choice of which
// journey to take up. The world behind it is the real one, already loaded from
// the last slot played, so continuing that one is instant.

export class TitleScreen {
  constructor(container, { onContinue, onNew, onSettings }) {
    this.container = container;
    this.onContinue = onContinue;
    this.onNew = onNew;
    this.open = false;

    const el = document.createElement('div');
    el.id = 'titlescreen';
    el.innerHTML = `
      <style>
        #titlescreen { position: absolute; inset: 0; z-index: 70; display: none;
          flex-direction: column; align-items: center; justify-content: safe center; gap: 26px;
          overflow-y: auto; padding: 24px 16px; touch-action: pan-y; text-align: center;
          font-family: Georgia, serif; color: #e8f0fa;
          background: linear-gradient(180deg, rgba(5,8,18,0.62), rgba(5,8,18,0.18) 45%, rgba(5,8,18,0.72)); }
        #titlescreen.open { display: flex; }
        #titlescreen h1 { font-weight: normal; font-variant: small-caps; margin-left: 0.28em;
          font-size: clamp(38px, 9vw, 92px); letter-spacing: 0.28em; color: #f4f8ff;
          text-shadow: 0 4px 34px rgba(90,150,235,0.75); }
        #titlescreen .menu { display: flex; flex-direction: column; gap: 11px; width: min(290px, 84vw); }
        #titlescreen .menu button { padding: 12px 18px; border-radius: 10px; cursor: pointer;
          border: 1px solid rgba(190,210,235,0.35); background: rgba(10,16,30,0.68);
          color: #e8f0fa; font: 16px Georgia, serif; letter-spacing: 1.5px; }
        #titlescreen .menu button:hover, #titlescreen .menu button:focus-visible {
          background: rgba(70,110,175,0.6); border-color: rgba(225,238,255,0.8); outline: none; }
        #titlescreen .menu small { display: block; margin-top: 4px; font-size: 12px;
          letter-spacing: 0.4px; color: #a9bbd3; }
        #titlescreen [hidden] { display: none !important; }
        /* Nothing from the game itself shows through until it starts */
        .at-title > :not(canvas):not(#titlescreen):not(.over-title) { visibility: hidden; }
      </style>
      <h1>veilspire</h1>
      <div class="menu main">
        <button type="button" class="continue">Continue<small></small></button>
        <button type="button" class="new">New Game</button>
        <button type="button" class="saves">Saved Games</button>
        <button type="button" class="settings">Settings</button>
      </div>
      <div class="slots" hidden></div>
      <div class="menu back" hidden><button type="button">Back</button></div>
    `;
    container.appendChild(el);
    this.el = el;
    this.mainMenu = el.querySelector('.main');
    this.slotsEl = el.querySelector('.slots');
    this.backMenu = el.querySelector('.back');
    this.continueBtn = el.querySelector('.continue');
    this.newBtn = el.querySelector('.new');
    this.savesBtn = el.querySelector('.saves');

    this.slotList = new SlotList(this.slotsEl, {
      current: activeSlot(),
      onContinue: (slot) => this.onContinue(slot),
      onNew: (slot) => this.onNew(slot),
    });
    this.continueBtn.addEventListener('click', () => this.onContinue(activeSlot()));
    this.newBtn.addEventListener('click', () => {
      // Never write over a journey: with every slot taken, the player chooses
      const free = SLOTS.find((slot) => slotInfo(slot).empty);
      if (free) this.onNew(free);
      else this.showSlots(true);
    });
    el.querySelector('.settings').addEventListener('click', () => onSettings());
    this.savesBtn.addEventListener('click', () => this.showSlots(true));
    this.backMenu.addEventListener('click', () => this.showSlots(false));
  }

  show() {
    this.open = true;
    this.el.classList.add('open');
    this.container.classList.add('at-title');
    this.showSlots(false);
  }

  close() {
    this.open = false;
    this.el.classList.remove('open');
    this.container.classList.remove('at-title');
  }

  showSlots(on) {
    this.mainMenu.hidden = on;
    this.slotsEl.hidden = !on;
    this.backMenu.hidden = !on;
    if (on) {
      this.slotList.refresh();
      this.backMenu.querySelector('button').focus();
      return;
    }
    const last = slotInfo(activeSlot());
    this.continueBtn.hidden = last.empty;
    this.savesBtn.hidden = SLOTS.every((slot) => slotInfo(slot).empty);
    this.continueBtn.querySelector('small').textContent = [
      `Level ${last.level}`, last.place, formatPlayTime(last.playTime),
    ].filter(Boolean).join(' · ');
    (last.empty ? this.newBtn : this.continueBtn).focus();
  }

  update(input) {
    if (input.wasPressed('Escape') && !this.slotsEl.hidden) this.showSlots(false);
  }
}
