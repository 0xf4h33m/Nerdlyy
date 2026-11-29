/* Nerdlyy — Flagship lab application logic: state machine, controls,
   measurements, graph, guided investigation, quiz. Physics via N.physics.projectile;
   rendering via N.labs.projectileScene; graphing via N.Graph. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.projectile;
  var scene = null, graph = null;

  var S = {
    mode: 'idle',            // idle | running | paused | landed | done
    t: 0,
    timeScale: 1,
    params: { v0: 25, theta: 45, phi: 0, g: 9.81, y0: 0 },
    analysis: null,
    samples: null,
    tEnd: 0,                 // flight time, or capped time when it never lands
    pendingPrediction: null,
    trials: [],
    toggles: { trajectory: true, velocity: true, components: false, guides: true },
    camMode: 'free'
  };

  var G = {}; // element cache

  var G_PRESETS = { earth: 9.81, moon: 1.62, mars: 3.71, jupiter: 24.79, zero: 0 };

  document.addEventListener('DOMContentLoaded', function () {
    ['v0', 'theta', 'phi', 'g', 'y0', 'v0-val', 'theta-val', 'phi-val', 'g-val', 'y0-val',
     'g-preset', 'launch', 'pause', 'reset', 'replay', 'timescale', 'scrub', 'scrub-val', 'cur-angle',
     'm-t', 'm-x', 'm-y', 'm-z', 'm-vx', 'm-vy', 'm-vz', 'm-v',
     'p-t', 'p-range', 'p-h', 'p-status', 'launch-note',
     'graph-canvas', 'sim-stage', 'sim-badge',
     't-trajectory', 't-velocity', 't-components', 't-guides',
     'cam-free', 'cam-side', 'cam-top', 'cam-follow', 'cam-reset',
     'predict-input', 'run-trial', 'guided-body', 'guided-summary',
     'show-why', 'why-box', 'quiz-box', 'complete-btn', 'assume-btn', 'modal-back'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (!G['sim-stage']) return;

    /* ---------- 3D scene ---------- */
    scene = N.labs.projectileScene.create(G['sim-stage'], { onTick: tick });
    if (scene) {
      scene.onCamMode = function (m) {
        S.camMode = m;
        ['free', 'side', 'top', 'follow'].forEach(function (k) {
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

    /* ---------- graph ---------- */
    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);

    /* ---------- bind controls ---------- */
    bindPair('v0');
    bindPair('theta');
    bindPair('phi');
    bindPair('g');
    bindPair('y0');

    if (G['g-preset']) G['g-preset'].addEventListener('change', function () {
      var v = G_PRESETS[G['g-preset'].value];
      if (v == null) return; // custom
      setParam('g', v);
      syncGPreset();
    });

    bindBtn('launch', doLaunch);
    bindBtn('pause', doPause);
    bindBtn('reset', doReset);
    bindBtn('replay', doReplay);
    bindBtn('cam-free', function () { presetCam('free'); });
    bindBtn('cam-side', function () { presetCam('side'); });
    bindBtn('cam-top', function () { presetCam('top'); });
    bindBtn('cam-follow', function () { presetCam('follow'); });
    bindBtn('cam-reset', function () { presetCam('free'); });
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
      S.t = (parseFloat(G['scrub'].value) / 1000) * S.tEnd;
      updateAtTime(S.t, { flying: true });
      setButtons();
    });

    [['t-trajectory', 'trajectory'], ['t-velocity', 'velocity'], ['t-components', 'components'], ['t-guides', 'guides']].forEach(function (p) {
      var el = G[p[0]];
      if (!el) return;
      el.checked = S.toggles[p[1]];
      el.addEventListener('change', function () {
        S.toggles[p[1]] = el.checked;
        if (scene) scene.setToggles(S.toggles);
        updateAtTime(S.t, { flying: S.mode === 'running' || S.mode === 'paused' });
      });
    });

    bindBtn('run-trial', runGuidedTrial);
    bindBtn('complete-btn', function () { N.progress.markLabComplete('projectile-motion'); refreshComplete(); });
    bindBtn('assume-btn', function () { G['modal-back'].classList.remove('hidden'); });
    bindBtn('modal-back', function (e) { if (e.target === G['modal-back']) G['modal-back'].classList.add('hidden'); });
    var mc = G['modal-back'] ? G['modal-back'].querySelector('.modal-close') : null;
    if (mc) mc.addEventListener('click', function () { G['modal-back'].classList.add('hidden'); });

    window.addEventListener('pagehide', function () { if (scene) scene.dispose(); });

    /* ---------- quiz ---------- */
    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: 'projectile-motion',
        title: 'Projectile motion — check your understanding',
        questions: [
          {
            q: 'On level ground (no air resistance), with fixed launch speed, which elevation angle gives the maximum horizontal range?',
            options: ['15\u00b0', '30\u00b0', '45\u00b0', '60\u00b0', '75\u00b0'],
            answer: 2,
            explain: 'Range R = v\u2080\u00b2 sin 2\u03b8 / g is largest when sin 2\u03b8 = 1, i.e. 2\u03b8 = 90\u00b0, so \u03b8 = 45\u00b0. Try it in the lab: 30\u00b0 and 60\u00b0 give equal (shorter) ranges.'
          },
          {
            q: 'A ball is launched at 20 m/s at 30\u00b0 above horizontal, on level ground, g = 9.81 m/s\u00b2. What is the horizontal range?',
            options: ['About 35 m', 'About 20 m', 'About 41 m', 'About 10 m'],
            answer: 0,
            explain: 'R = v\u2080\u00b2 sin 2\u03b8 / g = 400 \u00d7 sin 60\u00b0 / 9.81 \u2248 400 \u00d7 0.866 / 9.81 \u2248 35.3 m. You can verify this exact case in the sandbox.'
          },
          {
            q: 'Two launches with the same speed: 30\u00b0 and 60\u00b0 above horizontal. How do their ranges compare (level ground, no air resistance)?',
            options: ['The 60\u00b0 shot travels further', 'The 30\u00b0 shot travels further', 'They are equal', 'It depends on the mass'],
            answer: 2,
            explain: '30\u00b0 and 60\u00b0 are complementary angles: sin(2\u00d730\u00b0) = sin 60\u00b0 = sin(2\u00d760\u00b0) = sin 120\u00b0. Same speed + complementary angles = same range. The 60\u00b0 shot just spends longer in the air and climbs higher.'
          },
          {
            q: 'Keeping the angle fixed, you double the launch speed. The range becomes\u2026',
            options: ['Double', 'Four times', 'Half', 'Unchanged'],
            answer: 1,
            explain: 'R \u221d v\u2080\u00b2, so doubling speed multiplies the range by 2\u00b2 = 4. Doubling speed also doubles the flight time and quadruples the maximum height.'
          },
          {
            q: 'A projectile is at its highest point. Which statement about its velocity there is correct?',
            options: ['The velocity is zero', 'Only the vertical component is zero; the horizontal component is unchanged', 'The velocity is vertical', 'The velocity points downward'],
            answer: 1,
            explain: 'Horizontal and vertical motion are independent: v<sub>x</sub> = v<sub>0</sub> cos θ never changes (no air resistance), while v<sub>y</sub> = v<sub>0</sub> sin θ − g t passes through zero at the apex. Watch the component arrows in the 3D lab to see it.'
          }
        ],
        onPass: function () { N.progress.markLabComplete('projectile-motion'); refreshComplete(); }
      });
    }

    recompute();
    updateAtTime(0, { flying: false });
    setButtons();
    refreshComplete();
  });

  /* ================= helpers ================= */

  function bindBtn(id, fn) { if (G[id]) G[id].addEventListener('click', fn); }

  function bindPair(sliderId) {
    var sl = G[sliderId];
    if (!sl) return;
    sl.addEventListener('input', function () {
      setParam(sliderId, parseFloat(sl.value), true);
    });
  }

  function setParam(key, value, fromSlider) {
    if (S.mode === 'running' || S.mode === 'paused' || S.mode === 'landed') {
      doReset(true);
      U.toast('Parameters changed — the experiment was reset. Press Launch to fly the new setup.', 'warn');
    }
    S.params[key] = value;
    if (key === 'g') syncGPreset();
    var sl = G[key];
    if (sl && !fromSlider) sl.value = value;
    var vs = G[key + '-val'];
    if (vs) vs.innerHTML = paramLabel(key, value);
    if (key === 'theta' && G['cur-angle']) G['cur-angle'].textContent = U.fmt(value, 0) + '\u00b0';
    recompute();
    updateAtTime(S.t, { flying: false });
    setButtons();
  }

  function paramLabel(key, v) {
    switch (key) {
      case 'v0': return U.fmt(v, 1) + ' m/s';
      case 'theta': return U.fmt(v, 0) + '\u00b0';
      case 'phi': return U.fmt(v, 0) + '\u00b0';
      case 'g': return U.fmt(v, 2) + ' m/s\u00b2';
      case 'y0': return U.fmt(v, 1) + ' m';
    }
    return String(v);
  }

  function syncGPreset() {
    if (!G['g-preset']) return;
    var sel = G['g-preset'];
    var v = Math.round(S.params.g * 100) / 100;
    var match = Object.keys(G_PRESETS).filter(function (k) { return Math.abs(G_PRESETS[k] - v) < 0.005; })[0];
    sel.value = match || 'custom';
  }

  function fmtStep(v, step) { return String(Math.round(v / step) * step); }
  function clampN(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }


  function recompute() {
    S.analysis = P.analyze(S.params);
    var s = P.sampleTrajectory(S.params, 90, 30);
    S.samples = s.points;
    S.tEnd = S.analysis.lands && isFinite(S.analysis.tFlight) ? S.analysis.tFlight : 30;

    if (scene) {
      scene.setCannon(S.params);
      scene.setTrajectory(s.points);
      scene.setLanding(S.analysis.xLand, S.analysis.zLand, S.analysis.lands && S.analysis.tFlight > 0);
      scene.setApex(S.analysis.xApex, S.analysis.maxHeight, S.analysis.zApex, S.analysis.lands && S.analysis.tApex > 0);
      scene.setToggles(S.toggles);
    }

    // predicted values panel
    if (G['p-t']) {
      G['p-t'].innerHTML = S.analysis.lands && isFinite(S.analysis.tFlight)
        ? U.fmt(S.analysis.tFlight, 2) + ' <span class="unit">s</span>'
        : 'never';
      G['p-range'].innerHTML = S.analysis.lands ? U.fmt(S.analysis.range, 1) + ' <span class="unit">m</span>' : '—';
      G['p-h'].innerHTML = U.fmt(S.analysis.maxHeight, 1) + ' <span class="unit">m</span>';
    }
    if (G['p-status']) {
      G['p-status'].textContent = S.analysis.degenerate
        ? S.analysis.reason
        : (S.analysis.lands ? 'Ideal model: no air resistance, uniform g. Values above are theoretical predictions.' : S.analysis.reason);
    }
    if (G['launch-note']) {
      G['launch-note'].textContent = S.analysis.degenerate ? S.analysis.reason : '';
    }

    // graph
    if (graph) {
      var pts = S.samples.map(function (q) {
        return { x: P.horizDistance(S.params, q.t), y: q.y };
      });
      graph.setSeries([{ points: pts, color: '#FF6B50', label: 'Trajectory (model)' }], {
        xLabel: 'Horizontal distance (m)', yLabel: 'Height (m)'
      });
      graph.draw();
    }
    updateBadge();
  }

  function updateBadge() {
    if (!G['sim-badge']) return;
    var a = S.analysis;
    if (S.mode === 'running') G['sim-badge'].textContent = 'Flying · t = ' + U.fmt(S.t, 2) + ' s';
    else if (S.mode === 'paused') G['sim-badge'].textContent = 'Paused · t = ' + U.fmt(S.t, 2) + ' s (scrub the timeline)';
    else if (S.mode === 'landed') G['sim-badge'].textContent = 'Landed · range ' + U.fmt(a.range, 1) + ' m';
    else G['sim-badge'].textContent = a.degenerate ? 'Adjust parameters' : (a.lands ? 'Ready · predicted range ' + U.fmt(a.range, 1) + ' m' : 'Ready · this projectile never lands');
  }

  /* ---------- simulation flow ---------- */

  function doLaunch() {
    if (S.analysis.degenerate) { U.toast(S.analysis.reason, 'warn'); return; }
    S.mode = 'running';
    S.t = 0;
    if (scene) { scene.clearTrail(); if (S.camMode === 'follow') presetCam('follow'); }
    setButtons();
    updateAtTime(0, { flying: true });
  }

  function doPause() {
    if (S.mode === 'running') { S.mode = 'paused'; }
    else if (S.mode === 'paused') { S.mode = 'running'; }
    setButtons();
    updateBadge();
  }

  function doReset(silent) {
    S.mode = 'idle';
    S.t = 0;
    S.pendingPrediction = null;
    if (scene) scene.clearTrail();
    if (G['scrub']) G['scrub'].value = 0;
    setButtons();
    updateAtTime(0, { flying: false });
    if (!silent) updateBadge();
  }

  function doReplay() {
    S.pendingPrediction = null;
    doLaunch();
  }

  function setButtons() {
    if (G['launch']) {
      G['launch'].disabled = S.analysis.degenerate;
      G['launch'].style.opacity = S.analysis.degenerate ? .5 : '';
    }
    if (G['pause']) {
      G['pause'].disabled = !(S.mode === 'running' || S.mode === 'paused');
      G['pause'].innerHTML = (S.mode === 'paused' ? 'Resume ' : 'Pause ') + U.icon(S.mode === 'paused' ? 'play' : 'pause');
    }
    if (G['replay']) G['replay'].disabled = S.mode === 'idle';
  }

  function tick(dt) {
    if (S.mode !== 'running') return;
    S.t += dt * S.timeScale;
    if (S.t >= S.tEnd) {
      S.t = S.tEnd;
      updateAtTime(S.t, { flying: true, landing: true });
      onLanded();
      return;
    }
    updateAtTime(S.t, { flying: true });
  }

  function onLanded() {
    S.mode = S.analysis.lands ? 'landed' : 'done';
    setButtons();
    updateBadge();
    if (S.analysis.lands) {
      U.toast('Landed at ' + U.fmt(S.analysis.range, 1) + ' m (flight time ' + U.fmt(S.analysis.tFlight, 2) + ' s).', 'ok');
      if (S.pendingPrediction != null) recordTrial(S.pendingPrediction);
    } else {
      U.toast('30 simulated seconds elapsed without landing — ' + S.analysis.reason, 'warn', 5000);
    }
    S.pendingPrediction = null;
  }

  function updateAtTime(t, opts) {
    opts = opts || {};
    var pos = P.positionAt(S.params, t);
    var vel = P.velocityAt(S.params, t);
    if (scene) {
      scene.setProjectile(pos, vel, { flying: opts.flying });
      if (opts.flying && S.mode === 'running') scene.pushTrail(pos);
      scene.setFollowPos(pos);
    }
    var speed = Math.sqrt(vel.vx * vel.vx + vel.vy * vel.vy + vel.vz * vel.vz);
    if (G['m-t']) {
      G['m-t'].innerHTML = U.fmt(t, 2) + ' <span class="unit">s</span>';
      G['m-x'].innerHTML = U.fmt(pos.x, 1) + ' <span class="unit">m</span>';
      G['m-y'].innerHTML = U.fmt(pos.y, 1) + ' <span class="unit">m</span>';
      G['m-z'].innerHTML = U.fmt(pos.z, 1) + ' <span class="unit">m</span>';
      G['m-vx'].innerHTML = U.fmt(vel.vx, 1) + ' <span class="unit">m/s</span>';
      G['m-vy'].innerHTML = U.fmt(vel.vy, 1) + ' <span class="unit">m/s</span>';
      G['m-vz'].innerHTML = U.fmt(vel.vz, 1) + ' <span class="unit">m/s</span>';
      G['m-v'].innerHTML = U.fmt(speed, 1) + ' <span class="unit">m/s</span>';
    }
    if (graph) {
      if (opts.flying || S.mode === 'paused' || S.mode === 'landed' || S.mode === 'done') {
        graph.setMarker(P.horizDistance(S.params, t), pos.y, '#172747');
      } else graph.clearMarker();
      graph.draw();
    }
    if (G['scrub'] && S.mode === 'running') G['scrub'].value = String(Math.round(1000 * t / S.tEnd));
    if (G['scrub-val']) G['scrub-val'].textContent = 't = ' + U.fmt(t, 2) + ' s';
    updateBadge();
  }

  /* ---------- guided experiment ---------- */

  function runGuidedTrial() {
    var raw = G['predict-input'] ? G['predict-input'].value : '';
    var pred = parseFloat(raw);
    if (!isFinite(pred) || pred <= 0) {
      U.toast('Enter your predicted range in metres first (a positive number).', 'warn');
      if (G['predict-input']) { G['predict-input'].focus(); G['predict-input'].classList.add('err'); }
      return;
    }
    if (G['predict-input']) G['predict-input'].classList.remove('err');
    if (S.analysis.degenerate || !S.analysis.lands) {
      U.toast('Current settings never produce a landing — use the recommended settings for the investigation.', 'warn');
      return;
    }
    S.pendingPrediction = null;
    doReset(true);
    S.pendingPrediction = pred;   // set AFTER doReset (which clears it)
    doLaunch();
    U.toast('Prediction recorded: ' + U.fmt(pred, 1) + ' m. Watch where it actually lands.', 'info');
  }

  function recordTrial(predicted) {
    var a = S.analysis;
    var err = Math.abs(a.range - predicted) / a.range * 100;
    S.trials.push({ theta: S.params.theta, v0: S.params.v0, g: S.params.g, y0: S.params.y0, predicted: predicted, actual: a.range, err: err });
    N.progress.recordPrediction('projectile-motion', { theta: S.params.theta, predicted: predicted, actual: a.range });
    renderTrials();
  }

  function renderTrials() {
    if (!G['guided-body']) return;
    G['guided-body'].innerHTML = S.trials.map(function (tr, i) {
      var off = Math.abs(tr.v0 - 25) > 0.5 || Math.abs(tr.g - 9.81) > 0.02 || tr.y0 > 0.5;
      return '<tr' + (off ? ' class="diff"' : '') + '>' +
        '<td class="txt">' + (i + 1) + (off ? ' <span class="tiny" title="Settings differ from the recommended ones">*</span>' : '') + '</td>' +
        '<td>' + U.fmt(tr.theta, 0) + '\u00b0</td>' +
        '<td>' + U.fmt(tr.v0, 1) + '</td>' +
        '<td>' + U.fmt(tr.g, 2) + '</td>' +
        '<td>' + U.fmt(tr.predicted, 1) + '</td>' +
        '<td>' + U.fmt(tr.actual, 1) + '</td>' +
        '<td>' + U.fmt(tr.err, 1) + '%</td></tr>';
    }).join('');
    if (G['guided-summary']) {
      if (!S.trials.length) {
        G['guided-summary'].innerHTML = '<span class="muted">No trials recorded yet. Set an angle, predict the range, and run a trial.</span>';
      } else {
        var best = S.trials.reduce(function (b, t) { return t.actual > b.actual ? t : b; }, S.trials[0]);
        G['guided-summary'].innerHTML = 'Trials: <strong>' + S.trials.length + '</strong> · best range so far: <strong>' +
          U.fmt(best.actual, 1) + ' m</strong> at <strong>' + U.fmt(best.theta, 0) + '\u00b0</strong>' +
          (S.trials.length >= 3 ? ' — enough data to answer the question below.' : '');
      }
    }
    if (S.trials.length >= 3 && G['show-why']) G['show-why'].classList.remove('hidden');
  }

  function presetCam(mode) {
    if (!scene) return;
    var a = S.analysis;
    scene.cameraPreset(mode, {
      headingRad: S.params.phi * Math.PI / 180,
      range: (a && a.lands && isFinite(a.range)) ? a.range : 60,
      maxHeight: a ? a.maxHeight : 12
    });
  }

  function refreshComplete() {
    var done = N.progress.isLabComplete('projectile-motion');
    if (G['complete-btn']) {
      G['complete-btn'].className = 'btn ' + (done ? 'btn-ok' : 'btn-ghost');
      G['complete-btn'].innerHTML = done ? U.icon('check') + ' Completed — tap to undo' : 'Mark this experiment as completed';
    }
  }

})(window.NERDLYY = window.NERDLYY || {});
