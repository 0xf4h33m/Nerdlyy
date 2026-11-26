/* Nerdlyy — home page: progress panel and AI teacher entry point. */
(function (N) {
  'use strict';
  var U = N.utils;
  document.addEventListener('DOMContentLoaded', function () {
    // progress panel
    var prog = document.getElementById('home-progress');
    if (prog) {
      renderProgress(prog);
      N.progress.onChange(function () { renderProgress(prog); });
    }

  });

  function renderProgress(box) {
    var s = N.progress.summary({ topics: Object.keys(N.data.TOPICS).length, labs: Object.keys(N.data.LABS).length });
    if (s.topicsRead === 0 && s.labsDone === 0) {
      box.innerHTML =
        '<p class="small muted" style="margin:0 0 12px">You have not studied anything here yet — and that is fine. ' +
        'Open any lesson or lab and Nerdlyy will remember your progress on this device (LocalStorage only).</p>' +
        '<div class="btn-row"><a class="btn btn-ghost btn-sm" href="curriculum.html">Start with Measurements</a></div>';
      return;
    }
    var tPct = Math.round(100 * s.topicsRead / s.topicsTotal);
    var lPct = Math.round(100 * s.labsDone / s.labsTotal);
    box.innerHTML =
      '<div style="display:grid;gap:14px">' +
        '<div><div class="small" style="display:flex;justify-content:space-between"><span>Lessons studied</span><span class="mono">' + s.topicsRead + ' / ' + s.topicsTotal + '</span></div><div class="pbar" style="margin-top:6px"><i style="width:' + tPct + '%"></i></div></div>' +
        '<div><div class="small" style="display:flex;justify-content:space-between"><span>Experiments completed</span><span class="mono">' + s.labsDone + ' / ' + s.labsTotal + '</span></div><div class="pbar" style="margin-top:6px"><i style="width:' + lPct + '%"></i></div></div>' +
        '<div class="btn-row"><a class="btn btn-ghost btn-sm" href="curriculum.html">Continue studying</a><a class="btn btn-ghost btn-sm" href="labs.html">Open a lab</a></div>' +
      '</div>';
  }
  /* AI teacher CTA on the home feature strip */
  var aiCta = document.getElementById('home-ai-cta');
  if (aiCta) aiCta.addEventListener('click', function () {
    if (N.aiTeacher) N.aiTeacher.open();
  });
})(window.NERDLYY = window.NERDLYY || {});
