// Small synthesized sounds — cast whoosh, splash, bite plip, reel clicks,
// the catch chime. No audio files; everything is WebAudio oscillators.

let ctx = null;
export function wakeAudio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur);
}

export const sfx = {
  cast()   { tone(900, 0.28, 'sine', 0.05, 300); },
  splash() { tone(420, 0.16, 'triangle', 0.10, 140); },
  bite()   { tone(1180, 0.12, 'sine', 0.14); setTimeout(() => tone(1560, 0.16, 'sine', 0.14), 110); },
  hook()   { tone(660, 0.1, 'square', 0.06, 990); },
  reel()   { tone(1900, 0.03, 'square', 0.025); },
  snap()   { tone(2400, 0.2, 'sawtooth', 0.08, 300); },
  caught() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.12), i * 105)); },
  coin()   { tone(1568, 0.09, 'square', 0.05); setTimeout(() => tone(2093, 0.18, 'square', 0.05), 80); },
};
