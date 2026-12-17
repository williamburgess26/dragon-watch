// Random events during a level: an ice storm that freezes one dragon solid, and a
// cannon that jams until the player taps it. Neither changes shots or segments, so
// every level stays winnable.

import { RANDOM_EVENTS } from './config.js';
import { slotPosition } from './combat.js';
import { isDefeated, isOnScreen, segmentPosition } from './dragon.js';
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

  const choices = [
    ...freezableDragons(game).map((dragonIndex) => () => iceDragon(game, dragonIndex)),
    ...jammableSlots(game).map((slotIndex) => () => jamCannon(game, slotIndex)),
  ];
  if (choices.length === 0) {
    game.nextEventIn = RANDOM_EVENTS.retryDelay;
    return;
  }
  choices[randomInt(choices.length, random)]();
  const gap = RANDOM_EVENTS.maxGap - RANDOM_EVENTS.minGap;
  game.nextEventIn = RANDOM_EVENTS.minGap + random() * gap;
}

/** Dragons worth freezing: still alive, not already iced, with segments in the plaza. */
function freezableDragons(game) {
  return game.dragons.flatMap((dragon, index) => {
    const hasSegmentOnScreen = dragon.segments.some((_, i) => isOnScreen(segmentPosition(dragon, i)));
    return !isDefeated(dragon) && dragon.iceTimer <= 0 && hasSegmentOnScreen ? [index] : [];
  });
}

/** Cannons that are in place, loaded and not already jammed. */
function jammableSlots(game) {
  return game.slots.flatMap((slot, index) => {
    const cannon = slot.cannon;
    const canJam = cannon && cannon.arrivalTimer <= 0 && cannon.shotsLeft > 0 && cannon.jamTimer <= 0;
    return canJam ? [index] : [];
  });
}

export function iceDragon(game, dragonIndex) {
  game.dragons[dragonIndex].iceTimer = RANDOM_EVENTS.iceDuration;
  emit(game, 'ice-storm', { dragonIndex });
  emit(game, 'toast', { text: 'Ice storm! A dragon is frozen solid' });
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
