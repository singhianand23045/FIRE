// ─────────────────────────────────────────────────────────────
// What the Oracle may not say. Every line passes through here, the
// pre-written ones too.
//
// The Oracle knows all three draws, so a line can go wrong in two ways:
// it gives away what is coming, or the player can catch it being false.
// ─────────────────────────────────────────────────────────────

const COUNT = /\b(two|three|four|five|six)\b/i;
// "Only one came." "Nothing landed." The player can see that, and a recap makes the Oracle predictable.
const SCORE = /\b(one|nothing|none|all|every|the rest|the lot|both)\b[^.?!]{0,18}\b(came|come|land\w*|arriv\w*|answer\w*|stay\w*|hit|home|through|fell|did|reached|gone)\b|^(nothing|only one|just one|one)\b/i;
// What a button may be about: finding out. Anything else leaves the player wondering what it does.
const FATE = /\b(fates?|destin\w*|stars?|sky|skies|heavens?|moon|curtains?|veils?|seals?|secrets?|oracle|fortunes?|futures?|numbers|unseen|unknown|hidden|truth|bones|reveal|unveil|uncover|show me|tell me|see|know|begin|start|page|key|bell|lamps?|door|wheel|dark|omens?|signs?|draw|mystery|everything|fall|loose|waters|thread|music|book|clouds?|night|prophec\w*|motion|path|road)\b/i;
const REFUSAL = /\b(no|not|never|stop|wait|later|leave|don't|quit|close|end|exit|skip|back|your)\b/i; // a button has to mean "start"
const BALLS = /\b(seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty\w*|thirty\w*|hundred|thousand|million)\b/i;
const OUTCOME = /\b(wins?|winn\w*|won(?!')|lose|loses|losing|loss\w*|nothing|empty|big\w*|better|best|worse|worst|good|great|bad|match\w*|jackpot\w*|luck\w*|gold\w*|rich\w*|fortune\w*|reward\w*|prize\w*|cash|money|more)\b/i;
const FUTURE = /\b(next|coming|comes|soon|ahead|tomorrow|will|shall|expect\w*|await\w*|brace|prepare|about to|going to|gonna|wait for)\b|'ll\b/i;
const PROMISE = /\b(guarantee\w*|destined|certain\w*|almost there|so close|one more|keep (playing|going)|don't (stop|quit|leave)|(your|the) (time|turn|moment|hour|luck) (comes|is|has|will)|jackpot\w*|wins?|winn\w*)\b/i;
const WARNING = /\b(don't expect|expect (little|less|nothing|much)|brace|prepare\w*|ready|beware|careful|are you sure)\b/i;
const BEGGING = /\b(come back|come again|stay with me|don't go|will you (stay|return|come|be back)|play again)\b/i;
const COLD = /\b(did you (really )?think|rude of you|complain\w*|serves you|told you so|your fault|hand you)\b/i;
const PET_NAME = /\b(child|dear|darling|friend|sweet\w*|my love|dear hearts?|(clever|naughty|silly|poor) (thing|one|you))\b/i;
const CLOCK = /\b(tonight|midnight|this (morning|afternoon)|evenings?|today)\b/i; // anyone can check a clock

const words = (text) => text.trim().split(/\s+/).length;

// Returns why the line is refused, or null when it is fine.
export function whyNot(text, slot, plan) {
  if (typeof text !== 'string' || !text.trim()) return 'empty';
  if (/[\r\n]/.test(text)) return 'more than one line';
  if (words(text) > 10 || text.length > 70) return 'too long';
  if (!/^[\w\s.,;:'’?!…—–-]+$/.test(text)) return 'odd characters';
  if (!/[.?!…]$/.test(text.trim()) || /\.\.\.$/.test(text.trim())) return 'unfinished';

  const line = text.replace(/’/g, "'");
  const draw = Number(slot.slice(-1)) || 3; // open2 → 2, after3 → 3, keep → 3
  const opening = slot.startsWith('open') || slot === 'next';
  const count = slot.startsWith('after') ? plan.counts[draw - 1] : null;

  // ── Numbers: only what this draw has already shown ──
  const digits = (line.match(/\d+/g) || []).map(Number);
  if (slot === 'keep') {
    if (!digits.includes(plan.kept) || digits.some((n) => n !== plan.kept)) return 'must name the kept number, and only that';
    if (!/\b(keep\w*|kept|stay\w*|mine|with me|hold\w*|pocket|need it|unfinished|not done|have plans|finished)\b/i.test(line)
      || /\b(with you|again|once|shall|should|may I|can I|why (did|would|do) I)\b/i.test(line)) return "doesn't say that the Oracle keeps it";
  } else if (digits.some((n) => opening || !plan.matched[draw - 1].includes(n))) return 'names a number the player has not matched';
  if (BALLS.test(line)) return 'spells out a number';
  if (COUNT.test(slot === 'after3' ? line.replace(/\bthree draws\b/gi, '') : line) || (count !== null && SCORE.test(line))) return 'reads out the score';

  // ── Leaks ──
  if (FUTURE.test(line) && OUTCOME.test(line)) return 'says what is coming';
  if (opening && OUTCOME.test(line)) return 'judges a draw that has not happened';
  if ((opening || draw < 3) && WARNING.test(line)) return 'sounds like a warning';

  // ── Things a player can catch ──
  if (PROMISE.test(line)) return 'promises something';
  if (BEGGING.test(line)) return 'asks the player to stay';
  if (PET_NAME.test(line)) return 'pet name';
  if (/\bmutter\w*|\bthe Oracle\b/i.test(line)) return 'stage direction';
  if (count !== null && COLD.test(line)) return 'cold';
  if (CLOCK.test(line)) return 'names a time of day';
  if (count !== null && /\bagain\b/i.test(line) && !plan.counts.slice(0, draw - 1).includes(count)) return 'nothing happened again';
  if (count !== null && count < 6 && /\b(all (six|of them)|every (single )?one of|the lot)\b/i.test(line)) return 'claims all six';
  const wonNothing = slot === 'after3' && plan.counts.every((c) => c < 2); // "nothing" is then true of the prize
  if (count > 0 && !wonNothing && /\b(nothing|none|empty)\b/i.test(line)) return 'denies a match';
  if (count !== null && count < 4 && /\b(close|near miss)\b/i.test(line)) return 'was not close';
  if (count >= 3 && /\b(st[iu]ngs?|sorry|hurts?)\b/i.test(line)) return 'mourns a hit';
  if (/\b(owe[sd]?|owing|debts?)\b/i.test(line)) {
    // Only the Oracle can owe, only when the game is over, and only if it then pays by keeping a number.
    if (!/\b(I owe|my debt)\b/i.test(line) || slot !== 'after3' || !plan.kept) return 'owes what it cannot pay';
  }
  return null;
}

// Headlines and buttons. Read by everyone, so the strictest rule: mood only, whatever the moment.
export function whyNotTitle(text, isButton = false) {
  if (typeof text !== 'string' || !text.trim()) return 'empty';
  const line = text.replace(/’/g, "'").trim(), long = isButton ? 22 : 28;
  if (!(isButton ? /^[a-z ,'-]+$/i : /^[a-z ,'?-]+$/i).test(line)) return 'odd characters';
  if (line.length > long || words(line) > 5 || words(line) < 2) return 'wrong length';
  for (const [why, rule] of [['counts', COUNT], ['spells out a number', BALLS], ['says how it is going', OUTCOME], ['promises something', PROMISE], ['sounds like a warning', WARNING], ['names a time of day', CLOCK], ['pet name', PET_NAME], ['asks the player to stay', BEGGING]]) {
    if (rule.test(isButton ? line.replace(/\bmy (fortune|future)\b/gi, 'my fate') : line)) return why;
  }
  if (FUTURE.test(line.replace(/\bcomes\b/gi, ''))) return 'says what is coming';
  if (/\b(again|only|single|lone|solitary|none|all|every|just one|owe[sd]?|debts?|score|wins?|hits?|miss\w*)\b/i.test(line)) return 'says how it is going';
  if (isButton && (REFUSAL.test(line) || !FATE.test(line))) return 'does not say start';
  return null;
}
