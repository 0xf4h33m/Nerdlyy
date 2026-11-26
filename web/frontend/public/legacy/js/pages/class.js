/* Nerdlyy — Class page (v5).
   Two honest views:
   • Student: join by code, see memberships, leave. A summary snapshot of
     counts is pushed to the teacher's board (privacy note on the page).
     v5 adds a "What your teacher sees" live preview with a manual sync.
   • Teacher: create a class (name + subject), share the code / deep link,
     watch the live roster (XP, lessons, challenges, labs, streak, weak
     topics), export CSV, print the board, search + sort students, kick
     members, and read the class-wide "re-teach next" insight strip.
   Gate flow: no cloud config → setup note; signed out → sign-in prompt with
   auto-continue; ?join=CODE deep link → prefilled and joined after sign-in. */
(function (N) {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    var U = N.utils;
    var gate = document.getElementById('class-gate');
    var content = document.getElementById('class-content');
    var viewStudent = document.getElementById('view-student');
    var viewTeacher = document.getElementById('view-teacher');
    var tabStudent = document.getElementById('tab-student');
    var tabTeacher = document.getElementById('tab-teacher');

    var deepJoin = null;
    try {
      var m = (location.search || '').match(/[?&]join=([A-Za-z0-9]{4,8})/);
      if (m) deepJoin = String(m[1]).toUpperCase();
    } catch (e) { /* ignore */ }

    /* ---------- mode switch ---------- */
    function showView(which) {
      var teacher = which === 'teacher';
      tabStudent.classList.toggle('lb-tab-active', !teacher);
      tabTeacher.classList.toggle('lb-tab-active', teacher);
      tabStudent.setAttribute('aria-selected', teacher ? 'false' : 'true');
      tabTeacher.setAttribute('aria-selected', teacher ? 'true' : 'false');
      viewStudent.hidden = teacher;
      viewTeacher.hidden = !teacher;
      if (teacher) renderTeacher(); else renderStudent();
    }
    tabStudent.addEventListener('click', function () { showView('student'); });
    tabTeacher.addEventListener('click', function () { showView('teacher'); });

    function esc(s) { return U.esc(s); }

    /* ---------- v5 presentation helpers (same theme, richer cards) ---------- */
    function hashId(s) {
      s = String(s || '');
      var h = 0;
      for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
      return h;
    }
    /* same deterministic learner-avatar pack the Arena uses — one avatar per
       student id, stable across every refresh and device */
    function avatarFor(id) {
      var n = (hashId(id) % 18) + 1;
      return 'assets/avatars/learners/learner-' + (n < 10 ? '0' + n : n) + '.svg';
    }
    function subjectIcon(s) { return s === 'computer' ? 'CS' : 'PHY'; }
    function subjectLabel(s) { return s === 'computer' ? 'Computer Science' : 'Physics'; }
    function fmtJoined(at) {
      if (!at) return 'joined just now';
      var d = new Date(at);
      if (isNaN(d.getTime())) return '';
      return 'joined ' + d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    }
    function fmtActive(at) {
      if (!at) return null;
      var d = new Date(at);
      if (isNaN(d.getTime())) return null;
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    }
    /* v5 — classroom illustrations from the asset pack (same palette)
       replace the bare emoji in the two "no classes yet" empty states. */
    var CLS_ART = {
      student: 'assets/illustrations/classroom/classroom-session.svg',
      teacher: 'assets/illustrations/classroom/live-classroom.svg'
    };
    function emptyState(ico, title, body, art) {
      return '<div class="cls-empty">' +
        (art ? '<img class="cls-empty-art" src="' + esc(art) + '" alt="" aria-hidden="true" loading="lazy">'
             : '<span class="cls-empty-ico" aria-hidden="true">' + ico + '</span>') +
        '<b>' + esc(title) + '</b>' +
        '<span class="small muted">' + esc(body) + '</span></div>';
    }

    /* ---------- gates ---------- */
    function showGate(html) {
      gate.innerHTML = html;
      content.hidden = true;
    }
    function signinGate() {
      showGate(
        '<div class="note note-info"><p><strong>Class mode needs an account</strong> — that is what protects students' +
        ' privacy and makes sure only the right teacher sees the board.</p>' +
        '<p><button type="button" class="btn btn-primary btn-sm" id="class-signin">Sign in with Google</button></p></div>');
      document.getElementById('class-signin').addEventListener('click', function () {
        N.auth.signInWithGoogle('class.html' + (deepJoin ? '?join=' + deepJoin : ''));
      });
    }
    function setupGate() {
      showGate('<div class="note note-warn"><p><strong>Class mode needs the cloud configuration.</strong> ' +
        'Set <code>SUPABASE_URL</code> and <code>SUPABASE_PUBLISHABLE_KEY</code> in <code>js/config.js</code> and apply ' +
        '<code>supabase/migrations/20260101000008_v4_social.sql</code>. Everything else on Nerdlyy works without it.</p></div>');
    }

    /* ---------- student ---------- */
    function renderStudent() {
      renderSnapshot();
      var list = N.classroom.readMemberships();
      var box = document.getElementById('student-classes');
      if (!list.length) {
        box.innerHTML = emptyState('', 'No classes yet',
          'Join with your teacher\u2019s 6-letter code above — your progress summary then appears on their board automatically.',
          CLS_ART.student);
        return;
      }
      box.innerHTML = list.map(function (m) {
        return '<div class="class-row" data-class="' + esc(m.class_id) + '">' +
          '<div class="class-row-main">' +
            '<span class="class-ico" aria-hidden="true">' + subjectIcon(m.subject) + '</span>' +
            '<div class="class-meta">' +
              '<div class="class-meta-top"><strong>' + esc(m.name || 'Class') + '</strong>' +
              '<button type="button" class="badge class-code class-copy-code" data-code="' + esc(m.code || '') + '" title="Copy class code">' + esc(m.code || '') + '</button></div>' +
              '<span class="tiny muted">' + esc(subjectLabel(m.subject)) + (m.at ? ' · ' + esc(fmtJoined(m.at)) : '') + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="btn-row" style="gap:6px">' +
            '<button type="button" class="btn btn-ghost btn-sm class-copy">Copy code</button>' +
            '<button type="button" class="btn btn-ghost btn-sm class-leave">Leave</button>' +
          '</div></div>';
      }).join('');
      box.querySelectorAll('.class-row').forEach(function (row) {
        var code = (row.querySelector('.class-copy-code') || {}).getAttribute ? row.querySelector('.class-copy-code').getAttribute('data-code') : '';
        row.querySelector('.class-copy').addEventListener('click', function () {
          copyText(code || '').then(function (ok) {
            U.toast(ok ? 'Class code copied — pass it to your classmates.' : 'Copy failed — the code is ' + code, ok ? 'ok' : 'warn');
          });
        });
        row.querySelector('.class-copy-code').addEventListener('click', function () {
          copyText(code || '').then(function (ok) {
            U.toast(ok ? 'Class code copied!' : 'Copy failed — the code is ' + code, ok ? 'ok' : 'warn');
          });
        });
        row.querySelector('.class-leave').addEventListener('click', function () {
          if (!window.confirm('Leave this class? Your teacher will no longer see your progress summary.')) return;
          N.classroom.leaveClass(row.getAttribute('data-class')).then(function (ok) {
            U.toast(ok ? 'You left the class.' : 'Could not leave — try again later.', ok ? 'ok' : 'warn');
            renderStudent();
          });
        });
      });
    }

    document.getElementById('join-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var input = document.getElementById('join-code');
      var status = document.getElementById('join-status');
      var code = input.value.trim();
      if (!code) return;
      status.innerHTML = '<p class="small muted">Joining…</p>';
      N.classroom.joinByCode(code).then(function (row) {
        input.value = '';
        status.innerHTML = '<div class="note note-ok"><p>Joined <strong>' + esc(row.name) + '</strong> (' + esc(row.code) + ') — ' +
          'your progress summary will now appear on your teacher\'s board.</p></div>';
        renderStudent();
        N.classroom.pushSnapshot(true);
      }).catch(function (err) {
        status.innerHTML = '<div class="note note-warn"><p>' + esc(N.classroom.studentSafe(err)) + '</p></div>';
      });
    });
    document.getElementById('student-refresh').addEventListener('click', function () {
      N.classroom.myMemberships().then(renderStudent);
    });

    /* ---------- v5: "What your teacher sees" live snapshot ----------
       The same snapshotFromProgress() builder that feeds the class board,
       rendered for the student's own eyes — total transparency, zero
       surprises. Includes a manual Sync now button with an honest,
       locally-stored last-pushed stamp. */
    var LAST_SYNC_KEY = 'nerdlyy-class-last-sync';
    function fmtAgo(ms) {
      if (!ms || ms < 0) return 'never';
      var m = Math.floor(ms / 60000);
      if (m < 1) return 'just now';
      if (m < 60) return m + ' min ago';
      var h = Math.floor(m / 60);
      if (h < 24) return h + ' h ago';
      return Math.floor(h / 24) + ' d ago';
    }
    function lastSyncAt() {
      try { return Number(localStorage.getItem(LAST_SYNC_KEY) || 0) || 0; } catch (e) { return 0; }
    }
    function renderSnapshot() {
      var box = document.getElementById('snapshot-body');
      if (!box) return;
      var snap;
      try {
        snap = N.classroom.snapshotFromProgress(N.progress && N.progress.get ? N.progress.get() : {}, {
          topics: (N.data && N.data.TOPICS) || {},
          csTopics: (N.csData && N.csData.TOPICS) || {}
        });
      } catch (e) {
        box.innerHTML = '<p class="small muted">Snapshot unavailable right now — refresh to retry.</p>';
        return;
      }
      var t = lastSyncAt();
      var ago = t ? Date.now() - t : 0;
      var weak = (snap.weak_topics || []);
      box.innerHTML =
        '<div class="cls-stats">' +
          '<div class="cls-stat"><b>' + ((snap.physics_xp || 0) + (snap.cs_xp || 0)) + '</b><span>XP SHARED</span></div>' +
          '<div class="cls-stat"><b>' + (snap.lessons_read || 0) + '</b><span>LESSONS READ</span></div>' +
          '<div class="cls-stat"><b>' + (snap.challenges_solved || 0) + '</b><span>CHALLENGES SOLVED</span></div>' +
          '<div class="cls-stat"><b>' + (snap.labs_done || 0) + '</b><span>LABS DONE</span></div>' +
          '<div class="cls-stat"><b>' + (snap.streak || 0) + '</b><span>STREAK</span></div>' +
        '</div>' +
        '<p class="tiny muted" style="margin:2px 0 0">Last pushed to your classes: <strong>' + esc(fmtAgo(ago)) + '</strong>' +
        ' — Nerdlyy also auto-syncs while you study (at most once every 90 seconds).</p>' +
        (weak.length
          ? '<div class="cls-weak-line"><span class="tiny muted">Flagged as shaky:</span> ' +
            weak.map(function (t) { return '<span class="badge badge-warn">' + esc(t) + '</span>'; }).join(' ') + '</div>'
          : '');
    }
    document.getElementById('snapshot-sync').addEventListener('click', function () {
      var btn = document.getElementById('snapshot-sync');
      btn.disabled = true;
      btn.textContent = 'Syncing…';
      N.classroom.pushSnapshot(true).then(function (ok) {
        btn.disabled = false;
        btn.textContent = 'Sync now';
        if (ok) {
          try { localStorage.setItem(LAST_SYNC_KEY, String(Date.now())); } catch (e) { /* private mode */ }
          U.toast('Summary pushed to your teacher\u2019s board.', 'ok');
        } else {
          U.toast('Could not sync right now — check your connection and try again.', 'warn');
        }
        renderSnapshot();
      });
    });

    /* ---------- teacher ---------- */
    var rosters = {};   /* classId -> rows */

    function renderTeacher() {
      var box = document.getElementById('teacher-classes');
      N.classroom.teacherClasses().then(function (classes) {
        if (!classes.length) {
          box.innerHTML = emptyState('', 'No classes yet',
            'Create one above, share the 6-letter code, and your students\u2019 progress summaries appear here automatically as they study.',
            CLS_ART.teacher);
          return;
        }
        box.innerHTML = classes.map(function (c) {
          var count = (rosters[c.id] || []).length;
          return '<div class="class-row" data-class="' + esc(c.id) + '">' +
            '<div class="class-row-main">' +
              '<span class="class-ico" aria-hidden="true">' + subjectIcon(c.subject) + '</span>' +
              '<div class="class-meta">' +
                '<div class="class-meta-top"><strong>' + esc(c.name) + '</strong>' +
                '<button type="button" class="badge class-code class-copy-code" title="Copy class code" data-code="' + esc(c.code) + '">' + esc(c.code) + '</button>' +
                '<span class="class-count-chip">' + count + ' student' + (count === 1 ? '' : 's') + '</span></div>' +
                '<span class="tiny muted">' + esc(subjectLabel(c.subject)) + ' · created ' + esc(fmtJoined(c.created_at)) + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="btn-row" style="gap:6px">' +
              '<button type="button" class="btn btn-primary btn-sm class-open">Open board</button>' +
              '<button type="button" class="btn btn-ghost btn-sm class-copy-code-btn">Copy code</button>' +
              '<button type="button" class="btn btn-ghost btn-sm class-share">Copy invite link</button>' +
            '</div></div>';
        }).join('');
        box.querySelectorAll('.class-row').forEach(function (row) {
          var id = row.getAttribute('data-class');
          var cls = classes.filter(function (c) { return c.id === id; })[0];
          var code = (row.querySelector('.class-copy-code') || {}).getAttribute ? row.querySelector('.class-copy-code').getAttribute('data-code') : '';
          row.querySelector('.class-open').addEventListener('click', function () { openRoster(cls); });
          var copyBtn = row.querySelector('.class-copy-code-btn');
          if (copyBtn) copyBtn.addEventListener('click', function () {
            copyText(code || '').then(function (ok) {
              U.toast(ok ? 'Class code copied — read it aloud or paste it in your group chat.' : 'Copy failed — the code is ' + code, ok ? 'ok' : 'warn');
            });
          });
          row.querySelector('.class-copy-code').addEventListener('click', function () {
            copyText(code || '').then(function (ok) {
              U.toast(ok ? 'Class code copied!' : 'Copy failed — the code is ' + code, ok ? 'ok' : 'warn');
            });
          });
          row.querySelector('.class-share').addEventListener('click', function () {
            var link = location.origin + location.pathname.replace(/class\.html.*$/, 'class.html') + '?join=' + cls.code;
            copyText(link).then(function (ok) {
              U.toast(ok ? 'Invite link copied — students open it and are one tap from joining.' : 'Copy failed — the code is ' + cls.code, ok ? 'ok' : 'warn');
            });
          });
        });
        classes.forEach(function (c) { loadRoster(c.id); });
      });
    }

    function copyText(text) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
      }
      return Promise.resolve(legacyCopy(text));
    }
    function legacyCopy(text) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        var ok = document.execCommand('copy');
        ta.remove();
        return ok;
      } catch (e) { return false; }
    }

    function loadRoster(classId) {
      N.classroom.roster(classId).then(function (rows) {
        rosters[classId] = rows;
        renderTeacherList(classId);
        if (!document.getElementById('roster-panel').hidden &&
            document.getElementById('roster-panel').getAttribute('data-class') === classId) paintRoster(classId);
      }).catch(function () { /* leave previous state */ });
    }
    function renderTeacherList(classId) {
      var box = document.getElementById('teacher-classes');
      var row = box.querySelector('.class-row[data-class="' + classId + '"]');
      if (!row) return;
      var count = (rosters[classId] || []).length;
      var chip = row.querySelector('.class-count-chip');
      if (chip) chip.textContent = count + ' student' + (count === 1 ? '' : 's');
    }

    function openRoster(cls) {
      var panel = document.getElementById('roster-panel');
      panel.hidden = false;
      panel.setAttribute('data-class', cls.id);
      rosterState.search = '';
      rosterState.sort = 'xp';
      rosterState.dir = -1;
      document.getElementById('roster-title').textContent = cls.name + ' — ' + cls.code;
      paintRoster(cls.id);
      document.getElementById('roster-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    /* ---------- v5 teacher tools: search, sort, insights, print ---------- */

    var rosterState = { search: '', sort: 'xp', dir: -1 };
    var ROSTER_COLS = [
      { key: 'name', label: 'Student' },
      { key: 'xp', label: 'XP' },
      { key: 'lessons_read', label: 'Lessons' },
      { key: 'challenges_solved', label: 'Challenges' },
      { key: 'labs_done', label: 'Labs' },
      { key: 'streak', label: 'Streak' }
    ];

    function rosterXp(r) { return (r.physics_xp || 0) + (r.cs_xp || 0); }

    function sortRoster(rows) {
      var k = rosterState.sort, dir = rosterState.dir;
      return rows.slice().sort(function (a, b) {
        if (k === 'name') {
          return dir * String(a.display_name || '').toLowerCase().localeCompare(String(b.display_name || '').toLowerCase());
        }
        var av, bv;
        if (k === 'xp') { av = rosterXp(a); bv = rosterXp(b); }
        else if (k === 'active') { av = a.updated_at ? new Date(a.updated_at).getTime() : 0; bv = b.updated_at ? new Date(b.updated_at).getTime() : 0; }
        else { av = a[k] || 0; bv = b[k] || 0; }
        return dir * (av - bv) || String(a.display_name || '').localeCompare(String(b.display_name || ''));
      });
    }

    function paintRoster(classId) {
      var body = document.getElementById('roster-body');
      var rows = rosters[classId] || [];
      if (!rows.length) {
        body.innerHTML = emptyState('', 'No students yet',
          'Share the code on the class card above (or the invite link). Summaries appear within a couple of minutes of students studying.');
        return;
      }
      /* summary strip over the FULL roster (search/sort never skew the stats) */
      var totals = rows.reduce(function (acc, r) {
        acc.xp += rosterXp(r);
        acc.lessons += r.lessons_read || 0;
        acc.solved += r.challenges_solved || 0;
        acc.streak = Math.max(acc.streak, r.streak || 0);
        return acc;
      }, { xp: 0, lessons: 0, solved: 0, streak: 0 });
      var maxXp = Math.max.apply(null, rows.map(rosterXp).concat([1]));
      var avgXp = Math.round(totals.xp / rows.length);
      var active7 = rows.filter(function (r) {
        return r.updated_at && (Date.now() - new Date(r.updated_at).getTime()) < 7 * 86400000;
      }).length;
      /* aggregated weak topics — the class-wide "what to re-teach next" list */
      var weakCount = {};
      rows.forEach(function (r) { (r.weak_topics || []).forEach(function (t) { weakCount[t] = (weakCount[t] || 0) + 1; }); });
      var weakTop = Object.keys(weakCount).sort(function (a, b) { return weakCount[b] - weakCount[a]; }).slice(0, 4);

      var stats =
        '<div class="cls-stats">' +
          '<div class="cls-stat"><b>' + rows.length + '</b><span>STUDENTS</span></div>' +
          '<div class="cls-stat"><b>' + totals.xp + '</b><span>TOTAL XP</span></div>' +
          '<div class="cls-stat"><b>' + avgXp + '</b><span>AVERAGE XP</span></div>' +
          '<div class="cls-stat"><b>' + active7 + ' / ' + rows.length + '</b><span>ACTIVE THIS WEEK</span></div>' +
          '<div class="cls-stat"><b>' + totals.solved + '</b><span>CHALLENGES SOLVED</span></div>' +
          '<div class="cls-stat"><b>' + totals.streak + '</b><span>BEST STREAK</span></div>' +
        '</div>';
      var insights = weakTop.length
        ? '<div class="cls-insights"><span class="cls-insights-label">Re-teach next</span>' +
          weakTop.map(function (t) {
            return '<span class="cls-insight-chip" title="' + weakCount[t] + ' student' + (weakCount[t] === 1 ? '' : 's') + ' flagged this topic">' +
              esc(t) + '<i>' + weakCount[t] + '</i></span>';
          }).join('') + '</div>'
        : '';

      var head = '<div class="cls-toolbar">' +
          '<input id="roster-search" class="input cls-search" type="search" placeholder="Search students\u2026" aria-label="Search students" value="' + esc(rosterState.search) + '">' +
          '<span class="tiny muted" id="roster-shown"></span>' +
        '</div>';

      body.innerHTML = stats + insights + head +
        '<div class="table-wrap"><table class="data admin-table"><thead><tr id="roster-head-row"></tr></thead>' +
        '<tbody id="roster-tbody"></tbody></table></div>' +
        '<p class="tiny muted" style="margin:10px 0 0">Summaries are student-pushed (live within ~90 s of activity). ' +
        'Click a column header to sort. Counts only \u2014 Nerdlyy never shares student code, notes or answers with anyone.</p>';

      function paintHead() {
        var tr = document.getElementById('roster-head-row');
        if (!tr) return;
        tr.innerHTML = ROSTER_COLS.map(function (c) {
          var on = rosterState.sort === c.key;
          var arrow = on ? (rosterState.dir === -1 ? ' \u25BC' : ' \u25B2') : '';
          var w = c.key === 'xp' ? ' style="width:130px"' : c.key === 'lessons_read' ? ' style="width:80px"' : c.key === 'challenges_solved' ? ' style="width:100px"' : c.key === 'labs_done' ? ' style="width:70px"' : c.key === 'streak' ? ' style="width:80px"' : '';
          return '<th class="cls-th-sort" data-sort="' + c.key + '"' + w + (on ? ' aria-sort="' + (rosterState.dir === -1 ? 'descending' : 'ascending') + '"' : '') + '>' + c.label + arrow + '</th>';
        }).join('') + '<th class="cls-th-sort" data-sort="active"' + (rosterState.sort === 'active' ? ' aria-sort="' + (rosterState.dir === -1 ? 'descending' : 'ascending') + '"' : '') + '>Active' + (rosterState.sort === 'active' ? (rosterState.dir === -1 ? ' \u25BC' : ' \u25B2') : '') + '</th>' +
          '<th>Weak topics</th><th style="width:90px"></th>';
        tr.querySelectorAll('.cls-th-sort').forEach(function (th) {
          th.addEventListener('click', function () {
            var k = th.getAttribute('data-sort');
            if (rosterState.sort === k) rosterState.dir = -rosterState.dir;
            else { rosterState.sort = k; rosterState.dir = (k === 'name') ? 1 : -1; }
            paintHead();
            paintRows();
          });
        });
      }

      /* medals always reflect XP rank over the FULL roster, whatever the view */
      var xpRank = {};
      rows.slice().sort(function (a, b) { return rosterXp(b) - rosterXp(a); }).forEach(function (r, i) { xpRank[r.user_id] = i; });

      function paintRows() {
        var q = rosterState.search.trim().toLowerCase();
        var shown = q ? rows.filter(function (r) { return String(r.display_name || '').toLowerCase().indexOf(q) !== -1; }) : rows;
        var ordered = sortRoster(shown);
        var shownEl = document.getElementById('roster-shown');
        if (shownEl) shownEl.textContent = q ? (ordered.length + ' of ' + rows.length + ' students') : '';
        var medals = ['1st', '2nd', '3rd'];
        var tb = document.getElementById('roster-tbody');
        if (!tb) return;
        if (!ordered.length) {
          tb.innerHTML = '<tr><td colspan="9" class="small muted" style="padding:14px 0">No student matches \u201C' + esc(rosterState.search) + '\u201D.</td></tr>';
          return;
        }
        tb.innerHTML = ordered.map(function (r) {
          var rank = xpRank[r.user_id];
          var last = fmtActive(r.updated_at);
          var stale = !last || (Date.now() - new Date(r.updated_at).getTime()) > 7 * 86400000;
          var xp = rosterXp(r);
          return '<tr>' +
            '<td><div class="cls-student-cell">' +
              (rank < 3 ? '<span class="cls-medal">' + medals[rank] + '</span>' : '<span class="cls-medal">#' + (rank + 1) + '</span>') +
              '<img class="cls-ava" src="' + avatarFor(r.user_id) + '" alt="" loading="lazy">' +
              '<div><strong>' + esc(r.display_name) + '</strong>' +
                (last ? '<div class="tiny muted' + (stale ? ' cls-stale' : '') + '">active ' + esc(last) + (stale ? ' \u00B7 stale' : '') + '</div>' : '<div class="tiny muted">never synced</div>') + '</div>' +
            '</div></td>' +
            '<td><div class="cls-xp-wrap"><span class="cls-xp-num">' + xp + '</span>' +
              '<span class="cls-xp-bar"><span class="cls-xp-fill" style="width:' + Math.max(3, Math.round((100 * xp) / maxXp)) + '%"></span></span>' +
              '<span class="tiny muted">' + r.physics_xp + ' phys \u00B7 ' + r.cs_xp + ' cs</span></div></td>' +
            '<td>' + (r.lessons_read || 0) + '</td>' +
            '<td>' + (r.challenges_solved || 0) + '</td><td>' + (r.labs_done || 0) + '</td>' +
            '<td><span class="cls-streak">' + (r.streak ? r.streak + 'd' : '\u2014') + '</span></td>' +
            '<td>' + (last ? esc(last) : '\u2014') + '</td>' +
            '<td>' + ((r.weak_topics || []).length
              ? r.weak_topics.map(function (t) { return '<span class="badge badge-warn weak-topic">' + esc(t) + '</span>'; }).join(' ')
              : '<span class="tiny muted">\u2014</span>') + '</td>' +
            '<td><button type="button" class="btn btn-ghost btn-sm roster-kick" data-user="' + esc(r.user_id) + '">Remove</button></td>' +
            '</tr>';
        }).join('');
        tb.querySelectorAll('.roster-kick').forEach(function (b) {
          b.addEventListener('click', function () {
            if (!window.confirm('Remove this student from the class? Their own progress is untouched.')) return;
            N.classroom.kick(classId, b.getAttribute('data-user')).then(function (ok) {
              if (ok) loadRoster(classId);
              U.toast(ok ? 'Removed.' : 'Could not remove \u2014 try again.', ok ? 'ok' : 'warn');
            });
          });
        });
      }

      var searchEl = document.getElementById('roster-search');
      if (searchEl) searchEl.addEventListener('input', function () {
        rosterState.search = searchEl.value;
        paintRows();
      });
      paintHead();
      paintRows();
    }

    document.getElementById('create-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = document.getElementById('create-name');
      var subject = document.getElementById('create-subject');
      var status = document.getElementById('create-status');
      status.innerHTML = '<p class="small muted">Creating…</p>';
      N.classroom.createClass(name.value, subject.value).then(function (cls) {
        name.value = '';
        status.innerHTML = '<div class="note note-ok"><p><strong>' + esc(cls.name) + '</strong> created — code ' +
          '<strong class="class-code-big">' + esc(cls.code) + '</strong>. Share it (or the invite link ' +
          '<code>class.html?join=' + esc(cls.code) + '</code>) with your students.</p></div>';
        renderTeacher();
      }).catch(function (err) {
        status.innerHTML = '<div class="note note-warn"><p>' + esc(N.classroom.studentSafe(err)) + '</p></div>';
      });
    });
    document.getElementById('teacher-refresh').addEventListener('click', renderTeacher);
    document.getElementById('roster-refresh').addEventListener('click', function () {
      var id = document.getElementById('roster-panel').getAttribute('data-class');
      if (id) loadRoster(id);
    });
    document.getElementById('roster-print').addEventListener('click', function () {
      var panel = document.getElementById('roster-panel');
      if (panel.hidden) { U.toast('Open a class board first, then print.', 'warn'); return; }
      window.print();
    });
    document.getElementById('roster-csv').addEventListener('click', function () {
      var id = document.getElementById('roster-panel').getAttribute('data-class');
      var rows = rosters[id] || [];
      if (!rows.length) { U.toast('Nothing to export yet.', 'warn'); return; }
      var blob = new Blob([N.classroom.rosterCsv(rows)], { type: 'text/csv' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'nerdlyy-class-' + id.slice(0, 8) + '.csv';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    });

    /* ---------- auth gating + deep-link join ---------- */
    function render() {
      var configured = N.auth && N.auth.isConfigured && N.auth.isConfigured();
      if (!configured) { setupGate(); return; }
      var s = N.auth.state();
      if (!s.ready) { showGate('<p class="small muted" style="padding:20px 0">Checking your session…</p>'); return; }
      if (!s.user) { signinGate(); return; }
      gate.innerHTML = '';
      content.hidden = false;
      if (deepJoin) {
        var code = deepJoin;
        deepJoin = null;
        document.getElementById('join-code').value = code;
        showView('student');
        /* auto-join after sign-in from an invite link */
        setTimeout(function () {
          N.classroom.joinByCode(code).then(function (row) {
            document.getElementById('join-status').innerHTML =
              '<div class="note note-ok"><p>Joined <strong>' + esc(row.name) + '</strong> — welcome!</p></div>';
            renderStudent();
            N.classroom.pushSnapshot(true);
          }).catch(function () { /* the normal form error path covers it */ });
        }, 300);
        return;
      }
      showView(tabStudent.classList.contains('lb-tab-active') ? 'student' : 'teacher');
    }

    N.auth.onChange(function () { render(); });
    render();
  });
})(window.NERDLYY = window.NERDLYY || {});
