import { CASTLE_PLATEAU } from '../world/Terrain.js';
import { RUINS, VILLAGE } from '../world/Settlements.js';
import { CAVERN } from '../world/Cavern.js';
import { BOSS_ARENA } from '../combat/Boss.js';
import { HIGHREST, SHELVES, SUMMIT, TARN, TRAIL } from '../world/frostpeak/mountain.js';

// What the round map in the corner is drawn on. The valley has one sheet and
// Frostpeak has another, and the map turns over when you walk from one to the
// other. North is up on both.

export const LANDMARKS = [
  { name: 'Veilspire Academy', label: 'ACADEMY', short: 'A', x: CASTLE_PLATEAU.x, z: CASTLE_PLATEAU.z },
  { name: 'Mirefall', label: 'MIREFALL', short: 'M', x: VILLAGE.x, z: VILLAGE.z },
  { name: 'The Sunken Ring', label: 'SUNKEN RING', short: 'R', x: RUINS.x, z: RUINS.z },
  { name: 'Crystal Cavern', label: 'CRYSTAL CAVERN', short: 'C', x: CAVERN.x, z: CAVERN.z },
  { name: 'The Warden’s Wood', label: 'WARDEN', short: 'W', x: BOSS_ARENA.x, z: BOSS_ARENA.z },
  { name: 'The Foot of Frostpeak', label: 'FROSTPEAK', short: 'F', x: -300, z: -211 },
  { name: 'Highrest', label: 'HIGHREST', short: 'H', x: HIGHREST.x, z: HIGHREST.z },
  { name: 'The Frozen Tarn', label: 'FROZEN TARN', short: 'T', x: TARN.x, z: TARN.z },
  { name: 'The Summit of Frostpeak', label: 'SUMMIT', short: 'S', x: SUMMIT.x, z: SUMMIT.z },
];

const VALLEY_ART = `
  <path d="M111 199 C126 170 130 147 143 128 C154 112 175 103 199 101 L199 199 Z"
    fill="rgba(35, 93, 116, 0.42)" stroke="rgba(115, 183, 205, 0.34)" stroke-width="1.2"/>
  <ellipse cx="164" cy="146" rx="31" ry="35"
    fill="rgba(35, 93, 116, 0.32)" stroke="rgba(115, 183, 205, 0.22)" stroke-width="1"/>
  <path d="M108 121 C104 106 101 92 102 78 C103 65 99 54 99 42"
    fill="none" stroke="rgba(191, 165, 112, 0.36)" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M95 40 L102 31 L109 40 M92 43 L102 35 L112 43"
    fill="none" stroke="rgba(210, 220, 230, 0.26)" stroke-width="1.2"/>
  <path d="M20 36 Q49 15 77 26 M122 26 Q159 12 187 44 M12 88 Q28 61 51 63"
    fill="none" stroke="rgba(157, 181, 162, 0.18)" stroke-width="8" stroke-linecap="round"/>`;

const PEAK = { x: -410, z: -345, across: 370 };

// The mountain is drawn from the same numbers that shape it
function peakArt() {
  const scale = 200 / PEAK.across;
  const at = (x, z) => [
    ((x - PEAK.x) * scale + 100).toFixed(1), ((z - PEAK.z) * scale + 100).toFixed(1),
  ];
  const ring = ({ x, z, r }, more, style) => {
    const [cx, cy] = at(x, z);
    return `<circle cx="${cx}" cy="${cy}" r="${((r + more) * scale).toFixed(1)}" ${style}/>`;
  };
  const contour = 'fill="none" stroke="rgba(214, 228, 245, 0.16)" stroke-width="1"';
  const trail = TRAIL.map(([x, z]) => at(x, z).join(' ')).join(' L');
  const [sx, sy] = at(SUMMIT.x - 20, SUMMIT.z);
  return `
    ${[14, 34, 58].map((more) => ring(SUMMIT, more, contour)).join('')}
    ${ring(SHELVES.highrest, 0, 'fill="rgba(214, 170, 110, 0.20)"')}
    ${ring(TARN, -6, 'fill="rgba(110, 190, 225, 0.40)" stroke="rgba(190, 230, 250, 0.5)"')}
    <path d="M${sx - 13} ${+sy + 9} l9 -17 l6 9 l5 -7 l9 15"
      fill="none" stroke="rgba(230, 238, 250, 0.42)" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M${trail}" fill="none" stroke="rgba(222, 190, 128, 0.62)" stroke-width="2.2"
      stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="4 3.4"/>`;
}

const RIM = 0.465; // as far out as a marker can go and still be seen whole

export const SHEETS = {
  valley: { title: 'VALLEY MAP', x: 0, z: 0, across: 660, art: VALLEY_ART },
  peak: { title: 'FROSTPEAK', ...PEAK, art: peakArt() },
};

// Which sheet a place belongs on. Whichever is already out stays out for a few
// more metres, so the map does not flap about while you stand on the line.
export function sheetFor(x, z, current = SHEETS.valley) {
  const slack = current === SHEETS.peak ? 18 : 0;
  return x < -285 + slack && z < -185 + slack ? SHEETS.peak : SHEETS.valley;
}

// Where something goes, in percent across and down. The map is
// round and the land is not, so whatever lies past the rim is brought back to it,
// and `inside` says whether it was on the sheet to begin with.
export function placeOn(sheet, x, z) {
  const across = (x - sheet.x) / sheet.across, down = (z - sheet.z) / sheet.across;
  const out = Math.hypot(across, down);
  const inside = Math.max(Math.abs(across), Math.abs(down)) <= 0.5;
  const pull = out > RIM ? RIM / out : 1;
  return { left: 50 + across * pull * 100, top: 50 + down * pull * 100, inside };
}
