// Which crate to point out when the player is stuck or learning: one that can leave
// right now, into a free slot, in a colour the dragons need and no cannon already covers.

import { allCrates, canLeave, isUncovered } from './board.js';
import { HINTS } from './config.js';
import { isOnScreen, segmentDistance, segmentPosition } from './dragon.js';

/** Returns a crate to suggest, or null when there's no good move. */
export function findHintCrate(game) {
  const hasFreeSlot = game.slots.some((slot) => isFreeSlot(slot));
  if (!hasFreeSlot) return null;

  const movable = allCrates(game.grid).filter((crate) => !crate.isHidden && isUncovered(game.grid, crate) && canLeave(game.grid, crate, game.tunnels));
  for (const { color, visible } of neededColors(game)) {
    const crate = bestFit(movable.filter((candidate) => candidate.color === color), visible);
    if (crate) return crate;
  }
  return null;
}

/**
 * The crate whose shots best fit the segments on show: the most shots that won't be left
 * over, or else the fewest, so its cannon doesn't sit waiting with shots to spare.
 */
function bestFit(crates, visible) {
  const fitting = crates.filter((crate) => crate.shots <= visible);
  if (fitting.length > 0) return fitting.reduce((best, crate) => (crate.shots > best.shots ? crate : best));
  return crates.reduce((best, crate) => (crate.shots < best.shots ? crate : best), crates[0] ?? null);
}

function isFreeSlot(slot) {
  return (slot.kind === 'open' || slot.kind === 'temporary') && !slot.cannon;
}

/**
 * Colours the dragons show, most urgent first (the segment closest to the girl), that
 * the loaded cannons won't already cover, as { color, visible }: `visible` counts the
 * uncovered segments of that colour on screen. Colours still off-screen come last.
 */
export function neededColors(game) {
  const covered = new Map();
  for (const { cannon } of game.slots) {
    if (cannon) covered.set(cannon.color, (covered.get(cannon.color) ?? 0) + cannon.shotsLeft);
  }

  const segments = game.dragons.flatMap((dragon) =>
    dragon.segments.map((segment, index) => ({
      color: segment.color,
      isTargeted: segment.targeted,
      isVisible: isOnScreen(segmentPosition(dragon, index)),
      distance: segmentDistance(dragon, index),
    })),
  );
  segments.sort((a, b) => Number(b.isVisible) - Number(a.isVisible) || b.distance - a.distance);

  const needed = new Map();
  for (const segment of segments) {
    if (segment.isTargeted) continue;
    const coverage = covered.get(segment.color) ?? 0;
    if (coverage > 0) covered.set(segment.color, coverage - 1);
    else if (!needed.has(segment.color)) needed.set(segment.color, { color: segment.color, visible: 0 });
    if (coverage === 0 && segment.isVisible) needed.get(segment.color).visible += 1;
  }
  return [...needed.values()];
}

/** Any move by the player hides the hint and starts the idle wait again. */
export function noteActivity(game) {
  game.idleTimer = 0;
  game.hintCrate = null;
}

export function updateHint(game, dt) {
  game.idleTimer += dt;
  if (game.hintCrate || game.idleTimer < game.hintDelay) return;
  game.hintCrate = findHintCrate(game);
  if (!game.hintCrate) game.idleTimer -= HINTS.retryDelay;
}
