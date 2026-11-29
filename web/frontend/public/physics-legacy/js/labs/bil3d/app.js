/* Nerdlyy — Wire & Motor 3D lab application: state, controls, measurements,
   guided investigation, quiz. Physics: N.physics.forceCurrent · Scene: N.labs.bil3dScene.
   Honest scale note: a 5 cm wire in a 0.8 T gap at 4 A feels at most 160 mN — the
   scene shows the DIRECTION truthfully and scales the arrow by F / F_max. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.forceCurrent;
  var scene = null, graph = null;

  var L_WIRE = 0.05;      // metres of wire inside the field gap (5 cm)
  var B_MAX = 0.8, I_MAX = 4;
  var COIL_W = 0.03, COIL_H = 0.02;   // motor coil: 3 cm × 2 cm
  var IROT = 2e-5, DAMP = 4e-4;       // rotor inertia & damping (SI)

  var S = {
    mode: 'wire',            // wire | motor
    params: { b: 0.5, i: 3, theta: 90 },
    motor: { n: 40, i: 2, running: false },
    st: { phi: 0.6, omega: 0, dir: 1 },
    toggles: { showB: true, showF: true, labels: true },
    pendingPrediction: null,
    trials: []
  };

  var G = {};

  document.addEventListener('DOMContentLoaded', function () {
    ['mode-wire', 'mode-motor', 'b', 'i', 'theta', 'b-val', 'i-val', 'theta-val',
     'flip-current', 'm-f', 'm-sin', 'm-dir', 'f-note',
     'motor-panel', 'n-turns', 'n-val', 'mi', 'mi-val', 'm-run', 'm-reset',
     'm-tau', 'm-omega', 'm-omega-rev', 'motor-note',
     't-showb', 't-showf', 't-labels',
     'cam-free', 'cam-top', 'cam-side', 'cam-field', 'cam-reset',
     'graph-canvas', 'sim-stage', 'sim-badge',
     'predict-input', 'run-trial', 'guided-body', 'guided-summary',
     'show-why', 'why-box', 'quiz-box', 'complete-btn', 'assume-btn', 'modal-back'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (!G['sim-stage']) return;

    scene = N.labs.bil3dScene.create(G['sim-stage'], { onTick: tick });
    if (!scene) {
      var note = document.createElement('div');
      note.className = 'note note-warn';
      note.innerHTML = '<p>3D view unavailable in this browser (WebGL disabled). Measurements and the guided experiment remain fully functional.</p>';
      G['sim-stage'].parentNode.insertBefore(note, G['sim-stage'].nextSibling);
    }

    if (G['graph-canvas'] && N.Graph) {
      graph = new N.Graph(G['graph-canvas']);
      var pts = [];
      for (var t = 0; t <= 90; t += 2) pts.push({ x: t, y: Math.sin(t * Math.PI / 180) });
      graph.setSeries([{ points: pts, color: '#FF6B50', label: 'F / F_max = sin θ' }], { xLabel: 'wire angle θ (°)', yLabel: 'F / F_max' });
      graph.draw();
    }

    /* mode switch */
    bindBtn('mode-wire', function () { setMode('wire'); });
    bindBtn('mode-motor', function () { setMode('motor'); });

    bindPair('b', function (v) { return U.fmt(v, 2) + ' T'; });
    bindPair('i', function (v) { return U.fmt(Math.abs(v), 1) + ' A'; });
    bindPair('theta', function (v) { return U.fmt(v, 0) + '\u00b0'; });

    bindBtn('flip-current', function () {
      G['i'].value = String(-(parseFloat(G['i'].value)));
      syncParams();
      U.toast('Current direction reversed — watch the force flip.', 'info');
    });

    bindPair('n-turns', function (v) { return U.fmt(v, 0) + ' turns'; });
    bindPair('mi', function (v) { return U.fmt(v, 1) + ' A'; });
    bindBtn('m-run', function () {
      S.motor.running = !S.motor.running;
      if (G['m-run']) G['m-run'].textContent = S.motor.running ? 'Pause rotor' : 'Run rotor';
    });
    bindBtn('m-reset', function () { S.st = { phi: 0.6, omega: 0, dir: 1 }; S.motor.running = false; if (G['m-run']) G['m-run'].textContent = 'Run rotor'; });

    [['t-showb', 'showB'], ['t-showf', 'showF'], ['t-labels', 'labels']].forEach(function (pr) {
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
    bindBtn('cam-field', function () { preset('field'); });
    bindBtn('cam-reset', function () { preset('free'); });

    bindBtn('run-trial', runGuidedTrial);
    bindBtn('show-why', function () {
      G['why-box'].classList.remove('hidden');
      G['show-why'].classList.add('hidden');
    });
    bindBtn('complete-btn', function () { N.progress.markLabComplete('force-bil-3d'); refreshComplete(); });
    bindBtn('assume-btn', function () { G['modal-back'].classList.remove('hidden'); });
    bindBtn('modal-back', function (e) { if (e.target === G['modal-back']) G['modal-back'].classList.add('hidden'); });
    var mc = G['modal-back'] ? G['modal-back'].querySelector('.modal-close') : null;
    if (mc) mc.addEventListener('click', function () { G['modal-back'].classList.add('hidden'); });
    window.addEventListener('pagehide', function () { if (scene && scene.base) scene.base.dispose(); });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: 'force-bil-3d',
        title: 'Force on a conductor — check your understanding',
        questions: [
          {
            q: 'A wire carries 2 A perpendicular to a field. Keeping everything else fixed, the current is doubled. The force on the wire…',
            options: ['doubles', 'halves', 'stays the same', 'becomes zero'],
            answer: 0,
            explain: 'F = B I L sin θ is proportional to I. Double the current → double the force. Try it: watch the coral arrow grow as you raise I.'
          },
          {
            q: 'The wire is turned until it lies exactly parallel to the magnetic field. The force is now…',
            options: ['maximum', 'zero', 'half of before', 'perpendicular to B'],
            answer: 1,
            explain: 'F = B I L sin θ and sin 0° = 0: a wire parallel to B feels no force at all. Only the perpendicular component of the wire (or of B) matters — set θ to 0° and watch the arrow vanish.'
          },
          {
            q: 'In a real DC motor, what keeps the coil spinning in ONE direction instead of oscillating?',
            options: ['The commutator reverses the current every half turn', 'The field reverses every half turn', 'The coil is made of many turns', 'Inertia alone'],
            answer: 0,
            explain: 'Without the split-ring commutator the torque would flip sign each half turn and the coil would just rock. The commutator reverses I at φ = 0 and π, so τ = N B I A |sin φ| always pushes the same way.'
          }
        ]
      });
    }

    setMode('wire');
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
    if (G['i']) S.params.i = parseFloat(G['i'].value);
    if (G['theta']) S.params.theta = parseFloat(G['theta'].value);
    if (G['n-turns']) S.motor.n = parseInt(G['n-turns'].value, 10);
    if (G['mi']) S.motor.i = parseFloat(G['mi'].value);
    refresh();
  }

  function setMode(m) {
    S.mode = m;
    if (G['mode-wire']) G['mode-wire'].className = 'btn ' + (m === 'wire' ? 'btn-primary' : 'btn-ghost');
    if (G['mode-motor']) G['mode-motor'].className = 'btn ' + (m === 'motor' ? 'btn-primary' : 'btn-ghost');
    if (G['motor-panel']) G['motor-panel'].classList.toggle('hidden', m !== 'motor');
    if (G['theta'] && G['theta'].parentNode) G['theta'].parentNode.classList.toggle('hidden', m !== 'wire');
    if (G['flip-current'] && G['flip-current'].parentNode) G['flip-current'].parentNode.classList.toggle('hidden', m !== 'wire');
    if (G['predict-input'] && G['predict-input'].parentNode) G['predict-input'].parentNode.classList.toggle('hidden', m !== 'wire');
    var lbl = document.getElementById('predict-label');
    if (lbl) lbl.classList.toggle('hidden', m !== 'wire');
    refresh();
  }

  function fMax() { return B_MAX * I_MAX * L_WIRE; }            // 0.16 N
  function currentSign() { return S.params.i >= 0 ? 1 : -1; }

  function tauMax() { return S.motor.n * B_MAX * I_MAX * COIL_W * COIL_H; }

  function refresh() {
    var B = S.params.b, I = S.params.i, th = S.params.theta;
    var F = P.wireForce(B, I, L_WIRE, th);
    var sense = P.wireForceSense(currentSign(), B >= 0 ? 1 : -1, th);
    var sinT = Math.sin(th * Math.PI / 180);

    if (S.mode === 'wire') {
      if (G['m-f']) G['m-f'].innerHTML = U.fmt(F * 1000, 1) + ' <span class="unit">mN</span>';
      if (G['m-sin']) G['m-sin'].innerHTML = U.fmt(sinT, 2);
      if (G['m-dir']) {
        var txt;
        if (Math.abs(I) < 1e-9) txt = 'No current — no force.';
        else if (B < 1e-9) txt = 'No field — no force.';
        else if (sinT < 1e-9) txt = 'Wire parallel to B — sin θ = 0, no force (only the ⊥ component counts).';
        else txt = sense > 0 ? 'F points UP — right-hand rule with I along the wire and B from N to S.' : 'F points DOWN — reversing the current flips the force.';
        G['m-dir'].textContent = txt;
      }
      if (scene) scene.setWire({
        thetaDeg: th, currentSign: currentSign(), bMag: B,
        fUnits: F / fMax(), forceSense: sense
      });
      if (graph) { graph.setMarker(th, sinT, '#172747'); graph.draw(); }
      if (G['f-note']) {
        G['f-note'].innerHTML = 'Wire in the gap: L = ' + U.fmt(L_WIRE * 100, 0) +
          ' cm. F = B I L sin θ = ' + U.fmt(B, 2) + ' × ' + U.fmt(Math.abs(I), 1) + ' × ' +
          U.fmt(L_WIRE, 2) + ' × ' + U.fmt(sinT, 2) + ' = ' + U.fmt(F * 1000, 1) + ' mN.';
      }
    } else {
      var A = COIL_W * COIL_H;
      var tau = P.commutatedTorque(S.motor.n, S.motor.i, B, A, S.st.phi, S.st.dir);
      if (G['m-tau']) G['m-tau'].innerHTML = U.fmt(Math.abs(tau) * 1000, 2) + ' <span class="unit">mN·m</span>';
      if (G['m-omega']) G['m-omega'].innerHTML = U.fmt(Math.abs(S.st.omega), 1) + ' <span class="unit">rad/s</span>';
      if (G['m-omega-rev']) G['m-omega-rev'].innerHTML = U.fmt(Math.abs(S.st.omega) / (2 * Math.PI), 2) + ' <span class="unit">rev/s</span>';
      if (scene) scene.setMotor({
        phi: S.st.phi, bMag: B,
        fUnits: Math.abs(tau) / (tauMax() || 1)
      });
      if (G['motor-note']) {
        G['motor-note'].innerHTML = 'Coil ' + U.fmt(COIL_W * 100, 0) + ' cm × ' + U.fmt(COIL_H * 100, 0) +
          ' cm, N = ' + S.motor.n + '. τ = N B I A |sin φ|, commutated so the sense never flips.';
      }
      if (G['m-dir']) G['m-dir'].textContent = 'Motor mode — the coral arrows show the force on each straight side of the coil.';
    }
    updateBadge();
  }

  function tick(dt) {
    if (S.mode !== 'motor') return;
    if (S.motor.running) {
      var A = COIL_W * COIL_H;
      P.stepMotor(S.st, S.motor.n, S.motor.i, S.params.b, A, IROT, DAMP, dt);
    }
    refresh();
  }

  function updateBadge() {
    if (!G['sim-badge']) return;
    if (S.mode === 'wire') G['sim-badge'].textContent = 'Wire — F = B I L sin θ';
    else G['sim-badge'].textContent = S.motor.running ? 'Motor running' : 'Motor paused';
  }

  /* ---------- guided investigation: predict F ---------- */
  function runGuidedTrial() {
    if (S.mode !== 'wire') {
      U.toast('Switch to Wire mode to run the prediction trials.', 'warn');
      return;
    }
    var pred = parseFloat(G['predict-input'] ? G['predict-input'].value : '');
    var actualM = P.wireForce(S.params.b, S.params.i, L_WIRE, S.params.theta);
    if (!isFinite(pred) || pred <= 0) {
      U.toast('Enter your predicted force in millinewtons first (a positive number).', 'warn');
      if (G['predict-input']) { G['predict-input'].focus(); G['predict-input'].classList.add('err'); }
      return;
    }
    if (G['predict-input']) G['predict-input'].classList.remove('err');
    var actualMmN = actualM * 1000;
    var err = actualMmN > 0 ? Math.abs(actualMmN - pred) / actualMmN * 100 : 0;
    S.trials.push({ b: S.params.b, i: Math.abs(S.params.i), theta: S.params.theta, predicted: pred, actual: actualMmN, err: err });
    N.progress.recordPrediction('force-bil-3d', { b: S.params.b, predicted: pred, actual: actualMmN });
    renderTrials();
    U.toast('Prediction recorded — compare it with F = B I L sin θ.', 'info');
  }

  function renderTrials() {
    if (!G['guided-body']) return;
    G['guided-body'].innerHTML = S.trials.map(function (tr, i) {
      return '<tr>' +
        '<td class="txt">' + (i + 1) + '</td>' +
        '<td>' + U.fmt(tr.b, 2) + '</td>' +
        '<td>' + U.fmt(tr.i, 1) + '</td>' +
        '<td>' + U.fmt(tr.theta, 0) + '\u00b0</td>' +
        '<td>' + U.fmt(tr.predicted, 1) + '</td>' +
        '<td>' + U.fmt(tr.actual, 1) + '</td>' +
        '<td>' + U.fmt(tr.err, 1) + '%</td></tr>';
    }).join('');
    if (G['guided-summary']) {
      G['guided-summary'].innerHTML = S.trials.length
        ? 'Trials: <strong>' + S.trials.length + '</strong> — F = B I L sin θ predicts every one. Double I and F doubles; halve sin θ and F halves.'
        : '<span class="muted">No trials yet. Predict the force in mN, then record the trial.</span>';
    }
    if (S.trials.length >= 3 && G['show-why']) G['show-why'].classList.remove('hidden');
  }

  function refreshComplete() {
    var done = N.progress.isLabComplete('force-bil-3d');
    if (G['complete-btn']) {
      G['complete-btn'].className = 'btn ' + (done ? 'btn-ok' : 'btn-ghost');
      G['complete-btn'].innerHTML = done ? U.icon('check') + ' Completed — tap to undo' : 'Mark this experiment as completed';
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
