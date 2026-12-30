import { inRoom } from '../world/catacombs/plan.js';

// Work from Aldith, who keeps the graveyard and would like to keep the rest of
// it as well.

export const CATACOMB_QUESTS = [
  {
    id: 'restless',
    kind: 'side',
    title: 'Lie Down When You Are Told',
    giver: 'aldith',
    summary: 'The guards buried under the graveyard have got up again and taken their swords ' +
      'with them. Aldith would like them put back. A guard that falls will stand up once more ' +
      'unless its bones are scattered.',
    goals: [{ type: 'kill', what: 'guard', count: 5, text: 'Lay grave guards to rest' }],
    reward: { crowns: 130, xp: 180, virtue: 9, items: { healPotion: 2 } },
    returnText: 'Tell Aldith they are lying down',
    gossip: 'The sexton has been whistling. Nobody knew that she could.',
    talk: {
      ask: 'You look as if you have not slept.',
      offer: 'I have not, because they have not. The old guards are up and walking about down ' +
        'there, in the armour we buried them in. Forty years I have tucked those men in. Put ' +
        'five of them back for me, would you?',
      yes: 'Five guards, back to bed.',
      accepted: 'They fall over easily enough. It is the getting up again you want to watch. ' +
        'And if one lifts his sword over his head, do not stand there admiring it.',
      waiting: 'I can still hear boots. They are very good boots, I chose them.',
      report: 'Five of them are lying down again.',
      thanks: 'And staying down? Well. I shall go and have a sit on the step and listen to ' +
        'nothing. Take these, I bought them for my nerves and I seem to have some left.',
    },
  },
  {
    id: 'wallwords',
    kind: 'side',
    title: 'What the Walls Say',
    giver: 'aldith',
    summary: 'There are words cut into the walls of the catacombs. Aldith has dusted them for ' +
      'forty years and never learnt to read.',
    goals: [{ type: 'find', what: 'carving', count: 6, text: 'Read carvings in the catacombs' }],
    reward: { crowns: 80, xp: 160, virtue: 10, gear: 'robeShroud' },
    returnText: 'Tell Aldith what the walls say',
    gossip: 'Aldith is learning her letters. She has got as far as “Here lies”.',
    talk: {
      ask: 'What do the carvings say, down there?',
      offer: 'I could not tell you. I have dusted every one of them for forty years, and I ' +
        'never had my letters. I always thought they might be rude. Would you read me some? ' +
        'Six would do. I would not ask anybody from the school.',
      yes: 'I will read them for you.',
      accepted: 'Look for a pale slab with a bit of a shine over it. And tell me truly. If it ' +
        'is rude, I would sooner know.',
      waiting: 'Do not tell me one at a time. I want to sit down for it.',
      report: 'One of them says the door was never locked.',
      thanks: 'Never locked … and they were glad of visitors? All this time I have been going ' +
        'down there on tiptoe. Here. It is good cloth, it was only used the once, and I have ' +
        'washed it four times.',
    },
  },
  {
    id: 'coldpews',
    kind: 'side',
    title: 'Somebody in the Back Pew',
    giver: 'aldith',
    after: ['restless'],
    summary: 'Shades sit in the Quiet Chapel, and come out through the walls at whoever is ' +
      'warm. Aldith used to eat her lunch in there.',
    goals: [{ type: 'kill', what: 'shade', count: 4, text: 'Send shades on their way' }],
    reward: { crowns: 160, xp: 210, virtue: 11, items: { manaPotion: 2, aetherDust: 1 } },
    returnText: 'Tell Aldith the chapel is empty',
    gossip: 'Somebody saw a candle in the old chapel. Somebody alive had lit it, for once.',
    talk: {
      ask: 'Is it only the guards who walk?',
      offer: 'No. There is a chapel, off to the east. I had my lunch there most days, it is a ' +
        'nice quiet spot. Then one day the back pew was taken, and when I looked again so was ' +
        'the wall. They reach right into you, that lot. Four, I counted, before I left my lunch.',
      yes: 'I will clear the pews.',
      accepted: 'You can hardly see them until they mean it. When the eyes light up, step to ' +
        'one side. They only ever come straight on. They were never people for changing their ' +
        'minds.',
      waiting: 'I have been eating on the step. It is not the same. There are pigeons.',
      report: 'The chapel is empty. I found your lunch.',
      thanks: 'You did not eat it, I hope. That was in spring. Take these. They were in the ' +
        'collection plate, and I think you are what we were collecting for.',
    },
  },
  {
    id: 'founders',
    kind: 'side',
    title: 'Four Fires for the Founders',
    giver: 'aldith',
    after: ['restless', 'wallwords'],
    summary: 'A gate bars the Long Gallery, and behind it lie the four who built the academy. ' +
      'A carving in the Hall of Names tells how it is opened, and Aldith wants to know what ' +
      'was so important that they locked it in with themselves.',
    goals: [
      {
        type: 'flag', flag: 'foundersGate', text: 'Lift the gate in the Long Gallery',
        place: inRoom('gallery', 0, 17),
      },
      {
        type: 'flag', flag: 'foundersRead', text: 'Read what the founders left',
        place: inRoom('tomb', 0, -8),
      },
    ],
    reward: { crowns: 260, xp: 340, virtue: 16, mana: 15, items: { aetherDust: 2 } },
    returnText: 'Tell Aldith what the founders said',
    gossip: 'They say the founders’ gate is up. The professor went rather pale.',
    talk: {
      ask: 'What is behind the gate, north of the hall?',
      offer: 'The founders, all four. I have never been in. My mother had never been in. ' +
        'There is a trick to the gate, and it is written on the wall for whoever can read, ' +
        'which was never us. But you can.',
      yes: 'I will open it, and tell you what is there.',
      accepted: 'There are four cold fires in the chapel, and a chain by the skulls that does ' +
        'nothing. I have always thought those two should meet. And go softly in the gallery. ' +
        'The last man to run in there was very fast, and it did not help.',
      waiting: 'Still shut? Read the wall again. My mother always said the answer was in the ' +
        'last place you had dusted.',
      report: 'They left a warning. Something sleeps under the old ring.',
      thanks: 'And there I was, hoping for a recipe. … So the school is a watchtower, and ' +
        'nobody has been watching. You had better, then. Take this. It is from the founders, ' +
        'in a way. I am sure they would have got round to it.',
    },
  },
];
