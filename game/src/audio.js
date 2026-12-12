// Small synthesized sounds, no audio files: a key chime, a warden
// sting, a splash, and the gate opening. Created on first input so
// browsers never block an autoplay attempt.
let context = null;

function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (AudioCtor) context = new AudioCtor();
  }
  if (context && context.state === 'suspended') context.resume();
  return context;
}

function tone(freq, seconds, type, gainValue, slideTo) {
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) {
    osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
  }
  gain.gain.setValueAtTime(gainValue, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + seconds);
}

export const sounds = {
  step() { tone(180, 0.05, 'triangle', 0.015); },
  key() { tone(880, 0.18, 'sine', 0.08, 1320); },
  sting() { tone(140, 0.35, 'sawtooth', 0.09, 70); },
  splash() { tone(320, 0.3, 'sine', 0.07, 90); },
  gate() { tone(392, 0.5, 'triangle', 0.1, 784); },
  win() { tone(523, 0.6, 'triangle', 0.1, 1046); },
};
