/* Nerdlyy — current-project consent-first leaderboard.
   Reads aggregate public ranking data from /api/legacy-leaderboard and renders
   three tabs — Global, Physics, Computer. Public appearance is always opt-in.

   The full ranked list is rendered with a sticky head, name search and a live
   player count. Signed-in learners can see their own row and manage their
   public visibility from the privacy panel. The default state is opt-out.

   xpActive=true ranks by real XP. Until a dedicated current-project XP ledger
   exists, tabs use the transparent subject-count formula:
     physicsScore = experiments×2 + physicsLessons×1
     csScore = challenges×3 + csLessons×1
     score = physicsScore + csScore

   The pure tab ranking helpers are exported through N.lbTab for unit tests. */
(function (N) {
  'use strict';
  var U = N.utils;

  /* ---------- pure tab logic (exported for tests) ---------- */
  var TABS = {
    global: {
      label: 'Global',
      primary: function (l, xpActive) { return xpActive ? (l.xp || 0) : (l.score || 0); },
      cols: ['Challenges', 'Experiments', 'Lessons'],
      cells: function (l) { return [l.csSolved || 0, l.labs || 0, (l.physicsLessons || 0) + (l.csLessons || 0)]; }
    },
    physics: {
      label: 'Physics',
      primary: function (l, xpActive) { return xpActive ? (l.physicsXp || 0) : (l.physicsScore || 0); },
      cols: ['Experiments', 'Lessons', 'Score'],
      cells: function (l) { return [l.labs || 0, l.physicsLessons || 0, l.physicsScore || 0]; }
    },
    cs: {
      label: 'Computer',
      primary: function (l, xpActive) { return xpActive ? (l.csXp || 0) : (l.csScore || 0); },
      cols: ['Challenges', 'Lessons', 'Score'],
      cells: function (l) { return [l.csSolved || 0, l.csLessons || 0, l.csScore || 0]; }
    }
  };

  /* Sort a copy of the leader list for one tab and assign ranks 1..n. */
  function rankFor(leaders, tabId, xpActive) {
    var tab = TABS[tabId] || TABS.global;
    var rows = (leaders || []).slice().sort(function (a, b) {
      var pa = tab.primary(a, xpActive), pb = tab.primary(b, xpActive);
      if (pb !== pa) return pb - pa;
      var sa = a.score || 0, sb = b.score || 0;
      if (sb !== sa) return sb - sa;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
    rows.forEach(function (r, i) { r.rank = i + 1; });
    return rows;
  }

  function metricFor(tabId, xpActive) {
    return xpActive ? 'XP' : 'Score';
  }

  N.lbTab = { TABS: TABS, rankFor: rankFor, metricFor: metricFor };

  /* ---------- page wiring ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    var stateBox = document.getElementById('lb-state');
    var podium = document.getElementById('lb-podium');
    var tbody = document.querySelector('#lb-table tbody');
    var updated = document.getElementById('lb-updated');
    var refreshBtn = document.getElementById('lb-refresh');
    var title = document.getElementById('lb-title');
    if (!tbody) return;

    var data = null;            /* last successful response */
    var xpActive = false;
    var tab = 'global';
    var query = '';
    var signedIn = false;
    var optinSupported = false;
    var myOptIn = false;

    var optinToggle = document.getElementById('lb-optin-toggle');
    var optinState = document.getElementById('lb-optin-state');

    function apiFetch(url, options) {
      var requestOptions = Object.assign({}, options || {});
      var headers = Object.assign({}, requestOptions.headers || {});
      return Promise.resolve(N.auth && typeof N.auth.getAccessToken === 'function'
        ? N.auth.getAccessToken()
        : null).then(function (token) {
        if (token) headers.Authorization = 'Bearer ' + token;
        requestOptions.headers = headers;
        return fetch(url, requestOptions);
      });
    }

    var tabBtns = {
      global: document.getElementById('lb-tab-global'),
      physics: document.getElementById('lb-tab-physics'),
      cs: document.getElementById('lb-tab-cs')
    };

    function setTab(next) {
      tab = TABS[next] ? next : 'global';
      Object.keys(tabBtns).forEach(function (id) {
        if (!tabBtns[id]) return;
        var on = id === tab;
        tabBtns[id].classList.toggle('lb-tab-active', on);
        tabBtns[id].setAttribute('aria-selected', on ? 'true' : 'false');
      });
      if (data) render();
    }
    Object.keys(tabBtns).forEach(function (id) {
      if (tabBtns[id]) tabBtns[id].addEventListener('click', function () { setTab(id); });
    });

    /* v6 name search — re-renders the current tab against the query */
    var searchInput = document.getElementById('lb-search');
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        query = String(searchInput.value || '');
        if (data) render();
      });
    }

    function avatarEl(item, cls) {
      var first = String(item.name || 'S').charAt(0).toUpperCase();
      if (item.avatar) {
        return '<img class="' + cls + '" src="' + U.esc(item.avatar) + '" alt="" width="30" height="30" referrerpolicy="no-referrer" crossorigin="anonymous">';
      }
      return '<span class="' + cls + ' lb-av-fallback" aria-hidden="true">' + U.esc(first) + '</span>';
    }

    /* v5 — the site owner / teachers carry an ADMIN badge so students can
       tell staff rows apart on the board. */
    function nameTag(l) {
      var out = '';
      if (l.admin) out += ' <span class="lb-admin-badge" title="Site administrator">ADMIN</span>';
      if (l.isMe) out += ' <span class="badge badge-ok">you</span>';
      return out;
    }

    function medal(rank) {
      if (rank === 1) return '<span class="lb-medal lb-gold">1st</span>';
      if (rank === 2) return '<span class="lb-medal lb-silver">2nd</span>';
      if (rank === 3) return '<span class="lb-medal lb-bronze">3rd</span>';
      return '#' + rank;
    }

    function cellValue(n) {
      /* XP amounts may be negative (Arena wagers) — show them honestly */
      return String(Math.round(Number(n) || 0));
    }

    function render() {
      var tabDef = TABS[tab];
      var sourceRows = tab === 'physics'
        ? (Array.isArray(data.physicsLeaders) ? data.physicsLeaders : data.leaders)
        : tab === 'cs'
          ? (Array.isArray(data.csLeaders) ? data.csLeaders : data.leaders)
          : data.leaders;
      var allRows = rankFor(sourceRows, tab, xpActive);
      var q = query.trim().toLowerCase();
      var rows = q
        ? allRows.filter(function (l) { return String(l.name || '').toLowerCase().indexOf(q) >= 0; })
        : allRows;
      /* v6: keep "you" visible — if the (possibly filtered) list doesn't
         contain your row, append it at the bottom with its real rank. */
      var me = null;
      if (data.me && !rows.some(function (l) { return l.isMe; })) {
        var myRank = tab === 'physics'
          ? data.me.physicsRank
          : tab === 'cs' ? data.me.csRank : data.me.rank;
        me = Object.assign({}, data.me, {
          rank: Number.isFinite(Number(myRank)) && Number(myRank) > 0
            ? Number(myRank)
            : allRows.length + 1
        });
      }

      /* dynamic table head */
      var headCells = ['Rank', 'Student', metricFor(tab, xpActive)].concat(tabDef.cols);
      var thead = document.querySelector('#lb-table thead tr');
      if (thead) thead.innerHTML = headCells.map(function (h, i) {
        return '<th style="width:' + (i === 0 ? '64px' : i === 1 ? 'auto' : '110px') + '">' + U.esc(h) + '</th>';
      }).join('');

      if (title) title.textContent = (q ? 'Matches' : 'All players') + ' · ' + tabDef.label;
      var count = document.getElementById('lb-count');
      if (count) {
        var total = (data && typeof data.totalActive === 'number') ? data.totalActive : allRows.length;
        count.textContent = total + (total === 1 ? ' player ranked' : ' players ranked') +
          (q ? ' · ' + rows.length + ' matching “' + query.trim() + '”' : '');
      }

      /* podium — always the top 3 of the UNfiltered ranking */
      var top = allRows.slice(0, 3);
      if (!top.length) { podium.hidden = true; }
      else {
        var order = top.length === 3 ? [top[1], top[0], top[2]] : top;
        podium.innerHTML = order.map(function (l) {
          return '<div class="podium-card podium-' + l.rank + (l.isMe ? ' lb-me' : '') + '">' +
            avatarEl(l, 'lb-av') +
            '<div class="podium-name">' + U.esc(l.name) + nameTag(l) + '</div>' +
            '<div class="podium-score">' + cellValue(tabDef.primary(l, xpActive)) + (xpActive ? ' XP' : '') + '</div>' +
            '<div class="tiny muted">' + tabDef.cells(l).join(' · ') + '</div>' +
            '<div class="podium-rank">' + medal(l.rank) + '</div>' +
            '</div>';
        }).join('');
        podium.hidden = false;
      }

      /* table rows */
      function tr(l) {
        return '<tr class="' + (l.isMe ? 'lb-row-me' : '') + '">' +
          '<td class="lb-rank">' + medal(l.rank) + '</td>' +
          '<td><span class="lb-cell-name">' + avatarEl(l, 'lb-av lb-av-sm') +
          '<span>' + U.esc(l.name) + nameTag(l) + '</span></span></td>' +
          '<td><strong>' + cellValue(tabDef.primary(l, xpActive)) + '</strong></td>' +
          tabDef.cells(l).map(function (c) { return '<td>' + cellValue(c) + '</td>'; }).join('') +
          '</tr>';
      }
      /* v6: every ranked row renders — the board scrolls, nothing is cut off */
      var html = rows.map(tr).join('');
      if (me) html += tr(me);
      tbody.innerHTML = html ||
        (q
          ? '<tr><td colspan="6" class="small muted">No player named “' + U.esc(query.trim()) + '” on the board.</td></tr>'
          : '<tr><td colspan="6" class="small muted">No learners have opted into the public board yet. Participation is optional.</td></tr>');

      /* footnote honesty */
      var foot = document.getElementById('lb-footnote');
      if (foot) {
        foot.innerHTML = (xpActive
          ? 'Ranked by real XP.'
          : 'Ranked by a transparent count score: challenges × 3 + experiments × 2 + lessons × 1.') +
          ' Only learners who explicitly opt in appear. We show a display name, optional avatar and aggregate scores only — never email addresses, account IDs, notes or private progress.';
      }
    }

    function friendlyState(kind, detail) {
      podium.hidden = true;
      if (kind === 'empty') {
        stateBox.innerHTML = '<div class="note note-info"><p>No learners have opted into the public board yet. You can be the first, but participation is always optional.</p></div>';
      } else {
        stateBox.innerHTML = '<div class="note note-warn"><p><strong>Could not load the leaderboard.</strong> <span class="small">' +
          U.esc(detail || 'Check your connection and press Refresh.') + '</span></p></div>';
      }
    }

    function syncPrivacyUI() {
      if (!optinToggle) return;
      optinToggle.checked = !!myOptIn;
      optinToggle.disabled = !signedIn || !optinSupported;
      if (!optinState) return;
      if (!optinSupported) {
        optinState.textContent = 'Public ranking is being prepared. Your profile stays private.';
      } else if (!signedIn) {
        optinState.textContent = 'Sign in to manage this setting. You are hidden by default.';
      } else {
        optinState.textContent = myOptIn
          ? 'You are visible on the public board. You can opt out at any time.'
          : 'You are hidden. Turn this on only when you want to participate.';
      }
    }

    if (optinToggle) {
      optinToggle.addEventListener('change', function () {
        var requested = !!optinToggle.checked;
        optinToggle.disabled = true;
        if (optinState) optinState.textContent = 'Saving your privacy choice…';
        apiFetch('/api/legacy-leaderboard', {
          method: 'POST',
          credentials: 'same-origin',
          cache: 'no-store',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ optIn: requested })
        }).then(function (response) {
          return response.json().then(function (body) {
            if (!response.ok) {
              var error = new Error(body && body.error || 'Your privacy choice could not be saved.');
              error.status = response.status;
              throw error;
            }
            return body;
          });
        }).then(function (body) {
          myOptIn = !!body.optIn;
          syncPrivacyUI();
          load();
        }).catch(function (error) {
          optinToggle.checked = myOptIn;
          if (optinState) optinState.textContent = error && error.status === 401
            ? 'Sign in to change your leaderboard privacy setting.'
            : (error.message || 'Your privacy choice could not be saved.');
          optinToggle.disabled = !signedIn || !optinSupported;
        });
      });
    }

    function load() {
      tbody.innerHTML = '<tr><td colspan="6" class="small muted">Loading…</td></tr>';
      stateBox.innerHTML = '';
      apiFetch('/api/legacy-leaderboard', {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { accept: 'application/json' }
      }).then(function (response) {
        return response.json().then(function (body) {
          if (!response.ok) {
            var error = new Error(body && body.error || 'The leaderboard is unavailable.');
            error.status = response.status;
            throw error;
          }
          return body;
        });
      }).then(function (body) {
        if (!body || !body.ok || !Array.isArray(body.leaders)) {
          throw new Error(body && body.error || 'The leaderboard response is invalid.');
        }
        signedIn = !!body.signedIn;
        optinSupported = body.optinSupported === true;
        myOptIn = body.myOptIn === true;
        syncPrivacyUI();
        data = body;
        xpActive = !!body.xpActive;
        if (updated) updated.textContent = body.updatedAt
          ? 'updated ' + new Date(body.updatedAt).toLocaleTimeString()
          : '';
        if (!body.leaders.length) {
          friendlyState('empty');
          data = { leaders: [], me: body.me, totalActive: body.totalActive || 0 };
          render();
          return;
        }
        render();
      }).catch(function (error) {
        signedIn = error && error.status === 401 ? false : signedIn;
        optinSupported = false;
        myOptIn = false;
        syncPrivacyUI();
        podium.hidden = true;
        tbody.innerHTML = '<tr><td colspan="6" class="small muted">Leaderboard unavailable.</td></tr>';
        if (error && error.status === 503) {
          stateBox.innerHTML = '<div class="note note-info"><p><strong>The current Nerdlyy leaderboard is not ready yet.</strong> ' +
            'Your progress remains private. The leaderboard will appear after its database migration is applied.</p></div>';
        } else {
          friendlyState('error', error && error.message);
        }
      });
    }

    if (refreshBtn) refreshBtn.addEventListener('click', function () { load(); });
    syncPrivacyUI();
    load();
  });
})(window.NERDLYY = window.NERDLYY || {});
