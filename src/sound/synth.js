// Plays sound recipes (lists of notes from sounds.js) and the music's notes with the
// Web Audio API. Music goes through its own volume, so it can fade without the effects.

const MASTER_VOLUME = 0.6;
const ATTACK_SECONDS = 0.005; // a tiny fade-in avoids clicks
const SILENT = 0.0001; // gain ramps can't reach exactly zero
const NOISE_SECONDS = 1;
const MUSIC_FADE_SECONDS = 0.15;

/** onStateChange() runs when audio starts or stops, for example once the first tap unlocks it. */
export function createSynth({ onStateChange = () => {} } = {}) {
  let context = null;
  let master = null;
  let musicBus = null;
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
      musicBus = context.createGain();
      musicBus.gain.value = 0;
      musicBus.connect(master);
      noise = createNoiseBuffer(context);
      context.addEventListener('statechange', onStateChange);
    }
    if (context.state !== 'running') context.resume().catch(() => {});
  }

  /** pitch multiplies every frequency, so one recipe can climb a scale. */
  function play(notes, pitch = 1) {
    if (!context || context.state !== 'running') return;
    const now = context.currentTime;
    for (const note of notes) playNote(transpose(note, pitch), now + (note.delay ?? 0));
  }

  function isRunning() {
    return context?.state === 'running';
  }

  /** One music note at a time on the audio clock (seconds, as currentTime() gives). */
  function playAt(note, time) {
    if (isRunning()) playNote(note, time, musicBus);
  }

  /** 1 for full music volume, 0 for silent; fades so it never clicks. */
  function setMusicLevel(level) {
    if (!musicBus) return;
    musicBus.gain.setTargetAtTime(level, context.currentTime, MUSIC_FADE_SECONDS / 3);
  }

  function playNote(note, startTime, output = master) {
    const endTime = startTime + note.duration;
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(SILENT, startTime);
    envelope.gain.exponentialRampToValueAtTime(note.volume, startTime + ATTACK_SECONDS);
    envelope.gain.exponentialRampToValueAtTime(SILENT, endTime);
    envelope.connect(output);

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

  return { unlock, play, isRunning, playAt, setMusicLevel, currentTime: () => context?.currentTime ?? 0 };
}

function transpose(note, pitch) {
  if (pitch === 1) return note;
  const endFrequency = note.endFrequency && note.endFrequency * pitch;
  return { ...note, frequency: note.frequency * pitch, endFrequency };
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
