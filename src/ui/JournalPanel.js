import { GEAR } from '../systems/Equipment.js';
import { ITEMS } from '../systems/Inventory.js';
import { CreaturePages } from './CreaturePages.js';
import { make } from './dom.js';

// The journal. One half is quests: what you have promised, how far along it is,
// and what you have already put behind you. Following a quest puts it on the map.
// The other half is the creatures you have met.

export function describeReward(reward) {
  const parts = [];
  if (reward.crowns) parts.push(`${reward.crowns} crowns`);
  if (reward.xp) parts.push(`${reward.xp} XP`);
  if (reward.mana) parts.push(`+${reward.mana} max mana`);
  for (const [id, n] of Object.entries(reward.items ?? {})) parts.push(`${ITEMS[id].name} ×${n}`);
  if (reward.gear) parts.push(GEAR[reward.gear].name);
  return parts.join('  ·  ');
}

export class JournalPanel {
  constructor(container, quests, npcs, input, bestiary) {
    this.quests = quests;
    this.npcs = npcs;
    this.input = input;
    this.open = false;
    this.selected = null;
    this.tab = 'quests';
    this.creatures = new CreaturePages(bestiary);

    const el = document.createElement('div');
    el.id = 'journal';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Journal');
    el.innerHTML = `
      <style>
        #journal { position: absolute; inset: 0; z-index: 60; display: none;
          align-items: safe center; justify-content: center; overflow-y: auto; padding: 12px;
          touch-action: pan-y; background: rgba(4,7,14,0.74); backdrop-filter: blur(3px);
          font-family: Georgia, serif; }
        #journal.open { display: flex; }
        #journal .book { width: min(860px, 95vw); padding: 24px 28px; border-radius: 16px;
          border: 1px solid rgba(190,210,235,0.35); color: #dce8f5;
          background: linear-gradient(180deg, rgba(18,26,44,0.98), rgba(9,13,24,0.98));
          box-shadow: 0 20px 70px rgba(0,0,0,0.7); }
        #journal h2 { font-weight: normal; font-variant: small-caps; font-size: 21px;
          letter-spacing: 7px; }
        #journal .top { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 22px;
          margin-bottom: 14px; }
        #journal .tab { min-height: 36px; padding: 6px 16px; color: #93a8c4; }
        #journal .tab[aria-selected="true"] { color: #ffe6b0; border-color: #ffd27a; }
        #journal .fact { padding: 9px 0 9px 14px; font-size: 14px; line-height: 1.6;
          border-left: 2px solid #ffd27a; margin-bottom: 8px; }
        #journal .fact.unknown { color: #7f93ad; font-style: italic;
          border-left-color: rgba(190,210,235,0.25); }
        #journal .pages { display: grid; grid-template-columns: 250px 1fr; gap: 26px; }
        #journal .list { max-height: 56vh; overflow-y: auto; }
        #journal .group { margin: 12px 0 6px; font-size: 11.5px; letter-spacing: 3px; color: #c9a24a; }
        #journal .group:first-child { margin-top: 0; }
        #journal button { cursor: pointer; border-radius: 8px; color: #e8f0fa;
          border: 1px solid rgba(190,210,235,0.28); background: rgba(90,130,190,0.14);
          font: 14px Georgia, serif; }
        #journal button:hover, #journal button:focus-visible { background: rgba(90,130,190,0.4); }
        #journal .entry { display: block; width: 100%; min-height: 40px; padding: 8px 12px;
          margin-bottom: 6px; text-align: left; }
        #journal .entry.selected { border-color: #ffd27a; }
        #journal .entry.done { opacity: 0.62; }
        #journal .entry small { display: block; color: #9fd0ff; font-size: 11.5px; }
        #journal .entry.ready small { color: #ffd27a; }
        #journal .page h3 { font-weight: normal; font-size: 21px; color: #ffe6b0; }
        #journal .page .from { font-size: 12.5px; color: #93a8c4; margin: 3px 0 12px; }
        #journal .page .about { font-size: 14.5px; line-height: 1.7; margin-bottom: 14px; }
        #journal .page .goal { font-size: 14.5px; line-height: 1.9; }
        #journal .page .goal.met { color: #8fb89a; }
        #journal .page .reward { margin: 14px 0; font-size: 13px; color: #ffd27a; }
        #journal .page .follow { margin-top: 12px; padding: 10px 18px; }
        #journal .page .follow:disabled { opacity: 0.6; cursor: default; }
        #journal .none { font-size: 14px; line-height: 1.7; color: #93a8c4; }
        #journal .foot { display: flex; align-items: center; justify-content: space-between;
          margin-top: 18px; font-size: 12px; color: #7f93ad; letter-spacing: 1px; }
        #journal .foot button { padding: 9px 20px; }
        @media (max-width: 640px) {
          #journal .book { padding: 16px; }
          #journal .pages { grid-template-columns: 1fr; gap: 14px; }
          #journal .list { max-height: 34vh; }
        }
      </style>
      <div class="book">
        <div class="top"><h2>journal</h2>
          <div role="tablist">
            <button type="button" class="tab" role="tab" data-tab="quests">Quests</button>
            <button type="button" class="tab" role="tab" data-tab="creatures">Creatures</button>
          </div></div>
        <div class="pages"><div class="list"></div><div class="page"></div></div>
        <div class="foot"><span><span data-key="KeyJ">J</span> / Esc — close</span>
          <button type="button" class="close">Close</button></div>
      </div>
    `;
    container.appendChild(el);
    this.el = el;
    this.listEl = el.querySelector('.list');
    this.pageEl = el.querySelector('.page');
    this.tabEls = [...el.querySelectorAll('.tab')];
    for (const tab of this.tabEls) {
      tab.addEventListener('click', () => {
        this.tab = tab.dataset.tab;
        this.refresh();
      });
    }
    el.querySelector('.close').addEventListener('click', () => this.toggle(false));
  }

  toggle(force) {
    this.open = force ?? !this.open;
    this.el.classList.toggle('open', this.open);
    if (!this.open) return;
    this.selected = this.quests.tracked ?? this.quests.active[0] ?? this.quests.finished[0] ?? null;
    this.refresh();
    if (document.pointerLockElement) document.exitPointerLock();
  }

  update() {
    if (this.input.wasPressed('KeyJ')) this.toggle();
    else if (this.open && this.input.wasPressed('Escape')) this.toggle(false);
  }

  refresh() {
    for (const tab of this.tabEls) {
      tab.setAttribute('aria-selected', String(tab.dataset.tab === this.tab));
    }
    if (this.tab === 'creatures') {
      this.listEl.replaceChildren(...this.creatures.rows(() => this.refresh()));
      this.pageEl.replaceChildren(...this.creatures.page());
      return;
    }
    const groups = [
      ['MAIN STORY', this.quests.active.filter((q) => q.kind === 'main')],
      ['SIDE QUESTS', this.quests.active.filter((q) => q.kind === 'side')],
      ['FINISHED', this.quests.finished],
    ];
    const rows = [];
    for (const [name, quests] of groups) {
      if (!quests.length) continue;
      rows.push(make('div', 'group', name), ...quests.map((q) => this._entry(q)));
    }
    this.listEl.replaceChildren(...rows);
    this._showPage();
  }

  _entry(quest) {
    const status = this.quests.status(quest.id);
    const row = make('button', `entry ${status}`, quest.title);
    row.classList.toggle('selected', quest === this.selected);
    const note = status === 'ready' ? 'Ready to report'
      : quest === this.quests.tracked ? 'Following' : '';
    if (note) row.appendChild(make('small', '', note));
    row.addEventListener('click', () => {
      this.selected = quest;
      this.refresh();
    });
    return row;
  }

  _showPage() {
    const quest = this.selected;
    if (!quest) {
      this.pageEl.replaceChildren(make('div', 'none',
        'Nothing written yet. Professor Maelis at the academy gate is said to have work.'));
      return;
    }
    const status = this.quests.status(quest.id);
    const parts = [
      make('h3', '', quest.title),
      make('div', 'from', `For ${this.npcs.person(quest.giver)?.fullName ?? 'someone in the valley'}`),
      make('div', 'about', quest.summary),
    ];
    for (const goal of this.quests.goals(quest.id)) {
      const count = goal.need > 1 ? `  ${goal.have} / ${goal.need}` : '';
      parts.push(make('div', `goal${goal.met ? ' met' : ''}`,
        `${goal.met ? '✓' : '○'}  ${goal.text}${count}`));
    }
    if (status === 'ready') parts.push(make('div', 'goal', `➜  ${quest.returnText}`));
    const reward = describeReward(quest.reward);
    if (reward) parts.push(make('div', 'reward', `Reward:  ${reward}`));
    if (status !== 'done') {
      const following = quest === this.quests.tracked;
      const button = make('button', 'follow', following ? 'Following' : 'Follow this quest');
      button.disabled = following;
      button.addEventListener('click', () => {
        this.quests.track(quest.id);
        this.refresh();
      });
      parts.push(button);
    }
    this.pageEl.replaceChildren(...parts);
  }
}
