// audio.js — tiny WebAudio drips, keys and warden bells. No files.
'use strict';
let audioCtx = null;
function tone(freq, dur, type, gain) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator(), amp = audioCtx.createGain();
    osc.type = type || 'sine'; osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain || 0.08, audioCtx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(amp).connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + dur);
  } catch (e) { /* silence is also a sound */ }
}
function soundFor(event) {
  if (event === 'key') { tone(880, 0.16, 'triangle', 0.12); tone(1320, 0.22, 'triangle', 0.1); }
  else if (event === 'flood') tone(196, 0.35, 'sine', 0.14);
  else if (event === 'soaked') tone(330, 0.2, 'sine', 0.1);
  else if (event === 'warden') tone(98, 0.5, 'square', 0.07);
  else if (event === 'locked') tone(160, 0.25, 'square', 0.08);
  else if (event === 'win') [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.12), i * 130));
  else if (event === 'move') tone(520 + Math.random() * 60, 0.05, 'sine', 0.02);
}
