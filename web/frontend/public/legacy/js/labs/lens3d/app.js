/* Nerdlyy — Lens Ray Tracing 3D lab application: state, controls, measurements,
   guided prediction trial, quiz. Physics: N.physics.optics (thin lens, pure)
   · Scene: N.labs.lens3dScene. The app owns the sign of f (lens-type select);
   the slider carries |f| and the select decides convex (+) / concave (−). */
(function (N) {
  'use strict';
  var U = N.utils, OPT = N.physics.optics;
  var scene = null, graph = null;

  var S = {
    params: { uCm: 30, fMag: 10, fCm: 10, hCm: 6 },
    lensType: 'convex',
    toggles: { showRays: true, showFocal: true, showImage: true, labels: true },
    trials: []
  };

  var G = {};
  var debounceTimer = null;

  document.addEventListener('DOMContentLoaded', function () {
    ['lens-type', 'u', 'f', 'hobj', 'u-val', 'f-val', 'hobj-val',
     't-rays', 't-focal', 't-image', 't-labels',
     'cam-free', 'cam-top', 'cam-front', 'cam-reset',
     'm-di', 'm-hi', 'm-m', 'm-nature',
     'graph-canvas', 'sim-stage', 'sim-badge', 'graph-note',
     'predict-input', 'run-trial', 'guided-body', 'guided-summary',
     'show-why', 'why-box', 'quiz-box', 'complete-btn', 'assume-btn', 'modal-back'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (!G['sim-stage']) return;

    scene = N.labs.lens3dScene.create(G['sim-stage'], {});
    if (!scene) {
      var note = document.createElement('div');
      note.className = 'note note-warn';
      note.innerHTML = '<p>3D view unavailable in this browser (WebGL disabled). Measurements, graph and the guided experiment remain fully functional.</p>';
      G['sim-stage'].parentNode.insertBefore(note, G['sim-stage'].nextSibling);
    } else {
      scene.cameraPreset('free');
    }

    bindPair('u', function (v) { return U.fmt(v, 1) + ' cm'; });
    bindPair('f', function (v) { return fmtF(v); });
    bindPair('hobj', function (v) { return U.fmt(v, 1) + ' cm'; });

    if (G['lens-type']) {
      G['lens-type'].addEventListener('change', function () {
        S.lensType = G['lens-type'].value;
        syncParams();
      });
    }

    [['t-rays', 'showRays'], ['t-focal', 'showFocal'], ['t-image', 'showImage'], ['t-labels', 'labels']].forEach(function (pr) {
      var el = G[pr[0]];
      if (!el) return;
      el.checked = S.toggles[pr[1]];
      el.addEventListener('change', function () {
        S.toggles[pr[1]] = el.checked;
        refresh();
      });
    });

    bindBtn('cam-free', function () { preset('free'); });
    bindBtn('cam-top', function () { preset('top'); });
    bindBtn('cam-front', function () { preset('front'); });
    bindBtn('cam-reset', function () { preset('free'); });

    bindBtn('run-trial', runGuidedTrial);
    bindBtn('show-why', function () {
      G['why-box'].classList.remove('hidden');
      G['show-why'].classList.add('hidden');
    });
    bindBtn('complete-btn', function () { N.progress.markLabComplete('lens-rays-3d'); refreshComplete(); });
    bindBtn('assume-btn', function () { G['modal-back'].classList.remove('hidden'); });
    bindBtn('modal-back', function (e) { if (e.target === G['modal-back']) G['modal-back'].classList.add('hidden'); });
    var mc = G['modal-back'] ? G['modal-back'].querySelector('.modal-close') : null;
    if (mc) mc.addEventListener('click', function () { G['modal-back'].classList.add('hidden'); });
    window.addEventListener('pagehide', function () { if (scene && scene.base) scene.base.dispose(); });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: 'lens-rays-3d',
        title: 'Thin lenses — check your understanding',
        questions: [
          {
            q: 'A convex lens has f = +10 cm. The object sits at u = 30 cm. The image is…',
            options: ['virtual, upright, magnified', 'real, inverted, reduced (m = −0.5)', 'real, upright, same size', 'at infinity'],
            answer: 1,
            explain: '1/30 + 1/v = 1/10 gives v = 15 cm (> 0, real) and m = −15/30 = −0.5: real, inverted, half size. In the 3D lab the three coral rays cross exactly there.'
          },
          {
            q: 'A concave (diverging) lens — object anywhere on the object side. The image is always…',
            options: ['real and inverted', 'virtual, upright and diminished', 'at infinity', 'real, upright, magnified'],
            answer: 1,
            explain: 'With f < 0, 1/v = 1/f − 1/u is always negative: v < 0 (virtual), m between 0 and 1 (upright, reduced). That is why a diverging lens is safe to look through — it never focuses a real image on your retina.'
          },
          {
            q: 'The magnification comes out negative (m < 0). That means the image is…',
            options: ['virtual', 'inverted relative to the object', 'smaller than the object', 'closer to the lens than the object'],
            answer: 1,
            explain: 'm = h_i/h_o. A negative m flips the sign of the height: the arrow points down — inverted. (For a thin lens a real image from a single converging lens is always inverted, and a virtual one always upright.)'
          }
        ]
      });
    }

    buildGraph();
    refreshComplete();
    syncParams();
    // test hook: lets automated browser checks read the live scene
    window.__nerdlyyLab = scene;
  });

  /* ---------- helpers ---------- */
  function bindBtn(id, fn) { if (G[id]) G[id].addEventListener('click', fn); }

  function bindPair(id, fmt) {
    if (!G[id] || !G[id + '-val']) return;
    var upd = function () {
      G[id + '-val'].textContent = fmt(parseFloat(G[id].value));
      debounceSync();
    };
    G[id].addEventListener('input', upd);
    upd();
  }

  function fmtF(mag) {
    return (S.lensType === 'concave' ? '\u2212' : '+') + U.fmt(mag, 1) + ' cm';
  }

  /* slider input fires continuously — rebuild the scene at most every 150 ms */
  function debounceSync() {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(syncParams, 150);
  }

  function preset(mode) { if (scene) scene.cameraPreset(mode); }

  function syncParams() {
    if (G['u']) S.params.uCm = parseFloat(G['u'].value);
    if (G['f']) S.params.fMag = parseFloat(G['f'].value);
    if (G['hobj']) S.params.hCm = parseFloat(G['hobj'].value);
    S.params.fCm = S.lensType === 'concave' ? -S.params.fMag : S.params.fMag;
    if (G['f-val'] && G['f']) G['f-val'].textContent = fmtF(S.params.fMag);
    refresh();
  }

  function solution() { return OPT.solve(S.params.fCm, S.params.uCm, S.params.hCm); }

  /* 1/u vs 1/v — the thin lens equation is a straight line in reciprocals.
     Convex: plot 1/v = 1/f − 1/u on the real branch (u ≥ f, y ≥ 0).
     Concave: every v < 0, so plot |1/v| = 1/u + 1/|f| (also a straight line). */
  function buildGraph() {
    if (!G['graph-canvas'] || !N.Graph) return;
    graph = new N.Graph(G['graph-canvas']);
  }

  function graphSeries() {
    var f = S.params.fCm, pts = [];
    var convex = f > 0;
    var u0 = convex ? Math.max(15, f + 0.25) : 15;
    for (var k = 0; k <= 48; k++) {
      var u = u0 + (60 - u0) * k / 48;
      var y = convex ? (1 / f - 1 / u) : (1 / u - 1 / f);
      pts.push({ x: 1 / u, y: y });
    }
    return pts;
  }

  function refresh() {
    var sol = solution();
    var f = S.params.fCm;

    if (G['m-di']) G['m-di'].innerHTML = sol.infinity ? '∞' : U.fmt(sol.di, 1) + ' <span class="unit">cm</span>';
    if (G['m-hi']) G['m-hi'].innerHTML = sol.infinity ? '∞' : U.fmt(sol.hi, 1) + ' <span class="unit">cm</span>';
    if (G['m-m']) G['m-m'].innerHTML = sol.infinity ? '∞' : U.fmt(sol.m, 2) + ' <span class="unit">×</span>';
    if (G['m-nature']) G['m-nature'].innerHTML = sol.infinity ? 'Image at infinity' : sol.nature;

    if (scene) {
      scene.setState({
        uCm: S.params.uCm, fCm: f, hCm: S.params.hCm,
        showRays: S.toggles.showRays, showFocal: S.toggles.showFocal,
        showImage: S.toggles.showImage, labels: S.toggles.labels
      });
    }

    if (graph) {
      var label = f > 0 ? '1/v = 1/f − 1/u' : '1/|v| = 1/u + 1/|f|';
      graph.setSeries([{ points: graphSeries(), color: '#FF6B50', label: label }],
        { xLabel: '1/u (cm\u207b\u00b9)', yLabel: f > 0 ? '1/v (cm\u207b\u00b9)' : '1/|v| (cm\u207b\u00b9)' });
      if (!sol.infinity && isFinite(sol.di) && sol.di !== 0) {
        var my = f > 0 ? 1 / sol.di : Math.abs(1 / sol.di);
        if (my >= 0) graph.setMarker(1 / S.params.uCm, my, '#172747');
        else graph.clearMarker();
      } else graph.clearMarker();
      graph.draw();
      if (G['graph-note']) {
        G['graph-note'].textContent = f > 0
          ? (sol.di > 0 ? 'Marker at the current (1/u, 1/v) — real image branch.' : 'Virtual image: 1/v < 0 lies off this plot (y ≥ 0 here).')
          : 'Diverging lens: v is negative, so the magnitude 1/|v| is plotted — still a straight line.';
      }
    }

    if (G['sim-badge']) {
      G['sim-badge'].textContent = sol.infinity
        ? 'u = f — image at infinity'
        : 'd\u2080 = ' + U.fmt(S.params.uCm, 0) + ' cm · f = ' + fmtF(S.params.fMag) + ' · ' + sol.nature;
    }
  }

  /* ---------- guided investigation: predict d_i ---------- */
  function runGuidedTrial() {
    var pred = parseFloat(G['predict-input'] ? G['predict-input'].value : '');
    var sol = solution();
    if (sol.infinity) {
      U.toast('The object is at the focal point — the image is at infinity. Slide u off f first.', 'warn');
      return;
    }
    if (!isFinite(pred)) {
      U.toast('Enter your predicted image distance in centimetres first (negative for a virtual image).', 'warn');
      if (G['predict-input']) { G['predict-input'].focus(); G['predict-input'].classList.add('err'); }
      return;
    }
    if (G['predict-input']) G['predict-input'].classList.remove('err');
    var err = Math.abs(sol.di) > 1e-9 ? Math.abs(sol.di - pred) / Math.abs(sol.di) * 100 : (pred === 0 ? 0 : 100);
    S.trials.push({ u: S.params.uCm, f: S.params.fCm, predicted: pred, actual: sol.di, err: err });
    N.progress.recordPrediction('lens-rays-3d', { uCm: S.params.uCm, fCm: S.params.fCm, predicted: pred, actual: sol.di });
    renderTrials();
    U.toast('Prediction recorded — compare it with 1/d\u2080 + 1/d\u2081 = 1/f.', 'info');
  }

  function renderTrials() {
    if (!G['guided-body']) return;
    G['guided-body'].innerHTML = S.trials.map(function (tr, i) {
      return '<tr>' +
        '<td class="txt">' + (i + 1) + '</td>' +
        '<td>' + U.fmt(tr.u, 1) + '</td>' +
        '<td>' + U.fmt(tr.f, 1) + '</td>' +
        '<td>' + U.fmt(tr.predicted, 1) + '</td>' +
        '<td>' + U.fmt(tr.actual, 1) + '</td>' +
        '<td>' + U.fmt(tr.err, 1) + '%</td></tr>';
    }).join('');
    if (G['guided-summary']) {
      G['guided-summary'].innerHTML = S.trials.length
        ? 'Trials: <strong>' + S.trials.length + '</strong> — the reciprocals add, the distances do not. d\u2080 = 2f is the one distance where |m| = 1.'
        : '<span class="muted">No trials yet. Predict d\u2081 in cm (negative if virtual), then record the trial.</span>';
    }
    if (S.trials.length >= 3 && G['show-why']) G['show-why'].classList.remove('hidden');
  }

  function refreshComplete() {
    var done = N.progress.isLabComplete('lens-rays-3d');
    if (G['complete-btn']) {
      G['complete-btn'].className = 'btn ' + (done ? 'btn-ok' : 'btn-ghost');
      G['complete-btn'].innerHTML = done ? U.icon('check') + ' Completed — tap to undo' : 'Mark this experiment as completed';
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
