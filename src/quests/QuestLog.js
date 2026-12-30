import { readSection, writeSection } from '../systems/SaveStore.js';

// Which quests are under way and how far along they are. Nothing here knows
// about the screen or the three.js world: the game reports what happened, and
// the log says what that meant through its on… hooks.

const CHECK_EVERY = 0.4;
const isNight = (hour) => hour >= 19 || hour < 5;

export class QuestLog {
  // found: how many of each findable thing have turned up so far, as functions.
  // Finds are counted over the whole journey, because a cache opened yesterday
  // cannot be opened again for whoever asks about it today.
  constructor(quests, { worldState, inventory, found = {} }) {
    this.quests = quests;
    this.worldState = worldState;
    this.inventory = inventory;
    this.found = found;
    this.byId = new Map(quests.map((q) => [q.id, q]));
    this.entries = {};      // id -> { status: 'active' | 'done', progress: [n, …] }
    this.trackedId = null;
    this.onAccepted = null; // (quest)
    this.onProgress = null; // (quest, { text, have, need, met }), until it is ready
    this.onReady = null;    // (quest)
    this.onFinished = null; // (quest)
    this._ready = new Set();
    this._lastSeen = new Map(); // quest id -> how far each goal had come
    this._timer = 0;
    this._load();
    for (const q of this.active) {
      this._lastSeen.set(q.id, this._standing(q));
      if (this._allMet(q)) this._ready.add(q.id);
    }
  }

  // locked -> available -> active -> ready (go and report) -> done
  status(id) {
    const quest = this.byId.get(id);
    const entry = this.entries[id];
    if (!quest) return 'locked';
    if (entry?.status === 'done') return 'done';
    if (entry) return this._allMet(quest) ? 'ready' : 'active';
    return (quest.after ?? []).every((other) => this.isDone(other)) ? 'available' : 'locked';
  }

  isDone(id) { return this.entries[id]?.status === 'done'; }

  get active() {
    return this.quests.filter((q) => this.entries[q.id]?.status === 'active');
  }

  get finished() { return this.quests.filter((q) => this.isDone(q.id)); }

  get tracked() { return this.byId.get(this.trackedId) ?? null; }

  // One line per goal, for anything that wants to show progress
  goals(id) {
    const quest = this.byId.get(id);
    return quest.goals.map((goal, i) => {
      const need = goal.count ?? 1;
      const have = this.isDone(id) ? need : Math.min(need, this._have(id, goal, i));
      return { goal, text: goal.text, have, need, met: have >= need };
    });
  }

  accept(id) {
    if (this.status(id) !== 'available') return false;
    const quest = this.byId.get(id);
    this.entries[id] = { status: 'active', progress: quest.goals.map(() => 0) };
    this.trackedId = id; // the newest promise is the one on your mind
    this._lastSeen.set(id, this._standing(quest));
    this._save();
    this.onAccepted?.(quest);
    this._look(quest);
    return true;
  }

  // Report back. A deed can be done before anyone asked for it, so this works
  // on a quest that was never accepted, but never twice.
  finish(id) {
    const quest = this.byId.get(id);
    if (!quest || this.isDone(id)) return false;
    for (const goal of quest.goals) {
      if (goal.type === 'bring') this.inventory.remove(goal.item, goal.count);
    }
    this.entries[id] = { status: 'done', progress: [] };
    this._ready.delete(id);
    if (this.trackedId === id) this.trackedId = this.active[0]?.id ?? null;
    this._save();
    this.onFinished?.(quest);
    return true;
  }

  track(id) {
    if (this.entries[id]?.status !== 'active') return false;
    this.trackedId = id;
    this._save();
    return true;
  }

  // The game reports that something was slain
  record(type, what, { hour = 12 } = {}) {
    for (const quest of this.active) {
      quest.goals.forEach((goal, i) => {
        if (goal.type !== type || goal.what !== what) return;
        if (goal.night && !isNight(hour)) return;
        this._advance(quest, goal, i);
      });
    }
  }

  // Places are noticed by standing in them; finds, satchel and story goals can change
  // from anywhere, so they are looked at now and then rather than reported
  update(dt, player) {
    this._timer -= dt;
    if (this._timer > 0) return;
    this._timer = CHECK_EVERY;
    for (const quest of this.active) {
      quest.goals.forEach((goal, i) => {
        if (goal.type !== 'visit' || (goal.air && !player.flying)) return;
        const { x, z, r } = goal.place;
        if (Math.hypot(player.position.x - x, player.position.z - z) < r) {
          this._advance(quest, goal, i);
        }
      });
      this._look(quest);
    }
  }

  // Mana granted by finished quests. The player starts each session from
  // scratch, so it has to be added back on loading.
  get manaEarned() {
    return this.finished.reduce((sum, q) => sum + (q.reward.mana ?? 0), 0);
  }

  _have(id, goal, i) {
    if (goal.type === 'bring') return this.inventory.count(goal.item);
    if (goal.type === 'find') return this.found[goal.what]?.() ?? 0;
    if (goal.type === 'flag') return this.worldState.has(goal.flag) ? 1 : 0;
    return this.entries[id]?.progress[i] ?? 0;
  }

  _allMet(quest) {
    return quest.goals.every((goal, i) => this._have(quest.id, goal, i) >= (goal.count ?? 1));
  }

  _advance(quest, goal, i) {
    const { progress } = this.entries[quest.id];
    if (progress[i] >= (goal.count ?? 1)) return;
    progress[i]++;
    this._save();
    this._look(quest);
  }

  _standing(quest) { return this.goals(quest.id).map((g) => g.have); }

  // Whatever moved a goal along, this is where it gets noticed
  _look(quest) {
    const before = this._lastSeen.get(quest.id);
    const goals = this.goals(quest.id);
    this._lastSeen.set(quest.id, goals.map((g) => g.have));
    if (!this._allMet(quest)) {
      goals.forEach((g, i) => { if (g.have > before[i]) this.onProgress?.(quest, g); });
    }
    this._checkReady(quest);
  }

  // Say so once. Selling what you were asked to bring takes it back.
  _checkReady(quest) {
    if (!this._allMet(quest)) {
      this._ready.delete(quest.id);
    } else if (!this._ready.has(quest.id)) {
      this._ready.add(quest.id);
      this.onReady?.(quest);
    }
  }

  _save() {
    writeSection('quests', { entries: this.entries, tracked: this.trackedId });
  }

  _load() {
    const saved = readSection('quests');
    const entries = saved?.entries ?? this._fromOldSave();
    for (const [id, entry] of Object.entries(entries)) {
      const quest = this.byId.get(id);
      if (!quest || !['active', 'done'].includes(entry?.status)) continue;
      this.entries[id] = {
        status: entry.status,
        progress: entry.status === 'done' ? []
          : quest.goals.map((_, i) => Number(entry.progress?.[i]) || 0),
      };
    }
    this.trackedId = this.entries[saved?.tracked]?.status === 'active'
      ? saved.tracked : this.active[0]?.id ?? null;
  }

  // Before there was a log, the professor's quest had a section of its own and
  // the rest of the story was only a handful of flags
  _fromOldSave() {
    const { flags } = this.worldState;
    const old = readSection('quest');
    const stage = (done, begun, progress = [0]) => (
      done ? { status: 'done' } : begun ? { status: 'active', progress } : null);
    const all = {
      cull: stage(flags.questDone, flags.questAccepted, [old?.kills ?? 0]),
      ring: stage(flags.ringReported, flags.ringQuest),
      warden: stage(flags.wardenReported, flags.ringReported),
    };
    return Object.fromEntries(Object.entries(all).filter(([, entry]) => entry));
  }
}
