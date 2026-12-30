import { make } from './dom.js';

// Falling asleep: the screen goes dark, something happens while nobody is
// looking, and the light comes back.

const FADE = 900; // ms each way

export class Slumber {
  constructor(container) {
    this.asleep = false;
    this.el = make('div', '');
    this.el.style.cssText = `position: absolute; inset: 0; background: #05070d; opacity: 0;
      transition: opacity ${FADE}ms ease; pointer-events: none; display: flex;
      align-items: center; justify-content: center; color: rgba(214, 226, 244, 0.85);
      font: 17px Georgia, serif; letter-spacing: 3px; z-index: 5;`;
    container.append(this.el);
  }

  // `meanwhile` runs in the dark, `after` once it is light again
  sleep(text, meanwhile, after) {
    if (this.asleep) return;
    this.asleep = true;
    this.el.textContent = text;
    this.el.style.opacity = '1';
    setTimeout(() => {
      meanwhile();
      setTimeout(() => {
        this.el.style.opacity = '0';
        this.asleep = false;
        after?.();
      }, FADE);
    }, FADE + 200);
  }
}
