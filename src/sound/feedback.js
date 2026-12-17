// Turns game events and menu moments into sounds and vibrations, following the
// player's settings. The players are passed in, so this runs in Node for tests.

import { VIBRATIONS } from './haptics.js';
import { SOUNDS } from './sounds.js';

const MIN_REPEAT_SECONDS = 0.05; // stops a burst of shots stacking into one loud roar

/** Which sound (and vibration of the same name) each game event plays. */
export const EVENT_SOUNDS = {
  'crate-launched': 'launch',
  shake: 'blocked',
  shot: 'shot',
  'segment-hit': 'hit',
  'girl-hit': 'girlHit',
  won: 'won',
  lost: 'lost',
  booster: 'booster',
  denied: 'denied',
  'slot-unlocked': 'coins',
  'ice-storm': 'ice',
  jam: 'jam',
  unjam: 'unjam',
  danger: 'danger',
  continued: 'booster',
};

/**
 * getSettings() -> { isSoundOn, isVibrationOn }
 * playNotes(notes) plays a recipe; vibrate(pattern) buzzes; now() is the time in seconds.
 */
export function createFeedback({ getSettings, playNotes, vibrate, now }) {
  const lastPlayed = new Map();

  function play(name) {
    if (!isReady(name)) return;
    const { isSoundOn, isVibrationOn } = getSettings();
    if (isSoundOn && SOUNDS[name]) playNotes(SOUNDS[name]);
    if (isVibrationOn && VIBRATIONS[name]) vibrate(VIBRATIONS[name]);
  }

  function isReady(name) {
    const time = now();
    if (time - (lastPlayed.get(name) ?? -Infinity) < MIN_REPEAT_SECONDS) return false;
    lastPlayed.set(name, time);
    return true;
  }

  function handleEvent(event) {
    const name = EVENT_SOUNDS[event.type];
    if (name) play(name);
  }

  return { play, handleEvent };
}
