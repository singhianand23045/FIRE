// ─────────────────────────────────────────────────────────────
// FEVER mode — sound
//
// The green game speaks in soft sine bells over a low drone. FEVER keeps
// those bells (engine/audio.js) and adds only what a fire would add: a low
// roar, crackle, and a quiet heartbeat. No swoops, slides or impacts, except
// strike(): the 10x ball hitting a win.
// Call initFeverAudio() inside a user tap (iOS needs that).
// ─────────────────────────────────────────────────────────────

let _ctx = null, _out = null, _hit = null, _noise = null;
let _roar = null, _air = null, _level = 0, _popTimer = 0;
const off = () => !_ctx || document.hidden; // sounds queued while the app is hidden would all play at once on return

document.addEventListener('visibilitychange', () => { if (_ctx) { if (document.hidden) _ctx.suspend(); else _ctx.resume(); } });

export function initFeverAudio() {
  try {
    if (!_ctx) {
      _ctx = new (window.AudioContext || window.webkitAudioContext)();
      _out = _ctx.createGain(); _out.gain.value = 0.9; _out.connect(_ctx.destination);
      _hit = _ctx.createGain(); _hit.gain.value = 0.72;
      const lim = _ctx.createDynamicsCompressor(); // the hit stacks eight sounds; this keeps it from crackling
      lim.threshold.value = -3; lim.knee.value = 3; lim.ratio.value = 14; lim.attack.value = 0.002; lim.release.value = 0.12;
      _hit.connect(lim); lim.connect(_ctx.destination);
      const n = _ctx.sampleRate * 4;
      _noise = _ctx.createBuffer(1, n, _ctx.sampleRate);
      const d = _noise.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      _roar = band('lowpass', 260, 0.4);
      _air = band('bandpass', 620, 0.6);
    }
    if (_ctx.state !== 'running') _ctx.resume();
    if (_level) burn(_level); // the app was reopened mid-FEVER: the fire was already lit, just silent
  } catch (_) { _ctx = null; }
}

// A looping strip of noise behind a filter: the body of the fire.
function band(type, freq, q) {
  const s = _ctx.createBufferSource(), f = _ctx.createBiquadFilter(), g = _ctx.createGain();
  s.buffer = _noise; s.loop = true; s.playbackRate.value = 0.7 + Math.random() * 0.2;
  f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
  s.connect(f); f.connect(g); g.connect(_out); s.start(0, Math.random() * 3);
  return g.gain;
}
const glide = (param, to, sec) => {
  const t = _ctx.currentTime;
  param.cancelScheduledValues(t); param.setValueAtTime(param.value, t);
  param.linearRampToValueAtTime(to, t + Math.max(0.02, sec));
};

// How loud the fire burns, 0–1. Glides there over ms.
export function burn(level, ms = 600) {
  _level = level;
  if (!_ctx) return;
  glide(_roar, level * 0.34, ms / 1000);
  glide(_air, level * 0.085, ms / 1000);
  if (level > 0.01 && !_popTimer) pop();
}

// Crackle: tiny dry snaps at uneven moments, mostly quiet, now and then a loud one.
function pop() {
  if (!_ctx || _level < 0.01) { _popTimer = 0; return; }
  if (off()) { _popTimer = setTimeout(pop, 500); return; }
  const t = _ctx.currentTime + 0.01, loud = Math.pow(Math.random(), 3.2);
  const s = _ctx.createBufferSource(), f = _ctx.createBiquadFilter(), g = _ctx.createGain();
  s.buffer = _noise;
  f.type = 'bandpass'; f.frequency.value = 1400 + Math.random() * 3400; f.Q.value = 1.4;
  const v = _level * (0.05 + 0.5 * loud);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.006 + 0.03 * loud);
  s.connect(f); f.connect(g); g.connect(_out);
  s.start(t, Math.random() * 3.8, 0.06);
  _popTimer = setTimeout(pop, 30 + Math.pow(Math.random(), 2) * 420 / (0.5 + _level));
}

// The fire takes a breath: the roar rises and settles back.
export function gust(k = 1) {
  if (!_ctx || _level < 0.01) return;
  const t = _ctx.currentTime;
  for (const [p, base, up] of [[_roar, _level * 0.34, 0.26 * k], [_air, _level * 0.085, 0.16 * k]]) {
    p.cancelScheduledValues(t); p.setValueAtTime(p.value, t);
    p.linearRampToValueAtTime(base + up, t + 0.22);
    p.linearRampToValueAtTime(base, t + 1.5);
  }
}

function soft({ f, vol, a = 0.02, d = 0.3, at = 0, type = 'sine' }) {
  if (off()) return;
  const t = _ctx.currentTime + at, o = _ctx.createOscillator(), g = _ctx.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  o.connect(g); g.connect(_out); o.start(t); o.stop(t + a + d + 0.05);
}

// Felt more than heard. The upper partial is what a phone speaker can play.
export function beat(k = 1) {
  for (const [at, v] of [[0, 1], [0.21, 0.62]]) {
    soft({ f: 62, vol: 0.42 * k * v, a: 0.014, d: 0.17, at });
    soft({ f: 124, vol: 0.20 * k * v, a: 0.012, d: 0.12, at });
    soft({ f: 186, vol: 0.07 * k * v, a: 0.010, d: 0.09, at });
  }
}

// The 10x ball lands on a win: one heavy hit, then five notes climbing out of it.
// The low part starts at 250 Hz and drops, because a phone speaker cannot play a plain bass thump.
export function strike() {
  if (off()) return;
  const now = _ctx.currentTime;
  const env = (node, vol, t, hold, d) => {
    const g = _ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.setValueAtTime(vol, t + 0.005 + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.005 + hold + d);
    node.connect(g); g.connect(_hit);
  };
  const tone = (f, vol, { to, slide, type = 'sine', hold = 0, d, at = 0 }) => {
    const o = _ctx.createOscillator(), t = now + at;
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + slide);
    env(o, vol, t, hold, d);
    o.start(t); o.stop(t + hold + d + 0.06);
  };
  tone(250, 0.605, { to: 48, slide: 0.2, hold: 0.06, d: 0.5 });
  tone(500, 0.30, { to: 110, slide: 0.14, type: 'triangle', hold: 0.03, d: 0.2 });
  const s = _ctx.createBufferSource(), f = _ctx.createBiquadFilter();
  s.buffer = _noise; f.type = 'lowpass'; f.Q.value = 0.8;
  f.frequency.setValueAtTime(2600, now); f.frequency.exponentialRampToValueAtTime(220, now + 0.2);
  s.connect(f); env(f, 0.495, now, 0, 0.2); s.start(now, Math.random() * 3, 0.3);
  [523, 659, 784, 1047, 1319].forEach((n, i) => tone(n, 0.22, { d: 0.5, at: i * 0.04 }));
}

// A slow warm chord on the game's own root (C): used when FEVER is named.
export function swell(k = 1) {
  [131, 196, 262, 392, 523].forEach((f, i) => soft({ f, vol: 0.11 * k / (1 + i * 0.25), a: 1.0 + i * 0.12, d: 2.6 }));
}

export function hush(ms = 400) { burn(0, ms); }
