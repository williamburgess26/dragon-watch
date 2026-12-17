// The game's sound recipes. Each is a list of notes that synth.js plays. They are all
// made from plain tones and noise, so there are no sound files to download or cache.
//
// A note: { wave, frequency, endFrequency?, duration, volume, delay? }
// wave is an oscillator type ('sine', 'triangle', 'square', 'sawtooth') or 'noise',
// where frequency sets the noise filter. Times are in seconds, volume is 0 to 1.

const NOTE = { C4: 261.63, E4: 329.63, G4: 392, C5: 523.25, E5: 659.25, G5: 783.99, C6: 1046.5, E6: 1318.51 };

const SPIN_SECONDS = 3.6; // matches the wheel's spin in spin-view.js and menu-panels.css
const SPIN_TICKS = 40;

export const SOUNDS = {
  tap: [{ wave: 'sine', frequency: 620, endFrequency: 820, duration: 0.06, volume: 0.18 }],
  toggle: [{ wave: 'triangle', frequency: 880, duration: 0.07, volume: 0.22 }],
  launch: [
    { wave: 'triangle', frequency: 280, endFrequency: 760, duration: 0.14, volume: 0.3 },
    { wave: 'noise', frequency: 2400, endFrequency: 600, duration: 0.12, volume: 0.08 },
  ],
  blocked: [
    { wave: 'square', frequency: 150, duration: 0.07, volume: 0.12 },
    { wave: 'square', frequency: 130, duration: 0.08, volume: 0.12, delay: 0.09 },
  ],
  shot: [
    { wave: 'noise', frequency: 3200, endFrequency: 800, duration: 0.06, volume: 0.1 },
    { wave: 'sine', frequency: 900, endFrequency: 380, duration: 0.07, volume: 0.08 },
  ],
  hit: [
    { wave: 'triangle', frequency: 520, endFrequency: 240, duration: 0.1, volume: 0.22 },
    { wave: 'noise', frequency: 1400, endFrequency: 300, duration: 0.08, volume: 0.1 },
  ],
  girlHit: [
    { wave: 'sawtooth', frequency: 240, endFrequency: 80, duration: 0.4, volume: 0.22 },
    { wave: 'noise', frequency: 900, endFrequency: 150, duration: 0.35, volume: 0.18 },
  ],
  won: arpeggio([NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6, NOTE.E6], 0.11, 'triangle'),
  lost: arpeggio([NOTE.G4, NOTE.E4, NOTE.C4], 0.22, 'sine', 0.35),
  booster: [
    { wave: 'sine', frequency: 880, endFrequency: 1320, duration: 0.12, volume: 0.2 },
    { wave: 'sine', frequency: 1320, endFrequency: 1760, duration: 0.14, volume: 0.16, delay: 0.08 },
  ],
  denied: [
    { wave: 'triangle', frequency: 220, duration: 0.09, volume: 0.22 },
    { wave: 'triangle', frequency: 165, duration: 0.14, volume: 0.22, delay: 0.1 },
  ],
  coins: [
    { wave: 'square', frequency: 988, duration: 0.07, volume: 0.1 },
    { wave: 'square', frequency: 1319, duration: 0.2, volume: 0.1, delay: 0.07 },
  ],
  reward: arpeggio([NOTE.G5, NOTE.C6, NOTE.E6], 0.08, 'triangle'),
  ice: [
    { wave: 'sine', frequency: 1600, endFrequency: 2400, duration: 0.3, volume: 0.12 },
    { wave: 'noise', frequency: 6000, endFrequency: 3000, duration: 0.45, volume: 0.1 },
    { wave: 'sine', frequency: 2100, endFrequency: 1500, duration: 0.25, volume: 0.1, delay: 0.15 },
  ],
  jam: [
    { wave: 'noise', frequency: 700, endFrequency: 200, duration: 0.18, volume: 0.25 },
    { wave: 'square', frequency: 110, endFrequency: 70, duration: 0.16, volume: 0.12 },
  ],
  unlock: arpeggio([NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6], 0.09, 'triangle'),
  land: [{ wave: 'triangle', frequency: 190, endFrequency: 120, duration: 0.08, volume: 0.16 }],
  danger: [
    { wave: 'square', frequency: 740, duration: 0.09, volume: 0.12 },
    { wave: 'square', frequency: 740, duration: 0.09, volume: 0.12, delay: 0.16 },
  ],
  unjam: [{ wave: 'triangle', frequency: 400, endFrequency: 900, duration: 0.12, volume: 0.25 }],
  spin: spinTicks(),
};

function arpeggio(frequencies, gap, wave, length = gap * 2) {
  return frequencies.map((frequency, i) => ({ wave, frequency, duration: length, volume: 0.22, delay: i * gap }));
}

/** Clicks that slow down like the wheel: it eases out, so the last ticks are far apart. */
function spinTicks() {
  return Array.from({ length: SPIN_TICKS }, (_, i) => {
    const turned = i / SPIN_TICKS;
    const delay = SPIN_SECONDS * (1 - Math.cbrt(1 - turned)); // inverse of 1 - (1 - t)^3
    return { wave: 'triangle', frequency: 1500, duration: 0.025, volume: 0.12, delay };
  });
}
