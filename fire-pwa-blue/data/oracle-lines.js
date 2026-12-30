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
