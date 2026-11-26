/* Nerdlyy — profile page controller.
   Shows the signed-in student's profile (from the auth session + profiles
   table), local study stats, cloud sync status, and safe data controls.
   Route guard: signed-out visitors see a friendly sign-in prompt instead. */
(function (N) {
  'use strict';
  var U = N.utils;

  document.addEventListener('DOMContentLoaded', function () {
    var out = document.getElementById('profile-signed-out');
    var loading = document.getElementById('profile-loading');
    var content = document.getElementById('profile-content');

    function show(which) {
      out.hidden = which !== 'out';
      loading.hidden = which !== 'load';
      content.hidden = which !== 'in';
    }

    function render(state) {
      if (!state.ready) { show('load'); return; }
      if (!N.auth.isConfigured() || !state.user) { show('out'); return; }
      show('in');

      var p = state.profile || {};
      var name = p.display_name || (state.user.email || 'Student').split('@')[0];

      var nameEl = document.getElementById('profile-name');
      nameEl.textContent = name;
      document.getElementById('profile-email').textContent = state.user.email || '';
      /* "Member since": prefer the profiles row timestamp; fall back to the
         auth user's creation time (Google accounts) so the field is never
         stuck on "—" when the profile row predates the trigger or is missing. */
      var since = p.created_at || state.user.created_at || null;
      document.getElementById('profile-since').textContent = since
        ? new Date(since).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
        : '—';
      var roles = state.roles.length ? state.roles.join(', ') : 'student (default)';
      document.getElementById('profile-roles').textContent = roles;

      var avatar = document.getElementById('profile-avatar');
      var fallback = document.getElementById('profile-avatar-fallback');
      avatar.onerror = function () {
        /* Broken/expired photo URL — show the initial-letter chip instead. */
        avatar.hidden = true;
        avatar.onerror = null;
        fallback.hidden = false;
        fallback.textContent = name.charAt(0).toUpperCase();
      };
      if (p.avatar_url) { avatar.src = p.avatar_url; avatar.hidden = false; fallback.hidden = true; }
      else { fallback.hidden = false; fallback.textContent = name.charAt(0).toUpperCase(); }

      renderStats();
      renderGamification();
      renderAiUsage();
      renderSync(N.cloud.status());
    }

    function renderStats() {
      var d = N.progress.get();
      document.getElementById('stat-topics').textContent = Object.keys(d.topicsRead).length;
      document.getElementById('stat-labs').textContent = Object.keys(d.labsCompleted).length;
      document.getElementById('stat-attempts').textContent = (d.quizHistory || []).length;
      document.getElementById('stat-bookmarks').textContent = Object.keys(d.saved).length;
      document.getElementById('stat-notes').textContent = Object.keys(d.notes || {}).filter(function (k) { return d.notes[k]; }).length;
    }

    function renderGamification() {
      var g = N.progress.gamification();
      var stats = document.getElementById('prof-stats');
      var lv = document.getElementById('prof-level');
      if (!stats || !lv) return;
      var d = N.progress.get();
      var lessons = Object.keys(d.topicsRead).length;
      var labs = Object.keys(d.labsCompleted).length;
      var badges = Object.keys(d.awards || {}).length;
      stats.innerHTML =
        '<div class="stat-tile tile-gold"><div class="n">' + g.xp + '</div><div class="l">Total XP</div></div>' +
        '<div class="stat-tile tile-mint"><div class="n">' + g.streak.current + ' day</div><div class="l">Current streak</div></div>' +
        '<div class="stat-tile tile-blue"><div class="n">' + badges + '</div><div class="l">Badges earned</div></div>' +
        '<div class="stat-tile"><div class="n">' + g.level + '</div><div class="l">Level · ' + U.esc(g.levelName) + '</div></div>';
      var nextTxt = g.nextLevelXp != null ? g.toNext + ' XP to the next level' : 'Maximum level reached!';
      lv.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:baseline"><strong>Level ' + g.level + ' · ' + U.esc(g.levelName) + '</strong>' +
        '<span class="small muted">' + lessons + ' lessons · ' + labs + ' labs</span></div>' +
        '<div class="level-bar"><i style="width:' + g.pct + '%"></i></div>' +
        '<p class="tiny muted" style="margin:2px 0 0">' + U.esc(nextTxt) + '</p>';
    }

    function renderAiUsage() {
      var u = (typeof N.aiTeacher !== 'undefined' && N.aiTeacher && N.aiTeacher.usage) ? N.aiTeacher.usage() : { count: 0, errors: 0, lastAt: 0 };
      var el1 = document.getElementById('stat-ai-asks');
      if (el1) el1.textContent = String(u.count || 0);
      var el2 = document.getElementById('stat-ai-last');
      if (el2) el2.textContent = u.lastAt ? new Date(u.lastAt).toLocaleString() : '—';
      var el3 = document.getElementById('stat-ai-errors');
      if (el3) el3.textContent = String(u.errors || 0);
    }

    function renderSync(st) {
      var badge = document.getElementById('sync-badge');
      var when = document.getElementById('stat-sync');
      if (!st.signedIn) { badge.textContent = 'Cloud sync off'; when.textContent = '—'; return; }
      badge.textContent = st.syncing ? 'Syncing…' : (st.error ? 'Sync paused' : 'Cloud sync on');
      when.textContent = st.error || (st.lastSyncAt ? new Date(st.lastSyncAt).toLocaleTimeString() : 'pending…');
    }

    /* actions */
    document.getElementById('profile-signin').addEventListener('click', function () { N.auth.signInWithGoogle('profile.html'); });
    document.getElementById('export-data').addEventListener('click', function () {
      var doc = N.progress.get();
      var payload = { exportedAt: new Date().toISOString(), site: 'Nerdlyy', progress: doc };
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'nerdlyy-my-data.json';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      U.toast('Data export downloaded.', 'ok');
    });
    document.getElementById('sync-now').addEventListener('click', function () {
      var btn = this; btn.disabled = true;
      Promise.resolve(N.cloud.sync()).then(function (ok) {
        renderSync(N.cloud.status()); btn.disabled = false;
        U.toast(ok ? 'Sync complete.' : 'Sync failed — check your connection and account.', ok ? 'ok' : 'warn');
      }).catch(function () {
        btn.disabled = false;
        U.toast('Sync failed — check your connection and account.', 'warn');
      });
    });
    document.getElementById('reset-local').addEventListener('click', function () {
      if (!window.confirm('Reset ALL study progress stored on this device? Cloud data (if any) is kept.')) return;
      if (N.cloud && typeof N.cloud.resetLocal === 'function') N.cloud.resetLocal();
      else N.progress.reset();
      renderStats();
      renderSync(N.cloud.status());
      U.toast('Local progress reset. Cloud data is kept; syncing is paused until you choose Sync Now.', 'ok');
    });
    document.getElementById('wipe-cloud').addEventListener('click', function () {
      if (!window.confirm('Erase ALL progress, bookmarks, notes and quiz attempts stored in your cloud account? This cannot be undone.')) return;
      var status = document.getElementById('danger-status');
      status.textContent = 'Erasing cloud data…';
      N.cloud.wipeAccount().then(function (ok) {
        status.textContent = ok ? 'Cloud data erased.' : 'Could not erase cloud data — check your connection and try again.';
        renderSync(N.cloud.status());
      });
    });
    document.getElementById('delete-account').addEventListener('click', function () {
      if (!window.confirm('Delete your Nerdlyy account permanently? All cloud data is erased and you will be signed out.')) return;
      var status = document.getElementById('danger-status');
      status.textContent = 'Requesting account deletion…';
      deleteSelf().then(function (r) {
        if (r.ok) {
          if (r.warning) { status.textContent = r.warning; setTimeout(function () { window.location.assign('index.html'); }, 2500); }
          else { window.location.assign('index.html'); }
        } else {
          status.textContent = r.error || 'Account deletion failed — try again later.';
        }
      });
    });

    /* Account deletion goes through the admin-users Edge Function's
       "delete_me" action, which verifies the caller's own JWT server-side.
       Resolves { ok, warning? } — a failed audit write still deletes the
       account (privacy right) but the warning is surfaced, never swallowed. */
    function deleteSelf() {
      var A = N.auth;
      var client = A._client();
      if (!client) return Promise.resolve({ ok: false });
      return client.functions.invoke('admin-users', {
        body: { action: 'delete_me' }
      }).then(function (res) {
        var d = res && res.data;
        if (d && d.ok) return { ok: true, warning: d.warning || null };
        return { ok: false, error: (d && d.error) || 'Deletion request rejected.' };
      }).catch(function () { return { ok: false, error: 'Network error while contacting the server.' }; });
    }

    N.auth.onChange(render);
    N.cloud.onSync(function (st) { renderSync(st); renderStats(); });
    render(N.auth.state());
  });
})(window.NERDLYY = window.NERDLYY || {});
