// ─────────────────────────────────────────────────────────────
// The Voice — gets the Oracle's lines from the LLM and hands them to the screens.
//
// One request per game, sent at submit with all three draws. The game never
// waits for it: a line that is late or refused is replaced by a pre-written one.
// ─────────────────────────────────────────────────────────────

import { CONFIG } from '../config.js';
import { getState, updateState } from '../core/state.js';
import { secureRandom } from './draw.js';
import { whyNot } from './oracle-checks.js';
import { ORACLE_LINES } from '../data/oracle-lines.js';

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

// Keep the lines that fit their moment and pass every check.
export function screenLines(lines, plan, alreadySaid = () => false, onRefuse = null) {
  const out = {}, used = new Set();
  for (const [slot, allowed] of Object.entries(plan.beats)) {
    const { beat, line } = lines?.[slot] || {};
    if (!line || allowed[0] === 'SILENCE' || slot === 'open1') continue;
    const text = String(line).trim();
    const why = !allowed.includes(beat) ? `wrong beat ${beat}` : used.has(text) || alreadySaid(text) ? 'said before' : whyNot(text, slot, plan);
    if (why) {
      onRefuse?.(slot, text, why);
      if (CONFIG.DEBUG) console.log(`[FIRE][Voice] Refused for ${slot}: "${text}" (${why})`);
      continue;
    }
    used.add(text);
    out[slot] = { beat, text };
  }
  return out;
}

export function writtenLine(beat, slot, plan, alreadySaid = () => false) {
  const pool = ORACLE_LINES[beat].map((l) => l.replace('{n}', plan.kept)).filter((l) => !whyNot(l, slot, plan));
  const fresh = pool.filter((l) => !alreadySaid(l));
  const from = fresh.length ? fresh : pool;
  return from[Math.floor(secureRandom() * from.length)];
}

// ── The line for a moment ────────────────────────────────────
// { beat, text } — text is '' for SILENCE.
// null when the Oracle layer is off, FEVER is running, or this moment has no line.
export function oracleLine(slot) {
  const plan = active(), allowed = plan?.beats[slot];
  if (!allowed) return null;
  if (plan.said[slot]) return plan.said[slot];

  let line = plan.lines[slot];
  if (allowed[0] === 'SILENCE') line = { beat: 'SILENCE', text: '' };
  else if (!line) {
    const beat = allowed[Math.floor(secureRandom() * allowed.length)];
    line = { beat, text: writtenLine(beat, slot, plan, heard) };
  }
  updateState({
    gamePlan: { ...plan, said: { ...plan.said, [slot]: line } },
    oracleSaid: line.text ? [...(getState().oracleSaid || []), line.text].slice(-60) : getState().oracleSaid,
  });
  return line;
}
