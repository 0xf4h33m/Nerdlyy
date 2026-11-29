/* Nerdlyy — Diffraction Lab: single slit and diffraction grating in one
   workbench. Mode select switches physics and controls; the top canvas is
   the angular intensity profile I(θ) with minima / order markers and the
   central-maximum width bracket, the strip below is the pattern on a screen
   at distance L. All physics lives in js/physics/diffraction.js (pure). */
(function (N) {
  'use strict';
  var U = N.utils, K = N.labkit, P = N.physics.diffraction;
  var LAB = 'diffraction';

  var C = {
    ink: '#172747', body: '#2B3B5C', coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#5B8DEF', mint: '#1E9E7B', soft: '#3E4F6D', gray: '#4A5A75',
    grid: 'rgba(23,39,71,.10)', axis: '#B9C4D6'
  };

  var S = { mode: 'single', lam: 550, a: 10, L: 2, lines: 500, N: 10, scan: null, running: false };
  var G = {}, loop, btns, graph;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'graph-canvas', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result', 'mode', 'grp-single', 'grp-grating',
     'kv-single', 'kv-grating', 'm-theta1', 'm-sin1', 'm-wrad', 'm-wlin', 'm-theta2',
     'm-d', 'm-gtheta1', 'm-orders', 'm-peak', 'm-sharp'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (G['mode']) G['mode'].addEventListener('change', function () {
      S.mode = G['mode'].value;
      applyMode();
      update();
    });

    K.bindSlider('lam', function (v) { S.lam = v; update(); }, function (v) { return U.fmt(v, 0) + ' nm'; });
    K.bindSlider('a', function (v) { S.a = v; update(); }, function (v) { return U.fmt(v, 1) + ' µm'; });
    K.bindSlider('L', function (v) { S.L = v; update(); }, function (v) { return U.fmt(v, 2) + ' m'; });
    K.bindSlider('lines', function (v) { S.lines = v; update(); }, function (v) { return U.fmt(v, 0) + ' lines/mm'; });
    K.bindSlider('N', function (v) { S.N = v; update(); }, function (v) { return U.fmt(v, 0) + ' slits'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        if (S.scan == null) return false;
        S.scan += 60 * dt;                       // 60 deg/s sweep, ~3 s for the full arc
        if (S.scan >= 90) { S.scan = 90; return false; }
        return true;
      },
      draw: draw,
      onDone: function () { S.running = false; btns.set('done'); draw(); }
    });
    btns = K.runButtons({
      onRun: function () { S.scan = -90; S.running = true; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else { S.running = true; loop.start(); }
        btns.set(S.running ? 'running' : 'paused'); draw();
      },
      onReset: function () { loop.stop(); S.running = false; S.scan = null; btns.set('idle'); draw(); }
    });

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var lamM = S.lam * 1e-9;
        if (S.mode === 'grating') {
          var dM = (1000 / S.lines) * 1e-6;
          var t1 = P.gratingOrderAngle(1, lamM, dM);
          return {
            actual: t1 ? t1 * 180 / Math.PI : 0, unit: '°', digits: 2,
            note: 'Grating orders: d sin θ = mλ, so sin θ₁ = λ/d = ' + U.fmt(S.lam, 0) + ' nm / ' +
              U.fmt(1000 / S.lines, 2) + ' µm. (With 550 nm and 500 lines/mm: sin θ₁ = 0.275, θ₁ ≈ 16°.)'
          };
        }
        var aM = S.a * 1e-6;
        var t = P.minimaAngle(1, lamM, aM);
        return {
          actual: t ? t * 180 / Math.PI : 0, unit: '°', digits: 2,
          note: 'Minima: a sin θ = mλ, so sin θ₁ = λ/a = ' + U.fmt(S.lam, 0) + ' nm / ' + U.fmt(S.a, 1) +
            ' µm. (With the recommended 550 nm and 10 µm: sin θ₁ = 0.055, θ₁ = 3.15°.)'
        };
      }
    });
    quiz();
    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { if (loop) loop.stop(); if (graph) graph.destroy(); });
    window.addEventListener('resize', draw);
    applyMode();
    update();
  });

  function applyMode() {
    if (G['grp-single']) G['grp-single'].style.display = (S.mode === 'single') ? '' : 'none';
    if (G['grp-grating']) G['grp-grating'].style.display = (S.mode === 'grating') ? '' : 'none';
    if (G['kv-single']) G['kv-single'].style.display = (S.mode === 'single') ? '' : 'none';
    if (G['kv-grating']) G['kv-grating'].style.display = (S.mode === 'grating') ? '' : 'none';
    var mv = document.getElementById('mode-val');
    if (mv) mv.textContent = (S.mode === 'single') ? 'single slit' : 'grating';
    var gn = document.getElementById('graph-note');
    if (gn) gn.textContent = (S.mode === 'single') ? 'central width vs slit width' : 'order angles vs order';
  }

  function intensityAt(sinT) {
    var lamM = S.lam * 1e-9;
    if (S.mode === 'grating') return P.gratingIntensity(sinT, lamM, (1000 / S.lines) * 1e-6, S.N, 1);
    return P.singleSlitIntensity(sinT, lamM, S.a * 1e-6, 1);
  }

  /** Approximate RGB for a visible wavelength — presentation only. */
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

  function update() {
    var lamM = S.lam * 1e-9;
    if (S.mode === 'single') {
      var aM = S.a * 1e-6;
      var t1 = P.minimaAngle(1, lamM, aM), t2 = P.minimaAngle(2, lamM, aM);
      var wRad = P.centralWidthRad(lamM, aM);
      if (G['m-theta1']) {
        G['m-theta1'].innerHTML = t1 ? U.fmt(t1 * 180 / Math.PI, 2) + ' <span class="unit">°</span>' : 'none (a &lt; λ)';
        G['m-sin1'].innerHTML = t1 ? U.fmt(Math.sin(t1), 4) : '—';
        G['m-wrad'].innerHTML = U.fmt(wRad, 4) + ' <span class="unit">rad</span> = ' + U.fmt(wRad * 180 / Math.PI, 2) + ' <span class="unit">°</span>';
        G['m-wlin'].innerHTML = U.fmt(P.centralWidthOnScreen(lamM, aM, S.L) * 100, 1) + ' <span class="unit">cm</span>';
        G['m-theta2'].innerHTML = t2 ? U.fmt(t2 * 180 / Math.PI, 2) + ' <span class="unit">°</span>' : 'none';
      }
      if (graph) {
        var pts = [];
        for (var a = 2; a <= 50; a += 0.5) pts.push({ x: a, y: P.centralWidthOnScreen(lamM, a * 1e-6, S.L) * 1000 });
        graph.setSeries([{ points: pts, color: C.coral, label: '2λL/a' }],
          { xLabel: 'Slit width a (µm)', yLabel: 'Central width on screen (mm)' });
        graph.setMarker(S.a, P.centralWidthOnScreen(lamM, S.a * 1e-6, S.L) * 1000, C.ink);
        graph.draw();
      }
    } else {
      var dM = (1000 / S.lines) * 1e-6;
      var g1 = P.gratingOrderAngle(1, lamM, dM);
      var nOrd = P.gratingOrdersVisible(lamM, dM);
      if (G['m-d']) {
        G['m-d'].innerHTML = U.fmt(dM * 1e6, 2) + ' <span class="unit">µm</span>';
        G['m-gtheta1'].innerHTML = g1 ? U.fmt(g1 * 180 / Math.PI, 2) + ' <span class="unit">°</span>' : '—';
        G['m-orders'].innerHTML = String(nOrd);
        G['m-peak'].innerHTML = '×' + (S.N * S.N);
        G['m-sharp'].innerHTML = 'width ∝ 1/N (N = ' + S.N + ')';
      }
      if (graph) {
        var opts = [];
        for (var m = 1; m <= nOrd; m++) {
          var tm = P.gratingOrderAngle(m, lamM, dM);
          if (tm) opts.push({ x: m, y: tm * 180 / Math.PI });
        }
        if (opts.length >= 1) {
          graph.setSeries([{ points: [{ x: 0, y: 0 }].concat(opts), color: C.coral, label: 'θm vs order m' }],
            { xLabel: 'Order m', yLabel: 'Angle θm (°)' });
          graph.setMarker(1, opts[0].y, C.ink);
          graph.draw();
        }
      }
    }
    draw();
  }

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var lamM = S.lam * 1e-9;

    /* ---------- angular intensity profile I(θ), θ from -90 to +90 ---------- */
    var xL = 46, xR = W - 14, yT = 16, yB = Math.round(H * 0.56);
    var TX = function (deg) { return xL + (deg + 90) / 180 * (xR - xL); };
    var TY = function (I) { return yB - I * (yB - yT - 6); };

    // grid + ticks
    ctx.font = '10px ui-monospace, monospace';
    ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
    ctx.fillStyle = C.soft; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (var dg = -90; dg <= 90; dg += 30) {
      var gx = TX(dg);
      ctx.beginPath(); ctx.moveTo(gx, yT); ctx.lineTo(gx, yB); ctx.stroke();
      ctx.fillText(String(dg) + '°', gx, yB + 5);
    }
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    [0, 0.5, 1].forEach(function (iv) {
      var gy = TY(iv);
      ctx.beginPath(); ctx.moveTo(xL, gy); ctx.lineTo(xR, gy); ctx.stroke();
      ctx.fillText(U.fmt(iv, 1), xL - 5, gy);
    });
    // axes
    ctx.strokeStyle = C.axis; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(xL, yT); ctx.lineTo(xL, yB); ctx.lineTo(xR, yB); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(TX(0), yT); ctx.lineTo(TX(0), yB); ctx.stroke();
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('I / I₀', xL + 6, yT + 10);
    ctx.textAlign = 'right';
    ctx.fillText('angle θ from forward direction', xR - 4, yB - 8);

    // markers: single-slit minima or grating orders
    var markerDegs = [];
    if (S.mode === 'single') {
      for (var mm = 1; mm <= 4; mm++) {
        var tm = P.minimaAngle(mm, lamM, S.a * 1e-6);
        if (!tm) break;
        markerDegs.push({ deg: tm * 180 / Math.PI, label: 'm=' + mm, mint: true });
        markerDegs.push({ deg: -tm * 180 / Math.PI, label: '', mint: true });
      }
    } else {
      var dM = (1000 / S.lines) * 1e-6;
      var nOrd = P.gratingOrdersVisible(lamM, dM);
      for (var mo = 1; mo <= nOrd; mo++) {
        var to = P.gratingOrderAngle(mo, lamM, dM);
        if (!to) break;
        markerDegs.push({ deg: to * 180 / Math.PI, label: 'm=' + mo, mint: false });
        markerDegs.push({ deg: -to * 180 / Math.PI, label: '', mint: false });
      }
    }
    markerDegs.forEach(function (mk) {
      var mx = TX(mk.deg);
      if (mx < xL + 2 || mx > xR - 2) return;
      ctx.strokeStyle = mk.mint ? 'rgba(30,158,123,.55)' : 'rgba(255,107,80,.55)';
      ctx.lineWidth = 1.2; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(mx, yT + 14); ctx.lineTo(mx, yB); ctx.stroke();
      ctx.setLineDash([]);
      if (mk.label) {
        ctx.fillStyle = mk.mint ? C.mint : C.coralDeep;
        ctx.font = '10px ui-monospace, monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText(mk.label, mx, yT + 2);
        ctx.textBaseline = 'alphabetic';
      }
    });

    // the intensity curve (faint full curve + bold sweep overlay)
    function drawCurve(fromDeg, toDeg, widthPx, color) {
      ctx.strokeStyle = color; ctx.lineWidth = widthPx;
      ctx.beginPath();
      var steps = Math.max(2, Math.round((xR - xL) * (toDeg - fromDeg) / 180));
      for (var i = 0; i <= steps; i++) {
        var d = fromDeg + (toDeg - fromDeg) * i / steps;
        var I = intensityAt(Math.sin(d * Math.PI / 180));
        var px = TX(d), py = TY(I);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    drawCurve(-90, 90, 1.4, 'rgba(23,39,71,.38)');
    if (S.scan != null) {
      drawCurve(-90, S.scan, 2.6, C.coral);
      var scanI = intensityAt(Math.sin(S.scan * Math.PI / 180));
      ctx.fillStyle = C.coral;
      ctx.beginPath(); ctx.arc(TX(S.scan), TY(scanI), 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.6; ctx.stroke();
    }

    // central-maximum width bracket (single slit)
    if (S.mode === 'single') {
      var t1 = P.minimaAngle(1, lamM, S.a * 1e-6);
      if (t1) {
        var deg1 = t1 * 180 / Math.PI;
        var by = yB + 26;
        ctx.strokeStyle = C.coralDeep; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(TX(-deg1), by); ctx.lineTo(TX(deg1), by); ctx.stroke();
        [TX(-deg1), TX(deg1)].forEach(function (x) {
          ctx.beginPath(); ctx.moveTo(x, by - 4); ctx.lineTo(x, by + 4); ctx.stroke();
        });
        ctx.fillStyle = C.coralDeep; ctx.font = '600 10.5px ui-monospace, monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText('central maximum: 2λ/a = ' + U.fmt(P.centralWidthRad(lamM, S.a * 1e-6) * 180 / Math.PI, 2) + '°',
          TX(0), by + 7);
        ctx.textBaseline = 'alphabetic';
      }
    }

    /* ---------- pattern on a screen at distance L ---------- */
    var sy0 = Math.round(H * 0.68), sy1 = Math.round(H * 0.84);
    var yWin;   // metres shown either side of the centre
    if (S.mode === 'single') {
      yWin = Math.max(0.02, 1.6 * S.lam * 1e-9 * S.L / (S.a * 1e-6));
    } else {
      var dM2 = (1000 / S.lines) * 1e-6;
      var tHi = P.gratingOrderAngle(P.gratingOrdersVisible(lamM, dM2), lamM, dM2);
      yWin = Math.max(0.05, 1.25 * (tHi ? S.L * Math.tan(tHi) : 0.1));
    }
    var sx0 = 46, sx1 = W - 14;
    var rgb = waveRGB(S.lam);
    for (var px2 = Math.ceil(sx0); px2 <= sx1; px2++) {
      var ym = (px2 - (sx0 + sx1) / 2) / (sx1 - sx0) * 2 * yWin;
      var th = Math.atan(ym / S.L);
      var Iv = intensityAt(Math.sin(th));
      var rr = Math.round(255 - Iv * (255 - rgb[0]));
      var gg = Math.round(255 - Iv * (255 - rgb[1]));
      var bb = Math.round(255 - Iv * (255 - rgb[2]));
      ctx.fillStyle = 'rgb(' + rr + ',' + gg + ',' + bb + ')';
      ctx.fillRect(px2, sy0, 1.02, sy1 - sy0);
    }
    ctx.strokeStyle = C.axis; ctx.lineWidth = 1;
    ctx.strokeRect(sx0, sy0, sx1 - sx0, sy1 - sy0);

    // screen ruler + order ticks
    var unit = yWin >= 0.5 ? 'm' : 'cm';
    var tickM = yWin >= 0.5 ? (yWin > 1.5 ? 0.5 : 0.2) : (yWin > 0.08 ? 0.02 : 0.01);
    var ry = sy1 + 16;
    ctx.strokeStyle = C.gray; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(sx0, ry); ctx.lineTo(sx1, ry); ctx.stroke();
    ctx.fillStyle = C.soft; ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (var yv = -yWin; yv <= yWin + 1e-9; yv += tickM) {
      var tx = (sx0 + sx1) / 2 + yv / yWin * (sx1 - sx0) / 2;
      ctx.beginPath(); ctx.moveTo(tx, ry); ctx.lineTo(tx, ry + 6); ctx.stroke();
      var lbl = unit === 'm' ? U.fmt(yv, 2) : U.fmt(yv * 100, 0);
      if (Math.abs(yv) < 1e-9) lbl = '0';
      ctx.fillText(lbl, tx, ry + 9);
    }
    ctx.textBaseline = 'alphabetic';
    markerDegs.forEach(function (mk) {
      if (!mk.label) return;
      var yscr = S.L * Math.tan(mk.deg * Math.PI / 180);
      if (Math.abs(yscr) > yWin) return;
      var tx2 = (sx0 + sx1) / 2 + yscr / yWin * (sx1 - sx0) / 2;
      ctx.strokeStyle = mk.mint ? C.mint : C.coralDeep; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(tx2, sy1 + 1); ctx.lineTo(tx2, sy1 + 7); ctx.stroke();
    });
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Screen at L = ' + U.fmt(S.L, 2) + ' m (viewing ±' + (unit === 'm' ? U.fmt(yWin, 2) + ' m' : U.fmt(yWin * 100, 1) + ' cm') + ')', sx0, sy0 - 8);

    if (G['sim-badge']) {
      if (S.mode === 'single') {
        var t1b = P.minimaAngle(1, lamM, S.a * 1e-6);
        G['sim-badge'].textContent = 'Single slit · λ = ' + U.fmt(S.lam, 0) + ' nm · a = ' + U.fmt(S.a, 1) + ' µm · θ₁ = ' +
          (t1b ? U.fmt(t1b * 180 / Math.PI, 2) + '°' : 'none') +
          (S.scan != null ? (S.running ? ' · sweeping…' : ' · sweep paused at ' + U.fmt(S.scan, 0) + '°') : '');
      } else {
        G['sim-badge'].textContent = 'Grating · ' + U.fmt(S.lines, 0) + ' lines/mm (d = ' + U.fmt(1000 / S.lines, 2) +
          ' µm) · N = ' + S.N + ' · orders per side: ' + P.gratingOrdersVisible(lamM, (1000 / S.lines) * 1e-6) +
          (S.scan != null ? (S.running ? ' · sweeping…' : ' · sweep paused at ' + U.fmt(S.scan, 0) + '°') : '');
      }
    }
  }

  function quiz() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Diffraction — check your understanding',
      questions: [
        {
          q: 'A single slit lit with 550 nm light has its first minimum at 3.15°. If the slit width is halved, the first minimum moves to about',
          options: ['1.6°', '3.15°', '6.3°', '12.6°'],
          answer: 2,
          explain: 'sin θ = λ/a doubles when a halves: sin θ = 0.110, θ ≈ 6.3°. The whole central band doubles its angle — narrower slit, wider spread.'
        },
        {
          q: 'A grating with d = 2 µm is lit with 550 nm light. How many orders appear on each side of the central maximum?',
          options: ['1', '2', '3', '4'],
          answer: 2,
          explain: 'Orders need sin θ = mλ/d ≤ 1, so m ≤ 2.0 µm / 0.55 µm = 3.6: m = 1, 2, 3 fit; m = 4 would need sin θ = 1.1. Check it with the orders-per-side readout.'
        },
        {
          q: 'Why does a diffraction grating spread light into sharper lines than a prism can?',
          options: ['Gratings use reflection, prisms use refraction', 'Each wavelength meets d sin θ = mλ at its own precise angle, and many slits make each order extremely narrow', 'Prisms absorb most of the light', 'Gratings polarize the light first'],
          answer: 1,
          explain: 'The grating condition sends every wavelength to a definite angle, and adding slits narrows each order as 1/N while brightening it as N² — sharpness no refracting prism can match. Watch the orders tighten as you raise N.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }
})(window.NERDLYY = window.NERDLYY || {});
