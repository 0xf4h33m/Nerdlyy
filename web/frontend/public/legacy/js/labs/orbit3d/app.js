/* Nerdlyy — Orbit 3D lab application: state, controls, measurements,
   guided investigation, quiz. Physics: N.physics.orbit3d · Scene: N.labs.orbitScene.
   Real orbital periods are 90 minutes to days; playback offers honest time
   multipliers (60×–3600×) so a full orbit is watchable. Readouts stay real. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.orbit3d;
  var scene = null, graph = null;

  var BODY_RANGE = {
    earth: { min: 120, max: 40000, step: 20 },
    mars: { min: 120, max: 30000, step: 20 },
    moon: { min: 30, max: 5000, step: 10 }
  };

  var S = {
    mode: 'idle',            // idle | running | paused
    t: 0,                    // simulated (real) seconds
    timeScale: 300,          // simulated seconds per real second
    params: { body: 'earth', altitudeKm: 400, inclinationDeg: 51.6 },
    analysis: null, pendingPrediction: null, trials: [],
    toggles: { guides: true, trail: true },
    camMode: 'free'
  };

  var G = {};

  document.addEventListener('DOMContentLoaded', function () {
    ['body', 'altitude', 'inclination', 'body-val', 'altitude-val', 'inclination-val',
     'launch', 'pause', 'reset', 'timescale', 'scrub', 'scrub-val',
     'm-t', 'm-r', 'm-alt', 'm-v', 'm-T', 'm-revs',
     'p-v', 'p-T', 'p-geo', 'p-status', 'launch-note',
     'graph-canvas', 'sim-stage', 'sim-badge',
     't-guides', 't-trail',
     'cam-free', 'cam-top', 'cam-equatorial', 'cam-follow', 'cam-reset',
     'predict-input', 'run-trial', 'guided-body', 'guided-summary',
     'show-why', 'why-box', 'quiz-box', 'complete-btn', 'assume-btn', 'modal-back'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (!G['sim-stage']) return;

    scene = N.labs.orbitScene.create(G['sim-stage'], { onTick: tick });
    if (scene) {
      scene.onCamMode = function (m) {
        S.camMode = m;
        ['free', 'top', 'equatorial', 'follow'].forEach(function (k) {
          var b = G['cam-' + k];
          if (b) b.className = 'btn btn-sm ' + (m === k ? 'btn-primary' : 'btn-ghost');
        });
      };
    } else {
      var note = document.createElement('div');
      note.className = 'note note-warn';
      note.innerHTML = '<p>3D view unavailable in this browser (WebGL disabled). Measurements, graph and the guided experiment remain fully functional.</p>';
      G['sim-stage'].parentNode.insertBefore(note, G['sim-stage'].nextSibling);
    }

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);

    G['body'].addEventListener('change', function () {
      S.params.body = G['body'].value;
      var rng = BODY_RANGE[S.params.body];
      G['altitude'].min = rng.min; G['altitude'].max = rng.max; G['altitude'].step = rng.step;
      if (S.params.altitudeKm < rng.min) { S.params.altitudeKm = Math.max(rng.min, 400); G['altitude'].value = S.params.altitudeKm; }
      G['body-val'].textContent = P.BODIES[S.params.body].name;
      resetRun(true);
      recompute();
    });
    G['body-val'].textContent = P.BODIES[S.params.body].name;

    bindPair('altitude', function (v) { return U.fmt(v, 0) + ' km'; });
    bindPair('inclination', function (v) { return U.fmt(v, 0) + '\u00b0'; });

    bindBtn('launch', doLaunch);
    bindBtn('pause', doPause);
    bindBtn('reset', function () { resetRun(false); });
    bindBtn('cam-free', function () { preset('free'); });
    bindBtn('cam-top', function () { preset('top'); });
    bindBtn('cam-equatorial', function () { preset('equatorial'); });
    bindBtn('cam-follow', function () { preset('follow'); });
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
      S.t = (parseFloat(G['scrub'].value) / 1000) * S.analysis.period;
      updateAtTime(S.t, { flying: true });
      setButtons();
    });

    [['t-guides', 'guides'], ['t-trail', 'trail']].forEach(function (pr) {
      var el = G[pr[0]];
      if (!el) return;
      el.checked = S.toggles[pr[1]];
      el.addEventListener('change', function () {
        S.toggles[pr[1]] = el.checked;
        if (scene) scene.setToggles(S.toggles);
      });
    });

    bindBtn('run-trial', runGuidedTrial);
    bindBtn('complete-btn', function () { N.progress.markLabComplete('orbit-3d'); refreshComplete(); });
    bindBtn('assume-btn', function () { G['modal-back'].classList.remove('hidden'); });
    bindBtn('modal-back', function (e) { if (e.target === G['modal-back']) G['modal-back'].classList.add('hidden'); });
    var mc = G['modal-back'] ? G['modal-back'].querySelector('.modal-close') : null;
    if (mc) mc.addEventListener('click', function () { G['modal-back'].classList.add('hidden'); });

    window.addEventListener('pagehide', function () { if (scene) scene.dispose(); });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: 'orbit-3d',
        title: 'Orbits — check your understanding',
        questions: [
          {
            q: 'A satellite in a circular orbit has speed v = √(GM/r). If you move it to an orbit of 4× the radius, its speed becomes…',
            options: ['Half', 'A quarter', 'Double', 'Unchanged'],
            answer: 0,
            explain: 'v ∝ 1/√r, so 4× the radius gives √(1/4) = half the speed. Farther orbits are slower — check it with the altitude slider.'
          },
          {
            q: 'You double a satellite\u2019s orbital radius (from the planet centre). Its period becomes about…',
            options: ['2× longer', '2.8× longer', '4× longer', 'The same'],
            answer: 1,
            explain: 'Kepler\u2019s third law: T ∝ r^1.5, and 2^1.5 ≈ 2.83. The guided investigation lets you predict, then verify this.'
          },
          {
            q: 'What would happen to a satellite released with zero tangential speed at 400 km altitude?',
            options: ['It would orbit faster', 'It would stay at rest relative to Earth', 'It would fall straight down', 'It would spiral out'],
            answer: 2,
            explain: 'An orbit IS free fall with enough sideways speed that the ground curves away as fast as you fall. No tangential speed → plain free fall toward the surface. (This lab starts every orbit at full circular speed.)'
          },
          {
            q: 'A geostationary satellite must orbit…',
            options: ['At any altitude, with a 24 h period', 'With a period matching Earth\u2019s rotation (~86164 s) in the equatorial plane', 'Polar, at 400 km', 'At the altitude where v is greatest'],
            answer: 1,
            explain: 'Geostationary = period equal to the sidereal day AND zero inclination, so the satellite hangs over one equatorial point. In this lab that is about 35786 km — the readout flags it when you hit it.'
          },
          {
            q: 'An astronaut floats inside the ISS because…',
            options: ['There is no gravity in space', 'The station and the astronaut fall around Earth with the same acceleration', 'The astronaut is too light', 'The station spins'],
            answer: 1,
            explain: 'At 400 km gravity is still ~89% of surface strength. Both station and astronaut are in the same free-fall trajectory, so there is no contact force between them — apparent weightlessness. The 3D view shows exactly that state of motion.'
          }
        ],
        onPass: function () { N.progress.markLabComplete('orbit-3d'); refreshComplete(); }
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
      S.params[sliderId === 'altitude' ? 'altitudeKm' : 'inclinationDeg'] = v;
      G[sliderId + '-val'].textContent = labelFn(v);
      if (sliderId === 'altitude' && G['cur-alt']) G['cur-alt'].textContent = U.fmt(v, 0);
      resetRun(true);
      recompute();
    });
  }

  function recompute() {
    S.analysis = P.analyze(S.params);
    var A = S.analysis;

    if (scene) {
      var R = P.BODIES[S.params.body].R;
      var units = 6 * (A.orbitRadius || R) / R;         // planet radius = 6 scene units
      scene.setOrbitRing(P.sampleOrbit(S.params, 128).map(function (q) {
        return { x: q.x / R * 6, y: q.y / R * 6, z: q.z / R * 6 };
      }), A.inclination);
      S._scenePerMetre = 6 / R;
      scene.setToggles(S.toggles);
      if (S.camMode !== 'follow') scene.cameraPreset(S.camMode === 'free' ? 'free' : S.camMode, { dist: units * 1.9 + 10 });
    }

    if (G['p-v']) {
      G['p-v'].innerHTML = A.ok ? U.fmt(A.speed, 0) + ' <span class="unit">m/s</span>' : '—';
      G['p-T'].innerHTML = A.ok ? U.fmt(A.period / 60, 1) + ' <span class="unit">min</span>' : '—';
      G['p-geo'].innerHTML = A.ok
        ? (A.geostationary ? '<strong>geostationary!</strong>' : U.fmt(A.revsPerDay, 2) + ' revs / day')
        : '—';
    }
    if (G['p-status']) G['p-status'].textContent = A.degenerate ? A.reason :
      'Ideal circular orbit: no drag, spherical planet, two-body gravity. Playback runs at ' + U.fmt(S.timeScale, 0) + '× real time.';
    if (G['launch-note']) G['launch-note'].textContent = A.degenerate ? A.reason : '';

    if (graph) {
      var rng = BODY_RANGE[S.params.body];
      var pts = [];
      for (var h = rng.min; h <= rng.max; h += (rng.max - rng.min) / 90) {
        var a = P.analyze({ body: S.params.body, altitudeKm: h, inclinationDeg: 0 });
        if (a.ok) pts.push({ x: h, y: a.period / 60 });
      }
      graph.setSeries([{ points: pts, color: '#FF6B50', label: 'Kepler III: T ∝ r^1.5' }], {
        xLabel: 'Altitude (km)', yLabel: 'Period (min)'
      });
      if (A.ok) graph.setMarker(S.params.altitudeKm, A.period / 60, '#172747');
      else graph.clearMarker();
      graph.draw();
    }
    updateBadge();
  }

  function updateBadge() {
    if (!G['sim-badge']) return;
    var A = S.analysis;
    if (S.mode === 'running') G['sim-badge'].textContent = 'Orbiting · t = ' + U.fmt(S.t / 60, 1) + ' min (' + U.fmt(S.t / (A.period || 1), 2) + ' revolutions)';
    else if (S.mode === 'paused') G['sim-badge'].textContent = 'Paused · t = ' + U.fmt(S.t / 60, 1) + ' min (scrub the timeline)';
    else G['sim-badge'].textContent = A.degenerate ? 'Adjust parameters' : 'Ready · one orbit = ' + U.fmt(A.period / 60, 1) + ' min';
  }

  function doLaunch() {
    if (!S.analysis.ok) { U.toast(S.analysis.reason, 'warn'); return; }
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
  }

  function tick(dt) {
    if (S.mode !== 'running') return;
    S.t += dt * S.timeScale;
    var T = S.analysis.period;
    if (S.t >= T) {
      S.t = T;
      updateAtTime(S.t, { flying: true });
      S.mode = 'paused';
      U.toast('One complete orbit in ' + U.fmt(T / 60, 1) + ' minutes (' + U.fmt(T, 0) + ' s). Press Resume to keep flying.', 'ok');
      setButtons();
      updateBadge();
      return;
    }
    updateAtTime(S.t, { flying: true });
  }

  function updateAtTime(t, opts) {
    opts = opts || {};
    var pos = P.positionAt(S.params, t);
    var vel = P.velocityAt(S.params, t);
    var k = S._scenePerMetre || 0;
    if (scene) {
      var sp = { x: pos.x * k, y: pos.y * k, z: pos.z * k };
      scene.setSatellite(sp, vel, { flying: opts.flying });
      if (S.camMode === 'follow') scene.setFollowPos(sp);
      if (opts.flying && S.mode === 'running') scene.pushTrail(sp);
    }
    var A = S.analysis;
    if (G['m-t']) {
      G['m-t'].innerHTML = U.fmt(t, 0) + ' <span class="unit">s</span>';
      G['m-r'].innerHTML = U.fmt(A.orbitRadius / 1000, 0) + ' <span class="unit">km</span>';
      G['m-alt'].innerHTML = U.fmt(A.altitude / 1000, 0) + ' <span class="unit">km</span>';
      G['m-v'].innerHTML = U.fmt(Math.hypot(vel.vx, vel.vy, vel.vz), 0) + ' <span class="unit">m/s</span>';
      G['m-T'].innerHTML = U.fmt(A.period / 60, 1) + ' <span class="unit">min</span>';
      G['m-revs'].innerHTML = U.fmt(A.revsPerDay, 2) + ' <span class="unit">/day</span>';
    }
    if (graph && opts.flying) graph.setMarker(S.params.altitudeKm, A.period / 60, '#172747');
    if (G['scrub'] && S.mode === 'running') G['scrub'].value = String(Math.round(1000 * t / A.period));
    if (G['scrub-val']) G['scrub-val'].textContent = 't = ' + U.fmt(t / 60, 1) + ' min';
    updateBadge();
  }

  /* ---------- guided investigation: period vs radius ---------- */
  function runGuidedTrial() {
    var raw = G['predict-input'] ? G['predict-input'].value : '';
    var pred = parseFloat(raw);
    if (!isFinite(pred) || pred <= 0) {
      U.toast('Enter your predicted period in minutes first (a positive number).', 'warn');
      if (G['predict-input']) { G['predict-input'].focus(); G['predict-input'].classList.add('err'); }
      return;
    }
    if (G['predict-input']) G['predict-input'].classList.remove('err');
    if (!S.analysis.ok) {
      U.toast('Fix the altitude first — the current setting is not a valid orbit.', 'warn');
      return;
    }
    S.pendingPrediction = null;
    resetRun(true);
    S.pendingPrediction = pred;
    S._pendingAltitude = S.params.altitudeKm;
    doLaunch();
    U.toast('Prediction recorded: ' + U.fmt(pred, 1) + ' min at ' + U.fmt(S.params.altitudeKm, 0) + ' km.', 'info');
  }

  function recordTrial(predicted) {
    var A = S.analysis;
    var actualMin = A.period / 60;
    var err = Math.abs(actualMin - predicted) / actualMin * 100;
    S.trials.push({ altitude: S._pendingAltitude || S.params.altitudeKm, inclination: S.params.inclinationDeg, predicted: predicted, actual: actualMin, err: err });
    N.progress.recordPrediction('orbit-3d', { altitude: S.params.altitudeKm, predicted: predicted, actual: actualMin });
    renderTrials();
  }

  function renderTrials() {
    if (!G['guided-body']) return;
    G['guided-body'].innerHTML = S.trials.map(function (tr, i) {
      return '<tr>' +
        '<td class="txt">' + (i + 1) + '</td>' +
        '<td>' + U.fmt(tr.altitude, 0) + '</td>' +
        '<td>' + U.fmt(tr.inclination, 0) + '\u00b0</td>' +
        '<td>' + U.fmt(tr.predicted, 1) + '</td>' +
        '<td>' + U.fmt(tr.actual, 1) + '</td>' +
        '<td>' + U.fmt(tr.err, 1) + '%</td></tr>';
    }).join('');
    if (G['guided-summary']) {
      G['guided-summary'].innerHTML = S.trials.length
        ? 'Trials: <strong>' + S.trials.length + '</strong> — Kepler\u2019s third law T ∝ r^1.5 predicts every row. Note: inclination changes the orbit\u2019s tilt but NOT its period.'
        : '<span class="muted">No trials yet. Set an altitude, predict the period in minutes, then run the trial.</span>';
    }
    if (S.trials.length >= 3 && G['show-why']) G['show-why'].classList.remove('hidden');
  }

  function preset(mode) {
    if (!scene) return;
    var A = S.analysis;
    var units = A.ok ? 6 * A.orbitRadius / P.BODIES[S.params.body].R : 12;
    scene.cameraPreset(mode, { dist: units * 1.9 + 10 });
  }

  function refreshComplete() {
    var done = N.progress.isLabComplete('orbit-3d');
    if (G['complete-btn']) {
      G['complete-btn'].className = 'btn ' + (done ? 'btn-ok' : 'btn-ghost');
      G['complete-btn'].innerHTML = done ? U.icon('check') + ' Completed — tap to undo' : 'Mark this experiment as completed';
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
