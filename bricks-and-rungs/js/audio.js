// Original kiln tones. Nothing quoted from anybody else's game.
let ac = null;
let master = null;
let musicGain = null;
let sfxGain = null;
let musicTimer = null;
let nextAt = 0;
let beat = 0;
let silenced = false;

const MELODY = [50, 57, 60, 55, 53, 60, 62, 57, 50, 55, 58, 53];

function midi(n) {
  return 440 * 2 ** ((n - 69) / 12);
}

export function muted() {
  return silenced;
}

export function setMuted(v) {
  silenced = !!v;
  if (master) master.gain.value = silenced ? 0 : 1;
}

export function unlock() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ac) {
      ac = new AC();
      master = ac.createGain();
      master.gain.value = silenced ? 0 : 1;
      master.connect(ac.destination);
      musicGain = ac.createGain();
      musicGain.gain.value = 0.22;
      musicGain.connect(master);
      sfxGain = ac.createGain();
      sfxGain.gain.value = 0.35;
      sfxGain.connect(master);
    }
    if (ac.state === 'suspended') ac.resume();
  } catch {
    ac = null;
  }
}

function env(dest, t, dur, peak) {
  const g = ac.createGain();
  g.gain.setValueAtTime(peak, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(dest);
  return g;
}

function tone(dest, freq, t, dur, type, peak) {
  if (!ac) return;
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  const g = env(dest, t, dur, peak);
  o.connect(g);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(t, dur, peak, cutoff) {
  if (!ac) return;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const g = env(sfxGain, t, dur, peak);
  src.connect(filter);
  filter.connect(g);
  src.start(t);
}

function blip(notes, dur, peak) {
  if (!ac) return;
  const t0 = ac.currentTime;
  notes.forEach((freq, i) => tone(sfxGain, freq, t0 + i * dur * 0.85, dur, 'square', peak));
}

export function play(name) {
  if (!ac || silenced) return;
  if (name === 'dig') {
    noise(ac.currentTime, 0.09, 0.28, 420);
    tone(sfxGain, 96, ac.currentTime, 0.08, 'triangle', 0.12);
  } else if (name === 'coin') blip([660, 880], 0.07, 0.08);
  else if (name === 'coinBig') blip([784, 1046], 0.08, 0.09);
  else if (name === 'pocket') blip([240, 180], 0.08, 0.07);
  else if (name === 'trap') blip([220, 160, 110], 0.09, 0.08);
  else if (name === 'bury') noise(ac.currentTime, 0.16, 0.3, 180);
  else if (name === 'die') {
    const t0 = ac.currentTime;
    const o = ac.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(420, t0);
    o.frequency.exponentialRampToValueAtTime(70, t0 + 0.28);
    const g = env(sfxGain, t0, 0.3, 0.08);
    o.connect(g);
    o.start(t0);
    o.stop(t0 + 0.32);
  } else if (name === 'exit') blip([523, 659, 784, 1046], 0.07, 0.07);
  else if (name === 'clear') blip([392, 523, 659, 784], 0.1, 0.07);
  else if (name === 'life') blip([784, 1174], 0.09, 0.07);
  else if (name === 'tick') tone(sfxGain, 740, ac.currentTime, 0.03, 'square', 0.03);
  else if (name === 'close') noise(ac.currentTime, 0.1, 0.16, 240);
  else if (name === 'drop') blip([1318, 988], 0.05, 0.05);
  else if (name === 'respawn') {
    const t0 = ac.currentTime;
    const o = ac.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(180, t0);
    o.frequency.exponentialRampToValueAtTime(520, t0 + 0.12);
    const g = env(sfxGain, t0, 0.14, 0.05);
    o.connect(g);
    o.start(t0);
    o.stop(t0 + 0.16);
  }
}

function musicStep() {
  if (!ac) return;
  const now = ac.currentTime;
  if (nextAt < now) nextAt = now + 0.02;
  const dur = 0.32;
  while (nextAt < now + 0.45) {
    const n = MELODY[beat % MELODY.length];
    tone(musicGain, midi(n), nextAt, dur * 0.85, 'triangle', 0.08);
    if (beat % 4 === 0) tone(musicGain, midi(38), nextAt, dur * 1.8, 'sine', 0.05);
    beat += 1;
    nextAt += dur;
  }
}

export function startMusic() {
  unlock();
  if (!ac || musicTimer) return;
  nextAt = ac.currentTime + 0.05;
  musicTimer = setInterval(musicStep, 120);
  musicStep();
}

export function stopMusic() {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
}
