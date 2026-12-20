// "New!" tips that explain a mechanic the first time it matters. Each is shown once
// per player: on a level's intro card, or when its event first happens mid-level.

import { BOARDS, MYSTERY, PLAZA, levelKind } from './config.js';
import { hasMysteryCrates } from './mystery.js';
import { boardKind } from './pile.js';

/** The guided first level counts as a tip too, so it only runs once. */
export const TUTORIAL_TIP = 'basics';

export const TIPS = [
  {
    id: 'arrows',
    fromLevel: 2,
    title: 'Clear the way',
    text: 'A crate slides the way its arrow points, and any crate in that line blocks it. A diagonal crate can\'t squeeze between two crates whose corners touch.',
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
    id: 'stacked',
    fromLevel: BOARDS.stacksFrom,
    boards: ['stacked', 'mixed'],
    title: 'Stacked crates',
    text: 'Some crates sit two high. Only the top one can move; the one under it is free once it goes.',
  },
  {
    id: 'mystery',
    fromLevel: MYSTERY.from,
    needsMystery: true,
    title: 'Mystery crates',
    text: 'Black crates hide their colour and shots. Clear the way out of one and it shows what it holds.',
  },
  {
    id: 'tunnels',
    fromLevel: BOARDS.tunnelsFrom,
    boards: ['tunnels', 'mixed'],
    title: 'Tunnels',
    text: 'A tunnel holds more crates. Each time the space at its mouth is clear, the next one slides out. The number says how many are left.',
  },
  {
    id: 'slots-full',
    event: 'slots-full',
    title: 'Slots full',
    text: 'Every cannon slot is busy. Unlock a slot for this level, use +1 slot, or wait for a cannon to empty.',
  },
  {
    id: 'jam',
    event: 'jam',
    title: 'Jammed cannon',
    text: 'A cannon has jammed and stopped firing. Tap it to fix it straight away.',
  },
];

/**
 * The first unseen tip for this level's intro, or null. One at a time, so nobody gets a wall
 * of text. A tip about a kind of board, or mystery crates, waits for a level that has them.
 */
export function levelTip(level, seenTips) {
  const board = boardKind(level, levelKind(level));
  const hasBoard = (tip) => !tip.boards || tip.boards.includes(board);
  const fits = (tip) => tip.fromLevel <= level && hasBoard(tip) && (!tip.needsMystery || hasMysteryCrates(level));
  return TIPS.find((tip) => tip.fromLevel && fits(tip) && !seenTips.includes(tip.id)) ?? null;
}

export function isKnownTip(id) {
  return id === TUTORIAL_TIP || TIPS.some((tip) => tip.id === id);
}

/** The unseen tip for a game event, such as 'jam', or null. */
export function eventTip(eventType, seenTips) {
  return TIPS.find((tip) => tip.event === eventType && !seenTips.includes(tip.id)) ?? null;
}
