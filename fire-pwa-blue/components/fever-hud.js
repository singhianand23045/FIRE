// ─────────────────────────────────────────────────────────────
// FEVER mode — what changes in the jackpot bar
//   left   : LIVE becomes FEVER, over three dots (one per game). Same dots
//            the green game uses for its three draws.
//   centre : the jackpot, at what 6/6 really pays right now
//   right  : ✦ becomes 10×
// It decorates the existing #jackpot-banner and owns no game rules.
// The look is driven by <html data-fever="armed|live|cold|cooldown">.
// ─────────────────────────────────────────────────────────────

export const GAMES = 3;
export const fmt = (n) => '$' + Math.floor(n).toLocaleString('en-US');

export function setPhase(phase) {
  const root = document.documentElement;
  if (phase) root.dataset.fever = phase; else delete root.dataset.fever;
}

// Count a number up or down on screen. Returns a cancel function.
export function roll(el, from, to, ms, write) {
  let raf = 0; const t0 = performance.now();
  const step = (t) => {
    const p = Math.min(1, Math.max(0, (t - t0) / ms));
    el.textContent = write(Math.round(from + (to - from) * (1 - (1 - p) * (1 - p))));
    if (p < 1) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}

const el = (cls, html = '') => Object.assign(document.createElement('div'), { className: cls, innerHTML: html });

export function createHud(banner) {
  const inner = banner.querySelector('.jackpot-banner__inner');
  const amount = banner.querySelector('.jackpot-banner__amount');
  const left = el('fv-left', `<div class="fv-left__name"><i></i>FEVER</div><div class="draw-progress__dots">${'<div class="draw-progress__dot"></div>'.repeat(GAMES)}</div><div class="fv-left__game"></div>`);
  const right = el('fv-right', '<b>10×</b><span>FEVER NEXT</span>');
  inner.append(left, right);
  const dots = [...left.querySelectorAll('.draw-progress__dot')];
  let cancel = () => {};
  return {
    banner, amount, right,
    // n = the game being played, 1–3. 0 = none lit yet. 4 = all done.
    setGame(n) { dots.forEach((d, i) => { d.className = 'draw-progress__dot' + (i + 1 < n ? ' draw-progress__dot--done' : i + 1 === n ? ' draw-progress__dot--active' : ''); }); left.lastChild.textContent = n >= 1 && n <= GAMES ? `GAME ${n} OF ${GAMES}` : ''; },
    setJackpot(v) { cancel(); amount.textContent = fmt(v); },
    rollJackpot(from, to, ms) { cancel(); cancel = roll(amount, from, to, ms, fmt); },
  };
}

// Cash won but not claimed yet. Same pill as ENTRIES, on the other side.
// It appears with the first FEVER cash win: there is no claim screen until FEVER ends.
export function createCashPill(app) {
  const pill = el('fv-cash', '<div class="user-avatar-btn__label">CASH</div><div class="user-avatar-btn__value"></div>');
  app.appendChild(pill);
  const num = pill.lastChild;
  let cancel = () => {};
  return {
    el: pill,
    show(v) { cancel(); num.textContent = fmt(v); pill.classList.add('is-on'); },
    hide() { cancel(); pill.classList.remove('is-on'); },
    roll(from, to, ms) { cancel(); cancel = roll(num, from, to, ms, fmt); },
  };
}
