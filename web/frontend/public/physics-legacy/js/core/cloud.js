/* Nerdlyy — cloud sync (offline-first).
   LocalStorage (N.progress) stays the source of truth while offline; this
   module mirrors personal data to Supabase for signed-in students:

     topicsRead/topicsVisited → lesson_progress      (owner-only, RLS)
     labsCompleted             → lab_progress         (owner-only, RLS)
     quizzes history           → quiz_attempts        (owner-only, RLS)
     predictions               → lab_predictions      (owner-only, RLS)
     saved (bookmarks)         → bookmarks            (owner-only, RLS)
     notes                     → notes                (owner-only, RLS)
     xpLog (XP awards)         → xp_ledger            (owner-only, RLS, v3.9)

   Computer Science reuses the same tables with a "cs:" id prefix so no
   extra migrations are needed:
     csTopicsRead              → lesson_progress (topic_id = "cs:<lesson>")
     csChallenges (solved)     → lab_progress    (lab_id    = "cs:<challenge>")
     csQuizHistory             → quiz_attempts   (lab_id    = "cs:<module>")
     csSnippets (codebase)     → notes           (topic_id  = "cs:snippet:<id>",
                                                  content   = JSON {n:name, c:code})

   XP ledger (v3.9): every XP award in N.progress.xpLog becomes one
   append-only xp_ledger row with a stable event_id (hash of timestamp +
   amount + reason), so retries and second devices can never double-count.
   The leaderboard Edge Function sums these per subject to rank the
   Physics / Computer / Global tabs by REAL XP (hybrid mode).

   Guarantees:
   • Every row sent carries user_id = the signed-in user from the auth
     session — never a value typed by UI code or read from storage.
   • The cloud is NEVER awaited by labs/lessons: all failures are swallowed
     and retried on the next change or sign-in.
   • Merging is last-write-wins per timestamp; bookmarks merge as a union. */
(function (N) {
  'use strict';

  var AUTH = N.auth;
  var client = null;
  var lastPushed = null;      // deep snapshot of the local doc at last successful push
  var pushTimer = null;
  var syncing = false;
  var lastSyncAt = null;      // epoch ms of the last successful full sync
  var syncListeners = [];
  var DEBOUNCE_MS = 2500;

  function getDoc() { return N.progress.get(); }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function emitSync() {
    for (var i = 0; i < syncListeners.length; i++) {
      try { syncListeners[i](N.cloud.status()); } catch (e) { /* ignore */ }
    }
  }

  function iso(ms) { return ms ? new Date(ms).toISOString() : null; }

  /* ---------- XP ledger (v3.9) ---------- */

  /* Stable idempotency key for an xpLog entry: djb2 over timestamp, amount
     and reason. Two devices replaying the same award produce the same id,
     and the (user_id, event_id) unique constraint dedupes the rest. */
  function xpEventId(entry) {
    var s = String(entry && entry.at || 0) + '|' + String(entry && entry.n || 0) + '|' + String(entry && entry.reason || '');
    var h = 5381;
    for (var i = 0; i < s.length; i++) { h = ((h << 5) + h + s.charCodeAt(i)) & 0xFFFFFFFF; }
    return 'xp' + (h >>> 0).toString(36) + '-' + String(entry && entry.at || 0).toString(36);
  }

  /* Which subject does an XP award belong to? The Arena and all "cs:"-world
     actions count as Computer Science; physics lessons, experiments, quizzes
     and the shared daily bonus count as Physics. */
  function xpSubject(reason) {
    var r = String(reason || '');
    if (r.indexOf('Challenge solved') === 0 || r.indexOf('CS lesson') === 0 || r.indexOf('Arena') === 0) return 'cs';
    return 'physics';
  }

  function xpRows(doc, rows, full) {
    (doc.xpLog || []).forEach(function (entry) {
      if (!entry || typeof entry !== 'object') return;
      var key = xpEventId(entry);
      if (!full && lastPushedXpKeys[key]) return;
      rows.xp.push({
        user_id: uid(),
        subject: xpSubject(entry.reason),
        amount: Math.round(Number(entry.n) || 0),
        reason: String(entry.reason || '').slice(0, 120),
        event_id: key,
        created_at: iso(entry.at || Date.now())
      });
    });
  }

  /* ---------- push (local → cloud) ---------- */

  function csRows(doc, prev, rows, full) {
    /* CS lesson read marks → lesson_progress with a "cs:" topic_id */
    Object.keys(doc.csTopicsRead || {}).forEach(function (id) {
      var at = doc.csTopicsRead[id], pAt = prev ? (prev.csTopicsRead || {})[id] : null;
      if (full || at !== pAt) {
        rows.lesson_progress.push({ user_id: uid(), topic_id: 'cs:' + id, visited_at: null, read_at: iso(at) });
      }
    });
    /* CS solved challenges → lab_progress with a "cs:" lab_id */
    Object.keys(doc.csChallenges || {}).forEach(function (id) {
      var rec = doc.csChallenges[id] || {};
      var prevRec = prev ? (prev.csChallenges || {})[id] : null;
      var changed = full || !prevRec ||
        !!rec.solved !== !!(prevRec && prevRec.solved) || (rec.at || 0) !== (prevRec.at || 0);
      if (changed && rec.solved) {
        rows.lab_progress.push({ user_id: uid(), lab_id: 'cs:' + id, completed_at: iso(rec.at || Date.now()) });
      }
    });
    /* CS quiz attempts → quiz_attempts (best score is merged back on pull
       by the existing quiz_attempts handler — the "cs:" key matches) */
    (doc.csQuizHistory || []).forEach(function (q) {
      var key = 'cs:' + q.quiz + '@' + q.at;
      if (full || !lastPushedCsAttempts[key]) {
        rows.attempts.push({ user_id: uid(), lab_id: 'cs:' + q.quiz, score: q.score, total: q.total, created_at: iso(q.at) });
        lastPushedCsAttempts[key] = true;
      }
    });
    /* CS snippets (codebase) → notes rows holding JSON {n, c} */
    Object.keys(doc.csSnippets || {}).forEach(function (id) {
      var s = doc.csSnippets[id];
      var payload = JSON.stringify({ n: s.name, c: s.code });
      var prevS = prev ? (prev.csSnippets || {})[id] : null;
      var prevPayload = prevS ? JSON.stringify({ n: prevS.name, c: prevS.code }) : null;
      if (full || payload !== prevPayload) {
        rows.notes.push({ user_id: uid(), topic_id: 'cs:snippet:' + id, content: payload, updated_at: iso(s.at || Date.now()) });
      }
    });
  }

  function diffRows(doc) {
    if (!lastPushed) return null; // null → full push (first sync)
    var rows = { lesson_progress: [], lab_progress: [], lab_predictions: [], notes: [], bookmarks: [], bookmarkDeletes: [], attempts: [], xp: [] };
    var prev = lastPushed;

    Object.keys(doc.topicsRead).concat(Object.keys(doc.topicsVisited)).forEach(function (id) {
      var read = doc.topicsRead[id] || null, visited = doc.topicsVisited[id] || null;
      var pRead = prev.topicsRead[id] || null, pVisited = prev.topicsVisited[id] || null;
      if (read !== pRead || visited !== pVisited) {
        rows.lesson_progress.push({ user_id: uid(), topic_id: id, visited_at: iso(visited), read_at: iso(read) });
      }
    });
    Object.keys(doc.labsCompleted).forEach(function (id) {
      if (doc.labsCompleted[id] !== prev.labsCompleted[id]) {
        rows.lab_progress.push({ user_id: uid(), lab_id: id, completed_at: iso(doc.labsCompleted[id]) });
      }
    });
    Object.keys(doc.predictions).forEach(function (id) {
      if (JSON.stringify(doc.predictions[id]) !== JSON.stringify(prev.predictions[id])) {
        rows.lab_predictions.push({ user_id: uid(), lab_id: id, entries: doc.predictions[id] });
      }
    });
    Object.keys(doc.notes || {}).forEach(function (id) {
      if ((doc.notes[id] || '') !== (prev.notes ? prev.notes[id] || '' : '')) {
        rows.notes.push({ user_id: uid(), topic_id: id, content: doc.notes[id] || '', updated_at: iso(Date.now()) });
      }
    });
    Object.keys(doc.saved).forEach(function (id) {
      if (!prev.saved[id]) rows.bookmarks.push({ user_id: uid(), topic_id: id, created_at: iso(doc.saved[id]) });
    });
    Object.keys(prev.saved).forEach(function (id) {
      if (!doc.saved[id]) rows.bookmarkDeletes.push(id);
    });
    (doc.quizHistory || []).forEach(function (a) {
      if (!lastPushedAttempts[a.lab + '@' + a.at]) rows.attempts.push({ user_id: uid(), lab_id: a.lab, score: a.score, total: a.total, created_at: iso(a.at) });
    });
    xpRows(doc, rows, false);
    csRows(doc, prev, rows, false);
    return rows;
  }

  var lastPushedAttempts = {}; // "lab@epochMs" → true
  var lastPushedCsAttempts = {}; // "cs:quiz@epochMs" → true
  var lastPushedXpKeys = {};   // xp event_id → true

  function snapshot(doc) {
    lastPushed = clone(doc);
    lastPushedAttempts = {};
    (doc.quizHistory || []).forEach(function (a) { lastPushedAttempts[a.lab + '@' + a.at] = true; });
    lastPushedCsAttempts = {};
    (doc.csQuizHistory || []).forEach(function (q) { lastPushedCsAttempts['cs:' + q.quiz + '@' + q.at] = true; });
    lastPushedXpKeys = {};
    (doc.xpLog || []).forEach(function (e) {
      if (e && typeof e === 'object') lastPushedXpKeys[xpEventId(e)] = true;
    });
  }

  function uid() {
    var u = AUTH.user();
    if (!u) throw new Error('signed out');
    return u.id; // from the auth session only
  }

  function push(force) {
    if (!AUTH.user() || !client) return Promise.resolve(false);
    if (syncing) return Promise.resolve(false);
    var doc = getDoc();
    var rows;
    try { rows = force ? fullRows(doc) : diffRows(doc); }
    catch (e) { return Promise.resolve(false); } // signed out mid-flight
    if (!rows) { // first push for this session
      rows = fullRows(doc);
    }
    var hasWork = rows.lesson_progress.length || rows.lab_progress.length || rows.lab_predictions.length ||
      rows.notes.length || rows.bookmarks.length || rows.bookmarkDeletes.length || rows.attempts.length ||
      rows.xp.length;
    if (!hasWork) { snapshot(doc); return Promise.resolve(true); }

    syncing = true;
    var CONFLICT_COLS = {
      lesson_progress: 'user_id,topic_id',
      lab_progress: 'user_id,lab_id',
      lab_predictions: 'user_id,lab_id',
      notes: 'user_id,topic_id',
      bookmarks: 'user_id,topic_id',
      /* v6.1: this key used to be "xp", which never matched the table name "xp_ledger",
         so onConflict was undefined and re-sending an XP event failed the whole batch. */
      xp_ledger: 'user_id,event_id'
    };
    var jobs = [];
    function upsert(table, payload, opts) {
      if (!payload.length) return;
      var o = { onConflict: CONFLICT_COLS[table] };
      if (opts && opts.ignoreDuplicates) o.ignoreDuplicates = true;
      jobs.push(client.from(table).upsert(payload, o));
    }
    upsert('lesson_progress', rows.lesson_progress);
    upsert('lab_progress', rows.lab_progress);
    upsert('lab_predictions', rows.lab_predictions);
    upsert('notes', rows.notes);
    upsert('bookmarks', rows.bookmarks);
    /* The XP ledger is append-only: "insert, and skip what is already there". */
    upsert('xp_ledger', rows.xp, { ignoreDuplicates: true });
    if (rows.attempts.length) {
      /* v6.1: the full push at every sign-in used to insert the whole quiz history again
         (no unique key), so attempts piled up. They are now written "insert, skip
         duplicates". That needs the unique index from migration 9; on a database that
         does not have it yet, fall back to the old plain insert. */
      jobs.push(
        client.from('quiz_attempts')
          .upsert(rows.attempts, { onConflict: 'user_id,lab_id,created_at', ignoreDuplicates: true })
          .then(function (r) {
            if (r && r.error && (r.error.code === '42P10' || /no unique or exclusion constraint/i.test(r.error.message || ''))) {
              return client.from('quiz_attempts').insert(rows.attempts);
            }
            return r;
          })
      );
    }
    rows.bookmarkDeletes.forEach(function (topicId) {
      jobs.push(client.from('bookmarks').delete().eq('user_id', uid()).eq('topic_id', topicId));
    });

    return Promise.all(jobs.map(function (j) { return j.then(function (r) { if (r && r.error) throw r.error; }); }))
      .then(function () { snapshot(doc); lastSyncAt = Date.now(); emitSync(); return true; })
      .catch(function () { return false; }) // stays pending; retried on next change
      .finally(function () { syncing = false; });
  }

  function fullRows(doc) {
    var rows = { lesson_progress: [], lab_progress: [], lab_predictions: [], notes: [], bookmarks: [], bookmarkDeletes: [], attempts: [], xp: [] };
    Object.keys(doc.topicsRead).concat(Object.keys(doc.topicsVisited)).forEach(function (id) {
      rows.lesson_progress.push({ user_id: uid(), topic_id: id, visited_at: iso(doc.topicsVisited[id]), read_at: iso(doc.topicsRead[id]) });
    });
    Object.keys(doc.labsCompleted).forEach(function (id) {
      rows.lab_progress.push({ user_id: uid(), lab_id: id, completed_at: iso(doc.labsCompleted[id]) });
    });
    Object.keys(doc.predictions).forEach(function (id) {
      rows.lab_predictions.push({ user_id: uid(), lab_id: id, entries: doc.predictions[id] });
    });
    Object.keys(doc.notes || {}).forEach(function (id) {
      rows.notes.push({ user_id: uid(), topic_id: id, content: doc.notes[id] || '', updated_at: iso(Date.now()) });
    });
    Object.keys(doc.saved).forEach(function (id) {
      rows.bookmarks.push({ user_id: uid(), topic_id: id, created_at: iso(doc.saved[id]) });
    });
    (doc.quizHistory || []).forEach(function (a) {
      rows.attempts.push({ user_id: uid(), lab_id: a.lab, score: a.score, total: a.total, created_at: iso(a.at) });
    });
    xpRows(doc, rows, true);
    csRows(doc, null, rows, true);
    return rows;
  }

  /* ---------- pull (cloud → local) + merge ---------- */

  function mergeRemote(remote) {
    var doc = getDoc();
    var changed = false;
    function stamp(ms) { return ms ? new Date(ms).getTime() : 0; }

    (remote.lesson_progress || []).forEach(function (r) {
      var id = r.topic_id;
      if (!id) return;
      if (id.indexOf('cs:') === 0) {
        /* CS lesson read mark */
        var csId = id.slice(3);
        var rCsRead = stamp(r.read_at);
        if (rCsRead && rCsRead > (doc.csTopicsRead[csId] || 0)) { doc.csTopicsRead[csId] = rCsRead; changed = true; }
        return;
      }
      var rRead = stamp(r.read_at), rVis = stamp(r.visited_at);
      if (rRead && rRead > (doc.topicsRead[id] || 0)) { doc.topicsRead[id] = rRead; changed = true; }
      if (rVis && rVis > (doc.topicsVisited[id] || 0)) { doc.topicsVisited[id] = rVis; changed = true; }
    });
    (remote.lab_progress || []).forEach(function (r) {
      var id = r.lab_id; if (!id) return;
      var rAt = stamp(r.completed_at);
      if (id.indexOf('cs:') === 0) {
        /* CS solved challenge (solved flag + timestamp only) */
        var csCid = id.slice(3);
        if (rAt && rAt > ((doc.csChallenges[csCid] || {}).at || 0)) {
          doc.csChallenges[csCid] = doc.csChallenges[csCid] || { solved: false, attempts: 0, at: 0, difficulty: '' };
          doc.csChallenges[csCid].solved = true;
          if (!doc.csChallenges[csCid].at) doc.csChallenges[csCid].at = rAt;
          changed = true;
        }
        return;
      }
      if (rAt && rAt > (doc.labsCompleted[id] || 0)) { doc.labsCompleted[id] = rAt; changed = true; }
    });
    (remote.lab_predictions || []).forEach(function (r) {
      var id = r.lab_id; if (!id || !Array.isArray(r.entries)) return;
      var localLast = (doc.predictions[id] || []).reduce(function (m, e) { return Math.max(m, e.at || 0); }, 0);
      var remoteLast = r.entries.reduce(function (m, e) { return Math.max(m, e.at || 0); }, 0);
      if (remoteLast > localLast) { doc.predictions[id] = r.entries; changed = true; }
    });
    (remote.notes || []).forEach(function (r) {
      var id = r.topic_id; if (!id) return;
      if (id.indexOf('cs:snippet:') === 0) {
        /* CS codebase snippet */
        var sid = id.slice('cs:snippet:'.length);
        var rAt2 = stamp(r.updated_at);
        var parsed = null;
        try { parsed = JSON.parse(r.content || '{}'); } catch (e) { parsed = null; }
        if (parsed && rAt2 > ((doc.csSnippets[sid] || {}).at || 0)) {
          doc.csSnippets[sid] = { name: String(parsed.n || 'Untitled').slice(0, 80), code: String(parsed.c || '').slice(0, 100000), at: rAt2 };
          changed = true;
        }
        return;
      }
      var rAt = stamp(r.updated_at);
      if (rAt >= (doc.noteStamps && doc.noteStamps[id] || 0) && (r.content || '') !== (doc.notes[id] || '')) {
        doc.notes = doc.notes || {};
        doc.notes[id] = r.content || '';
        doc.noteStamps = doc.noteStamps || {};
        doc.noteStamps[id] = rAt;
        changed = true;
      }
    });
    (remote.bookmarks || []).forEach(function (r) {
      var id = r.topic_id; if (!id) return;
      if (!doc.saved[id]) {
        doc.saved[id] = stamp(r.created_at) || Date.now();
        changed = true;
      }
    });
    /* Quiz attempts: restore best scores on a fresh device; history is kept server-side. */
    (remote.quiz_attempts || []).forEach(function (a) {
      var id = a.lab_id; if (!id) return;
      var prev = doc.quizzes[id];
      if (!prev || (a.score / (a.total || 1)) > (prev.score / (prev.total || 1))) {
        doc.quizzes[id] = { score: a.score, total: a.total, at: stamp(a.created_at) || Date.now() };
        changed = true;
      }
    });
    if (changed) N.progress.save(doc);
    return changed;
  }

  function pull() {
    if (!AUTH.user() || !client) return Promise.resolve(false);
    var u = uid();
    var jobs = {
      lesson_progress: client.from('lesson_progress').select('topic_id,visited_at,read_at').eq('user_id', u),
      lab_progress: client.from('lab_progress').select('lab_id,completed_at').eq('user_id', u),
      lab_predictions: client.from('lab_predictions').select('lab_id,entries').eq('user_id', u),
      notes: client.from('notes').select('topic_id,content,updated_at').eq('user_id', u),
      bookmarks: client.from('bookmarks').select('topic_id,created_at').eq('user_id', u),
      quiz_attempts: client.from('quiz_attempts').select('lab_id,score,total,created_at').eq('user_id', u).order('created_at', { ascending: false }).limit(500)
    };
    var keys = Object.keys(jobs);
    return Promise.all(keys.map(function (k) { return jobs[k]; })).then(function (results) {
      var remote = {};
      keys.forEach(function (k, i) {
        if (results[i] && results[i].error) throw results[i].error;
        remote[k] = (results[i] && results[i].data) || [];
      });
      mergeRemote(remote);
      lastSyncAt = Date.now();
      snapshot(getDoc());
      emitSync();
      return true;
    }).catch(function () { return false; });
  }

  /* ---------- lifecycle ---------- */

  function onSignedIn() {
    client = AUTH._client();
    /* v5 demo guard: if this browser was in demo mode, wipe the seeded
       progress BEFORE anything syncs — demo rows must never reach a real
       account. (cloud.js calls N.demo so ordering is explicit.) */
    if (N.demo && typeof N.demo.wipeLocal === 'function' && N.demo.active()) N.demo.wipeLocal();
    /* 1. push everything local (own device data), 2. pull + merge cloud, 3. push the merge result. */
    push(true).then(function () { return pull(); }).then(function () { push(true); });
  }

  function onSignedOut() {
    if (pushTimer) { clearTimeout(pushTimer); pushTimer = null; }
    lastPushed = null; lastPushedAttempts = {}; client = null;
    emitSync();
  }

  function schedulePush() {
    if (!AUTH.user() || !client) return;
    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = setTimeout(function () { pushTimer = null; push(false); }, DEBOUNCE_MS);
  }

  function init() {
    N.progress.onChange(function () {
      if (AUTH.user()) schedulePush();
    });
    AUTH.onChange(function (s) {
      if (s.ready && s.user && !client) onSignedIn();
      if (s.ready && !s.user && client) onSignedOut();
    });
    if (AUTH.isReady()) {
      var s = AUTH.state();
      if (s.user) onSignedIn();
    }
    /* Flush pending edits when the tab is hidden (mobile-friendly). */
    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'hidden' && AUTH.user() && !pushTimer) push(false);
        else if (document.visibilityState === 'hidden' && AUTH.user() && pushTimer) {
          clearTimeout(pushTimer); pushTimer = null; push(false);
        }
      });
    }
  }

  /* Delete every personal cloud row (profile page "erase cloud data"). */
  function wipeAccount() {
    if (!AUTH.user() || !client) return Promise.resolve(false);
    var u = uid();
    var tables = ['lesson_progress', 'lab_progress', 'lab_predictions', 'quiz_attempts', 'bookmarks', 'notes', 'xp_ledger'];
    return Promise.all(tables.map(function (t) {
      return client.from(t).delete().eq('user_id', u).then(function (r) { if (r && r.error) throw r.error; });
    })).then(function () { snapshot(getDoc()); lastSyncAt = null; emitSync(); return true; })
      .catch(function () { return false; });
  }

  N.cloud = {
    init: init,
    push: function () { return push(false); },
    pull: pull,
    wipeAccount: wipeAccount,
    onSync: function (fn) { if (typeof fn === 'function') syncListeners.push(fn); },
    status: function () {
      return { signedIn: !!AUTH.user(), lastSyncAt: lastSyncAt, syncing: syncing };
    }
  };

  /* auto-boot after auth (script order guarantees N.auth exists) */
  if (typeof document !== 'undefined') {
    var bootCloud = function () { init(); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootCloud);
    else bootCloud();
  }
})(window.NERDLYY = window.NERDLYY || {});
