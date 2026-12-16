// WebAudio synth only — no audio files. Context is created lazily after the
// first user interaction, as browsers require.

let ctx = null;
let muted = false;
let humNodes = null;

export function ensureAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) {
  muted = value;
  if (muted) stopHum();
}

function tone(freq, start, dur, type, gainPeak, slideTo) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// Found a difference: bright two-note chime, pitch rises with the combo.
export function chime(combo) {
  if (!ensureAudio()) return;
  const base = 660 * Math.pow(1.059, Math.min(combo, 12));
  tone(base, 0, 0.22, 'sine', 0.16);
  tone(base * 1.5, 0.07, 0.3, 'sine', 0.13);
}

// Wrong click: low thud with a downward slide, like ice giving way.
export function thud() {
  if (!ensureAudio()) return;
  tone(110, 0, 0.35, 'triangle', 0.3, 48);
  tone(58, 0, 0.4, 'sine', 0.26, 36);
}

// Hint: soft sonar ping.
export function ping() {
  if (!ensureAudio()) return;
  tone(1180, 0, 0.4, 'sine', 0.08);
  tone(1180, 0.22, 0.4, 'sine', 0.05);
}

// Vault sealed: a small major chord, arpeggiated.
export function sealChord() {
  if (!ensureAudio()) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
    tone(f, i * 0.11, 0.7, 'triangle', 0.14));
}

// Meltdown: descending minor slide.
export function meltSound() {
  if (!ensureAudio()) return;
  tone(392, 0, 1.1, 'sawtooth', 0.07, 98);
  tone(196, 0.1, 1.2, 'triangle', 0.12, 49);
}

// Ambient vault hum: two detuned low oscillators through a slow LFO gain.
export function toggleHum() {
  if (!ensureAudio()) return false;
  if (humNodes) { stopHum(); return false; }
  if (muted) return false;
  const gain = ctx.createGain();
  gain.gain.value = 0.035;
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = 0.13;
  lfoGain.gain.value = 0.014;
  lfo.connect(lfoGain).connect(gain.gain);
  const oscs = [55, 55.7, 110.4].map((f) => {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = f;
    o.connect(gain);
    o.start();
    return o;
  });
  gain.connect(ctx.destination);
  lfo.start();
  humNodes = { gain, lfo, oscs };
  return true;
}

function stopHum() {
  if (!humNodes) return;
  try {
    humNodes.oscs.forEach((o) => o.stop());
    humNodes.lfo.stop();
    humNodes.gain.disconnect();
  } catch { /* already stopped */ }
  humNodes = null;
}
