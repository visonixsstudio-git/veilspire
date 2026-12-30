// The save slots. Each slot is one document; each system owns a named section
// of it and reads or writes only that, so nobody else has to know what a save
// looks like. One slot is open at a time, and that is the one being played.
//
// The game used to scatter its progress over a handful of separate keys. Those
// are folded into the first slot the first time it is read.

const VERSION = 1;
const ACTIVE_KEY = 'veilspire.slot';
const slotKey = (slot) => `veilspire.save.${slot}`;

export const SLOTS = [1, 2, 3];

const OLD_KEYS = {
  progress: 'veilspire.progress.v1',
  gear: 'veilspire.gear.v1',
  karma: 'veilspire.karma.v1',
  caches: 'veilspire.caches.v1',
  plants: 'veilspire.plants.v1',
  satchel: 'veilspire.satchel.v1',
  world: 'veilspire.world.v1',
  quest: 'veilspire.quest.v1',
  shards: 'veilspire.shards.v1',
};

function parse(text) {
  try { return JSON.parse(text ?? 'null'); } catch { return null; }
}

function isSave(doc) {
  return !!doc && typeof doc === 'object' && !!doc.sections
    && typeof doc.sections === 'object';
}

// Remembered here rather than re-read, so a second tab playing another slot
// cannot redirect this one's saves.
let current = null;

export function activeSlot() {
  if (current === null) {
    let stored = null;
    try { stored = Number(localStorage.getItem(ACTIVE_KEY)); } catch { /* no storage */ }
    current = SLOTS.includes(stored) ? stored : SLOTS[0];
  }
  return current;
}

// Systems read their sections once, as they are built, so changing slot in the
// middle of a game only makes sense together with a page reload.
export function openSlot(slot) {
  if (!SLOTS.includes(slot)) return false;
  current = slot;
  try { localStorage.setItem(ACTIVE_KEY, String(slot)); } catch { return false; }
  return true;
}

export function eraseSlot(slot) {
  if (!SLOTS.includes(slot)) return;
  readDoc(slot); // an old save still waiting to be imported must go too
  try { localStorage.removeItem(slotKey(slot)); } catch { /* no storage */ }
}

// What a slot list needs to describe a save without loading it
export function slotInfo(slot) {
  let sections = {};
  try { sections = readDoc(slot).sections; } catch { /* no storage */ }
  const meta = sections.meta ?? {};
  return {
    slot,
    // Wearing the starting robe is not a journey
    empty: !Object.keys(sections).some((name) => name !== 'gear'),
    level: sections.progress?.level ?? 1,
    place: meta.place ?? '',
    playTime: meta.playTime ?? 0,
    savedAt: meta.savedAt ?? 0,
  };
}

// Gather whatever an older version left behind. The old keys are only removed
// once the new document is safely written, so a full disk loses nothing.
function importOldKeys() {
  const sections = {};
  for (const [name, key] of Object.entries(OLD_KEYS)) {
    const data = parse(localStorage.getItem(key));
    if (data !== null) sections[name] = data;
  }
  if (!Object.keys(sections).length) return null;
  const doc = { version: VERSION, sections };
  try {
    localStorage.setItem(slotKey(SLOTS[0]), JSON.stringify(doc));
    for (const key of Object.values(OLD_KEYS)) localStorage.removeItem(key);
  } catch { /* no room: play from the old keys and try again next time */ }
  return doc;
}

function readDoc(slot = activeSlot()) {
  const key = slotKey(slot);
  const text = localStorage.getItem(key);
  if (text === null) {
    return (slot === SLOTS[0] && importOldKeys()) || { version: VERSION, sections: {} };
  }
  const doc = parse(text);
  if (isSave(doc)) return doc;
  // Unreadable: start again, but keep the text in case it can be rescued
  localStorage.setItem(`${key}.broken`, text);
  localStorage.removeItem(key);
  return { version: VERSION, sections: {} };
}

// The saved data for one system, or null if it has never saved
export function readSection(name) {
  try { return readDoc().sections[name] ?? null; } catch { return null; }
}

// Returns false when storage is unavailable; the game then plays on unsaved
export function writeSection(name, data) {
  try {
    const doc = readDoc();
    doc.sections[name] = data;
    localStorage.setItem(slotKey(activeSlot()), JSON.stringify(doc));
    return true;
  } catch { return false; }
}

export function clearSection(name) {
  try {
    const doc = readDoc();
    delete doc.sections[name];
    localStorage.setItem(slotKey(activeSlot()), JSON.stringify(doc));
  } catch { /* storage unavailable */ }
}
