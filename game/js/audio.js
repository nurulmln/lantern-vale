// audio.js — tiny procedural WebAudio: footsteps, chimes, a soft vale theme.

let ctx = null;
let master = null;
let muted = false;
let themeTimer = 0;
let noteIndex = 0;
const THEME = [392, 440, 494, 587, 494, 440, 392, 330, 392, 440, 523, 494, 440, 392, 0, 0];

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch { ctx = null; }
}

export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; }

function tone(freq, dur, type = 'sine', vol = 0.16, slide = 0) {
  if (!ctx || muted || !freq) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ctx.currentTime + dur);
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  o.connect(g).connect(master);
  o.start();
  o.stop(ctx.currentTime + dur + 0.02);
}

export const sfx = {
  step: () => tone(120 + Math.random() * 40, 0.07, 'triangle', 0.035),
  swing: () => tone(620, 0.12, 'sawtooth', 0.05, -420),
  hit: () => tone(180, 0.14, 'square', 0.1, -90),
  hurt: () => tone(220, 0.22, 'sawtooth', 0.12, -120),
  coin: () => { tone(988, 0.09, 'sine', 0.12); setTimeout(() => tone(1319, 0.14, 'sine', 0.12), 70); },
  shard: () => [659, 880, 1175, 1568].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'sine', 0.14), i * 110)),
  talk: () => tone(520, 0.08, 'triangle', 0.08, 80),
  quest: () => [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.13), i * 120)),
  splash: () => tone(300, 0.2, 'sine', 0.07, -180),
  beacon: () => [392, 523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.9, 'sine', 0.15), i * 180)),
};

export function updateTheme(dt, playing) {
  if (!ctx || muted || !playing) return;
  themeTimer -= dt;
  if (themeTimer <= 0) {
    themeTimer = 0.62;
    tone(THEME[noteIndex % THEME.length], 0.55, 'triangle', 0.045);
    noteIndex++;
  }
}
