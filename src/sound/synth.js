// Plays sound recipes (lists of notes from sounds.js) with the Web Audio API.

const MASTER_VOLUME = 0.6;
const ATTACK_SECONDS = 0.005; // a tiny fade-in avoids clicks
const SILENT = 0.0001; // gain ramps can't reach exactly zero
const NOISE_SECONDS = 1;

export function createSynth() {
  let context = null;
  let master = null;
  let noise = null;

  /** Browsers only start audio from a tap, so this runs on taps until audio is running. */
  function unlock() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!context) {
      context = new AudioContextClass();
      master = context.createGain();
      master.gain.value = MASTER_VOLUME;
      master.connect(context.destination);
      noise = createNoiseBuffer(context);
    }
    if (context.state !== 'running') context.resume().catch(() => {});
  }

  function play(notes) {
    if (!context || context.state !== 'running') return;
    const now = context.currentTime;
    for (const note of notes) playNote(note, now + (note.delay ?? 0));
  }

  function playNote(note, startTime) {
    const endTime = startTime + note.duration;
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(SILENT, startTime);
    envelope.gain.exponentialRampToValueAtTime(note.volume, startTime + ATTACK_SECONDS);
    envelope.gain.exponentialRampToValueAtTime(SILENT, endTime);
    envelope.connect(master);

    const source = note.wave === 'noise' ? createNoiseSource(note, envelope) : createTone(note, envelope);
    sweep(source.frequencyParam, note, startTime, endTime);
    source.node.onended = () => envelope.disconnect();
    source.node.start(startTime);
    source.node.stop(endTime + ATTACK_SECONDS);
  }

  function createTone(note, output) {
    const oscillator = context.createOscillator();
    oscillator.type = note.wave;
    oscillator.connect(output);
    return { node: oscillator, frequencyParam: oscillator.frequency };
  }

  /** Noise through a low-pass filter: the filter's cutoff plays the part of the pitch. */
  function createNoiseSource(note, output) {
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    source.connect(filter);
    filter.connect(output);
    return { node: source, frequencyParam: filter.frequency };
  }

  return { unlock, play };
}

function sweep(param, note, startTime, endTime) {
  param.setValueAtTime(note.frequency, startTime);
  if (note.endFrequency) param.exponentialRampToValueAtTime(note.endFrequency, endTime);
}

function createNoiseBuffer(context) {
  const buffer = context.createBuffer(1, context.sampleRate * NOISE_SECONDS, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return buffer;
}
