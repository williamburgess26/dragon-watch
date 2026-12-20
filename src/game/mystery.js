// Mystery crates: black crates with a "?" that hide their colour and shots until their way
// out is clear. From MYSTERY.from, about half the levels have some. They never start free,
// and crates still in tunnels are never hidden, since a tunnel shows its next crate.

import { MYSTERY, levelSeed } from './config.js';
import { allCrates, canLeave, isUncovered } from './board.js';
import { emit } from './events.js';
import { createRandom } from './util.js';

/** True when a level has mystery crates, the same every time for a level. */
export function hasMysteryCrates(level) {
  if (level < MYSTERY.from) return false;
  return createRandom(levelSeed(level) + 3)() < MYSTERY.chance;
}

/**
 * Hides about MYSTERY.share of the crates on the board that can't leave yet. Uses its own
 * random numbers, so the rest of the level is the same with or without them.
 */
export function hideCrates(grid, tunnels, level) {
  if (!hasMysteryCrates(level)) return;
  const random = createRandom(levelSeed(level) + 4);
  for (const crate of allCrates(grid)) {
    const isFree = isUncovered(grid, crate) && canLeave(grid, crate, tunnels);
    if (!isFree && random() < MYSTERY.share) crate.isHidden = true;
  }
}

/** Shows any hidden crate whose way out is now clear. */
export function revealFreeCrates(game) {
  for (const crate of allCrates(game.grid)) {
    if (!crate.isHidden || !isUncovered(game.grid, crate) || !canLeave(game.grid, crate, game.tunnels)) continue;
    crate.isHidden = false;
    emit(game, 'crate-revealed', { crate });
  }
}
