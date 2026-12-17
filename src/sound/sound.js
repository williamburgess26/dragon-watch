// Sets up sound and vibration for the page: the synth, the feedback rules, and starting
// audio on the first tap (browsers don't allow it before).

import { createFeedback } from './feedback.js';
import { vibrate } from './haptics.js';
import { createSynth } from './synth.js';

const UNLOCK_EVENTS = ['pointerup', 'touchend', 'keydown'];

/** getSettings() -> { isSoundOn, isVibrationOn }. Returns the feedback: { play, handleEvent }. */
export function createSound(getSettings) {
  const synth = createSynth();
  for (const type of UNLOCK_EVENTS) window.addEventListener(type, synth.unlock);
  return createFeedback({
    getSettings,
    playNotes: synth.play,
    vibrate,
    now: () => performance.now() / 1000,
  });
}
