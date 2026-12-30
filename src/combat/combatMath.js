// Pure combat math shared by the enemies.

export function resolveWispHit(state, damage) {
  if (state.dead) return { ...state, applied: 0, dead: true };
  const hp = state.hp - damage;
  const dead = hp <= 0;
  return {
    ...state,
    hp,
    applied: damage,
    dead,
    state: dead ? 'dying' : 'aggro',
    staggerTimer: dead
      ? state.staggerTimer
      : Math.max(state.staggerTimer ?? 0, 0.45),
  };
}

export function burnDps() {
  return 8;
}
