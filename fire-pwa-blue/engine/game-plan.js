// ─────────────────────────────────────────────────────────────
// The Director — decides a whole game the moment the player submits.
//
// All three draws are made here, at submit. Then each moment of the game gets
// the beats that fit it, and the Oracle may pick one number to keep.
// The Voice (engine/oracle-llm.js) writes a line for each moment.
//
//   open1  after1  open2  after2  open3  after3  keep  next
//   draw 1 starts, draw 1 is over, … , the wait before the next game, its number screen
//
// Nothing here changes a player's chance of winning: that is only
// CONFIG.BOOST_ODDS (first game) and engine/adapt.js (every later draw).
// ─────────────────────────────────────────────────────────────

import { CONFIG } from '../config.js';
import { getState, updateState } from '../core/state.js';
import { boostedDraw, adaptiveDraw, secureRandom } from './draw.js';
import { getAdaptiveBoostOdds } from './adapt.js';
import { isFeverLive } from './fever.js';
import { _constructForcedDraw, takeDevForcedDraws } from '../screens/devmode.js';

const chance = (p) => secureRandom() < p;
const sample = (list) => list[Math.floor(secureRandom() * list.length)];
const sameNumbers = (a, b) => a.length === b.length && a.every((n, i) => n === b[i]);

// Plan a game, or what is left of one. `done` holds the draws already played.
export function buildPlan({ numbers, drawCount, done = [], boostOdds, forced = {}, warm = [], quiet = false }) {
  const before = drawCount - done.length; // draws played before this game
  const firstGame = before === 0;

  const draws = [1, 2, 3].map((d) => {
    if (done[d - 1]) return [...done[d - 1].drawn];
    if (forced[d] !== undefined) return _constructForcedDraw(numbers, forced[d]);
    return before + d <= CONFIG.BOOSTED_DRAWS ? boostedDraw(numbers, before + d - 1) : adaptiveDraw(numbers, boostOdds);
  });
  const matched = draws.map((drawn, i) => (done[i] ? [...done[i].matched] : numbers.filter((n) => drawn.includes(n))));
  const counts = matched.map((m) => m.length);

  const kept = !quiet && (firstGame || chance(CONFIG.ORACLE.KEEP_ODDS)) ? pickKept(numbers, matched, warm) : null;
  return {
    id: `${Date.now()}-${Math.floor(secureRandom() * 1e6)}`,
    numbers: [...numbers], draws, matched, counts, played: done.length, firstGame, forced, quiet, kept,
    beats: directBeats(counts, { firstGame, kept, played: done.length }),
    lines: {}, // what the Voice wrote, once it has answered and passed the checks
    said: {},  // what the player was actually shown
  };
}

// ── Which beats fit each moment ──────────────────────────────
function directBeats(counts, { firstGame, kept, played }) {
  const beats = { open1: [firstGame ? 'HOOK' : 'OPENER'] };
  let silent = false;

  const after = (count) => (count >= 3 ? ['SPIKE'] : count === 2 ? ['ESCALATE', 'LULL'] : ['LULL', 'ABSORB']);
  beats.after1 = after(counts[0]);
  beats.after2 = after(counts[1]);
  beats.after3 = counts[2] >= 2 ? after(counts[2]) : [counts.every((c) => c < 2) ? 'ABSORB_GAME' : 'ABSORB'];

  [2, 3].forEach((d) => {
    // A tease must come true about half the time, or players learn to read it.
    const better = counts[d - 1] - counts[d - 2] >= 2;
    const [ifBetter, ifNot] = CONFIG.ORACLE.TEASE_ODDS[firstGame ? 'first' : 'later'][d];
    if (chance(better ? ifBetter : ifNot)) beats[`open${d}`] = ['TEASE'];
    else if (!silent && d > played && chance(CONFIG.ORACLE.SILENCE_ODDS)) { beats[`open${d}`] = ['SILENCE']; silent = true; }
    // Rolled here and not picked by the LLM: it knows the next draw, and its pick gave that away.
    // This looks only at the draw the player has just seen. A hit is followed by breathing room more often.
    else beats[`open${d}`] = [chance(CONFIG.ORACLE.LULL_ODDS[counts[d - 2] >= 3 ? 'afterHit' : 'otherwise']) ? 'LULL' : 'ESCALATE'];
  });

  if (kept) beats.keep = ['CLIFFHANG'];
  beats.next = ['OPENER'];
  return beats;
}

// The number that came up most. One the player chose themselves wins a tie.
function pickKept(numbers, matched, warm) {
  const worth = numbers.map((n, i) => matched.filter((m) => m.includes(n)).length * 2 + (warm.includes(i) ? 1 : 0));
  const best = Math.max(...worth);
  return sample(numbers.filter((_, i) => worth[i] === best));
}

// ── At submit ────────────────────────────────────────────────
// Call after startGame(). A reload mid-game brings new numbers, so what is left is planned again.
export function planGame() {
  const s = getState(), done = s.gameActive ? (s.gameResults || []) : [], old = s.gamePlan;
  const forced = takeDevForcedDraws(done.length + 1);
  const carriesOn = old && done.length > 0 && old.counts.length === 3 && old.matched.length === 3
    && done.every((r, i) => sameNumbers(r.drawn, old.draws[i]));
  if (carriesOn && !Object.keys(forced).length && sameNumbers(old.numbers, s.currentNumbers)) return old;

  const plan = buildPlan({
    numbers: s.currentNumbers, drawCount: s.drawCount, done,
    boostOdds: getAdaptiveBoostOdds(),
    forced: { ...(carriesOn ? old.forced : {}), ...forced },
    warm: s.warmBallIndices || [],
    quiet: isFeverLive(), // FEVER has its own voice
  });
  updateState({ gamePlan: plan, keptNumber: null });
  if (CONFIG.DEBUG) console.log(`[FIRE][Director] ${plan.counts.join(' · ')} matches, keeps ${plan.kept ?? 'nothing'}`, plan.beats);
  return plan;
}

// ── On the draw screen ───────────────────────────────────────
export function plannedDraw(drawIndex) {
  const s = getState(), plan = s.gamePlan;
  const fits = plan && plan.played < drawIndex && sameNumbers(plan.numbers, s.currentNumbers)
    && (s.gameResults || []).slice(0, drawIndex - 1).every((r, i) => sameNumbers(r.drawn, plan.draws[i]));
  return (fits ? plan : planGame()).draws[drawIndex - 1];
}

// ── The number the Oracle keeps ──────────────────────────────
export function withKept(numbers, kept) {
  if (!kept || numbers.includes(kept)) return numbers;
  const out = sample(numbers);
  return numbers.map((n) => (n === out ? kept : n)).sort((a, b) => a - b);
}
