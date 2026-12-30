// DOM-based HUD: health/mana orbs, spell slots, crosshair and time-of-day.

export class HUD {
  constructor(container, player, sky, spells = null) {
    this.player = player;
    this.sky = sky;
    this.spells = spells;
    this._vignetteTimer = 0;

    const el = document.createElement('div');
    el.id = 'hud';
    el.innerHTML = `
      <style>
        #hud { position: absolute; inset: 0; pointer-events: none; font-family: 'Georgia', serif; user-select: none; }
        #crosshair { position: absolute; left: 50%; top: 50%; width: 6px; height: 6px; margin: -3px 0 0 -3px;
          border-radius: 50%; background: rgba(255,255,255,0.75); box-shadow: 0 0 6px rgba(160,220,255,0.9); }
        #bars { position: absolute; left: 28px; bottom: 26px; display: flex; flex-direction: column; gap: 7px; }
        .bar { width: 240px; height: 12px; border-radius: 7px; background: rgba(10,14,24,0.65);
          border: 1px solid rgba(200,215,240,0.35); overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.4); }
        .bar .fill { height: 100%; border-radius: 6px; transition: width 0.15s ease-out; }
        #hp .fill { background: linear-gradient(180deg, #ff7a6b, #c93a2e); width: 100%; }
        #mp .fill { background: linear-gradient(180deg, #7fc0ff, #2e63c9); width: 100%; }
        #spells { position: absolute; right: 28px; bottom: 22px; display: flex; gap: 10px; }
        .slot { width: 52px; height: 52px; border-radius: 10px; background: rgba(10,14,24,0.7);
          border: 1px solid rgba(200,215,240,0.4); display: flex; align-items: center; justify-content: center;
          flex-direction: column; color: #cfe0f5; box-shadow: 0 2px 12px rgba(0,0,0,0.45); }
        .slot .glyph { font-size: 22px; line-height: 1; text-shadow: 0 0 8px rgba(140,200,255,0.8); }
        .slot .key { font-size: 10px; opacity: 0.7; margin-top: 3px; letter-spacing: 0.5px; }
        #clock { position: absolute; top: 20px; right: 28px; color: rgba(225,235,250,0.85);
          font-size: 15px; letter-spacing: 1.5px; text-shadow: 0 1px 4px rgba(0,0,0,0.6); }
        #title { position: absolute; top: 24px; left: 50%; transform: translateX(-50%);
          color: rgba(235,242,252,0.92); font-size: 26px; letter-spacing: 10px; font-variant: small-caps;
          text-shadow: 0 2px 14px rgba(80,140,220,0.5); }
        #vignette { position: absolute; inset: 0; pointer-events: none; opacity: 0;
          background: radial-gradient(ellipse at center, transparent 55%, rgba(180,20,20,0.55) 100%);
          transition: opacity 0.08s ease-in; }
        .slot.cooling { opacity: 0.35; }
        #toast { position: absolute; right: 28px; top: 96px; color: #e8f0fa; font-size: 13.5px;
          letter-spacing: 1px; opacity: 0; transition: opacity 0.4s;
          background: rgba(8,12,22,0.6); padding: 7px 14px; border-radius: 8px;
          border: 1px solid rgba(190,210,235,0.25); }
        #banner { position: absolute; left: 50%; top: 38%; transform: translateX(-50%);
          text-align: center; opacity: 0; transition: opacity 0.5s; pointer-events: none; }
        #banner .btitle { font-size: 40px; letter-spacing: 12px; color: #ffe6b0;
          font-variant: small-caps; text-shadow: 0 0 28px rgba(255,190,90,0.8); }
        #banner .bsub { font-size: 14px; letter-spacing: 3px; color: #cfe0f5; margin-top: 8px; }
        #flightbadge { position: absolute; left: 50%; top: 64px; transform: translateX(-50%);
          color: #cfe4ff; font-size: 13px; letter-spacing: 4px; opacity: 0; transition: opacity 0.3s;
          text-shadow: 0 0 12px rgba(120,190,255,0.9); }
      </style>
      <div id="title">veilspire</div>
      <div id="crosshair"></div>
      <div id="bars">
        <div class="bar" id="hp"><div class="fill"></div></div>
        <div class="bar" id="mp"><div class="fill"></div></div>
      </div>
      <div id="spells">
        <div class="slot" id="slot-bolt"><div class="glyph">✦</div><div class="key">LMB / Z</div></div>
        <div class="slot" id="slot-ward"><div class="glyph">◈</div><div class="key">RMB / X</div></div>
        <div class="slot" id="slot-push"><div class="glyph">≋</div><div class="key">E</div></div>
        <div class="slot" id="slot-ember"><div class="glyph">❋</div><div class="key">R</div></div>
        <div class="slot" id="slot-frost"><div class="glyph">❆</div><div class="key">C</div></div>
        <div class="slot" id="slot-lev"><div class="glyph">⌖</div><div class="key">V</div></div>
      </div>
      <div id="banner"><div class="btitle"></div><div class="bsub"></div></div>
      <div id="toast"></div>
      <div id="vignette"></div>
      <div id="clock">17:12</div>
      <div id="flightbadge">✦ FLIGHT</div>
    `;
    container.appendChild(el);
    this.hpFill = el.querySelector('#hp .fill');
    this.mpFill = el.querySelector('#mp .fill');
    this.clock = el.querySelector('#clock');
    this.vignette = el.querySelector('#vignette');
    this.slotPush = el.querySelector('#slot-push');
    this.slotEmber = el.querySelector('#slot-ember');
    this.slotFrost = el.querySelector('#slot-frost');
    this.flightBadge = el.querySelector('#flightbadge');
    this.bannerEl = el.querySelector('#banner');
    this.bannerTitle = el.querySelector('#banner .btitle');
    this.bannerSub = el.querySelector('#banner .bsub');
    this.toastEl = el.querySelector('#toast');

    this.player.onDamaged = () => { this._vignetteTimer = 0.5; };
  }

  banner(title, sub = '') {
    this.bannerTitle.textContent = title;
    this.bannerSub.textContent = sub;
    this.bannerEl.style.opacity = '1';
    clearTimeout(this._bannerTimer);
    this._bannerTimer = setTimeout(() => { this.bannerEl.style.opacity = '0'; }, 2600);
  }

  toast(msg) {
    this.toastEl.textContent = msg;
    this.toastEl.style.opacity = '1';
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => { this.toastEl.style.opacity = '0'; }, 2200);
  }

  update(dt = 1 / 60) {
    this.hpFill.style.width = `${(this.player.health / this.player.maxHealth) * 100}%`;
    this.mpFill.style.width = `${(this.player.mana / this.player.maxMana) * 100}%`;
    const t = this.sky.timeOfDay;
    const hh = Math.floor(t);
    const mm = Math.floor((t - hh) * 60);
    this.clock.textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;

    if (this._vignetteTimer > 0) {
      this._vignetteTimer -= dt;
      this.vignette.style.opacity = Math.min(1, this._vignetteTimer * 2.5);
    } else {
      this.vignette.style.opacity = 0;
    }

    this.flightBadge.style.opacity = this.player.flying ? '0.9' : '0';

    if (this.spells) {
      this.slotPush.classList.toggle('cooling', this.spells.pushCooldown > 0);
      this.slotEmber.classList.toggle('cooling', this.spells.emberCooldown > 0);
      this.slotFrost.classList.toggle('cooling', this.spells.frostCooldown > 0);

    }
  }
}
