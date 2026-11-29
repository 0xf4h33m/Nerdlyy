/* Nerdlyy — Gas Piston PV 3D lab application: three thermodynamic processes on
   an ideal gas, animated piston, PV diagram, guided investigation, quiz.
   Physics: N.physics.gasLaws (PV = nRT, R = 8.314) · Scene: N.labs.gpiston3dScene.
   Isothermal (T fixed): P₁V₁ = P₂V₂ · Isobaric (P fixed): V₁/T₁ = V₂/T₂ ·
   Isochoric (V fixed): P₁/T₁ = P₂/T₂. The renderer never computes a formula. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.gasLaws;
  var scene = null, graph = null;

  var V_MIN = 5, V_MAX = 50, ANIM_MS = 2500, DVF = 0.3; // target ΔV = ±30%

  var S = {
    n: 1, T: 300, V: 24.6,          // V in litres, T in K
    mode: 'isothermal',
    pAnchor: null,                   // fixed P (Pa) while isobaric
    anim: { on: false, fromV: 0, toV: 0, t0: 0 },
    toggles: { showPV: true, showParticles: true, labels: true },
    trials: []
  };

  var G = {};

  document.addEventListener('DOMContentLoaded', function () {
    ['moles', 'temp', 'mode', 'mode-hint',
     'moles-val', 'temp-val',
     'compress', 'expand', 'stop',
     't-pv', 't-particles', 't-labels',
     'cam-free', 'cam-top', 'cam-front', 'cam-reset',
     'm-p', 'm-v', 'm-t', 'm-n-pv',
     'graph-panel', 'pv-canvas', 'sim-stage', 'sim-badge', 'graph-note',
     'predict-input', 'run-trial', 'guided-body', 'guided-summary',
     'show-why', 'why-box', 'quiz-box', 'complete-btn', 'assume-btn', 'modal-back'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (!G['sim-stage']) return;

    scene = N.labs.gpiston3dScene.create(G['sim-stage'], {});
    if (!scene) {
      var note = document.createElement('div');
      note.className = 'note note-warn';
      note.innerHTML = '<p>3D view unavailable in this browser (WebGL disabled). Measurements, PV diagram and the guided experiment remain fully functional.</p>';
      G['sim-stage'].parentNode.insertBefore(note, G['sim-stage'].nextSibling);
    }

    bindPair('moles', function (v) { return U.fmt(v, 1) + ' mol'; });
    bindPair('temp', function (v) { return U.fmt(v, 0) + ' K'; });

    if (G['mode']) G['mode'].addEventListener('change', function () {
      setMode(G['mode'].value);
    });

    bindBtn('compress', function () { movePiston(-DVF); });
    bindBtn('expand', function () { movePiston(+DVF); });
    bindBtn('stop', function () { S.anim.on = false; });

    [['t-pv', 'showPV'], ['t-particles', 'showParticles'], ['t-labels', 'labels']].forEach(function (pr) {
      var el = G[pr[0]];
      if (!el) return;
      el.checked = S.toggles[pr[1]];
      el.addEventListener('change', function () {
        S.toggles[pr[1]] = el.checked;
        if (pr[1] === 'showPV' && G['graph-panel']) G['graph-panel'].classList.toggle('hidden', !el.checked);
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
    bindBtn('complete-btn', function () { N.progress.markLabComplete('gas-piston-3d'); refreshComplete(); });
    bindBtn('assume-btn', function () { G['modal-back'].classList.remove('hidden'); });
    bindBtn('modal-back', function (e) { if (e.target === G['modal-back']) G['modal-back'].classList.add('hidden'); });
    var mc = G['modal-back'] ? G['modal-back'].querySelector('.modal-close') : null;
    if (mc) mc.addEventListener('click', function () { G['modal-back'].classList.add('hidden'); });
    window.addEventListener('pagehide', function () { if (scene && scene.base) scene.base.dispose(); });

    if (G['pv-canvas']) graph = new N.Graph(G['pv-canvas']);

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: 'gas-piston-3d',
        title: 'Gas processes — check your understanding',
        questions: [
          {
            q: 'An isothermal process holds T fixed. What happens to PV during it?',
            options: ['PV rises steadily', 'PV stays constant (P₁V₁ = P₂V₂)', 'PV falls steadily', 'PV oscillates'],
            answer: 1,
            explain: 'PV = nRT, and with n and T fixed the product PV is nailed down — that IS Boyle\'s law. Compress the piston in the lab and watch the PV readout refuse to move.'
          },
          {
            q: 'In which process does heating change the gas\'s internal energy while the gas does no work?',
            options: ['isothermal expansion', 'isobaric expansion', 'isochoric heating', 'none — ideal gases cannot be heated'],
            answer: 2,
            explain: 'Isochoric means V fixed, so W = ∫P dV = 0 — every joule of heat changes the internal energy, which for an ideal gas is ∝ T. The piston cannot move, so P climbs instead (Gay-Lussac).'
          },
          {
            q: 'The lab shows T in kelvin. A gas at 27 °C is at…',
            options: ['27 K', 'about 300 K', 'about 246 K', '273 K by definition'],
            answer: 1,
            explain: 'T(K) = T(°C) + 273.15, so 27 °C ≈ 300 K. The gas laws use absolute temperature — using °C would make Charles\'s law predict zero volume at the freezing point of water.'
          }
        ]
      });
    }

    setMode('isothermal');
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
      syncFromSliders();
    };
    G[id].addEventListener('input', upd);
    upd();
  }
  function preset(mode) { if (scene) scene.cameraPreset(mode); }

  function syncFromSliders() {
    if (G['moles']) S.n = parseFloat(G['moles'].value);
    if (G['temp'] && !G['temp'].disabled) S.T = parseFloat(G['temp'].value);
    refresh();
  }

  /* ---------- process state machine ---------- */
  function setMode(mode) {
    S.mode = mode;
    if (mode === 'isobaric') {
      // pin the pressure at the instant of switching; T becomes an output
      S.pAnchor = currentPressurePa();
      if (G['temp']) G['temp'].disabled = true;
    } else {
      S.pAnchor = null;
      if (G['temp']) G['temp'].disabled = false;
    }
    var pinV = mode === 'isochoric';
    if (G['compress']) G['compress'].disabled = pinV;
    if (G['expand']) G['expand'].disabled = pinV;
    var hints = {
      isothermal: 'Isothermal: T is held fixed, so compressing raises P along an isotherm (Boyle).',
      isobaric: 'Isobaric: P is pinned, so the piston moves freely and T follows V — the T slider rides along.',
      isochoric: 'Isochoric: the piston is pinned — volume cannot move, so the T slider now drives P (Gay-Lussac).'
    };
    if (G['mode-hint']) G['mode-hint'].textContent = hints[mode] || '';
    refresh();
  }

  /* pressure from the process law — physics module only */
  function currentPressurePa() {
    if (S.mode === 'isobaric' && S.pAnchor != null) return S.pAnchor;
    return P.idealPressure(S.n, S.T, S.V / 1000);   // isothermal & isochoric: P = nRT/V
  }

  /* after a volume change, settle whichever variable the process leaves free */
  function applyProcess() {
    if (S.mode === 'isobaric' && S.pAnchor != null) {
      S.T = P.idealTemperature(S.n, S.pAnchor, S.V / 1000);  // T = PV/nR
    }
    /* isothermal: T stays · isochoric: V cannot change (buttons blocked) */
  }

  function movePiston(frac) {
    if (S.mode === 'isochoric') {
      U.toast('The piston is pinned in the isochoric process — use the temperature slider.', 'warn');
      return;
    }
    var target = U.clamp(S.V * (1 + frac), V_MIN, V_MAX);
    startAnim(target);
  }

  function startAnim(toV) {
    S.anim.on = true;
    S.anim.fromV = S.V;
    S.anim.toV = toV;
    S.anim.t0 = performance.now();
    requestAnimationFrame(stepAnim);
  }

  function stepAnim(now) {
    if (!S.anim.on) return;
    var k = Math.min(1, (now - S.anim.t0) / ANIM_MS);
    var e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;  // easeInOutCubic
    S.V = S.anim.fromV + (S.anim.toV - S.anim.fromV) * e;
    applyProcess();
    refresh();
    if (k < 1) requestAnimationFrame(stepAnim);
    else S.anim.on = false;
  }

  /* ---------- display ---------- */
  function refresh() {
    var pPa = currentPressurePa();
    var pKpa = pPa / 1000;
    var pvJ = pPa * (S.V / 1000);

    if (G['m-p']) G['m-p'].innerHTML = U.fmt(pKpa, 1) + ' <span class="unit">kPa</span>';
    if (G['m-v']) G['m-v'].innerHTML = U.fmt(S.V, 1) + ' <span class="unit">L</span>';
    if (G['m-t']) G['m-t'].innerHTML = U.fmt(S.T, 1) + ' <span class="unit">K</span>';
    if (G['m-n-pv']) G['m-n-pv'].innerHTML = U.fmt(pvJ, 1) + ' <span class="unit">J</span>';
    if (G['temp-val'] && S.mode === 'isobaric') {
      G['temp-val'].textContent = U.fmt(S.T, 0) + ' K';   // T is an output here
    }

    if (scene) scene.setState({
      V: S.V, T: S.T,
      showParticles: S.toggles.showParticles, labels: S.toggles.labels
    });

    drawGraph(pKpa);
    if (G['sim-badge']) {
      G['sim-badge'].textContent = S.mode + ' · P = ' + U.fmt(pKpa, 1) + ' kPa · V = ' + U.fmt(S.V, 1) + ' L';
    }
  }

  /* isotherm PV = nRT at the current T, dot riding at the live state */
  function drawGraph(pKpa) {
    if (!graph) return;
    var pts = [], i, V;
    for (i = 0; i <= 120; i++) {
      V = V_MIN + (V_MAX - V_MIN) * i / 120;
      pts.push({ x: V, y: P.idealPressure(S.n, S.T, V / 1000) / 1000 });
    }
    graph.setSeries([{ points: pts, color: '#FF6B50', label: 'isotherm T = ' + U.fmt(S.T, 0) + ' K' }],
      { xLabel: 'V (L)', yLabel: 'P (kPa)' });
    graph.setMarker(S.V, pKpa, '#172747');
    if (G['graph-note']) {
      G['graph-note'].textContent = 'The dot rides the isotherm of the current temperature.';
    }
    graph.draw();
  }

  /* ---------- guided investigation: predict P after compression ---------- */
  function runGuidedTrial() {
    if (S.anim.on) {
      U.toast('Wait for the piston to settle, then predict.', 'warn');
      return;
    }
    if (S.mode === 'isochoric') {
      U.toast('Isochoric keeps V fixed — switch to isothermal or isobaric to compress.', 'warn');
      return;
    }
    var pred = parseFloat(G['predict-input'] ? G['predict-input'].value : '');
    if (!isFinite(pred) || pred <= 0) {
      U.toast('Enter your predicted final pressure in kilopascals first (a positive number).', 'warn');
      if (G['predict-input']) { G['predict-input'].focus(); G['predict-input'].classList.add('err'); }
      return;
    }
    if (G['predict-input']) G['predict-input'].classList.remove('err');

    var V1 = S.V, V2 = U.clamp(V1 * (1 - DVF), V_MIN, V_MAX);
    var P1 = currentPressurePa(), P2;
    if (S.mode === 'isobaric') {
      P2 = P1;                                        // pressure cannot move at fixed P
    } else {
      P2 = P.boylePressure(P1, V1 / 1000, V2 / 1000); // isothermal: P₁V₁ = P₂V₂
    }
    var actual = P2 / 1000;
    var err = Math.abs(actual - pred) / actual * 100;

    S.trials.push({ mode: S.mode, V1: V1, V2: V2, predicted: pred, actual: actual, err: err });
    N.progress.recordPrediction('gas-piston-3d', { mode: S.mode, V1: V1, V2: V2, predicted: pred, actual: actual });
    renderTrials();
    startAnim(V2);
    U.toast('Trial recorded — the piston is running your compression.', 'info');
  }

  function renderTrials() {
    if (!G['guided-body']) return;
    var names = { isothermal: 'isothermal', isobaric: 'isobaric', isochoric: 'isochoric' };
    G['guided-body'].innerHTML = S.trials.map(function (tr, i) {
      return '<tr>' +
        '<td class="txt">' + (i + 1) + '</td>' +
        '<td>' + (names[tr.mode] || tr.mode) + '</td>' +
        '<td>' + U.fmt(tr.V1, 1) + '</td>' +
        '<td>' + U.fmt(tr.V2, 1) + '</td>' +
        '<td>' + U.fmt(tr.predicted, 1) + '</td>' +
        '<td>' + U.fmt(tr.actual, 1) + '</td>' +
        '<td>' + U.fmt(tr.err, 1) + '%</td></tr>';
    }).join('');
    if (G['guided-summary']) {
      G['guided-summary'].innerHTML = S.trials.length
        ? 'Trials: <strong>' + S.trials.length + '</strong> — the process law (P₁V₁ = P₂V₂ or P pinned) predicts every one.'
        : '<span class="muted">No trials yet. Predict the final pressure in kPa, then record the compression.</span>';
    }
    if (S.trials.length >= 3 && G['show-why']) G['show-why'].classList.remove('hidden');
  }

  function refreshComplete() {
    var done = N.progress.isLabComplete('gas-piston-3d');
    if (G['complete-btn']) {
      G['complete-btn'].className = 'btn ' + (done ? 'btn-ok' : 'btn-ghost');
      G['complete-btn'].innerHTML = done ? U.icon('check') + ' Completed — tap to undo' : 'Mark this experiment as completed';
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
