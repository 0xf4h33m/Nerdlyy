/* Nerdlyy — Achievements page: XP level, streaks, 4-week activity heat strip,
   badge gallery and recent XP log. Data comes from N.progress.gamification()
   and js/core/achievements.js. Fully local; sign-in syncs via cloud.js. */
(function (N) {
  'use strict';
  var U = N.utils;

  function flame() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c2.8 3-2.2 4.5 0 8 1.2-1.4 1.8-2.4 2-4 2 2.6 3 4.6 3 6.6A5 5 0 0 1 7 13.6C7 10 10 8 12 3Z"/><path d="M6 21h12"/></svg>';
  }
  function zap() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>';
  }
  function target() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="0.8" fill="currentColor" stroke="none"/></svg>';
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!N.progress || !N.achievements) return;
    N.achievements.evaluate();       // unlock anything already earned
    render();
    N.progress.onChange(render);

    function render() {
      var g = N.progress.gamification();
      var d = N.progress.get();

      /* ---- hero stats ---- */
      var stats = document.getElementById('ach-stats');
      if (stats) {
        var lessons = Object.keys(d.topicsRead).length;
        var labs = Object.keys(d.labsCompleted).length;
        stats.innerHTML =
          tile(zap(), g.xp, 'Total XP', 'tile-gold') +
          tile(flame(), g.streak.current + ' day', 'Current streak' + (g.streak.activeToday ? ' · active today' : ' · study today to keep it!'), 'tile-mint') +
          tile(flame(), g.streak.best + ' day', 'Best streak', 'tile-blue') +
          tile(target(), g.level, 'Level · ' + g.levelName, '');
      }

      /* ---- level bar ---- */
      var lv = document.getElementById('ach-level');
      if (lv) {
        var nextTxt = g.nextLevelXp != null
          ? (g.toNext + ' XP to ' + levelName(g.nextLevelXp))
          : 'Maximum level reached — legend status!';
        lv.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:baseline"><strong style="font-size:1.2rem">Level ' + g.level + ' · ' + U.esc(g.levelName) + '</strong>' +
          '<span class="small muted">' + g.xp + ' XP' + (g.nextLevelXp != null ? ' / ' + g.nextLevelXp : '') + '</span></div>' +
          '<div class="level-bar"><i style="width:' + g.pct + '%"></i></div>' +
          '<p class="tiny muted" style="margin:2px 0 0">' + U.esc(nextTxt) + '</p>' +
          '<p class="tiny muted" style="margin:8px 0 0">Earn XP: lesson +15 · experiment +30 · quiz answer +4 · prediction +5 · flashcard +2 · exam +25 and up · daily study bonus +10.</p>';
      }

      /* ---- heat strip ---- */
      var heat = document.getElementById('ach-heat');
      if (heat) {
        heat.innerHTML = g.heat.map(function (h) {
          return '<span class="hd" data-l="' + h.level + '" title="' + h.day + ': ' + (h.n || 'no') + ' action(s)"></span>';
        }).join('');
      }

      /* ---- badges ---- */
      var grid = document.getElementById('ach-grid');
      if (grid) {
        grid.innerHTML = N.achievements.defs.map(function (def) {
          var at = d.awards[def.id];
          return '<div class="ach ' + (at ? 'is-unlocked' : 'is-locked') + '">' +
            '<span class="ach-ic">' + def.icon + '</span>' +
            '<div class="ach-body"><strong>' + U.esc(def.name) + '</strong><small>' + U.esc(def.desc) + '</small>' +
            (at ? '<small class="ach-when">Unlocked ' + new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) + '</small>' : '') +
            '</div></div>';
        }).join('');
      }

      /* ---- recent XP ---- */
      var log = document.getElementById('ach-xplog');
      if (log) {
        log.innerHTML = g.recentXp.length
          ? g.recentXp.map(function (x) {
              return '<div class="exam-result-chapter"><span class="lbl">' + U.esc(x.reason) + '</span>' +
                '<span class="bar"><i style="width:' + Math.min(100, x.n * 4) + '%"></i></span>' +
                '<span class="pct">+' + x.n + '</span></div>';
            }).join('')
          : '<p class="small muted" style="margin:4px 0 0">No XP yet — study a lesson or run an experiment to start earning.</p>';
      }
    }

    function tile(icon, n, label, extra) {
      return '<div class="stat-tile ' + extra + '"><div class="n">' + n + '</div><div class="l">' + U.esc(label) + '</div>' +
        '<span style="position:absolute;right:12px;top:12px;width:20px;height:20px;opacity:.5">' + icon + '</span></div>';
    }
    function levelName(xp) {
      var names = ['Curious Beginner', 'Lab Rookie', 'Apprentice Physicist', 'Lab Technician', 'Young Scientist', 'Physics Explorer', 'Principal Investigator', 'Physics Legend'];
      var th = [0, 100, 250, 500, 850, 1300, 1900, 2600];
      for (var i = th.length - 1; i >= 0; i--) if (xp >= th[i]) return names[i];
      return names[0];
    }
  });
})(window.NERDLYY = window.NERDLYY || {});
