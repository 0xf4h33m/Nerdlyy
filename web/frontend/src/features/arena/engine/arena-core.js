/* Nerdlyy Arena — pure multiplayer match logic (v3.9).
   No DOM, no network: everything here is deterministic so the Node test
   suite and the page share the exact same rules for the four match modes:

     race    Speed Race      — first player to pass ALL tests wins the round
     golf    Code Golf       — fewest characters among passing solutions wins
     hp      HP Battle       — every failing submission costs 1 of 3 hearts
     royale  Battle Royale   — each round eliminates the last-place solver

   A "submission" is the per-player state the Arena UI broadcasts each time
   the local judge runs:
     { id, name, done, passed, total, chars, timeMs, hp, eliminated }

   Host authority: each client judges its OWN code locally with the same
   tests everyone received, broadcasts the result, and the host aggregates.
   (A school study game — the honour system applies to tampered clients.) */
const __NERDLYY$arenaCore = {};
(function (N) {
  'use strict';

  /* ---------- room codes ---------- */

  /* Unambiguous alphabet: no I/1, O/0, U/V confusion when read aloud. */
  var CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTWXYZ23456789';

  function makeRoomCode(rng) {
    var rand = rng || Math.random;
    var out = '';
    for (var i = 0; i < 6; i++) out += CODE_ALPHABET[(rand() * CODE_ALPHABET.length) | 0];
    return out;
  }

  function isRoomCode(code) {
    return /^[A-HJ-NP-Z2-9]{6}$/.test(String(code || '').toUpperCase().replace(/[\s-]/g, ''));
  }

  function normalizeCode(code) {
    return String(code || '').toUpperCase().replace(/[\s-]/g, '');
  }

  /* ---------- modes ---------- */

  var MODES = {
    race: {
      id: 'race', label: 'Speed Race', icon: 'SR',
      tagline: 'First to pass every test wins the round.',
      needsTimer: false
    },
    golf: {
      id: 'golf', label: 'Code Golf', icon: 'CG',
      tagline: 'Shortest passing code wins. The fewer characters you use, the better.',
      needsTimer: true
    },
    hp: {
      id: 'hp', label: 'HP Battle', icon: 'HP',
      tagline: '3 hearts each — every failing submission costs one.',
      needsTimer: false
    },
    royale: {
      id: 'royale', label: 'Battle Royale', icon: 'BR',
      tagline: 'Every round, the slowest solver is eliminated.',
      needsTimer: false
    }
  };

  /* ---------- shared round ranking ----------
     Order: finished-and-passed first (fastest time wins),
     then more tests passed, then fewer characters, then name. */
  function placeSubmissions(subs) {
    return (subs || []).slice().sort(function (a, b) {
      var aDone = !!(a && a.done && a.passed === a.total && !a.eliminated);
      var bDone = !!(b && b.done && b.passed === b.total && !b.eliminated);
      if (aDone !== bDone) return aDone ? -1 : 1;
      if (aDone && bDone) return (a.timeMs || 0) - (b.timeMs || 0);
      var pa = (a && a.passed) || 0, pb = (b && b.passed) || 0;
      if (pb !== pa) return pb - pa;
      var ca = (a && a.chars) || 0, cb = (b && b.chars) || 0;
      if (ca !== cb) return ca - cb;
      return String((a && a.name) || '').localeCompare(String((b && b.name) || ''));
    });
  }

  /* v5 logic fix: Code Golf podiums used the generic (time-based) ranking,
     so the round-result list could crown a DIFFERENT player than the actual
     golf winner (fewest characters). Golf placement ranks finished players
     by SHORTEST passing code first — time only breaks exact char ties. */
  function golfPlacements(subs) {
    return (subs || []).slice().sort(function (a, b) {
      var aDone = !!(a && a.done && a.passed === a.total && !a.eliminated);
      var bDone = !!(b && b.done && b.passed === b.total && !b.eliminated);
      if (aDone !== bDone) return aDone ? -1 : 1;
      if (aDone && bDone) {
        var ca = (a && a.chars) || 0, cb = (b && b.chars) || 0;
        if (ca !== cb) return ca - cb;
        return (a.timeMs || 0) - (b.timeMs || 0);
      }
      var pa = (a && a.passed) || 0, pb = (b && b.passed) || 0;
      if (pb !== pa) return pb - pa;
      return String((a && a.name) || '').localeCompare(String((b && b.name) || ''));
    });
  }

  function allDone(subs) {
    return (subs || []).length > 0 && subs.every(function (s) { return s && s.done; });
  }

  /* ---------- race ---------- */

  /* Winner = the earliest finished-and-passed submission. */
  function raceWinner(subs) {
    var done = (subs || []).filter(function (s) { return s && s.done && s.passed === s.total && !s.eliminated; });
    if (!done.length) return null;
    return done.reduce(function (best, s) {
      return (s.timeMs || 0) < (best.timeMs || 0) ? s : best;
    });
  }

  /* ---------- golf ---------- */

  function countChars(code) {
    return String(code == null ? '' : code).replace(/\r\n/g, '\n').length;
  }

  /* Best golf score = fewest chars among passing submissions (re-submits allowed). */
  function golfBest(subs) {
    var passing = (subs || []).filter(function (s) { return s && s.done && s.passed === s.total && !s.eliminated; });
    if (!passing.length) return null;
    return passing.reduce(function (best, s) {
      return (s.chars || 0) < (best.chars || 0) ? s : best;
    });
  }

  /* ---------- hp ---------- */

  var HP_START = 3;

  function hpAfter(hp, passedAll) {
    if (passedAll) return hp;                     // solved — no further damage
    return Math.max(0, (typeof hp === 'number' ? hp : HP_START) - 1);
  }

  function hpAlive(sub) {
    return !!sub && !sub.eliminated && (typeof sub.hp !== 'number' || sub.hp > 0);
  }

  /* HP round winner: the player who passed while others are out of hearts
     (or still grinding). Null while the round is undecided. */
  function hpWinner(subs) {
    var alive = (subs || []).filter(hpAlive);
    var solved = alive.filter(function (s) { return s.done && s.passed === s.total; });
    if (solved.length === 1) return solved[0];
    if (!alive.length) return null;               // everyone burned out — draw
    if (solved.length > 1) return solved.reduce(function (a, b) { return (a.timeMs || 0) <= (b.timeMs || 0) ? a : b; });
    return null;
  }

  /* ---------- royale ---------- */

  /* Eliminate the LAST placed player (worst of the round). Returns the id
     or null when nobody can be eliminated (fewer than 2 active players). */
  function royaleEliminate(subs) {
    var active = (subs || []).filter(function (s) { return s && !s.eliminated; });
    if (active.length < 2) return null;
    var placed = placeSubmissions(active);
    return placed[placed.length - 1].id;
  }

  function royaleChampion(subs) {
    var active = (subs || []).filter(function (s) { return s && !s.eliminated; });
    return active.length === 1 ? active[0] : null;
  }

  /* v5 logic fix: surviving an elimination round is worth +1 point to
     every player who is still in the game. Without this, elimination rounds
     (which usually have no single winner) ended with an all-zero scoreboard
     and a hollow "draw" at match end. */
  function royaleSurvivePoints(scores, survivorIds) {
    scores = scores || {};
    (survivorIds || []).forEach(function (id) {
      if (id) scores[id] = (scores[id] || 0) + 1;
    });
    return scores;
  }

  /* ---------- match bookkeeping ---------- */

  /* Win points: race/hp/royale rounds give 1 point to the round winner;
     golf gives points = number of players (1st) … simple match score. */
  function applyRoundPoints(scores, winnerId, mode, playerCount) {
    scores = scores || {};
    if (!winnerId) return scores;
    scores[winnerId] = (scores[winnerId] || 0) + (mode === 'golf' ? Math.max(2, playerCount || 2) : 1);
    return scores;
  }

  /* Match winner after all rounds — most round points; ties share the pot. */
  function matchWinners(scores) {
    var best = 0;
    Object.keys(scores || {}).forEach(function (id) { if (scores[id] > best) best = scores[id]; });
    if (!best) return [];
    return Object.keys(scores).filter(function (id) { return scores[id] === best; });
  }

  /* ---------- settings validation ---------- */

  var DIFFICULTIES = ['starter', 'easy', 'medium', 'hard'];
  var TIMER_OPTIONS = [0, 2, 5, 10];              // minutes, 0 = untimed
  var STAKE_OPTIONS = [0, 10, 25, 50];            // XP wagered per player

  function validateSettings(s) {
    s = s || {};
    var mode = MODES[s.mode] ? s.mode : 'race';
    var rounds = Math.min(5, Math.max(1, Math.round(Number(s.rounds) || 1)));
    if (mode === 'royale') rounds = Math.max(2, rounds);
    var timeLimit = TIMER_OPTIONS.indexOf(Math.round(Number(s.timeLimit) || 0)) !== -1 ? Math.round(Number(s.timeLimit) || 0) : 0;
    /* v5 logic fix: Code Golf compares the SHORTEST passing solution — an
       untimed golf round can never decide ("all done" needs every player to
       submit), so golf always gets at least a 2-minute clock. */
    if (mode === 'golf' && !timeLimit) timeLimit = 2;
    return {
      mode: mode,
      difficulty: DIFFICULTIES.indexOf(s.difficulty) !== -1 ? s.difficulty : 'easy',
      topic: String(s.topic || '').slice(0, 80),
      rounds: rounds,
      timeLimit: timeLimit,
      stake: STAKE_OPTIONS.indexOf(Math.round(Number(s.stake) || 0)) !== -1 ? Math.round(Number(s.stake) || 0) : 0,
      visibility: s.visibility === 'private' ? 'private' : 'public',
      maxPlayers: Math.min(8, Math.max(2, Math.round(Number(s.maxPlayers) || 2)))
    };
  }

  /* XP payout for a finished match. Winner takes the pot (2× stake), losers
     lose their stake. No stake → a small consolation purse for the winner.
     Solo practice (fewer than 2 players) never pays. Draw pays nobody.
     Returns [{ id, amount, reason }]. */
  function payout(settings, winnerIds, playerIds) {
    if (!playerIds || playerIds.length < 2) return [];    // solo practice — no XP farm
    var stake = settings.stake || 0;
    var out = [];
    if (!winnerIds || !winnerIds.length) return out;      // draw → nobody pays
    var pot = stake ? stake * 2 : 15;
    var reason = stake ? 'Arena match win (stake ' + stake + ')' : 'Arena match win';
    var share = Math.floor(pot / winnerIds.length);
    var remainder = pot - share * winnerIds.length;
    winnerIds.forEach(function (id, index) {
      out.push({ id: id, amount: share + (index === 0 ? remainder : 0), reason: reason });
    });
    if (stake) {
      (playerIds || []).forEach(function (id) {
        if (winnerIds.indexOf(id) === -1) {
          out.push({ id: id, amount: -stake, reason: 'Arena wager lost' });
        }
      });
    }
    return out;
  }

  /* ---------- v5 helpers (pure, unit-tested) ---------- */

  /* Demo bots are ALWAYS "Bot-N" — never human-looking names. */
  function botName(n) {
    return 'Bot-' + Math.max(1, Math.round(Number(n) || 0));
  }

  /* Host migration: when the host vanishes mid-match, the remaining players
     elect the SAME new host everywhere (deterministic — lowest sorted id,
     'Bot-*' ids last so humans win ties). Returns the chosen id or null. */
  function electHost(ids) {
    var list = (ids || []).filter(function (x) { return x && x !== 'bot'; });
    if (!list.length) return null;
    list.sort(function (a, b) {
      var ab = a.indexOf('bot') === 0 ? 1 : 0, bb = b.indexOf('bot') === 0 ? 1 : 0;
      return ab - bb || String(a).localeCompare(String(b));
    });
    return list[0];
  }

  /* Golf: a FAILING re-submit must never erase a player's best passing
     submission (v5 regression fix). Returns the submission the room should
     keep: prev if it already passed and next did not, otherwise next. */
  function golfKeepBest(prev, next) {
    if (!next) return prev || null;
    if (!prev || !prev.done || prev.passed !== prev.total) return next;
    var nextPass = !!(next.done && next.passed === next.total);
    if (nextPass) {
      /* both pass — keep whichever is shorter, tie-break on earlier time */
      return (next.chars || 0) < (prev.chars || 0) ? next : prev;
    }
    return prev;
  }

  /* Royale guard: if NOBODY submitted anything all round (tab hidden, engine
     slow to boot, accident), eliminating "the slowest" would just be a
     coin-toss on names. A round with zero submissions is a draw instead. */
  function royaleNobodyStarted(subs) {
    return (subs || []).length > 0 && subs.every(function (s) {
      return s && !s.done && !s.passed;
    });
  }

  /* Room capacity check for the host. */
  function roomFull(playerCount, maxPlayers) {
    return (playerCount | 0) >= Math.max(2, Math.max(2, (maxPlayers | 0) || 2));
  }

  /* Stable avatar for a player id — one of the 18 bundled learner avatars.
     Deterministic so every browser paints the same player the same way. */
  var AVATAR_COUNT = 18;
  function avatarFor(id) {
    var s = String(id || 'player');
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    var n = (h % AVATAR_COUNT) + 1;
    return 'assets/avatars/learners/learner-' + (n < 10 ? '0' + n : n) + '.svg';
  }

  /* ---------- v6 helpers: win streaks + demo bot difficulty ---------- */

  /* v6 WIN STREAKS: consecutive ROUND wins build a streak — everyone else's
     resets to 0 each round, a draw leaves streaks untouched (a draw is not
     a loss). Deterministic, so host and guests always agree. */
  var STREAK_BONUS_CAP = 3;
  function streakUpdate(streaks, winnerId, playerIds) {
    streaks = streaks || {};
    (playerIds || []).forEach(function (id) {
      if (!id) return;
      if (winnerId && id === winnerId) streaks[id] = (streaks[id] || 0) + 1;
      else streaks[id] = 0;
    });
    return streaks;
  }
  /* Bonus match points for a NEW streak: ×2 wins → +1, ×3 → +2, ×4+ → +3. */
  function streakBonus(streak) {
    return Math.min(Math.max(0, (streak | 0) - 1), STREAK_BONUS_CAP);
  }

  /* v6 BOT DIFFICULTY for the demo match. A level is a pure plan factory:
     solveMs drives when the bot finishes, willFinish whether it finishes at
     all, stallFrac how far it crawls before giving up. */
  var BOT_LEVELS = {
    easy:   { id: 'easy',   label: 'Easy',   base: 46000, jitter: 1.35, passRate: 0.55, stallAt: 0.55 },
    normal: { id: 'normal', label: 'Normal', base: 29000, jitter: 1.05, passRate: 0.85, stallAt: 0.78 },
    brutal: { id: 'brutal', label: 'Brutal', base: 17000, jitter: 0.70, passRate: 0.98, stallAt: 1.00 }
  };
  function botLevelOk(id) { return !!BOT_LEVELS[id]; }
  function makeBotPlan(levelId, idx, rng) {
    var L = BOT_LEVELS[levelId] || BOT_LEVELS.normal;
    var rand = rng || Math.random;
    return {
      level: L.id,
      solveMs: L.base * (1 + rand() * L.jitter) + idx * 4200,
      willFinish: rand() < L.passRate,
      stallFrac: L.stallAt * (0.7 + rand() * 0.3)
    };
  }

  N.arenaCore = {
    CODE_ALPHABET: CODE_ALPHABET,
    makeRoomCode: makeRoomCode,
    isRoomCode: isRoomCode,
    normalizeCode: normalizeCode,
    MODES: MODES,
    HP_START: HP_START,
    DIFFICULTIES: DIFFICULTIES,
    TIMER_OPTIONS: TIMER_OPTIONS,
    STAKE_OPTIONS: STAKE_OPTIONS,
    placeSubmissions: placeSubmissions,
    golfPlacements: golfPlacements,
    allDone: allDone,
    raceWinner: raceWinner,
    countChars: countChars,
    golfBest: golfBest,
    golfKeepBest: golfKeepBest,
    hpAfter: hpAfter,
    hpAlive: hpAlive,
    hpWinner: hpWinner,
    royaleEliminate: royaleEliminate,
    royaleNobodyStarted: royaleNobodyStarted,
    royaleChampion: royaleChampion,
    royaleSurvivePoints: royaleSurvivePoints,
    applyRoundPoints: applyRoundPoints,
    matchWinners: matchWinners,
    validateSettings: validateSettings,
    payout: payout,
    botName: botName,
    electHost: electHost,
    roomFull: roomFull,
    avatarFor: avatarFor,
    STREAK_BONUS_CAP: STREAK_BONUS_CAP,
    streakUpdate: streakUpdate,
    streakBonus: streakBonus,
    BOT_LEVELS: BOT_LEVELS,
    botLevelOk: botLevelOk,
    makeBotPlan: makeBotPlan
  };
})(__NERDLYY$arenaCore);

export default __NERDLYY$arenaCore.arenaCore;
