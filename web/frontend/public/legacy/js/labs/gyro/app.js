/* Nerdlyy — Gyroscope 3D lab application: state, controls, measurements,
   guided investigation, quiz. Physics: N.physics.gyro3d · Scene: N.labs.gyroScene.
   Precession happens in real time (seconds per swing) — playback is 1×–8×. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.gyro3d;
  var scene = null, graph = null;

  var S = {
    mode: 'idle',            // idle | running | paused
    t: 0,                    // simulated (real) seconds
    timeScale: 2,
    params: { massKg: 0.35, radiusCm: 6, axleCm: 9, spinRpm: 1800, tiltDeg: 4 },
    analysis: null, pendingPrediction: null, trials: [],
    toggles: { guides: true, vectors: true }
  };

  var G = {};

  document.addEventListener('DOMContentLoaded', function () {
    ['mass', 'radius', 'axle', 'spin', 'tilt',
     'mass-val', 'radius-val', 'axle-val', 'spin-val', 'tilt-val',
     'launch', 'pause', 'reset', 'timescale', 'scrub', 'scrub-val',
     'm-L', 'm-tau', 'm-Omega', 'm-period', 'm-regime',
     'p-L', 'p-Omega', 'p-period', 'p-status', 'launch-note',
     'graph-canvas', 'sim-stage', 'sim-badge',
     't-guides', 't-vectors',
     'cam-free', 'cam-top', 'cam-side', 'cam-reset',
     'predict-input', 'run-trial', 'guided-body', 'guided-summary',
     'show-why', 'why-box', 'quiz-box', 'complete-btn', 'assume-btn', 'modal-back'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (!G['sim-stage']) return;

    scene = N.labs.gyroScene.create(G['sim-stage'], { onTick: tick });
    if (!scene) {
      var note = document.createElement('div');
      note.className = 'note note-warn';
      note.innerHTML = '<p>3D view unavailable in this browser (WebGL disabled). Measurements, graph and the guided experiment remain fully functional.</p>';
      G['sim-stage'].parentNode.insertBefore(note, G['sim-stage'].nextSibling);
    }

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);

    bindPair('mass', 'massKg', function (v) { return U.fmt(v, 2) + ' kg'; });
    bindPair('radius', 'radiusCm', function (v) { return U.fmt(v, 0) + ' cm'; });
    bindPair('axle', 'axleCm', function (v) { return U.fmt(v, 0) + ' cm'; });
    bindPair('spin', 'spinRpm', function (v) { return U.fmt(v, 0) + ' rpm'; });
    bindPair('tilt', 'tiltDeg', function (v) { return U.fmt(v, 0) + '\u00b0'; });

    bindBtn('launch', doLaunch);
    bindBtn('pause', doPause);
    bindBtn('reset', function () { resetRun(false); });
    bindBtn('cam-free', function () { preset('free'); });
    bindBtn('cam-top', function () { preset('top'); });
    bindBtn('cam-side', function () { preset('side'); });
    bindBtn('cam-reset', function () { preset('free'); });
    bindBtn('show-why', function () {
      G['why-box'].classList.remove('hidden');
      G['show-why'].classList.add('hidden');
    });

    if (G['timescale']) G['timescale'].addEventListener('change', function () {
      S.timeScale = parseFloat(G['timescale'].value) || 1;
    });
    if (G['scrub']) G['scrub'].addEventListener('input', function () {
      if (S.mode === 'idle') return;
      S.mode = 'paused';
      S.t = (parseFloat(G['scrub'].value) / 1000) * S.analysis.precessionPeriod;
      updateAtTime(S.t);
      setButtons();
    });

    [['t-guides', 'guides'], ['t-vectors', 'vectors']].forEach(function (pr) {
      var el = G[pr[0]];
      if (!el) return;
      el.checked = S.toggles[pr[1]];
      el.addEventListener('change', function () {
        S.toggles[pr[1]] = el.checked;
        if (scene) scene.setToggles(S.toggles);
      });
    });

    bindBtn('run-trial', runGuidedTrial);
    bindBtn('complete-btn', function () { N.progress.markLabComplete('gyro-3d'); refreshComplete(); });
    bindBtn('assume-btn', function () { G['modal-back'].classList.remove('hidden'); });
    bindBtn('modal-back', function (e) { if (e.target === G['modal-back']) G['modal-back'].classList.add('hidden'); });
    var mc = G['modal-back'] ? G['modal-back'].querySelector('.modal-close') : null;
    if (mc) mc.addEventListener('click', function () { G['modal-back'].classList.add('hidden'); });

    window.addEventListener('pagehide', function () { if (scene) scene.dispose(); });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: 'gyro-3d',
        title: 'Gyroscopes — check your understanding',
        questions: [
          {
            q: 'Why does a spinning wheel on one pivot precess sideways instead of falling?',
            options: ['Air pressure holds it up', 'Gravity first rotates the angular momentum vector instead of tipping it, because τ ⊥ L', 'The axle magnetically sticks to the pivot', 'Energy is conserved'],
            answer: 1,
            explain: 'The gravity torque is horizontal and perpendicular to the (horizontal) axle, so dL/dt = τ points sideways: L swings around the vertical — precession — rather than tipping down.'
          },
          {
            q: 'You halve the spin rate ω. The precession rate Ω becomes…',
            options: ['Half', 'Double', 'Four times', 'Unchanged'],
            answer: 1,
            explain: 'Ω = τ/L = mgd/(Iω): halving ω halves L, so the same torque produces twice the precession. Predict it, then verify with the spin slider.'
          },
          {
            q: 'Two wheels have identical shape and spin, but one weighs 4× more. Its precession rate is…',
            options: ['4× faster', '4× slower', 'The same', '2× slower'],
            answer: 2,
            explain: 'Both the torque (mgd) and the angular momentum (Iω = ½mR²ω) grow with m, so m cancels: Ω = 2gd/(R²ω). Mass does not matter — the lab readout proves it.'
          },
          {
            q: 'When the wheel eventually slows down (friction), what happens to the precession?',
            options: ['It slows down too', 'It stays the same', 'It speeds up and becomes wobbly, then the wheel falls', 'It reverses direction'],
            answer: 2,
            explain: 'As ω drops, L shrinks and Ω = τ/L grows — fast precession stops being a good approximation, nutation (wobble) sets in, and finally the wheel cannot hold itself up. This lab labels that slow-spin regime honestly.'
          },
          {
            q: 'The direction of precession for a wheel spinning with L pointing along the axle is set by…',
            options: ['The direction of dL/dt = τ', 'The material of the wheel', 'The direction of spin only, never gravity', 'Random chance'],
            answer: 0,
            explain: 'τ = dL/dt: the change in angular momentum points along the torque (here horizontal, ⊥ axle). Follow the coral τ arrow in the 3D view — L swings toward it.'
          }
        ],
        onPass: function () { N.progress.markLabComplete('gyro-3d'); refreshComplete(); }
      });
    }

    if (scene) scene.setToggles(S.toggles);
    recompute();
    updateAtTime(0);
    setButtons();
    refreshComplete();
  });

  function bindBtn(id, fn) { if (G[id]) G[id].addEventListener('click', fn); }

  function bindPair(sliderId, key, labelFn) {
    var sl = G[sliderId];
    if (!sl) return;
    sl.addEventListener('input', function () {
      S.params[key] = parseFloat(sl.value);
      G[sliderId + '-val'].textContent = labelFn(S.params[key]);
      if (sliderId === 'spin' && G['cur-spin']) G['cur-spin'].textContent = U.fmt(S.params[key], 0);
      resetRun(true);
      recompute();
    });
  }

  function recompute() {
    S.analysis = P.analyze(S.params);
    var A = S.analysis;

    if (scene) {
      scene.setTilt(S.params.tiltDeg);
      scene.setToggles(S.toggles);
    }

    if (G['p-L']) {
      G['p-L'].innerHTML = A.angularMomentum != null ? U.fmt(A.angularMomentum, 3) + ' <span class="unit">kg·m²/s</span>' : '—';
      G['p-Omega'].innerHTML = A.precession != null ? U.fmt(A.precession, 3) + ' <span class="unit">rad/s</span>' : '—';
      G['p-period'].innerHTML = A.precessionPeriod != null ? U.fmt(A.precessionPeriod, 1) + ' <span class="unit">s</span>' : '—';
    }
    if (G['p-status']) G['p-status'].textContent = A.degenerate ? A.reason :
      (A.reason || ('Steady precession model (ω >> Ω). Playback ' + U.fmt(S.timeScale, 0) + '× real time.'));
    if (G['launch-note']) G['launch-note'].textContent = A.degenerate ? A.reason : (A.reason || '');

    if (graph) {
      var pts = [];
      for (var rpm = 100; rpm <= 3600; rpm += 70) {
        var a = P.analyze(Object.assign({}, S.params, { spinRpm: rpm }));
        if (a.precession != null) pts.push({ x: rpm, y: a.precession * 60 / (2 * Math.PI) });
      }
      graph.setSeries([{ points: pts, color: '#FF6B50', label: 'Ω ∝ 1/ω (rpm units)' }], {
        xLabel: 'Spin rate (rpm)', yLabel: 'Precession (rpm)'
      });
      if (A.precession != null) graph.setMarker(S.params.spinRpm, A.precession * 60 / (2 * Math.PI), '#172747');
      else graph.clearMarker();
      graph.draw();
    }
    updateBadge();
  }

  function updateBadge() {
    if (!G['sim-badge']) return;
    var A = S.analysis;
    if (S.mode === 'running') G['sim-badge'].textContent = 'Precessing · t = ' + U.fmt(S.t, 1) + ' s (' + U.fmt(S.t / (A.precessionPeriod || 1), 2) + ' swings)';
    else if (S.mode === 'paused') G['sim-badge'].textContent = 'Paused · t = ' + U.fmt(S.t, 1) + ' s (scrub the timeline)';
    else if (A.degenerate) G['sim-badge'].textContent = 'Adjust parameters';
    else G['sim-badge'].textContent = 'Ready · one swing = ' + U.fmt(A.precessionPeriod || 0, 1) + ' s';
  }

  function doLaunch() {
    if (!S.analysis.ok) { U.toast(S.analysis.reason, 'warn'); return; }
    if (S.analysis.precession == null) { U.toast(S.analysis.reason, 'warn'); return; }
    S.mode = 'running';
    S.t = 0;
    setButtons();
    updateAtTime(0);
  }

  function doPause() {
    if (S.mode === 'running') S.mode = 'paused';
    else if (S.mode === 'paused') S.mode = 'running';
    setButtons();
    updateBadge();
  }

  function resetRun(silent) {
    S.mode = 'idle';
    S.t = 0;
    S.pendingPrediction = null;
    if (G['scrub']) G['scrub'].value = 0;
    setButtons();
    updateAtTime(0);
    if (!silent) updateBadge();
  }

  function setButtons() {
    if (G['pause']) {
      G['pause'].disabled = !(S.mode === 'running' || S.mode === 'paused');
      G['pause'].innerHTML = (S.mode === 'paused' ? 'Resume ' : 'Pause ') + U.icon(S.mode === 'paused' ? 'play' : 'pause');
    }
  }

  function tick(dt) {
    if (S.mode !== 'running') return;
    S.t += dt * S.timeScale;
    var T = S.analysis.precessionPeriod;
    if (S.t >= T) {
      S.t = T;
      updateAtTime(S.t);
      S.mode = 'paused';
      U.toast('One full precession swing in ' + U.fmt(T, 1) + ' s. Press Resume to keep going.', 'ok');
      setButtons();
      updateBadge();
      return;
    }
    updateAtTime(S.t);
  }

  function updateAtTime(t) {
    var A = S.analysis;
    var pose = P.poseAt(S.params, t);
    if (scene) scene.setPose(pose, { spinning: A.spin > 0 });
    if (G['m-L']) {
      G['m-L'].innerHTML = A.angularMomentum != null ? U.fmt(A.angularMomentum, 3) + ' <span class="unit">kg·m²/s</span>' : '—';
      G['m-tau'].innerHTML = A.torque != null ? U.fmt(A.torque, 3) + ' <span class="unit">N·m</span>' : '—';
      G['m-Omega'].innerHTML = A.precession != null ? U.fmt(A.precession, 3) + ' <span class="unit">rad/s</span>' : '—';
      G['m-period'].innerHTML = A.precessionPeriod != null ? U.fmt(A.precessionPeriod, 1) + ' <span class="unit">s</span>' : '—';
      G['m-regime'].textContent = A.steady ? 'steady precession (ω >> Ω)' : (A.precession != null ? 'slow-spin: nutation expected' : 'no spin');
    }
    if (G['scrub'] && S.mode === 'running' && A.precessionPeriod) G['scrub'].value = String(Math.round(1000 * t / A.precessionPeriod));
    if (G['scrub-val']) G['scrub-val'].textContent = 't = ' + U.fmt(t, 1) + ' s';
    updateBadge();
  }

  /* ---------- guided investigation: Ω vs ω ---------- */
  function runGuidedTrial() {
    var raw = G['predict-input'] ? G['predict-input'].value : '';
    var pred = parseFloat(raw);
    if (!isFinite(pred) || pred <= 0) {
      U.toast('Enter your predicted precession rate in rad/s first (a positive number).', 'warn');
      if (G['predict-input']) { G['predict-input'].focus(); G['predict-input'].classList.add('err'); }
      return;
    }
    if (G['predict-input']) G['predict-input'].classList.remove('err');
    if (S.analysis.precession == null) {
      U.toast('The wheel is not spinning fast enough to precess — raise the spin rate.', 'warn');
      return;
    }
    S.pendingPrediction = null;
    resetRun(true);
    S.pendingPrediction = pred;
    S._pendingSpin = S.params.spinRpm;
    doLaunch();
    U.toast('Prediction recorded: ' + U.fmt(pred, 3) + ' rad/s at ' + U.fmt(S.params.spinRpm, 0) + ' rpm.', 'info');
  }

  function recordTrial(predicted) {
    var A = S.analysis;
    var actual = A.precession;
    var err = Math.abs(actual - predicted) / actual * 100;
    S.trials.push({ spin: S._pendingSpin || S.params.spinRpm, mass: S.params.massKg, predicted: predicted, actual: actual, err: err });
    N.progress.recordPrediction('gyro-3d', { spin: S.params.spinRpm, predicted: predicted, actual: actual });
    renderTrials();
  }

  function renderTrials() {
    if (!G['guided-body']) return;
    G['guided-body'].innerHTML = S.trials.map(function (tr, i) {
      return '<tr>' +
        '<td class="txt">' + (i + 1) + '</td>' +
        '<td>' + U.fmt(tr.spin, 0) + '</td>' +
        '<td>' + U.fmt(tr.mass, 2) + '</td>' +
        '<td>' + U.fmt(tr.predicted, 3) + '</td>' +
        '<td>' + U.fmt(tr.actual, 3) + '</td>' +
        '<td>' + U.fmt(tr.err, 1) + '%</td></tr>';
    }).join('');
    if (G['guided-summary']) {
      G['guided-summary'].innerHTML = S.trials.length
        ? 'Trials: <strong>' + S.trials.length + '</strong> — Ω = 2gd/(R²ω) predicts every row. Try changing the mass with the spin fixed: Ω does not move.'
        : '<span class="muted">No trials yet. Predict Ω in rad/s, then run the trial.</span>';
    }
    if (S.trials.length >= 3 && G['show-why']) G['show-why'].classList.remove('hidden');
  }

  function preset(mode) { if (scene) scene.cameraPreset(mode); }

  function refreshComplete() {
    var done = N.progress.isLabComplete('gyro-3d');
    if (G['complete-btn']) {
      G['complete-btn'].className = 'btn ' + (done ? 'btn-ok' : 'btn-ghost');
      G['complete-btn'].innerHTML = done ? U.icon('check') + ' Completed — tap to undo' : 'Mark this experiment as completed';
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
