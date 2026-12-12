// audio.js — every sound is synthesized: footsteps, the door-clock creak,
// key chimes, a warden's warning drone and the finish chord. No files.

let ctx = null;
let muted = false;
let droneOsc = null;
let droneGain = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  droneOsc = ctx.createOscillator();
  droneGain = ctx.createGain();
  droneOsc.type = 'sawtooth';
  droneOsc.frequency.value = 55;
  droneGain.gain.value = 0;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 220;
  droneOsc.connect(filter).connect(droneGain).connect(ctx.destination);
  droneOsc.start();
}

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type, gain, slideTo) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

export function footstep(dashing) { tone(dashing ? 210 : 160, 0.05, 'triangle', 0.025, 90); }
export function bumpWall() { tone(95, 0.09, 'square', 0.035, 60); }
export function keyChime(n) { tone(660 + n * 160, 0.35, 'sine', 0.09); tone(990 + n * 160, 0.5, 'sine', 0.05); }
export function doorCreak(opening) { tone(opening ? 140 : 210, 0.4, 'sawtooth', 0.028, opening ? 260 : 110); }
export function chalkScratch() { tone(1400, 0.07, 'square', 0.015, 800); }
export function compassPing() { tone(1175, 0.6, 'sine', 0.06); tone(1760, 0.8, 'sine', 0.03); }
export function caughtSting() { tone(392, 0.5, 'sawtooth', 0.08, 98); tone(196, 0.7, 'triangle', 0.09, 65); }
export function shrineBell() { tone(523, 0.9, 'sine', 0.07); tone(784, 1.1, 'sine', 0.04); }
export function gateUnlock() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'triangle', 0.08), i * 110)); }
export function finishChord() {
  [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => tone(f, 1.1, 'sine', 0.085), i * 130));
}

// The warden drone swells as the nearest warden closes in: you hear a
// dead end with teeth before you see it.
export function setWardenDrone(closeness) {
  if (!ctx || !droneGain) return;
  const target = muted ? 0 : Math.max(0, closeness) * 0.05;
  droneGain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
  droneOsc.frequency.setTargetAtTime(52 + closeness * 38, ctx.currentTime, 0.12);
}
