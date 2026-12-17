// Plays the background tune in a loop while the music setting is on and the page is in
// view. Notes are scheduled a little ahead on the audio clock, so a slow frame never
// makes the beat stumble. The player and timers are passed in, so this runs in Node for tests.

import { STEPS_PER_BEAT, TEMPO, loopSteps, scoreNotes } from './music-score.js';

const LOOKAHEAD_SECONDS = 0.3; // how far ahead notes are handed to the audio clock
const TICK_MS = 100; // how often the scheduler looks ahead
const START_GAP_SECONDS = 0.1;
const NOTE_SHARE = 0.9; // a note sounds for this share of its length, so repeats stay crisp
const LATE_SECONDS = 0.05; // a note already this far in the past is skipped, not played late

/**
 * player: { isRunning(), currentTime(), playAt(note, time), setMusicLevel(level) }
 * shouldPlay() -> whether the setting is on and the page is in view
 * every(callback, ms) / cancel(id): setInterval and clearInterval, or test stand-ins
 */
export function createMusic({ player, shouldPlay, every, cancel }) {
  const notes = scoreNotes();
  const stepSeconds = 60 / TEMPO / STEPS_PER_BEAT;
  const loopSeconds = loopSteps() * stepSeconds;
  let timer = null;
  let loopStart = 0;
  let nextIndex = 0;

  /** Starts or stops the music to match the settings and the page. Safe to call often. */
  function sync() {
    const isWanted = shouldPlay() && player.isRunning();
    if (isWanted && timer === null) start();
    if (!isWanted && timer !== null) stop();
  }

  function start() {
    loopStart = player.currentTime() + START_GAP_SECONDS;
    nextIndex = 0;
    player.setMusicLevel(1);
    timer = every(scheduleAhead, TICK_MS);
    scheduleAhead();
  }

  function stop() {
    cancel(timer);
    timer = null;
    player.setMusicLevel(0); // silences notes already handed to the audio clock
  }

  function scheduleAhead() {
    const now = player.currentTime();
    for (;;) {
      const note = notes[nextIndex];
      const time = loopStart + note.step * stepSeconds;
      if (time > now + LOOKAHEAD_SECONDS) return;
      if (time >= now - LATE_SECONDS) {
        const { wave, frequency, volume } = note;
        player.playAt({ wave, frequency, volume, duration: note.steps * stepSeconds * NOTE_SHARE }, time);
      }
      nextIndex += 1;
      if (nextIndex === notes.length) {
        nextIndex = 0;
        loopStart += loopSeconds;
      }
    }
  }

  return { sync, isPlaying: () => timer !== null };
}
