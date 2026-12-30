// ─────────────────────────────────────────────────────────────
// FEVER mode — the rules. The only place they live.
//
//   6/6 on any draw  → armed:    the rest of that game is normal
//   next game        → live:     3 games, every reward pays 10×
//   after those      → cooldown: one normal game; the player sees nothing special
//   after that       → null:     the normal game
//
// A 6/6 while armed or live pays, but does not stack, extend or refresh.
// Saved in state as `fever`. CONFIG.FEVER.ENABLED = false turns all of it off.
// No screens, no sound: components/fever.js does that.
// ─────────────────────────────────────────────────────────────

import { CONFIG } from '../config.js';
import { getState, updateState } from '../core/state.js';
import { evt_feverUnlocked, evt_feverStarted, evt_feverDraw, evt_feverEnded } from '../core/analytics.js';

export const feverEnabled = () => CONFIG.FEVER?.ENABLED === true;
export const getFever = () => (feverEnabled() && getState().fever) || null;
export const isFeverLive = () => getFever()?.phase === 'live';
export const feverMultiplier = () => (isFeverLive() ? CONFIG.FEVER.MULTIPLIER : 1);

const cents = (n) => Math.round(n * 100) / 100;

// Call once per draw, after the prize and any hat-trick bonus are paid.
// Returns what this draw meant for FEVER, or null when FEVER is switched off.
export function recordFeverDraw(matchCount, prize) {
  if (!feverEnabled()) return null;
  const s = getState(), draw = s.gameDrawIndex, last = draw >= 3;

  // Keep what this draw really paid. The jackpot and the 10× both change between
  // draws, so working it out again later would give the wrong number.
  const results = [...(s.gameResults || [])];
  if (results.length) results[results.length - 1] = { ...results[results.length - 1], paid: { entries: prize.entries, money: prize.money } };

  let f = s.fever || null;
  const out = { draw, last, phase: f?.phase || null, game: f?.game || 0, justArmed: false, starts: false, ends: false, cashBefore: f?.cash || 0, claim: 0 };

  if (matchCount === 6 && (!f || f.phase === 'cooldown')) {
    // Cash from this whole game waits with the jackpot: there is no claim screen until FEVER is over.
    f = { phase: 'armed', game: 0, cash: cents(results.reduce((sum, r) => sum + (r.paid?.money || 0), 0)), wonCash: 0, wonEntries: 0 };
    out.phase = 'armed'; out.justArmed = true;
    evt_feverUnlocked(draw);
  } else if (f && f.phase !== 'cooldown') {
    f = { ...f, cash: cents(f.cash + prize.money) };
    if (f.phase === 'live') {
      f.wonCash = cents(f.wonCash + prize.money); f.wonEntries += prize.entries;
      evt_feverDraw((f.game - 1) * 3 + draw, matchCount);
    }
  }

  if (last && f) {
    if (f.phase === 'armed') { f = { ...f, phase: 'live', game: 1 }; out.starts = true; evt_feverStarted(); }
    else if (f.phase === 'live' && f.game < CONFIG.FEVER.GAMES) f = { ...f, game: f.game + 1 };
    else if (f.phase === 'live') { out.ends = true; out.claim = f.cash; evt_feverEnded(f.wonEntries, f.wonCash); f = { phase: 'cooldown' }; }
    else f = null;
  }

  updateState({ gameResults: results, fever: f });
  return out;
}
