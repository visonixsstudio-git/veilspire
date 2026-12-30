import { CREATURES } from '../combat/creatures.js';
import { readSection, writeSection } from './SaveStore.js';

// Which creatures the player has met, how many of each they have brought down,
// and so what the journal can say about them.

const SIGHT = 26;       // near enough to get a good look
const LOOK_EVERY = 0.5;

export class Bestiary {
  constructor() {
    this.felled = {}; // by kind; a kind that has been met is there, even at 0
    this.onMet = null;
    this.onLearned = null;
    this._timer = 0;
    const saved = readSection('bestiary');
    for (const [kind, count] of Object.entries(saved?.felled ?? {})) {
      if (CREATURES[kind] && Number.isFinite(count)) this.felled[kind] = count;
    }
  }

  has(kind) { return kind in this.felled; }

  // In the order the journal lists them
  get met() { return Object.keys(CREATURES).filter((kind) => this.has(kind)); }

  get total() { return Object.keys(CREATURES).length; }

  meet(kind) {
    if (this.has(kind) || !CREATURES[kind]) return;
    this.felled[kind] = 0;
    this._save();
    this.onMet?.(kind);
  }

  fell(kind) {
    if (!CREATURES[kind]) return;
    this.felled[kind] = (this.felled[kind] ?? 0) + 1;
    this._save();
    if (CREATURES[kind].facts.some(([after]) => after === this.felled[kind])) {
      this.onLearned?.(kind);
    }
  }

  // Every fact about a kind, as text once learned and as a count until then
  facts(kind) {
    const felled = this.felled[kind] ?? 0;
    return CREATURES[kind].facts.map(([after, text]) => (
      felled >= after ? { known: true, text } : { known: false, left: after - felled }
    ));
  }

  update(dt, enemies, player) {
    this._timer -= dt;
    if (this._timer > 0) return;
    this._timer = LOOK_EVERY;
    for (const enemy of enemies) {
      if (enemy.dead || this.has(enemy.kind)) continue;
      if (enemy.position.distanceTo(player.position) < SIGHT) this.meet(enemy.kind);
    }
  }

  _save() {
    writeSection('bestiary', { felled: this.felled });
  }
}
