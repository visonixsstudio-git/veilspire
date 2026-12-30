import { readSection, writeSection } from './SaveStore.js';

// Most systems save themselves the moment something changes. What is left is
// everything that changes all the time — where you stand, how hurt you are, the
// hour of the day — which is written every half minute, after the moments worth
// keeping, and when the page goes away.

const INTERVAL = 30;
const NEAR_LANDMARK = 75;

// A landmark can ask for more or less room than most with `near`
export function placeName(x, z, landmarks) {
  let best = null;
  let bestDistance = Infinity;
  for (const place of landmarks) {
    const d = Math.hypot(place.x - x, place.z - z);
    if (d < bestDistance && d < (place.near ?? NEAR_LANDMARK)) {
      best = place;
      bestDistance = d;
    }
  }
  return best ? best.name : 'Out in the valley';
}

export class Autosave {
  constructor({ player, sky, landmarks }) {
    this.player = player;
    this.sky = sky;
    this.landmarks = landmarks;
    this.running = false;
    this.playTime = readSection('meta')?.playTime ?? 0;
    this.onBeforeSave = null;
    this.onSaved = null;
    this._timer = INTERVAL;
    this._marked = false;
    // The last solid ground underfoot. Saving mid-flight or mid-swim should not
    // mean waking up in the air.
    this._footing = { x: player.position.x, y: player.position.y, z: player.position.z };
  }

  start() {
    this.running = true;
    this._timer = INTERVAL;
  }

  // Put a returning player back where they were. Returns false for a new game.
  restore() {
    const d = readSection('player');
    if (!d || ![d.x, d.y, d.z].every(Number.isFinite)) return false;
    const p = this.player;
    p.position.set(d.x, d.y, d.z);
    p.velocity.set(0, 0, 0);
    p.grounded = true;
    if (Number.isFinite(d.facing)) p.facing = d.facing;
    if (Number.isFinite(d.health)) p.health = Math.min(p.maxHealth, Math.max(1, d.health));
    if (Number.isFinite(d.mana)) p.mana = Math.min(p.maxMana, Math.max(0, d.mana));
    if (Number.isFinite(d.hour)) this.sky.timeOfDay = d.hour % 24;
    this._footing = { x: d.x, y: d.y, z: d.z };
    return true;
  }

  // Something worth keeping just happened. Several things often land in the
  // same instant, so the save itself waits for the next update.
  mark() { this._marked = true; }

  update(dt) {
    if (!this.running) return;
    this.playTime += dt;
    const p = this.player;
    if (p.grounded && !p.flying && !p.swimming && !p.climbing) {
      this._footing.x = p.position.x;
      this._footing.y = p.position.y;
      this._footing.z = p.position.z;
    }
    this._timer -= dt;
    if (!this._marked && this._timer > 0) return;
    const important = this._marked;
    if (this.save() && important) this.onSaved?.();
  }

  save() {
    if (!this.running) return false;
    this._timer = INTERVAL;
    this._marked = false;
    this.onBeforeSave?.();
    const p = this.player;
    writeSection('player', {
      ...this._footing,
      facing: p.facing,
      health: p.health,
      mana: p.mana,
      hour: this.sky.timeOfDay,
    });
    return writeSection('meta', {
      place: placeName(this._footing.x, this._footing.z, this.landmarks),
      playTime: Math.round(this.playTime),
      savedAt: Date.now(),
    });
  }
}
