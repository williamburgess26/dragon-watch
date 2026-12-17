import test from 'node:test';
import assert from 'node:assert/strict';
import { createMusic } from '../src/sound/music.js';
import { PARTS, STEPS_PER_BAR, STEPS_PER_BEAT, TEMPO, loopSteps, noteFrequency, scoreNotes } from '../src/sound/music-score.js';

const STEP_SECONDS = 60 / TEMPO / STEPS_PER_BEAT;

/** A pretend audio player with a clock and a timer the test moves by hand. */
function fakePlayer() {
  const state = { time: 0, isRunning: true, played: [], level: 0, ticks: [] };
  const player = {
    isRunning: () => state.isRunning,
    currentTime: () => state.time,
    playAt: (note, time) => state.played.push({ ...note, time }),
    setMusicLevel: (level) => (state.level = level),
  };
  const every = (callback) => state.ticks.push(callback) - 1;
  const cancel = (id) => (state.ticks[id] = null);
  const advance = (seconds) => {
    for (let t = 0; t < seconds; t += 0.1) {
      state.time += 0.1;
      state.ticks.forEach((tick) => tick?.());
    }
  };
  return { state, player, every, cancel, advance };
}

test('note names turn into the right pitches', () => {
  assert.equal(noteFrequency('A4'), 440);
  assert.equal(Math.round(noteFrequency('C5') * 100) / 100, 523.25);
  assert.equal(Math.round(noteFrequency('Bb3') * 100) / 100, 233.08);
  assert.equal(noteFrequency('A3'), 220);
});

test('every part has the same number of bars, each a full bar long', () => {
  for (const [part, bars] of Object.entries(PARTS)) {
    assert.equal(bars.length, PARTS.melody.length, part);
    bars.forEach((bar, i) => assert.equal(bar.split(' ').length, STEPS_PER_BAR, `${part} bar ${i + 1}`));
  }
});

test('the score has notes in every part and none past the end of the loop', () => {
  const notes = scoreNotes();
  assert.ok(notes.length > 0);
  for (const note of notes) {
    assert.ok(note.frequency > 20 && note.frequency < 4000);
    assert.ok(note.step + note.steps <= loopSteps());
    assert.ok(note.volume > 0 && note.volume <= 0.1, 'music stays quieter than the effects');
  }
});

test('music plays only when wanted and audio is running, and loops', () => {
  const fake = fakePlayer();
  let isWanted = false;
  const music = createMusic({ player: fake.player, shouldPlay: () => isWanted, every: fake.every, cancel: fake.cancel });
  music.sync();
  assert.equal(music.isPlaying(), false);

  isWanted = true;
  music.sync();
  assert.equal(music.isPlaying(), true);
  assert.equal(fake.state.level, 1);
  const loopSeconds = loopSteps() * STEP_SECONDS;
  fake.advance(loopSeconds * 2);
  const notesPerLoop = scoreNotes().length;
  assert.ok(fake.state.played.length >= notesPerLoop * 2 - 2, 'about two loops played');
  const times = fake.state.played.map((note) => note.time);
  assert.deepEqual(times, [...times].sort((a, b) => a - b), 'notes come in order');

  isWanted = false;
  music.sync();
  const count = fake.state.played.length;
  fake.advance(2);
  assert.equal(fake.state.played.length, count, 'nothing more after stopping');
  assert.equal(fake.state.level, 0);
});

test('music waits for audio to be unlocked by a tap', () => {
  const fake = fakePlayer();
  fake.state.isRunning = false;
  const music = createMusic({ player: fake.player, shouldPlay: () => true, every: fake.every, cancel: fake.cancel });
  music.sync();
  assert.equal(music.isPlaying(), false);
  fake.state.isRunning = true;
  music.sync();
  assert.equal(music.isPlaying(), true);
});

test('after a stall, late notes are skipped rather than played in a heap', () => {
  const fake = fakePlayer();
  const music = createMusic({ player: fake.player, shouldPlay: () => true, every: fake.every, cancel: fake.cancel });
  music.sync();
  fake.state.time += 5; // the page froze for 5 seconds
  fake.state.ticks.forEach((tick) => tick?.());
  const late = fake.state.played.filter((note) => note.time < fake.state.time - 0.1);
  assert.ok(late.length < 5, 'only the notes from before the stall');
});
