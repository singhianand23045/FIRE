// ─────────────────────────────────────────────────────────────
// FIRE PWA — Configuration
// ─────────────────────────────────────────────────────────────

export const CONFIG = {
  // ── Analytics ──────────────────────────────────────────────
  GA_MEASUREMENT_ID: 'G-M9ZDYR0WFS',
  CLARITY_PROJECT_ID: 'vyaup7qul1',

  // ── Firebase ───────────────────────────────────────────────
  FIREBASE: {
    apiKey: 'AIzaSyALhVaQXUE-QU_ubt9gS9A5zSa1sO20P5U',
    authDomain: 'fire-1353f.firebaseapp.com',
    databaseURL: 'https://fire-1353f-default-rtdb.firebaseio.com',
    projectId: 'fire-1353f',
    storageBucket: 'fire-1353f.firebasestorage.app',
    messagingSenderId: '623187298217',
    appId: '1:623187298217:web:843fe56307d76f4185e6b8',
    vapidKey: '__FIREBASE_VAPID_KEY__',  // Phase 5 — push notifications
  },

  // ── App ────────────────────────────────────────────────────
  APP_NAME: 'FIRE',
  APP_VERSION: '2.0.0',
  BUILD_PHASE: 3,

  // ── Draw Engine ────────────────────────────────────────────
  DRAW_POOL_SIZE: 27,    // numbers 1–27 (matches prize table)
  DRAW_PICK_COUNT: 6,    // 6 numbers per draw
  BOOSTED_DRAWS: 3,      // first N draws use boosted RNG

  // Boosted match probability targets (chance of 3+ matches): a good start, a dip, a big finish.
  // Was [0.90, 0.70, 0.50]. The chance of cash over the whole game is the same either way.
  BOOST_ODDS: [0.70, 0.50, 0.90],  // draw 1, 2, 3

  // ── Active Play (spin-the-ball draw interaction) ──────────
  // Cosmetic illusion-of-control over the draw. The number is ALWAYS
  // predetermined (boostedDraw/adaptiveDraw); gestures never change it.
  // REVERSIBILITY: ACTIVE_PLAY.ENABLED=false restores the classic drop
  // loop (fully preserved as the `else` branch in screens/reveal.js).
  // To remove entirely: set ENABLED=false (kill), or delete
  // screens/reveal-spin.js + styles/active-play.css and the branch.
  ACTIVE_PLAY_LANDING_VARIANT: 'A',  // 'A' foreshadow win | 'B' identical-until-legible
  ACTIVE_PLAY: {
    ENABLED: true,
    IDLE_SETTLE_MS: 2000,   // auto-settle after this much NO interaction (× pace); resets on every touch
    SETTLE_MS: 850,         // do-nothing decel duration (× pace) — gradual roulette wind-down
    HARD_LOCK_MS: 400,      // press-to-lock decel — quadratic, long enough to read as a roll-to-stop
    DECEL_CELLS: 4,         // reel rolls this many cells during decel (fixed → slow enough to never alias)
    LOCK_HOLD_MS: 200,      // beat between a ball locking and the next ball spinning
    SWIPE_DX_MIN: 18,       // horizontal px before a swipe registers
    SWIPE_GAIN: 0.010,      // px/ms velocity added per px swiped
    MAX_KINETIC: 3.0,       // px/ms momentum cap above cruise
    KINETIC_DECAY: 0.94,    // per-16ms-frame momentum decay toward cruise
    CRUISE_VELOCITY: 0.55,  // px/ms baseline spin (legible blur)
    MAX_BLUR: 3.5,          // px, legible-blur cap
    BLUR_K: 2.2,            // blur px per (px/ms) of velocity
    CYCLE_LEN: 27,          // numerals per reel cycle (= pool size → every number shows, max diversity)
    PAUSE_TO_RESULT_MS: 1500,
    REVERSE_SPIN: false,    // optional flourish: left-swipe slows then reverses (default off)
  },

  // ── Economy ────────────────────────────────────────────────
  STARTING_ENTRIES: 100,          // granted whenever entries hit 0
  ENTRIES_PER_DRAW: 10,           // cost per draw
  ENTRIES_PER_GAME: 30,           // cost per game (3 draws)
  CHECKIN_STREAK_REWARD: 30,      // entries awarded at 7-day streak
  HATRICK_BONUS_ENTRIES: 20,      // entries awarded for 3 consecutive win draws
  JACKPOT_BASE: 1000,             // fallback if Firebase unreachable
  JACKPOT_CAP: 9999999,
  JACKPOT_PER_USER: 1,            // added per live concurrent user

  // ── FEVER (10× mode) ───────────────────────────────────────
  // A 6/6 makes the next 3 games pay 10× on entries, cash and jackpot.
  // REVERSIBILITY: ENABLED=false is exactly the green game. Anyone in the
  // middle of FEVER goes back to normal and keeps what they won.
  // Rules: engine/fever.js. Look and sound: components/fever*.js, styles/fever.css.
  FEVER: {
    ENABLED: true,
    MULTIPLIER: 10,           // the bar and the ball say "10×": change those too if this changes
    GAMES: 3,
    ARMED_PAUSE_MS: 4000,     // result pause while a winner waits for FEVER to start
    DRAW_PAUSE_MS: 3200,      // result pause in FEVER when nothing was won
    PRIZE_PAUSE_MS: 2200,     // result pause after a win has been hit by the 10×
    NEXT_GAME_SECS: 3,        // countdown between FEVER games
    BRIDGE_MS: 4500,          // between-games screen in FEVER
  },

  // ── Streak ─────────────────────────────────────────────────
  STREAK_WIN_THRESHOLD: 3,        // matches needed to count as a win draw

  // ── Oracle: the Director and the Voice ─────────────────────
  // The Director (engine/game-plan.js) picks a beat for each moment of a game,
  // the Voice (engine/oracle-llm.js, api/oracle.js) writes the line for it.
  // REVERSIBILITY: ENABLED=false goes back to the static lines, and no number is kept.
  ORACLE: {
    ENABLED: true,
    // A new player's very first draw keeps the original button and headlines, so they
    // learn what normal looks like. Everything changes from draw 2 on. false: it changes from the start.
    FIRST_DRAW_ORIGINAL: true,
    // Chance of a TEASE before draws 2 and 3: [if that draw is better, if it isn't].
    // "Better" is 2 or more extra matches. Tuned so a tease comes true about half the time.
    TEASE_ODDS: {
      first: { 2: [0.60, 0.15], 3: [0.35, 0.25] },
      later: { 2: [0.60, 0.15], 3: [0.60, 0.15] },
    },
    LULL_ODDS: { afterHit: 0.6, otherwise: 0.3 }, // calm before a draw; the rest of the time it's tense
    SILENCE_ODDS: 0.15,     // before draws 2 and 3, once a game at most
    CALL_ODDS: 0.6,         // chance that a match during a draw gets a word from the Oracle
    KEEP_ODDS: 0.5,         // the Oracle keeps a number: always in the first game, this often later
    KEEP_REVEAL_MS: 700,    // between-games screen: a beat before the kept ball lights up
  },
  ORACLE_API_URL: '/api/oracle',

  // Between games: a tap goes straight on after this long. 0 switches it off.
  BRIDGE_TAP_AFTER_MS: 3000,
  // The cash form closes itself this long after the player submits. 0 switches it off.
  CLAIM_CLOSE_MS: 2000,

  // ── Debug ──────────────────────────────────────────────────
  DEBUG: true,  // set false before production
};
