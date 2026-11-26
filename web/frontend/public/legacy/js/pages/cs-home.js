/* Nerdlyy CS — home page: live stats, module grid, Python progress panel. */
(function (N) {
  'use strict';
  var U = N.utils;

  document.addEventListener('DOMContentLoaded', function () {
    /* ---------- live stat counts ---------- */
    if (N.csData) {
      var m = document.getElementById('stat-modules');
      if (m) m.textContent = String(N.csData.MODULES.length);
      var l = document.getElementById('stat-lessons');
      if (l) l.textContent = String(N.csData.countTopics);
    }
    if (N.csChallenges) {
      var c = document.getElementById('stat-challenges');
      if (c) c.textContent = N.csChallenges.count + '+';
    }
    if (N.csQuestionBank) {
      var q = document.getElementById('stat-mcqs');
      if (q) q.textContent = String(N.csQuestionBank.count);
    }

    /* ---------- module grid (moved to cs-curriculum.html) ---------- */

    /* ---------- progress panel (CS variant) ---------- */
    var prog = document.getElementById('home-progress');
    if (prog) {
      renderProgress(prog);
      N.progress.onChange(function () { renderProgress(prog); });
    }

    /* ---------- AI teacher CTA ---------- */
    var aiCta = document.getElementById('home-ai-cta');
    if (aiCta) aiCta.addEventListener('click', function () {
      if (N.aiTeacher) N.aiTeacher.open();
    });
  });

  function renderProgress(box) {
    var d = N.progress.get();
    var solved = 0, read = 0;
    Object.keys(d.csChallenges || {}).forEach(function (id) {
      if (d.csChallenges[id] && d.csChallenges[id].solved) solved++;
    });
    read = Object.keys(d.csTopicsRead || {}).length;
    var totalC = (N.csChallenges && N.csChallenges.count) || 219;
    var totalT = (N.csData && N.csData.countTopics) || 35;

    var g = N.progress.gamification();
    var head =
      '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px">' +
        '<span class="small muted">Level ' + g.level + ' · ' + U.esc(g.levelName) + '</span>' +
        '<span class="small mono">' + g.xp + ' XP</span>' +
      '</div>' +
      '<div class="pbar" style="margin-bottom:14px"><i style="width:' + g.pct + '%"></i></div>';

    if (solved === 0 && read === 0) {
      box.innerHTML = head +
        '<p class="small muted" style="margin:0 0 12px">You have not started the Python chapter yet — and that is fine. ' +
        'Open any lesson or challenge and Nerdlyy will remember your progress on this device.</p>' +
        '<div class="btn-row"><a class="btn btn-ghost btn-sm" href="cs-curriculum.html">Start with Module 1</a>' +
        '<a class="btn btn-ghost btn-sm" href="cs-labs.html">Try an easy challenge</a></div>';
      return;
    }
    var cPct = Math.round(100 * solved / totalC);
    var tPct = totalT ? Math.round(100 * read / totalT) : 0;
    box.innerHTML = head +
      '<div style="display:grid;gap:14px">' +
        '<div><div class="small" style="display:flex;justify-content:space-between"><span>Lessons studied</span><span class="mono">' + read + ' / ' + totalT + '</span></div><div class="pbar" style="margin-top:6px"><i style="width:' + tPct + '%"></i></div></div>' +
        '<div><div class="small" style="display:flex;justify-content:space-between"><span>Challenges solved</span><span class="mono">' + solved + ' / ' + totalC + '</span></div><div class="pbar" style="margin-top:6px"><i style="width:' + cPct + '%"></i></div></div>' +
        (g.streak.current ? '<div class="tiny muted">Current streak: <strong>' + g.streak.current + ' day' + (g.streak.current === 1 ? '' : 's') + '</strong> — best ' + g.streak.best + '</div>' : '') +
        '<div class="btn-row"><a class="btn btn-ghost btn-sm" href="cs-curriculum.html">Continue studying</a><a class="btn btn-ghost btn-sm" href="cs-labs.html">Solve a challenge</a></div>' +
      '</div>';
  }
})(window.NERDLYY = window.NERDLYY || {});
