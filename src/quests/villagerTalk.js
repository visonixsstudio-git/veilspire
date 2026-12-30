// Turns a villager into a conversation the DialogueRunner can hold: the quests
// they give, the things they like to talk about, and trade if they keep a stall.
// The tree is built when the talk begins, so it always matches how things stand.

function questNodes(quest, status, speaker, tree) {
  const { talk } = quest;
  const node = (part, body) => {
    const id = `${quest.id}-${part}`;
    tree[id] = { speaker, ...body };
    return id;
  };
  if (status === 'available') {
    const accepted = node('accepted', {
      text: talk.accepted, choices: [{ label: 'I will be back.', next: null }],
    });
    return {
      label: talk.ask,
      next: node('offer', {
        text: talk.offer,
        choices: [
          { label: talk.yes, next: accepted, effect: (c) => c.quests.accept(quest.id) },
          { label: 'Not today.', next: null },
        ],
      }),
    };
  }
  if (status === 'ready') {
    return {
      label: talk.report,
      next: node('done', {
        text: talk.thanks,
        onEnter: (c) => c.quests.finish(quest.id),
        choices: [{ label: 'Gladly.', next: null }],
      }),
    };
  }
  if (status === 'active') {
    return {
      label: `About “${quest.title}”…`,
      next: node('waiting', {
        text: talk.waiting, choices: [{ label: 'I am working on it.', next: 'more' }],
      }),
    };
  }
  return null;
}

// What someone has to say about work: reports first, then offers, then reminders
const ORDER = ['ready', 'available', 'active'];

export function questsFrom(giver, quests) {
  return quests.quests
    .filter((q) => q.giver === giver && q.talk && ORDER.includes(quests.status(q.id)))
    .sort((a, b) => ORDER.indexOf(quests.status(a.id)) - ORDER.indexOf(quests.status(b.id)));
}

export function villagerTree(villager, { worldState, quests, onTrade = null }) {
  const speaker = villager.title;
  const tree = {};
  const choices = questsFrom(villager.id, quests)
    .map((q) => questNodes(q, quests.status(q.id), speaker, tree));

  if (onTrade) choices.push({ label: 'Show me your wares.', next: null, effect: onTrade });
  villager.topics.forEach((topic, i) => {
    if (topic.when && !topic.when(worldState, quests)) return;
    const id = `topic${i}`;
    choices.push({ label: topic.ask, next: id });
    tree[id] = {
      speaker,
      text: topic.answer,
      onEnter: (c) => { if (topic.sets) c.worldState.set(topic.sets); },
      choices: [{ label: 'I see.', next: 'more' }],
    };
  });
  choices.push({ label: 'Goodbye.', next: null });

  tree.start = { speaker, text: villager.greeting, choices };
  tree.more = { speaker, text: 'Was there something else?', choices };
  return tree;
}
