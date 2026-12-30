import { VILLAGERS } from '../world/villagers.js';
import { SUMMIT } from '../world/frostpeak/mountain.js';

// Work from the people of Frostpeak: Marit at the lodge, Joss on the trail and
// Ivo out on the ice.

const fenn = VILLAGERS.find((v) => v.id === 'fenn');

export const FROSTPEAK_QUESTS = [
  {
    id: 'firstfires',
    kind: 'side',
    title: 'A Fire at Every Turn',
    giver: 'marit',
    summary: 'The cairns along the trail have gone cold, and Marit is running out of beds for ' +
      'the people who are carried in. Fire magic lights a cairn, and it stays lit.',
    goals: [{ type: 'find', what: 'cairn', count: 3, text: 'Light cairns on the mountain' }],
    reward: { crowns: 90, xp: 150, virtue: 9, gear: 'robeFur' },
    returnText: 'Tell Marit the trail is lit',
    gossip: 'There are fires on Frostpeak again. My uncle counted three, twice.',
    talk: {
      ask: 'You have a lot of beds made up.',
      offer: 'I have a lot of people carried in. There were fires all the way up once, and you ' +
        'walked from one to the next. Now they walk from one to nothing. Light me three and I ' +
        'might get some of these sheets back.',
      yes: 'I will light three of them.',
      accepted: 'Any fire spell will do it, they are not proud. Stand by each one until you ' +
        'can feel your ears, and only then go on.',
      waiting: 'I can see the trail from the window. It is still mostly dark, and so am I.',
      report: 'Three cairns burning, Marit.',
      thanks: 'I saw. I counted them out loud and the soup boiled over. Here, these were my ' +
        'husband’s. He is not dead, he moved to the coast. Put them on before you go out.',
    },
  },
  {
    id: 'hounds',
    kind: 'side',
    title: 'Nobody Runs',
    giver: 'joss',
    summary: 'Hounds of frost have taken to waiting beside the trail. Joss has stopped taking ' +
      'people up until there are fewer of them.',
    goals: [{ type: 'kill', what: 'hound', count: 6, text: 'Bring down frost hounds' }],
    reward: { crowns: 140, xp: 180, virtue: 9, items: { healPotion: 2 } },
    returnText: 'Tell Joss the trail is quieter',
    gossip: 'Joss is taking people up the mountain again. Some of them are even coming back.',
    talk: {
      ask: 'Not guiding today?',
      offer: 'Not today, nor yesterday. The hounds have learnt where the trail goes. I tell ' +
        'people to stand still, and they say yes, and then they run. Take six away and I can ' +
        'go back to only worrying about the weather.',
      yes: 'Six hounds. And I will not run.',
      accepted: 'They crouch before they come. When one goes low, step aside, and let it go ' +
        'past you. It cannot turn on snow any better than you can.',
      waiting: 'I heard them again last night. They sounded well fed.',
      report: 'Six fewer hounds. I walked.',
      thanks: 'You walked! I will be telling that one to everybody. Take these, I keep them ' +
        'for people who did not listen.',
    },
  },
  {
    id: 'brothers',
    kind: 'side',
    title: 'Thirty Years of Fish',
    giver: 'ivo',
    summary: 'Ivo and Old Fenn have not spoken for thirty years. Ivo has a question for his ' +
      'brother, down on the dock at Mirefall, and would like it to be somebody else’s idea.',
    goals: [{
      type: 'flag', flag: 'fennAnswered', text: 'Ask Old Fenn what Ivo wants to know',
      place: { x: fenn.x, z: fenn.z },
    }],
    reward: { crowns: 120, xp: 170, virtue: 14, items: { frostLeaf: 3, aetherDust: 1 } },
    returnText: 'Take Fenn’s answer to Ivo',
    gossip: 'Old Fenn had a visitor on the dock. They sat there all day and did not say a word.',
    talk: {
      ask: 'Is there anything you want from down below?',
      offer: 'No. … There was a pike. Our mother’s birthday. I say I had the net, and he says ' +
        'he had the net. If you happened to be passing the dock, you could ask him who had ' +
        'the net. Not from me.',
      yes: 'I might happen to be passing.',
      accepted: 'I am not in any hurry. It has only been thirty years. … He will be up early, ' +
        'he always was.',
      waiting: 'You have not been, then. Good. I mean, there is no hurry.',
      report: 'He says that you had the net.',
      thanks: 'He said that? He said that I … Hm. The ice is getting in my eyes. It does that. ' +
        'Take these, and mind how you go. I think I may go down for a day. For the bait.',
    },
  },
  {
    id: 'whitefires',
    kind: 'side',
    title: 'The Wrong Sort of Fire',
    giver: 'marit',
    after: ['firstfires'],
    summary: 'White fires burn high on Frostpeak, and give no heat. Rimecallers keep them, and ' +
      'call ice up out of the ground under anyone who comes to get warm.',
    goals: [{ type: 'kill', what: 'rimecaller', count: 2, text: 'Bring down rimecallers' }],
    reward: { crowns: 190, xp: 230, virtue: 11, items: { healPotion: 1, manaPotion: 1 } },
    returnText: 'Tell Marit about the white fires',
    gossip: 'If you see a white light on the mountain now, it is only the moon. Probably.',
    talk: {
      ask: 'Somebody new in the end bed?',
      offer: 'A lad who saw a fire above the trail and went to sit by it. It was the wrong ' +
        'sort of fire. There are things up there that keep it burning, and they burn it cold. ' +
        'Two of them that I know of.',
      yes: 'I will see to the two you know of.',
      accepted: 'He says the ground goes pale before the ice comes up. So if the ground goes ' +
        'pale, be somewhere else. He was very clear about it, once his teeth stopped.',
      waiting: 'The lad is sitting up. He keeps asking if it is still burning.',
      report: 'Both of them are out.',
      thanks: 'Then I will tell him, and he can stop looking at my hearth like that. Sit. You ' +
        'are having soup, and you are taking these.',
    },
  },
  {
    id: 'lastcairn',
    kind: 'side',
    title: 'The Last Cairn',
    giver: 'joss',
    after: ['firstfires', 'hounds'],
    summary: 'A cairn stands on the summit that nobody living has seen alight. They say that ' +
      'when it burns, it can be seen from every door in the valley.',
    goals: [{
      type: 'flag', flag: 'summitLit', text: 'Light the cairn on the summit',
      place: { x: SUMMIT.x, z: SUMMIT.z },
    }],
    reward: { crowns: 250, xp: 320, virtue: 15, mana: 15, items: { aetherDust: 2 } },
    returnText: 'Come down and tell Joss',
    gossip: 'You can see a light on top of Frostpeak at night. My grandmother cried.',
    talk: {
      ask: 'Have you ever been to the top?',
      offer: 'Four times, and never with a fire that lasted. My teacher carried a coal up ' +
        'there in a tin, and it went out one bend below. He never said much about it. You ' +
        'could simply light the thing. Would you?',
      yes: 'I will light it for him.',
      accepted: 'Go from fire to fire, and let every squall blow past before you leave one. ' +
        'The last stretch has no shelter at all. You will want to hurry. Do not.',
      waiting: 'Still dark up there. No shame in turning back. I have done it more often than ' +
        'not.',
      report: 'The Last Cairn is lit.',
      thanks: 'I know. I was looking when it caught. I had something ready to say, about him, ' +
        'and it has gone clean out of my head. Thank you. That was not it, but thank you.',
    },
  },
];
