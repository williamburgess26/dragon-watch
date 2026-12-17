import test from 'node:test';
import assert from 'node:assert/strict';
import { EVENT_SOUNDS, comboPitch, createFeedback } from '../src/sound/feedback.js';
import { VIBRATIONS } from '../src/sound/haptics.js';
import { SOUNDS } from '../src/sound/sounds.js';

const WAVES = ['sine', 'triangle', 'square', 'sawtooth', 'noise'];

/** A feedback with recording players and a clock the test moves by hand. */
function recordingFeedback(settings = { isSoundOn: true, isVibrationOn: true }) {
  const record = { notes: [], vibrations: [], time: 0 };
  const feedback = createFeedback({
    getSettings: () => settings,
    playNotes: (notes) => record.notes.push(notes),
    vibrate: (pattern) => record.vibrations.push(pattern),
    now: () => record.time,
  });
  return { feedback, record, settings };
}

test('every game event sound has a recipe', () => {
  for (const name of Object.values(EVENT_SOUNDS)) assert.ok(SOUNDS[name], `no recipe for ${name}`);
});

test('every vibration goes with a sound of the same name', () => {
  for (const name of Object.keys(VIBRATIONS)) assert.ok(SOUNDS[name], `no sound for ${name}`);
});

test('every note can be played: a known wave, a pitch, a length and a volume up to 1', () => {
  for (const [name, notes] of Object.entries(SOUNDS)) {
    for (const note of notes) {
      assert.ok(WAVES.includes(note.wave), `${name}: unknown wave ${note.wave}`);
      assert.ok(note.frequency > 0 && note.duration > 0, `${name}: needs a pitch and length`);
      assert.ok(note.volume > 0 && note.volume <= 1, `${name}: volume out of range`);
      assert.ok((note.delay ?? 0) >= 0, `${name}: negative delay`);
    }
  }
});

test('a game event plays its sound and vibration', () => {
  const { feedback, record } = recordingFeedback();
  feedback.handleEvent({ type: 'girl-hit' });
  assert.deepEqual(record.notes, [SOUNDS.girlHit]);
  assert.deepEqual(record.vibrations, [VIBRATIONS.girlHit]);
});

test('events with no sound, like particle bursts, stay quiet', () => {
  const { feedback, record } = recordingFeedback();
  feedback.handleEvent({ type: 'burst' });
  feedback.handleEvent({ type: 'toast', text: 'hello' });
  assert.equal(record.notes.length + record.vibrations.length, 0);
});

test('sound and vibration each follow their own switch', () => {
  const { feedback, record, settings } = recordingFeedback({ isSoundOn: false, isVibrationOn: true });
  feedback.play('won');
  assert.equal(record.notes.length, 0);
  assert.equal(record.vibrations.length, 1);

  settings.isSoundOn = true;
  settings.isVibrationOn = false;
  record.time += 1;
  feedback.play('won');
  assert.equal(record.notes.length, 1);
  assert.equal(record.vibrations.length, 1);
});

test('the same sound repeated within a moment plays once', () => {
  const { feedback, record } = recordingFeedback();
  feedback.play('shot');
  feedback.play('shot');
  feedback.play('hit');
  assert.equal(record.notes.length, 2, 'a different sound still plays');
  record.time += 0.1;
  feedback.play('shot');
  assert.equal(record.notes.length, 3);
});

test('quick hits in a row climb in pitch, and a pause starts the combo again', () => {
  const pitches = [];
  const record = { time: 0 };
  const feedback = createFeedback({
    getSettings: () => ({ isSoundOn: true, isVibrationOn: false }),
    playNotes: (_, pitch) => pitches.push(pitch),
    vibrate: () => {},
    now: () => record.time,
  });
  for (let i = 0; i < 3; i++) {
    feedback.handleEvent({ type: 'segment-hit' });
    record.time += 0.3;
  }
  record.time += 2;
  feedback.handleEvent({ type: 'segment-hit' });
  assert.deepEqual(pitches, [1, comboPitch(1), comboPitch(2), 1]);
  assert.ok(comboPitch(1) > 1 && comboPitch(2) > comboPitch(1));
  assert.equal(comboPitch(50), 2, 'tops out an octave up');
});
