// How warm the player is. Down in the valley it never comes up; on Frostpeak it
// drains away, faster in a squall or up in the wind, and only a fire, a roof or
// the way down brings it back. Being cold is a reason to move on, not a second
// health bar: it slows you, and hurts at the end, but never finishes you off.

export const FULL = 100;
const COLD = 50;        // below this it can be felt
const FREEZING = 20;
const DRAIN = 0.95;     // a second, at the top of the mountain in calm air
const SQUALL = 1.7;     // on top of that when it blows
const ALOFT = 1.5;      // times as cold on a broom
const RECOVER = 12;     // a second, anywhere mild
const BY_THE_FIRE = 26;
const HARM = 3;         // health a second once there is no warmth left
const SPARED = 0.2;     // the share of health the cold leaves alone

export function warmthRate({
  frost = 0, squall = 0, fire = 0, sheltered = false, flying = false, coat = 1,
}) {
  if (fire > 0) return BY_THE_FIRE * fire;
  if (sheltered || frost < 0.05) return RECOVER;
  return -(DRAIN + SQUALL * squall) * frost * (flying ? ALOFT : 1) * coat;
}

export function stageOf(value) {
  if (value <= 0) return 'frozen';
  if (value <= FREEZING) return 'freezing';
  return value <= COLD ? 'cold' : 'warm';
}

export class Warmth {
  constructor(player) {
    this.player = player;
    this.value = FULL;
    this.stage = 'warm';
    this.rate = 0;
    this.onStage = null; // (stage, got colder)
  }

  // 0 while comfortable, 1 with nothing left. The player's legs and mana
  // answer to this.
  get chill() { return Math.max(0, 1 - this.value / COLD); }

  add(amount) {
    this.value = Math.max(0, Math.min(FULL, this.value + amount));
    const stage = stageOf(this.value);
    if (stage === this.stage) return;
    const order = ['warm', 'cold', 'freezing', 'frozen'];
    const colder = order.indexOf(stage) > order.indexOf(this.stage);
    this.stage = stage;
    this.onStage?.(stage, colder);
  }

  // Frost that comes from a claw or a bolt; a coat helps against that as well
  bite(amount) { this.add(-amount * (this.player.mods?.coat ?? 1)); }

  reset() { this.add(FULL); }

  update(dt, surroundings) {
    const { player } = this;
    this.rate = warmthRate({
      ...surroundings, flying: player.flying, coat: player.mods?.coat ?? 1,
    });
    this.add(this.rate * dt);
    player.chill = this.chill;
    const spared = player.maxHealth * SPARED;
    if (this.stage === 'frozen' && player.health > spared) {
      player.health = Math.max(spared, player.health - HARM * dt);
    }
  }
}
