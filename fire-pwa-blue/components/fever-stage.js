// ─────────────────────────────────────────────────────────────
// FEVER mode — the four moments
//
//   unlock()  after a 6/6: the room goes dark, the Oracle catches fire, FEVER is named
//   enter()   the fire climbs and takes the green room
//   prize()   the 10x ball leaves the bar, hits "+60" and makes it "+600"
//   exit()    the fire goes out, and six numbers show how to light it again
//
// House rules, taken from the green game:
//   • light changes, things do not fly: fades, slow glows, small rises.
//     One deliberate exception: the 10x ball that hits a win
//   • one typeface pair, light weights, no outlines, no stickers
//   • the game's own bells; the only new sounds are the fire and that one hit
// Presentation only. No game rules, no state, no routing.
// ─────────────────────────────────────────────────────────────

import { setPhase, fmt } from './fever-hud.js';
import { createOracleEye } from './oracle-eye.js';
import { burn, gust, beat, swell, hush, strike } from '../engine/fever-audio.js';
import { playTone } from '../engine/audio.js';
import { haptic } from '../core/device.js';

// How high the fire stands in each of the three games. The empty bottom of the screen is its place.
export const HEAT = { armed: 0.075, 1: 0.17, 2: 0.20, 3: 0.24 };
const BPM = { 1: 62, 2: 78, 3: 96 };
const RISE = 'cubic-bezier(0, 0, 0.2, 1)'; // the game's --ease-out
const FALL = 'cubic-bezier(0.55, 0.085, 0.68, 0.53)'; // gravity: slow start, fast landing

const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const make = (cls, html = '') => Object.assign(document.createElement('div'), { className: cls, innerHTML: html });
const word = (t) => `<div class="fv-word">${[...t].map((c) => `<span>${c}</span>`).join('')}</div>`;

export function createFeverStage({ app, hud, fire }) {
  const stage = make('fv-stage');
  app.appendChild(stage);

  // ── Timers and animations that can be killed as a group ──
  let run = 0;
  const timers = new Set(), anims = new Set();
  const wait = (ms) => new Promise((res) => {
    const mine = run, id = setTimeout(() => { timers.delete(id); if (mine === run) res(); }, ms);
    timers.add(id);
  });
  const later = (ms, fn) => { wait(ms).then(fn); };
  function anim(node, frames, duration, delay = 0, easing = RISE) {
    const a = node.animate(frames, { duration: reduced() ? 1 : duration, delay, easing, fill: 'both' });
    anims.add(a); return a;
  }
  const fadeIn = (node, ms = 700, delay = 0, rise = 14) => anim(node, [{ opacity: 0, transform: `translateY(${rise}px)` }, { opacity: 1, transform: 'none' }], ms, delay);
  const fadeOut = (node, ms = 600, delay = 0) => anim(node, [{ opacity: 1 }, { opacity: 0 }], ms, delay, 'ease-in');
  const hide = (...q) => q.forEach((s) => { stage.querySelector(s).style.opacity = 0; }); // waits its turn; the fade-in overrides this
  // Letters come out of the heat one after another.
  const speak = (node, delay = 0) => [...node.querySelectorAll('.fv-word span')].forEach((s, i) => anim(s,
    [{ opacity: 0, filter: 'blur(10px)' }, { opacity: 1, filter: 'blur(0px)' }], 900, delay + i * 110));

  function begin(cls, html) { stage.className = `fv-stage is-on ${cls}`; stage.innerHTML = html; }
  function end() { stage.className = 'fv-stage'; stage.innerHTML = ''; }
  const letGo = () => { anims.forEach((a) => a.cancel()); anims.clear(); };
  const leave = (node) => node.classList.add('fv-gone'); // a faded-out screen stays out once its fade is let go

  // ── Heartbeat: quiet, and the fire answers each beat ──
  let hb = 0, bpm = 0;
  const thump = () => { beat(0.75); fire.leap(0.13); hb = setTimeout(thump, 60000 / bpm); };
  const heart = {
    set(game, draw = 1) { bpm = BPM[game] + (draw - 1) * 6; if (!hb) hb = setTimeout(thump, 500); },
    stop() { clearTimeout(hb); hb = 0; },
  };

  // Match: the fire takes fuel. n = how many so far this draw.
  function fuel(n = 1) { fire.leap(0.45 + 0.14 * n); gust(0.35 + 0.12 * n); }

  // ── 1. A 6/6 has just paid. Now the bigger news. ──────────
  // back: the winning game has no draws left, so the same screen returns instead of a new one.
  async function unlock({ screenEl, onLit, back = false }) {
    fadeOut(screenEl, 700);
    const around = [hud.banner, app.querySelector('.user-avatar-btn')].filter(Boolean);
    around.forEach((n) => anim(n, [{ opacity: 1 }, { opacity: 0.1 }], 900, 0, 'ease-in-out'));
    fire.set({ dim: 0.93 }, 1000);
    await wait(1250); // dark and quiet: this is what makes a distracted player look up
    begin('fv-stage--unlock', `<div class="fv-orb"></div>${word('FEVER')}
      <div class="fv-line">Every win pays <b>10×</b></div>
      <div class="fv-next"><div class="draw-progress__dots">${'<div class="draw-progress__dot"></div>'.repeat(3)}</div>YOUR NEXT 3 GAMES</div>`);
    hide('.fv-line', '.fv-next');
    stage.querySelectorAll('.fv-word span').forEach((x) => { x.style.opacity = 0; });
    const orb = createOracleEye('xl');
    stage.querySelector('.fv-orb').appendChild(orb);
    fadeIn(stage.querySelector('.fv-orb'), 700, 0, 0);
    haptic.heavy();
    await wait(450);
    orb.classList.add('is-molten', 'oracle-eye--win');
    fire.set({ heat: 0.15 }, 1500); burn(0.55, 1400);
    swell(); playTone('pause');
    speak(stage, 550);
    fadeIn(stage.querySelector('.fv-line'), 700, 1500);
    fadeIn(stage.querySelector('.fv-next'), 700, 2100);
    stage.querySelectorAll('.draw-progress__dot').forEach((d, i) => later(2500 + i * 240, () => { d.classList.add('draw-progress__dot--active'); playTone('match', i + 1); }));
    await wait(5600);
    fadeOut(stage, 700);
    setPhase('armed');
    fire.set({ dim: 0 }, 1500); fire.set({ heat: HEAT.armed }, 1500); burn(0.18, 1500);
    around.forEach((n) => anim(n, [{ opacity: 0.1 }, { opacity: 1 }], 1000, 0, 'ease-in-out'));
    fadeIn(hud.right, 900, 500, 0);
    await wait(1500);
    if (!back) { leave(screenEl); onLit(); }
    end(); letGo();
    if (back) fadeIn(screenEl, 700, 0, 0);
  }

  // ── 2. The fire takes the room ────────────────────────────
  async function enter({ from, to, screenEl, onCovered }) {
    fadeOut(screenEl, 500);
    fire.set({ heat: 1.12 }, 1300); fire.set({ room: 1, light: 1 }, 1700);
    burn(1, 1100); haptic.heavy(); playTone('bigwin');
    await wait(850);
    begin('fv-stage--enter', `${word('FEVER')}<div class="fv-line">Every win pays <b>10×</b></div>`);
    hide('.fv-line');
    fire.set({ heat: 0.5 }, 1100); // the blaze drops away so the word can be read
    speak(stage, 150);
    fadeIn(stage.querySelector('.fv-line'), 700, 850);
    swell();
    setPhase('live'); hud.setGame(0);
    hud.rollJackpot(from, to, 1700);
    await wait(2700);
    fire.set({ heat: HEAT[1] }, 1600); burn(0.6, 1600);
    fadeOut(stage, 600);
    await wait(600);
    leave(screenEl);
    end(); letGo();
    hud.setGame(1);
    onCovered();
  }

  // ── 3. A win, struck by the 10x ball ──────────────────────
  // score: the big number. sub: the small line under it. cash: { pill, from }
  let ball = null;
  const middle = (node) => { const r = node.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  async function prize({ score, sub, matches, base, mult = 10, cash = null, onPaid }) {
    const write = (v) => (cash ? `+${fmt(v)}` : `+${v.toLocaleString('en-US')}`);
    const unit = cash ? 'cash' : 'entries';
    score.classList.add('fv-win');
    score.style.setProperty('--n', write(base * mult).length); // long wins shrink to fit the screen
    score.textContent = write(base);
    sub.textContent = unit;
    await wait(620); // long enough to read the small number before it changes

    const a = middle(hud.right.firstChild), b = middle(score);
    ball = make('fv-ball', '<span>10×</span>');
    ball.style.cssText = `left:${a.x}px;top:${a.y}px`;
    document.body.appendChild(ball);
    anim(ball, [
      { transform: 'translate(-50%,-50%) scale(1)' },
      { transform: `translate(calc(-50% + ${b.x - a.x}px), calc(-50% + ${b.y - a.y}px)) scale(1.35)` },
    ], 360, 0, FALL);
    await wait(360);
    ball.remove(); ball = null;

    score.textContent = write(base * mult);
    score.classList.add('is-hot');
    const bounce = anim(score, [{ transform: 'scale(0.5)' }, { transform: 'scale(1.18)', offset: 0.45 }, { transform: 'scale(1)' }], 420, 0, 'ease-out');
    strike(); haptic.win(); fire.leap(1.1); gust(1);
    if (onPaid) onPaid(base * mult);
    if (cash) { cash.pill.show(cash.from); cash.pill.roll(cash.from, cash.from + base * mult, 1100); }
    await wait(1100);
    bounce.cancel(); anims.delete(bounce);
    sub.textContent = `${unit} · ${matches} Matches`;
  }

  // ── 4. The fire goes out ──────────────────────────────────
  // numbers: the six they were holding. Five light up. The sixth does not.
  async function exit({ from, to, numbers, screenEl, onDark }) {
    heart.stop();
    [[0, 0.7], [1050, 0.5], [2350, 0.28]].forEach(([at, k]) => later(at, () => beat(k))); // slows, and does not return
    fire.set({ heat: 0.035, light: 0.0 }, 3000); burn(0.07, 3000);
    fadeOut(screenEl, 1300, 300);
    later(700, () => { setPhase('cold'); hud.rollJackpot(from, to, 1900); });
    await wait(3000);
    begin('fv-stage--exit', `${word('FEVER')}
      <div class="fv-six">${numbers.map((n) => `<div class="num-ball num-ball--lg num-ball--player">${n}</div>`).join('')}</div>
      <div class="fv-next">SIX MATCHES BRING IT BACK</div>`);
    hide('.fv-next');
    fadeIn(stage.querySelector('.fv-word'), 900, 0, 0);
    const balls = [...stage.querySelectorAll('.num-ball')];
    fadeIn(stage.querySelector('.fv-six'), 700, 350, 0);
    await wait(1250);
    // The game's own match bells, one step higher each time. The sixth note never comes.
    for (let i = 0; i < 5; i++) { balls[i].classList.add('is-matched-d1'); playTone('match', i + 1); haptic.light(); await wait(430); }
    await wait(900);
    fire.set({ heat: 0 }, 1400); hush(1200);
    fadeIn(stage.querySelector('.fv-next'), 800, 0, 8);
    await wait(2300);
    fadeOut(stage, 700);
    await wait(700);
    leave(screenEl);
    end(); letGo();
    // Light comes back from above: the green room again.
    fire.set({ room: 0, dim: 1 }); fire.set({ dim: 0 }, 1500);
    setPhase('cooldown');
    onDark();
  }

  function stop() {
    run++;
    timers.forEach(clearTimeout); timers.clear();
    if (ball) ball.remove();
    heart.stop(); letGo(); end(); hush(80); fire.reset();
  }

  return { unlock, enter, prize, exit, fuel, heart, stop };
}
