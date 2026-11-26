/* Nerdlyy — Superposition & Interference Labs (Chapter 7). ONE engine,
   TWO pages: labs/superposition.html (mode 'superposition') and
   labs/interference.html (mode 'interference'). Each page sets
   window.LAB_CONFIG = { mode: '...' } before this script loads and carries
   its own learn section, controls, prediction and quiz. All physics lives
   in js/physics/superpose.js (pure); this file is rendering + UI only. */
(function (N) {
  'use strict';
  var U = N.utils, K = N.labkit;
  var MODE = (window.LAB_CONFIG && window.LAB_CONFIG.mode) || 'superposition';
  var LAB = { superposition: 'superposition', interference: 'interference' }[MODE];
  var P = N.physics.superpose;

  var C = {
    ink: '#172747', body: '#2B3B5C', coral: '#FF6B50', blue: '#5B8DEF',
    mint: '#1E9E7B', gray: '#4A5A75', soft: '#3E4F6D',
    grid: 'rgba(23,39,71,.10)', axis: '#B9C4D6', paper: '#FAF8F3'
  };
  var MEDIUM_V = 2;      // superposition mode: waves share a medium at 2 m/s
  var VIEW_X = 4;        // metres of x shown

  var S = {
    sup: { A1: 0.05, A2: 0.05, f1: 4, f2: 4, dphi: 0, t: 0, running: false },
    int: { lambda: 1, d: 4, t: 0, running: false, probe: { x: 0, y: 2.2 } }
  };
  var G = {}, loop, btns, fieldCache = null, fieldKey = '';

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result'].forEach(function (id) { G[id] = document.getElementById(id); });
    if (MODE === 'superposition') initSup();
    else initInt();
    K.completeButton(LAB);
    window.addEventListener('pagehide', function () { if (loop) loop.stop(); });
  });

  /* =========================== mode: superposition =========================== */

  function initSup() {
    ['run', 'pause', 'reset', 'preset-c', 'preset-d',
     'm-v', 'm-lam1', 'm-lam2', 'm-ar', 'm-arm'].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('A1', function (v) { S.sup.A1 = v; drawSup(); }, function (v) { return U.fmt(v, 3) + ' m'; });
    K.bindSlider('A2', function (v) { S.sup.A2 = v; drawSup(); }, function (v) { return U.fmt(v, 3) + ' m'; });
    K.bindSlider('f1', function (v) { S.sup.f1 = v; drawSup(); }, function (v) { return U.fmt(v, 1) + ' Hz'; });
    K.bindSlider('f2', function (v) { S.sup.f2 = v; drawSup(); }, function (v) { return U.fmt(v, 1) + ' Hz'; });
    K.bindSlider('dphi', function (v) { S.sup.dphi = v; drawSup(); }, function (v) { return U.fmt(v, 0) + '\u00b0'; });

    function preset(dphiDeg) {
      return function () {
        var slA = document.getElementById('A2'), slD = document.getElementById('dphi');
        if (slA) { slA.value = S.sup.A1; slA.dispatchEvent(new Event('input')); }
        if (slD) { slD.value = dphiDeg; slD.dispatchEvent(new Event('input')); }
        U.toast(dphiDeg === 0 ? 'Constructive preset: equal amplitudes, \u0394\u03c6 = 0' :
          'Destructive preset: equal amplitudes, \u0394\u03c6 = 180\u00b0', 'info');
      };
    }
    if (G['preset-c']) G['preset-c'].addEventListener('click', preset(0));
    if (G['preset-d']) G['preset-d'].addEventListener('click', preset(180));

    loop = K.makeLoop({
      subDt: 1 / 120,
      step: function (dt) { S.sup.t += dt; return true; },
      draw: drawSup
    });
    btns = K.runButtons({
      onRun: function () { S.sup.running = true; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.sup.running) { S.sup.running = false; loop.stop(); }
        else { S.sup.running = true; loop.start(); }
        btns.set(S.sup.running ? 'running' : 'paused'); drawSup();
      },
      onReset: function () { loop.stop(); S.sup.running = false; S.sup.t = 0; btns.set('idle'); drawSup(); }
    });
    btns.set('idle');

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var s = S.sup;
        var dp = s.dphi * Math.PI / 180;
        return {
          actual: P.resultantAmplitude(s.A1, s.A2, dp), unit: 'm', digits: 3,
          note: 'A\u1d63 = \u221a(A\u2081\u00b2 + A\u2082\u00b2 + 2A\u2081A\u2082 cos \u0394\u03c6) with A\u2081 = ' + U.fmt(s.A1, 2) + ' m, A\u2082 = ' +
            U.fmt(s.A2, 2) + ' m, \u0394\u03c6 = ' + U.fmt(s.dphi, 0) + '\u00b0 (valid while both frequencies match \u2014 keep f\u2081 = f\u2082 for a steady amplitude).'
        };
      }
    });
    quizSup();
    window.addEventListener('resize', drawSup);
    drawSup();
  }

  function supWaves() {
    var s = S.sup;
    return [
      { A: s.A1, k: P2k(s.f1), w: 2 * Math.PI * s.f1, phi: 0 },
      { A: s.A2, k: P2k(s.f2), w: 2 * Math.PI * s.f2, phi: s.dphi * Math.PI / 180 }
    ];
  }
  function P2k(f) { return 2 * Math.PI * f / MEDIUM_V; }   // k = \u03c9/v, shared medium

  function drawSup() {
    var s = S.sup;
    var ws = supWaves();
    var lam1 = s.f1 > 0 ? MEDIUM_V / s.f1 : 0, lam2 = s.f2 > 0 ? MEDIUM_V / s.f2 : 0;
    var sameF = Math.abs(s.f1 - s.f2) < 1e-9;
    var arFormula = sameF ? P.resultantAmplitude(s.A1, s.A2, s.dphi * Math.PI / 180) : null;

    // measured peak of the resultant across the view at the current time
    var pts = P.sumPoints(ws[0], ws[1], s.t, 0, VIEW_X, 240);
    var peak = 0;
    pts.forEach(function (p) { peak = Math.max(peak, Math.abs(p.y)); });

    if (G['m-v']) {
      G['m-v'].innerHTML = U.fmt(MEDIUM_V, 1) + ' <span class="unit">m/s</span>';
      G['m-lam1'].innerHTML = U.fmt(lam1, 2) + ' <span class="unit">m</span>';
      G['m-lam2'].innerHTML = U.fmt(lam2, 2) + ' <span class="unit">m</span>';
      G['m-ar'].innerHTML = sameF ? U.fmt(arFormula, 3) + ' <span class="unit">m</span>' : 'f\u2081 \u2260 f\u2082';
      G['m-arm'].innerHTML = U.fmt(peak, 3) + ' <span class="unit">m</span>';
    }

    var yMax = Math.max((s.A1 + s.A2) * 1.18, 0.01);
    var yTick = Math.max((s.A1 + s.A2) / 2, 0.005);
    var cv = G['sim-canvas'];
    if (cv) bp(cv).draw({
      xMin: 0, xMax: VIEW_X, yMin: -yMax, yMax: yMax, xTick: 0.5, yTick: yTick,
      xLabel: 'distance x (m) \u2014 both waves and their sum at t = ' + U.fmt(s.t, 2) + ' s', yLabel: 'y (m)',
      series: [
        { pts: sampleWave(ws[0]), color: C.blue, width: 1.6, label: 'y\u2081' },
        { pts: sampleWave(ws[1]), color: C.mint, width: 1.6, label: 'y\u2082' },
        { pts: pts, color: C.coral, width: 3.2, label: 'y\u2081 + y\u2082 (resultant)' }
      ]
    });
    if (G['sim-badge']) {
      G['sim-badge'].textContent = (sameF ? 'A\u1d63 = ' + U.fmt(arFormula, 3) + ' m \u00b7 ' : 'amplitude breathes (f\u2081 \u2260 f\u2082) \u00b7 ') +
        '\u0394\u03c6 = ' + U.fmt(s.dphi, 0) + '\u00b0' + (s.running ? ' \u00b7 running' : ' \u00b7 paused');
    }
  }

  function sampleWave(wv) {
    var pts = [];
    for (var i = 0; i <= 200; i++) {
      var x = VIEW_X * i / 200;
      pts.push({ x: x, y: P.yOf(wv, x, S.sup.t) });
    }
    return pts;
  }

  function quizSup() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Superposition \u2014 check your understanding',
      questions: [
        {
          q: 'Two waves of amplitude 0.05 m arrive in step (\u0394\u03c6 = 0). The resultant amplitude is',
          options: ['0 m', '0.05 m', '0.10 m', '0.071 m'],
          answer: 2,
          explain: 'Constructive: A\u1d63 = A\u2081 + A\u2082 = 0.10 m \u2014 press the constructive preset and read the bold trace.'
        },
        {
          q: 'Two equal-amplitude waves with \u0394\u03c6 = 180\u00b0 produce a resultant of',
          options: ['A\u2081 + A\u2082', 'A\u2081/2', '2A\u2081', 'exactly zero everywhere'],
          answer: 3,
          explain: 'Destructive: A\u1d63 = |A\u2081 \u2212 A\u2082| = 0 when the amplitudes match \u2014 the bold resultant flattens completely.'
        },
        {
          q: 'The principle of superposition states that',
          options: ['waves bounce off each other', 'displacements add point by point, then carry on unchanged', 'energies add algebraically', 'the frequencies multiply'],
          answer: 1,
          explain: 'Where waves overlap, y = y\u2081 + y\u2082 at every point and instant \u2014 yet each wave emerges with its own amplitude and frequency intact.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }

  /* =========================== mode: interference =========================== */

  var INT_WX = 13, INT_WY = 8;    // world metres shown (x by y)
  var TARGET_P = { x: 5, y: 0 };  // fixed on-axis prediction point

  function initInt() {
    ['run', 'pause', 'reset', 'm-lam', 'm-d', 'm-r1', 'm-r2', 'm-delta', 'm-ratio', 'm-verdict'].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('lambda', function (v) { S.int.lambda = v; fieldKey = ''; drawInt(); }, function (v) { return U.fmt(v, 2) + ' m'; });
    K.bindSlider('d', function (v) { S.int.d = v; fieldKey = ''; drawInt(); }, function (v) { return U.fmt(v, 2) + ' m'; });

    loop = K.makeLoop({
      subDt: 1 / 120,
      step: function (dt) { S.int.t += dt; return true; },
      draw: drawInt
    });
    btns = K.runButtons({
      onRun: function () { S.int.running = true; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.int.running) { S.int.running = false; loop.stop(); }
        else { S.int.running = true; loop.start(); }
        btns.set(S.int.running ? 'running' : 'paused'); drawInt();
      },
      onReset: function () { loop.stop(); S.int.running = false; S.int.t = 0; btns.set('idle'); drawInt(); }
    });
    btns.set('idle');

    bindProbeDrag();

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var s = S.int;
        var vd = P.verdict(s.d, s.lambda);
        return {
          actual: s.d, unit: 'm', digits: 2,
          note: 'P sits on the axis beyond both sources, where every point has \u0394 = |r\u2081 \u2212 r\u2082| = d = ' +
            U.fmt(s.d, 2) + ' m. With \u03bb = ' + U.fmt(s.lambda, 2) + ' m that is \u0394 = ' + U.fmt(s.d / s.lambda, 2) +
            '\u03bb \u2192 ' + (vd.type === 'constructive' ? 'constructive (m = ' + vd.m + ')' : vd.type === 'destructive' ? 'destructive (m = ' + vd.m + ')' : 'between lines') + '.'
        };
      }
    });
    quizInt();
    window.addEventListener('resize', function () { fieldKey = ''; drawInt(); });
    drawInt();
  }

  function intGeom(W, H) {
    var scale = Math.min(W / INT_WX, H / INT_WY);
    var cx = W / 2, cy = H / 2;
    return {
      scale: scale,
      X: function (x) { return cx + x * scale; },
      Y: function (y) { return cy - y * scale; }
    };
  }

  function drawInt() {
    var s = S.int;
    var s1x = -s.d / 2, s2x = s.d / 2;
    var pd = P.pathDifference(s1x, 0, s2x, 0, s.probe.x, s.probe.y);
    var vd = P.verdict(pd.delta, s.lambda);

    if (G['m-lam']) {
      G['m-lam'].innerHTML = U.fmt(s.lambda, 2) + ' <span class="unit">m</span>';
      G['m-d'].innerHTML = U.fmt(s.d, 2) + ' <span class="unit">m</span>';
      G['m-r1'].innerHTML = U.fmt(pd.r1, 2) + ' <span class="unit">m</span>';
      G['m-r2'].innerHTML = U.fmt(pd.r2, 2) + ' <span class="unit">m</span>';
      G['m-delta'].innerHTML = U.fmt(pd.delta, 2) + ' <span class="unit">m</span>';
      G['m-ratio'].innerHTML = U.fmt(pd.delta / s.lambda, 2) + ' \u03bb';
      G['m-verdict'].innerHTML = vd.type === 'constructive' ? 'Constructive (m = ' + vd.m + ')' :
        vd.type === 'destructive' ? 'Destructive (m = ' + vd.m + ')' : 'Between lines';
      G['m-verdict'].parentElement.className = 'kv' + (vd.type === 'constructive' ? ' ok' : vd.type === 'destructive' ? ' warn' : '');
    }

    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    var g = intGeom(W, H);

    // intensity field + nodal/antinodal lines (cached per \u03bb, d, size)
    var key = s.lambda + '|' + s.d + '|' + W + 'x' + H;
    if (fieldKey !== key || !fieldCache) {
      fieldCache = renderField(W, H, s.lambda, s.d);
      fieldKey = key;
    }
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(fieldCache, 0, 0, W, H);

    // expanding wavefront rings (visual, only while running)
    if (s.running) {
      var phase = (s.t * 0.8) % s.lambda;
      [[s1x, 'rgba(91,141,239,.30)'], [s2x, 'rgba(255,107,80,.32)']].forEach(function (src) {
        ctx.strokeStyle = src[1]; ctx.lineWidth = 1.4;
        for (var r = phase; r < 12.5; r += s.lambda) {
          ctx.beginPath(); ctx.arc(g.X(src[0]), g.Y(0), r * g.scale, 0, Math.PI * 2); ctx.stroke();
        }
      });
    }

    // sources
    [[s1x, 'S\u2081'], [s2x, 'S\u2082']].forEach(function (src) {
      var px = g.X(src[0]), py = g.Y(0);
      ctx.fillStyle = C.coral;
      ctx.beginPath(); ctx.arc(px, py, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = C.ink; ctx.font = '700 12px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(src[1], px, py + 10);
    });

    // target point P (on the axis, beyond both sources)
    var tpx = g.X(TARGET_P.x), tpy = g.Y(TARGET_P.y);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(tpx, tpy, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tpx - 12, tpy); ctx.lineTo(tpx + 12, tpy); ctx.moveTo(tpx, tpy - 12); ctx.lineTo(tpx, tpy + 12); ctx.stroke();
    ctx.fillStyle = C.ink; ctx.font = '700 12px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    ctx.fillText('P', tpx + 12, tpy - 4);

    // probe + connecting paths
    var ppx = g.X(s.probe.x), ppy = g.Y(s.probe.y);
    ctx.strokeStyle = C.blue; ctx.lineWidth = 1.4; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(g.X(s1x), g.Y(0)); ctx.lineTo(ppx, ppy); ctx.stroke();
    ctx.strokeStyle = C.coral;
    ctx.beginPath(); ctx.moveTo(g.X(s2x), g.Y(0)); ctx.lineTo(ppx, ppy); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = C.ink; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(ppx, ppy, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.coral;
    ctx.beginPath(); ctx.arc(ppx, ppy, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.ink; ctx.font = '700 11px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    ctx.fillText('probe (drag)', ppx + 10, ppy - 6);
    ctx.fillStyle = C.blue; ctx.font = '10px ui-monospace, monospace';
    ctx.fillText('r\u2081 = ' + U.fmt(pd.r1, 2) + ' m', (g.X(s1x) + ppx) / 2 - 18, (g.Y(0) + ppy) / 2);
    ctx.fillStyle = C.coral;
    ctx.fillText('r\u2082 = ' + U.fmt(pd.r2, 2) + ' m', (g.X(s2x) + ppx) / 2 + 6, (g.Y(0) + ppy) / 2 + 14);

    if (G['sim-badge']) {
      G['sim-badge'].textContent = '\u03bb = ' + U.fmt(s.lambda, 2) + ' m \u00b7 d = ' + U.fmt(s.d, 2) +
        ' m \u00b7 \u0394 = ' + U.fmt(pd.delta, 2) + ' m = ' + U.fmt(pd.delta / s.lambda, 2) + '\u03bb' +
        (s.running ? ' \u00b7 running' : ' \u00b7 paused');
    }
  }

  /** Intensity field with nodal (dashed) and antinodal (solid) lines. */
  function renderField(W, H, lambda, d) {
    var off = document.createElement('canvas');
    off.width = Math.max(80, Math.round(W));
    off.height = Math.max(60, Math.round(H));
    var ctx = off.getContext('2d');
    var g = intGeom(off.width, off.height);
    var s1x = -d / 2, s2x = d / 2;

    ctx.fillStyle = C.paper;
    ctx.fillRect(0, 0, off.width, off.height);
    // intensity: I = cos\u00b2(\u03c0 \u0394/\u03bb) per cell
    var cell = 5;
    for (var py = 0; py < off.height; py += cell) {
      for (var px = 0; px < off.width; px += cell) {
        var wx = (px + cell / 2 - (off.width / 2)) / g.scale;
        var wy = ((off.height / 2) - (py + cell / 2)) / g.scale;
        var r1 = Math.hypot(wx - s1x, wy), r2 = Math.hypot(wx - s2x, wy);
        var ratio = Math.abs(r1 - r2) / lambda;
        var I = Math.cos(Math.PI * ratio);
        I = I * I;
        if (I > 0.04) {
          ctx.fillStyle = 'rgba(255,107,80,' + (0.10 + 0.42 * I).toFixed(3) + ')';
          ctx.fillRect(px, py, cell, cell);
        }
      }
    }
    // antinodal lines: \u0394 = m\u03bb (solid coral); nodal: \u0394 = (m + \u00bd)\u03bb (dashed ink)
    var mMax = Math.floor(d / lambda + 1e-9);
    for (var m = 0; m <= mMax; m++) {
      drawHyperbola(ctx, g, m * lambda, d, C.coral, false);
      if (m > 0) drawHyperbola(ctx, g, (m - 0.5) * lambda, d, 'rgba(23,39,71,.55)', true);
    }
    drawHyperbola(ctx, g, (mMax + 0.5) * lambda, d, 'rgba(23,39,71,.55)', true);
    return off;
  }

  function drawHyperbola(ctx, g, c, d, color, dashed) {
    var yMax = INT_WY / 2 + 0.2, xMax = INT_WX / 2;
    if (c <= 1e-9) {                                   // central antinodal line
      ctx.strokeStyle = color; ctx.lineWidth = 1.4;
      if (dashed) ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(g.X(0), g.Y(yMax)); ctx.lineTo(g.X(0), g.Y(-yMax)); ctx.stroke();
      ctx.setLineDash([]);
      return;
    }
    if (c >= d - 1e-6) {                                // degenerate: the axis rays
      ctx.strokeStyle = color; ctx.lineWidth = 1.4;
      if (dashed) ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(g.X(d / 2), g.Y(0)); ctx.lineTo(g.X(xMax), g.Y(0));
      ctx.moveTo(g.X(-d / 2), g.Y(0)); ctx.lineTo(g.X(-xMax), g.Y(0));
      ctx.stroke();
      ctx.setLineDash([]);
      return;
    }
    ctx.strokeStyle = color; ctx.lineWidth = 1.4;
    if (dashed) ctx.setLineDash([5, 5]);
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (sgn) {
      ctx.beginPath();
      var started = false;
      for (var x = c / 2; x <= xMax; x += 0.07) {
        var y = solveY(x, c, d, yMax);
        if (y == null) break;
        var wx = sgn[0] * x, wy = sgn[1] * y;
        var px = g.X(wx), py = g.Y(wy);
        if (!started) { ctx.moveTo(px, py); started = true; }
        else ctx.lineTo(px, py);
      }
      if (started) ctx.stroke();
    });
    ctx.setLineDash([]);
  }

  /** Solve |r\u2081 \u2212 r\u2082| = c for y \u2265 0 at fixed x (sources \u00b1d/2 apart). */
  function solveY(x, c, d, yMax) {
    function delta(x, y) {
      var r1 = Math.hypot(x + d / 2, y), r2 = Math.hypot(x - d / 2, y);
      return Math.abs(r1 - r2);
    }
    if (delta(x, 0) < c - 1e-9) return null;
    if (delta(x, yMax) > c) return yMax;
    var lo = 0, hi = yMax;
    for (var i = 0; i < 36; i++) {
      var mid = (lo + hi) / 2;
      if (delta(x, mid) > c) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }

  function bindProbeDrag() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    cv.style.touchAction = 'none';
    var drag = false;
    function toWorld(e) {
      var rect = cv.getBoundingClientRect();
      var g = intGeom(rect.width || 800, rect.height || 430);
      return { x: (e.clientX - rect.left - rect.width / 2) / g.scale, y: (rect.height / 2 - (e.clientY - rect.top)) / g.scale };
    }
    cv.addEventListener('pointerdown', function (e) {
      var w = toWorld(e);
      if (Math.hypot(w.x - S.int.probe.x, w.y - S.int.probe.y) < 0.55) {
        drag = true;
        cv.setPointerCapture(e.pointerId);
        e.preventDefault();
      }
    });
    cv.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var w = toWorld(e);
      S.int.probe.x = U.clamp(w.x, -INT_WX / 2 + 0.3, INT_WX / 2 - 0.3);
      S.int.probe.y = U.clamp(w.y, -INT_WY / 2 + 0.3, INT_WY / 2 - 0.3);
      drawInt();
    });
    function up() { drag = false; }
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
  }

  function quizInt() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Interference \u2014 check your understanding',
      questions: [
        {
          q: 'At a point where |r\u2081 \u2212 r\u2082| = 3.5\u03bb, the two waves arrive',
          options: ['in phase \u2014 constructive', 'half a cycle out of phase \u2014 destructive', 'a quarter cycle out of phase', 'such a point cannot exist'],
          answer: 1,
          explain: '3.5\u03bb = (3 + \u00bd)\u03bb matches the destructive condition \u0394 = (m + \u00bd)\u03bb with m = 3 \u2014 the point sits on a nodal line.'
        },
        {
          q: 'The central line of a two-source pattern (every point equidistant from the sources) is',
          options: ['nodal', 'antinodal', 'silent', 'only sometimes active'],
          answer: 1,
          explain: '\u0394 = 0 = 0\u00b7\u03bb, the m = 0 constructive case: the two waves always arrive in step along the perpendicular bisector.'
        },
        {
          q: 'Moving a probe from an antinodal line to the nearest nodal line changes the path difference by',
          options: ['\u03bb', '\u03bb/2', '2\u03bb', '\u03bb/4'],
          answer: 1,
          explain: 'Adjacent lines differ by half a wavelength of path difference: m\u03bb \u2192 (m \u00bd)\u03bb. Drag the probe across one band and watch \u0394/\u03bb change by 0.5.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }

  /* ============================ shared rendering ============================ */

  /**
   * Bipolar line plot (the shared Graph engine clamps y \u2265 0, so signed
   * data like y(x) is drawn here with its own zero axis).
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

  function tk(v) {
    var a = Math.abs(v);
    var s = a >= 100 ? v.toFixed(0) : a >= 10 ? v.toFixed(1) : a >= 1 ? v.toFixed(2) : v.toFixed(3);
    if (parseFloat(s) === 0) s = '0';
    return s.replace('-', '\u2212');
  }
})(window.NERDLYY = window.NERDLYY || {});
