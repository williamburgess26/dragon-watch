// Random events during a level: a cannon that jams until the player taps it. It never
// changes shots or segments, so every level stays winnable. (Ice storms that froze a
// dragon solid were removed: decided, to keep the core loop clear.)

import { RANDOM_EVENTS } from './config.js';
import { slotPosition } from './combat.js';
import { emit } from './events.js';
import { randomInt } from './util.js';

/** Seconds until the first event, or null on levels without events. */
export function firstEventDelay(level) {
  return level >= RANDOM_EVENTS.fromLevel ? RANDOM_EVENTS.firstDelay : null;
}

export function updateRandomEvents(game, dt, random) {
  if (game.nextEventIn === null) return;
  game.nextEventIn -= dt;
  if (game.nextEventIn > 0) return;

  const slots = jammableSlots(game);
  if (slots.length === 0) {
    game.nextEventIn = RANDOM_EVENTS.retryDelay;
    return;
  }
  jamCannon(game, slots[randomInt(slots.length, random)]);
  const gap = RANDOM_EVENTS.maxGap - RANDOM_EVENTS.minGap;
  game.nextEventIn = RANDOM_EVENTS.minGap + random() * gap;
}

/** Cannons that are in place, loaded and not already jammed. */
function jammableSlots(game) {
  return game.slots.flatMap((slot, index) => {
    const cannon = slot.cannon;
    const canJam = cannon && cannon.arrivalTimer <= 0 && cannon.shotsLeft > 0 && cannon.jamTimer <= 0;
    return canJam ? [index] : [];
  });
}

export function jamCannon(game, slotIndex) {
  game.slots[slotIndex].cannon.jamTimer = RANDOM_EVENTS.jamDuration;
  emit(game, 'jam', { slotIndex });
  emit(game, 'toast', { text: 'Cannon jammed! Tap it to fix' });
}

/** Returns true when the slot held a jammed cannon and it was fixed. */
export function unjamCannon(game, slotIndex) {
  const cannon = game.slots[slotIndex]?.cannon;
  if (!cannon || cannon.jamTimer <= 0) return false;
  cannon.jamTimer = 0;
  emit(game, 'burst', { ...slotPosition(slotIndex), color: cannon.color });
  emit(game, 'unjam', { slotIndex });
  return true;
}
