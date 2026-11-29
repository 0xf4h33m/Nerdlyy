/* Nerdlyy — Resonance Lab: driven damped mass-spring oscillator (RK4 live sim),
   analytic amplitude-vs-frequency response curve drawn live, damping that
   flattens and broadens the peak, f0 marker and an auto-sweep trace. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.resonance, K = N.labkit;
  var LAB = 'resonance';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var F0 = 1;                 // N, fixed drive force amplitude
  var FMIN = 0.2, FMAX = 3.0; // Hz sweep window

  var S = {
    fd: 0.6, c: 0.5, k: 100, m: 1, sweep: false,
    running: false, state: { x: 0, v: 0, t: 0 },
    hist: [],                  // recent {t, x} for amplitude measurement
    measured: {}               // fd bucket -> measured amplitude (sweep trace)
  };
  var G = {}, loop, graph;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'run', 'pause', 'reset', 'sweep',
     'm-f0', 'm-fd', 'm-at', 'm-am', 'm-ph', 'm-regime',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('fd', function (v) { S.fd = v; update(); }, function (v) { return U.fmt(v, 2) + ' Hz'; });
    K.bindSlider('c', function (v) { S.c = v; hardReset(); }, function (v) { return U.fmt(v, 1) + ' N·s/m'; });
    K.bindSlider('k', function (v) { S.k = v; hardReset(); }, function (v) { return U.fmt(v, 0) + ' N/m'; });
    K.bindSlider('m', function (v) { S.m = v; hardReset(); }, function (v) { return U.fmt(v, 1) + ' kg'; });
    if (G['sweep']) G['sweep'].addEventListener('change', function () { S.sweep = G['sweep'].checked; });

    loop = K.makeLoop({
      subDt: 1 / 240,
      step: function (dt) {
        if (S.sweep) {
          S.fd += 0.16 * dt;
          if (S.fd > FMAX) S.fd = FMIN;
          var sl = document.getElementById('fd');
          if (sl) { sl.value = S.fd; }
          var lab = document.getElementById('fd-val');
          if (lab) lab.innerHTML = U.fmt(S.fd, 2) + ' Hz';
        }
        P.step(S.state, { F0: F0, k: S.k, m: S.m, c: S.c, w: 2 * Math.PI * S.fd }, dt);
        S.hist.push({ t: S.state.t, x: S.state.x });
        if (S.hist.length > 2400) S.hist.shift();
        return true;
      },
      draw: draw
    });

    var btns = K.runButtons({
      onRun: function () { S.running = true; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else { S.running = true; loop.start(); }
        btns.set(S.running ? 'running' : 'paused'); draw();
      },
      onReset: function () {
        loop.stop(); S.running = false;
        S.state = { x: 0, v: 0, t: 0 }; S.hist = []; S.measured = {};
        btns.set('idle'); update();
      }
    });

    if (!REDUCED) { S.running = true; loop.start(); btns.set('running'); }

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var f0 = P.naturalFrequency(S.k, S.m);
        return {
          actual: f0, unit: 'Hz', digits: 3,
          note: 'f₀ = (1/2π)√(k/m) = (1/2π)√(' + U.fmt(S.k, 0) + ' / ' + U.fmt(S.m, 1) + ') = (1/2π)·' +
            U.fmt(Math.sqrt(S.k / S.m), 2) + ' rad/s. (With the defaults: √100 = 10 rad/s → 1.592 Hz.)'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Resonance — check your understanding',
        questions: [
          {
            q: 'A 1 kg mass hangs on a 100 N/m spring. Its natural frequency is about',
            options: ['10 Hz', '1.6 Hz', '0.1 Hz', '100 Hz'],
            answer: 1,
            explain: 'f₀ = (1/2π)√(k/m) = (1/2π)√(100/1) = 10/6.283 ≈ 1.59 Hz. Note ω₀ = 10 rad/s is the angular frequency — divide by 2π before quoting hertz.'
          },
          {
            q: 'Increasing the damping of a driven oscillator makes the resonance peak',
            options: ['taller and narrower', 'lower and broader, shifted slightly below f₀', 'disappear entirely', 'move above f₀'],
            answer: 1,
            explain: 'Damping drains energy at a rate proportional to speed, capping the amplitude: A(f₀) = F₀/(cω₀) for light damping. Heavy damping lowers and broadens the peak and drags its tip just below f₀ — the oscillator stops being frequency-selective.'
          },
          {
            q: 'To make a playground swing climb higher, you should pump it',
            options: ['as fast as you possibly can', 'once per swing, in step with its natural frequency', 'at exactly twice the natural frequency', 'randomly'],
            answer: 1,
            explain: 'Each small push must arrive in phase with the motion so the energy inputs add up — driving at f₀. The swing is a lightly damped oscillator, so its resonance is sharp: mistimed pushes cancel instead of building.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    window.addEventListener('resize', draw);
    update();
  });

  function hardReset() {
    // k, m or c changed: restart the motion and clear the sweep trace
    S.state = { x: 0, v: 0, t: 0 };
    S.hist = []; S.measured = {};
    update();
  }

  function measuredAmplitude() {
    if (S.hist.length < 20) return null;
    var window = Math.max(1.5 / Math.max(S.fd, 0.05), 0.5);
    var tEnd = S.hist[S.hist.length - 1].t;
    var lo = Infinity, hi = -Infinity;
    for (var i = S.hist.length - 1; i >= 0; i--) {
      if (tEnd - S.hist[i].t > window) break;
      if (S.hist[i].x < lo) lo = S.hist[i].x;
      if (S.hist[i].x > hi) hi = S.hist[i].x;
    }
    if (!isFinite(lo)) return null;
    return (hi - lo) / 2;
  }

  function update() {
    var f0 = P.naturalFrequency(S.k, S.m);
    var A = P.steadyAmplitude(S.fd, F0, S.k, S.m, S.c);
    var phi = P.phaseLag(S.fd, S.k, S.m, S.c);
    if (G['m-f0']) {
      G['m-f0'].innerHTML = U.fmt(f0, 3) + ' <span class="unit">Hz</span>';
      G['m-fd'].innerHTML = U.fmt(S.fd, 2) + ' <span class="unit">Hz</span>';
      G['m-at'].innerHTML = U.fmt(A, 4) + ' <span class="unit">m</span>';
      G['m-am'].innerHTML = '—';
      G['m-ph'].innerHTML = U.fmt(phi * 180 / Math.PI, 1) + ' <span class="unit">°</span>';
      var q = Math.sqrt(S.k * S.m) / S.c;   // quality factor
      G['m-regime'].innerHTML = q >= 5 ? 'light (Q = ' + U.fmt(q, 1) + ')' : 'heavy (Q = ' + U.fmt(q, 1) + ')';
    }
    drawGraph(f0, A);
    draw();
  }

  function drawGraph(f0, A) {
    if (!graph) return;
    var curve = P.responseCurve(F0, S.k, S.m, S.c, FMIN, FMAX, 110);
    var maxA = 0;
    curve.forEach(function (p) { if (p.A > maxA) maxA = p.A; });
    var series = [
      { points: curve.map(function (p) { return { x: p.f, y: p.A }; }), color: '#5B8DEF', label: 'theory A(f)' },
      { points: [{ x: f0, y: 0 }, { x: f0, y: maxA }], color: '#FF6B50', dashed: true, label: 'f₀' }
    ];
    var keys = Object.keys(S.measured).map(Number).sort(function (a, b) { return a - b; });
    if (keys.length > 1) {
      series.push({
        points: keys.map(function (f) { return { x: f, y: S.measured[f] }; }),
        color: '#1E9E7B', label: 'measured sweep'
      });
    }
    graph.setSeries(series, { xLabel: 'Drive frequency (Hz)', yLabel: 'Amplitude (m)' });
    graph.setMarker(S.fd, A, '#172747');
    graph.draw();
  }

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var f0 = P.naturalFrequency(S.k, S.m);
    var A = P.steadyAmplitude(S.fd, F0, S.k, S.m, S.c);
    var meas = measuredAmplitude();
    if (meas != null) {
      var bucket = Math.round(S.fd * 50) / 50;
      S.measured[bucket] = meas;
      if (G['m-am']) G['m-am'].innerHTML = U.fmt(meas, 4) + ' <span class="unit">m</span>';
    }

    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var cx = W * 0.5;
    var yMotor = 58;
    var yEq = H * 0.56;                     // equilibrium position of the mass
    var maxPix = Math.min(H - yEq - 60, 150);
    var scale = maxPix / Math.max(A * 1.6, 0.02);   // px per metre (auto-zoom, floor 2 cm)

    // ceiling mount
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 70, 24); ctx.lineTo(cx + 70, 24); ctx.stroke();
    ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 1.4;
    for (var hx = -68; hx < 70; hx += 12) {
      ctx.beginPath(); ctx.moveTo(cx + hx, 24); ctx.lineTo(cx + hx + 9, 15); ctx.stroke();
    }

    // driver motor oscillating vertically with the drive
    var dy = 12 * Math.cos(2 * Math.PI * S.fd * S.state.t);
    var yM = yMotor + dy;
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.rect(cx - 34, yM - 16, 68, 32); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '600 10px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText('driver ' + U.fmt(S.fd, 2) + ' Hz', cx, yM + 3.5);
    // little rotating eccentric wheel inside
    var ang = 2 * Math.PI * S.fd * S.state.t;
    ctx.strokeStyle = '#8DB5F4'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(cx, yM, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#FF6B50';
    ctx.beginPath(); ctx.arc(cx + 7 * Math.cos(ang), yM + 7 * Math.sin(ang), 2.4, 0, Math.PI * 2); ctx.fill();

    // theory amplitude envelope (dashed) around equilibrium
    ctx.strokeStyle = '#8DB5F4'; ctx.lineWidth = 1.4; ctx.setLineDash([5, 4]);
    [1, -1].forEach(function (sgn) {
      ctx.beginPath();
      ctx.moveTo(cx - 92, yEq - sgn * A * scale);
      ctx.lineTo(cx + 92, yEq - sgn * A * scale);
      ctx.stroke();
    });
    ctx.setLineDash([]);
    ctx.fillStyle = '#3E4F6D'; ctx.font = '10.5px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('±A = ' + U.fmt(A, 4) + ' m', cx + 98, yEq - A * scale - 3);

    // equilibrium line
    ctx.strokeStyle = 'rgba(91,107,132,.4)'; ctx.lineWidth = 1; ctx.setLineDash([4, 5]);
    ctx.beginPath(); ctx.moveTo(cx - 92, yEq); ctx.lineTo(cx + 92, yEq); ctx.stroke();
    ctx.setLineDash([]);

    // spring (zigzag) from motor to mass
    var yMass = yEq - S.state.x * scale;    // x>0 drawn upward
    spring(ctx, cx, yM + 16, cx, yMass - 20, 9, 14);

    // mass block
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.rect(cx - 26, yMass - 20, 52, 40); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '600 10.5px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(U.fmt(S.m, 1) + ' kg', cx, yMass + 3.5);

    // side ruler with 0 at equilibrium
    ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(cx + 120, yEq - maxPix); ctx.lineTo(cx + 120, yEq + maxPix); ctx.stroke();
    for (var ry = -1; ry <= 1; ry += 0.5) {
      var yR = yEq - ry * maxPix;
      ctx.beginPath(); ctx.moveTo(cx + 116, yR); ctx.lineTo(cx + 124, yR); ctx.stroke();
    }
    ctx.fillStyle = '#4A5A75'; ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('0', cx + 128, yEq + 3);

    // labels
    ctx.fillStyle = '#3E4F6D'; ctx.font = '11px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('k = ' + U.fmt(S.k, 0) + ' N/m · c = ' + U.fmt(S.c, 1) + ' N·s/m', cx - 170, yEq + maxPix + 34);
    ctx.fillText('f₀ = ' + U.fmt(f0, 3) + ' Hz', cx - 170, yEq + maxPix + 50);

    if (G['sim-badge']) {
      var near = Math.abs(S.fd - f0) / f0 < 0.05;
      G['sim-badge'].textContent = (S.running ? (S.sweep ? 'Sweeping' : 'Driven') : 'Paused') +
        ' · f = ' + U.fmt(S.fd, 2) + ' Hz' +
        ' · A(theory) = ' + U.fmt(A, 4) + ' m' +
        (meas != null ? ' · A(measured) = ' + U.fmt(meas, 4) + ' m' : '') +
        (near ? ' · AT RESONANCE' : '');
    }

    // keep the graph's sweep trace fresh while running
    if (S.running) drawGraph(f0, A);
  }

  function spring(ctx, x1, y1, x2, y2, coils, halfW) {
    ctx.strokeStyle = '#3E4F6D'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    var len = y2 - y1, n = coils * 2;
    for (var j = 1; j <= n; j++) {
      var y = y1 + len * j / n;
      var x = x1 + ((j % 2) ? -halfW : halfW);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
})(window.NERDLYY = window.NERDLYY || {});
