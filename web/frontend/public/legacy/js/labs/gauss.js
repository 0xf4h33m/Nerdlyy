/* Nerdlyy — Gauss's Law Lab (Chapter 9): wrap charges in adjustable closed
   surfaces (sphere, cube, blob) and count the flux Phi = q_enclosed/eps0 —
   charges inside count in full, outside charges cancel. The field-line
   picture is integrated from the real superposed field. A symmetric
   solution mode explores E(r) of a charged sphere (conductor: zero inside;
   uniform insulator: E proportional to r inside). Flux physics lives in
   js/physics/gauss.js, field tracing uses js/physics/efield.js (pure);
   this file is rendering + UI only. */
(function (N) {
  'use strict';
  var U = N.utils, K = N.labkit;
  var P = N.physics.gauss;
  var EF = N.physics.efield;
  var LAB = 'gauss';
  var EPS0 = 8.854e-12;

  var C = {
    ink: '#172747', soft: '#3E4F6D', gray: '#4A5A75',
    coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#8DB5F4', blueDeep: '#5B8DEF',
    mintDeep: '#1E9E7B', grid: 'rgba(23,39,71,.08)', axis: '#C7D0DE'
  };
  var XV = 1.1, YV = 0.68;
  var MAXQ = 4;
  var LINES_PER_CHARGE = 8;      // field lines drawn per 2 uC

  var SUP = { '-': '\u207b', '0': '\u2070', '1': '\u00b9', '2': '\u00b2', '3': '\u00b3', '4': '\u2074', '5': '\u2075', '6': '\u2076', '7': '\u2077', '8': '\u2078', '9': '\u2079' };
  function csci(v, d) {
    if (!isFinite(v)) return '\u2014';
    if (v === 0) return '0';
    d = d == null ? 2 : d;
    var neg = v < 0; v = Math.abs(v);
    var exp = Math.floor(Math.log10(v));
    var mant = v / Math.pow(10, exp);
    var es = String(exp).split('').map(function (c) { return SUP[c] || ''; }).join('');
    return (neg ? '\u2212' : '') + mant.toFixed(d) + '\u00d710' + es;
  }

  var S = {
    mode: 'flux',                 // 'flux' | 'sphere'
    shape: 'sphere',              // 'sphere' | 'cube' | 'blob'
    size: 0.35,                   // surface size, m
    charges: [{ q: 2e-6, x: 0, y: 0 }],
    lines: null,                  // cached traced lines
    // sphere mode
    Q: 1e-6, Rs: 0.1, mat: 'conductor', rg: 0.15,
    running: false, t: 0
  };
  var G = {}, loop, graph;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'sim-badge', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result'].forEach(function (id) { G[id] = document.getElementById(id); });
    init();
    K.completeButton(LAB);
    window.addEventListener('pagehide', function () { if (loop) loop.stop(); if (graph) graph.destroy(); });
  });

  function init() {
    ['run', 'pause', 'reset', 'btn-flux', 'btn-sphere',
     'btn-shape-sphere', 'btn-shape-cube', 'btn-shape-blob',
     'btn-add-pos', 'btn-add-neg', 'btn-remove',
     'm-phi', 'm-qenc', 'm-lines', 'm-census',
     'btn-conductor', 'btn-insulator',
     'm-erg', 'm-phi-rg', 'm-qenc-rg'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (G['btn-flux']) G['btn-flux'].addEventListener('click', function () {
      S.mode = 'flux';
      G['btn-flux'].className = 'btn btn-primary btn-sm';
      if (G['btn-sphere']) G['btn-sphere'].className = 'btn btn-ghost btn-sm';
      document.body.setAttribute('data-gauss-mode', 'flux');
      update();
    });
    if (G['btn-sphere']) G['btn-sphere'].addEventListener('click', function () {
      S.mode = 'sphere';
      G['btn-sphere'].className = 'btn btn-primary btn-sm';
      if (G['btn-flux']) G['btn-flux'].className = 'btn btn-ghost btn-sm';
      document.body.setAttribute('data-gauss-mode', 'sphere');
      update();
    });

    /* flux mode controls */
    [['btn-shape-sphere', 'sphere'], ['btn-shape-cube', 'cube'], ['btn-shape-blob', 'blob']].forEach(function (pair) {
      var b = G[pair[0]];
      if (b) b.addEventListener('click', function () {
        S.shape = pair[1];
        setShapeButtons();
        S.lines = null;
        update();
      });
    });
    K.bindSlider('size', function (v) { S.size = v; S.lines = null; update(); }, function (v) { return U.fmt(v * 100, 0) + ' cm'; });

    if (G['btn-add-pos']) G['btn-add-pos'].addEventListener('click', function () {
      if (S.charges.length >= MAXQ) { U.toast('Bench full \u2014 remove a charge first (max ' + MAXQ + ').', 'warn'); return; }
      S.charges.push({ q: 2e-6, x: 0.35, y: 0.22 });
      S.lines = null; update();
    });
    if (G['btn-add-neg']) G['btn-add-neg'].addEventListener('click', function () {
      if (S.charges.length >= MAXQ) { U.toast('Bench full \u2014 remove a charge first (max ' + MAXQ + ').', 'warn'); return; }
      S.charges.push({ q: -2e-6, x: -0.35, y: -0.22 });
      S.lines = null; update();
    });
    if (G['btn-remove']) G['btn-remove'].addEventListener('click', function () {
      if (!S.charges.length) return;
      S.charges.pop();
      S.lines = null; update();
    });

    /* sphere mode controls */
    K.bindSlider('Q', function (v) { S.Q = v * 1e-6; update(); }, function (v) { return U.fmt(v, 1) + ' \u00b5C'; });
    K.bindSlider('Rs', function (v) { S.Rs = v; update(); }, function (v) { return U.fmt(v * 100, 0) + ' cm'; });
    K.bindSlider('rg', function (v) { S.rg = v; update(); }, function (v) { return U.fmt(v * 100, 0) + ' cm'; });
    if (G['btn-conductor']) G['btn-conductor'].addEventListener('click', function () {
      S.mat = 'conductor';
      G['btn-conductor'].className = 'btn btn-primary btn-sm';
      if (G['btn-insulator']) G['btn-insulator'].className = 'btn btn-ghost btn-sm';
      update();
    });
    if (G['btn-insulator']) G['btn-insulator'].addEventListener('click', function () {
      S.mat = 'insulator';
      G['btn-insulator'].className = 'btn btn-primary btn-sm';
      if (G['btn-conductor']) G['btn-conductor'].className = 'btn btn-ghost btn-sm';
      update();
    });

    bindDrag();

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) { S.t += dt; return true; },
      draw: function () { draw(); }
    });
    var btns = K.runButtons({
      onRun: function () { S.running = true; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else { S.running = true; loop.start(); }
        btns.set(S.running ? 'running' : 'paused'); draw();
      },
      onReset: function () {
        loop.stop(); S.running = false; S.t = 0;
        S.shape = 'sphere'; S.size = 0.35;
        S.charges = [{ q: 2e-6, x: 0, y: 0 }];
        S.lines = null;
        S.Q = 1e-6; S.Rs = 0.1; S.mat = 'conductor'; S.rg = 0.15;
        var sl = document.getElementById('size');
        if (sl) { sl.value = 0.35; sl.dispatchEvent(new Event('input')); }
        ['Q', 'Rs', 'rg'].forEach(function (id) {
          var s2 = document.getElementById(id);
          if (s2) { s2.value = { Q: 1, Rs: 0.1, rg: 0.15 }[id]; s2.dispatchEvent(new Event('input')); }
        });
        setShapeButtons();
        if (G['btn-conductor']) G['btn-conductor'].click();
        btns.set('idle'); update();
      }
    });
    btns.set('idle');

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var surface = currentSurface();
        var phi = P.fluxThrough(S.charges, surface);
        return {
          actual: phi, unit: 'N\u00b7m\u00b2/C', digits: 2,
          note: '\u03a6 = q_enclosed/\u03b5\u2080. With exactly one +2.0 \u00b5C charge inside any of the surfaces: \u03a6 = 2\u00d710\u207b\u2076 / 8.854\u00d710\u207b\u00b9\u00b2 = 2.26\u00d710\u2075 N\u00b7m\u00b2/C \u2014 and moving the charge off-centre, or switching sphere \u2192 cube \u2192 blob, changes nothing.'
        };
      }
    });

    quiz();
    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('resize', function () { S.lines = null; draw(); });
    setShapeButtons();
    update();
  }

  function setShapeButtons() {
    [['btn-shape-sphere', 'sphere'], ['btn-shape-cube', 'cube'], ['btn-shape-blob', 'blob']].forEach(function (pair) {
      var b = G[pair[0]];
      if (b) b.className = 'btn ' + (S.shape === pair[1] ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
    });
  }

  function currentSurface() {
    if (S.shape === 'cube') return { type: 'cube', a: S.size };
    if (S.shape === 'blob') return { type: 'blob', R: S.size };
    return { type: 'sphere', R: S.size };
  }

  /* ------------------------------ update ------------------------------ */

  function update() {
    if (S.mode === 'flux') updateFlux();
    else updateSphere();
  }

  function updateFlux() {
    var surface = currentSurface();
    var qenc = P.enclosedCharge(S.charges, surface);
    var phi = P.fluxThrough(S.charges, surface);
    if (G['m-phi']) {
      G['m-phi'].innerHTML = U.sci(phi, 3) + ' <span class="unit">N\u00b7m\u00b2/C</span>';
      G['m-qenc'].innerHTML = U.sci(qenc, 2) + ' <span class="unit">C</span>';
      G['m-qenc'].parentElement.className = 'kv' + (Math.abs(qenc) > 1e-12 ? ' hl' : '');
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = S.shape + ' surface \u00b7 ' + S.charges.length + ' charge' + (S.charges.length === 1 ? '' : 's') +
        ' \u00b7 q_enc = ' + csci(qenc, 2) + ' C \u00b7 \u03a6 = ' + csci(phi, 2) + ' N\u00b7m\u00b2/C';
    }
    if (graph) {
      graph.setSeries([], { xLabel: '', yLabel: '' });
      graph.draw();
    }
    draw();
  }

  function updateSphere() {
    var er = P.sphereField(S.rg, S.Q, S.Rs, S.mat);
    // charge enclosed by a Gaussian sphere of radius rg
    var qenc = S.rg >= S.Rs ? S.Q : (S.mat === 'insulator' ? S.Q * Math.pow(S.rg / S.Rs, 3) : 0);
    var phiRg = qenc / EPS0;
    if (G['m-erg']) {
      G['m-erg'].innerHTML = U.sci(er, 3) + ' <span class="unit">N/C</span>';
      G['m-phi-rg'].innerHTML = U.sci(phiRg, 3) + ' <span class="unit">N\u00b7m\u00b2/C</span>';
      G['m-qenc-rg'].innerHTML = U.sci(qenc, 2) + ' <span class="unit">C</span>';
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = (S.mat === 'conductor' ? 'conducting' : 'uniformly charged insulating') +
        ' sphere, Q = ' + U.fmt(S.Q * 1e6, 1) + ' \u00b5C, R = ' + U.fmt(S.Rs * 100, 0) + ' cm' +
        ' \u00b7 E(' + U.fmt(S.rg * 100, 0) + ' cm) = ' + csci(er, 2) + ' N/C';
    }
    if (graph) {
      var rMax = 0.4;
      var prof = P.sphereFieldProfile(S.Q, S.Rs, S.mat, rMax, 60);
      var pts = prof.map(function (p) { return { x: p.r, y: p.e }; });
      var theory = [];
      for (var i = 1; i <= 60; i++) {
        var r = rMax * i / 60;
        theory.push({ x: r, y: S.mat === 'conductor' ? P.conductorSphereField(r, S.Q, S.Rs) : P.insulatorSphereField(r, S.Q, S.Rs) });
      }
      graph.setSeries([{ points: theory, color: '#8DB5F4', label: 'E(r)' }], { xLabel: 'distance r from centre (m)', yLabel: 'field E (N/C)' });
      graph.setMarker(S.rg, Math.max(er, 0), '#172747');
      graph.draw();
    }
    draw();
  }

  function quiz() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Gauss\u2019s law \u2014 check your understanding',
      questions: [
        {
          q: 'A closed surface encloses +2.0 \u00b5C and \u22120.5 \u00b5C, with a third charge of \u22127 \u00b5C sitting outside it. The net flux through the surface is',
          options: ['zero', 'that of +1.5 \u00b5C only', 'that of \u22125.5 \u00b5C', 'impossible to know without the shape'],
          answer: 1,
          explain: '\u03a6 = q_enclosed/\u03b5\u2080 counts ONLY the inside charges: +2.0 \u2212 0.5 = +1.5 \u00b5C. The outside charge sends lines in and out in equal numbers \u2014 watch the line census cancel it exactly.'
        },
        {
          q: 'You squash the Gaussian sphere into a lopsided blob (same charge inside). The flux',
          options: ['increases with surface area', 'decreases', 'stays exactly the same', 'becomes negative'],
          answer: 2,
          explain: 'Gauss\u2019s law ties flux to enclosed charge alone. Switch the surface between sphere, cube and blob in this lab: \u03a6 never budges while the charge stays inside.'
        },
        {
          q: 'Inside a charged CONDUCTING sphere in electrostatic equilibrium the electric field is',
          options: ['kQ/r\u00b2, falling with depth', 'zero everywhere', 'kQr/R\u00b3, growing outward', 'uniform and strong'],
          answer: 1,
          explain: 'All excess charge sits on the outer surface, so a Gaussian sphere drawn inside encloses no charge \u2014 \u03a6 = 0 and E = 0. (A uniformly charged INSULATOR keeps charge in the volume, giving E = kQr/R\u00b3 inside \u2014 toggle the material to compare.)'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }

  /* ------------------------------ drawing ------------------------------ */

  function draw() {
    if (S.mode === 'flux') drawFlux();
    else drawSphere();
  }

  function drawFlux() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    var g = geom(W, H);
    ctx.clearRect(0, 0, W, H);
    drawGrid(ctx, g);

    var surface = currentSurface();

    // traced field lines (cached until charges/surface change)
    if (!S.lines) {
      S.lines = traceLines();
    }
    var dashOff = S.running ? (S.t * 26) % 18 : 0;
    S.lines.forEach(function (ln) {
      ctx.strokeStyle = ln.q > 0 ? 'rgba(217,79,56,.55)' : 'rgba(91,141,239,.55)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([9, 9]);
      ctx.lineDashOffset = -dashOff * (ln.q > 0 ? 1 : -1);
      ctx.beginPath();
      ln.pts.forEach(function (p, i) {
        var X = g.X(p.x), Y = g.Y(p.y);
        if (i === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
      });
      ctx.stroke();
    });
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;

    // closed surface
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2.4;
    ctx.beginPath();
    if (S.shape === 'cube') {
      var h = S.size / 2;
      ctx.rect(g.X(-h), g.Y(h), 2 * h * g.s, 2 * h * g.s);
    } else if (S.shape === 'blob') {
      for (var a = 0; a <= 64; a++) {
        var th = a / 64 * 2 * Math.PI;
        var rr = S.size * P.blobRadius(th);
        var X = g.X(rr * Math.cos(th)), Y = g.Y(rr * Math.sin(th));
        if (a === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
      }
    } else {
      ctx.arc(g.X(0), g.Y(0), S.size * g.s, 0, Math.PI * 2);
    }
    ctx.stroke();

    // charges with inside/outside ring
    S.charges.forEach(function (c) {
      var inside = P.pointInside(surface, c.x, c.y);
      var px = g.X(c.x), py = g.Y(c.y);
      if (inside) {
        ctx.strokeStyle = C.mintDeep; ctx.lineWidth = 2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.arc(px, py, 20, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.fillStyle = c.q > 0 ? C.coral : C.blue;
      ctx.beginPath(); ctx.arc(px, py, 12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '700 12px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(c.q > 0 ? '+' : '\u2212', px, py + 1);
      ctx.fillStyle = inside ? C.mintDeep : C.gray;
      ctx.font = '700 10.5px ui-monospace, monospace';
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText((c.q > 0 ? '+' : '\u2212') + U.fmt(Math.abs(c.q) * 1e6, 1) + ' \u00b5C ' + (inside ? '(inside)' : '(outside)'), px + 16, py + 12);
    });

    // census readout on canvas
    if (G['m-lines']) {
      var cen = censusLines(surface);
      G['m-lines'].innerHTML = cen.nIn > 0 || cen.nOut > 0 ? 'leaving ' + cen.nOut + ' \u00b7 entering ' + cen.nIn : '\u2014 no lines cross';
      var net = cen.nOut - cen.nIn;
      G['m-census'].innerHTML = (net >= 0 ? '+' : '\u2212') + Math.abs(net) + ' <span class="unit">net lines \u00d7 0.25 \u00b5C each</span>';
    }
  }

  /** Trace field lines from every charge through the superposed field. */
  function traceLines() {
    var all = [];
    var step = 0.012;
    S.charges.forEach(function (c) {
      var n = Math.max(4, Math.round(LINES_PER_CHARGE * Math.abs(c.q) / 2e-6));
      for (var k = 0; k < n; k++) {
        var th = k / n * 2 * Math.PI + 0.13;
        var x = c.x + 0.02 * Math.cos(th), y = c.y + 0.02 * Math.sin(th);
        var dir = c.q > 0 ? 1 : -1;    // follow +E out of +, -E into -
        var pts = [{ x: x, y: y }];
        for (var i = 0; i < 600; i++) {
          var e = EF.fieldAt(S.charges, x, y);
          var m = Math.hypot(e.x, e.y);
          if (!(m > 1)) break;
          // midpoint (RK2) step
          var hx = x + dir * e.x / m * step / 2, hy = y + dir * e.y / m * step / 2;
          var e2 = EF.fieldAt(S.charges, hx, hy);
          var m2 = Math.hypot(e2.x, e2.y);
          if (!(m2 > 1)) break;
          x += dir * e2.x / m2 * step;
          y += dir * e2.y / m2 * step;
          pts.push({ x: x, y: y });
          if (Math.abs(x) > XV + 0.05 || Math.abs(y) > YV + 0.05) break;
          var hit = S.charges.some(function (o) { return Math.hypot(x - o.x, y - o.y) < 0.02; });
          if (hit) break;
        }
        all.push({ q: c.q, pts: pts });
      }
    });
    return all;
  }

  /** Count traced lines crossing the closed surface (out minus in). */
  function censusLines(surface) {
    var nOut = 0, nIn = 0;
    S.lines.forEach(function (ln) {
      var inside = P.pointInside(surface, ln.pts[0].x, ln.pts[0].y);
      for (var i = 1; i < ln.pts.length; i++) {
        var now = P.pointInside(surface, ln.pts[i].x, ln.pts[i].y);
        if (now !== inside) {
          if (now) nIn++; else nOut++;
          inside = now;
        }
      }
    });
    return { nOut: nOut, nIn: nIn };
  }

  function drawSphere() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    var g = geom(W, H);
    ctx.clearRect(0, 0, W, H);
    drawGrid(ctx, g);

    var cx = g.X(0), cy = g.Y(0);
    var Rpx = S.Rs * g.s;

    // the charged sphere
    ctx.fillStyle = S.mat === 'conductor' ? 'rgba(141,184,244,.30)' : 'rgba(157,217,199,.30)';
    ctx.beginPath(); ctx.arc(cx, cy, Rpx, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = S.mat === 'conductor' ? C.blueDeep : C.mintDeep;
    ctx.lineWidth = 2.6; ctx.stroke();

    // charge symbols: on the surface (conductor) or filling volume (insulator)
    var nSym = 10;
    ctx.font = '700 13px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (var i = 0; i < nSym; i++) {
      var a = i / nSym * 2 * Math.PI;
      var jig = S.running ? Math.sin(S.t * 3 + i) * 0.03 : 0;
      var sx, sy;
      if (S.mat === 'conductor') {
        sx = cx + Math.cos(a + jig) * (Rpx - 9);
        sy = cy + Math.sin(a + jig) * (Rpx - 9);
      } else {
        var rr = Rpx * 0.62;
        sx = cx + Math.cos(a + jig) * rr * (i % 3 + 1) / 3;
        sy = cy + Math.sin(a + jig) * rr * (i % 3 + 1) / 3;
      }
      ctx.fillStyle = C.coralDeep;
      ctx.fillText('+', sx, sy);
    }
    ctx.fillStyle = C.soft; ctx.font = '600 11px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText((S.mat === 'conductor' ? 'conductor: charge on the surface' : 'insulator: charge through the volume'), cx, cy + Rpx + 10);
    ctx.fillText('Q = ' + U.fmt(S.Q * 1e6, 1) + ' \u00b5C, R = ' + U.fmt(S.Rs * 100, 0) + ' cm', cx, cy + Rpx + 26);

    // Gaussian sphere at rg (draggable edge handle)
    var rgpx = S.rg * g.s;
    ctx.strokeStyle = 'rgba(217,79,56,.85)'; ctx.lineWidth = 1.8;
    ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.arc(cx, cy, rgpx, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#D94F38'; ctx.font = '600 10.5px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    ctx.fillText('Gaussian sphere r = ' + U.fmt(S.rg * 100, 0) + ' cm (drag the handle)', cx + 6, cy - rgpx - 4);

    // E arrow on the Gaussian surface
    var er = P.sphereField(S.rg, S.Q, S.Rs, S.mat);
    if (er > 0) {
      var len = 16 + 46 * U.clamp(Math.log10(er) / 7, 0, 1);
      ctx.strokeStyle = C.ink; ctx.fillStyle = C.ink; ctx.lineWidth = 2.6;
      lineArrow(ctx, cx + rgpx, cy, len, 0);
      ctx.font = '700 11.5px ui-monospace, monospace';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('E = ' + csci(er, 2) + ' N/C', cx + rgpx + len + 8, cy);
    } else {
      ctx.fillStyle = C.mintDeep; ctx.font = '700 11.5px ui-monospace, monospace';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('E = 0 inside the conductor', cx + rgpx + 10, cy);
    }

    // drag handle on the Gaussian circle
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#D94F38'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(cx + rgpx, cy, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  /* ------------------------------ helpers ------------------------------ */

  function geom(W, H) {
    var s = Math.min(W / (2 * XV), H / (2 * YV));
    return {
      s: s,
      X: function (x) { return W / 2 + x * s; },
      Y: function (y) { return H / 2 - y * s; },
      toWorld: function (px, py) { return { x: (px - W / 2) / s, y: (H / 2 - py) / s }; }
    };
  }

  function drawGrid(ctx, g) {
    ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
    for (var x = -1; x <= 1.001; x += 0.1) {
      ctx.beginPath(); ctx.moveTo(g.X(x), g.Y(-YV)); ctx.lineTo(g.X(x), g.Y(YV)); ctx.stroke();
    }
    for (var y = -0.6; y <= 0.601; y += 0.1) {
      ctx.beginPath(); ctx.moveTo(g.X(-XV), g.Y(y)); ctx.lineTo(g.X(XV), g.Y(y)); ctx.stroke();
    }
  }

  function lineArrow(ctx, x, y, dx, dy) {
    var L = Math.hypot(dx, dy);
    if (L < 3) return;
    var ux = dx / L, uy = dy / L;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + dx, y + dy);
    ctx.lineTo(x + dx - ux * 8 - uy * 4, y + dy - uy * 8 + ux * 4);
    ctx.lineTo(x + dx - ux * 8 + uy * 4, y + dy - uy * 8 - ux * 4);
    ctx.closePath(); ctx.fill();
  }

  /** Drag charges (flux mode) or the Gaussian handle (sphere mode). */
  function bindDrag() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    cv.style.touchAction = 'none';
    var target = null;    // {kind:'charge', index} | {kind:'gaussian'}
    cv.addEventListener('pointerdown', function (e) {
      var rect = cv.getBoundingClientRect();
      var px = e.clientX - rect.left, py = e.clientY - rect.top;
      var g = geom(rect.width || 800, rect.height || 430);
      if (S.mode === 'sphere') {
        var hx = g.X(S.rg), hy = g.Y(0);
        if (Math.hypot(hx - px, hy - py) < 22) target = { kind: 'gaussian' };
      } else {
        for (var i = S.charges.length - 1; i >= 0; i--) {
          var c = S.charges[i];
          if (Math.hypot(g.X(c.x) - px, g.Y(c.y) - py) < 22) { target = { kind: 'charge', index: i }; break; }
        }
      }
      if (target) { cv.setPointerCapture(e.pointerId); e.preventDefault(); }
    });
    cv.addEventListener('pointermove', function (e) {
      if (!target) return;
      var rect = cv.getBoundingClientRect();
      var g = geom(rect.width || 800, rect.height || 430);
      var w = g.toWorld(e.clientX - rect.left, e.clientY - rect.top);
      if (target.kind === 'gaussian') {
        var r = U.clamp(Math.hypot(w.x, w.y), 0.02, 0.4);
        S.rg = r;
        var sl = document.getElementById('rg');
        if (sl) { sl.value = r; sl.dispatchEvent(new Event('input')); }
        updateSphere();
      } else {
        w.x = U.clamp(w.x, -XV + 0.04, XV - 0.04);
        w.y = U.clamp(w.y, -YV + 0.04, YV - 0.04);
        S.charges[target.index].x = w.x;
        S.charges[target.index].y = w.y;
        S.lines = null;
        updateFlux();
      }
    });
    function up() { target = null; }
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
  }
})(window.NERDLYY = window.NERDLYY || {});
