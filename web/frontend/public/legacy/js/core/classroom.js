/* Nerdlyy — Class mode core (v5, the teacher/classroom layer).
   ─────────────────────────────────────────────────────────────────────────
   A teacher creates a class, gets a 6-character code (the same unambiguous
   alphabet as Arena room codes — no 0/O, 1/I/L confusion), and students join
   with that code. Students then push a SUMMARY of their progress to the
   class board; the teacher dashboard shows counts only.

   PRIVACY CONTRACT (enforced by RLS in migration 20260101000008):
     • a student can ever write ONLY their own summary row, and only for a
       class they actually joined
     • the teacher can ever read ONLY the boards of classes they own
     • summaries are counters + weak-topic NAMES — never code, notes, quiz
       answers or any content the student produced

   Pure helpers (snapshot building, weak-topic extraction, CSV) are exported
   for node tests; every network call is defensive — class mode degrades to
   an honest "needs sign-in / needs cloud" state and never blocks the site. */
(function (N) {
  'use strict';

  var CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   /* no I L O 0 1 */
  var MEMBERSHIP_KEY = 'nerdlyy-classes';
  var PUSH_DEBOUNCE_MS = 90 * 1000;   /* at most one summary push per 90 s */

  /* ---------- tiny helpers ---------- */

  function genCode(rand) {
    var r = rand || Math.random;
    var out = '';
    for (var i = 0; i < 6; i++) out += CODE_ALPHABET[Math.floor(r() * CODE_ALPHABET.length)];
    return out;
  }
  function normCode(s) {
    return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  }
  function client() {
    try { return (N.auth && N.auth._client && N.auth._client()) || null; }
    catch (e) { return null; }
  }
  function userId() {
    try { var s = N.auth && N.auth.state && N.auth.state(); return (s && s.ready && s.user && s.user.id) || null; }
    catch (e) { return null; }
  }
  function displayName() {
    try {
      var s = N.auth && N.auth.state && N.auth.state();
      if (!s || !s.user) return 'Student';
      var p = s.profile || {};
      return p.display_name || String(s.user.email || 'Student').split('@')[0];
    } catch (e) { return 'Student'; }
  }

  function readMemberships() {
    try { return JSON.parse(localStorage.getItem(MEMBERSHIP_KEY) || '[]') || []; }
    catch (e) { return []; }
  }
  function writeMemberships(list) {
    try { localStorage.setItem(MEMBERSHIP_KEY, JSON.stringify(list || [])); } catch (e) { /* private mode */ }
  }

  /* ---------- pure: snapshot building (unit-tested) ---------- */

  var CS_XP_RE = /challenge|arena|cs lesson/i;

  function splitXp(doc) {
    var cs = 0;
    (doc && doc.xpLog || []).forEach(function (e) {
      if (CS_XP_RE.test(e.reason || '')) cs += (e.n || 0);
    });
    var total = (doc && doc.xp) || 0;
    return { cs: cs, physics: Math.max(0, total - cs) };
  }

  function weakTopicsFrom(quizHistory, csQuizHistory, topics, csTopics, max) {
    max = max || 3;
    var stats = {};   /* id -> {name, score, total} */
    function add(id, score, total, isCs) {
      if (!id || !total) return;
      var meta = (isCs ? csTopics : topics)[id] || {};
      var name = meta.name || meta.title || id;
      var s = stats[id] = stats[id] || { name: name, score: 0, total: 0 };
      s.score += (score || 0); s.total += (total || 0);
    }
    (quizHistory || []).forEach(function (q) { add(q.lab || q.quiz, q.score, q.total, false); });
    (csQuizHistory || []).forEach(function (q) { add(q.quiz || q.lab, q.score, q.total, true); });
    return Object.keys(stats)
      .filter(function (id) { var s = stats[id]; return s.total >= 2 && (s.score / s.total) < 0.6; })
      .sort(function (a, b) { return (stats[a].score / stats[a].total) - (stats[b].score / stats[b].total); })
      .slice(0, max)
      .map(function (id) { return stats[id].name; });
  }

  function snapshotFromProgress(doc, extras) {
    doc = doc || {};
    extras = extras || {};
    var xp = splitXp(doc);
    var solved = Object.keys(doc.csChallenges || {}).filter(function (id) {
      return (doc.csChallenges[id] || {}).solved;
    }).length;
    var weak = weakTopicsFrom(doc.quizHistory, doc.csQuizHistory, extras.topics || {}, extras.csTopics || {});
    var streak = 0;
    try { var g = N.progress && N.progress.gamification && N.progress.gamification(); streak = (g && g.streak && g.streak.current) || 0; }
    catch (e) { /* no gamification on this page */ }
    return {
      display_name: extras.name || displayName(),
      physics_xp: xp.physics,
      cs_xp: xp.cs,
      lessons_read: Object.keys(doc.topicsRead || {}).length,
      challenges_solved: solved,
      labs_done: Object.keys(doc.labsCompleted || {}).length,
      streak: streak,
      weak_topics: weak
    };
  }

  /* ---------- network operations (all defensive) ---------- */

  function createClass(name, subject) {
    var c = client(), u = userId();
    if (!c || !u) return Promise.reject(new Error('Sign in to create a class.'));
    var clean = String(name || '').trim().slice(0, 80);
    if (!clean) return Promise.reject(new Error('Give the class a name first.'));
    var attempt = 0;
    function insert() {
      attempt++;
      var code = genCode();
      return c.from('classes').insert({ code: code, name: clean, subject: subject === 'computer' ? 'computer' : 'physics', teacher_id: u })
        .select('id, code, name, subject, teacher_id, created_at').single()
        .then(function (res) {
          if (res && res.error && /duplicate|unique/i.test(res.error.message || '') && attempt < 5) return insert();
          if (res && res.error) throw res.error;
          return res.data;
        });
    }
    return insert();
  }

  function joinByCode(code) {
    var c = client();
    if (!c) return Promise.reject(new Error('Sign in to join a class.'));
    var v = normCode(code);
    if (!/^[A-Z0-9]{6}$/.test(v)) return Promise.reject(new Error('Class codes are exactly 6 letters/digits.'));
    return c.rpc('class_join', { p_code: v }).then(function (res) {
      if (res && res.error) throw new Error(studentSafe(res.error));
      var row = res && res.data && res.data[0];
      if (!row) throw new Error('No class found for code ' + v + '.');
      var list = readMemberships().filter(function (m) { return m.class_id !== row.class_id; });
      list.unshift({ class_id: row.class_id, code: row.code, name: row.name, subject: row.subject, at: Date.now() });
      writeMemberships(list);
      return row;
    });
  }

  function leaveClass(classId) {
    var c = client(), u = userId();
    if (!c || !u) return Promise.resolve(false);
    return c.from('class_members').delete().eq('class_id', classId).eq('user_id', u)
      .then(function (res) {
        if (res && res.error) return false;
        writeMemberships(readMemberships().filter(function (m) { return m.class_id !== classId; }));
        return true;
      });
  }

  /* Students: fetch live memberships (source of truth) + keep local mirror. */
  function myMemberships() {
    var c = client(), u = userId();
    if (!c || !u) return Promise.resolve([]);
    return c.from('class_members').select('class_id, joined_at, classes!inner(code, name, subject, teacher_id)')
      .eq('user_id', u)
      .then(function (res) {
        if (res && res.error) {
          /* classes embed may fail on older schema — fall back to the mirror */
          return readMemberships();
        }
        var rows = (res.data || []).map(function (r) {
          var cls = (r && r.classes) || {};
          return { class_id: r.class_id, code: cls.code, name: cls.name, subject: cls.subject, teacher_id: cls.teacher_id, at: r.joined_at };
        });
        if (rows.length) writeMemberships(rows);
        return rows;
      });
  }

  function teacherClasses() {
    var c = client(), u = userId();
    if (!c || !u) return Promise.resolve([]);
    return c.from('classes').select('id, code, name, subject, created_at')
      .eq('teacher_id', u).order('created_at', { ascending: false })
      .then(function (res) { return (res && !res.error && res.data) || []; });
  }

  /* Teacher: roster = members merged with their latest summary rows. */
  function roster(classId) {
    var c = client();
    if (!c) return Promise.reject(new Error('Cloud not configured.'));
    return Promise.all([
      c.from('class_members').select('user_id, joined_at').eq('class_id', classId),
      c.from('class_progress').select('user_id, display_name, physics_xp, cs_xp, lessons_read, challenges_solved, labs_done, streak, weak_topics, updated_at').eq('class_id', classId)
    ]).then(function (results) {
      if (results[0] && results[0].error) throw results[0].error;
      if (results[1] && results[1].error) throw results[1].error;
      var byUser = {};
      ((results[1] && results[1].data) || []).forEach(function (p) { byUser[p.user_id] = p; });
      return ((results[0] && results[0].data) || []).map(function (m) {
        var p = byUser[m.user_id] || {};
        return {
          user_id: m.user_id,
          joined_at: m.joined_at,
          display_name: p.display_name || 'Student',
          physics_xp: p.physics_xp || 0,
          cs_xp: p.cs_xp || 0,
          lessons_read: p.lessons_read || 0,
          challenges_solved: p.challenges_solved || 0,
          labs_done: p.labs_done || 0,
          streak: p.streak || 0,
          weak_topics: p.weak_topics || [],
          updated_at: p.updated_at || null
        };
      }).sort(function (a, b) {
        return (b.physics_xp + b.cs_xp) - (a.physics_xp + a.cs_xp) ||
          String(a.display_name).localeCompare(String(b.display_name));
      });
    });
  }

  function kick(classId, memberId) {
    var c = client();
    if (!c) return Promise.resolve(false);
    return c.from('class_members').delete().eq('class_id', classId).eq('user_id', memberId)
      .then(function (res) { return !(res && res.error); });
  }

  /* Student: push my summary to every class I belong to (throttled). */
  var lastPush = 0, pushTimer = null;
  function pushSnapshot(force) {
    var now = Date.now();
    if (!force && now - lastPush < PUSH_DEBOUNCE_MS) return Promise.resolve(false);
    var c = client(), u = userId();
    if (!c || !u) return Promise.resolve(false);
    lastPush = now;
    var memberships = readMemberships();
    if (!memberships.length) return myMemberships().then(function (list) {
      if (!list.length) return false;
      return pushRows(c, u, list);
    });
    return pushRows(c, u, memberships);
  }

  function pushRows(c, u, memberships) {
    var doc = (N.progress && N.progress.get) ? N.progress.get() : {};
    var snap = snapshotFromProgress(doc, {
      topics: (N.data && N.data.TOPICS) || {},
      csTopics: (N.csData && N.csData.TOPICS) || {}
    });
    return Promise.all(memberships.map(function (m) {
      return c.from('class_progress').upsert(Object.assign({ class_id: m.class_id, user_id: u }, snap));
    })).then(function (results) {
      return results.every(function (r) { return r && !r.error; });
    }).catch(function () { return false; });
  }

  function schedulePush() {
    if (pushTimer) return;
    pushTimer = setTimeout(function () { pushTimer = null; pushSnapshot(true); }, 4000);
  }

  /* Convert roster rows to downloadable CSV (teacher export). */
  function rosterCsv(rows) {
    var head = ['Name', 'Physics XP', 'CS XP', 'Lessons read', 'Challenges solved', 'Labs done', 'Streak', 'Weak topics', 'Last active'];
    var esc = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
    var lines = [head.map(function (h) { return esc(h); }).join(',')];
    (rows || []).forEach(function (r) {
      lines.push([r.display_name, r.physics_xp, r.cs_xp, r.lessons_read, r.challenges_solved, r.labs_done, r.streak,
        (r.weak_topics || []).join('; '),
        r.updated_at ? new Date(r.updated_at).toISOString() : 'never'].map(esc).join(','));
    });
    return lines.join('\r\n');
  }

  /* v5 — classify PostgREST “missing table / stale schema cache” errors
     (a fresh Supabase project starts empty until the setup SQL has run). */
  function isMissingSchema(err) {
    var s = String((err && (err.message || err.details || err.hint)) || err || '');
    return /schema cache|does not exist|42P01|PGRST20[25]|relation .* does not exist/i.test(s);
  }

  function studentSafe(err) {
    var msg = (err && (err.message || err.details || '')) || 'Something went wrong.';
    if (/duplicate|unique/i.test(msg)) return 'You have already joined this class.';
    if (/row-level security|permission/i.test(msg)) return 'You are not allowed to do that with this class.';
    if (isMissingSchema(err)) {
      return 'The Class database is not set up on this deployment yet (tables are missing — that is the “schema cache” error). ' +
        'Open setup-database.html, copy the one-click setup SQL into your Supabase SQL editor, run it once, then try again. ' +
        'It is safe, takes about ten seconds, and never deletes data.';
    }
    return msg.length > 160 ? 'Something went wrong — check the code and try again.' : msg;
  }

  /* ---------- boot: push a summary after cloud syncs + when progress changes ---------- */
  if (typeof document !== 'undefined') {
    var bootHooks = function () {
      if (N.cloud && N.cloud.onSync) N.cloud.onSync(function () { pushSnapshot(false); });
      if (N.progress && N.progress.onChange) N.progress.onChange(function () { schedulePush(); });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootHooks);
    else bootHooks();
  }

  N.classroom = {
    genCode: genCode,
    normCode: normCode,
    createClass: createClass,
    joinByCode: joinByCode,
    leaveClass: leaveClass,
    myMemberships: myMemberships,
    teacherClasses: teacherClasses,
    roster: roster,
    kick: kick,
    pushSnapshot: pushSnapshot,
    snapshotFromProgress: snapshotFromProgress,
    weakTopicsFrom: weakTopicsFrom,
    splitXp: splitXp,
    rosterCsv: rosterCsv,
    studentSafe: studentSafe,
    isMissingSchema: isMissingSchema,
    readMemberships: readMemberships
  };
})(window.NERDLYY = window.NERDLYY || {});
