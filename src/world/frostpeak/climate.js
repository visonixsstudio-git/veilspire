// Frostpeak's own weather. Snow is always falling up there, and every couple of
// minutes a squall comes over the ridge. None of it reaches the valley, so it
// is worked out from how cold it is where the player stands, on top of whatever
// the sky is doing everywhere else.

const CALM = 105;    // seconds between squalls, give or take
const RISING = 9;    // the time to look for shelter
const BLOWING = 32;
const FALLING = 12;
export const SQUALL_CYCLE = CALM + RISING + BLOWING + FALLING;

// How hard a squall blows `seconds` into the mountain's day, 0 to 1
export function squallAt(seconds) {
  const cycle = Math.floor(seconds / SQUALL_CYCLE);
  // Some come early and some late, but never so that two run together
  const t = (seconds % SQUALL_CYCLE) - CALM + (cycle % 3) * 14;
  if (t <= 0) return 0;
  if (t < RISING) return t / RISING;
  if (t < RISING + BLOWING) return 1;
  return Math.max(0, 1 - (t - RISING - BLOWING) / FALLING);
}

const HERE = {
  calm: { rain: 0, dim: 0.12, cloud: 0.25, fogMult: 1.5, snow: 0.4 },
  squall: { rain: 0, dim: 0.42, cloud: 0.9, fogMult: 11, snow: 1.5 },
};

// The valley's weather as felt `frost` (0 to 1) deep into the mountain. Writes
// into `out`, which has the same fields as a state in Weather.js.
export function onTheMountain(valley, frost, squall, out) {
  for (const key of Object.keys(valley)) {
    const here = HERE.calm[key] + (HERE.squall[key] - HERE.calm[key]) * squall;
    // Bad weather down below is no better up here, but the rain falls as snow
    const own = key === 'rain' ? 0
      : key === 'snow' ? Math.max(here, valley.snow, Math.min(1, valley.rain))
        : Math.max(here, valley[key]);
    out[key] = valley[key] + (own - valley[key]) * frost;
  }
  return out;
}
