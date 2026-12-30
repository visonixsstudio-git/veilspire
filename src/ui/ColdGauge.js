import { make } from './dom.js';

// A thermometer beside the health bars and frost creeping in at the edges of
// the screen. Neither is there until it gets cold.

export class ColdGauge {
  constructor(hudEl, warmth) {
    this.warmth = warmth;
    const style = make('style', '', `
      #cold { position: absolute; left: calc(100% + 11px); bottom: 0; width: 8px; height: 100%;
        min-height: 38px; border-radius: 5px; background: rgba(10,14,24,0.65);
        border: 1px solid rgba(200,215,240,0.4); opacity: 0; transition: opacity 0.5s; }
      #cold.show { opacity: 1; }
      #cold .level { position: absolute; left: 0; right: 0; bottom: 0; border-radius: 4px;
        background: linear-gradient(180deg, #ffd08a, #f0803a); transition: height 0.2s linear; }
      #cold.cold .level { background: linear-gradient(180deg, #d9f2ff, #63b4e6); }
      #cold.freezing, #cold.frozen { animation: coldpulse 1s ease-in-out infinite; }
      #cold .flake { position: absolute; left: 50%; bottom: calc(100% + 3px); transform: translateX(-50%);
        font-size: 12px; line-height: 1; color: #d6ecff; text-shadow: 0 0 7px rgba(120,190,240,0.9); }
      @keyframes coldpulse { 50% { box-shadow: 0 0 12px 2px rgba(130,205,255,0.95); } }
      #rime { position: absolute; inset: 0; opacity: 0;
        background: radial-gradient(ellipse at center, transparent 48%, rgba(214,236,255,0.32) 82%,
          rgba(236,247,255,0.75) 100%); }
    `);
    this.rime = make('div', '');
    this.rime.id = 'rime';
    hudEl.prepend(style, this.rime);

    this.el = make('div', '');
    this.el.id = 'cold';
    this.el.title = 'Warmth';
    this.level = make('div', 'level');
    this.el.append(this.level, make('div', 'flake', '❄'));
    hudEl.querySelector('#bars').append(this.el);
  }

  update() {
    const { value, stage, chill } = this.warmth;
    this.el.className = value < 99 ? `show ${stage} ${stage === 'warm' ? '' : 'cold'}` : '';
    this.level.style.height = `${value}%`;
    this.rime.style.opacity = chill.toFixed(3);
  }
}
