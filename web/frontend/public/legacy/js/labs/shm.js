/* Nerdlyy — SHM Labs (Chapter 7). ONE engine, THREE pages:
   labs/shm-oscillator.html (mode 'oscillator'), labs/shm-parameters.html
   (mode 'parameters') and labs/shm-energy.html (mode 'energy'). Each page
   sets window.LAB_CONFIG = { mode: '...' } before this script loads and
   carries its own learn section, controls, prediction and quiz. All physics
   lives in js/physics/shm.js (pure); this file is rendering + UI only.
   Integration: semi-implicit (symplectic) Euler at dt = 1/240 s. */
(function (N) {
  'use strict';
  var U = N.utils, K = N.labkit;
  var MODE = (window.LAB_CONFIG && window.LAB_CONFIG.mode) || 'oscillator';
  var LAB = { oscillator: 'shm-oscillator', parameters: 'shm-parameters', energy: 'shm-energy' }[MODE];
  var P = N.physics.shm;

  var C = {
    ink: '#172747', body: '#2B3B5C', coral: '#FF6B50', blue: '#5B8DEF',
    mint: '#1E9E7B', gray: '#4A5A75', soft: '#3E4F6D',
    grid: 'rgba(23,39,71,.10)', axis: '#B9C4D6'
  };

  var S = {
    osc: { A: 0.1, k: 200, m: 0.5, t: 0, st: { x: 0.1, v: 0 }, running: false, hist: [] },
    par: { A: 0.1, k: 200, m: 0.5, dphi: 90, t: 0, running: false, probe: 0.06, hist: [] },
    ene: { A: 0.1, k: 200, m: 0.5, b: 0, t: 0, st: { x: 0.1, v: 0 }, running: false, hist: [] }
  };
  var G = {}, loop, btns, graphET, graphEX;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result'].forEach(function (id) { G[id] = document.getElementById(id); });
    if (MODE === 'oscillator') initOsc();
    else if (MODE === 'parameters') initPar();
    else initEne();
    K.completeButton(LAB);
    window.addEventListener('pagehide', function () {
      if (loop) loop.stop();
      if (graphET) graphET.destroy();
      if (graphEX) graphEX.destroy();
    });
  });

  /* ============================ mode: oscillator ============================ */

  function initOsc() {
    ['graph-x', 'graph-v', 'run', 'pause', 'reset', 'm-w', 'm-t', 'm-f',
     'm-vmax', 'm-x', 'm-v', 'm-tmeas'].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('A', function (v) { S.osc.A = v; resetOsc(); }, function (v) { return U.fmt(v, 3) + ' m'; });
    K.bindSlider('k', function (v) { S.osc.k = v; resetOsc(); }, function (v) { return U.fmt(v, 0) + ' N/m'; });
    K.bindSlider('m', function (v) { S.osc.m = v; resetOsc(); }, function (v) { return U.fmt(v, 2) + ' kg'; });

    loop = K.makeLoop({
      subDt: P.DT,
      step: function (dt) {
        var s = S.osc;
        P.step(s.st, s.k, s.m, dt);
        s.t += dt;
        record(s.hist, s.t, { x: s.st.x, v: s.st.v });
        return true;
      },
      draw: drawOsc
    });
    btns = K.runButtons({
      onRun: function () { S.osc.running = true; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.osc.running) { S.osc.running = false; loop.stop(); }
        else { S.osc.running = true; loop.start(); }
        btns.set(S.osc.running ? 'running' : 'paused'); drawOsc();
      },
      onReset: resetOsc
    });
    btns.set('idle');

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var s = S.osc, w = P.omega(s.k, s.m);
        return {
          actual: P.vMax(s.A, w), unit: 'm/s', digits: 2,
          note: 'v<sub>max</sub> = A\u03c9 = ' + U.fmt(s.A, 2) + ' m \u00d7 ' + U.fmt(w, 1) +
            ' rad/s \u2014 the speed as the mass passes through equilibrium. Watch the velocity trace peak at exactly this value.'
        };
      }
    });
    quizOsc();
    window.addEventListener('resize', drawOsc);
    resetOsc();
  }

  function resetOsc() {
    if (loop) loop.stop();
    var s = S.osc;
    s.running = false; s.t = 0;
    s.st = { x: s.A, v: 0 };
    s.hist = [];
    if (btns) btns.set('idle');
    drawOsc();
  }

  function drawOsc() {
    var s = S.osc;
    var w = P.omega(s.k, s.m), T = P.period(s.k, s.m), vmax = P.vMax(s.A, w);
    var Tmeas = P.periodFromCrossings(s.hist);
    if (G['m-w']) {
      G['m-w'].innerHTML = U.fmt(w, 1) + ' <span class="unit">rad/s</span>';
      G['m-t'].innerHTML = U.fmt(T, 4) + ' <span class="unit">s</span>';
      G['m-f'].innerHTML = U.fmt(1 / T, 3) + ' <span class="unit">Hz</span>';
      G['m-vmax'].innerHTML = U.fmt(vmax, 2) + ' <span class="unit">m/s</span>';
      G['m-x'].innerHTML = fmtSigned(s.st.x, 3) + ' <span class="unit">m</span>';
      G['m-v'].innerHTML = fmtSigned(s.st.v, 2) + ' <span class="unit">m/s</span>';
      G['m-tmeas'].innerHTML = Tmeas ? U.fmt(Tmeas, 4) + ' <span class="unit">s</span>' : 'measuring\u2026';
    }
    var cv = G['sim-canvas'];
    if (cv) {
      var F = U.fitCanvas(cv), ctx = F.ctx;
      ctx.clearRect(0, 0, F.w, F.h);
      drawOscillator(ctx, F.w, F.h, { x: s.st.x, v: s.st.v, vmax: vmax, m: s.m, full: true, color: C.coral });
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = (s.running ? 'Running \u00b7 t = ' + U.fmt(s.t, 2) + ' s' :
        'Ready \u00b7 released from x = ' + U.fmt(s.A, 2) + ' m') +
        ' \u00b7 T measured ' + (Tmeas ? U.fmt(Tmeas, 3) + ' s' : '\u2014');
    }
    var win = Math.max(3 * T, 0.3);
    var hist = s.hist.filter(function (r) { return r.t >= s.t - win; });
    if (G['graph-x']) bp(G['graph-x']).draw({
      xMin: Math.max(0, s.t - win), xMax: Math.max(s.t, win),
      yMin: -s.A * 1.25, yMax: s.A * 1.25, xTick: T / 2, yTick: s.A / 2,
      xLabel: 'time t (s)', yLabel: 'position x (m)',
      series: [{ pts: hist.map(function (r) { return { x: r.t, y: r.x }; }), color: C.coral, width: 2, label: 'x(t)' }],
      vlines: [{ x: s.t, color: 'rgba(23,39,71,.30)', label: 'now' }]
    });
    if (G['graph-v']) bp(G['graph-v']).draw({
      xMin: Math.max(0, s.t - win), xMax: Math.max(s.t, win),
      yMin: -vmax * 1.25, yMax: vmax * 1.25, xTick: T / 2, yTick: vmax / 2,
      xLabel: 'time t (s)', yLabel: 'velocity v (m/s)',
      series: [{ pts: hist.map(function (r) { return { x: r.t, y: r.v }; }), color: C.blue, width: 2, label: 'v(t)' }],
      vlines: [{ x: s.t, color: 'rgba(23,39,71,.30)', label: 'now' }]
    });
  }

  function quizOsc() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'SHM oscillator \u2014 check your understanding',
      questions: [
        {
          q: 'A mass\u2013spring oscillator has k = 200 N/m and m = 0.5 kg. Its angular frequency \u03c9 = \u221a(k/m) is',
          options: ['10 rad/s', '20 rad/s', '40 rad/s', '400 rad/s'],
          answer: 1,
          explain: '\u03c9 = \u221a(200/0.5) = \u221a400 = 20 rad/s, so T = 2\u03c0/\u03c9 \u2248 0.314 s \u2014 exactly the settings this lab opens with.'
        },
        {
          q: 'Tripling the mass (same spring) changes the period T = 2\u03c0\u221a(m/k) by a factor of',
          options: ['3', '\u221a3 \u2248 1.73', '1/3', '9'],
          answer: 1,
          explain: 'T \u221d \u221am: three times the mass makes each cycle \u221a3 times longer. To triple the period you would need nine times the mass.'
        },
        {
          q: 'Doubling the amplitude of an ideal mass\u2013spring oscillator changes its period by',
          options: ['it doubles', 'it halves', 'nothing at all', 'it grows by \u221a2'],
          answer: 2,
          explain: 'SHM is isochronous: T = 2\u03c0\u221a(m/k) contains no amplitude. A bigger swing covers more distance but does so proportionally faster \u2014 try it with the A slider.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }

  /* ============================ mode: parameters ============================ */

  function initPar() {
    ['graph-x', 'run', 'pause', 'reset', 'preset-0', 'preset-90', 'preset-180',
     'm-w', 'm-t', 'm-dphi', 'm-probe-x', 'm-probe-v', 'm-v1', 'm-v2'].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('A', function (v) { S.par.A = v; S.par.probe = U.clamp(S.par.probe, -v, v); drawPar(); }, function (v) { return U.fmt(v, 3) + ' m'; });
    K.bindSlider('k', function (v) { S.par.k = v; resetPar(); }, function (v) { return U.fmt(v, 0) + ' N/m'; });
    K.bindSlider('m', function (v) { S.par.m = v; resetPar(); }, function (v) { return U.fmt(v, 2) + ' kg'; });
    K.bindSlider('dphi', function (v) { S.par.dphi = v; drawPar(); }, function (v) { return U.fmt(v, 0) + '\u00b0'; });

    [['preset-0', 0], ['preset-90', 90], ['preset-180', 180]].forEach(function (pb) {
      var el = G[pb[0]];
      if (el) el.addEventListener('click', function () {
        var sl = document.getElementById('dphi');
        if (!sl) return;
        sl.value = pb[1];
        sl.dispatchEvent(new Event('input'));
      });
    });

    loop = K.makeLoop({
      subDt: 1 / 120,
      step: function (dt) { S.par.t += dt; recordPar(); return true; },
      draw: drawPar
    });
    btns = K.runButtons({
      onRun: function () { S.par.running = true; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.par.running) { S.par.running = false; loop.stop(); }
        else { S.par.running = true; loop.start(); }
        btns.set(S.par.running ? 'running' : 'paused'); drawPar();
      },
      onReset: resetPar
    });
    btns.set('idle');

    bindParProbe();

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var s = S.par, w = P.omega(s.k, s.m);
        return {
          actual: P.vFromX(s.A, w, s.probe), unit: 'm/s', digits: 2,
          note: 'v = \u03c9\u221a(A\u00b2 \u2212 x\u00b2) = ' + U.fmt(w, 0) + ' \u00d7 \u221a(' + U.fmt(s.A, 2) +
            '\u00b2 \u2212 ' + U.fmt(Math.abs(s.probe), 2) + '\u00b2) \u2014 the speed of EITHER oscillator whenever it passes the probe position.'
        };
      }
    });
    quizPar();
    window.addEventListener('resize', drawPar);
    resetPar();
  }

  function resetPar() {
    if (loop) loop.stop();
    S.par.running = false; S.par.t = 0; S.par.hist = [];
    if (btns) btns.set('idle');
    drawPar();
  }

  function bindParProbe() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    cv.style.touchAction = 'none';
    var drag = false;
    function geom() {
      var w = cv.getBoundingClientRect().width || 600;
      return { ox: w * 0.55, scale: (w * 0.34) / 0.15 };
    }
    cv.addEventListener('pointerdown', function (e) {
      var g = geom(), rect = cv.getBoundingClientRect();
      var px = e.clientX - rect.left;
      if (Math.abs(px - (g.ox + S.par.probe * g.scale)) < 20) {
        drag = true;
        cv.setPointerCapture(e.pointerId);
        e.preventDefault();
      }
    });
    cv.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var g = geom(), rect = cv.getBoundingClientRect();
      var wx = (e.clientX - rect.left - g.ox) / g.scale;
      S.par.probe = U.clamp(wx, -S.par.A, S.par.A);
      drawPar();
    });
    function up() { drag = false; }
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
  }

  function drawPar() {
    var s = S.par;
    var w = P.omega(s.k, s.m), T = P.period(s.k, s.m);
    var dphi = s.dphi * Math.PI / 180;
    var x1 = P.xAt(s.A, w, s.t), x2 = P.xAt(s.A, w, s.t, dphi);
    var v1 = P.vAt(s.A, w, s.t), v2 = P.vAt(s.A, w, s.t, dphi);
    var vProbe = P.vFromX(s.A, w, s.probe);

    if (G['m-w']) {
      G['m-w'].innerHTML = U.fmt(w, 1) + ' <span class="unit">rad/s</span>';
      G['m-t'].innerHTML = U.fmt(T, 4) + ' <span class="unit">s</span>';
      G['m-dphi'].innerHTML = U.fmt(s.dphi, 0) + '\u00b0 = ' + U.fmt(s.dphi / 360, 3) + ' cycle';
      G['m-probe-x'].innerHTML = fmtSigned(s.probe, 3) + ' <span class="unit">m</span>';
      G['m-probe-v'].innerHTML = '\u00b1' + U.fmt(vProbe, 2) + ' <span class="unit">m/s</span>';
      G['m-v1'].innerHTML = fmtSigned(v1, 2) + ' <span class="unit">m/s</span>';
      G['m-v2'].innerHTML = fmtSigned(v2, 2) + ' <span class="unit">m/s</span>';
    }

    var cv = G['sim-canvas'];
    if (cv) {
      var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
      ctx.clearRect(0, 0, W, H);
      var ox = W * 0.55, scale = (W * 0.34) / 0.15, wallX = 48;
      ruler(ctx, ox, scale, H - 30, 0.15);
      oscRow(ctx, { my: H * 0.28, ox: ox, scale: scale, wallX: wallX, x: x1, color: C.blue, label: '1' });
      oscRow(ctx, { my: H * 0.64, ox: ox, scale: scale, wallX: wallX, x: x2, color: C.mint, label: '2' });
      // draggable speed probe
      var ppx = ox + s.probe * scale;
      ctx.strokeStyle = C.coral; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(ppx, 12); ctx.lineTo(ppx, H - 46); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = C.coral;
      ctx.beginPath(); ctx.moveTo(ppx, 12); ctx.lineTo(ppx - 7, 25); ctx.lineTo(ppx + 7, 25); ctx.closePath(); ctx.fill();
      ctx.font = '600 10.5px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText('probe x = ' + fmtSigned(s.probe, 3) + ' m', U.clamp(ppx, 95, W - 95), 38);
      ctx.fillStyle = C.gray;
      ctx.fillText('|v| = \u03c9\u221a(A\u00b2\u2212x\u00b2) = ' + U.fmt(vProbe, 2) + ' m/s', U.clamp(ppx, 130, W - 130), H - 52);
    }
    if (G['sim-badge']) {
      var tag = s.dphi === 0 ? 'in phase' : s.dphi === 180 ? 'in antiphase' : s.dphi === 90 ? 'in quadrature' : 'phase shift';
      G['sim-badge'].textContent = '\u0394\u03c6 = ' + U.fmt(s.dphi, 0) + '\u00b0 (' + tag + ')' +
        ' \u00b7 t = ' + U.fmt(s.t, 2) + ' s' + (s.running ? '' : ' \u00b7 paused');
    }

    var win = Math.max(3 * T, 0.3);
    var hist = s.hist.filter(function (r) { return r.t >= s.t - win; });
    if (G['graph-x']) bp(G['graph-x']).draw({
      xMin: Math.max(0, s.t - win), xMax: Math.max(s.t, win),
      yMin: -s.A * 1.25, yMax: s.A * 1.25, xTick: T / 2, yTick: s.A / 2,
      xLabel: 'time t (s)', yLabel: 'position x (m)',
      series: [
        { pts: hist.map(function (r) { return { x: r.t, y: r.x1 }; }), color: C.blue, width: 2, label: 'oscillator 1' },
        { pts: hist.map(function (r) { return { x: r.t, y: r.x2 }; }), color: C.mint, width: 2, label: 'oscillator 2 (\u0394\u03c6)' }
      ],
      vlines: [{ x: s.t, color: 'rgba(23,39,71,.30)', label: 'now' }]
    });
  }

  function recordPar() {
    var s = S.par, w = P.omega(s.k, s.m);
    var row = { t: s.t, x1: P.xAt(s.A, w, s.t), x2: P.xAt(s.A, w, s.t, s.dphi * Math.PI / 180) };
    record(s.hist, s.t, row);
  }

  function quizPar() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Phase & parameters \u2014 check your understanding',
      questions: [
        {
          q: 'Two identical oscillators with phase difference \u0394\u03c6 = \u03c0 are',
          options: ['exactly in step (in phase)', 'always opposite in sign (antiphase)', 'a quarter cycle apart (quadrature)', 'unrelated'],
          answer: 1,
          explain: 'x\u2082 = A sin(\u03c9t + \u03c0) = \u2212A sin(\u03c9t) = \u2212x\u2081 at every instant: when one is maximally right, the other is maximally left.'
        },
        {
          q: 'An oscillator with A = 0.1 m and \u03c9 = 20 rad/s sits at x = 0.06 m. Its speed there is',
          options: ['2.0 m/s', '1.6 m/s', '1.2 m/s', '0.8 m/s'],
          answer: 1,
          explain: 'v = \u03c9\u221a(A\u00b2 \u2212 x\u00b2) = 20 \u00d7 \u221a(0.01 \u2212 0.0036) = 20 \u00d7 0.08 = 1.6 m/s. The full 2 m/s is only available at x = 0.'
        },
        {
          q: 'The speed of a harmonic oscillator is greatest',
          options: ['at the extremes x = \u00b1A', 'halfway to the centre', 'at the equilibrium position x = 0', 'it is constant'],
          answer: 2,
          explain: 'v = \u00b1\u03c9\u221a(A\u00b2 \u2212 x\u00b2) is largest when x = 0, giving v\u2098\u2090\u2093 = A\u03c9. At the extremes the speed is momentarily zero while the spring is fully stretched.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }

  /* ============================== mode: energy ============================== */

  function initEne() {
    ['graph-et', 'graph-ex', 'run', 'pause', 'reset',
     'm-e0', 'm-ke', 'm-pe', 'm-tot', 'm-loss', 'm-b'].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('A', function (v) { S.ene.A = v; resetEne(); }, function (v) { return U.fmt(v, 3) + ' m'; });
    K.bindSlider('k', function (v) { S.ene.k = v; resetEne(); }, function (v) { return U.fmt(v, 0) + ' N/m'; });
    K.bindSlider('m', function (v) { S.ene.m = v; resetEne(); }, function (v) { return U.fmt(v, 2) + ' kg'; });
    K.bindSlider('b', function (v) { S.ene.b = v; drawEne(); }, function (v) { return U.fmt(v, 2) + ' kg/s'; });

    loop = K.makeLoop({
      subDt: P.DT,
      step: function (dt) {
        var s = S.ene;
        P.stepDamped(s.st, s.k, s.m, s.b, dt);
        s.t += dt;
        var en = P.energies(s.st, s.k, s.m);
        record(s.hist, s.t, { ke: en.ke, pe: en.pe, e: en.total });
        return true;
      },
      draw: drawEne
    });
    btns = K.runButtons({
      onRun: function () { S.ene.running = true; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.ene.running) { S.ene.running = false; loop.stop(); }
        else { S.ene.running = true; loop.start(); }
        btns.set(S.ene.running ? 'running' : 'paused'); drawEne();
      },
      onReset: resetEne
    });
    btns.set('idle');

    if (G['graph-et']) graphET = new N.Graph(G['graph-et']);
    if (G['graph-ex']) graphEX = new N.Graph(G['graph-ex']);

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var s = S.ene;
        return {
          actual: P.energyFromAmplitude(s.k, s.A), unit: 'J', digits: 2,
          note: 'E = \u00bdkA\u00b2 = \u00bd \u00d7 ' + U.fmt(s.k, 0) + ' N/m \u00d7 (' + U.fmt(s.A, 2) +
            ' m)\u00b2 \u2014 the height of the total-energy bar before any damping. Energy grows as the SQUARE of the amplitude.'
        };
      }
    });
    quizEne();
    window.addEventListener('resize', drawEne);
    resetEne();
  }

  function resetEne() {
    if (loop) loop.stop();
    var s = S.ene;
    s.running = false; s.t = 0;
    s.st = { x: s.A, v: 0 };
    s.hist = [];
    if (btns) btns.set('idle');
    drawEne();
  }

  function drawEne() {
    var s = S.ene;
    var w = P.omega(s.k, s.m), T = P.period(s.k, s.m);
    var en = P.energies(s.st, s.k, s.m);
    var E0 = P.energyFromAmplitude(s.k, s.A);
    var lost = E0 - en.total;

    if (G['m-e0']) {
      G['m-e0'].innerHTML = U.fmt(E0, 3) + ' <span class="unit">J</span>';
      G['m-ke'].innerHTML = U.fmt(en.ke, 3) + ' <span class="unit">J</span>';
      G['m-pe'].innerHTML = U.fmt(en.pe, 3) + ' <span class="unit">J</span>';
      G['m-tot'].innerHTML = U.fmt(en.total, 3) + ' <span class="unit">J</span>';
      G['m-loss'].innerHTML = U.fmt(Math.max(0, lost), 3) + ' <span class="unit">J</span>';
      G['m-b'].innerHTML = U.fmt(s.b, 2) + ' <span class="unit">kg/s</span>';
    }

    var cv = G['sim-canvas'];
    if (cv) {
      var F = U.fitCanvas(cv), ctx = F.ctx;
      ctx.clearRect(0, 0, F.w, F.h);
      var oscW = F.w * 0.56;
      drawOscillator(ctx, oscW, F.h, { x: s.st.x, v: s.st.v, vmax: P.vMax(s.A, w), m: s.m, full: false, color: C.coral, box: { x0: 0, w: oscW } });
      drawEnergyBars(ctx, oscW, 0, F.w - oscW, F.h, { ke: en.ke, pe: en.pe, total: en.total, E0: E0 });
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = (s.running ? 'Running \u00b7 t = ' + U.fmt(s.t, 2) + ' s' : 'Paused \u00b7 t = ' + U.fmt(s.t, 2) + ' s') +
        ' \u00b7 KE + PE = ' + U.fmt(en.total, 3) + ' J' + (s.b > 0 ? ' \u00b7 damping b = ' + U.fmt(s.b, 2) + ' kg/s' : '');
    }

    var win = Math.max(4 * T, 0.5);
    var hist = s.hist.filter(function (r) { return r.t >= s.t - win; });
    if (graphET) {
      graphET.setSeries([
        { points: hist.map(function (r) { return { x: r.t, y: r.ke }; }), color: '#FF6B50', label: 'KE' },
        { points: hist.map(function (r) { return { x: r.t, y: r.pe }; }), color: '#5B8DEF', label: 'PE' },
        { points: hist.map(function (r) { return { x: r.t, y: r.e }; }), color: '#172747', dashed: true, label: 'Total' }
      ], { xLabel: 'Time (s)', yLabel: 'Energy (J)' });
      graphET.setMarker(s.t, en.total, '#172747');
      graphET.draw();
    }
    if (graphEX) {
      var A0 = s.A;
      var Anow = Math.sqrt(2 * Math.max(en.total, 0) / s.k);   // current turning point
      var pePts = [], kePts = [], totPts = [];
      for (var i = 0; i <= 60; i++) {
        var x = -A0 + 2 * A0 * i / 60;
        pePts.push({ x: x, y: 0.5 * s.k * x * x });
        totPts.push({ x: x, y: Math.max(en.total, 0) });
        if (Math.abs(x) <= Anow + 1e-9) kePts.push({ x: x, y: Math.max(0, en.total - 0.5 * s.k * x * x) });
      }
      graphEX.setSeries([
        { points: pePts, color: '#5B8DEF', label: 'PE = \u00bdkx\u00b2' },
        { points: kePts, color: '#FF6B50', label: 'KE = E \u2212 \u00bdkx\u00b2' },
        { points: totPts, color: '#172747', dashed: true, label: 'E (now)' }
      ], { xLabel: 'Position x (m)', yLabel: 'Energy (J)' });
      graphEX.setMarker(s.st.x, en.pe, '#172747');
      graphEX.draw();
    }
  }

  function quizEne() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Energy in SHM \u2014 check your understanding',
      questions: [
        {
          q: 'With k = 200 N/m and A = 0.1 m, the total energy ½kA² is',
          options: ['0.5 J', '1 J', '2 J', '10 J'],
          answer: 1,
          explain: 'E = \u00bd \u00d7 200 \u00d7 0.1\u00b2 = \u00bd \u00d7 200 \u00d7 0.01 = 1 J \u2014 the height of the total bar at the settings this lab opens with.'
        },
        {
          q: 'At displacement x = A/2, the ratio of kinetic to potential energy is',
          options: ['1 : 1', '3 : 1', '1 : 3', '4 : 1'],
          answer: 1,
          explain: 'PE \u221d x\u00b2 reaches \u00bc of its maximum at x = A/2, so PE = E/4 and KE = 3E/4 \u2014 a 3 : 1 split. Verify it with the position graph.'
        },
        {
          q: 'Doubling the amplitude multiplies the stored energy by',
          options: ['2', '4', '\u221a2', '8'],
          answer: 1,
          explain: 'E = \u00bdkA\u00b2 grows as the square of amplitude: twice the stretch stores four times the energy. This is why loud sounds need huge cone excursions.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }

  /* ============================ shared rendering ============================ */

  /** History sampler: keeps ~1 point per 4 ms (denser than any graph needs). */
  function record(hist, t, row) {
    row.t = t;
    if (!hist.length || t - hist[hist.length - 1].t >= 0.004 - 1e-9) {
      hist.push(row);
      if (hist.length > 4500) hist.shift();
    }
  }

  /** Horizontal mass–spring scene. o = {x, v, vmax, m, full, color, box}. */
  function drawOscillator(ctx, W, H, o) {
    var bx0 = o.box ? o.box.x0 : 0, bw = o.box ? o.box.w : W;
    var ox = bx0 + bw * 0.56;                 // equilibrium position (px)
    var floorY = H * 0.74;
    var scale = (bw * 0.34) / 0.15;           // px per metre (slider A ≤ 0.15 m)
    var wallX = bx0 + 42;
    var my = floorY - 66;                     // spring axis

    // wall + hatching
    ctx.strokeStyle = C.gray; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(wallX, my - 74); ctx.lineTo(wallX, floorY); ctx.stroke();
    for (var yy = my - 68; yy < floorY - 6; yy += 13) {
      ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(wallX, yy); ctx.lineTo(wallX - 10, yy + 9); ctx.stroke();
    }
    // floor
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bx0 + 24, floorY); ctx.lineTo(bx0 + bw - 12, floorY); ctx.stroke();
    // ruler
    if (o.full) ruler(ctx, ox, scale, floorY + 4, 0.15);
    // equilibrium line
    ctx.strokeStyle = 'rgba(91,107,132,.5)'; ctx.lineWidth = 1; ctx.setLineDash([4, 5]);
    ctx.beginPath(); ctx.moveTo(ox, my - 80); ctx.lineTo(ox, floorY); ctx.stroke();
    ctx.setLineDash([]);
    // spring
    var mx = ox + o.x * scale;
    var end = mx - 21;
    ctx.strokeStyle = C.soft; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(wallX, my); ctx.lineTo(wallX + 10, my);
    var segs = 9, x2 = end - 8;
    for (var i = 1; i < segs; i++) ctx.lineTo(wallX + 10 + (x2 - wallX - 10) * i / segs, my + (i % 2 ? 13 : -13));
    ctx.lineTo(end, my);
    ctx.stroke();
    // mass block
    var size = 40;
    ctx.fillStyle = C.body; ctx.strokeStyle = o.color || C.coral; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.rect(mx - size / 2, my - size / 2, size, size); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '600 10.5px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(U.fmt(o.m, 1) + ' kg', mx, my + 3.5);
    // displacement dimension line
    if (Math.abs(o.x) > 0.004) {
      ctx.strokeStyle = o.color || C.coral; ctx.lineWidth = 1.5;
      lineWithEnds(ctx, ox, my + 36, mx, my + 36);
      ctx.fillStyle = o.color || C.coral; ctx.font = '10.5px ui-monospace, monospace';
      ctx.fillText('x = ' + fmtSigned(o.x, 3) + ' m', (ox + mx) / 2, my + 52);
    }
    // velocity arrow
    if (Math.abs(o.v) > 0.02) {
      var sc = 52 / Math.max(0.3, o.vmax);
      arrow(ctx, mx, my - 42, o.v * sc, 0, C.mint, 'v = ' + fmtSigned(o.v, 2) + ' m/s');
    }
  }

  /** One compact oscillator row (parameters mode). */
  function oscRow(ctx, o) {
    var my = o.my;
    ctx.strokeStyle = C.gray; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(o.wallX, my - 52); ctx.lineTo(o.wallX, my + 52); ctx.stroke();
    for (var yy = my - 47; yy < my + 48; yy += 13) {
      ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(o.wallX, yy); ctx.lineTo(o.wallX - 9, yy + 8); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(91,107,132,.45)'; ctx.lineWidth = 1; ctx.setLineDash([4, 5]);
    ctx.beginPath(); ctx.moveTo(o.ox, my - 56); ctx.lineTo(o.ox, my + 56); ctx.stroke();
    ctx.setLineDash([]);
    var mx = o.ox + o.x * o.scale;
    var end = mx - 19;
    ctx.strokeStyle = C.soft; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(o.wallX, my); ctx.lineTo(o.wallX + 8, my);
    var segs = 8, x2 = end - 7;
    for (var i = 1; i < segs; i++) ctx.lineTo(o.wallX + 8 + (x2 - o.wallX - 8) * i / segs, my + (i % 2 ? 11 : -11));
    ctx.lineTo(end, my);
    ctx.stroke();
    var size = 36;
    ctx.fillStyle = C.body; ctx.strokeStyle = o.color; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.rect(mx - size / 2, my - size / 2, size, size); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '700 13px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(o.label, mx, my + 4.5);
    ctx.fillStyle = o.color; ctx.font = '600 10.5px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('x' + o.label + ' = ' + fmtSigned(o.x, 3) + ' m', o.wallX + 14, my - 46);
  }

  /** KE / PE / Total bar chart for the energy mode. */
  function drawEnergyBars(ctx, x0, y0, w, h, d) {
    var base = y0 + h * 0.76;
    var maxH = h * 0.56;
    var bw = Math.min(56, w * 0.26);
    var gap = (w - 3 * bw) / 4;
    var scale = maxH / Math.max(d.E0, 1e-9);
    // ghost line at the undamped total
    var gy = base - d.E0 * scale;
    ctx.strokeStyle = 'rgba(23,39,71,.35)'; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x0 + gap * 0.5, gy); ctx.lineTo(x0 + w - gap * 0.5, gy); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = C.soft; ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('E\u2080 = \u00bdkA\u00b2 = ' + U.fmt(d.E0, 2) + ' J', x0 + gap * 0.5, gy - 6);
    var bars = [
      { label: 'KE', val: d.ke, fill: 'rgba(255,107,80,.85)' },
      { label: 'PE', val: d.pe, fill: 'rgba(91,141,239,.80)' },
      { label: 'Total', val: d.total, fill: 'rgba(23,39,71,.72)' }
    ];
    bars.forEach(function (b, i) {
      var bx = x0 + gap + i * (bw + gap);
      var bh = U.clamp(Math.max(0, b.val) * scale, 0, maxH);
      ctx.strokeStyle = '#D5DCE8'; ctx.lineWidth = 1;
      ctx.strokeRect(bx, base - maxH, bw, maxH);
      ctx.fillStyle = b.fill;
      ctx.fillRect(bx, base - bh, bw, bh);
      ctx.fillStyle = C.ink; ctx.font = '600 11px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(b.label, bx + bw / 2, base + 16);
      ctx.fillStyle = C.soft; ctx.font = '10px ui-monospace, monospace';
      ctx.fillText(U.fmt(b.val, 3) + ' J', bx + bw / 2, base - bh - 6);
    });
    ctx.strokeStyle = C.gray; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x0 + 8, base); ctx.lineTo(x0 + w - 8, base); ctx.stroke();
  }

  /** Displacement ruler centred on the equilibrium position. */
  function ruler(ctx, ox, scale, y, maxM) {
    ctx.fillStyle = C.soft; ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'center';
    for (var xm = -maxM; xm <= maxM + 1e-9; xm += 0.05) {
      var px = ox + xm * scale;
      ctx.strokeStyle = '#D5DCE8'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px, y + (Math.abs(xm) < 1e-9 ? 8 : 5)); ctx.stroke();
      if (Math.round(xm * 1000) % 100 === 0) ctx.fillText(U.fmt(xm, 2), px, y + 20);
    }
  }

  /**
   * Bipolar line plot (the shared Graph engine clamps y \u2265 0, so signed
   * data like x(t) and v(t) is drawn here with its own zero axis).
   * cfg = {xMin, xMax, yMin, yMax, xTick, yTick, xLabel, yLabel,
   *        series:[{pts, color, width, dashed, label}],
   *        vlines:[{x, color, label}], markers:[{x, y, color, label}]}
   */
  function bp(canvas) {
    var pad = { l: 54, r: 16, t: 18, b: 40 };
    function draw(cfg) {
      if (!canvas) return;
      var F = U.fitCanvas(canvas), ctx = F.ctx, W = F.w, H = F.h;
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
      var pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
      var x0 = cfg.xMin, x1 = cfg.xMax, y0 = cfg.yMin, y1 = cfg.yMax;
      if (!(x1 > x0)) x1 = x0 + 1;
      if (!(y1 > y0)) y1 = y0 + 1;
      function X(x) { return pad.l + (x - x0) / (x1 - x0) * pw; }
      function Y(y) { return pad.t + (y1 - y) / (y1 - y0) * ph; }
      ctx.font = '10px ui-monospace, monospace';
      if (cfg.xTick > 0) {
        ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = C.gray;
        for (var i = Math.ceil(x0 / cfg.xTick - 1e-9); i <= Math.floor(x1 / cfg.xTick + 1e-9); i++) {
          var v = i * cfg.xTick, px = X(v);
          if (px < pad.l - 1 || px > W - pad.r + 1) continue;
          ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(px, pad.t); ctx.lineTo(px, pad.t + ph); ctx.stroke();
          ctx.fillText(tk(v), px, pad.t + ph + 6);
        }
      }
      if (cfg.yTick > 0) {
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        for (var j = Math.ceil(y0 / cfg.yTick - 1e-9); j <= Math.floor(y1 / cfg.yTick + 1e-9); j++) {
          var vy = j * cfg.yTick, py = Y(vy);
          if (py < pad.t - 1 || py > pad.t + ph + 1) continue;
          ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(pad.l, py); ctx.lineTo(pad.l + pw, py); ctx.stroke();
          ctx.fillStyle = C.gray;
          ctx.fillText(tk(vy), pad.l - 6, py);
        }
      }
      ctx.strokeStyle = C.axis; ctx.lineWidth = 1.4;
      if (y0 < 0 && y1 > 0) { ctx.beginPath(); ctx.moveTo(pad.l, Y(0)); ctx.lineTo(pad.l + pw, Y(0)); ctx.stroke(); }
      if (x0 < 0 && x1 > 0) { ctx.beginPath(); ctx.moveTo(X(0), pad.t); ctx.lineTo(X(0), pad.t + ph); ctx.stroke(); }
      ctx.fillStyle = C.soft; ctx.font = '600 11px Segoe UI, system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      if (cfg.xLabel) ctx.fillText(cfg.xLabel, pad.l + pw / 2, H - 3);
      if (cfg.yLabel) {
        ctx.save();
        ctx.translate(12, pad.t + ph / 2); ctx.rotate(-Math.PI / 2);
        ctx.textBaseline = 'top'; ctx.fillText(cfg.yLabel, 0, 0);
        ctx.restore();
      }
      (cfg.vlines || []).forEach(function (v) {
        var px = X(v.x);
        ctx.strokeStyle = v.color || 'rgba(23,39,71,.35)'; ctx.lineWidth = 1.2; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(px, pad.t); ctx.lineTo(px, pad.t + ph); ctx.stroke();
        ctx.setLineDash([]);
        if (v.label) {
          ctx.fillStyle = v.color || C.soft; ctx.font = '10px ui-monospace, monospace';
          ctx.textAlign = 'left'; ctx.textBaseline = 'top';
          ctx.fillText(v.label, Math.min(px + 4, W - 60), pad.t + 2);
        }
      });
      (cfg.series || []).forEach(function (sr) {
        if (!sr.pts || !sr.pts.length) return;
        ctx.strokeStyle = sr.color || C.coral; ctx.lineWidth = sr.width || 2;
        if (sr.dashed) ctx.setLineDash([5, 4]);
        ctx.beginPath();
        sr.pts.forEach(function (p, i2) {
          var px = X(p.x), py = Y(U.clamp(p.y, y0, y1));
          if (i2 === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.setLineDash([]);
      });
      (cfg.markers || []).forEach(function (m) {
        var px = X(m.x), py = Y(U.clamp(m.y, y0, y1));
        ctx.fillStyle = m.color || C.ink;
        ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke();
        if (m.label) {
          ctx.fillStyle = m.color || C.ink; ctx.font = '10px ui-monospace, monospace';
          ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
          ctx.fillText(m.label, px + 7, py - 4);
        }
      });
      var leg = (cfg.series || []).filter(function (sr) { return sr.label; });
      if (leg.length) {
        ctx.font = '10.5px Segoe UI, system-ui, sans-serif';
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        var lx = pad.l + 10, ly = pad.t + 10;
        leg.forEach(function (sr) {
          ctx.strokeStyle = sr.color || C.coral; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(lx, ly - 2); ctx.lineTo(lx + 14, ly - 2); ctx.stroke();
          ctx.fillStyle = C.soft; ctx.fillText(sr.label, lx + 20, ly - 2);
          ly += 15;
        });
      }
    }
    return { draw: draw };
  }

  /* ------------------------------ small utils ------------------------------ */

  function tk(v) {
    var a = Math.abs(v);
    var s = a >= 100 ? v.toFixed(0) : a >= 10 ? v.toFixed(1) : a >= 1 ? v.toFixed(2) : v.toFixed(3);
    if (parseFloat(s) === 0) s = '0';
    return s.replace('-', '\u2212');
  }

  function fmtSigned(v, d) {
    if (Math.abs(v) < 0.5 * Math.pow(10, -d)) return (0).toFixed(d).replace(/\.?0+$/, '') || '0';
    return v < 0 ? '\u2212' + U.fmt(-v, d) : '+' + U.fmt(v, d);
  }

  function lineWithEnds(ctx, x1, y1, x2, y2) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x1, y1 - 4); ctx.lineTo(x1, y1 + 4);
    ctx.moveTo(x2, y2 - 4); ctx.lineTo(x2, y2 + 4);
    ctx.stroke();
  }

  function arrow(ctx, x, y, dx, dy, color, label) {
    var len = Math.hypot(dx, dy);
    if (len < 2) return;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke();
    var ang = Math.atan2(dy, dx);
    ctx.beginPath();
    ctx.moveTo(x + dx, y + dy);
    ctx.lineTo(x + dx - 9 * Math.cos(ang - 0.42), y + dy - 9 * Math.sin(ang - 0.42));
    ctx.lineTo(x + dx - 9 * Math.cos(ang + 0.42), y + dy - 9 * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fill();
    if (label) {
      ctx.font = '10.5px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + dx + Math.cos(ang) * 16, y + dy + Math.sin(ang) * 16 + 3);
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
