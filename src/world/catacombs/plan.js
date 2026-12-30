import { DOORSTEP } from './Graveyard.js';

// The floor plan of the catacombs, and every question that can be answered from
// it alone: what is floor, how high the roof is, which way to walk.
//
// The halls are not really under the valley. Everything that stands on the
// ground asks how high it is at some x and z, and gets one answer, so they lie
// off to the east, far past the last hill, and the stairs lead from one to the
// other.

export const CELL = 4;   // metres
const COLS = 29, ROWS = 28;
const CENTRE = { x: 900, z: 0, col: 14, row: 14 };
export const FLOOR = 40;
const FAR_EAST = 700;    // nothing of the valley reaches this far
const LOW = 4.2;         // the roof in the passages

// Measured in cells: where a room starts, how many it covers, and its roof
export const ROOMS = [
  { id: 'well', name: 'The Stair', col: 14, row: 26, w: 1, h: 1, tall: LOW },
  { id: 'landing', name: 'The Landing', col: 13, row: 23, w: 3, h: 3, tall: 5.6 },
  { id: 'way', col: 14, row: 21, w: 1, h: 2 },
  { id: 'hall', name: 'The Hall of Names', col: 11, row: 14, w: 7, h: 7, tall: 7.7 },
  { id: 'westway', col: 9, row: 17, w: 2, h: 1 },
  { id: 'ossuary', name: 'The Ossuary', col: 2, row: 14, w: 7, h: 7, tall: 5.6 },
  { id: 'eastway', col: 18, row: 17, w: 2, h: 1 },
  { id: 'chapel', name: 'The Quiet Chapel', col: 20, row: 14, w: 7, h: 7, tall: 7.7 },
  { id: 'vaultway', col: 5, row: 11, w: 1, h: 3 },
  { id: 'vault', name: 'The Merchants’ Vault', col: 3, row: 7, w: 5, h: 4, tall: 5.6 },
  { id: 'cellway', col: 23, row: 11, w: 1, h: 3 },
  { id: 'cells', name: 'The Scholars’ Rest', col: 20, row: 7, w: 7, h: 4, tall: 5.6 },
  { id: 'gallery', name: 'The Long Gallery', col: 14, row: 6, w: 1, h: 8 },
  { id: 'tomb', name: 'The Founders’ Tomb', col: 10, row: 1, w: 9, h: 5, tall: 7.7 },
].map((room) => ({ tall: LOW, ...room }));

export const room = (id) => ROOMS.find((r) => r.id === id);

const cells = new Map(); // which room each open cell belongs to
for (const r of ROOMS) {
  for (let row = r.row; row < r.row + r.h; row++) {
    for (let col = r.col; col < r.col + r.w; col++) cells.set(row * COLS + col, r);
  }
}
export const roomOfCell = (col, row) => (
  col < 0 || col >= COLS || row < 0 || row >= ROWS ? null : cells.get(row * COLS + col) ?? null);
export const openCells = () => [...cells.keys()].map((i) => [i % COLS, Math.floor(i / COLS)]);

export const centreOf = (col, row) => ({
  x: CENTRE.x + (col - CENTRE.col) * CELL, z: CENTRE.z + (row - CENTRE.row) * CELL,
});
const cellAt = (x, z) => [
  Math.round((x - CENTRE.x) / CELL) + CENTRE.col, Math.round((z - CENTRE.z) / CELL) + CENTRE.row,
];

// The middle of a room, or somewhere measured from it
export function inRoom(id, dx = 0, dz = 0) {
  const r = room(id);
  const { x, z } = centreOf(r.col + (r.w - 1) / 2, r.row + (r.h - 1) / 2);
  return { x: x + dx, z: z + dz };
}

export const isUnderground = (x) => x > FAR_EAST;
export const roomAt = (x, z) => (isUnderground(x) ? roomOfCell(...cellAt(x, z)) : null);
export const roofAt = (x, z) => FLOOR + (roomAt(x, z)?.tall ?? LOW);

// Solid ground next to open floor, as [col, row, how many cells wide], so that
// a wall is a few long boxes and not hundreds of small ones
export function wallRuns() {
  const runs = [];
  for (let row = -1; row <= ROWS; row++) {
    let run = null;
    for (let col = -1; col <= COLS; col++) {
      let touches = false;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) touches ||= !!roomOfCell(col + dc, row + dr);
      }
      if (roomOfCell(col, row) || !touches) { run = null; continue; }
      if (run) run[2]++;
      else runs.push(run = [col, row, 1]);
    }
  }
  return runs;
}

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// Every face of wall anyone can stand in front of. Where a low passage opens
// into a taller room there is only wall over the opening, from `from` up.
export function wallFaces() {
  const faces = [];
  for (const [col, row] of openCells()) {
    const here = roomOfCell(col, row);
    for (const [dc, dr] of SIDES) {
      const there = roomOfCell(col + dc, row + dr);
      if (there && there.tall >= here.tall) continue;
      const { x, z } = centreOf(col, row);
      faces.push({
        room: here, col, row, x: x + dc * CELL / 2, z: z + dr * CELL / 2, nx: -dc, nz: -dr,
        from: there ? there.tall : 0, to: here.tall,
      });
    }
  }
  return faces;
}

// Where a wall turns a corner towards you, and how high it stands there
export function corners() {
  const found = new Map();
  for (const [col, row] of openCells()) {
    for (const [dc, dr] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const around = [[0, 0], [dc, 0], [0, dr], [dc, dr]].map(([c, r]) => roomOfCell(col + c, row + r));
      if (around.filter(Boolean).length !== 3) continue;
      const { x, z } = centreOf(col + dc / 2, row + dr / 2);
      found.set(`${x} ${z}`, { x, z, tall: Math.max(...around.map((r) => r?.tall ?? 0)) });
    }
  }
  return [...found.values()];
}

// Whether someone can walk straight from a to b without touching a wall
export function clearWalk(a, b, elbow = 0.7) {
  const metres = Math.hypot(b.x - a.x, b.z - a.z);
  const steps = Math.ceil(metres / 0.8);
  const sx = metres ? -(b.z - a.z) / metres * elbow : 0, sz = metres ? (b.x - a.x) / metres * elbow : 0;
  for (let i = 0; i <= steps; i++) {
    const t = steps ? i / steps : 0;
    const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
    if (i > 0 && (!roomAt(x + sx, z + sz) || !roomAt(x - sx, z - sz))) return false;
  }
  return true;
}

// The next place to walk to on the way from a to b, round however many corners
export function wayTo(a, b) {
  if (clearWalk(a, b)) return b;
  const [startCol, startRow] = cellAt(a.x, a.z), [endCol, endRow] = cellAt(b.x, b.z);
  if (!roomOfCell(startCol, startRow) || !roomOfCell(endCol, endRow)) return b;
  // Flood outwards from the far end, so that each cell knows which is next
  const next = new Map([[endRow * COLS + endCol, null]]);
  const queue = [[endCol, endRow]];
  for (const [col, row] of queue) {
    if (col === startCol && row === startRow) break;
    for (const [dc, dr] of SIDES) {
      const key = (row + dr) * COLS + col + dc;
      if (next.has(key) || !roomOfCell(col + dc, row + dr)) continue;
      next.set(key, [col, row]);
      queue.push([col + dc, row + dr]);
    }
  }
  let best = centreOf(startCol, startRow);
  for (let step = next.get(startRow * COLS + startCol); step; step = next.get(step[1] * COLS + step[0])) {
    const spot = centreOf(...step);
    if (!clearWalk(a, spot)) break;
    best = spot;
  }
  return best;
}

// The two ends of the stair, and where you are left standing at the other
export const STAIR = {
  down: { ...DOORSTEP, to: { ...inRoom('landing', 0, 1.5), facing: Math.PI } },
  up: { ...inRoom('landing', 0, 4.6), to: { x: DOORSTEP.x + 0.8, z: DOORSTEP.z, facing: Math.PI / 2 } },
};

// Where to head for something that may be on the other side of the stair
export function towards(at, from) {
  if (isUnderground(at.x) === isUnderground(from.x)) return at;
  return isUnderground(from.x) ? STAIR.up : STAIR.down;
}
