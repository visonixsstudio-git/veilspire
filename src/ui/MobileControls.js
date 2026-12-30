// Touch controls share the keyboard-shaped Input API so gameplay systems do
// not need separate mobile branches.

import { prefersTouchLayout } from '../util/deviceProfile.js';

const MOVE_KEYS = ['KeyW', 'KeyS', 'KeyA', 'KeyD'];
const HELD_KEYS = [...MOVE_KEYS, 'ShiftLeft'];

export function isTouchDevice() {
  return prefersTouchLayout();
}

export function stickDirections(nx, ny, deadZone = 0.28) {
  return {
    forward: ny < -deadZone,
    back: ny > deadZone,
    left: nx < -deadZone,
    right: nx > deadZone,
    sprint: Math.hypot(nx, ny) > 0.85,
  };
}

export class MobileControls {
  constructor(container, input) {
    this.input = input;
    this.enabled = isTouchDevice();
    this.root = null;
    this._stick = {
      active: false, id: null, ox: 0, oy: 0, nx: 0, ny: 0,
    };
    this._look = {
      active: false, id: null, x: 0, y: 0,
    };
    this._wasSuspended = false;

    if (!this.enabled) return;

    input.touchMode = true;
    document.documentElement.classList.add('touch-ui');
    document.body?.classList.add('touch-ui');

    const el = document.createElement('div');
    el.id = 'mobile-controls';
    el.setAttribute('aria-label', 'Touch game controls');
    el.innerHTML = `
      <style>
        #mobile-controls {
          position: fixed;
          inset: 0;
          width: 100vw;
          height: 100%;
          height: 100dvh;
          overflow: hidden;
          z-index: 40;
          pointer-events: none;
          color: #e8f0fa;
          font-family: system-ui, -apple-system, sans-serif;
          user-select: none;
          -webkit-user-select: none;
          touch-action: none;
        }
        #mobile-controls * {
          box-sizing: border-box;
          touch-action: none;
          -webkit-tap-highlight-color: transparent;
        }
        #mc-stick-zone {
          position: absolute;
          left: 0;
          bottom: 0;
          width: 46%;
          height: 48%;
          pointer-events: auto;
        }
        #mc-stick-base {
          position: absolute;
          left: max(18px, env(safe-area-inset-left));
          bottom: max(22px, env(safe-area-inset-bottom));
          width: 128px;
          height: 128px;
          border: 2px solid rgba(190, 210, 240, 0.28);
          border-radius: 50%;
          background: rgba(8, 14, 28, 0.38);
          box-shadow: inset 0 0 24px rgba(0, 0, 0, 0.35);
        }
        #mc-stick-knob {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 54px;
          height: 54px;
          margin: -27px 0 0 -27px;
          border: 2px solid rgba(230, 240, 255, 0.55);
          border-radius: 50%;
          background: radial-gradient(circle at 35% 30%,
            rgba(210, 230, 255, 0.78), rgba(90, 120, 170, 0.55));
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.45);
        }
        #mc-stick-base.active #mc-stick-knob {
          background: radial-gradient(circle at 35% 30%,
            rgba(240, 248, 255, 0.96), rgba(120, 160, 220, 0.72));
        }
        #mc-look-zone {
          position: absolute;
          top: 0;
          right: 0;
          width: 54%;
          height: 62%;
          pointer-events: auto;
        }
        #mc-look-zone::after {
          content: 'SWIPE TO LOOK';
          position: absolute;
          right: max(18px, env(safe-area-inset-right));
          top: 48%;
          color: rgba(220, 235, 250, 0.26);
          font-size: 9px;
          letter-spacing: 2px;
        }
      </style>

      <div id="mc-stick-zone" aria-label="Move">
        <div id="mc-stick-base"><div id="mc-stick-knob"></div></div>
      </div>
      <div id="mc-look-zone" aria-label="Swipe to look"></div>

    `;

    container.appendChild(el);
    this.root = el;
    this.stickBase = el.querySelector('#mc-stick-base');
    this.stickKnob = el.querySelector('#mc-stick-knob');
    this.stickZone = el.querySelector('#mc-stick-zone');
    this.lookZone = el.querySelector('#mc-look-zone');

    this._bindStick();
    this._bindLook();

    el.addEventListener('contextmenu', (event) => event.preventDefault());
    document.addEventListener('gesturestart', (event) => event.preventDefault(), {
      passive: false,
    });
    const reset = () => this._resetControls();
    window.addEventListener('blur', reset);
    window.addEventListener('orientationchange', reset);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) reset();
    });
  }

  _bindStick() {
    const radius = 40;
    this.stickZone.addEventListener('pointerdown', (event) => {
      if (this._stick.active) return;
      this._stick.active = true;
      this._stick.id = event.pointerId;
      try {
        this.stickZone.setPointerCapture?.(event.pointerId);
      } catch {
        // Some embedded WebViews report a pointer after it is no longer
        // capturable. Movement still works while it remains over the zone.
      }
      const rect = this.stickBase.getBoundingClientRect();
      this._stick.ox = rect.left + rect.width / 2;
      this._stick.oy = rect.top + rect.height / 2;
      this.stickBase.classList.add('active');
      this._moveStick(event.clientX, event.clientY, radius);
      event.preventDefault();
    });
    this.stickZone.addEventListener('pointermove', (event) => {
      if (!this._stick.active || event.pointerId !== this._stick.id) return;
      this._moveStick(event.clientX, event.clientY, radius);
      event.preventDefault();
    });
    const end = (event) => {
      if (!this._stick.active || event.pointerId !== this._stick.id) return;
      this._stick.active = false;
      this._stick.id = null;
      this._stick.nx = 0;
      this._stick.ny = 0;
      this.stickKnob.style.transform = 'translate(0, 0)';
      this.stickBase.classList.remove('active');
      this._applyStickKeys(0, 0);
      event.preventDefault();
    };
    this.stickZone.addEventListener('pointerup', end);
    this.stickZone.addEventListener('pointercancel', end);
  }

  _moveStick(clientX, clientY, radius) {
    let dx = clientX - this._stick.ox;
    let dy = clientY - this._stick.oy;
    const length = Math.hypot(dx, dy) || 1;
    if (length > radius) {
      dx = (dx / length) * radius;
      dy = (dy / length) * radius;
    }
    this._stick.nx = dx / radius;
    this._stick.ny = dy / radius;
    this.stickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    this._applyStickKeys(this._stick.nx, this._stick.ny);
  }

  _applyStickKeys(nx, ny) {
    for (const code of MOVE_KEYS) this.input.release(code);
    const directions = stickDirections(nx, ny);
    if (directions.forward) this.input.hold('KeyW');
    if (directions.back) this.input.hold('KeyS');
    if (directions.left) this.input.hold('KeyA');
    if (directions.right) this.input.hold('KeyD');
    if (directions.sprint) this.input.hold('ShiftLeft');
    else this.input.release('ShiftLeft');
  }

  _bindLook() {
    const sensitivity = 1.15;
    this.lookZone.addEventListener('pointerdown', (event) => {
      if (this._look.active) return;
      this._look.active = true;
      this._look.id = event.pointerId;
      this._look.x = event.clientX;
      this._look.y = event.clientY;
      try {
        this.lookZone.setPointerCapture?.(event.pointerId);
      } catch {
        // Keep swipe look working in WebViews without reliable capture.
      }
      event.preventDefault();
    });
    this.lookZone.addEventListener('pointermove', (event) => {
      if (!this._look.active || event.pointerId !== this._look.id) return;
      const dx = (event.clientX - this._look.x) * sensitivity;
      const dy = (event.clientY - this._look.y) * sensitivity;
      this._look.x = event.clientX;
      this._look.y = event.clientY;
      this.input.addLookDelta(dx, dy);
      event.preventDefault();
    });
    const end = (event) => {
      if (!this._look.active || event.pointerId !== this._look.id) return;
      this._look.active = false;
      this._look.id = null;
      event.preventDefault();
    };
    this.lookZone.addEventListener('pointerup', end);
    this.lookZone.addEventListener('pointercancel', end);
  }

  _resetControls() {
    this._stick.active = false;
    this._stick.id = null;
    this._stick.nx = 0;
    this._stick.ny = 0;
    this._look.active = false;
    this._look.id = null;
    for (const code of HELD_KEYS) this.input.release(code);
    this.stickKnob.style.transform = 'translate(0, 0)';
    this.stickBase.classList.remove('active');
  }

  update() {
    if (!this.enabled) return;
    const suspended = !!this.input.suspended;
    this.root.classList.toggle('suspended', suspended);
    if (suspended && !this._wasSuspended) this._resetControls();
    this._wasSuspended = suspended;
    if (this.input.suspended) {
      for (const code of HELD_KEYS) this.input.release(code);
    } else if (this._stick.active) {
      this._applyStickKeys(this._stick.nx, this._stick.ny);
    }
  }
}
