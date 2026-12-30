// ─────────────────────────────────────────────────────────────
// The Voice — gets the Oracle's lines from the LLM and hands them to the screens.
//
// One request per game, sent at submit with all three draws. The game never
// waits for it: a line that is late or refused is replaced by a pre-written one.
// ─────────────────────────────────────────────────────────────

import { CONFIG } from '../config.js';
import { getState, updateState } from '../core/state.js';
import { secureRandom } from './draw.js';
import { isFeverLive } from './fever.js';
import { whyNot, whyNotTitle } from './oracle-checks.js';
import { ORACLE_LINES, ORACLE_TITLES, ORACLE_BUTTONS, ORACLE_COUNTDOWNS, ORACLE_INVITES, ORACLE_CALLS } from '../data/oracle-lines.js';

const active = () => {
  const plan = getState().gamePlan;
  return CONFIG.ORACLE.ENABLED && plan && !plan.quiet ? plan : null;
};
const heard = (text) => (getState().oracleSaid || []).includes(text);

// ── At submit: one request for the whole game ────────────────
export function askOracle() {
  const plan = active();
  if (!plan || Object.keys(plan.lines).length) return;

  // The local static server has no /api, so localhost uses the live one
  const local = ['localhost', '127.0.0.1'].includes(window.location.hostname);
  const base = local ? 'https://fire-git-main-anand-singhis-projects.vercel.app' : '';
  const { numbers, draws, beats, kept, played, firstGame } = plan;
  const sentAt = Date.now();

  fetch(base + CONFIG.ORACLE_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ numbers, draws, beats, kept, played, firstGame }),
  })
    .then((res) => { if (!res.ok) throw new Error(`HTTP ${res.status}`); return res.json(); })
    .then(({ lines }) => {
      const now = active();
      if (now?.id !== plan.id) return; // a different game by now
      updateState({ gamePlan: { ...now, lines: screenLines(lines, now, heard) } });
      if (CONFIG.DEBUG) console.log(`[FIRE][Voice] Lines after ${Date.now() - sentAt}ms`, getState().gamePlan.lines);
    })
    .catch((err) => { if (CONFIG.DEBUG) console.warn('[FIRE][Voice] No LLM lines this game:', err.message); });
}

// The LLM sometimes forgets the full stop. A line that breaks off mid-thought stays refused.
const finish = (line) => {
  const text = String(line ?? '').trim();
  return /[a-z0-9]$/i.test(text) && !/\b(and|or|but|then|so|yet|because|if|when|that|the|an?|to|of|in|on|at|for|with|from|by|is|was|are|were|my|your|its|I|it's|I'd|I'll|nearly|almost|than|as)$/i.test(text) ? `${text}.` : text;
};

// Keep what fits its moment and passes every check. A line and its headline stand or fall separately.
export function screenLines(lines, plan, alreadySaid = () => false, onRefuse = null) {
  const out = {}, used = new Set();
  for (const [slot, allowed] of Object.entries(plan.beats)) {
    const { beat, line, title } = lines?.[slot] || {};
    if (!beat || allowed[0] === 'SILENCE' || slot === 'open1') continue;
    const keep = (kind, raw, check) => {
      const text = String(raw ?? '').trim();
      const why = !allowed.includes(beat) ? `wrong beat ${beat}` : used.has(text) || alreadySaid(text) ? 'said before' : check(text);
      if (!why) { used.add(text); return text; }
      onRefuse?.(`${slot} ${kind}`, text, why);
      if (CONFIG.DEBUG) console.log(`[FIRE][Voice] Refused for ${slot} ${kind}: "${text}" (${why})`);
      return undefined;
    };
    out[slot] = {
      beat: allowed.includes(beat) ? beat : undefined,
      text: keep('line', finish(line), (t) => whyNot(t, slot, plan)),
      title: keep(slot === 'next' ? 'button' : 'title', String(title ?? '').replace(slot === 'next' ? /[.?!…]+$/ : /[.!…]+$/, ''), (t) => whyNotTitle(t, slot === 'next')),
    };
  }
  return out;
}

const pickFresh = (pool, alreadySaid) => {
  const fresh = pool.filter((l) => !alreadySaid(l)), from = fresh.length ? fresh : pool;
  return from[Math.floor(secureRandom() * from.length)];
};
export const writtenLine = (beat, slot, plan, alreadySaid = () => false) =>
  pickFresh(ORACLE_LINES[beat].map((l) => l.replace('{n}', plan.kept)).filter((l) => !whyNot(l, slot, plan)), alreadySaid);

function remember(...texts) {
  updateState({ oracleSaid: [...(getState().oracleSaid || []), ...texts.filter(Boolean)].slice(-300) });
}

// ── The words for a moment ───────────────────────────────────
// { beat, text, title } — all empty for SILENCE. No title: the screen shows its original headline.
// null when the Oracle layer is off, FEVER is running, or this moment has no words.
export function oracleLine(slot) {
  const plan = active(), allowed = plan?.beats[slot];
  if (!allowed) return null;
  if (plan.said[slot]) return plan.said[slot];

  const llm = plan.lines[slot] || {};
  const original = CONFIG.ORACLE.FIRST_DRAW_ORIGINAL && plan.firstGame && (slot === 'open1' || slot === 'after1');
  const beat = llm.beat || allowed[Math.floor(secureRandom() * allowed.length)];
  const line = beat === 'SILENCE' ? { beat, text: '', title: '' } : {
    beat,
    text: llm.text || writtenLine(beat, slot, plan, heard),
    title: original ? null : llm.title || pickFresh(slot === 'next' ? ORACLE_BUTTONS : ORACLE_TITLES[beat], heard),
  };
  updateState({ gamePlan: { ...plan, said: { ...plan.said, [slot]: line } } });
  remember(line.text, line.title);
  return line;
}

// ── Words that belong to no single moment ────────────────────
// The greeting and the button on the number screen. The last game's request wrote them.
export function numberScreenWords() {
  if (!CONFIG.ORACLE.ENABLED || isFeverLive()) return null;
  const { gamePlan, gameActive, gameDrawIndex, drawCount } = getState();
  if (drawCount === 0 && CONFIG.ORACLE.FIRST_DRAW_ORIGINAL) return null;
  const words = gamePlan && !gameActive && gameDrawIndex >= 3 ? oracleLine('next') : null;
  if (words) return words;
  const title = pickFresh(ORACLE_BUTTONS, heard);
  remember(title);
  return { text: null, title };
}

// Said on some matches. null means: leave the line that is there.
export function matchCall() {
  if (secureRandom() >= CONFIG.ORACLE.CALL_ODDS) return null;
  const call = pickFresh(ORACLE_CALLS, heard);
  remember(call);
  return call;
}

// Words around the end of a game that have no line of their own. Each call picks one it hasn't used lately.
const around = (pool) => () => { const words = pickFresh(pool, heard); remember(words); return words; };
export const bridgeTitle = around(ORACLE_TITLES.CLIFFHANG); // when no number is kept
export const countdownLabel = around(ORACLE_COUNTDOWNS);
export const ritualInvite = around(ORACLE_INVITES);
