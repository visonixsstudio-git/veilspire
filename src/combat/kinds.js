// What there is to know about each kind of enemy, in one place. Every enemy
// carries the `kind` it is listed under here.
//
//   hp      how much it can take (the Warden keeps its own count)
//   name    what the map and the target plate call it
//   chest   height above its position that spells aim for and are measured to
//   girth   how much room it takes up when a spell lands near it
//   plate   height above its position where the name plate hangs
//   quiet   seconds before its lair fills again
//   xp, virtue, crowns   what the player gets for bringing it down
//   herb    chance of dropping something to brew with
//   dust    aether dust it always drops
//   cover   others will fight from behind it

export const KINDS = {
  wisp: {
    name: 'Wisp fiend', hp: 100, chest: 0, girth: 0.8, plate: 1.15, quiet: 240,
    xp: 30, virtue: 2, crowns: 12, herb: 0.6,
  },
  golem: {
    name: 'Stone golem', hp: 260, chest: 1.8, girth: 1.6, plate: 4, quiet: 420,
    xp: 90, virtue: 5, crowns: 45, dust: 1, cover: true,
  },
  archer: {
    name: 'Hollow archer', hp: 70, chest: 1.2, girth: 0.7, plate: 2.5, quiet: 300,
    xp: 45, virtue: 2, crowns: 18, herb: 0.5,
  },
  shield: {
    name: 'Hollow shieldbearer', hp: 150, chest: 1.3, girth: 0.9, plate: 2.8, quiet: 360,
    xp: 65, virtue: 3, crowns: 28, herb: 0.4, cover: true,
  },
  gnawling: {
    name: 'Gnawling', hp: 24, chest: 0.4, girth: 0.6, plate: 1.2, quiet: 260,
    xp: 10, virtue: 0.5, crowns: 4, herb: 0.15,
  },
  mender: {
    name: 'Hollow mender', hp: 60, chest: 1.2, girth: 0.7, plate: 2.7, quiet: 360,
    xp: 60, virtue: 3, crowns: 24, herb: 1,
  },
  hound: {
    name: 'Frost hound', hp: 62, chest: 0.8, girth: 0.8, plate: 1.9, quiet: 300,
    xp: 40, virtue: 2, crowns: 14, herb: 0.35,
  },
  rimecaller: {
    name: 'Rimecaller', hp: 85, chest: 1.3, girth: 0.7, plate: 2.9, quiet: 360,
    xp: 75, virtue: 3, crowns: 32, herb: 1,
  },
  guard: {
    name: 'Grave guard', hp: 78, chest: 1.1, girth: 0.7, plate: 2.4, quiet: 420,
    xp: 50, virtue: 2, crowns: 20, dust: 0, herb: 0.1,
  },
  shade: {
    name: 'Shade', hp: 66, chest: 1.4, girth: 0.7, plate: 2.6, quiet: 420,
    xp: 60, virtue: 3, crowns: 16, dust: 0, herb: 0.7,
  },
  // Its rewards are paid when the Warden is defeated, see main.js
  boss: { name: 'The Hollow Warden', chest: 1.8, girth: 1.6, plate: 4 },
};

export const HERBS = ['emberCap', 'frostLeaf'];

// The point spells should fly at
export function chestOf(enemy, out) {
  out.copy(enemy.position);
  out.y += KINDS[enemy.kind]?.chest ?? 0;
  return out;
}

export function dropsFrom(kind, random = Math.random) {
  const { herb = 0, dust = 0 } = KINDS[kind];
  const drops = {};
  if (dust) drops.aetherDust = dust;
  if (random() < herb) drops[HERBS[Math.floor(random() * HERBS.length)]] = 1;
  return drops;
}
