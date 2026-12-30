// One save document for the whole game. Each system owns a named section and
// reads or writes only that, so nobody else has to know what a save looks like.
//
// The game used to scatter its progress over a handful of separate keys. Those
// are folded into the new document the first time it is read.

const VERSION = 1;
const SAVE_KEY = 'veilspire.save.1';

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
    localStorage.setItem(SAVE_KEY, JSON.stringify(doc));
    for (const key of Object.values(OLD_KEYS)) localStorage.removeItem(key);
  } catch { /* no room: play from the old keys and try again next time */ }
  return doc;
}

function readDoc() {
  const text = localStorage.getItem(SAVE_KEY);
  if (text === null) return importOldKeys() ?? { version: VERSION, sections: {} };
  const doc = parse(text);
  if (isSave(doc)) return doc;
  // Unreadable: start again, but keep the text in case it can be rescued
  localStorage.setItem(`${SAVE_KEY}.broken`, text);
  localStorage.removeItem(SAVE_KEY);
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
    localStorage.setItem(SAVE_KEY, JSON.stringify(doc));
    return true;
  } catch { return false; }
}

export function clearSection(name) {
  try {
    const doc = readDoc();
    delete doc.sections[name];
    localStorage.setItem(SAVE_KEY, JSON.stringify(doc));
  } catch { /* storage unavailable */ }
}
