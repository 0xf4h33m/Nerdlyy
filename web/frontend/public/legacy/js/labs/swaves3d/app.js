/* Nerdlyy — Standing Waves 3D lab application: state, controls, measurements,
   guided investigation, quiz. Physics: N.physics.standingWaves · Scene: N.labs.swaves3dScene.
   A string fixed at both ends: pick T, L, μ and the mode n, and the pattern
   f_n = n·v/2L with v = √(T/μ) locks nodes at x = 0, L/n, 2L/n … L. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.standingWaves;
  var scene = null, graph = null;

  var S = {
    params: { T: 5, L: 1.0, n: 1, A: 1, mu: 0.0008 },   // A in cm, mu in kg/m
    toggles: { showNodes: true, showEnvelope: true, labels: true },
    trials: []
  };

  var G = {};

  document.addEventListener('DOMContentLoaded', function () {
    ['tension', 'length', 'harm', 'amp', 'mu',
     'tension-val', 'length-val', 'harm-val', 'amp-val',
     't-nodes', 't-env', 't-labels',
     'cam-free', 'cam-top', 'cam-side', 'cam-reset',
     'm-f', 'm-lambda', 'm-v', 'm-nodes',
     'graph-canvas', 'sim-stage', 'sim-badge', 'graph-note',
     'predict-input', 'run-trial', 'guided-body', 'guided-summary',
     'show-why', 'why-box', 'quiz-box', 'complete-btn', 'assume-btn', 'modal-back'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (!G['sim-stage']) return;

    scene = N.labs.swaves3dScene.create(G['sim-stage'], {});
    if (!scene) {
      var note = document.createElement('div');
      note.className = 'note note-warn';
      note.innerHTML = '<p>3D view unavailable in this browser (WebGL disabled). Measurements, graph and the guided experiment remain fully functional.</p>';
      G['sim-stage'].parentNode.insertBefore(note, G['sim-stage'].nextSibling);
    }

    bindPair('tension', function (v) { return U.fmt(v, 1) + ' N'; });
    bindPair('length', function (v) { return U.fmt(v, 2) + ' m'; });
    bindPair('harm', function (v) { return U.fmt(v, 0); });
    bindPair('amp', function (v) { return U.fmt(v, 1) + ' cm'; });

    if (G['mu']) G['mu'].addEventListener('change', function () {
      S.params.mu = parseFloat(G['mu'].value);
      refresh();
    });

    [['t-nodes', 'showNodes'], ['t-env', 'showEnvelope'], ['t-labels', 'labels']].forEach(function (pr) {
      var el = G[pr[0]];
      if (!el) return;
      el.checked = S.toggles[pr[1]];
      el.addEventListener('change', function () {
        S.toggles[pr[1]] = el.checked;
        if (scene) scene.setParams(S.toggles);
        refresh();
      });
    });

    bindBtn('cam-free', function () { preset('free'); });
    bindBtn('cam-side', function () { preset('side'); });
    bindBtn('cam-top', function () { preset('top'); });
    bindBtn('cam-reset', function () { preset('free'); });

    bindBtn('run-trial', runGuidedTrial);
    bindBtn('show-why', function () {
      G['why-box'].classList.remove('hidden');
      G['show-why'].classList.add('hidden');
    });
    bindBtn('complete-btn', function () { N.progress.markLabComplete('standing-waves-3d'); refreshComplete(); });
    bindBtn('assume-btn', function () { G['modal-back'].classList.remove('hidden'); });
    bindBtn('modal-back', function (e) { if (e.target === G['modal-back']) G['modal-back'].classList.add('hidden'); });
    var mc = G['modal-back'] ? G['modal-back'].querySelector('.modal-close') : null;
    if (mc) mc.addEventListener('click', function () { G['modal-back'].classList.add('hidden'); });
    window.addEventListener('pagehide', function () { if (scene && scene.base) scene.base.dispose(); });

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: 'standing-waves-3d',
        title: 'Standing waves — check your understanding',
        questions: [
          {
            q: 'The fundamental f₁ = (1/2L)·√(T/μ). What exactly does it count?',
            options: ['the time a wave takes to cross the string and return', 'the lowest frequency whose half-wavelength fits on the string', 'the number of nodes on the string', 'the string\'s weight per metre'],
            answer: 1,
            explain: 'Both fixed ends must be nodes, so the longest fitting wave has λ₁ = 2L. With v = √(T/μ), that gives f₁ = v/λ₁ = v/2L — the lowest note the string can sing.'
          },
          {
            q: 'You double the length of the string, keeping T and μ the same. The fundamental frequency…',
            options: ['doubles', 'halves', 'stays the same', 'quadruples'],
            answer: 1,
            explain: 'f₁ = v/2L — L sits in the denominator, so doubling L halves f₁. Watch the readout as you slide L in the lab: longer string, lower pitch.'
          },
          {
            q: 'Mode n vibrates on the same string. Where do the nodes form?',
            options: ['evenly spaced every L/n, including both fixed ends', 'only at the antinodes', 'at the midpoint only', 'spacing depends on the amplitude A'],
            answer: 0,
            explain: 'The ends are always nodes, and mode n squeezes n half-wavelengths between them: nodes every λ/2 = L/n, giving n + 1 nodes in total. Turn on the node markers and step n up to see it.'
          }
        ]
      });
    }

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
      syncParams();
    };
    G[id].addEventListener('input', upd);
    upd();
  }
  function preset(mode) { if (scene) scene.cameraPreset(mode); }

  function syncParams() {
    if (G['tension']) S.params.T = parseFloat(G['tension'].value);
    if (G['length']) S.params.L = parseFloat(G['length'].value);
    if (G['harm']) S.params.n = parseInt(G['harm'].value, 10);
    // sliders carry centimetres; the model works in metres
    if (G['amp']) S.params.A = parseFloat(G['amp'].value);
    refresh();
  }

  function waveSpeed() { return P.waveSpeed(S.params.T, S.params.mu); }

  function refresh() {
    var v = waveSpeed();
    var h = P.harmonic(S.params.n, S.params.L, v);

    if (G['m-f']) G['m-f'].innerHTML = (h ? U.fmt(h.f, 2) : '—') + ' <span class="unit">Hz</span>';
    if (G['m-lambda']) G['m-lambda'].innerHTML = (h ? U.fmt(h.lambda, 3) : '—') + ' <span class="unit">m</span>';
    if (G['m-v']) G['m-v'].innerHTML = U.fmt(v, 2) + ' <span class="unit">m/s</span>';
    if (G['m-nodes']) G['m-nodes'].innerHTML = h ? h.nodes.length + ' <span class="unit">of which ' + (h.nodes.length - 2) + ' interior</span>' : '—';

    if (scene) scene.setParams({
      n: S.params.n, T: S.params.T, mu: S.params.mu,
      A: S.params.A / 100, L: S.params.L,
      showNodes: S.toggles.showNodes, showEnvelope: S.toggles.showEnvelope, labels: S.toggles.labels
    });

    drawGraph(v, h);
    if (G['sim-badge']) {
      G['sim-badge'].textContent = h
        ? 'n = ' + S.params.n + ' · f = ' + U.fmt(h.f, 1) + ' Hz · ' + h.nodes.length + ' nodes'
        : 'Ready';
    }
  }

  /* harmonic ladder f(n) = n·f1: the allowed frequencies, marker on the current mode */
  function drawGraph(v, h) {
    if (!graph) return;
    var pts = [];
    P.frequencyLadder(v, S.params.L, 6).forEach(function (hh) {
      pts.push({ x: hh.n, y: hh.f });
    });
    graph.setSeries([{ points: pts, color: '#FF6B50', label: 'f\u2099 = n f\u2081' }],
      { xLabel: 'harmonic n', yLabel: 'f (Hz)' });
    if (h) graph.setMarker(S.params.n, h.f, '#172747');
    if (G['graph-note']) {
      G['graph-note'].textContent = 'Static curve: change the mode and the marker steps along the ladder.';
    }
    graph.draw();
  }

  /* ---------- guided investigation: predict f_n ---------- */
  function runGuidedTrial() {
    var pred = parseFloat(G['predict-input'] ? G['predict-input'].value : '');
    var v = waveSpeed();
    var h = P.harmonic(S.params.n, S.params.L, v);
    if (!h) return;
    if (!isFinite(pred) || pred <= 0) {
      U.toast('Enter your predicted frequency in hertz first (a positive number).', 'warn');
      if (G['predict-input']) { G['predict-input'].focus(); G['predict-input'].classList.add('err'); }
      return;
    }
    if (G['predict-input']) G['predict-input'].classList.remove('err');
    var actual = h.f;
    var err = Math.abs(actual - pred) / actual * 100;
    S.trials.push({ T: S.params.T, L: S.params.L, n: S.params.n, predicted: pred, actual: actual, err: err });
    N.progress.recordPrediction('standing-waves-3d', { n: S.params.n, T: S.params.T, L: S.params.L, predicted: pred, actual: actual });
    renderTrials();
    U.toast('Prediction recorded — compare it with f = n·v/2L.', 'info');
  }

  function renderTrials() {
    if (!G['guided-body']) return;
    G['guided-body'].innerHTML = S.trials.map(function (tr, i) {
      return '<tr>' +
        '<td class="txt">' + (i + 1) + '</td>' +
        '<td>' + U.fmt(tr.T, 1) + '</td>' +
        '<td>' + U.fmt(tr.L, 2) + '</td>' +
        '<td>' + tr.n + '</td>' +
        '<td>' + U.fmt(tr.predicted, 2) + '</td>' +
        '<td>' + U.fmt(tr.actual, 2) + '</td>' +
        '<td>' + U.fmt(tr.err, 1) + '%</td></tr>';
    }).join('');
    if (G['guided-summary']) {
      G['guided-summary'].innerHTML = S.trials.length
        ? 'Trials: <strong>' + S.trials.length + '</strong> — f = n·v/2L predicts every one. Equal steps of f₁ up the ladder, n + 1 nodes per mode.'
        : '<span class="muted">No trials yet. Predict the frequency in Hz, then record the trial.</span>';
    }
    if (S.trials.length >= 3 && G['show-why']) G['show-why'].classList.remove('hidden');
  }

  function refreshComplete() {
    var done = N.progress.isLabComplete('standing-waves-3d');
    if (G['complete-btn']) {
      G['complete-btn'].className = 'btn ' + (done ? 'btn-ok' : 'btn-ghost');
      G['complete-btn'].innerHTML = done ? U.icon('check') + ' Completed — tap to undo' : 'Mark this experiment as completed';
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
