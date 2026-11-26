/* Nerdlyy — Database setup page (v5).
   Live-checks which cloud tables exist on the configured Supabase project and
   hands the owner a single idempotent SQL script (supabase/setup-full.sql) to
   create everything that is missing. Read-only: the page itself NEVER writes.

   This exists because a fresh Supabase project starts empty; until the
   migration SQL has been run, features fail with PostgREST's
   "Could not find the table 'public.classes' in the schema cache" — classes,
   feedback, ai_usage, arena XP and the leaderboard all come alive the moment
   the script has run. */
(function (N) {
  'use strict';

  var U = N.utils;

  /* table → what breaks without it (shown next to the status) */
  var CHECKS = [
    ['profiles',          'sign-in profiles & XP'],
    ['lesson_progress',   'cloud lesson sync'],
    ['site_settings',     'announcement banner'],
    ['xp_ledger',         'XP leaderboard & arena payouts'],
    ['arena_rooms',       'Arena public rooms'],
    ['ai_usage',          'AI Teacher daily quota'],
    ['feedback',          'bug / idea inbox'],
    ['classes',           'creating a class'],
    ['class_members',     'joining a class'],
    ['class_progress',    'teacher progress board']
  ];

  function client() {
    try { return (N.auth && N.auth._client && N.auth._client()) || null; } catch (e) { return null; }
  }
  function projectRef() {
    try {
      var m = String(window.NERDLYY_ENV && window.NERDLYY_ENV.SUPABASE_URL || '').match(/https:\/\/([a-z0-9]+)\.supabase\.co/i);
      return m ? m[1] : '';
    } catch (e) { return ''; }
  }

  /* PostgREST/Postgres signals for "this table does not exist (yet)". */
  function isMissingSchema(err) {
    var s = String((err && (err.message || err.details || err.hint)) || err || '');
    return /schema cache|does not exist|42P01|PGRST20[25]|relation .* does not exist/i.test(s);
  }

  function checkTable(c, name) {
    return c.from(name).select('*').limit(1).then(function (res) {
      if (res && res.error) return { ok: false, missing: isMissingSchema(res.error), err: res.error };
      return { ok: true };
    });
  }

  function renderStatus(rows, pending) {
    var box = document.getElementById('su-status');
    if (!box) return;
    var missing = rows.filter(function (r) { return r.state === 'missing'; }).length;
    var html = rows.map(function (r) {
      var ic = r.state === 'ok' ? '✓' : r.state === 'missing' ? '✗' : '…';
      var what = r.state === 'missing' ? '<span class="su-what">needs setup — ' + r.what + '</span>'
        : r.state === 'ok' ? '<span class="su-what">live</span>'
        : '<span class="su-what">checking…</span>';
      return '<div class="su-row ' + r.state + '"><span class="su-ic">' + ic + '</span>' +
             '<span class="su-name">public.' + U.esc(r.name) + '</span>' + what + '</div>';
    }).join('');
    if (!pending && rows.length) {
      html += missing
        ? '<p class="su-summary" style="color:#C43D1E">' + missing + ' table' + (missing === 1 ? '' : 's') +
          ' missing → run the SQL in step 2, then Re-check.</p>'
        : '<p class="su-summary" style="color:#0F7A4A">Everything is live — Nerdlyy cloud is fully set up.</p>';
    }
    box.innerHTML = html;
  }

  function runChecks() {
    var box = document.getElementById('su-status');
    var c = client();
    if (!c) {
      if (box) box.innerHTML = '<div class="note note-warn"><p style="margin:0">No Supabase project is configured for this deployment ' +
        '(<code>js/config.js</code> is empty) — the site works fully offline, but cloud features need a project. ' +
        'See <code>docs/SUPABASE-SETUP.md</code>.</p></div>';
      return;
    }
    var rows = CHECKS.map(function (x) { return { name: x[0], what: x[1], state: 'checking' }; });
    renderStatus(rows, true);
    var pending = rows.length;
    rows.forEach(function (row, i) {
      checkTable(c, row.name).then(function (r) {
        rows[i].state = r.ok ? 'ok' : (r.missing ? 'missing' : 'ok'); /* unknown errors: table answered → assume live */
        if (!r.ok && !r.missing) rows[i].state = 'ok';
      }).catch(function () { rows[i].state = 'missing'; })
        .then(function () { pending--; renderStatus(rows, pending > 0); });
    });
  }

  /* ---------- SQL loading / copying ---------- */
  var sqlCache = null;
  function loadSql() {
    if (sqlCache) return Promise.resolve(sqlCache);
    return fetch('supabase/setup-full.sql', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.text();
    }).then(function (t) { sqlCache = t; return t; });
  }
  function loadSeed() {
    return fetch('supabase/migrations/20260101000003_seed_curriculum.sql', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.text();
    });
  }
  function copyText(text, okMsg) {
    function done(ok2) {
      if (N.utils && N.utils.toast) N.utils.toast(ok2 ? okMsg : 'Could not copy automatically — use "View the SQL" and copy manually.', ok2 ? 'ok' : 'warn');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
    } else {
      var ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      var ok2 = false;
      try { ok2 = document.execCommand('copy'); } catch (e) { ok2 = false; }
      ta.remove(); done(ok2);
    }
  }
  function preview(text, meta) {
    var pre = document.getElementById('su-preview');
    var m = document.getElementById('su-preview-meta');
    if (pre) pre.textContent = text;
    if (m) m.textContent = meta || '';
  }

  function boot() {
    runChecks();
    var re = document.getElementById('su-recheck');
    if (re) re.addEventListener('click', function () { sqlCache = null; runChecks(); loadSql().then(function (t) { preview(t, t.split('\n').length + ' lines · ' + (t.length / 1024).toFixed(0) + ' KB'); }).catch(function () { /* offline */ }); });

    var ref = projectRef();
    var sqlBtn = document.getElementById('su-open-sql');
    if (sqlBtn) {
      if (ref) sqlBtn.addEventListener('click', function () { window.open('https://supabase.com/dashboard/project/' + ref + '/sql/new', '_blank', 'noopener'); });
      else { sqlBtn.disabled = true; sqlBtn.title = 'No Supabase URL configured in js/config.js'; }
    }

    var cp = document.getElementById('su-copy');
    if (cp) cp.addEventListener('click', function () {
      cp.disabled = true; cp.textContent = 'Loading…';
      loadSql().then(function (t) {
        cp.disabled = false; cp.textContent = '⧉ Copy the full setup SQL';
        copyText(t, 'Setup SQL copied — paste it into the Supabase SQL editor and press Run.');
        preview(t, t.split('\n').length + ' lines · ' + (t.length / 1024).toFixed(0) + ' KB');
      }).catch(function () {
        cp.disabled = false; cp.textContent = '⧉ Copy the full setup SQL';
        if (N.utils && N.utils.toast) N.utils.toast('Could not load supabase/setup-full.sql — make sure it was uploaded with the site, then retry.', 'warn');
      });
    });

    var seedBtn = document.getElementById('su-copy-seed');
    if (seedBtn) seedBtn.addEventListener('click', function () {
      seedBtn.disabled = true;
      loadSeed().then(function (t) {
        seedBtn.disabled = false;
        copyText(t, 'Curriculum seed copied — run it AFTER the setup SQL (optional).');
      }).catch(function () {
        seedBtn.disabled = false;
        if (N.utils && N.utils.toast) N.utils.toast('Seed file not found in this deployment (it is optional).', 'warn');
      });
    });

    var view = document.getElementById('su-view');
    if (view) view.addEventListener('click', function () {
      loadSql().then(function (t) { preview(t, t.split('\n').length + ' lines · ' + (t.length / 1024).toFixed(0) + ' KB'); })
        .catch(function () { if (N.utils && N.utils.toast) N.utils.toast('Could not load supabase/setup-full.sql.', 'warn'); });
    });

    /* prime the preview */
    loadSql().then(function (t) { preview(t, t.split('\n').length + ' lines · ' + (t.length / 1024).toFixed(0) + ' KB'); }).catch(function () {
      var pre = document.getElementById('su-preview');
      if (pre) pre.textContent = 'supabase/setup-full.sql not found on this deployment — re-upload the supabase/ folder with the site.';
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* export the honest error classifier for classroom/feedback reuse */
  N.setupDb = { isMissingSchema: isMissingSchema, runChecks: runChecks };
})(window.NERDLYY = window.NERDLYY || {});
