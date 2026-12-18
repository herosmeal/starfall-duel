// All sound is synthesized with WebAudio: card slides, flips, clash thuds,
// element chimes, a win arpeggio, and a quiet plucked-lantern music loop.
let ctx = null;
let master = null;
let musicTimer = null;
let step = 0;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch { ctx = null; }
}

function tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noise(dur, gain = 0.15, freq = 1200, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 0.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t);
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.12); },
  slide() { noise(0.16, 0.12, 900); },
  flip() { noise(0.1, 0.14, 1800); tone(880, 0.08, 'triangle', 0.08); },
  place() { noise(0.08, 0.16, 600); tone(220, 0.1, 'sine', 0.16, 160); },
  denied() { tone(180, 0.16, 'square', 0.06, 140); },
  clash(win) {
    noise(0.22, 0.22, 400);
    tone(win ? 523 : 196, 0.3, 'triangle', 0.2, win ? 784 : 130);
    if (win) tone(1046, 0.35, 'sine', 0.14, null, 0.08);
  },
  hurt() { tone(140, 0.25, 'sawtooth', 0.1, 80); noise(0.18, 0.12, 300); },
  shield() { tone(740, 0.2, 'sine', 0.14, 990); },
  heal() { tone(587, 0.25, 'sine', 0.12); tone(880, 0.3, 'sine', 0.12, null, 0.1); },
  deal() { noise(0.09, 0.1, 1400); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.5, 'triangle', 0.18, null, i * 0.13)); },
  loss() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.55, 'triangle', 0.16, null, i * 0.18)); },
};

// A slow pentatonic pluck loop, quiet enough to think over.
const SCALE = [262, 294, 330, 392, 440, 523, 587];
const MELODY = [0, 2, 4, 3, 2, 1, 2, -1, 0, 2, 4, 5, 4, 3, 2, -1];
export function startMusic(muted) {
  if (!ctx || musicTimer) return;
  musicTimer = setInterval(() => {
    if (muted()) return;
    const n = MELODY[step % MELODY.length];
    if (n >= 0) tone(SCALE[n], 0.9, 'triangle', 0.045);
    if (step % 8 === 0) tone(131, 1.6, 'sine', 0.05);
    step++;
  }, 420);
}
