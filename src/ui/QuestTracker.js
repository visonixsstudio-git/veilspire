// The quest you are following, in the corner of the screen. On touch screens
// that corner belongs to buttons, and the line under the map does this job.

export class QuestTracker {
  constructor(container, log) {
    this.log = log;
    const el = document.createElement('div');
    el.id = 'tracker';
    el.innerHTML = `
      <style>
        #tracker { position: absolute; top: 70px; left: 28px; max-width: 270px; display: none;
          padding: 10px 16px; border-radius: 10px; border: 1px solid rgba(190,210,235,0.25);
          background: rgba(8,12,22,0.55); color: #dce8f5; pointer-events: none;
          font: 14px/1.55 Georgia, serif; }
        #tracker .qname { color: #c9a24a; letter-spacing: 1px; margin-bottom: 4px;
          font-variant: small-caps; font-size: 15px; }
        #tracker .met { color: #8fb89a; }
        html.touch-ui #tracker { display: none !important; }
      </style>
      <div class="qname"></div>
      <div class="goals"></div>
    `;
    container.appendChild(el);
    this.el = el;
    this.nameEl = el.querySelector('.qname');
    this.goalsEl = el.querySelector('.goals');
    this._shown = '';
  }

  update() {
    const quest = this.log.tracked;
    const lines = !quest ? []
      : this.log.status(quest.id) === 'ready' ? [{ text: quest.returnText ?? 'Report back', met: false }]
      : this.log.goals(quest.id).map((g) => ({
          text: g.need > 1 ? `${g.text}: ${g.have} / ${g.need}` : g.text, met: g.met,
        }));
    // Only touch the page when there is something new to say
    const key = quest ? quest.id + JSON.stringify(lines) : '';
    if (key === this._shown) return;
    this._shown = key;
    this.el.style.display = quest ? 'block' : 'none';
    if (!quest) return;
    this.nameEl.textContent = quest.title;
    this.goalsEl.replaceChildren(...lines.map(({ text, met }) => {
      const line = document.createElement('div');
      line.textContent = met ? `✓ ${text}` : text;
      line.classList.toggle('met', met);
      return line;
    }));
  }
}
