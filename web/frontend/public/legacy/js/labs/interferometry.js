/* Nerdlyy — Interferometry Labs (Chapter 8). ONE engine, TWO pages:
   labs/double-slit.html (mode 'youngs') and labs/fringe-spacing.html
   (mode 'fringes'). Each page sets window.LAB_CONFIG = { mode: '...' }
   before this script loads and carries its own learn section, controls,
   prediction and quiz. All physics lives in js/physics/interferometry.js
   (pure); this file is rendering + UI only. */
(function (N) {
  'use strict';
  var U = N.utils, K = N.labkit;
  var MODE = (window.LAB_CONFIG && window.LAB_CONFIG.mode) || 'youngs';
  var LAB = { youngs: 'double-slit', fringes: 'fringe-spacing' }[MODE];
  var P = N.physics.interferometry;

  var C = {
    ink: '#172747', body: '#2B3B5C', coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#5B8DEF', mint: '#1E9E7B', soft: '#3E4F6D', gray: '#4A5A75',
    grid: 'rgba(23,39,71,.10)', axis: '#B9C4D6'
  };
  var LAM_CHOICES = [450, 473, 488, 505, 532, 550, 561, 589, 604, 633, 650, 670];

  var S = {
    youngs: { lam: 550, d: 0.20, L: 2.0, t: 0, running: false },
    fringes: { lam: 633, d: 0.20, L: 2.0, zoom: 24, calA: -12.66, calB: 12.66,
               scan: null, pts: [], revealed: false, running: false }
  };
  var G = {}, loop, btns, graph, drag = null;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'graph-canvas', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result'].forEach(function (id) { G[id] = document.getElementById(id); });
    if (MODE === 'youngs') initYoungs();
    else initFringes();
    K.completeButton(LAB);
    window.addEventListener('pagehide', function () { if (loop) loop.stop(); if (graph) graph.destroy(); });
  });

  /* ---------- shared helpers ---------- */

  /** Approximate RGB for a visible wavelength (380-700 nm) — presentation only. */
  function waveRGB(lam) {
    var r = 0, g = 0, b = 0;
    if (lam < 440) { r = -(lam - 440) / 60; b = 1; }
    else if (lam < 490) { g = (lam - 440) / 50; b = 1; }
    else if (lam < 510) { g = 1; b = -(lam - 510) / 20; }
    else if (lam < 580) { r = (lam - 510) / 70; g = 1; }
    else if (lam < 645) { r = 1; g = -(lam - 645) / 65; }
    else { r = 1; }
    var f = 1;
    if (lam < 420) f = 0.3 + 0.7 * (lam - 380) / 40;
    else if (lam > 645) f = 0.3 + 0.7 * (700 - lam) / 55;
    var gm = function (v) { return Math.round(255 * Math.min(1, Math.max(0, v)) * f + 255 * (1 - f) * 0.55); };
    return [gm(r), gm(g), gm(b)];
  }
  /** Colour of a fringe column: paper-white at I = 0, full hue at I = 1. */
  function fringeColor(lam, I, gray) {
    var base = gray ? [27, 42, 74] : waveRGB(lam);
    var r = Math.round(255 - I * (255 - base[0]));
    var g = Math.round(255 - I * (255 - base[1]));
    var b = Math.round(255 - I * (255 - base[2]));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  function mmRuler(ctx, x0, x1, y, halfWin, unitLabel) {
    var mid = (x0 + x1) / 2, pxmm = (x1 - x0) / (2 * halfWin);
    var minor = pxmm >= 3.5 ? 1 : 5;
    var major = pxmm >= 3.5 ? 5 : 10;
    var labelEvery = pxmm >= 3.5 ? 5 : (pxmm >= 1.6 ? 10 : 20);
    ctx.strokeStyle = C.gray; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
    ctx.font = '10px ui-monospace, monospace'; ctx.fillStyle = C.soft;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (var v = -halfWin; v <= halfWin + 1e-9; v += minor) {
      var px = mid + v * pxmm;
      var isMajor = Math.abs(v / major - Math.round(v / major)) < 1e-9;
      ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px, y + (isMajor ? 8 : 4)); ctx.stroke();
      if (isMajor && Math.abs(v / labelEvery - Math.round(v / labelEvery)) < 1e-9) {
        ctx.fillText(String(Math.round(v)), px, y + 11);
      }
    }
    ctx.textAlign = 'left';
    ctx.fillText(unitLabel || 'mm', x1 + 6, y + 3);
  }

  /* =========================== mode: youngs =========================== */

  function initYoungs() {
    ['run', 'pause', 'reset', 'm-dy', 'm-y1', 'm-dark', 'm-sin2', 'm-theta1', 'm-orders'].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('lam', function (v) { S.youngs.lam = v; updateYoungs(); }, function (v) { return U.fmt(v, 0) + ' nm'; });
    K.bindSlider('d', function (v) { S.youngs.d = v; updateYoungs(); }, function (v) { return U.fmt(v, 2) + ' mm'; });
    K.bindSlider('L', function (v) { S.youngs.L = v; updateYoungs(); }, function (v) { return U.fmt(v, 2) + ' m'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) { S.youngs.t += dt; return true; },
      draw: drawYoungs
    });
    btns = K.runButtons({
      onRun: function () { S.youngs.running = true; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.youngs.running) { S.youngs.running = false; loop.stop(); }
        else { S.youngs.running = true; loop.start(); }
        btns.set(S.youngs.running ? 'running' : 'paused'); drawYoungs();
      },
      onReset: function () { loop.stop(); S.youngs.running = false; S.youngs.t = 0; btns.set('idle'); drawYoungs(); }
    });

    if (!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      S.youngs.running = true; loop.start(); btns.set('running');
    }

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var s = S.youngs;
        var dy = P.fringeSpacing(s.lam * 1e-9, s.L, s.d * 1e-3) * 1000;
        return {
          actual: dy, unit: 'mm', digits: 2,
          note: 'Δy = λL/d = (' + U.fmt(s.lam, 0) + ' × 10⁻⁹ m × ' + U.fmt(s.L, 2) + ' m) / (' +
            U.fmt(s.d, 2) + ' × 10⁻³ m). With the recommended defaults (550 nm, 2.00 m, 0.20 mm) this is 5.5 mm.'
        };
      }
    });
    quizYoungs();
    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('resize', drawYoungs);
    updateYoungs();
  }

  function updateYoungs() {
    var s = S.youngs;
    var lamM = s.lam * 1e-9, dM = s.d * 1e-3;
    var dy = P.fringeSpacing(lamM, s.L, dM) * 1000;
    var b2 = P.brightOrderAngle(2, lamM, dM);
    var b1 = P.brightOrderAngle(1, lamM, dM);
    if (G['m-dy']) {
      G['m-dy'].innerHTML = U.fmt(dy, 2) + ' <span class="unit">mm</span>';
      G['m-y1'].innerHTML = U.fmt(P.yBright(1, lamM, s.L, dM) * 1000, 2) + ' <span class="unit">mm</span>';
      G['m-dark'].innerHTML = U.fmt(P.yDark(0, lamM, s.L, dM) * 1000, 2) + ' <span class="unit">mm</span>';
      G['m-sin2'].innerHTML = b2 ? U.fmt(b2.sinT, 5) : '—';
      G['m-theta1'].innerHTML = b1 ? U.fmt(b1.theta * 180 / Math.PI, 3) + ' <span class="unit">°</span>' : '—';
      G['m-orders'].innerHTML = String(P.visibleOrders(lamM, dM));
    }
    if (graph) {
      var yWin = Math.min(45, Math.max(8, 5.5 * dy));
      var prof = P.screenProfile(s.L, dM, lamM, yWin / 1000, 240, 1);
      var pts = prof.map(function (p) { return { x: p.y * 1000, y: p.I }; });
      graph.setSeries([{ points: pts, color: C.coral, label: 'I = I₀ cos²(πd sinθ/λ)' }],
        { xLabel: 'Position on screen y (mm)', yLabel: 'I / I₀' });
      graph.setMarker(P.yBright(1, lamM, s.L, dM) * 1000, 1, C.ink);
      graph.draw();
    }
    drawYoungs();
  }

  function drawYoungs() {
    var s = S.youngs;
    var cv = G['sim-canvas'];
    if (!cv) return;
    var lamM = s.lam * 1e-9, dM = s.d * 1e-3;
    var dy = P.fringeSpacing(lamM, s.L, dM) * 1000;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var x0 = Math.max(58, W * 0.10), x1 = W - 64;
    var sideTop = 26, sideBot = Math.round(H * 0.52);
    var cy = Math.round((sideTop + sideBot) / 2);   // optical axis of the side view
    var dVis = 14 + (s.d - 0.05) / 0.45 * 44;       // slit separation on screen (px)
    dVis = Math.min(dVis, (sideBot - sideTop) * 0.5);
    var stripY0 = Math.round(H * 0.62), stripY1 = Math.round(H * 0.80);
    var yWin = Math.min(45, Math.max(8, 5.5 * dy));  // mm shown on the strip
    var pxmm = (x1 - x0) / (2 * yWin);
    var X = function (ymm) { return (x0 + x1) / 2 + ymm * pxmm; };

    /* --- side view: slit plane, wavefronts, rays, screen --- */
    // slit plane (a barrier with two open slits)
    ctx.fillStyle = C.body;
    ctx.fillRect(x0 - 5, sideTop, 10, (cy - dVis / 2 - 6) - sideTop);
    ctx.fillRect(x0 - 5, cy - dVis / 2 + 6, 10, dVis - 12);
    ctx.fillRect(x0 - 5, cy + dVis / 2 + 6, 10, sideBot - (cy + dVis / 2 + 6));
    // screen
    ctx.fillStyle = C.body;
    ctx.fillRect(x1, sideTop, 6, sideBot - sideTop);
    // optical axis
    ctx.strokeStyle = 'rgba(91,107,132,.45)'; ctx.lineWidth = 1; ctx.setLineDash([4, 5]);
    ctx.beginPath(); ctx.moveTo(x0 + 6, cy); ctx.lineTo(x1 - 1, cy); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = C.soft; ctx.font = '11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('L = ' + U.fmt(s.L, 2) + ' m', (x0 + x1) / 2, cy - 8);

    // animated wavefronts from each slit (clipped to the side view)
    ctx.save();
    ctx.beginPath(); ctx.rect(x0, sideTop, x1 - x0 + 7, sideBot - sideTop); ctx.clip();
    if (s.running || s.t > 0) {
      var maxR = (x1 - x0) * 1.04;
      var T = 1.6;
      for (var k = 0; k < 4; k++) {
        var r = ((s.t / T) * maxR + k * maxR / 4) % maxR;
        var alpha = 0.55 * (1 - r / maxR);
        ctx.strokeStyle = 'rgba(91,142,239,' + alpha.toFixed(3) + ')';
        ctx.lineWidth = 1.4;
        [cy - dVis / 2, cy + dVis / 2].forEach(function (sy) {
          ctx.beginPath();
          ctx.arc(x0, sy, r, -1.15, 1.15);
          ctx.stroke();
        });
      }
    }
    ctx.restore();

    // rays from both slits to the m = 1 bright fringe
    var y1mm = Math.min(dy, yWin);
    var py = cy - y1mm * ((cy - sideTop - 10) / yWin);
    [cy - dVis / 2, cy + dVis / 2].forEach(function (sy) {
      ctx.strokeStyle = C.coral; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x0 + 5, sy); ctx.lineTo(x1, py); ctx.stroke();
    });
    var b1 = P.brightOrderAngle(1, lamM, dM);
    ctx.fillStyle = C.coralDeep; ctx.font = '600 11px ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.fillText('m = 1 bright', x1 - 10, py - 8);
    ctx.fillStyle = C.soft; ctx.textAlign = 'left';
    ctx.fillText('d = ' + U.fmt(s.d, 2) + ' mm', x0 + 12, cy + dVis / 2 + 30);
    ctx.fillText('λ = ' + U.fmt(s.lam, 0) + ' nm', x0 + 12, cy - dVis / 2 - 34);
    if (b1) {
      ctx.textAlign = 'left';
      ctx.fillStyle = C.soft;
      ctx.fillText('θ₁ = ' + U.fmt(b1.theta * 180 / Math.PI, 3) + '°', x0 + 12, sideBot - 8);
    }

    /* --- what the screen looks like --- */
    ctx.fillStyle = C.soft; ctx.font = '600 11px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Appearance on the screen (viewing ±' + U.fmt(yWin, 0) + ' mm)', x0, stripY0 - 10);
    for (var px = Math.ceil(x0); px <= x1 - 6; px++) {
      var ymm = (px - (x0 + x1) / 2) / pxmm;
      var I = P.intensityAtY(ymm / 1000, s.L, dM, lamM, 1);
      ctx.fillStyle = fringeColor(s.lam, I, false);
      ctx.fillRect(px, stripY0, 1.02, stripY1 - stripY0);
    }
    // Δy bracket
    var bx0 = X(0), bx1 = X(Math.min(dy, yWin));
    var by = stripY1 + 8;
    ctx.strokeStyle = C.coralDeep; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(bx0, by); ctx.lineTo(bx1, by); ctx.stroke();
    [bx0, bx1].forEach(function (x) {
      ctx.beginPath(); ctx.moveTo(x, by - 4); ctx.lineTo(x, by + 4); ctx.stroke();
    });
    ctx.fillStyle = C.coralDeep; ctx.font = '600 11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Δy = ' + U.fmt(dy, 2) + ' mm', (bx0 + bx1) / 2, by + 16);

    mmRuler(ctx, x0, x1 - 6, stripY1 + 40, yWin, 'mm');

    if (G['sim-badge']) {
      G['sim-badge'].textContent = (s.running ? 'Wavefronts spreading' : 'Paused') +
        ' · λ = ' + U.fmt(s.lam, 0) + ' nm · d = ' + U.fmt(s.d, 2) + ' mm · L = ' + U.fmt(s.L, 2) +
        ' m · Δy = ' + U.fmt(dy, 2) + ' mm';
    }
  }

  function quizYoungs() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Young’s double slit — check your understanding',
      questions: [
        {
          q: 'Green light (λ = 550 nm) passes two slits separated by 0.20 mm, with the screen 2.00 m away. The fringe spacing is',
          options: ['0.55 mm', '2.75 mm', '5.5 mm', '11 mm'],
          answer: 2,
          explain: 'Δy = λL/d = (5.50 × 10⁻⁷ × 2.00)/(2.0 × 10⁻⁴) = 5.5 × 10⁻³ m = 5.5 mm — the default reading in the measurements panel, and wide enough to measure with a ruler.'
        },
        {
          q: 'The slit separation d is halved while λ and L stay fixed. The fringe spacing',
          options: ['halves', 'doubles', 'stays the same', 'becomes zero'],
          answer: 1,
          explain: 'Δy = λL/d is inversely proportional to d, so d → d/2 gives Δy → 2Δy. Closer slits spread the pattern wider — try it with the d slider.'
        },
        {
          q: 'Why must the two slits be coherent — lit by the same narrow source — for fringes to appear?',
          options: ['To make the light monochromatic', 'So the phase relationship between the waves from the two slits stays fixed and the pattern does not average away', 'To double the amplitude at the screen', 'To keep the light from reflecting off the slits'],
          answer: 1,
          explain: 'Two independent lamps jump in phase billions of times per second, washing the pattern out. One source split in two keeps a fixed phase relationship, so bright and dark bands stay put.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }

  /* =========================== mode: fringes =========================== */

  function initFringes() {
    ['run', 'pause', 'reset', 'new-lam', 'reveal-lam',
     'm-ca', 'm-cb', 'm-span', 'm-count', 'm-dym', 'm-pd', 'm-verdict', 'm-lamx', 'm-lamt'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('d', function (v) { S.fringes.d = v; restartScan(); drawFringes(); }, function (v) { return U.fmt(v, 2) + ' mm'; });
    K.bindSlider('L', function (v) { S.fringes.L = v; restartScan(); drawFringes(); }, function (v) { return U.fmt(v, 2) + ' m'; });
    K.bindSlider('zoom', function (v) {
      S.fringes.zoom = v;
      S.fringes.calA = U.clamp(S.fringes.calA, -v, v);
      S.fringes.calB = U.clamp(S.fringes.calB, -v, v);
      restartScan(); drawFringes();
    }, function (v) { return '±' + U.fmt(v, 0) + ' mm'; });

    if (G['new-lam']) G['new-lam'].addEventListener('click', function () {
      var choices = LAM_CHOICES.filter(function (l) { return l !== S.fringes.lam; });
      S.fringes.lam = choices[Math.floor(Math.random() * choices.length)];
      S.fringes.revealed = false;
      restartScan();
      drawFringes();
      U.toast('New mystery wavelength loaded — measure it with the ruler.', 'info');
    });
    if (G['reveal-lam']) G['reveal-lam'].addEventListener('click', function () {
      S.fringes.revealed = true;
      drawFringes();
      U.toast('Wavelength revealed — compare it with your measurement.', 'info');
    });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        var s = S.fringes;
        if (!s.scan && s.running) s.scan = { y: -s.zoom };
        if (!s.scan) return false;
        s.scan.y += (2 * s.zoom / 5) * dt;         // full sweep in ~5 s
        if (s.pts.length === 0 || Math.abs(s.scan.y - s.pts[s.pts.length - 1].x) >= 0.3) {
          s.pts.push({ x: s.scan.y, y: P.intensityAtY(s.scan.y / 1000, s.L, s.d * 1e-3, s.lam * 1e-9, 1) });
        }
        if (s.scan.y >= s.zoom) {
          s.pts.push({ x: s.zoom, y: P.intensityAtY(s.zoom / 1000, s.L, s.d * 1e-3, s.lam * 1e-9, 1) });
          return false;
        }
        return true;
      },
      draw: drawFringes,
      onDone: function () { S.fringes.running = false; btns.set('done'); drawFringes(); }
    });
    btns = K.runButtons({
      onRun: function () {
        var s = S.fringes;
        if (s.scan && s.scan.y >= s.zoom) restartScan();
        if (!s.scan) s.scan = { y: -s.zoom };
        s.running = true; loop.start(); btns.set('running');
      },
      onPause: function () {
        var s = S.fringes;
        if (s.running) { s.running = false; loop.stop(); }
        else { s.running = true; loop.start(); }
        btns.set(s.running ? 'running' : 'paused'); drawFringes();
      },
      onReset: function () { restartScan(); btns.set('idle'); drawFringes(); }
    });

    bindCaliperDrag();

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var s = S.fringes;
        s.revealed = true;                 // checking the answer ends the hiding game
        updateFringes();
        return {
          actual: s.lam, unit: 'nm', digits: 0,
          note: 'λ = Δy·d/L. Set both calipers on bright-fringe centres, read the span and the fringe count, work out Δy = span/(fringes − 1), then λ = Δy·d/L with d = ' +
            U.fmt(s.d, 2) + ' mm and L = ' + U.fmt(s.L, 2) + ' m. The screen now shows the true colour and fringe orders.'
        };
      }
    });
    quizFringes();
    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('resize', drawFringes);
    updateFringes();
  }

  function restartScan() {
    var s = S.fringes;
    s.pts = [];
    s.scan = null;
    if (loop) loop.stop();
    s.running = false;
    if (btns) btns.set('idle');
  }

  function brightsBetween(a, b, dy) {
    var out = [], m;
    var lo = Math.min(a, b), hi = Math.max(a, b);
    var mMax = Math.ceil(Math.abs(hi) / dy) + 2;
    for (m = -mMax; m <= mMax; m++) {
      var ym = m * dy;
      if (ym > lo && ym <= hi) out.push(ym);
    }
    return out;
  }

  function fringesMeasure() {
    var s = S.fringes;
    var dy = P.fringeSpacing(s.lam * 1e-9, s.L, s.d * 1e-3) * 1000;
    var brights = brightsBetween(s.calA, s.calB, dy);
    var span = Math.abs(s.calB - s.calA);
    var n = brights.length;
    var dym = n >= 2 ? span / (n - 1) : null;
    return { dy: dy, brights: brights, span: span, n: n, dym: dym };
  }

  function refreshFringeGraph() {
    var s = S.fringes;
    if (!graph) return;
    var series = [];
    if (s.pts.length >= 2) series.push({ points: s.pts, color: C.coral, label: 'photodetector scan' });
    if (s.revealed) {
      var prof = P.screenProfile(s.L, s.d * 1e-3, s.lam * 1e-9, s.zoom / 1000, 260, 1);
      series.push({ points: prof.map(function (p) { return { x: p.y * 1000, y: p.I }; }),
        color: C.blue, dashed: true, label: 'I = I₀ cos²(πd sinθ/λ)' });
    }
    if (series.length) {
      graph.setSeries(series, { xLabel: 'Position on screen y (mm)', yLabel: 'I / I₀' });
      if (s.revealed) graph.setMarker(fringesMeasure().dy, 1, C.ink); else graph.clearMarker();
      graph.draw();
    }
  }

  function updateFringes() {
    var s = S.fringes;
    var M = fringesMeasure();
    var pd = P.pathDifferenceAtY(s.calA / 1000, s.L, s.d * 1e-3);
    if (G['m-ca']) {
      G['m-ca'].innerHTML = U.fmt(s.calA, 2) + ' <span class="unit">mm</span>';
      G['m-cb'].innerHTML = U.fmt(s.calB, 2) + ' <span class="unit">mm</span>';
      G['m-span'].innerHTML = U.fmt(M.span, 2) + ' <span class="unit">mm</span>';
      G['m-count'].innerHTML = M.n + ' <span class="unit">(' + Math.max(0, M.n - 1) + ' spacings)</span>';
      G['m-dym'].innerHTML = M.dym != null ? U.fmt(M.dym, 2) + ' <span class="unit">mm</span>' : '—';
      G['m-pd'].innerHTML = U.fmt(pd * 1e6, 3) + ' <span class="unit">µm</span>';
      if (s.revealed) {
        var ratio = P.fringeOrderAtY(s.calA / 1000, s.L, s.d * 1e-3, s.lam * 1e-9);
        var nearInt = Math.abs(ratio - Math.round(ratio)), nearHalf = Math.abs(ratio - Math.floor(ratio) - 0.5);
        G['m-verdict'].innerHTML = (nearInt < 0.02 ? 'bright fringe (m = ' + Math.round(ratio) + ')' :
          nearHalf < 0.02 ? 'dark fringe' : 'in between');
        G['m-lamx'].innerHTML = M.dym != null ? U.fmt(P.wavelengthFromSpacing(M.dym / 1000, s.L, s.d * 1e-3) * 1e9, 0) + ' <span class="unit">nm</span>' : '—';
        G['m-lamt'].innerHTML = U.fmt(s.lam, 0) + ' <span class="unit">nm</span>';
      } else {
        G['m-verdict'].innerHTML = '<span class="muted">hidden with λ</span>';
        G['m-lamx'].innerHTML = '<span class="muted">measure first</span>';
        G['m-lamt'].innerHTML = '<span class="muted">hidden</span>';
      }
    }
    refreshFringeGraph();
    drawFringes();
  }

  function drawFringes() {
    var s = S.fringes;
    var cv = G['sim-canvas'];
    if (!cv) return;
    var M = fringesMeasure();
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var x0 = 46, x1 = W - 46;
    var stripY0 = 40, stripY1 = Math.round(H * 0.60);
    var pxmm = (x1 - x0) / (2 * s.zoom);
    var X = function (ymm) { return (x0 + x1) / 2 + ymm * pxmm; };

    ctx.fillStyle = C.soft; ctx.font = '600 11px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Magnified screen — photographed in black and white (intensity only, colour hidden)', x0, 22);

    // caliper span highlight
    var cxa = X(Math.min(s.calA, s.calB)), cxb = X(Math.max(s.calA, s.calB));
    ctx.fillStyle = 'rgba(255,107,80,.10)';
    ctx.fillRect(cxa, stripY0, cxb - cxa, stripY1 - stripY0);

    // fringe columns
    for (var px = Math.ceil(x0); px <= x1; px++) {
      var ymm = (px - (x0 + x1) / 2) / pxmm;
      var I = P.intensityAtY(ymm / 1000, s.L, s.d * 1e-3, s.lam * 1e-9, 1);
      ctx.fillStyle = fringeColor(s.lam, I, !s.revealed);
      ctx.fillRect(px, stripY0, 1.02, stripY1 - stripY0);
    }
    ctx.strokeStyle = C.axis; ctx.lineWidth = 1;
    ctx.strokeRect(x0, stripY0, x1 - x0, stripY1 - stripY0);

    // bright-centre ticks + (after reveal) order labels
    M.brights.forEach(function (ym) {
      var bx = X(ym);
      ctx.strokeStyle = C.mint; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(bx, stripY1 + 2); ctx.lineTo(bx, stripY1 + 9); ctx.stroke();
      if (s.revealed) {
        var m = Math.round(ym / M.dy);
        ctx.fillStyle = C.mint; ctx.font = '10px ui-monospace, monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText('m=' + m, bx, stripY1 + 12);
        ctx.textBaseline = 'alphabetic';
      }
    });

    // calipers A and B
    [['A', s.calA], ['B', s.calB]].forEach(function (c) {
      var px = X(c[1]);
      ctx.strokeStyle = C.coralDeep; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(px, stripY0 - 18); ctx.lineTo(px, stripY1 + 2); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = C.coralDeep; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(px, stripY0 - 22, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = C.coralDeep; ctx.font = '700 11px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(c[0], px, stripY0 - 21);
      ctx.textBaseline = 'alphabetic';
    });

    // scanning photodetector
    if (s.scan) {
      var sx = X(U.clamp(s.scan.y, -s.zoom, s.zoom));
      ctx.strokeStyle = C.ink; ctx.lineWidth = 1.4; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(sx, stripY0 - 6); ctx.lineTo(sx, stripY1 + 6); ctx.stroke();
      ctx.setLineDash([]);
      var Ihere = P.intensityAtY(U.clamp(s.scan.y, -s.zoom, s.zoom) / 1000, s.L, s.d * 1e-3, s.lam * 1e-9, 1);
      ctx.fillStyle = C.ink; ctx.font = '600 10.5px ui-monospace, monospace';
      ctx.textAlign = sx > (x0 + x1) / 2 ? 'right' : 'left';
      ctx.fillText('scanning: I = ' + U.fmt(Ihere, 2), sx + (sx > (x0 + x1) / 2 ? -6 : 6), stripY0 + 16);
    }

    mmRuler(ctx, x0, x1, stripY1 + (s.revealed ? 34 : 26), s.zoom, 'mm');

    // path-difference note under ruler
    ctx.fillStyle = C.soft; ctx.font = '10.5px ui-monospace, monospace';
    ctx.textAlign = 'left';
    var pdNote = 'path difference at A: Δr = d·sinθ = ' +
      U.fmt(P.pathDifferenceAtY(s.calA / 1000, s.L, s.d * 1e-3) * 1e9, 0) + ' nm';
    ctx.fillText(pdNote, x0, H - 10);

    refreshFringeGraph();

    if (G['sim-badge']) {
      G['sim-badge'].textContent = 'Mystery λ' + (s.revealed ? ' revealed: ' + U.fmt(s.lam, 0) + ' nm' : ' hidden — measure it') +
        ' · d = ' + U.fmt(s.d, 2) + ' mm · L = ' + U.fmt(s.L, 2) + ' m' +
        (s.scan ? (s.running ? ' · scanning…' : ' · scan paused') : ' · scan ready');
    }
  }

  function bindCaliperDrag() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    cv.style.touchAction = 'none';
    function toMM(e) {
      var rect = cv.getBoundingClientRect();
      var x0 = 46, x1 = rect.width - 46;
      var pxmm = (x1 - x0) / (2 * S.fringes.zoom);
      return U.clamp((e.clientX - rect.left - (x0 + x1) / 2) / pxmm, -S.fringes.zoom, S.fringes.zoom);
    }
    cv.addEventListener('pointerdown', function (e) {
      var rect = cv.getBoundingClientRect();
      var px = e.clientX - rect.left;
      var x0 = 46, x1 = rect.width - 46;
      var pxmm = (x1 - x0) / (2 * S.fringes.zoom);
      var xa = (x0 + x1) / 2 + S.fringes.calA * pxmm;
      var xb = (x0 + x1) / 2 + S.fringes.calB * pxmm;
      if (Math.abs(px - xa) < 16) drag = 'A';
      else if (Math.abs(px - xb) < 16) drag = 'B';
      else { drag = Math.abs(px - xa) < Math.abs(px - xb) ? 'A' : 'B'; }
      if (drag === 'A') S.fringes.calA = toMM(e); else S.fringes.calB = toMM(e);
      cv.setPointerCapture(e.pointerId);
      e.preventDefault();
      updateFringes();
    });
    cv.addEventListener('pointermove', function (e) {
      if (!drag) return;
      if (drag === 'A') S.fringes.calA = toMM(e); else S.fringes.calB = toMM(e);
      updateFringes();
    });
    function up() { drag = null; }
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
  }

  function quizFringes() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Fringes and path difference — check your understanding',
      questions: [
        {
          q: 'A point on the screen sits where the path difference from the two slits is exactly 2.5λ. That point is',
          options: ['a bright fringe of order m = 2.5', 'a dark fringe, halfway between the m = 2 and m = 3 bright fringes', 'the central maximum', 'impossible — path differences never exceed 2λ'],
          answer: 1,
          explain: 'Half-integer path differences give cancellation: d sin θ = (2 + ½)λ is the dark fringe between orders 2 and 3. Integers give bright fringes; half-integers give dark ones.'
        },
        {
          q: 'You measure 10 fringe spacings spanning 55.0 mm, with d = 0.20 mm and L = 2.00 m. The wavelength is about',
          options: ['550 nm', '275 nm', '5.5 µm', '55 nm'],
          answer: 0,
          explain: 'Δy = 55.0/10 = 5.50 mm, then λ = Δy·d/L = (5.50 × 10⁻³ × 2.0 × 10⁻⁴)/2.00 = 5.5 × 10⁻⁷ m = 550 nm. Spanning many fringes divides your ruler error by ten — the same trick this lab’s calipers use.'
        },
        {
          q: 'One slit of the pair is covered. What remains on the screen?',
          options: ['Complete darkness', 'The same fringes at half brightness', 'A broad single-slit diffraction pattern with no fine fringes', 'A single bright line at the centre only'],
          answer: 2,
          explain: 'Fringes need two coherent sources. What survives is the diffraction pattern of the one open slit — a broad central maximum with weak side bands, the subject of the Diffraction Lab.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }
})(window.NERDLYY = window.NERDLYY || {});
