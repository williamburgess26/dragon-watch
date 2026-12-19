// What the princess says: a line in the level intro, short cries in her speech bubble
// during play, and a line when the level is won or lost. Picked from the level number,
// so the same level always opens with the same line.

import { levelKind } from './config.js';

const INTRO_LINES = {
  normal: [
    'Is that a dragon? It is. Please help!',
    'They’re back! Load the cannons, quick!',
    'I can hear wings. Here they come!',
    'Match the colours and they won’t reach me.',
    'Oh no, oh no, oh no. You can do this!',
    'Stay calm, stay calm... Are you calm? I’m not.',
    'I was only out picking flowers!',
    'Something big is coming this way.',
  ],
  boss: [
    'Two huge dragons! Use your boosters if you need to.',
    'The biggest dragons I’ve ever seen. Be brave!',
    'Boss dragons! They’re faster, so be quick.',
  ],
  breather: [
    'Just a sleepy one this time. Phew.',
    'A slow one! Time to catch our breath.',
    'This dragon looks tired. Let’s be quick anyway.',
  ],
};

const START_CRIES = ['Help!', 'Eek, dragons!', 'Over here!', 'Save me!', 'Hurry!'];

const HIT_CRIES = {
  2: ['Ouch!', 'Hot, hot, hot!', 'My dress!'],
  1: ['Please hurry!', 'One more and I’m toast!', 'Not again!'],
};

const WIN_LINES = ['You did it! Thank you!', 'Phew! I knew you could.', 'They’ve flown away. You’re my hero!', 'Safe again, thanks to you!'];
const PERFECT_LINES = ['Not even a singed hair. Amazing!', 'Perfect! They never touched me.', 'Flawless! Let’s do that again.'];
const LOSS_LINES = ['Too hot... let’s try that again.', 'I’m all singed. One more go?', 'So close! I believe in you.'];
const WIN_CRIES = ['Hooray!', 'Yay!', 'We did it!'];
const LOSS_CRIES = ['Oh no...', 'Ow...', 'Too hot!'];

function pick(lines, level) {
  return lines[(level * 7 + 3) % lines.length];
}

export function introLine(level) {
  return pick(INTRO_LINES[levelKind(level)], level);
}

export function startCry(level) {
  return pick(START_CRIES, level);
}

/** heartsLeft is after the hit; with none left she says her losing cry. */
export function hitCry(heartsLeft, level) {
  if (heartsLeft <= 0) return pick(LOSS_CRIES, level);
  return pick(HIT_CRIES[Math.min(2, heartsLeft)], level + heartsLeft);
}

export function winCry(level) {
  return pick(WIN_CRIES, level);
}

export function winLine(level, isPerfect) {
  return pick(isPerfect ? PERFECT_LINES : WIN_LINES, level);
}

export function lossLine(level) {
  return pick(LOSS_LINES, level);
}
