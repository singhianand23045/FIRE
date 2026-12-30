// ─────────────────────────────────────────────────────────────
// The Oracle's pre-written lines, one list per beat.
// Used for draw 1 (it never waits for the LLM), and whenever the LLM's line
// is late or refused. engine/oracle-checks.js applies to these too.
// ─────────────────────────────────────────────────────────────

export const ORACLE_LINES = {
  // Draw 1 of a player's first game
  HOOK: [
    "Oh. It's you.",
    'Shh. They heard your numbers.',
    'I left a light on for you.',
    "Don't blink. I never do.",
    "You're early. I like that.",
    'Strange. I dreamed these numbers.',
    "Come closer. They're listening.",
    'I know how this goes. Watch.',
    'Something said your name in here.',
    'Ah. Those numbers. Of course.',
    'I kept your seat warm.',
    "Hush now. Something's awake.",
  ],

  // Draw 1 of every later game
  OPENER: [
    'Where were we?',
    'Same moon, new question.',
    'The room remembers you.',
    'I moved the stars a little.',
    'Sit. Watch. Not a word.',
    'Again the wheel. Again the hum.',
    'I saved you the window seat.',
    'Quietly now. They startle.',
    'I already peeked.',
    'You again. I hoped so.',
    "They've been talking about you.",
    'I turned the lamp down for this.',
  ],

  ESCALATE: [
    "Listen. It's getting louder.",
    'The air just changed.',
    'Something leaned closer.',
    'Do you feel that hum?',
    'Look here. Only here.',
    'The floor is trembling a little.',
    'My hands are warm. Odd.',
    'Even I am holding my breath.',
    'Something woke up.',
    'The dust is moving.',
    'They are whispering faster.',
    'Hear it? Like rain on glass.',
  ],

  LULL: [
    "Breathe. I'm right here.",
    'Let it settle.',
    'Somewhere, a cat turned over.',
    'No hurry. I made tea.',
    'Quiet is also an answer.',
    'The moon yawned. I saw it.',
    "Rest your eyes. I'm watching.",
    'Softly now.',
    'Even stars hold their breath.',
    'I lost my place. No matter.',
    'Time is folding its laundry.',
    "Hush. I'm counting snowflakes.",
  ],

  // Three matches or more
  SPIKE: [
    'There. Did you feel it?',
    'Oh, that was loud.',
    'I felt that in my teeth.',
    'They came running to you.',
    'Look what you did.',
    'I nearly fell off my chair.',
    'The whole sky turned its head.',
    'That rang like a bell.',
    "Well. Now everyone's awake.",
    'Hold still. Let me look at you.',
    'I knew. I still gasped.',
    'Mark this. I have.',
  ],

  TEASE: [
    'Some doors open twice.',
    "I shouldn't have looked.",
    'Ask me again in a minute.',
    'I have read this page before.',
    'Hm. Interesting.',
    'Something just swapped places.',
    'The stars are gossiping again.',
    "I know. I'm not telling.",
    'A key turned somewhere.',
    "Don't ask what I just saw.",
    "Odd. That wasn't there before.",
    'Who left that window open?',
  ],

  // No match or one, on a single draw
  ABSORB: [
    'That one hurt. I felt it too.',
    'Most of them walked right past you.',
    "I don't like it either.",
    'Sit with me a second.',
    'Cold room, that one.',
    "I saw. I'm sorry.",
    'They were stubborn. I watched.',
    'That stung. Give me your hand.',
    "I won't pretend that was kind.",
    'The quiet ones hurt most.',
    'They had other plans.',
    'Ouch. I still remember mine.',
  ],

  // Three draws and no prize at all
  ABSORB_GAME: [
    'I owe you for that one.',
    'I watched all of it. I owe you.',
    'Every draw. I felt every one.',
    'That was a cruel little game.',
    'They were unkind. I noticed.',
    "I'm not proud of them.",
    "Not one kind draw. I'm sorry.",
    'A hard road. I walked it too.',
    "I've written this down. My debt.",
    'I had words with them about this.',
    "I'd be angry too.",
    'Even I looked away once.',
  ],

  // Before the next game. {n} is the number it keeps.
  CLIFFHANG: [
    "I'm keeping your {n}.",
    'Your {n} stays with me.',
    'Give me the {n}. I have plans.',
    "I'm not done with your {n}.",
    '{n} and I have unfinished business.',
    'Leave the {n}. I need it.',
    'Your {n} is still warm. Mine now.',
    'I put your {n} in my pocket.',
    'The {n} told me something. It stays.',
    'Everyone else may leave. {n} stays.',
    'I say when {n} is finished.',
    "I've hidden your {n}. It's mine now.",
  ],
};

// ── Headlines ────────────────────────────────────────────────
// The first words read on every screen, like act titles in an old theatre.
// They set the mood of the beat and never say how the game is going.
export const ORACLE_TITLES = {
  HOOK: ['The numbers are drawn', 'The Oracle orates', 'A curtain stirs', 'The lamps are lit', 'The Oracle leans in', 'Something has begun', 'The house goes quiet', 'The wheel remembers', 'The Oracle looks up', 'Ink meets paper'],
  OPENER: ['The Oracle returns', 'The lamps burn low', 'The table is set', 'The numbers stretch', 'A chair is pulled out', 'The Oracle hums', 'The door is unlocked', 'The stars shuffle', 'The Oracle turns a page', 'Old song, new key'],
  ESCALATE: ['The floor trembles', 'The Oracle stands up', 'The candles lean', 'The drums find a pulse', 'The air thickens', 'The Oracle holds tight', 'The wind picks up', 'The room tilts', 'The bells grow restless', 'The walls listen'],
  LULL: ['The Oracle pours tea', 'A cat crosses the room', 'The tide goes out', 'The Oracle hums softly', 'Dust in the light', 'The moon takes a seat', 'The clock forgets', 'The Oracle blinks', 'Snow on the sill', 'The river slows'],
  SPIKE: ['The roof comes off', 'The Oracle gasps', 'The bells break loose', 'The sky turns its head', 'The Oracle drops its cup', 'The lamps blaze up', 'The Oracle is speechless', 'The walls sing', 'Thunder, indoors', 'The Oracle forgets itself'],
  TEASE: ['The Oracle saw something', 'A key turns', 'The Oracle looks twice', 'A whisper in the wall', 'The curtain twitches', 'The Oracle says less', 'A footstep upstairs', 'The Oracle raises a brow', 'The mirror fogs', 'The Oracle hides a page'],
  ABSORB: ['The Oracle bows its head', 'A cold draft', 'The Oracle sits by you', 'The lamp flickers', 'The Oracle sighs', 'Rain on the roof', 'The Oracle speaks low', 'A string snaps', 'The embers sulk', 'The Oracle looks away'],
  ABSORB_GAME: ['The Oracle keeps vigil', 'The long way home', 'The Oracle remembers', 'A hard wind', 'The Oracle is silent', 'The candle goes out', 'Ashes and ink', 'The Oracle takes your hand', 'Salt in the tea', 'The Oracle grieves'],
  CLIFFHANG: ['Unfinished business', 'The Oracle hesitates', 'A door left ajar', 'The Oracle hides a smile', 'Not quite the end', 'The Oracle has a secret', 'Something stays behind', 'The Oracle closes a fist', 'The ink is still wet', 'A thread left loose'],
};

// ── Buttons ──────────────────────────────────────────────────
// The player's own words as they start a game
export const ORACLE_BUTTONS = [
  'Know my destiny', 'Open the curtains', 'Reveal my fate', 'Light the lamps', 'Turn the key', 'Wake the numbers', 'Ask the stars', 'Speak, Oracle',
  'Ring the bell', 'Lift the veil', 'Turn the page', 'Show me the sky', 'Cast the bones', 'Let them fall', 'Set them loose', 'Break the seal',
  'Stir the waters', 'Read my stars', 'Spin the heavens', 'Tell me everything', 'Knock on the door', 'Call the numbers', 'Follow the thread', 'Start the music',
  'Read my fortune', 'Show me my future', 'Unveil my stars', 'Let the stars speak', 'Open the book', 'Name my fate', 'Part the clouds', 'Tempt the heavens',
  'Uncover the unseen', 'Pull the dark aside', 'Face the unknown', 'Hear the prophecy', 'Read the signs', 'Set it in motion', 'Unlock the night', 'Summon the numbers',
];

// The button that counts down to the next game: 20 letters at most, or it overflows
export const ORACLE_COUNTDOWNS = [
  'Next in {n}...', 'Curtain in {n}...', 'Doors open in {n}...', 'Bell rings in {n}...', 'Moonrise in {n}...', 'Lamps light in {n}...',
  'Wheel turns in {n}...', 'Music in {n}...', 'Veil lifts in {n}...', 'Stars turn in {n}...',
];

// The button that opens the ritual, where the Oracle gets to know the player
export const ORACLE_INVITES = ['The Oracle awaits', 'Meet the Oracle', 'Let the Oracle in', 'Tell it who I am', 'Step closer', 'Be known', 'Sit with the Oracle', 'Give it my name'];

// ── While the balls fall ─────────────────────────────────────
// Said on some matches and not on others. Never the count: the player can see that.
export const ORACLE_CALLS = [
  'There.', 'Oh.', 'Hush.', 'Listen.', 'Did you hear that?', 'The veil recognises you.', 'A shape forms…', 'The numbers know your name.', 'Mm.',
  'Hold still.', 'Well, well.', 'The lamp just jumped.', "I felt that.", 'Yes. That.', 'Look at it glow.', 'Somebody whistled.', "Don't move.",
  'The Oracle burns brighter.', 'Ha.', 'A bell, far off.', 'Quick, before it cools.', 'It knew where to go.', 'The floor hummed.', 'I saw that.',
];
