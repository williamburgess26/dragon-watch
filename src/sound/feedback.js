// Turns game events and menu moments into sounds and vibrations, following the
// player's settings. The players are passed in, so this runs in Node for tests.

import { VIBRATIONS } from './haptics.js';
import { SOUNDS } from './sounds.js';

const MIN_REPEAT_SECONDS = 0.05; // stops a burst of shots stacking into one loud roar
const COMBO_SECONDS = 0.6; // hits closer together than this build a combo
const COMBO_STEPS = [0, 2, 4, 5, 7, 9, 11, 12]; // semitones: each hit in a combo climbs a scale

/** Which sound (and vibration of the same name) each game event plays. */
export const EVENT_SOUNDS = {
  'crate-launched': 'launch',
  'crate-revealed': 'reveal',
  shake: 'blocked',
  shot: 'shot',
  'segment-hit': 'hit',
  'cannon-ready': 'land',
  'girl-hit': 'girlHit',
  won: 'won',
  lost: 'lost',
  booster: 'booster',
  denied: 'denied',
  'slot-unlocked': 'coins',
  jam: 'jam',
  unjam: 'unjam',
  danger: 'danger',
  continued: 'booster',
};

/** How much higher a hit sounds, as a frequency multiplier, for its place in a combo. */
export function comboPitch(comboCount) {
  const step = COMBO_STEPS[Math.min(comboCount, COMBO_STEPS.length - 1)];
  return 2 ** (step / 12);
}

/**
 * getSettings() -> { isSoundOn, isVibrationOn }
 * playNotes(notes, pitch) plays a recipe, pitch a frequency multiplier; vibrate(pattern) buzzes; now() is the time in seconds.
 */
export function createFeedback({ getSettings, playNotes, vibrate, now }) {
  const lastPlayed = new Map();
  const combo = { count: 0, lastHit: -Infinity };

  function play(name, pitch = 1) {
    if (!isReady(name)) return;
    const { isSoundOn, isVibrationOn } = getSettings();
    if (isSoundOn && SOUNDS[name]) playNotes(SOUNDS[name], pitch);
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
    if (!name) return;
    play(name, event.type === 'segment-hit' ? nextComboPitch() : 1);
  }

  function nextComboPitch() {
    const time = now();
    combo.count = time - combo.lastHit < COMBO_SECONDS ? combo.count + 1 : 0;
    combo.lastHit = time;
    return comboPitch(combo.count);
  }

  return { play, handleEvent };
}
