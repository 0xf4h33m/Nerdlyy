/* Nerdlyy — Lorentz-force 3D lab application: state, controls, measurements,
   guided investigation, quiz. Physics: N.physics.lorentz3d · Scene: N.labs.lorentzScene.
   Honest playback note: real gyroperiods are ~10⁻⁷ s, so the animation plays a
   chosen number of turns over a few seconds while every READOUT stays real. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.lorentz3d;
  var scene = null, graph = null;

  var PARTICLES = {
    electron: { label: 'Electron (e⁻)', q: -P.CHARGE_E, m: P.MASS_E },
    proton: { label: 'Proton (p⁺)', q: P.CHARGE_E, m: P.MASS_P },
    alpha: { label: 'Alpha (He²⁺)', q: 2 * P.CHARGE_E, m: 4 * P.MASS_P }
  };

  var S = {
    mode: 'idle',            // idle | running | paused | done
    t: 0,                    // simulated (real) seconds
    turnsShown: 3,
    playback: 2.5,           // turns per real second of animation
    params: { particle: 'proton', q: P.CHARGE_E, m: P.MASS_P, speed: 2e5, bField: 0.5, angleDeg: 65 },
    analysis: null, samples: null, tEnd: 0, scale: 1,
    pendingPrediction: null, trials: [],
    toggles: { trajectory: true, velocity: true, components: false, guides: true }
  };

  var G = {};

  document.addEventListener('DOMContentLoaded', function () {
    ['particle', 'speed', 'bfield', 'angle', 'particle-val', 'speed-val', 'bfield-val', 'angle-val',
     'launch', 'pause', 'reset', 'replay', 'scrub', 'scrub-val',
     'm-r', 'm-T', 'm-pitch', 'm-t', 'm-v', 'm-perp', 'm-par',
     'p-r', 'p-T', 'p-pitch', 'p-status', 'launch-note',
     'graph-canvas', 'sim-stage', 'sim-badge', 'scale-note',
     't-trajectory', 't-velocity', 't-components', 't-guides',
     'cam-free', 'cam-top', 'cam-side', 'cam-field', 'cam-reset',
     'predict-input', 'run-trial', 'guided-body', 'guided-summary',
     'show-why', 'why-box', 'quiz-box', 'complete-btn', 'assume-btn', 'modal-back'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (!G['sim-stage']) return;

    scene = N.labs.lorentzScene.create(G['sim-stage'], { onTick: tick });
    if (scene) {
      scene.onCamMode = function () {};
    } else {
      var note = document.createElement('div');
      note.className = 'note note-warn';
      note.innerHTML = '<p>3D view unavailable in this browser (WebGL disabled). Measurements, graph and the guided experiment remain fully functional.</p>';
      G['sim-stage'].parentNode.insertBefore(note, G['sim-stage'].nextSibling);
    }

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);

    G['particle'].addEventListener('change', function () {
      var pk = PARTICLES[G['particle'].value];
      S.params.particle = G['particle'].value;
      S.params.q = pk.q; S.params.m = pk.m;
      G['particle-val'].textContent = pk.label;
      resetRun(true);
      recompute();
    });
    G['particle-val'].textContent = PARTICLES[S.params.particle].label;

    bindPair('speed', function (v) { return U.fmt(v, 0) + ' m/s'; });
    bindPair('bfield', function (v) { return U.fmt(v, 2) + ' T'; });
    bindPair('angle', function (v) { return U.fmt(v, 0) + '\u00b0'; });

    bindBtn('launch', doLaunch);
    bindBtn('pause', doPause);
    bindBtn('reset', function () { resetRun(false); });
    bindBtn('replay', doLaunch);
    bindBtn('cam-free', function () { preset('free'); });
    bindBtn('cam-top', function () { preset('top'); });
    bindBtn('cam-side', function () { preset('side'); });
    bindBtn('cam-field', function () { preset('field'); });
    bindBtn('cam-reset', function () { preset('free'); });
    bindBtn('show-why', function () {
      G['why-box'].classList.remove('hidden');
      G['show-why'].classList.add('hidden');
    });

    if (G['scrub']) G['scrub'].addEventListener('input', function () {
      if (S.mode === 'idle') return;
      S.mode = 'paused';
      S.t = (parseFloat(G['scrub'].value) / 1000) * S.tEnd;
      updateAtTime(S.t, { flying: true });
      setButtons();
    });

    [['t-trajectory', 'trajectory'], ['t-velocity', 'velocity'], ['t-components', 'components'], ['t-guides', 'guides']].forEach(function (pr) {
      var el = G[pr[0]];
      if (!el) return;
      el.checked = S.toggles[pr[1]];
      el.addEventListener('change', function () {
        S.toggles[pr[1]] = el.checked;
        if (scene) scene.setToggles(S.toggles);
        updateAtTime(S.t, { flying: S.mode !== 'idle' });
      });
    });

    bindBtn('run-trial', runGuidedTrial);
    bindBtn('complete-btn', function () { N.progress.markLabComplete('lorentz-3d'); refreshComplete(); });
    bindBtn('assume-btn', function () { G['modal-back'].classList.remove('hidden'); });
    bindBtn('modal-back', function (e) { if (e.target === G['modal-back']) G['modal-back'].classList.add('hidden'); });
    var mc = G['modal-back'] ? G['modal-back'].querySelector('.modal-close') : null;
    if (mc) mc.addEventListener('click', function () { G['modal-back'].classList.add('hidden'); });

    window.addEventListener('pagehide', function () { if (scene) scene.dispose(); });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: 'lorentz-3d',
        title: 'Lorentz force — check your understanding',
        questions: [
          {
            q: 'A charged particle moves at 30° to a uniform magnetic field. What shape is its path?',
            options: ['A parabola', 'A helix (spiral)', 'A circle only', 'A straight line'],
            answer: 1,
            explain: 'The component of v perpendicular to B circles at radius r = mv⊥/(qB), while the parallel component v∥ drifts steadily along B. The combination is a helix — watch the 3D view from the "along the field" camera.'
          },
          {
            q: 'You double the speed of the particle but keep B, q and m fixed. The gyroradius…',
            options: ['doubles', 'halves', 'stays the same', 'quadruples'],
            answer: 0,
            explain: 'r = mv/(qB) is proportional to v. Double v → double r. But the period T = 2πm/(qB) does not change — that is the surprising part.'
          },
          {
            q: 'Which quantity determines how LONG one circular loop takes?',
            options: ['The speed v', 'The radius r', 'Only q, B and m — not the speed', 'The pitch'],
            answer: 2,
            explain: 'T = 2πm/(qB): the cyclotron period is independent of speed. Faster particles ride bigger circles and take exactly the same time per lap — the principle behind cyclotrons.'
          },
          {
            q: 'How much work does the magnetic force do on the particle over one full turn?',
            options: ['qVB per turn', 'Zero', '½mv²', 'It depends on the radius'],
            answer: 1,
            explain: 'F = qv×B is always perpendicular to v, so the power F·v is always zero: the magnetic force changes the DIRECTION of motion, never the speed or kinetic energy. Verify it: |v| stays constant in the live measurements.'
          },
          {
            q: 'An electron and a proton enter the same field with the same velocity. Compared with the proton, the electron\u2019s circle is…',
            options: ['The same size, same direction', 'Far smaller, and it turns the opposite way', 'Far larger, same direction', 'Far smaller, same direction'],
            answer: 1,
            explain: 'r = mv/(qB): the electron is ~1836× lighter, so its radius is ~1836× smaller. The charge sign flips, so it curves the opposite way. Flip the particle selector in the lab to see both.'
          }
        ],
        onPass: function () { N.progress.markLabComplete('lorentz-3d'); refreshComplete(); }
      });
    }

    if (scene) scene.setToggles(S.toggles);
    recompute();
    updateAtTime(0, { flying: false });
    setButtons();
    refreshComplete();
  });

  function bindBtn(id, fn) { if (G[id]) G[id].addEventListener('click', fn); }

  function bindPair(sliderId, labelFn) {
    var sl = G[sliderId];
    if (!sl) return;
    sl.addEventListener('input', function () {
      var v = parseFloat(sl.value);
      S.params[sliderId === 'speed' ? 'speed' : sliderId === 'bfield' ? 'bField' : 'angleDeg'] = v;
      G[sliderId + '-val'].textContent = labelFn(v);
      if (sliderId === 'speed' && G['cur-speed']) G['cur-speed'].textContent = U.fmt(v, 0);
      resetRun(true);
      recompute();
    });
  }

  /* visual scale: fit the circle to ~8 scene units, keep the pitch inside 26 */
  function computeScale(A) {
    if (A.radius == null || A.radius <= 0) return 1;
    var s = 8 / A.radius;
    if (A.pitch > 0) s = Math.min(s, 26 / Math.max(A.pitch, 1e-12));
    return s;
  }

  function recompute() {
    S.analysis = P.analyze(S.params);
    var A = S.analysis;
    S.scale = computeScale(A);
    S.tEnd = (A.period != null) ? A.period * S.turnsShown : 5 / Math.max(1e-12, A.vPerp || A.vPar || 1);

    if (scene) {
      scene.setScaleLabel(S.scale > 1.5 ? ('scene scale ×' + U.fmt(S.scale, 0) + ' (sub-mm reality enlarged)') : 'scene scale 1:1');
      scene._setVelocityScale(S.params.speed);
      scene.setPath(P.samplePath(S.params, S.turnsShown, 360).map(function (q) {
        return { x: q.x * S.scale, y: q.y * S.scale, z: q.z * S.scale };
      }));
      scene.setToggles(S.toggles);
    }

    if (G['p-r']) {
      G['p-r'].innerHTML = A.radius != null ? U.fmt(A.radius * 1000, 2) + ' <span class="unit">mm</span>' : '— <span class="unit">(straight line)</span>';
      G['p-T'].innerHTML = A.period != null ? U.fmt(A.period * 1e6, 2) + ' <span class="unit">µs</span>' : '—';
      G['p-pitch'].innerHTML = A.pitch != null ? U.fmt(A.pitch * 1000, 2) + ' <span class="unit">mm</span>' : '—';
    }
    if (G['p-status']) G['p-status'].textContent = A.degenerate ? A.reason :
      'Real SI values. The animation slows time by ×' + U.fmt(S.tEnd / S.turnsShown / (1 / S.playback), 0) + ' so ' + S.turnsShown + ' loops play in a few seconds — the numbers above stay real.';
    if (G['launch-note']) G['launch-note'].textContent = A.degenerate ? A.reason : '';
    if (G['scale-note']) {
      G['scale-note'].textContent = A.radius != null
        ? 'Real gyroradius ' + U.fmt(A.radius * 1000, 2) + ' mm — drawn at ×' + U.fmt(S.scale, 0) + ' so the shape is visible (proportions exact).'
        : 'No circle exists — the charge moves in a straight line.';
    }

    if (graph) {
      var pts;
      if (A.radius != null) {
        pts = P.samplePath(S.params, 1, 72).map(function (q) { return { x: q.x, y: q.y }; });
      } else {
        pts = [0, 0.25, 0.5, 0.75, 1].map(function (f) {
          var q = P.positionAt(S.params, f * 4);
          return { x: q.z, y: 0 };
        });
      }
      graph.setSeries([{ points: pts, color: '#FF6B50', label: 'Projection ⊥ B (one turn)' }], {
        xLabel: A.radius != null ? 'x (m)' : 'z (m)', yLabel: A.radius != null ? 'y (m)' : '—'
      });
      graph.draw();
    }
    updateBadge();
  }

  function updateBadge() {
    if (!G['sim-badge']) return;
    var A = S.analysis;
    if (S.mode === 'running') G['sim-badge'].textContent = 'Moving · real t = ' + U.fmt(S.t * 1e6, 2) + ' µs';
    else if (S.mode === 'paused') G['sim-badge'].textContent = 'Paused · real t = ' + U.fmt(S.t * 1e6, 2) + ' µs (scrub the timeline)';
    else G['sim-badge'].textContent = A.degenerate ? 'Adjust parameters' : 'Ready · ' + U.fmt(A.period != null ? A.period * 1e6 : 0, 1) + ' µs per loop';
  }

  function doLaunch() {
    if (S.analysis.degenerate && S.analysis.radius == null && S.analysis.ok) {
      // straight-line cases still animate
    } else if (!S.analysis.ok) { U.toast(S.analysis.reason, 'warn'); return; }
    S.mode = 'running';
    S.t = 0;
    if (scene) scene.clearTrail();
    setButtons();
    updateAtTime(0, { flying: true });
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
    if (scene) scene.clearTrail();
    if (G['scrub']) G['scrub'].value = 0;
    setButtons();
    updateAtTime(0, { flying: false });
    if (!silent) updateBadge();
  }

  function setButtons() {
    if (G['pause']) {
      G['pause'].disabled = !(S.mode === 'running' || S.mode === 'paused');
      G['pause'].innerHTML = (S.mode === 'paused' ? 'Resume ' : 'Pause ') + U.icon(S.mode === 'paused' ? 'play' : 'pause');
    }
    if (G['replay']) G['replay'].disabled = S.mode === 'idle';
  }

  function tick(dt) {
    if (S.mode !== 'running') return;
    // playback: S.playback turns per real second of animation
    var perTurnAnim = 1 / S.playback;
    var dSim = (A_periodSafe() / perTurnAnim) * dt;
    S.t += dSim;
    if (S.t >= S.tEnd) {
      S.t = S.tEnd;
      updateAtTime(S.t, { flying: true });
      onDone();
      return;
    }
    updateAtTime(S.t, { flying: true });
  }

  function A_periodSafe() {
    return (S.analysis && S.analysis.period != null) ? S.analysis.period : (S.tEnd / S.turnsShown || 1);
  }

  function onDone() {
    S.mode = 'done';
    setButtons();
    updateBadge();
    if (S.pendingPrediction != null) recordTrial(S.pendingPrediction);
    S.pendingPrediction = null;
  }

  function updateAtTime(t, opts) {
    opts = opts || {};
    var pos = P.positionAt(S.params, t);
    var vel = P.velocityAt(S.params, t);
    var scaled = { x: pos.x * S.scale, y: pos.y * S.scale, z: pos.z * S.scale };
    if (scene) {
      scene.setCharge(scaled, vel, { flying: opts.flying });
      if (opts.flying && S.mode === 'running') scene.pushTrail(scaled);
      var A = S.analysis;
      if (A.radius != null && A.radius > 0) {
        var centre = { x: 0, y: S.params.q >= 0 ? pos.y + A.radius : pos.y - A.radius, z: pos.z };
        scene.setRadiusMarker(
          { x: centre.x * S.scale, y: centre.y * S.scale, z: centre.z * S.scale },
          scaled,
          !A.degenerate
        );
      } else if (scene) scene.setRadiusMarker({ x: 0, y: 0, z: 0 }, scaled, false);
    }
    var A2 = S.analysis;
    if (G['m-t']) {
      G['m-t'].innerHTML = U.fmt(t * 1e6, 2) + ' <span class="unit">µs</span>';
      G['m-r'].innerHTML = A2.radius != null ? U.fmt(A2.radius * 1000, 2) + ' <span class="unit">mm</span>' : '—';
      G['m-T'].innerHTML = A2.period != null ? U.fmt(A2.period * 1e6, 2) + ' <span class="unit">µs</span>' : '—';
      G['m-pitch'].innerHTML = A2.pitch != null ? U.fmt(A2.pitch * 1000, 2) + ' <span class="unit">mm</span>' : '—';
      G['m-v'].innerHTML = U.fmt(Math.hypot(vel.vx, vel.vy, vel.vz), 0) + ' <span class="unit">m/s</span>';
      G['m-perp'].innerHTML = U.fmt(Math.abs(A2.vPerp), 0) + ' <span class="unit">m/s</span>';
      G['m-par'].innerHTML = U.fmt(A2.vPar, 0) + ' <span class="unit">m/s</span>';
    }
    if (graph && opts.flying) {
      if (A2.radius != null) graph.setMarker(pos.x, pos.y, '#172747');
      else graph.setMarker(pos.z, 0, '#172747');
      graph.draw();
    }
    if (G['scrub'] && S.mode === 'running') G['scrub'].value = String(Math.round(1000 * t / S.tEnd));
    if (G['scrub-val']) G['scrub-val'].textContent = 'real t = ' + U.fmt(t * 1e6, 2) + ' µs';
    updateBadge();
  }

  /* ---------- guided investigation: radius vs speed ---------- */
  function runGuidedTrial() {
    var raw = G['predict-input'] ? G['predict-input'].value : '';
    var pred = parseFloat(raw);
    if (!isFinite(pred) || pred <= 0) {
      U.toast('Enter your predicted radius in millimetres first (a positive number).', 'warn');
      if (G['predict-input']) { G['predict-input'].focus(); G['predict-input'].classList.add('err'); }
      return;
    }
    if (G['predict-input']) G['predict-input'].classList.remove('err');
    if (!S.analysis.radius) {
      U.toast('Current settings produce no circle — set an angle above 0° and B above 0.', 'warn');
      return;
    }
    S.pendingPrediction = null;
    resetRun(true);
    S.pendingPrediction = pred;
    doLaunch();
    U.toast('Prediction recorded: ' + U.fmt(pred, 2) + ' mm. Watch the solved radius.', 'info');
  }

  function recordTrial(predicted) {
    var A = S.analysis;
    var actualMm = A.radius * 1000;
    var err = Math.abs(actualMm - predicted) / actualMm * 100;
    S.trials.push({ speed: S.params.speed, B: S.params.bField, angle: S.params.angleDeg, predicted: predicted, actual: actualMm, err: err });
    N.progress.recordPrediction('lorentz-3d', { speed: S.params.speed, predicted: predicted, actual: actualMm });
    renderTrials();
  }

  function renderTrials() {
    if (!G['guided-body']) return;
    G['guided-body'].innerHTML = S.trials.map(function (tr, i) {
      return '<tr>' +
        '<td class="txt">' + (i + 1) + '</td>' +
        '<td>' + U.fmt(tr.speed, 0) + '</td>' +
        '<td>' + U.fmt(tr.B, 2) + '</td>' +
        '<td>' + U.fmt(tr.angle, 0) + '\u00b0</td>' +
        '<td>' + U.fmt(tr.predicted, 2) + '</td>' +
        '<td>' + U.fmt(tr.actual, 2) + '</td>' +
        '<td>' + U.fmt(tr.err, 1) + '%</td></tr>';
    }).join('');
    if (G['guided-summary']) {
      G['guided-summary'].innerHTML = S.trials.length
        ? 'Trials: <strong>' + S.trials.length + '</strong> — r = mv/(qB) predicts every one of them. Double v and r doubles; double B and r halves.'
        : '<span class="muted">No trials yet. Predict the radius in mm, then run the trial.</span>';
    }
    if (S.trials.length >= 3 && G['show-why']) G['show-why'].classList.remove('hidden');
  }

  function preset(mode) { if (scene) scene.cameraPreset(mode); }

  function refreshComplete() {
    var done = N.progress.isLabComplete('lorentz-3d');
    if (G['complete-btn']) {
      G['complete-btn'].className = 'btn ' + (done ? 'btn-ok' : 'btn-ghost');
      G['complete-btn'].innerHTML = done ? U.icon('check') + ' Completed — tap to undo' : 'Mark this experiment as completed';
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
