// What the valley remembers about the player. NPC dialogue reads these flags,
// so the world comments on what you have actually done.

const SAVE_KEY = 'veilspire.world.v1';

export class WorldState {
  constructor() {
    this.flags = {
      questAccepted: false,
      questDone: false,
      ringAwakened: false,
      bossFelled: false,
      chestLooted: false,
    };
    this.shardsFound = 0;
    this.wispsSlain = 0;
    this.load();
  }

  set(flag, value = true) {
    this.flags[flag] = value;
    this.save();
  }

  recordKill() {
    this.wispsSlain++;
    this.save();
  }

  save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        flags: this.flags, wispsSlain: this.wispsSlain,
      }));
    } catch { /* storage unavailable */ }
  }

  load() {
    try {
      const d = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null');
      if (!d) return;
      Object.assign(this.flags, d.flags ?? {});
      this.wispsSlain = d.wispsSlain ?? 0;
    } catch { /* corrupt save */ }
  }

  has(flag) { return !!this.flags[flag]; }

  // A short label for the player's current standing, used to pick greetings
  get standing() {
    if (this.flags.bossFelled) return 'hero';
    if (this.flags.ringAwakened || this.flags.questDone) return 'known';
    if (this.wispsSlain > 0) return 'noticed';
    return 'stranger';
  }
}
