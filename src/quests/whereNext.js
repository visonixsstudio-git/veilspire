import { towards } from '../world/catacombs/plan.js';

// Where to go for the quest being followed: a line of text, and a place for the
// map to point at when there is one.

const horizontal = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function nearest(points, from) {
  let best = null;
  let bestDistance = Infinity;
  for (const point of points) {
    const d = horizontal(point, from);
    if (d < bestDistance) {
      best = point;
      bestDistance = d;
    }
  }
  return best;
}

function candidates(goal, { enemies, caches, collectibles, plants, cairns, carvings }) {
  if (goal.place) return [goal.place];
  if (goal.type === 'kill') {
    return enemies.enemies
      .filter((e) => !e.dead && !e.removed && e.kind === goal.what)
      .map((e) => e.position);
  }
  if (goal.type === 'clear') {
    return enemies.camps.filter((camp) => !camp.cleared && !camp.buried).map((camp) => camp.position);
  }
  if (goal.what === 'cache') return caches.caches.map((c) => c.pos);
  if (goal.what === 'shard') return collectibles.shards.map((s) => s.position);
  if (goal.what === 'cairn') return cairns.all.filter((c) => !c.lit).map((c) => c.position);
  if (goal.what === 'carving') return carvings.unread.map((c) => c.position);
  if (goal.type === 'bring') {
    return plants.nodes.filter((n) => n.itemId === goal.item).map((n) => n.pos);
  }
  return [];
}

// Anything on the other side of the stair is reached by way of the stair
export function whereNext(quests, npcs, world, from) {
  const next = goalOf(quests, npcs, world, from);
  return next?.at ? { ...next, at: towards(next.at, from) } : next;
}

function goalOf(quests, npcs, world, from) {
  const quest = quests.tracked ?? null;
  if (!quest) {
    // Nothing in hand: the story is wherever its next chapter is offered
    const next = quests.quests.find(
      (q) => q.kind === 'main' && quests.status(q.id) === 'available',
    );
    const giver = next && npcs.person(next.giver);
    return giver ? {
      kind: 'main', label: next.offerText ?? `Speak with ${giver.fullName}`, at: giver.position,
    } : null;
  }

  if (quests.status(quest.id) === 'ready') {
    const giver = npcs.person(quest.giver);
    return { kind: quest.kind, label: quest.returnText, at: giver?.position ?? null };
  }
  const open = quests.goals(quest.id).find((g) => !g.met);
  const label = open.need > 1 ? `${open.text} · ${open.have}/${open.need}` : open.text;
  return { kind: quest.kind, label, at: nearest(candidates(open.goal, world), from) };
}
