// The lie of the land on Frostpeak, in the valley's northwest corner. The
// hills there are already high; this cuts a trail into them, levels the places
// where something stands, and raises the horns behind the summit. Everything is
// a pure function of position, like the rest of the terrain.

// The way up, as [x, z, height]
export const TRAIL = [
  [-258, -196, 13], [-310, -214, 14], [-356, -232, 24], [-392, -262, 40], [-386, -306, 54],
  [-358, -346, 69], [-376, -404, 82], [-426, -420, 101], [-472, -402, 120], [-442, -370, 137],
  [-468, -346, 149],
];

// Level ground
export const SHELVES = {
  den: { x: -420, z: -296, r: 13, y: 70 },
  watch: { x: -408, z: -376, r: 12, y: 106 },
  highrest: { x: -338, z: -372, r: 25, y: 70 },
  tarn: { x: -448, z: -450, r: 28, y: 104 },
  summit: { x: -480, z: -338, r: 17, y: 150 },
};

export const HIGHREST = SHELVES.highrest;
export const TARN = SHELVES.tarn;
export const SUMMIT = SHELVES.summit;
export const PEAK = { x: -425, z: -350 };

// [x, z, radius, how much taller]
const HORNS = [[-516, -350, 46, 48], [-500, -388, 34, 34], [-502, -300, 34, 30], [-536, -318, 40, 34]];

const TRAIL_HALF = 4.6;
const TRAIL_EASE = 17;
const SHELF_EASE = 17;
// Nothing further southeast than this is touched
const EDGE_X = -232, EDGE_Z = -170;

function smoothstep(v, from, to) {
  const t = Math.max(0, Math.min(1, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

export const reachesInto = (x, z) => x < EDGE_X && z < EDGE_Z;

// The nearest point of one stretch of trail: how far off, and how high it runs
function toStretch(i, x, z) {
  const [ax, az, ay] = TRAIL[i], [bx, bz, by] = TRAIL[i + 1];
  const dx = bx - ax, dz = bz - az;
  const along = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz);
  const t = Math.max(0, Math.min(1, along));
  return { d: Math.hypot(x - ax - dx * t, z - az - dz * t), y: ay + (by - ay) * t };
}

export function distanceToTrail(x, z) {
  if (!reachesInto(x, z)) return Infinity;
  let best = Infinity;
  for (let i = 0; i < TRAIL.length - 1; i++) best = Math.min(best, toStretch(i, x, z).d);
  return best;
}

// How strongly the ground is held level here, and at what height. Where two
// levels meet, the nearer one has more to say, so there is never a step. A
// shelf is not argued with, or a trail along its edge would tilt it.
function levelling(x, z) {
  let hold = 0, sum = 0, weight = 0;
  const add = (w, y, say = 1) => {
    if (w <= 0) return;
    hold = Math.max(hold, w);
    sum += w * w * say * y;
    weight += w * w * say;
  };
  for (const s of Object.values(SHELVES)) {
    add(1 - smoothstep(Math.hypot(x - s.x, z - s.z), s.r, s.r + SHELF_EASE), s.y);
  }
  const left = 1 - hold;
  for (let i = 0; left > 0 && i < TRAIL.length - 1; i++) {
    const { d, y } = toStretch(i, x, z);
    add(1 - smoothstep(d, TRAIL_HALF, TRAIL_HALF + TRAIL_EASE), y, Math.sqrt(left));
  }
  return { hold, y: weight ? sum / weight : 0 };
}

// Whether the mountain has changed the ground here
export function isReshaped(x, z) {
  return reachesInto(x, z) && levelling(x, z).hold > 0;
}

// Takes the height the hills would have had, and gives back the mountain's
export function shapeMountain(x, z, height) {
  if (!reachesInto(x, z)) return height;
  let h = height;
  for (const [hx, hz, r, tall] of HORNS) {
    h += tall * (1 - smoothstep(Math.hypot(x - hx, z - hz), 0, r));
  }
  const { hold, y } = levelling(x, z);
  return h + (y - h) * hold;
}

// How deep into the cold somewhere is, 0 to 1: near the peak, and high up
export function frostAt(x, z, y) {
  if (!reachesInto(x, z)) return 0;
  const near = 1 - smoothstep(Math.hypot(x - PEAK.x, z - PEAK.z), 125, 180);
  return near * smoothstep(y, 20, 46);
}
