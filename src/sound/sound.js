// Sets up sound, music and vibration for the page: the synth, the feedback rules, the
// music loop, and starting audio on the first tap (browsers don't allow it before).

import { createFeedback } from './feedback.js';
import { vibrate } from './haptics.js';
import { createMusic } from './music.js';
import { createSynth } from './synth.js';

const UNLOCK_EVENTS = ['pointerup', 'touchend', 'keydown'];

/**
 * getSettings() -> { isSoundOn, isVibrationOn, isMusicOn }.
 * Returns { play, handleEvent, syncMusic }: call syncMusic() after the music setting changes.
 */
export function createSound(getSettings) {
  const synth = createSynth({ onStateChange: () => music.sync() });
  const music = createMusic({
    player: synth,
    shouldPlay: () => getSettings().isMusicOn && document.visibilityState === 'visible',
    every: (callback, ms) => setInterval(callback, ms),
    cancel: (id) => clearInterval(id),
  });
  for (const type of UNLOCK_EVENTS) window.addEventListener(type, synth.unlock);
  document.addEventListener('visibilitychange', music.sync); // no music from a hidden app

  const feedback = createFeedback({
    getSettings,
    playNotes: synth.play,
    vibrate,
    now: () => performance.now() / 1000,
  });
  return { ...feedback, syncMusic: music.sync };
}
