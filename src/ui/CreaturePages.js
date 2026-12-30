import { CREATURES } from '../combat/creatures.js';
import { KINDS } from '../combat/kinds.js';
import { make } from './dom.js';

// The half of the journal that is about what lives in the valley

export class CreaturePages {
  constructor(bestiary) {
    this.bestiary = bestiary;
    this.selected = null;
  }

  // Rows for the list on the left. `redraw` is called when one is chosen.
  rows(redraw) {
    const { bestiary } = this;
    if (!bestiary.has(this.selected)) this.selected = bestiary.met[0] ?? null;
    return [
      make('div', 'group', `MET  ${bestiary.met.length} / ${bestiary.total}`),
      ...bestiary.met.map((kind) => {
        const row = make('button', 'entry', KINDS[kind].name);
        row.classList.toggle('selected', kind === this.selected);
        const learned = bestiary.facts(kind).filter((fact) => fact.known).length;
        row.appendChild(make('small', '', `${learned} of ${CREATURES[kind].facts.length} learned`));
        row.addEventListener('click', () => {
          this.selected = kind;
          redraw();
        });
        return row;
      }),
    ];
  }

  page() {
    const kind = this.selected;
    if (!kind) {
      return [make('div', 'none',
        'You have met nothing worth writing down. The forest’s edge would be a start.')];
    }
    const felled = this.bestiary.felled[kind];
    return [
      make('h3', '', KINDS[kind].name),
      make('div', 'from', felled ? `Brought down: ${felled}` : 'Seen, and so far left alone'),
      make('div', 'about', CREATURES[kind].about),
      ...this.bestiary.facts(kind).map((fact) => (fact.known
        ? make('div', 'fact', fact.text)
        : make('div', 'fact unknown', `Bring down ${fact.left} more to learn something else`))),
    ];
  }
}
