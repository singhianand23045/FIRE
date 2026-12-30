// ─────────────────────────────────────────────────────────────
// FEVER mode — connects the rules (engine/fever.js) to the game's screens
//
// Screens call the functions below. With CONFIG.FEVER.ENABLED = false every one
// of them does nothing and the game is exactly the green game.
//
// The saved state always moves first and the room follows it, so closing the
// app in the middle of a moment brings the player back to the right place.
// ─────────────────────────────────────────────────────────────

import { CONFIG } from '../config.js';
import { getState, updateState, resetState } from '../core/state.js';
import { feverEnabled, getFever, isFeverLive } from '../engine/fever.js';
import { initFeverAudio, burn, hush } from '../engine/fever-audio.js';
import { createFire } from './fever-fire.js';
import { createFeverStage, HEAT } from './fever-stage.js';
import { createHud, createCashPill, setPhase, roll, fmt } from './fever-hud.js';
import { setJackpotView } from './jackpot-banner.js';
import { holdEntries, releaseEntries } from './user-avatar.js';

const OPENING = {
  1: ['Three games.', 'Everything pays ten times.'],
  2: ['Two games left.', 'The fever holds.'],
  3: ['Last game.', 'The fire is listening.'],
};

let hud = null, pill = null, fire = null, stage = null;
let moment = false;  // a scripted moment is playing
let rolling = false; // the jackpot is counting up or down; live updates wait
const root = document.documentElement;

const jackpot = () => getState().jackpot || CONFIG.JACKPOT_BASE;
const shown = (amount) => (root.dataset.fever === 'live' ? amount * CONFIG.FEVER.MULTIPLIER : amount);
const busy = (on) => root.classList.toggle('fv-busy', on); // the wallet cannot open over a moment

// The fire is only built when a 6/6 is on its way, so nobody else pays for it.
function build() {
  if (stage) return;
  const app = document.getElementById('app');
  fire = createFire(app);
  stage = createFeverStage({ app, hud, fire });
}

// ── Boot ─────────────────────────────────────────────────────
export function initFever() {
  if (!feverEnabled()) {
    if (getState().fever) updateState({ fever: null }); // switched off mid-FEVER: back to normal, winnings kept
    return;
  }
  _testLink();
  hud = createHud(document.getElementById('jackpot-banner'));
  pill = createCashPill(document.getElementById('app'));
  setJackpotView((amount) => (rolling ? null : shown(amount)));
  sync();
}

// ?fever=1, 2 or 3 starts a new player who hits 6/6 on that draw of the first game.
function _testLink() {
  const n = Number(new URLSearchParams(location.search).get('fever'));
  if (!CONFIG.DEBUG || ![1, 2, 3].includes(n)) return;
  const { jackpot: current } = getState();
  resetState();
  updateState({ jackpot: current, _devFeverDraw: n });
  history.replaceState(null, '', location.pathname); // a reload carries on; opening the link again starts over
}

// ── Make the room match the saved state ──────────────────────
function sync(ms = 0) {
  const f = getFever(), phase = f?.phase || null;
  if (phase === 'armed' || phase === 'live') build();
  setPhase(phase);
  hud.setJackpot(shown(jackpot()));
  if (phase === 'live') {
    hud.setGame(f.game);
    fire.set({ room: 1, light: 1, dim: 0 }); fire.set({ heat: HEAT[f.game] }, ms);
    burn(0.5 + 0.12 * f.game, 900);
    if (f.wonCash > 0) pill.show(f.cash); else pill.hide();
    return;
  }
  hud.setGame(0); pill.hide();
  if (!stage) return;
  stage.heart.stop();
  fire.set({ room: 0, light: 0, dim: 0, heat: phase === 'armed' ? HEAT.armed : 0 });
  if (phase === 'armed') burn(0.18, 800); else hush();
}

// ── Number screen ────────────────────────────────────────────
// Returns the opening line for a FEVER game, or null.
export function feverNumbers() {
  if (!feverEnabled()) return null;
  sync(900);
  if (!isFeverLive()) return null;
  const s = getState(), { game } = s.fever;
  stage.heart.set(game, s.gameActive ? s.gameDrawIndex + 1 : 1);
  return `<span class="fv-left-line">${OPENING[game][0]}</span>${OPENING[game][1]}`;
}

// Must run inside a tap: iOS will not start sound otherwise.
export function feverTap() { if (feverEnabled()) initFeverAudio(); }

// ── Draw screen ──────────────────────────────────────────────
export function feverDraw(draw, matchCount) {
  if (!feverEnabled()) return;
  if (matchCount === 6) build(); // ready before the last ball lands
  if (isFeverLive()) stage.heart.set(getState().fever.game, draw);
}

export function feverMatch(hits) {
  const phase = getFever()?.phase;
  if (phase === 'live') stage.fuel(hits);
  else if (phase === 'armed') fire.leap(0.3); // the coals stir, no more: FEVER has not started
}

// ── Result screen ────────────────────────────────────────────
export function feverResultReset(screenEl, scoreEl) {
  if (!feverEnabled()) return;
  screenEl.classList.remove('fv-gone');
  scoreEl.classList.remove('fv-paid', 'fv-win', 'is-hot');
  if (isFeverLive()) holdEntries(); // the counter waits for the 10× to land
}

// 6/6 has just landed: the jackpot itself, before anything about FEVER.
export function feverJackpot(scoreEl, amount) {
  build(); busy(true); moment = true;
  root.classList.add('fv-lit');
  scoreEl.classList.add('fv-paid');
  scoreEl.style.setProperty('--n', fmt(amount).length);
  roll(scoreEl, 0, amount, 1300, fmt);
}

export async function feverUnlock({ screenEl, back, onLit }) {
  await stage.unlock({ screenEl, back, onLit() { _done(); onLit(); } });
  if (back) _done();
}

export function feverGathers() { // under "FEVER IN 3, 2, 1"
  build(); busy(true); moment = true;
  setPhase('armed'); hud.setJackpot(jackpot());
  fire.set({ heat: 0.2 }, 3400); burn(0.45, 3400);
}

export async function feverEnter({ screenEl, onCovered }) {
  rolling = true;
  await stage.enter({ from: jackpot(), to: jackpot() * CONFIG.FEVER.MULTIPLIER, screenEl, onCovered() { _done(); onCovered(); } });
}

export async function feverPrize({ score, sub, matches, prize, cashBefore }) {
  moment = true;
  const cash = prize.money > 0;
  await stage.prize({
    score, sub, matches, mult: CONFIG.FEVER.MULTIPLIER,
    base: (cash ? prize.money : prize.entries) / CONFIG.FEVER.MULTIPLIER,
    cash: cash ? { pill, from: cashBefore } : null,
    onPaid: () => releaseEntries(1000),
  });
  moment = false;
}

export async function feverExit({ screenEl, numbers, onDark }) {
  busy(true); moment = true; rolling = true;
  await stage.exit({ from: jackpot() * CONFIG.FEVER.MULTIPLIER, to: jackpot(), numbers, screenEl, onDark() { _done(); onDark(); } });
}

function _done() {
  moment = false; rolling = false; busy(false);
  root.classList.remove('fv-lit');
  hud.setJackpot(shown(jackpot()));
}

// Leaving the result screen for any reason. If a moment was cut short, tidy up behind it.
export function feverLeave() {
  if (!feverEnabled()) return;
  if (moment) { stage.stop(); _done(); sync(); }
  releaseEntries(0);
}
