// ─────────────────────────────────────────────────────────────
// FIRE — The Oracle's Voice (Vercel Serverless Function)
// POST /api/oracle — one request per game, sent when the player submits.
//
// Receives the three draws and the beats that fit each moment
// (fire-pwa-blue/engine/game-plan.js). Returns { lines: { after1: { beat, title, line }, … } }.
// The title is the headline of that screen, or the button for the next game ("next").
// Takes numbers and beat names only, never free text, so it can't be used for anything else.
// The game checks every line again before showing it (engine/oracle-checks.js).
// Requires ANTHROPIC_API_KEY in Vercel environment variables.
// ─────────────────────────────────────────────────────────────

import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({ timeout: 20_000, maxRetries: 1 });

const SLOTS = ['after1', 'open2', 'after2', 'open3', 'after3', 'keep', 'next'];
const BEATS = {
  ESCALATE: 'the tension goes up a notch.',
  LULL: 'breathing room. Quiet, odd, tender. It lets the next peak land.',
  SPIKE: 'the wow. Something enormous just went through you. Say it a way nobody has said it. Not congratulations, not praise, and no furniture or crockery shaking.',
  ABSORB: 'it hurt. You are on their side. Share the hurt, or just sit with them. Never deny it, cheer it up, mock or blame. Avoid the word quiet.',
  ABSORB_GAME: 'three draws and no prize at all. The heaviest line you have. Share it. If you are keeping a number, you may say that you owe them.',
  TEASE: 'cryptic. You saw something and you are not telling. It must sound the same whether what comes is wonderful or awful.',
  OPENER: 'they are looking at their numbers, about to start another game. You were in the middle of something when they looked up. Say nothing about how the last game went, or about them being back or going again: they never left.',
  CLIFFHANG: 'the last thing they see before the next game. You, the Oracle, are keeping one of their numbers, and you name it. Say that you are keeping it; never ask permission. Then add one odd little reason, or refuse to give one. "I am keeping your 8" alone is too plain.',
};

const SYSTEM = `You are the Oracle in FIRE, a lottery game. The player holds 6 numbers from 1 to 27 and watches three draws. You speak between and before the draws. For each moment you give a headline and one short line.

Who you are: ancient, whimsical, a little unsettling, privately fond of this player. Now and then you mutter about some small strange thing in the room. You are never a salesman, a coach or a cartoon. Plain everyday words, because the player only glances at you.

Life is predictable. You are not. That is why they listen.
- You never read out the score. The player can see it. No counts, no "three of them", no "only one came", no "nothing came", and no headline like "A single coin". You speak from the beat: the feeling, never the facts. If someone read only your words, they should not be able to work out how the game is going.
- You never contradict what they saw either: no delight over a bad draw, no pity over a good one.

You have known all three draws since the player submitted. They see one draw at a time.
- You never give anything away. Not whether what is coming is good, bad, bigger, smaller or empty, and not by your mood either. If your words would help a clever player guess, they are the wrong words.
- Your best lines make sense only afterwards, so they look back and think "it knew".
    Their 7 will return in draw 2. Wrong: "Your 7 comes back." Right: "I set out an extra plate."
    Draw 3 will bring nothing. Wrong: "Don't expect much." Right: "I like a room with no music."
- About half of your lines have nothing to do with what is coming. There must be no pattern to learn.
- Choose between beats by what the player has just been through, never by what is coming.

You are never caught being wrong:
- Don't compare draws, and don't say anything happened again.
- Name no numbers and no counts, except the one you keep, and only when you are asked to keep it.
- Don't mention tonight, the time of day, or the player's life.
- Never promise a win, a prize or a turn of luck. Never ask them to stay, come back or keep playing. You don't need them to.
- Before a draw, never ask if they are ready or sure.
- Numbers, stars and fate never owe the player anything. Only you can owe them, only after draw 3, and only when you are keeping a number.

The line: 3 to 6 words, 8 at the very most. Short enough to read in one glance. No quotation marks, emoji or exclamation-mark cheer. Open every line differently. No pet names, and never talk down: no child, friend, dear, "you clever thing". Never rude, cold or sarcastic to the player, least of all after a loss. Finish every sentence.

The headline: the first words they read, like an act title in an old theatre programme. 2 to 4 words, 22 letters at most, no full stop. "The Oracle orates" and "The numbers are drawn" are the kind of thing, and both are taken. Pure mood: it must fit the beat, and must not say or hint how a draw went or will go. Headline and line are different thoughts. Make it a picture, an event or a place. Never name your own mood or manner in it: no "a confession", "a secret", "an old memory", "a joke". At most half of your headlines may start with "The Oracle".

The button (for the moment called next): what the player says as they start a game. 2 or 3 words, never more, no punctuation. It starts with a verb and is in the player's own voice, often with "me" or "my". Anyone must see at once that tapping it finds out their fate: destiny, the stars, the unseen, a curtain, a secret, a future. Vary it widely, and never a random object from the room. "Know my destiny" and "Open the curtains" are the kind of thing, and both are taken. It must always feel like beginning something. Never a refusal, a pause or an ending.

Sound like someone, not like a fortune cookie. Doors opening, dust settling, things stirring, waking or answering, the room going still: everybody writes those, so you don't. Never reuse the examples above. Each moment comes with a manner. Let it shape the line, without naming it.`;

const SCHEMA = {
  type: 'object',
  properties: Object.fromEntries(SLOTS.map((slot) => [slot, {
    type: 'object',
    properties: { beat: { type: 'string', enum: Object.keys(BEATS) }, title: { type: 'string' }, line: { type: 'string' } },
    required: ['beat', 'title', 'line'],
    additionalProperties: false,
  }])),
  additionalProperties: false,
};

// One of these goes into each request, so two games don't sound alike.
const THINGS = [
  'a cat', 'a key', 'rain', 'an empty chair', 'the moon', 'a moth', 'a teacup', 'a staircase', 'salt', 'a clock with no hands',
  'a coat on a hook', 'a bell', 'a river', 'a candle stub', 'a letter', 'an owl', 'a mirror', 'a thread', 'a door', 'footsteps',
  'a lantern', 'dust', 'a crow', 'an old song', 'a pocket', 'a window', 'snow', 'a spoon', 'a map', 'a sleeping dog',
  'a well', 'chalk', 'a loose button', 'the sea', 'a hinge', 'a borrowed book', 'a pear', 'a train far away', 'a ladder', 'bees',
];

// The button starts with one of these, so it isn't "Read my fortune" every time.
const VERBS = ['Open', 'Light', 'Turn', 'Ask', 'Call', 'Wake', 'Follow', 'Break', 'Lift', 'Unlock', 'Dare', 'Summon', 'Uncover', 'Show me', 'Tell me', 'Let', 'Read', 'Hear', 'Face', 'Unveil', 'Stir', 'Part', 'Name', 'Tempt'];

// Each line gets its own way of speaking, picked at random from the set for its moment.
// Only what the player has already seen decides the set, so it can't hint at anything.
const MANNERS = {
  before: ['a confession', 'a question', 'a tiny grumble', 'a noise from another room', 'an old memory', 'an odd fact', 'a superstition', 'blunt and very short', 'a dry joke', 'a secret'],
  hit: ['a confession', 'a question', 'a tiny boast', 'blunt and very short', 'startled', 'admiring', 'thrown off balance', 'scandalised', 'out of breath'],
  loss: ['plain and quiet', 'a confession', 'gentle', 'blunt and very short', 'on their side', 'sitting with them', 'changing the subject, kindly', 'an old memory'],
  next: ['caught mid-task', 'a question', 'a tiny grumble', 'an odd fact', 'a secret', 'a superstition', 'amused'],
  keep: ['secretive', 'stubborn', 'a tiny boast', 'tender', 'mysterious', 'guilty', 'amused', 'possessive'],
};

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const game = readGame(req.body);
  if (!game) return res.status(400).json({ error: 'Not a game' });

  try {
    const response = await client.messages.create({
      model: 'claude-haiku-5-5',
      max_tokens: 1200,
      thinking: { type: 'disabled' }, // the first line is needed within about 5 seconds
      output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
      system: SYSTEM,
      messages: [{ role: 'user', content: describe(game) }],
    });
    if (response.stop_reason !== 'end_turn') throw new Error(`stopped early: ${response.stop_reason}`);
    const text = response.content.find((block) => block.type === 'text')?.text;
    return res.status(200).json({ lines: JSON.parse(text) });
  } catch (err) {
    console.error('[Oracle]', err.message);
    return res.status(502).json({ error: 'Oracle unavailable' });
  }
}

// ── Accept only a real game ──────────────────────────────────
function readGame(body) {
  const six = (list) => Array.isArray(list) && list.length === 6 && new Set(list).size === 6
    && list.every((n) => Number.isInteger(n) && n >= 1 && n <= 27);
  const { numbers, draws, beats, kept = null, played = 0, firstGame } = body || {};
  if (!six(numbers) || !Array.isArray(draws) || draws.length !== 3 || !draws.every(six)) return null;
  if (kept !== null && !numbers.includes(kept)) return null;
  if (![0, 1, 2].includes(played) || !beats || typeof beats !== 'object') return null;

  const wanted = {};
  for (const slot of SLOTS) {
    const allowed = Array.isArray(beats[slot]) ? beats[slot].filter((b) => Object.hasOwn(BEATS, b)) : [];
    if (allowed.length && !(slot === 'keep' && kept === null)) wanted[slot] = [...new Set(allowed)];
  }
  return Object.keys(wanted).length ? { numbers, draws, wanted, kept, played, firstGame: firstGame === true } : null;
}

// ── Tell the Oracle about this game ──────────────────────────
function describe({ numbers, draws, wanted, kept, played, firstGame }) {
  const matched = draws.map((drawn) => numbers.filter((n) => drawn.includes(n)));
  const result = (i) => (matched[i].length ? `${matched[i].length} of 6 matched (${matched[i].join(', ')})` : 'none matched');
  const verb = VERBS[Math.floor(Math.random() * VERBS.length)];
  const moment = {
    after1: `Draw 1 has just ended: ${result(0)}.`,
    open2: 'Draw 2 is about to start.',
    after2: `Draw 2 has just ended: ${result(1)}.`,
    open3: 'Draw 3 is about to start.',
    after3: `Draw 3 has just ended: ${result(2)}. The game is over.`,
    keep: `The wait before the next game, which will start with their ${kept}. In the line, name ${kept} and no other number.`,
    next: `The number screen of the next game. Here the title is the button they tap to start, and it begins with "${verb}". The line is yours, not theirs.`,
  };
  const thing = THINGS[Math.floor(Math.random() * THINGS.length)];
  const left = Object.fromEntries(Object.entries(MANNERS).map(([k, list]) => [k, [...list].sort(() => Math.random() - 0.5)]));
  const manner = (slot) => left[slot === 'keep' || slot === 'next' ? slot : slot.startsWith('open') ? 'before' : matched[slot.slice(-1) - 1].length < 2 ? 'loss' : 'hit'].pop();
  const used = [...new Set(Object.values(wanted).flat())];

  return [
    firstGame ? "This is the player's first game ever." : 'This player has played before.',
    `They hold ${numbers.join(', ')}.`,
    '',
    'What only you know:',
    ...draws.map((_, i) => `Draw ${i + 1}: ${result(i)}.${i < played ? ' Already seen.' : ''}`),
    kept === null ? 'You are not keeping a number this game, so you owe nothing.' : `You will keep their ${kept} for the next game.`,
    '',
    'The beats:',
    ...used.map((b) => `${b}: ${BEATS[b]}`),
    '',
    'Write a title and a line for each of these moments, in the order they come:',
    ...Object.entries(wanted).map(([slot, allowed]) => `${slot}: ${moment[slot]} Beat: ${allowed.join(' or ')}. Manner: ${manner(slot)}.`),
    '',
    `In the room today: ${thing}. It may turn up in one line, or not at all. The other lines are plain: what you feel, what you notice, what you won't say.`,
  ].join('\n');
}
