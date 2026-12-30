// Pure locomotion helpers used by Player and unit tests.

export const SWIM_LEVEL_OFFSET = 0.45;

export function isDeepWater(groundY, waterLevel) {
  return groundY < waterLevel - 1.1;
}

export function shouldStartSwim({
  swimming, groundY, waterLevel, y,
}) {
  if (swimming || !isDeepWater(groundY, waterLevel)) return false;
  return y < waterLevel - SWIM_LEVEL_OFFSET + 0.05;
}
