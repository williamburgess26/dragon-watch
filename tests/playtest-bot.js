// A simple player for difficulty tests: every so often it taps the crate the idle hint
// would suggest, and taps any jammed cannon. It never buys boosters or unlocks slots, so
// a level it can win is fair for a new player without spending anything.

import { RULES } from '../src/game/config.js';
import { createGame, tapCrate, tapSlot, update } from '../src/game/game.js';
import { findHintCrate } from '../src/game/hints.js';
import { createRandom } from '../src/game/util.js';

const FRAME = 1 / 30;
const THINK_TIME = 0.7; // seconds between the bot's moves, slower than a keen player
const TIME_LIMIT = 900; // seconds of game time before giving up on a level

/** Plays one level to the end. Returns { status, hearts, seconds }. */
export function playLevel(level, { thinkTime = THINK_TIME } = {}) {
  const game = createGame(level, RULES.startingCoins);
  const eventRandom = createRandom(level);
  let seconds = 0;
  let nextMove = thinkTime;
  while (game.status === 'playing' && seconds < TIME_LIMIT) {
    update(game, FRAME, eventRandom);
    game.events.length = 0;
    seconds += FRAME;
    if (seconds < nextMove) continue;
    nextMove += thinkTime;
    makeMove(game);
  }
  return { status: game.status, hearts: game.hearts, seconds: Math.round(seconds) };
}

function makeMove(game) {
  const jammed = game.slots.findIndex((slot) => slot.cannon?.jamTimer > 0);
  if (jammed >= 0) return tapSlot(game, jammed);
  const crate = findHintCrate(game);
  if (crate) tapCrate(game, crate.col, crate.row);
}
