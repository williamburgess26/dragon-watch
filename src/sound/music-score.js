// The background tune: an original 8-bar loop in F major, written as plain data.
// Each bar is 8 steps (eighth notes). In a part, a note name starts a note, '-' holds
// the note before it, and '.' is a rest. Turned into timed notes by scoreNotes().

export const TEMPO = 100; // beats per minute
export const STEPS_PER_BEAT = 2;
export const STEPS_PER_BAR = 8;

// What each part sounds like. Volumes are low: the music sits under the game's sounds.
export const VOICES = {
  melody: { wave: 'triangle', volume: 0.07 },
  arpeggio: { wave: 'sine', volume: 0.035 },
  bass: { wave: 'triangle', volume: 0.08 },
};

export const PARTS = {
  melody: [
    'A4 - C5 - F5 - E5 -',
    'D5 - C5 - A4 - - -',
    'Bb4 - D5 - F5 - D5 -',
    'C5 - - - E5 - G5 -',
    'A5 - G5 - F5 - C5 -',
    'D5 - F5 - A5 - - -',
    'G5 - F5 - D5 - Bb4 -',
    'C5 - E5 - F5 - - -',
  ],
  arpeggio: [
    '. F4 A4 C5 . F4 A4 C5',
    '. D4 F4 A4 . D4 F4 A4',
    '. Bb3 D4 F4 . Bb3 D4 F4',
    '. C4 E4 G4 . C4 E4 G4',
    '. F4 A4 C5 . F4 A4 C5',
    '. D4 F4 A4 . D4 F4 A4',
    '. G3 Bb3 D4 . G3 Bb3 D4',
    '. C4 E4 G4 . C4 E4 G4',
  ],
  bass: [
    'F2 - - . C3 - - .',
    'D2 - - . A2 - - .',
    'Bb1 - - . F2 - - .',
    'C2 - - . G2 - - .',
    'F2 - - . C3 - - .',
    'D2 - - . A2 - - .',
    'G1 - - . D2 - - .',
    'C2 - - . C2 - E2 -',
  ],
};

const NOTE_PATTERN = /^([A-G])(#|b)?(\d)$/;
const SEMITONES_FROM_C = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** 'A4' -> 440, 'Bb3' -> 233.08 */
export function noteFrequency(name) {
  const [, letter, accidental, octave] = name.match(NOTE_PATTERN);
  const shift = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
  const semitonesFromA4 = SEMITONES_FROM_C[letter] + shift - 9 + (Number(octave) - 4) * 12;
  return 440 * 2 ** (semitonesFromA4 / 12);
}

/** Every note of the loop: { step, steps, frequency, wave, volume }, step counted from the loop's start. */
export function scoreNotes() {
  const notes = [];
  for (const [part, bars] of Object.entries(PARTS)) {
    const tokens = bars.flatMap((bar) => bar.split(' '));
    tokens.forEach((token, step) => {
      if (token === '-' || token === '.') return;
      let length = 1;
      while (tokens[step + length] === '-') length += 1;
      notes.push({ step, steps: length, frequency: noteFrequency(token), ...VOICES[part] });
    });
  }
  return notes.sort((a, b) => a.step - b.step);
}

export function loopSteps() {
  return PARTS.melody.length * STEPS_PER_BAR;
}
