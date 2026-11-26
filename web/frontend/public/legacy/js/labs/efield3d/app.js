/* Nerdlyy — Electric Field Lines 3D lab application: state, controls, live
   measurements, guided prediction trial, quiz. Physics: N.physics.efield (pure
   2D superposition) for the graph and trial; the 3D scene exposes the same
   Coulomb sums (display-layer sampling, 1 unit = 1 m) via scene.fieldAt and
   scene.getState. Scene: N.labs.efield3dScene. */
(function (N) {
  'use strict';
  var U = N.utils, EF = N.physics.efield;
  var scene = null, graph = null;

  var K = 8.99e9, UQ = 1e-6;

  var DEFAULTS = { preset: 'single', q1: 3, q2: 3, showLines: true, showSlices: true, labels: true, showTest: true };

  var S = {
    params: { preset: DEFAULTS.preset, q1: DEFAULTS.q1, q2: DEFAULTS.q2 },
    toggles: { showLines: true, showSlices: true, labels: true, showTest: true },
    trials: []
  };

  var G = {};
  var debounceTimer = null;

  document.addEventListener('DOMContentLoaded', function () {
    ['preset', 'q1', 'q2', 'q1-val', 'q2-val',
     'btn-drop', 'btn-clear', 'btn-reset',
     't-test', 't-lines', 't-slices', 't-labels',
     'cam-free', 'cam-top', 'cam-front', 'cam-reset',
     'm-e', 'm-f', 'm-lines', 'm-epot',
     'graph-canvas', 'sim-stage', 'sim-badge', 'graph-note',
     'predict-input', 'run-trial', 'guided-body', 'guided-summary',
     'show-why', 'why-box', 'quiz-box', 'complete-btn', 'assume-btn', 'modal-back'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (!G['sim-stage']) return;

    scene = N.labs.efield3dScene.create(G['sim-stage'], { onTestMove: refreshMeasurements });
    if (!scene) {
      var note = document.createElement('div');
      note.className = 'note note-warn';
      note.innerHTML = '<p>3D view unavailable in this browser (WebGL disabled). Measurements, graph and the guided experiment remain fully functional.</p>';
      G['sim-stage'].parentNode.insertBefore(note, G['sim-stage'].nextSibling);
    } else {
      scene.cameraPreset('free');
    }

    bindPair('q1', function (v) { return fmtQ(v); });
    bindPair('q2', function (v) { return fmtQ(v); });

    if (G['preset']) {
      G['preset'].addEventListener('change', function () {
        S.params.preset = G['preset'].value;
        rebuild();
        updateGraph();
      });
    }

    [['t-lines', 'showLines'], ['t-slices', 'showSlices'], ['t-labels', 'labels'], ['t-test', 'showTest']].forEach(function (pr) {
      var el = G[pr[0]];
      if (!el) return;
      el.checked = S.toggles[pr[1]];
      el.addEventListener('change', function () {
        S.toggles[pr[1]] = el.checked;
        rebuild();
      });
    });

    bindBtn('btn-drop', function () {
      if (scene) { scene.dropTestCharge(); refresh(); }
    });
    bindBtn('btn-clear', function () { if (scene) scene.clearTrails(); });
    bindBtn('btn-reset', function () {
      S.params = { preset: DEFAULTS.preset, q1: DEFAULTS.q1, q2: DEFAULTS.q2 };
      S.toggles = { showLines: true, showSlices: true, labels: true, showTest: true };
      if (G['preset']) G['preset'].value = DEFAULTS.preset;
      if (G['q1']) G['q1'].value = String(DEFAULTS.q1);
      if (G['q2']) G['q2'].value = String(DEFAULTS.q2);
      if (G['q1-val']) G['q1-val'].textContent = fmtQ(DEFAULTS.q1);
      if (G['q2-val']) G['q2-val'].textContent = fmtQ(DEFAULTS.q2);
      ['t-lines', 't-slices', 't-labels', 't-test'].forEach(function (id) { if (G[id]) G[id].checked = true; });
      rebuild(); updateGraph(); refresh();
      U.toast('Scene reset to the default configuration.', 'info');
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
    bindBtn('complete-btn', function () { N.progress.markLabComplete('efield-3d'); refreshComplete(); });
    bindBtn('assume-btn', function () { G['modal-back'].classList.remove('hidden'); });
    bindBtn('modal-back', function (e) { if (e.target === G['modal-back']) G['modal-back'].classList.add('hidden'); });
    var mc = G['modal-back'] ? G['modal-back'].querySelector('.modal-close') : null;
    if (mc) mc.addEventListener('click', function () { G['modal-back'].classList.add('hidden'); });
    window.addEventListener('pagehide', function () { if (scene && scene.base) scene.base.dispose(); });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: 'efield-3d',
        title: 'Field lines and superposition — check your understanding',
        questions: [
          {
            q: 'Field lines are drawn leaving a positive charge. What is the exact convention they encode?',
            options: ['They show the direction a POSITIVE test charge would be pushed', 'They show the direction an electron moves', 'They connect equal-potential points', 'They show where the field is strongest'],
            answer: 0,
            explain: 'E points away from + and toward −, and F = qE on a positive test charge. (An electron, being negative, drifts the other way — a common trap.) The force card in the lab follows this convention: q = +1 µC.'
          },
          {
            q: 'Two drawings show the same charge. In the second, the lines near a point are twice as crowded. The field there is…',
            options: ['the same — line spacing is artistic', 'four times stronger', 'stronger — roughly proportional to the crowding', 'weaker'],
            answer: 2,
            explain: 'Line density is the qualitative face of field strength: where lines crowd together E is larger, where they spread E is smaller. The exact value is always E = kq/r² — read it from the measurement cards, not from the art.'
          },
          {
            q: 'Far from a dipole (r much bigger than the charge separation), its field falls off as…',
            options: ['1/r², like a single charge', '1/r (like potential)', '1/r³ — the + and − contributions nearly cancel', 'it stays constant'],
            answer: 2,
            explain: 'At a far point the two Coulomb terms almost cancel; the surviving difference scales as 2kqd/r³. That is why dipole fields die much faster than single-charge fields — watch the dipole\'s lines close on themselves far away.'
          }
        ]
      });
    }

    rebuild();
    updateGraph();
    refreshComplete();
    refresh();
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

  function fmtQ(v) {
    var s = v > 0 ? '+' : (v < 0 ? '\u2212' : '');
    return s + U.fmt(Math.abs(v), 1) + ' µC';
  }

  /* slider input fires continuously — rebuild lines at most every 150 ms */
  function debounceSync() {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(function () { rebuild(); updateGraph(); refresh(); }, 150);
  }

  function preset(mode) { if (scene) scene.cameraPreset(mode); }

  function rebuild() {
    if (!scene) return;
    scene.setScene(S.params.preset, {
      q1: S.params.q1, q2: S.params.q2,
      showLines: S.toggles.showLines, showSlices: S.toggles.showSlices,
      labels: S.toggles.labels, showTest: S.toggles.showTest
    });
    refresh();
  }

  /* ---------- live measurements ---------- */
  function refreshMeasurements() { refresh(); }

  function refresh() {
    var st = scene ? scene.getState() : { test: null, e: null, fMag: null, potential: null, lines: 0 };

    if (G['m-lines']) G['m-lines'].innerHTML = st.lines + ' <span class="unit">· 16 per charge</span>';
    if (st.test && st.e) {
      if (G['m-e']) G['m-e'].innerHTML = U.fmt(st.e.mag, 0) + ' <span class="unit">N/C</span>';
      if (G['m-f']) G['m-f'].innerHTML = U.fmt(st.fMag * 1000, 2) + ' <span class="unit">mN</span>';
      if (G['m-epot']) G['m-epot'].innerHTML = U.fmt(st.potential / 1000, 2) + ' <span class="unit">kV</span>';
    } else {
      if (G['m-e']) G['m-e'].innerHTML = '— <span class="unit">N/C</span>';
      if (G['m-f']) G['m-f'].innerHTML = '— <span class="unit">mN</span>';
      if (G['m-epot']) G['m-epot'].innerHTML = '— <span class="unit">kV</span>';
    }

    if (G['sim-badge']) {
      var names = { single: 'Single + charge', dipole: 'Dipole', like: 'Two like charges', quad: 'Quadrupole' };
      G['sim-badge'].textContent = (names[S.params.preset] || S.params.preset) +
        ' · q\u2081 = ' + fmtQ(S.params.q1) + ' · q\u2082 = ' + fmtQ(S.params.q2) +
        (st.test && st.e ? ' · E = ' + U.fmt(st.e.mag, 0) + ' N/C at test charge' : ' · drop a test charge');
    }

    if (graph) {
      // marker at the test-charge distance for the single-charge reference curve
      if (st.test && st.e && S.params.preset === 'single') {
        var r = Math.sqrt(st.test.x * st.test.x + st.test.y * st.test.y + st.test.z * st.test.z);
        if (r >= 1 && r <= 10) graph.setMarker(r, st.e.mag, '#172747');
        else graph.clearMarker();
      } else graph.clearMarker();
      graph.draw();
    }
  }

  /* ---------- graph: E = k q / r^2 for the single-charge reference ---------- */
  function updateGraph() {
    if (!G['graph-canvas']) return;
    if (!graph && N.Graph) graph = new N.Graph(G['graph-canvas']);
    if (!graph) return;
    var qC = Math.abs(S.params.q1) * UQ;
    var pts = [];
    for (var r = 1; r <= 10.001; r += 0.5) {
      // pure module superposition (2D engine, radial case): E of one charge
      var e = EF.fieldOfCharge(qC, 0, 0, r, 0);
      pts.push({ x: r, y: e.mag });
    }
    graph.setSeries([{ points: pts, color: '#FF6B50', label: 'E = k q / r\u00b2 (|q\u2081| = ' + U.fmt(Math.abs(S.params.q1), 1) + ' µC)' }],
      { xLabel: 'distance r (m)', yLabel: 'E (N/C)' });
    if (G['graph-note']) {
      G['graph-note'].textContent = S.params.preset === 'single'
        ? 'Marker sits at your test charge — twice as far, a quarter of the field.'
        : 'Reference curve for |q\u2081| — the multi-charge scene adds every contribution as vectors.';
    }
    graph.draw();
  }

  /* ---------- guided investigation: predict E at r = 3 m from q = +3 µC ---------- */
  function runGuidedTrial() {
    var pred = parseFloat(G['predict-input'] ? G['predict-input'].value : '');
    if (!isFinite(pred) || pred < 0) {
      U.toast('Enter your predicted field strength in N/C first (0 or a positive number).', 'warn');
      if (G['predict-input']) { G['predict-input'].focus(); G['predict-input'].classList.add('err'); }
      return;
    }
    if (G['predict-input']) G['predict-input'].classList.remove('err');
    // exact answer via the pure module: E = k q / r^2 at r = 3 m, q = 3 µC
    var actual = EF.fieldOfCharge(3 * UQ, 0, 0, 3, 0).mag;
    var err = actual > 0 ? Math.abs(actual - pred) / actual * 100 : 0;
    S.trials.push({ q: 3, r: 3, predicted: pred, actual: actual, err: err });
    N.progress.recordPrediction('efield-3d', { qC: 3e-6, r: 3, predicted: pred, actual: actual });
    renderTrials();
    U.toast('Prediction recorded — compare it with E = k q / r\u00b2.', 'info');
  }

  function renderTrials() {
    if (!G['guided-body']) return;
    G['guided-body'].innerHTML = S.trials.map(function (tr, i) {
      return '<tr>' +
        '<td class="txt">' + (i + 1) + '</td>' +
        '<td>' + U.fmt(tr.q, 0) + '</td>' +
        '<td>' + U.fmt(tr.r, 0) + '</td>' +
        '<td>' + U.fmt(tr.predicted, 0) + '</td>' +
        '<td>' + U.fmt(tr.actual, 0) + '</td>' +
        '<td>' + U.fmt(tr.err, 1) + '%</td></tr>';
    }).join('');
    if (G['guided-summary']) {
      G['guided-summary'].innerHTML = S.trials.length
        ? 'Trials: <strong>' + S.trials.length + '</strong> — k q / r\u00b2 nails every one. At 3 m from 3 µC the answer is \u2248 3 000 N/C.'
        : '<span class="muted">No trials yet. Predict |E| in N/C, then record the trial.</span>';
    }
    if (S.trials.length >= 3 && G['show-why']) G['show-why'].classList.remove('hidden');
  }

  function refreshComplete() {
    var done = N.progress.isLabComplete('efield-3d');
    if (G['complete-btn']) {
      G['complete-btn'].className = 'btn ' + (done ? 'btn-ok' : 'btn-ghost');
      G['complete-btn'].innerHTML = done ? U.icon('check') + ' Completed — tap to undo' : 'Mark this experiment as completed';
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
