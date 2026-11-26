/* Nerdlyy — local progress tracking + gamification (XP, streaks, awards).
   Stores data in localStorage (no accounts required); when a student signs in,
   js/core/cloud.js mirrors this document to their private Supabase rows.
   Fails silently in private-browsing modes where storage is blocked. */
(function (N) {
  'use strict';
  var KEY = 'nerdlyy-progress-v1';
  var listeners = [];

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return fresh();
      var d = JSON.parse(raw);
      if (!d || typeof d !== 'object') return fresh();
      // defensive defaults (originals + gamification)
      d.topicsRead = d.topicsRead || {}; d.topicsVisited = d.topicsVisited || {};
      d.labsCompleted = d.labsCompleted || {}; d.quizzes = d.quizzes || {};
      d.predictions = d.predictions || {}; d.saved = d.saved || {};
      d.notes = d.notes || {}; d.noteStamps = d.noteStamps || {}; d.quizHistory = d.quizHistory || [];
      d.activity = d.activity || {};             // 'YYYY-MM-DD' -> action count
      d.xp = d.xp || 0;
      d.xpLog = d.xpLog || [];                   // recent {n, reason, at}
      d.streak = d.streak || { current: 0, best: 0, lastDay: '' };
      d.awards = d.awards || {};                 // achievement id -> unlocked at
      d.flashcards = d.flashcards || {};         // card id -> SRS state
      d.examHistory = d.examHistory || [];       // {at, chapters, score, total, seconds}
      d.events = d.events || {};                 // misc one-off events (playground saves, AI use…)
      d.csChallenges = d.csChallenges || {};     // CS: challenge id -> {solved, attempts, at, difficulty}
      d.csQuizHistory = d.csQuizHistory || [];   // CS: {quiz, score, total, at}
      d.csSnippets = d.csSnippets || {};         // CS playground: snippet id -> {name, code, at}
      d.csTopicsRead = d.csTopicsRead || {};     // CS curriculum lesson read marks
      d.tombstones = d.tombstones && typeof d.tombstones === 'object' && !Array.isArray(d.tombstones)
        ? d.tombstones : {};
      ['topicsRead', 'labsCompleted', 'saved', 'csSnippets'].forEach(function (key) {
        if (!d.tombstones[key] || typeof d.tombstones[key] !== 'object' || Array.isArray(d.tombstones[key])) {
          d.tombstones[key] = {};
        }
      });
      applyTombstones(d);
      return d;
    } catch (e) { return fresh(); }
  }
  function fresh() {
    return {
      topicsRead: {}, topicsVisited: {}, labsCompleted: {}, quizzes: {}, predictions: {}, saved: {}, notes: {}, noteStamps: {}, quizHistory: [],
      activity: {}, xp: 0, xpLog: [], streak: { current: 0, best: 0, lastDay: '' },
      awards: {}, flashcards: {}, examHistory: [], events: {},
      csChallenges: {}, csQuizHistory: [], csSnippets: {}, csTopicsRead: {},
      tombstones: { topicsRead: {}, labsCompleted: {}, saved: {}, csSnippets: {} }
    };
  }

  function nextStamp() {
    var latest = 0;
    for (var i = 0; i < arguments.length; i++) latest = Math.max(latest, Number(arguments[i]) || 0);
    return Math.max(Date.now(), latest + 1);
  }

  function applyTombstones(document) {
    var tombstones = document.tombstones || {};
    [
      ['topicsRead', function (value) { return Number(value) || 0; }],
      ['labsCompleted', function (value) { return Number(value) || 0; }],
      ['saved', function (value) { return Number(value) || 0; }],
      ['csSnippets', function (value) { return Number(value && value.at) || 0; }]
    ].forEach(function (entry) {
      var key = entry[0], timeOf = entry[1];
      var values = document[key] || {}, removed = tombstones[key] || {};
      Object.keys(removed).forEach(function (id) {
        if (Object.prototype.hasOwnProperty.call(values, id)
          && Number(removed[id]) >= timeOf(values[id])) {
          delete values[id];
        }
      });
      document[key] = values;
    });
    return document;
  }

  function save(d) {
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* storage unavailable */ }
    listeners.forEach(function (fn) { try { fn(d); } catch (e) {} });
  }
  function todayKey() {
    var t = new Date();
    return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
  }

  /* ---------- gamification core ---------- */
  var LEVELS = [
    { xp: 0, name: 'Curious Beginner' },
    { xp: 100, name: 'Lab Rookie' },
    { xp: 250, name: 'Apprentice Physicist' },
    { xp: 500, name: 'Lab Technician' },
    { xp: 850, name: 'Young Scientist' },
    { xp: 1300, name: 'Physics Explorer' },
    { xp: 1900, name: 'Principal Investigator' },
    { xp: 2600, name: 'Physics Legend' }
  ];

  /* v6.1: "mark as studied" -> "unmark" -> "mark" used to pay the XP every time, which
     was an endless XP loop (the same happened after a local reset, because the cloud
     ledger keeps the old XP). Each lesson / experiment now pays only the FIRST time.
     The memory is its own storage key so cloud merges and progress resets cannot wipe it. */
  var PAID_KEY = 'nerdlyy-xp-paid-v1';
  function paidBefore(key) {
    try {
      var m = JSON.parse(localStorage.getItem(PAID_KEY) || '{}') || {};
      if (m[key]) return true;
      m[key] = 1;
      localStorage.setItem(PAID_KEY, JSON.stringify(m));
    } catch (e) { /* storage blocked: behave as before */ }
    return false;
  }

  function addXp(d, n, reason) {
    d.xp = (d.xp || 0) + n;
    d.xpLog = d.xpLog || [];
    d.xpLog.push({ n: n, reason: reason, at: Date.now() });
    if (d.xpLog.length > 120) d.xpLog = d.xpLog.slice(-120);
  }

  /* Called by every meaningful action: records the daily activity counter,
     advances the streak, and awards the daily first-activity bonus. */
  function touch(d, kind) {
    var day = todayKey();
    d.activity = d.activity || {};
    var firstToday = !d.activity[day];
    d.activity[day] = (d.activity[day] || 0) + 1;
    if (d.activity && Object.keys(d.activity).length > 400) {
      var keys = Object.keys(d.activity).sort();
      while (keys.length > 400) delete d.activity[keys.shift()];
    }
    if (firstToday) addXp(d, 10, 'Daily study bonus');
    // streak: yesterday → +1; today → keep; older → restart at 1
    var s = d.streak = d.streak || { current: 0, best: 0, lastDay: '' };
    if (s.lastDay !== day) {
      var y = new Date(); y.setDate(y.getDate() - 1);
      var yk = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0');
      s.current = (s.lastDay === yk) ? (s.current || 0) + 1 : 1;
      s.lastDay = day;
      s.best = Math.max(s.best || 0, s.current);
      if (s.current >= 3) N.utils && N.utils.toast && N.utils.toast(s.current + '-day streak! Keep it going.', 'ok');
    }
    if (kind) { d.events = d.events || {}; d.events[kind] = (d.events[kind] || 0) + 1; }
    return firstToday;
  }

  var P = {
    get: function () { return load(); },
    onChange: function (fn) { if (typeof fn === 'function') listeners.push(fn); },
    /* used by cloud.js to persist merged documents (notifies listeners) */
    save: function (d) { save(d); },

    markTopicVisited: function (id) {
      var d = load(); var isNew = !d.topicsVisited[id];
      d.topicsVisited[id] = Date.now(); save(d); return isNew;
    },
    markTopicRead: function (id) {
      var d = load();
      d.tombstones.topicsRead = d.tombstones.topicsRead || {};
      var previousStamp = d.topicsRead[id];
      var removedStamp = d.tombstones.topicsRead[id];
      var isNew = !previousStamp || Number(removedStamp || 0) >= Number(previousStamp || 0);
      d.topicsRead[id] = nextStamp(previousStamp, removedStamp);
      delete d.tombstones.topicsRead[id];
      var paid = false;
      if (isNew) { touch(d, 'lesson'); paid = !paidBefore('lesson:' + id); if (paid) addXp(d, 15, 'Lesson studied'); }
      save(d);
      if (isNew) N.utils.toast(paid ? 'Lesson marked as studied. +15 XP' : 'Lesson marked as studied.', 'ok');
    },
    unmarkTopicRead: function (id) {
      var d = load();
      d.tombstones.topicsRead[id] = nextStamp(d.topicsRead[id], d.tombstones.topicsRead[id]);
      delete d.topicsRead[id];
      save(d);
    },
    isTopicRead: function (id) { return !!load().topicsRead[id]; },

    markLabComplete: function (id) {
      var d = load();
      d.tombstones.labsCompleted = d.tombstones.labsCompleted || {};
      var previousStamp = d.labsCompleted[id];
      var removedStamp = d.tombstones.labsCompleted[id];
      var isNew = !previousStamp || Number(removedStamp || 0) >= Number(previousStamp || 0);
      d.labsCompleted[id] = nextStamp(previousStamp, removedStamp);
      delete d.tombstones.labsCompleted[id];
      var paid = false;
      if (isNew) { touch(d, 'lab'); paid = !paidBefore('lab:' + id); if (paid) addXp(d, 30, 'Experiment completed'); }
      save(d);
      if (isNew) N.utils.toast(paid ? 'Experiment recorded as completed. +30 XP' : 'Experiment recorded as completed.', 'ok');
    },
    unmarkLab: function (id) {
      var d = load();
      d.tombstones.labsCompleted[id] = nextStamp(d.labsCompleted[id], d.tombstones.labsCompleted[id]);
      delete d.labsCompleted[id];
      save(d);
    },
    isLabComplete: function (id) { return !!load().labsCompleted[id]; },

    recordQuiz: function (id, score, total) {
      var d = load();
      var prev = d.quizzes[id];
      var at = Date.now();
      if (!prev || score / total > prev.score / prev.total) d.quizzes[id] = { score: score, total: total, at: at };
      /* full attempt history (cloud syncs it; local keeps the recent tail) */
      d.quizHistory = d.quizHistory || [];
      d.quizHistory.push({ lab: id, score: score, total: total, at: at });
      if (d.quizHistory.length > 500) d.quizHistory = d.quizHistory.slice(-500);
      if (score > 0) { touch(d, 'quiz'); addXp(d, score * 4, 'Quiz answers (' + score + '/' + total + ')'); }
      save(d);
    },

    /* ---- bookmarks & personal notes (private, per student) ---- */
    toggleBookmark: function (id) {
      var d = load();
      d.tombstones.saved = d.tombstones.saved || {};
      if (d.saved[id]) {
        d.tombstones.saved[id] = nextStamp(d.saved[id], d.tombstones.saved[id]);
        delete d.saved[id];
        save(d);
        return false;
      }
      d.saved[id] = nextStamp(d.tombstones.saved[id]);
      delete d.tombstones.saved[id];
      save(d);
      return true;
    },
    isBookmarked: function (id) { return !!load().saved[id]; },

    getNote: function (id) {
      var d = load();
      return { content: (d.notes && d.notes[id]) || '', at: (d.noteStamps && d.noteStamps[id]) || 0 };
    },
    setNote: function (id, text) {
      var d = load();
      d.notes = d.notes || {}; d.noteStamps = d.noteStamps || {};
      var before = d.notes[id] || '';
      d.notes[id] = String(text == null ? '' : text).slice(0, 20000);
      if (d.notes[id] !== before) {
        d.noteStamps[id] = Date.now();
        save(d);
      }
    },
    getQuiz: function (id) { return load().quizzes[id] || null; },

    recordPrediction: function (id, entry) {
      var d = load();
      d.predictions[id] = d.predictions[id] || [];
      if (d.predictions[id].length > 60) d.predictions[id].shift();
      d.predictions[id].push(Object.assign({ at: Date.now() }, entry));
      touch(d, 'predict');
      addXp(d, 5, 'Prediction recorded');
      save(d);
    },

    /* ---------- exam mode ---------- */
    recordExam: function (entry) {
      var d = load();
      d.examHistory = d.examHistory || [];
      d.examHistory.push({
        at: Date.now(), chapters: entry.chapters || [], score: entry.score, total: entry.total,
        seconds: entry.seconds || 0
      });
      if (d.examHistory.length > 100) d.examHistory = d.examHistory.slice(-100);
      touch(d, 'exam');
      addXp(d, 25 + (entry.score || 0) * 2, 'Exam completed');
      save(d);
    },

    /* ---------- flashcards (SM-2 lite) ---------- */
    reviewCard: function (id, quality) {
      // quality: 0 again · 1 good · 2 easy
      var d = load();
      d.flashcards = d.flashcards || {};
      var c = d.flashcards[id] || { ease: 2.3, interval: 0, reps: 0, due: 0 };
      var day = 86400000;
      if (quality === 0) { c.interval = 0; c.due = Date.now() + 10 * 60000; c.reps = 0; }
      else {
        c.ease = Math.max(1.3, Math.min(2.8, c.ease + (quality === 2 ? 0.12 : -0.05)));
        c.interval = c.interval === 0 ? (quality === 2 ? 2 : 1) : Math.round(c.interval * c.ease * (quality === 2 ? 1.3 : 1));
        if (c.interval > 60) c.interval = 60;
        c.due = Date.now() + c.interval * day;
        c.reps++;
      }
      d.flashcards[id] = c;
      touch(d, 'flashcard');
      addXp(d, 2, 'Flashcard reviewed');
      save(d);
      return c;
    },
    cardState: function (id) { return load().flashcards[id] || null; },
    dueCards: function (ids) {
      var d = load();
      var now = Date.now();
      return (ids || []).filter(function (id) {
        var c = d.flashcards[id];
        return !c || !c.due || c.due <= now;
      });
    },

    /* ---------- misc one-off events (playground saves, AI questions…) ---------- */
    recordEvent: function (kind) {
      var d = load();
      touch(d, kind);
      save(d);
    },

    /* Public XP award (v3.9) — used by the Arena for match winnings and XP
       wagers. Negative amounts (lost wagers) are clamped so XP never drops
       below zero. The xpLog entry flows to the cloud xp_ledger automatically
       through cloud.js, so leaderboard XP stays in sync. */
    addXp: function (n, reason) {
      var d = load();
      n = Math.round(Number(n) || 0);
      if (!n) return d.xp || 0;
      addXp(d, n, reason || 'Arena award');
      if (d.xp < 0) d.xp = 0;                     // clamp — XP is never negative
      save(d);
      return d.xp;
    },

    /* ---------- gamification read API ---------- */
    gamification: function () {
      var d = load();
      var lv = LEVELS[0], next = null;
      for (var i = 0; i < LEVELS.length; i++) {
        if (d.xp >= LEVELS[i].xp) { lv = LEVELS[i]; next = LEVELS[i + 1] || null; }
      }
      var day = todayKey();
      var activeToday = !!(d.activity && d.activity[day]);
      var heat = [];
      for (var k = 27; k >= 0; k--) {
        var t = new Date(); t.setDate(t.getDate() - k);
        var key = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
        var c = (d.activity && d.activity[key]) || 0;
        heat.push({ day: key, n: c, level: c === 0 ? 0 : c < 3 ? 1 : c < 6 ? 2 : c < 12 ? 3 : 4 });
      }
      return {
        xp: d.xp || 0,
        level: LEVELS.indexOf(lv) + 1,
        levelName: lv.name,
        nextLevelXp: next ? next.xp : null,
        levelStartXp: lv.xp,
        toNext: next ? Math.max(0, next.xp - d.xp) : 0,
        pct: next ? Math.min(100, Math.round(100 * (d.xp - lv.xp) / (next.xp - lv.xp))) : 100,
        streak: {
          current: (d.streak && d.streak.current) || 0,
          best: (d.streak && d.streak.best) || 0,
          activeToday: activeToday
        },
        heat: heat,
        awards: Object.assign({}, d.awards),
        recentXp: (d.xpLog || []).slice(-8).reverse()
      };
    },

    /* award store used by js/core/achievements.js */
    award: function (id) {
      var d = load();
      if (!d.awards[id]) {
        d.awards[id] = Date.now();
        save(d);
        return true;
      }
      return false;
    },

    summary: function (counts) {
      var d = load();
      return {
        topicsRead: Object.keys(d.topicsRead).length,
        topicsTotal: counts ? counts.topics : null,
        labsDone: Object.keys(d.labsCompleted).length,
        labsTotal: counts ? counts.labs : null
      };
    },
    /* ---------- Computer Science subject ---------- */
    csIsSolved: function (id) { var c = load().csChallenges[id]; return !!(c && c.solved); },
    csRecordAttempt: function (id) {
      var d = load();
      d.csChallenges[id] = d.csChallenges[id] || { solved: false, attempts: 0, at: 0, difficulty: '' };
      d.csChallenges[id].attempts = (d.csChallenges[id].attempts || 0) + 1;
      save(d);
      return d.csChallenges[id].attempts;
    },
    csMarkSolved: function (id, difficulty, xp) {
      var d = load();
      var wasSolved = !!(d.csChallenges[id] && d.csChallenges[id].solved);
      d.csChallenges[id] = d.csChallenges[id] || { solved: false, attempts: 0, at: 0, difficulty: '' };
      d.csChallenges[id].solved = true;
      d.csChallenges[id].difficulty = difficulty || d.csChallenges[id].difficulty || '';
      if (!wasSolved) {
        d.csChallenges[id].at = Date.now();
        touch(d, 'cs-challenge');
        addXp(d, xp || 10, 'Challenge solved' + (difficulty ? ' (' + difficulty + ')' : ''));
      }
      save(d);
      return !wasSolved;
    },
    csSolvedCount: function () {
      var d = load();
      return Object.keys(d.csChallenges).filter(function (k) { return d.csChallenges[k] && d.csChallenges[k].solved; }).length;
    },
    csMarkTopicRead: function (id) {
      var d = load(); var isNew = !d.csTopicsRead[id];
      d.csTopicsRead[id] = Date.now();
      var paid = false;
      if (isNew) { touch(d, 'cs-lesson'); paid = !paidBefore('cs-lesson:' + id); if (paid) addXp(d, 15, 'CS lesson studied'); }
      save(d);
      if (isNew) N.utils.toast(paid ? 'Lesson marked as studied. +15 XP' : 'Lesson marked as studied.', 'ok');
    },
    csIsTopicRead: function (id) { return !!load().csTopicsRead[id]; },
    csRecordQuiz: function (id, score, total) {
      var d = load();
      d.csQuizHistory = d.csQuizHistory || [];
      d.csQuizHistory.push({ quiz: id, score: score, total: total, at: Date.now() });
      if (d.csQuizHistory.length > 500) d.csQuizHistory = d.csQuizHistory.slice(-500);
      var prev = d.quizzes['cs:' + id];
      if (!prev || score / total > prev.score / prev.total) d.quizzes['cs:' + id] = { score: score, total: total, at: Date.now() };
      if (score > 0) { touch(d, 'cs-quiz'); addXp(d, score * 4, 'CS quiz (' + score + '/' + total + ')'); }
      save(d);
    },
    csSaveSnippet: function (id, name, code) {
      var d = load();
      d.tombstones.csSnippets = d.tombstones.csSnippets || {};
      var isNew = !d.csSnippets[id];
      d.csSnippets[id] = {
        name: String(name || 'Untitled').slice(0, 80),
        code: String(code || '').slice(0, 100000),
        at: nextStamp(d.csSnippets[id] && d.csSnippets[id].at, d.tombstones.csSnippets[id])
      };
      delete d.tombstones.csSnippets[id];
      if (isNew) { touch(d, 'cs-snippet'); }
      save(d);
    },
    csDeleteSnippet: function (id) {
      var d = load();
      d.tombstones.csSnippets[id] = nextStamp(d.csSnippets[id] && d.csSnippets[id].at, d.tombstones.csSnippets[id]);
      delete d.csSnippets[id];
      save(d);
    },

    reset: function () { save(fresh()); }
  };

  N.progress = P;
})(window.NERDLYY = window.NERDLYY || {});
