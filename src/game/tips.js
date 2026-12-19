// "New!" tips that explain a mechanic the first time it matters. Each is shown once
// per player: on a level's intro card, or when its event first happens mid-level.

import { PLAZA } from './config.js';

/** The guided first level counts as a tip too, so it only runs once. */
export const TUTORIAL_TIP = 'basics';

export const TIPS = [
  {
    id: 'stacks',
    fromLevel: 2,
    title: 'Stacked crates',
    text: 'Only the top crate of a stack can move. A raised crate slides over lower stacks.',
  },
  {
    id: 'diagonals',
    fromLevel: 3,
    title: 'Diagonal arrows',
    text: 'Some crates slide diagonally. Check the whole diagonal line is clear first.',
  },
  {
    id: 'boosters',
    fromLevel: 4,
    title: 'Boosters',
    text: '+1 slot adds a cannon slot. Shuffle mixes the crates. Freeze stops the dragons. Clear removes one colour. Each uses one you own, or costs coins.',
  },
  {
    id: 'two-dragons',
    fromLevel: PLAZA.twoDragonsFrom,
    title: 'Two dragons',
    text: 'From here on, some levels send two dragons, one from each side. Keep an eye on both coming-next strips.',
  },
  {
    id: 'slots-full',
    event: 'slots-full',
    title: 'Slots full',
    text: 'Every cannon slot is busy. Unlock a slot for this level, use +1 slot, or wait for a cannon to empty.',
  },
  {
    id: 'ice-storm',
    event: 'ice-storm',
    title: 'Ice storm',
    text: "A dragon is frozen solid for a few seconds. It stops moving, but cannons can't hit it until it thaws.",
  },
  {
    id: 'jam',
    event: 'jam',
    title: 'Jammed cannon',
    text: 'A cannon has jammed and stopped firing. Tap it to fix it straight away.',
  },
];

/** The first unseen tip for this level's intro, or null. One at a time, so nobody gets a wall of text. */
export function levelTip(level, seenTips) {
  return TIPS.find((tip) => tip.fromLevel && tip.fromLevel <= level && !seenTips.includes(tip.id)) ?? null;
}

export function isKnownTip(id) {
  return id === TUTORIAL_TIP || TIPS.some((tip) => tip.id === id);
}

/** The unseen tip for a game event, such as 'ice-storm', or null. */
export function eventTip(eventType, seenTips) {
  return TIPS.find((tip) => tip.event === eventType && !seenTips.includes(tip.id)) ?? null;
}
