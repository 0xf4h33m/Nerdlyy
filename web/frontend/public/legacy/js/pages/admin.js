/* Nerdlyy — admin dashboard controller.
   IMPORTANT: the client-side role check below is UX only. Every privileged
   operation is re-authorized server-side:
     • content reads/writes  → RLS policies (editor/admin only)
     • user listing/deletion → admin-users Edge Function (verifies JWT + role)
     • role assignment       → admin_set_role() SECURITY DEFINER function
     • audit reads           → RLS policy (admin only)
   Statistics are real database counts — never hard-coded. */
(function (N) {
  'use strict';
  var U = N.utils;
  var client = null;

  document.addEventListener('DOMContentLoaded', function () {
    var denied = document.getElementById('admin-denied');
    var loading = document.getElementById('admin-loading');
    var app = document.getElementById('admin-app');

    function show(which) {
      denied.hidden = which !== 'denied';
      loading.hidden = which !== 'load';
      app.hidden = which !== 'app';
    }

    function render(state) {
      if (!state.ready) { show('load'); return; }
      if (!N.auth.isConfigured()) { renderDenied('not-configured', state); show('denied'); return; }
      if (!state.user) { renderDenied('signed-out', state); show('denied'); return; }
      if (!state.isAdmin) { renderDenied('no-role', state); show('denied'); return; }
      client = N.auth._client();
      show('app');
      if (!app.dataset.booted) {
        app.dataset.booted = '1';
        bindTabs();
        loadOverview();
        loadContent();
        loadUsers(1, '');
        loadAudit();
        loadBlurbEditor();
        loadAnnouncement();
        bindAiMonitor();
      }
    }

    /* ---------- honest guard states with self-service instructions ---------- */
    function renderDenied(kind, authState) {
      var box = denied;
      if (kind === 'not-configured') {
        box.innerHTML =
          '<div class="note note-warn"><p><strong>Supabase is not configured on this deployment.</strong> ' +
          'Set the project URL and publishable key in <code>js/config.js</code> (see <code>docs/SUPABASE-SETUP.md</code>), ' +
          'then reload this page. Admin rights live in the <code>user_roles</code> table — never in this page.</p></div>' +
          '<div class="btn-row" style="margin-top:12px"><a class="btn btn-ghost" href="index.html">Back to Nerdlyy</a></div>';
        return;
      }
      var email = (authState && authState.user && authState.user.email) || '';
      var head, steps;
      if (kind === 'signed-out') {
        head = '<strong>Sign in first.</strong> Admin access is tied to your Google account: sign in, then the site owner '
          + 'grants the <em>admin</em> role from the Supabase dashboard (one trusted SQL command, audited).';
        steps = '<div class="btn-row"><button type="button" class="btn btn-primary" id="admin-signin">Sign in with Google</button>' +
          '<a class="btn btn-ghost" href="index.html">Back to Nerdlyy</a></div>';
      } else if (!email) {
        head = '<strong>This account is signed in, but its email address was not returned by the identity provider.</strong> ' +
          'Sign out and sign back in with Google. If the problem continues, ask the project owner to verify the account in Supabase.';
        steps = '<a class="btn btn-ghost" href="index.html">Back to Nerdlyy</a>';
      } else {
        var safeEmail = String(email).replace(/[<>&]/g, '');
        var sqlEmail = String(email).replace(/'/g, "''");
        head = '<strong>You are signed in as <code>' + safeEmail + '</code>, ' +
          'but this account does not have the <em>admin</em> role yet.</strong> Roles are granted server-side by the ' +
          'project owner with one SQL command in the Supabase dashboard (SQL Editor), then this page unlocks on reload.';
        steps =
          '<p style="margin:10px 0 6px"><strong>Bootstrap steps (owner only):</strong></p>' +
          '<ol class="small" style="margin:0 0 10px;padding-left:20px;display:grid;gap:4px">' +
          '<li>Open your Supabase project dashboard &rarr; <em>SQL Editor</em>.</li>' +
          '<li>Run the snippet below for <code>' + safeEmail + '</code>.</li>' +
          '<li>Reload this page — the dashboard appears.</li></ol>' +
          '<pre class="small" style="background:var(--panel-2);border:1px solid var(--line-soft);border-radius:8px;padding:12px;overflow:auto">-- Grant admin to the account you signed in with:\n' +
          'insert into public.user_roles (user_id, role)\n' +
          "select id, 'admin' from auth.users where email = '" + sqlEmail + "'\n" +
          'on conflict (user_id, role) do nothing;\n\n' +
          '-- Record the bootstrap in the audit trail:\n' +
          "insert into public.audit_log (actor, action, target, details)\n" +
          "select id, 'role.grant', id::text, '{\"role\":\"admin\",\"bootstrap\":true}'::jsonb\n" +
          "from auth.users where email = '" + sqlEmail + "';</pre>" +
          '<div class="btn-row"><button type="button" class="btn btn-primary" id="admin-recheck">I ran it — re-check now</button>' +
          '<a class="btn btn-ghost" href="docs/SUPABASE-SETUP.md">Full guide: docs/SUPABASE-SETUP.md §5.3</a></div>';
      }
      box.innerHTML =
        '<div class="note note-warn"><p>' + head + '</p></div>' +
        '<div class="panel" style="margin-top:12px"><div class="panel-body">' + steps + '</div></div>' +
        '<p class="tiny muted" style="margin-top:10px">There is no signup path that grants roles — every grant is written to the audit log.</p>';
      var si = document.getElementById('admin-signin');
      if (si) si.addEventListener('click', function () { N.auth.signInWithGoogle('admin.html'); });
      var rc = document.getElementById('admin-recheck');
      if (rc) rc.addEventListener('click', function () {
        rc.disabled = true; rc.textContent = 'Checking…';
        N.auth.refreshRoles ? N.auth.refreshRoles().then(function () { location.reload(); }) : location.reload();
      });
    }

    /* ---------- tabs ---------- */
    function bindTabs() {
      var links = U.$$('.subnav [data-tab]');
      links.forEach(function (a) {
        a.addEventListener('click', function (e) {
          e.preventDefault();
          links.forEach(function (x) { x.classList.toggle('active', x === a); });
          U.$$('.admin-tab').forEach(function (t) { t.hidden = t.id !== 'tab-' + a.dataset.tab; });
          /* lazy tabs — load on first open, refresh on every open */
          if (a.dataset.tab === 'feedback') loadFeedback();
        });
      });
      document.getElementById('audit-refresh').addEventListener('click', loadAudit);
      document.getElementById('feedback-refresh').addEventListener('click', loadFeedback);
    }

    /* ---------- v5 feedback inbox ---------- */
    function loadFeedback() {
      var tb = document.querySelector('#feedback-table tbody');
      var stats = document.getElementById('feedback-stats');
      if (!tb) return;
      client.from('feedback').select('*').order('created_at', { ascending: false }).limit(100)
        .then(function (res) {
          if (res && res.error) {
            tb.innerHTML = '<tr><td colspan="5" class="small muted">Could not load feedback (' +
              U.esc(res.error.message || 'error') + '). Apply migration 20260101000008_v4_social.sql first.</td></tr>';
            if (stats) stats.innerHTML = '';
            return;
          }
          var rows = res.data || [];
          var open = rows.filter(function (r) { return r.status === 'open'; }).length;
          if (stats) {
            stats.innerHTML =
              '<div class="stat"><b>' + rows.length + '</b><span>reports (latest 100)</span></div>' +
              '<div class="stat"><b>' + open + '</b><span>open</span></div>' +
              '<div class="stat"><b>' + rows.filter(function (r) { return r.kind === 'bug'; }).length + '</b><span>bugs</span></div>' +
              '<div class="stat"><b>' + rows.filter(function (r) { return r.kind === 'idea'; }).length + '</b><span>ideas</span></div>';
          }
          if (!rows.length) {
            tb.innerHTML = '<tr><td colspan="5" class="small muted">No reports yet — the Feedback button on every page feeds this inbox.</td></tr>';
            return;
          }
          tb.innerHTML = rows.map(function (r) {
            var when = r.created_at ? new Date(r.created_at) : null;
            var who = r.email
              ? U.esc(r.email)
              : (r.user_id ? '<span class="tiny muted">signed-in · ' + U.esc(String(r.user_id).slice(0, 8)) + '…</span>' : '<span class="tiny muted">anonymous</span>');
            return '<tr data-id="' + U.esc(r.id) + '">' +
              '<td class="small">' + (when ? when.toLocaleDateString() + '<div class="tiny muted">' + when.toLocaleTimeString() + '</div>' : '—') + '</td>' +
              '<td><span class="badge">' + U.esc(r.kind || 'other') + '</span></td>' +
              '<td class="small">' + U.esc(r.message || '') + '<div class="tiny muted">from ' + U.esc(r.page || '—') + '</div></td>' +
              '<td class="small">' + who + '</td>' +
              '<td><button type="button" class="btn btn-ghost btn-sm fb-toggle">' + (r.status === 'open' ? 'Mark closed' : 'Reopen') + '</button></td>' +
              '</tr>';
          }).join('');
          tb.querySelectorAll('.fb-toggle').forEach(function (b) {
            b.addEventListener('click', function () {
              var tr = b.closest('tr');
              var id = tr.getAttribute('data-id');
              var next = b.textContent.indexOf('closed') !== -1 ? 'closed' : 'open';
              client.from('feedback').update({ status: next }).eq('id', id).then(function (r2) {
                if (r2 && r2.error) { U.toast('Update failed — admins only.', 'warn'); return; }
                loadFeedback();
              });
            });
          });
        });
    }

    /* ---------- overview (real counts via head=true) ---------- */
    function count(table, filters) {
      var q = client.from(table).select('*', { count: 'exact', head: true });
      (filters || []).forEach(function (f) { q = q.eq(f[0], f[1]); });
      return q.then(function (r) { return r.error ? null : (r.count || 0); });
    }

    function loadOverview() {
      var stats = document.getElementById('admin-stats');
      stats.innerHTML = '<div class="stat"><div class="n">…</div><div class="l">loading</div></div>';
      /* CS content lives in the code bundle (js/data/cs-*), not the DB —
         counted from the loaded registries (real counts, never hard-coded). */
      var csLessons = 0, csChallenges = (N.csChallenges && N.csChallenges.count) || null;
      if (N.csData && N.csData.MODULES && N.csData.topicsByModule) {
        N.csData.MODULES.forEach(function (m) { csLessons += N.csData.topicsByModule(m.id).length; });
      }
      Promise.all([
        count('profiles'),
        count('topics'),
        count('topics', [['is_published', true]]),
        count('labs'),
        count('quiz_attempts'),
        count('bookmarks'),
        count('notes'),
        count('user_roles', [['role', 'admin']]),
        count('user_roles', [['role', 'editor']])
      ]).then(function (r) {
        var v = { profiles: r[0], topics: r[1], published: r[2], labs: r[3], attempts: r[4], bookmarks: r[5], notes: r[6], admins: r[7], editors: r[8] };
        stats.innerHTML =
          stat(v.profiles, 'Students') +
          stat(v.topics, 'Physics topics (DB)') +
          stat(v.published == null ? null : v.published + ' / ' + v.topics, 'Published') +
          stat(v.labs, 'Physics labs (DB)') +
          stat(csLessons || null, 'CS lessons (code)') +
          stat(csChallenges, 'CS challenges (code)') +
          stat(v.attempts, 'Quiz attempts') +
          stat(v.bookmarks, 'Bookmarks') +
          stat(v.notes, 'Notes') +
          stat(v.admins, 'Admins') +
          stat(v.editors, 'Editors');
        health(v, csLessons, csChallenges);
        loadActivityChart();
        fillCsContentNote();
      });
      function stat(n, label) {
        return '<div class="stat"><div class="n">' + (n == null ? '—' : n) + '</div><div class="l">' + label + '</div></div>';
      }
    }

    function health(v, csLessons, csChallenges) {
      var box = document.getElementById('admin-health');
      var env = window.NERDLYY_ENV || {};
      var aiBackend = env.SUPABASE_URL
        ? 'Supabase Edge Function ai-teacher (Groq)'
        : 'Legacy /api/ai-teacher serverless path (Groq)';
      var rows = [
        ['Project', (env.SUPABASE_URL || '').replace(/^https:\/\//, '').split('.')[0] || '—'],
        ['Physics topics in DB vs curriculum manifest', v.topics + ' / ' + Object.keys(N.data.TOPICS).length],
        ['Physics labs in DB vs curriculum manifest', v.labs + ' / ' + Object.keys(N.data.LABS).length],
        ['CS curriculum (code bundle)', (N.csData && N.csData.MODULES ? N.csData.MODULES.length : '—') + ' modules · ' + (csLessons || '—') + ' lessons'],
        ['CS challenges (code bundle)', csChallenges != null ? csChallenges + ' across six tiers (starter → brutal)' : '—'],
        ['AI backend', aiBackend],
        ['RLS', 'enabled on all tables by migration (see supabase/migrations)'],
        ['Session', 'signed in as admin via Google (PKCE)']
      ];
      box.innerHTML = '<div class="kv-grid">' + rows.map(function (r) {
        return '<div class="kv"><div class="k">' + r[0] + '</div><div class="v small" style="font-family:var(--font)">' + U.esc(String(r[1])) + '</div></div>';
      }).join('') + '</div>';
    }

    /* CS content note: the CS subject ships inside the code bundle, so there
       is no per-topic publication toggle like the physics DB. */
    function fillCsContentNote() {
      var note = document.getElementById('cs-content-note');
      if (!note || !N.csData) return;
      var csLessons = 0;
      N.csData.MODULES.forEach(function (m) { csLessons += N.csData.topicsByModule(m.id).length; });
      var csChallenges = (N.csChallenges && N.csChallenges.count) || 0;
      note.innerHTML = '<strong>Computer Science content is code-defined:</strong> ' +
        N.csData.MODULES.length + ' modules · ' + csLessons + ' lessons · ' + csChallenges +
        ' challenges (starter → brutal). It ships with the site bundle, so there are no publication toggles here — ' +
        'the table below lists the Physics <code>topics</code> table (the only DB-published content).';
    }

    /* ---------- content publication ---------- */
    function loadContent() {
      client.from('topics')
        .select('id,num,name,is_published,chapter_id,chapters:chapter_id(name,code)')
        .order('chapter_id').order('num')
        .then(function (res) {
          var tb = document.querySelector('#content-table tbody');
          if (res.error) {
            tb.innerHTML = '<tr><td colspan="3" class="small">Could not load topics: ' + U.esc(res.error.message) + '</td></tr>';
            return;
          }
          renderContentRows(res.data || []);
        });
      document.getElementById('content-search').addEventListener('input', function () { filterContent(this.value); });
    }

    var contentRows = [];
    function renderContentRows(rows) {
      contentRows = rows;
      filterContent(document.getElementById('content-search').value || '');
    }
    function filterContent(q) {
      q = (q || '').toLowerCase();
      var tb = document.querySelector('#content-table tbody');
      var rows = contentRows.filter(function (r) {
        return !q || (r.name + ' ' + r.num + ' ' + (r.chapters && r.chapters.name || '')).toLowerCase().indexOf(q) >= 0;
      });
      tb.innerHTML = rows.map(function (r) {
        return '<tr>' +
          '<td><strong>' + U.esc(r.name) + '</strong> <span class="tiny muted">' + U.esc(r.num) + '</span></td>' +
          '<td class="small">' + U.esc(r.chapters ? r.chapters.name : r.chapter_id) + '</td>' +
          '<td><button type="button" class="pub-toggle ' + (r.is_published ? 'is-on' : '') + '" data-topic="' + U.esc(r.id) + '" aria-pressed="' + (r.is_published ? 'true' : 'false') + '">' +
            '<span class="pub-knob"></span><span class="pub-label">' + (r.is_published ? 'Published' : 'Hidden') + '</span></button></td>' +
          '</tr>';
      }).join('') || '<tr><td colspan="3" class="small muted">No match.</td></tr>';
      tb.querySelectorAll('.pub-toggle').forEach(function (btn) {
        btn.addEventListener('click', function () { togglePublish(btn); });
      });
    }

    function togglePublish(btn) {
      var id = btn.dataset.topic;
      var row = contentRows.filter(function (r) { return r.id === id; })[0];
      if (!row) return;
      var next = !row.is_published;
      btn.disabled = true;
      client.from('topics').update({ is_published: next }).eq('id', id)
        .then(function (res) {
          btn.disabled = false;
          if (res.error) { U.toast('Update rejected: ' + res.error.message, 'warn'); return; }
          row.is_published = next;
          btn.classList.toggle('is-on', next);
          btn.setAttribute('aria-pressed', next ? 'true' : 'false');
          btn.querySelector('.pub-label').textContent = next ? 'Published' : 'Hidden';
          loadOverview();
          U.toast(next ? 'Topic published.' : 'Topic hidden from public listings.', 'ok');
        });
    }

    /* ---------- users & roles (server-authorized) ---------- */
    var page = 1, query = '';
    /* The full auth-users directory comes from the admin-users Edge Function
       when it is deployed. When it is not (or it rejects), we fall back to the
       profiles table through RLS (admins have a read-all policy) + user_roles
       — the same hardened admin_set_role() RPC is used for grants either way. */
    function loadUsers(p, q) {
      page = p || 1; query = q || '';
      var tb = document.querySelector('#users-table tbody');
      tb.innerHTML = '<tr><td colspan="4" class="small muted">Loading…</td></tr>';
      client.functions.invoke('admin-users', {
        body: { action: 'list', page: page, perPage: 20, query: query }
      }).then(function (res) {
        var d = res.data;
        if (d && d.ok) {
          setUsersMode('edge');
          renderUsers(d.users || []);
          document.getElementById('users-page-label').textContent =
            'Page ' + d.page + (d.total != null ? ' · ' + d.total + ' users' : '');
          return;
        }
        loadUsersFromProfiles();
      }).catch(function () {
        loadUsersFromProfiles();
      });
    }

    function setUsersMode(mode) {
      var note = document.getElementById('users-mode');
      if (!note) return;
      if (mode === 'edge') { note.hidden = true; return; }
      note.hidden = false;
      var p = note.querySelector('p') || note;
      p.textContent = 'Directory mode: the admin-users Edge Function is not reachable on this project, ' +
        'so this table lists every signed-in profile (with roles) straight from the database via RLS. ' +
        'Role grants and revocations work exactly the same. Deploy the Edge Function for complete auth-user management.';
    }

    var rolesMap = {};
    function loadUsersFromProfiles() {
      var perPage = 20;
      var from = (page - 1) * perPage;
      var req = client.from('profiles')
        .select('id,email,display_name,avatar_url', { count: 'exact' });
      if (query) req = req.or('email.ilike.%' + query.replace(/[,()]/g, '') + '%,display_name.ilike.%' + query.replace(/[,()]/g, '') + '%');
      Promise.all([
        req.range(from, from + perPage - 1),
        client.from('user_roles').select('user_id,role')
      ]).then(function (r) {
        var pr = r[0], rr = r[1];
        if (pr.error) {
          document.querySelector('#users-table tbody').innerHTML =
            '<tr><td colspan="4" class="small">Could not list users: ' + U.esc(pr.error.message) + '</td></tr>';
          return;
        }
        rolesMap = {};
        (rr.data || []).forEach(function (row) {
          (rolesMap[row.user_id] = rolesMap[row.user_id] || []).push(row.role);
        });
        var users = (pr.data || []).map(function (p) {
          return {
            id: p.id,
            email: p.email || '',
            display_name: p.display_name || '',
            avatar_url: p.avatar_url || null,
            roles: rolesMap[p.id] || []
          };
        });
        setUsersMode('profiles');
        renderUsers(users);
        document.getElementById('users-page-label').textContent =
          'Page ' + page + (pr.count != null ? ' · ' + pr.count + ' signed-in profiles' : '');
      });
    }

    function renderUsers(users) {
      var tb = document.querySelector('#users-table tbody');
      if (!users.length) { tb.innerHTML = '<tr><td colspan="4" class="small muted">No users found.</td></tr>'; return; }
      tb.innerHTML = users.map(function (u) {
        var roles = u.roles || [];
        var chips = ['admin', 'editor'].map(function (r) {
          var has = roles.indexOf(r) >= 0;
          return '<button type="button" class="role-chip ' + (has ? 'is-set' : '') + '" data-user="' + u.id + '" data-role="' + r + '" data-has="' + (has ? '1' : '0') + '">' +
            (has ? '✓ ' : '+ ') + r + '</button>';
        }).join(' ');
        var name = u.display_name || (u.email || '').split('@')[0] || 'user';
        var av = u.avatar_url
          ? '<img class="nav-avatar" src="' + U.esc(u.avatar_url) + '" alt="" width="24" height="24" referrerpolicy="no-referrer">'
          : '<span class="nav-avatar nav-avatar-fallback" style="width:24px;height:24px;font-size:12px">' + U.esc(name.charAt(0).toUpperCase()) + '</span>';
        return '<tr>' +
          '<td><div style="display:flex;align-items:center;gap:8px">' + av + '<span class="small">' + U.esc(name) + '</span></div></td>' +
          '<td class="small">' + U.esc(u.email || '') + '</td>' +
          '<td>' + (roles.length ? roles.map(function (r) { return '<span class="badge ' + (r === 'admin' ? 'badge-flag' : 'badge-info') + '">' + U.esc(r) + '</span>'; }).join(' ') : '<span class="tiny muted">student (default)</span>') + '</td>' +
          '<td><div class="btn-row" style="gap:6px">' + chips + '</div></td>' +
          '</tr>';
      }).join('');
      tb.querySelectorAll('.role-chip').forEach(function (chip) {
        chip.addEventListener('click', function () { setRole(chip); });
      });
    }

    /* Role assignment calls the hardened SECURITY DEFINER function, which
       re-checks the caller's admin status and writes the audit entry. */
    function setRole(chip) {
      var userId = chip.dataset.user;
      var role = chip.dataset.role;
      var has = chip.dataset.has === '1';
      var verb = has ? 'revoke' : 'grant';
      if (!window.confirm((has ? 'Revoke' : 'Grant') + ' the "' + role + '" role for this user?')) return;
      chip.disabled = true;
      client.rpc('admin_set_role', {
        target_user_id: userId,
        new_role: has ? null : role
      }).then(function (res) {
        chip.disabled = false;
        if (res.error) { U.toast('Rejected: ' + res.error.message, 'warn'); return; }
        U.toast('Role ' + verb + 'ed — audited.', 'ok');
        loadUsers(page, query);
        loadOverview();
        loadAudit();
      });
    }

    document.getElementById('user-search-btn').addEventListener('click', function () {
      loadUsers(1, document.getElementById('user-search').value.trim());
    });
    document.getElementById('user-search').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') loadUsers(1, this.value.trim());
    });
    document.getElementById('users-prev').addEventListener('click', function () { if (page > 1) loadUsers(page - 1, query); });
    document.getElementById('users-next').addEventListener('click', function () { loadUsers(page + 1, query); });

    /* ---------- audit log ---------- */
    /* The audit table is joined with profiles client-side: audit_log.actor
       references auth.users, not profiles, so a PostgREST embed would need an
       extra database object. Fetching the referenced profiles in one extra
       query works with the migrations exactly as they are already applied. */
    function loadAudit() {
      client.from('audit_log')
        .select('id,created_at,action,target,actor,details')
        .order('created_at', { ascending: false })
        .limit(100)
        .then(function (res) {
          var tb = document.querySelector('#audit-table tbody');
          if (res.error) {
            tb.innerHTML = '<tr><td colspan="5" class="small">Could not load audit log: ' + U.esc(res.error.message) + '</td></tr>';
            return;
          }
          var rows = res.data || [];
          if (!rows.length) { tb.innerHTML = '<tr><td colspan="5" class="small muted">No audited events yet.</td></tr>'; return; }
          var ids = rows.filter(function (r) { return r.actor; })
                        .map(function (r) { return r.actor; })
                        .filter(function (id, i, a) { return a.indexOf(id) === i; });
          var profilesReq = ids.length
            ? client.from('profiles').select('id,display_name,email').in('id', ids)
            : Promise.resolve({ data: [] });
          Promise.resolve(profilesReq).then(function (pres) {
            var byId = {};
            ((pres && pres.data) || []).forEach(function (p) { byId[p.id] = p; });
            tb.innerHTML = rows.map(function (r) {
              var p = byId[r.actor];
              var who = p ? (p.display_name || p.email || '—') : (r.actor ? r.actor.slice(0, 8) + '…' : 'system');
              return '<tr>' +
                '<td class="small">' + new Date(r.created_at).toLocaleString() + '</td>' +
                '<td><span class="badge badge-dim">' + U.esc(r.action) + '</span></td>' +
                '<td class="small mono">' + U.esc(r.target || '') + '</td>' +
                '<td class="small">' + U.esc(who) + '</td>' +
                '<td class="small mono tiny">' + U.esc(JSON.stringify(r.details || {})).slice(0, 120) + '</td>' +
                '</tr>';
            }).join('');
          });
        });
    }

/* ---------- activity chart (real quiz_attempts counts) ---------- */
    function loadActivityChart() {
      var canvas = document.getElementById('admin-activity-chart');
      if (!canvas) return;
      var since = new Date(Date.now() - 14 * 86400000).toISOString();
      client.from('quiz_attempts')
        .select('created_at')
        .gte('created_at', since)
        .limit(2000)
        .then(function (res) {
          var ctx = canvas.getContext('2d');
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          var days = [];
          for (var i = 13; i >= 0; i--) {
            var t = new Date(Date.now() - i * 86400000);
            days.push({ key: t.toISOString().slice(0, 10), label: t.getDate(), n: 0 });
          }
          var rows = (res.error ? [] : (res.data || []));
          rows.forEach(function (row) {
            if (!row || !row.created_at) return;
            var k = String(row.created_at).slice(0, 10);
            var d = days.filter(function (x) { return x.key === k; })[0];
            if (d) d.n++;
          });
          var max = Math.max(1, Math.max.apply(null, days.map(function (d) { return d.n; })));
          var W = canvas.width, H = canvas.height, pad = 30, bw = (W - pad * 2) / days.length;
          /* baseline + label style */
          ctx.strokeStyle = 'rgba(23,39,71,.25)';
          ctx.beginPath(); ctx.moveTo(pad - 8, H - 26); ctx.lineTo(W - pad + 8, H - 26); ctx.stroke();
          ctx.fillStyle = '#5C6B85';
          ctx.font = '11px sans-serif';
          days.forEach(function (d, i) {
            var h = Math.round((H - 52) * d.n / max);
            var x = pad + i * bw + bw * 0.18;
            var g = ctx.createLinearGradient(0, H - 26 - h, 0, H - 26);
            g.addColorStop(0, '#FF6B50'); g.addColorStop(1, 'rgba(255,107,80,.35)');
            ctx.fillStyle = g;
            ctx.fillRect(x, H - 26 - h, bw * 0.64, Math.max(2, h));
            if (d.n) {
              ctx.fillStyle = '#172747';
              ctx.fillText(String(d.n), x - 2, H - 32 - h);
            }
            ctx.fillStyle = '#5C6B85';
            ctx.fillText(String(d.label), x + bw * 0.18, H - 8);
          });
          ctx.fillStyle = '#5C6B85';
          ctx.fillText('attempts / day (day of month)', pad, 14);
        });
    }

    /* ---------- blurb editor (site_settings.blurbs overrides) ---------- */
    var blurbRows = [];
    function loadBlurbEditor() {
      var tb = document.querySelector('#blurb-table tbody');
      if (!tb) return;
      Promise.all([
        N.siteSettings ? N.siteSettings.blurbOverrides() : Promise.resolve({}),
        Promise.resolve(N.data.MODULES)
      ]).then(function (r) {
        var overrides = r[0] || {};
        blurbRows = [];
        N.data.MODULES.forEach(function (m) {
          blurbRows.push({ key: 'module:' + m.id, name: 'Ch ' + m.num + ' · ' + m.name, current: overrides['module:' + m.id] || m.blurb });
        });
        Object.keys(N.data.LABS).forEach(function (id) {
          var L = N.data.LABS[id];
          blurbRows.push({ key: 'lab:' + id, name: 'Lab · ' + L.name, current: overrides['lab:' + id] || L.short });
        });
        renderBlurbRows(document.getElementById('blurb-search').value || '');
      });
      document.getElementById('blurb-search').addEventListener('input', function () { renderBlurbRows(this.value); });
    }
    function renderBlurbRows(q) {
      var tb = document.querySelector('#blurb-table tbody');
      q = (q || '').toLowerCase();
      var rows = blurbRows.filter(function (r) { return !q || r.name.toLowerCase().indexOf(q) >= 0; });
      document.getElementById('blurb-count').textContent = rows.length + ' editable items';
      tb.innerHTML = rows.map(function (r, i) {
        return '<tr><td class="small"><strong>' + U.esc(r.name) + '</strong></td>' +
          '<td><input class="text-input" data-blurb-idx="' + i + '" maxlength="140" value="' + U.esc(r.current) + '" style="width:100%"></td>' +
          '<td><button type="button" class="btn btn-ghost btn-sm" data-blurb-save="' + i + '">Save</button></td></tr>';
      }).join('') || '<tr><td colspan="3" class="small muted">No match.</td></tr>';
      tb.querySelectorAll('[data-blurb-save]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var i = Number(btn.dataset.blurbSave);
          var row = rows[i];
          var input = tb.querySelector('input[data-blurb-idx="' + i + '"]');
          var val = (input.value || '').trim().slice(0, 140);
          btn.disabled = true; btn.textContent = 'Saving…';
          N.siteSettings.blurbOverrides().then(function (existing) {
            var map = existing || {};
            map[row.key] = val;
            return N.siteSettings.save('blurbs', map);
          }).then(function (res) {
            btn.disabled = false; btn.textContent = 'Save';
            var st = document.getElementById('ann-status');
            if (res && res.ok) U.toast('Description updated.', 'ok');
            else U.toast('Rejected: ' + (res && res.error ? res.error : 'check admin rights / migration'), 'warn');
          });
        });
      });
    }

    /* ---------- announcement banner ---------- */
    function loadAnnouncement() {
      if (!N.siteSettings) return;
      N.siteSettings.load(true).then(function (map) {
        var a = (map && map.announcement) || {};
        var g = function (id) { return document.getElementById(id); };
        if (g('ann-title')) g('ann-title').value = a.title || '';
        if (g('ann-body')) g('ann-body').value = a.body || '';
        if (g('ann-level')) g('ann-level').value = a.level || 'info';
        if (g('ann-link')) g('ann-link').value = a.link || '';
        if (g('ann-linklabel')) g('ann-linklabel').value = a.linkLabel || '';
        if (g('ann-active')) g('ann-active').checked = !!a.active;
      });
      var saveBtn = document.getElementById('ann-save');
      if (saveBtn) saveBtn.addEventListener('click', function () {
        var g = function (id) { return document.getElementById(id); };
        var title = (g('ann-title').value || '').trim();
        if (!title) { U.toast('Title is required.', 'warn'); return; }
        saveBtn.disabled = true;
        N.siteSettings.save('announcement', {
          title: title.slice(0, 120),
          body: (g('ann-body').value || '').trim().slice(0, 400),
          level: g('ann-level').value,
          link: (g('ann-link').value || '').trim().slice(0, 300),
          linkLabel: (g('ann-linklabel').value || 'Open').trim().slice(0, 60),
          active: !!g('ann-active').checked,
          at: Date.now()
        }).then(function (res) {
          saveBtn.disabled = false;
          var st = document.getElementById('ann-status');
          st.textContent = (res && res.ok) ? 'Saved. Students will see it after their browser refreshes the 10-minute cache.' :
            ('Rejected: ' + (res && res.error ? res.error : 'apply the site_settings migration first.'));
          if (res && res.ok) U.toast('Announcement saved.', 'ok');
        });
      });
      var clearBtn = document.getElementById('ann-clear');
      if (clearBtn) clearBtn.addEventListener('click', function () {
        N.siteSettings.save('announcement', { active: false, at: Date.now() }).then(function (res) {
          var st = document.getElementById('ann-status');
          st.textContent = (res && res.ok) ? 'Banner turned off.' : 'Rejected: ' + (res && res.error || 'apply the migration first.');
          document.getElementById('ann-active').checked = false;
        });
      });
    }

    /* ---------- AI monitor ---------- */
    function bindAiMonitor() {
      var btn = document.getElementById('ai-check');
      if (!btn) return;
      function paintUsage() {
        var box = document.getElementById('ai-stats');
        var u = (N.aiTeacher && N.aiTeacher.usage) ? N.aiTeacher.usage() : { count: 0, errors: 0 };
        if (box) box.innerHTML =
          '<div class="stat"><div class="n">' + (u.count || 0) + '</div><div class="l">asks (this device)</div></div>' +
          '<div class="stat"><div class="n">' + (u.errors || 0) + '</div><div class="l">errors (this device)</div></div>' +
          '<div class="stat"><div class="n">3</div><div class="l">modes: chat · quiz · explain</div></div>';
      }
      paintUsage();
      btn.addEventListener('click', function () {
        var out = document.getElementById('ai-check-result');
        btn.disabled = true; btn.textContent = 'Checking…';
        var t0 = performance.now();
        /* Same endpoint resolution as the AI Teacher widget: the Groq-backed
           Supabase Edge Function first, legacy /api path otherwise. */
        var env = window.NERDLYY_ENV || {};
        var sbBase = env.SUPABASE_URL ? String(env.SUPABASE_URL).replace(/\/+$/, '') : '';
        var url = sbBase ? sbBase + '/functions/v1/ai-teacher' : 'api/ai-teacher';
        var heads = { accept: 'application/json' };
        if (sbBase && env.SUPABASE_PUBLISHABLE_KEY) {
          heads['apikey'] = env.SUPABASE_PUBLISHABLE_KEY;
          heads['Authorization'] = 'Bearer ' + env.SUPABASE_PUBLISHABLE_KEY;
        }
        fetch(url, { method: 'GET', headers: heads })
          .then(function (r) { return r.json().then(function (d) { return { status: r.status, ok: r.ok, d: d, ms: Math.round(performance.now() - t0) }; }); })
          .then(function (r) {
            btn.disabled = false; btn.textContent = 'Run live health check';
            if (r.ok && r.d && r.d.ok) out.textContent = 'ONLINE (' + r.ms + ' ms' + (r.d.provider ? ', ' + r.d.provider : '') + ') — key configured, students can chat.';
            else out.textContent = 'HTTP ' + r.status + ' — ' + ((r.d && r.d.error) || 'not configured. Set GROQ_API_KEY in the Supabase Edge Function secrets and redeploy ai-teacher.');
          })
          .catch(function () {
            btn.disabled = false; btn.textContent = 'Run live health check';
            out.textContent = 'Unreachable — static/offline copy or network blocked. This check only works on the live deployment (requires the ai-teacher Edge Function to be deployed).';
          });
      });
    }

    N.auth.onChange(render);
    render(N.auth.state());
  });
})(window.NERDLYY = window.NERDLYY || {});
