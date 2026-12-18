// audio.js — tiny WebAudio blips, no audio files. Starts on first input
// (browser autoplay rules); M or the speaker button mutes.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, dur = 0.12, type = 'sine', gain = 0.08, when = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch { /* sound is decoration; never break the game for it */ }
}

export const sfx = {
  select: () => tone(620, 0.06, 'triangle', 0.04),
  play:   () => { tone(330, 0.1, 'triangle'); tone(495, 0.12, 'triangle', 0.07, 0.07); },
  win:    () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.09, i * 0.11)),
  lose:   () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.25, 'sine', 0.09, i * 0.13)),
  clash:  () => { tone(880, 0.08, 'square', 0.05); tone(1174, 0.14, 'square', 0.05, 0.08); },
  hurt:   () => tone(160, 0.18, 'sawtooth', 0.06),
  draw:   () => tone(440, 0.07, 'sine', 0.04),
};
