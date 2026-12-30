import { SLOTS, slotInfo, eraseSlot } from '../systems/SaveStore.js';

// The three save slots as a row of cards. Whoever shows the list decides what
// continuing and starting over actually do.

export function formatPlayTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  if (minutes < 1) return 'just begun';
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

const STYLE = `
  .slotlist { display: flex; flex-wrap: wrap; gap: 14px; justify-content: center; }
  .slotcard { width: 210px; padding: 16px 18px; border-radius: 12px; text-align: left;
    border: 1px solid rgba(190,210,235,0.28); background: rgba(12,18,32,0.72);
    color: #dbe6f5; font-family: Georgia, serif; }
  .slotcard.current { border-color: rgba(255,210,122,0.6); }
  .slotcard .num { font-size: 11px; letter-spacing: 3px; color: #8fa5c2; }
  .slotcard .lvl { font-size: 19px; margin: 6px 0 4px; color: #ffe6b0; }
  .slotcard .info { font-size: 12.5px; line-height: 1.6; color: #a9bbd3; min-height: 60px; }
  .slotcard button { display: block; width: 100%; margin-top: 8px; padding: 9px 10px;
    border-radius: 8px; border: 1px solid rgba(190,210,235,0.3); cursor: pointer;
    background: rgba(90,130,190,0.2); color: #e6eefa; font: 13.5px Georgia, serif; }
  .slotcard button:hover, .slotcard button:focus-visible { background: rgba(90,130,190,0.42); }
  .slotcard button.erase { background: none; border-color: transparent; color: #8fa5c2;
    font-size: 12px; padding: 5px; }
  .slotcard button.erase:hover { color: #ffb3a0; }
  .slotcard button.sure { background: rgba(170,60,40,0.4); color: #ffd9cf; }
`;

export class SlotList {
  constructor(parent, { current, onContinue, onNew }) {
    this.current = current;
    this.onContinue = onContinue;
    this.onNew = onNew;
    this.el = document.createElement('div');
    this.el.innerHTML = `<style>${STYLE}</style><div class="slotlist"></div>`;
    this.list = this.el.querySelector('.slotlist');
    parent.appendChild(this.el);
    this.refresh();
  }

  refresh() {
    this.list.replaceChildren(...SLOTS.map((slot) => this._card(slotInfo(slot))));
  }

  _card(info) {
    const card = document.createElement('div');
    card.className = 'slotcard';
    card.classList.toggle('current', info.slot === this.current && !info.empty);
    const line = (cls, text) => {
      const d = document.createElement('div');
      d.className = cls;
      d.textContent = text;
      card.appendChild(d);
      return d;
    };
    line('num', `SLOT ${info.slot}`);
    if (info.empty) {
      line('lvl', 'Empty');
      line('info', 'A new wizard could begin here.');
      this._button(card, 'New game', () => this.onNew(info.slot));
      return card;
    }
    line('lvl', `Level ${info.level}`);
    const details = line('info', '');
    details.append(
      ...[info.place, formatPlayTime(info.playTime),
        info.savedAt ? new Date(info.savedAt).toLocaleDateString() : '']
        .filter(Boolean)
        .map((text) => Object.assign(document.createElement('div'), { textContent: text })),
    );
    this._button(card, 'Continue', () => this.onContinue(info.slot));
    this._askTwice(card, 'Erase', 'Erase for good?', () => {
      eraseSlot(info.slot);
      this.refresh();
    });
    return card;
  }

  _button(card, label, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', onClick);
    card.appendChild(b);
    return b;
  }

  // Erasing takes a second press, and the offer lapses if you hesitate
  _askTwice(card, label, question, onSure) {
    let timer = 0;
    const b = this._button(card, label, () => {
      if (timer) {
        clearTimeout(timer);
        onSure();
        return;
      }
      b.textContent = question;
      b.classList.add('sure');
      timer = setTimeout(() => {
        timer = 0;
        b.textContent = label;
        b.classList.remove('sure');
      }, 3500);
    });
    b.classList.add('erase');
  }
}
