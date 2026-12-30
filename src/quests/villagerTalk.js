// Turns a villager into a conversation the DialogueRunner can hold. The tree is
// built when the talk begins, so it always matches how things stand.

export function villagerTree(villager, { worldState }) {
  const speaker = villager.title;
  const tree = {};
  const choices = [];

  villager.topics.forEach((topic, i) => {
    if (topic.when && !topic.when(worldState)) return;
    const id = `topic${i}`;
    choices.push({ label: topic.ask, next: id });
    tree[id] = { speaker, text: topic.answer, choices: [{ label: 'I see.', next: 'more' }] };
  });

  choices.push({ label: 'Goodbye.', next: null });
  tree.start = { speaker, text: villager.greeting, choices };
  tree.more = { speaker, text: 'Was there something else?', choices };
  return tree;
}
