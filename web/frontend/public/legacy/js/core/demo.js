/* Nerdlyy — demo mode (v5).
   ─────────────────────────────────────────────────────────────────────────
   A judge or first-time visitor should never evaluate an empty product.
   "Try the demo" seeds THIS browser with a realistic amount of local
   progress (lessons read, labs done, challenges solved, XP with a 7-day
   streak, quiz history) so every dashboard, badge and progress chip looks
   alive immediately. It is honest:

     • the pill in the corner always says "Demo mode — sample progress"
     • the leaderboard shows the demo roster under an explicit demo banner
     • signing in wipes the demo data BEFORE any cloud sync, so demo rows
       can never pollute a real account (the wipe is called by cloud.js)
     • Reset removes everything with one tap.

   Pure helpers (date spreading, roster) are exported for node tests. */
(function (N) {
  'use strict';
  if (window.__nerdlyyDemoLoaded) return;
  window.__nerdlyyDemoLoaded = true;

  var FLAG = 'nerdlyy-demo';
  var KEY = 'nerdlyy-progress-v1';

  function active() {
    try { return localStorage.getItem(FLAG) === '1'; } catch (e) { return false; }
  }

  function dayKey(offsetDays) {
    var t = new Date(); t.setDate(t.getDate() - (offsetDays || 0));
    return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
  }
  function ts(offsetDays, hour) {
    var t = new Date(); t.setDate(t.getDate() - (offsetDays || 0));
    t.setHours(hour || 16, (hour % 13) * 7, 0, 0);
    return t.getTime();
  }

  /* ---------- the demo roster (leaderboard uses it when no cloud exists) ----------
     v5: demo personas are ALWAYS "Bot-N" — never human-looking names, so a
     visitor can never mistake a demo board for real students. */
  var ROSTER = [
    { name: 'Bot-1',  csXp: 1460, physicsXp: 830, lessons: 22, challenges: 61, labs: 14, streak: 21 },
    { name: 'Bot-2',  csXp: 1245, physicsXp: 990, lessons: 19, challenges: 52, labs: 18, streak: 17 },
    { name: 'Bot-3',  csXp: 1102, physicsXp: 640, lessons: 17, challenges: 47, labs: 9,  streak: 12 },
    { name: 'Bot-4',  csXp: 970,  physicsXp: 415, lessons: 15, challenges: 40, labs: 6,  streak: 9 },
    { name: 'Bot-5',  csXp: 845,  physicsXp: 720, lessons: 13, challenges: 36, labs: 11, streak: 15 },
    { name: 'Bot-6',  csXp: 690,  physicsXp: 300, lessons: 11, challenges: 29, labs: 5,  streak: 6 },
    { name: 'Bot-7',  csXp: 560,  physicsXp: 860, lessons: 9,  challenges: 24, labs: 15, streak: 11 },
    { name: 'Bot-8',  csXp: 470,  physicsXp: 210, lessons: 8,  challenges: 19, labs: 3,  streak: 4 },
    { name: 'Bot-9',  csXp: 385,  physicsXp: 520, lessons: 7,  challenges: 15, labs: 8,  streak: 8 },
    { name: 'Bot-10', csXp: 290,  physicsXp: 180, lessons: 5,  challenges: 12, labs: 2,  streak: 3 },
    { name: 'Bot-11', csXp: 210,  physicsXp: 340, lessons: 4,  challenges: 9,  labs: 5,  streak: 5 },
    { name: 'Bot-12', csXp: 130,  physicsXp: 120, lessons: 3,  challenges: 6,  labs: 1,  streak: 2 }
  ];

  /* ---------- seeding (uses only data registries present on the page) ---------- */

  function seed() {
    var d;
    try { d = JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch (e) { d = {}; }
    d.topicsRead = d.topicsRead || {};
    d.topicsVisited = d.topicsVisited || {};
    d.labsCompleted = d.labsCompleted || {};
    d.csTopicsRead = d.csTopicsRead || {};
    d.csChallenges = d.csChallenges || {};
    d.streak = d.streak || { current: 0, best: 0, lastDay: '' };
    var D = N.data || {}, C = N.csData || {}, CH = (N.csChallenges && N.csChallenges.all) || [];

    /* Physics: first 8 topics read, 4 labs done */
    var topics = Object.keys(D.TOPICS || {}).slice(0, 8);
    topics.forEach(function (id, i) {
      d.topicsRead[id] = ts(13 - i, 15 + (i % 5));
      d.topicsVisited[id] = d.topicsRead[id] - 600000;
    });
    topics.slice(0, 4).forEach(function (id, i) {
      var exp = ((D.TOPICS[id] || {}).experiments || [])[0];
      if (exp) d.labsCompleted[exp] = ts(11 - i * 2, 17);
    });

    /* CS: 6 lessons read, 10 challenges solved (incl. the whole starter tier) */
    var csTopics = Object.keys(C.TOPICS || {}).slice(0, 6);
    csTopics.forEach(function (id, i) { d.csTopicsRead[id] = ts(12 - i, 18); });
    var solved = CH.filter(function (c) { return (c.difficulty || '') === 'starter' || (c.difficulty || '') === 'very easy'; })
      .concat(CH.filter(function (c) { return (c.difficulty || '') !== 'starter' && (c.difficulty || '') !== 'very easy'; }));
    solved.slice(0, 10).forEach(function (c, i) {
      var diff = c.difficulty || 'easy';
      var xp = diff === 'brutal' || diff === 'extreme' ? 45 : diff === 'hard' ? 30 : diff === 'medium' ? 20 : 10;
      d.csChallenges[c.id] = { solved: true, attempts: 1 + (i % 3), at: ts(10 - i, 16 + (i % 4)), difficulty: diff };
      d.xpLog = d.xpLog || [];
      d.xpLog.push({ n: xp, reason: 'Challenge solved: ' + (c.title || c.id), at: ts(10 - i, 16 + (i % 4)) });
    });

    /* lessons XP + lab XP + daily bonuses across 7 active days */
    d.xpLog = d.xpLog || [];
    csTopics.forEach(function (id, i) { d.xpLog.push({ n: 15, reason: 'CS lesson read', at: ts(12 - i, 18) }); });
    topics.slice(0, 4).forEach(function (id, i) { d.xpLog.push({ n: 12, reason: 'Lab completed', at: ts(11 - i * 2, 17) }); });
    for (var k = 0; k < 7; k++) d.xpLog.push({ n: 10, reason: 'Daily study bonus', at: ts(k, 16) });
    d.xpLog.push({ n: 25, reason: 'Arena victory', at: ts(2, 19) });
    d.xpLog.push({ n: 8, reason: 'Quiz complete', at: ts(5, 20) });
    d.xpLog.sort(function (a, b) { return a.at - b.at; });

    /* streak: active today + the 6 days before */
    d.activity = d.activity || {};
    for (var j = 0; j < 7; j++) d.activity[dayKey(j)] = 3 + (j % 4);
    d.streak = { current: 7, best: 12, lastDay: dayKey(0) };

    /* quiz history (a couple of attempts, honest scores) */
    d.quizHistory = d.quizHistory || [];
    if (D.TOPICS && topics[0]) d.quizHistory.push({ lab: topics[0], score: 4, total: 5, at: ts(9, 15) });
    if (D.TOPICS && topics[1]) d.quizHistory.push({ lab: topics[1], score: 3, total: 5, at: ts(6, 15) });
    d.csQuizHistory = d.csQuizHistory || [];
    if (csTopics[0]) d.csQuizHistory.push({ quiz: csTopics[0], score: 4, total: 5, at: ts(7, 18) });

    /* recompute xp total from the log */
    d.xp = (d.xpLog || []).reduce(function (n, e) { return n + (e.n || 0); }, 0);

    try {
      localStorage.setItem(KEY, JSON.stringify(d));
      localStorage.setItem(FLAG, '1');
    } catch (e) { return false; }
    return true;
  }

  function reset(hard) {
    try {
      localStorage.removeItem(KEY);
      localStorage.removeItem(FLAG);
    } catch (e) { /* private mode */ }
    if (hard !== false && typeof location !== 'undefined') location.reload();
  }
  /* silent wipe used by cloud.js the moment a real sign-in happens */
  function wipeLocal() {
    try {
      localStorage.removeItem(KEY);
      localStorage.removeItem(FLAG);
    } catch (e) { /* private mode */ }
  }

  /* ---------- corner pill ---------- */
  function renderPill() {
    if (!active() || document.getElementById('demo-pill')) return;
    var pill = document.createElement('div');
    pill.className = 'demo-pill';
    pill.id = 'demo-pill';
    pill.setAttribute('role', 'status');
    pill.innerHTML = '<span class="demo-dot" aria-hidden="true"></span>' +
      '<span><strong>Demo mode</strong> — sample progress on this device. Nothing here is a real account.</span>' +
      '<button type="button" class="demo-reset">Reset</button>';
    pill.querySelector('.demo-reset').addEventListener('click', function () { reset(true); });
    document.body.appendChild(pill);
  }

  function bindStartButtons() {
    document.querySelectorAll('[data-demo-start]').forEach(function (b) {
      if (b.__demoBound) return;
      b.__demoBound = true;
      b.addEventListener('click', function (e) {
        e.preventDefault();
        start();
      });
    });
  }

  function start() {
    /* never seed on top of a signed-in account's real progress */
    if (N.auth && N.auth.isConfigured && N.auth.isConfigured()) {
      var s = N.auth.state();
      if (s.ready && s.user) {
        if (N.utils && N.utils.toast) N.utils.toast('You are signed in — demo mode is only for signed-out visitors.', 'warn');
        return;
      }
    }
    if (seed()) {
      if (N.utils && N.utils.toast) N.utils.toast('Demo loaded — explore a populated Nerdlyy.', 'ok');
      setTimeout(function () { location.assign('physics.html'); }, 450);
    }
  }

  function boot() {
    renderPill();
    bindStartButtons();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  N.demo = {
    active: active,
    start: start,
    reset: reset,
    wipeLocal: wipeLocal,
    roster: function () { return ROSTER.map(function (r) { return Object.assign({}, r); }); },
    _seed: seed,
    _dayKey: dayKey
  };
})(window.NERDLYY = window.NERDLYY || {});
