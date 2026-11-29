/* Nerdlyy — Magnetic Flux 3D lab application: state, controls, measurements,
   guided investigation, quiz. Physics: N.physics.magflux · Scene: N.labs.flux3dScene.
   Φ = B A cos θ with a coil you can tilt, resize and spin. When it spins at constant
   ω the flux traces a cosine — the geometry behind every AC generator. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.magflux;
  var scene = null, graph = null;

  var LINES_TOTAL = 9;

  var S = {
    params: { b: 0.5, w: 0.12, h: 0.08, n: 20, theta: 60 },
    anim: { on: false, revPerSec: 0.5, t: 0, phi: null },   // phi null → use theta slider
    toggles: { showB: true, showNormal: true, showProjected: true, labels: true },
    trials: []
  };

  var G = {};

  document.addEventListener('DOMContentLoaded', function () {
    ['b', 'w', 'h', 'n', 'theta', 'b-val', 'w-val', 'h-val', 'n-val', 'theta-val',
     'animate', 'anim-speed', 'anim-speed-row', 'anim-note',
     'm-a', 'm-flux', 'm-link', 'm-proj', 'm-lines',
     't-showb', 't-normal', 't-projected', 't-labels',
     'cam-free', 'cam-top', 'cam-side', 'cam-alongb', 'cam-reset',
     'graph-canvas', 'sim-stage', 'sim-badge', 'graph-note',
     'predict-input', 'run-trial', 'guided-body', 'guided-summary',
     'show-why', 'why-box', 'quiz-box', 'complete-btn', 'assume-btn', 'modal-back'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (!G['sim-stage']) return;

    if (G['graph-canvas'] && N.Graph) graph = new N.Graph(G['graph-canvas']);

    scene = N.labs.flux3dScene.create(G['sim-stage'], { onTick: tick });
    if (!scene) {
      var note = document.createElement('div');
      note.className = 'note note-warn';
      note.innerHTML = '<p>3D view unavailable in this browser (WebGL disabled). Measurements, graph and the guided experiment remain fully functional.</p>';
      G['sim-stage'].parentNode.insertBefore(note, G['sim-stage'].nextSibling);
    }

    bindPair('b', function (v) { return U.fmt(v, 2) + ' T'; });
    bindPair('w', function (v) { return U.fmt(v, 0) + ' cm'; });
    bindPair('h', function (v) { return U.fmt(v, 0) + ' cm'; });
    bindPair('n', function (v) { return U.fmt(v, 0) + ' turns'; });
    bindPair('theta', function (v) { return U.fmt(v, 0) + '\u00b0'; });

    var animBtn = G['animate'];
    if (animBtn) animBtn.addEventListener('click', function () {
      S.anim.on = !S.anim.on;
      animBtn.className = 'btn ' + (S.anim.on ? 'btn-primary' : 'btn-ghost');
      animBtn.textContent = S.anim.on ? 'Stop spinning' : 'Spin the coil';
      if (G['anim-speed-row']) G['anim-speed-row'].classList.toggle('hidden', !S.anim.on);
      if (!S.anim.on) S.anim.phi = null;
      setGraphMode();
      refresh();
    });
    if (G['anim-speed']) {
      G['anim-speed'].addEventListener('input', function () {
        S.anim.revPerSec = parseFloat(G['anim-speed'].value);
        if (G['anim-speed-val']) G['anim-speed-val'].textContent = U.fmt(S.anim.revPerSec, 1) + ' rev/s';
      });
    }

    [['t-showb', 'showB'], ['t-normal', 'showNormal'], ['t-projected', 'showProjected'], ['t-labels', 'labels']].forEach(function (pr) {
      var el = G[pr[0]];
      if (!el) return;
      el.checked = S.toggles[pr[1]];
      el.addEventListener('change', function () {
        S.toggles[pr[1]] = el.checked;
        if (scene) scene.setToggles(S.toggles);
        refresh();
      });
    });

    bindBtn('cam-free', function () { preset('free'); });
    bindBtn('cam-top', function () { preset('top'); });
    bindBtn('cam-side', function () { preset('side'); });
    bindBtn('cam-alongb', function () { preset('alongb'); });
    bindBtn('cam-reset', function () { preset('free'); });

    bindBtn('run-trial', runGuidedTrial);
    bindBtn('show-why', function () {
      G['why-box'].classList.remove('hidden');
      G['show-why'].classList.add('hidden');
    });
    bindBtn('complete-btn', function () { N.progress.markLabComplete('flux-3d'); refreshComplete(); });
    bindBtn('assume-btn', function () { G['modal-back'].classList.remove('hidden'); });
    bindBtn('modal-back', function (e) { if (e.target === G['modal-back']) G['modal-back'].classList.add('hidden'); });
    var mc = G['modal-back'] ? G['modal-back'].querySelector('.modal-close') : null;
    if (mc) mc.addEventListener('click', function () { G['modal-back'].classList.add('hidden'); });
    window.addEventListener('pagehide', function () { if (scene && scene.base) scene.base.dispose(); });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: 'flux-3d',
        title: 'Magnetic flux — check your understanding',
        questions: [
          {
            q: 'The coil\'s normal points exactly along the field (θ = 0°). The flux through the coil is…',
            options: ['zero', 'maximum (Φ = B A)', 'half of maximum', 'undefined'],
            answer: 1,
            explain: 'Φ = B A cos θ and cos 0° = 1 — the whole face of the coil is "seen" by the field. In the 3D view, every field arrow passes straight through the loop.'
          },
          {
            q: 'You turn the coil until its plane is parallel to B (normal ⊥ B, θ = 90°). The flux is now…',
            options: ['maximum', 'B A / 2', 'zero', 'negative'],
            answer: 2,
            explain: 'cos 90° = 0: the field skims along the coil\'s face and nothing threads the loop. Watch the projection window collapse to a line at 90°.'
          },
          {
            q: 'A coil spins at constant speed in a fixed field. Its flux varies like…',
            options: ['a straight line', 'a cosine (Φ = B A cos ωt)', 'a constant', '1/t'],
            answer: 1,
            explain: 'The angle changes as ωt, so Φ(t) = B A cos(ωt) — press "Spin the coil" and watch the graph trace the cosine. A changing flux is what induces an EMF (Faraday\'s law, the next lesson).'
          }
        ]
      });
    }

    setGraphMode();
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
    if (G['b']) S.params.b = parseFloat(G['b'].value);
    // sliders carry centimetres; the model works in metres
    if (G['w']) S.params.w = parseFloat(G['w'].value) / 100;
    if (G['h']) S.params.h = parseFloat(G['h'].value) / 100;
    if (G['n']) S.params.n = parseInt(G['n'].value, 10);
    if (G['theta']) S.params.theta = parseFloat(G['theta'].value);
    refresh();
  }

  function currentPhiRad() {
    if (S.anim.on) return S.anim.phi != null ? S.anim.phi : S.params.theta * Math.PI / 180;
    return S.params.theta * Math.PI / 180;
  }

  function area() { return P.rectArea(S.params.w, S.params.h); }

  function setGraphMode() {
    if (!graph) return;
    if (S.anim.on) {
      graph.setSeries([], { xLabel: 'time t (s)', yLabel: 'Φ (B A)' });
      G['graph-note'] && (G['graph-note'].textContent = 'Live trace while the coil spins: Φ(t) = B A cos(ωt) — the cosine behind AC generators.');
    } else {
      var pts = [];
      for (var t = 0; t <= 90; t += 2) pts.push({ x: t, y: Math.cos(t * Math.PI / 180) });
      graph.setSeries([{ points: pts, color: '#4A7DE0', label: 'Φ / Φ_max = cos θ' }], { xLabel: 'angle θ (°)', yLabel: 'Φ / Φ_max' });
      G['graph-note'] && (G['graph-note'].textContent = 'Static curve: tilt the coil and the marker follows cos θ.');
      graph.draw();
    }
  }

  function refresh() {
    var B = S.params.b, A = area(), th = S.params.theta;
    var phi = S.anim.on ? (S.anim.phi != null ? S.anim.phi : th * Math.PI / 180) : th * Math.PI / 180;
    var phiDeg = phi * 180 / Math.PI;
    var flux = P.flux(B, A, phiDeg);
    var link = P.linkage(B, A, phiDeg, S.params.n);
    var proj = P.projectedArea(A, phiDeg);
    var lines = P.linesThrough(LINES_TOTAL, phiDeg);

    if (G['m-a']) G['m-a'].innerHTML = U.fmt(A * 1e4, 0) + ' <span class="unit">cm²</span>';
    if (G['m-flux']) G['m-flux'].innerHTML = U.fmt(flux * 1000, 3) + ' <span class="unit">mWb</span>';
    if (G['m-link']) G['m-link'].innerHTML = U.fmt(link * 1000, 1) + ' <span class="unit">mWb</span>';
    if (G['m-proj']) G['m-proj'].innerHTML = U.fmt(proj * 1e4, 0) + ' <span class="unit">cm²</span>';
    if (G['m-lines']) G['m-lines'].innerHTML = String(lines) + ' <span class="unit">of ' + LINES_TOTAL + '</span>';

    // scene units: 4.6 units per 30 cm width scale — keep a fixed mapping
    var wUnits = 4.6 * (S.params.w / 0.30);
    var hUnits = wUnits * (S.params.h / Math.max(1e-9, S.params.w));
    if (scene) scene.setCoil({
      phi: phi, bMag: B, nTurns: S.params.n,
      wUnits: Math.max(1.6, Math.min(6.4, wUnits)),
      hUnits: Math.max(1.0, Math.min(4.4, hUnits)),
      fracLines: Math.abs(Math.cos(phi))
    });

    if (!S.anim.on && graph) { graph.setMarker(th, Math.cos(phi), '#172747'); graph.draw(); }
    updateBadge(flux, phiDeg);
  }

  var trace = { t0: 0, pts: [], lastPush: -1 };
  function tick(dt) {
    if (!S.anim.on) return;
    S.anim.t += dt;
    var omega = S.anim.revPerSec * 2 * Math.PI;
    S.anim.phi = omega * S.anim.t;
    refresh();
    if (graph) {
      var fluxNorm = Math.cos(S.anim.phi);
      var period = 2 * Math.PI / omega;
      if (!trace.t0 || S.anim.t - trace.t0 > 2 * period) { trace.t0 = S.anim.t; trace.pts = []; }
      var tt = S.anim.t - trace.t0;
      var key = Math.round(tt * 60);
      if (key !== trace.lastPush) {
        trace.lastPush = key;
        trace.pts.push({ x: tt, y: fluxNorm });
        if (trace.pts.length > 320) trace.pts.shift();
        graph.setSeries([{ points: trace.pts, color: '#4A7DE0', label: 'Φ / Φ_max = cos(ωt)' }], { xLabel: 'time t (s)', yLabel: 'Φ / Φ_max' });
        graph.draw();
      }
    }
  }

  function updateBadge(flux, phiDeg) {
    if (!G['sim-badge']) return;
    if (S.anim.on) G['sim-badge'].textContent = 'Spinning — Φ = B A cos(ωt)';
    else G['sim-badge'].textContent = 'θ = ' + U.fmt(phiDeg, 0) + '° · Φ = ' + U.fmt(flux * 1000, 2) + ' mWb';
  }

  /* ---------- guided investigation: predict Φ ---------- */
  function runGuidedTrial() {
    var pred = parseFloat(G['predict-input'] ? G['predict-input'].value : '');
    var phiDeg = S.anim.on ? (S.anim.phi * 180 / Math.PI) : S.params.theta;
    var actualM = P.flux(S.params.b, area(), phiDeg);
    if (!isFinite(pred) || pred < 0) {
      U.toast('Enter your predicted flux in mill Webers first (0 or a positive number).', 'warn');
      if (G['predict-input']) { G['predict-input'].focus(); G['predict-input'].classList.add('err'); }
      return;
    }
    if (G['predict-input']) G['predict-input'].classList.remove('err');
    var actualMWb = actualM * 1000;
    var err = actualMWb > 0 ? Math.abs(actualMWb - pred) / actualMWb * 100 : (pred > 0 ? 100 : 0);
    S.trials.push({ b: S.params.b, theta: phiDeg, predicted: pred, actual: actualMWb, err: err });
    N.progress.recordPrediction('flux-3d', { theta: phiDeg, predicted: pred, actual: actualMWb });
    renderTrials();
    U.toast('Prediction recorded — compare it with Φ = B A cos θ.', 'info');
  }

  function renderTrials() {
    if (!G['guided-body']) return;
    G['guided-body'].innerHTML = S.trials.map(function (tr, i) {
      return '<tr>' +
        '<td class="txt">' + (i + 1) + '</td>' +
        '<td>' + U.fmt(tr.b, 2) + '</td>' +
        '<td>' + U.fmt(tr.theta, 0) + '\u00b0</td>' +
        '<td>' + U.fmt(tr.predicted, 2) + '</td>' +
        '<td>' + U.fmt(tr.actual, 2) + '</td>' +
        '<td>' + U.fmt(tr.err, 1) + '%</td></tr>';
    }).join('');
    if (G['guided-summary']) {
      G['guided-summary'].innerHTML = S.trials.length
        ? 'Trials: <strong>' + S.trials.length + '</strong> — Φ = B A cos θ predicts every one. At 60° you already lose half the flux; at 90° there is none.'
        : '<span class="muted">No trials yet. Predict the flux in mWb, then record the trial.</span>';
    }
    if (S.trials.length >= 3 && G['show-why']) G['show-why'].classList.remove('hidden');
  }

  function refreshComplete() {
    var done = N.progress.isLabComplete('flux-3d');
    if (G['complete-btn']) {
      G['complete-btn'].className = 'btn ' + (done ? 'btn-ok' : 'btn-ghost');
      G['complete-btn'].innerHTML = done ? U.icon('check') + ' Completed — tap to undo' : 'Mark this experiment as completed';
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
