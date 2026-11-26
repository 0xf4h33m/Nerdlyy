/* Nerdlyy — Lenz's Law Lab (Chapter 10). LOOP mode: push a magnet toward
   (or away from) a coil and watch the induced current fight you — facing
   pole labelled, front-strand current drawn, opposing-force meter live.
   RAIL mode: drop the same magnet through a copper pipe next to a free
   fall and watch eddy currents impose a terminal velocity. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.lenz, K = N.labkit;
  var LAB = 'lenz';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var C = {
    ink: '#172747', soft: '#3E4F6D', gray: '#4A5A75',
    coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#8DB5F4', blueDeep: '#5B8DEF', mintDeep: '#1E9E7B'
  };

  var A_CHAR = 0.07, R_COIL = 5, N_COIL = 100, PEAK = 2.0e-3;
  var MAG_MIN = -0.38, MAG_MAX = -0.10;
  var RAIL_H = 1.2;

  var S = {
    mode: 'loop',
    facing: 'N', t: 0, lastApproach: true,
    k: 0.7, mass: 0.05,
    rail: { t: 0, pipe: { y: 0, v: 0 }, free: { y: 0, v: 0 }, tPipe: null, tFree: null, running: false }
  };
  var G = {}, loop, graph;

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
  function sgn(v) { return v > 1e-4 ? 1 : v < -1e-4 ? -1 : 0; }

  /* magnet kinematics (loop mode): sinusoidal approach/retreat */
  function magX() { return -0.24 - 0.14 * Math.cos(2 * Math.PI * S.t / 6); }
  function magV() { return 0.14 * (2 * Math.PI / 6) * Math.sin(2 * Math.PI * S.t / 6); }

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'graph-canvas', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result',
     'm-pole', 'm-cur', 'm-flux', 'm-emf', 'm-force', 'm-aux'
    ].forEach(function (id) { G[id] = document.getElementById(id); });
    ['btn-mode-loop', 'btn-mode-rail', 'btn-flip-pole'].forEach(function (id) { G[id] = document.getElementById(id); });

    G['btn-mode-loop'].addEventListener('click', function () { setMode('loop'); });
    G['btn-mode-rail'].addEventListener('click', function () { setMode('rail'); });
    G['btn-flip-pole'].addEventListener('click', function () {
      S.facing = P.flipPole(S.facing);
      G['btn-flip-pole'].textContent = S.facing === 'N'
        ? 'Magnet faces coil with: N (coral)'
        : 'Magnet faces coil with: S (blue)';
      U.toast(S.facing === 'N'
        ? 'North pole facing the coil: the induced face will answer N while approaching.'
        : 'South pole facing the coil: the induced face will answer S while approaching.', 'info');
    });

    K.bindSlider('k', function (v) { S.k = v; }, function (v) { return U.fmt(v, 2) + ' N\u00b7s/m pipe coupling'; });
    K.bindSlider('mass', function (v) { S.mass = v; }, function (v) { return U.fmt(v * 1e3, 0) + ' g magnet'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        if (S.mode === 'loop') {
          S.t += dt;
        } else if (S.rail.running) {
          var r = S.rail;
          r.t += dt;
          if (r.tPipe == null) {
            P.stepFall(r.pipe, S.mass, 9.8, S.k, dt);
            if (r.pipe.y >= RAIL_H) { r.pipe.y = RAIL_H; r.tPipe = r.t; }
          }
          if (r.tFree == null) {
            P.stepFall(r.free, S.mass, 9.8, 0, dt);
            if (r.free.y >= RAIL_H) { r.free.y = RAIL_H; r.tFree = r.t; }
          }
          if (r.tPipe != null && r.tFree != null) return false;
        }
        update();
        return true;
      },
      draw: draw,
      onDone: function () {
        S.rail.running = false;
        btnsRef && btnsRef.set('idle');
        U.toast('Copper pipe: ' + U.fmt(S.rail.tPipe, 2) + ' s vs free fall: ' + U.fmt(S.rail.tFree, 2) +
          ' s for the same ' + U.fmt(RAIL_H, 1) + ' m \u2014 eddy currents brake the fall.', 'ok');
      }
    });
    var btnsRef;

    var btns = K.runButtons({
      onRun: function () {
        if (S.mode === 'rail') {
          S.rail = { t: 0, pipe: { y: 0, v: 0 }, free: { y: 0, v: 0 }, tPipe: null, tFree: null, running: true };
        }
        loop.start(); btns.set('running');
      },
      onPause: function () {
        if (loop.isRunning()) loop.stop(); else loop.start();
        btns.set(loop.isRunning() ? 'running' : 'paused'); draw(); update();
      },
      onReset: function () {
        loop.stop(); btns.set('idle');
        S.t = 0;
        S.rail = { t: 0, pipe: { y: 0, v: 0 }, free: { y: 0, v: 0 }, tPipe: null, tFree: null, running: false };
        S.k = 0.7; S.mass = 0.05; S.facing = 'N';
        G['btn-flip-pole'].textContent = 'Magnet faces coil with: N (coral)';
        ['k', 'mass'].forEach(function (id) {
          var sl = document.getElementById(id);
          if (sl) sl.dispatchEvent(new Event('input'));
        });
        update();
      }
    });
    btnsRef = btns;

    if (!REDUCED) btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var vt = P.terminalVelocity(S.mass, 9.8, S.k);
        return {
          actual: vt, unit: 'm/s', digits: 2,
          note: 'v\u209c = mg/k = ' + U.fmt(S.mass * 1e3, 0) + ' g \u00d7 9.8 m/s\u00b2 \u00f7 ' + U.fmt(S.k, 2) +
            ' N\u00b7s/m = ' + U.fmt(vt, 2) + ' m/s \u2014 the crawl speed in the copper pipe (rail mode).'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Lenz\u2019s law \u2014 check your understanding',
        questions: [
          {
            q: 'You push a magnet\u2019s NORTH pole toward a coil. The face of the coil nearest the magnet becomes',
            options: ['a north pole, repelling your push', 'a south pole, attracting the magnet', 'nothing until the magnet touches it', 'alternating N and S'],
            answer: 0,
            explain: 'The flux from an approaching N is growing, so the induced current makes its own field oppose the growth \u2014 the coil answers with a north face and pushes back. Pull the magnet away and the same face flips to S, chasing after it.'
          },
          {
            q: 'Lenz\u2019s law is really energy conservation because',
            options: ['the opposing force means you must do work to generate the current', 'induced currents create energy from nothing', 'the coil cools down while inducing', 'magnetic fields are always conservative'],
            answer: 0,
            explain: 'The induced current fights whatever made it, so something must push against that opposition. Your mechanical work equals exactly the electrical energy dissipated (watch the opposing-force meter while you drag). Delete the opposition and you would have a free-energy machine \u2014 nature declines.'
          },
          {
            q: 'A magnet falls far more slowly through a copper pipe than through air because',
            options: ['eddy currents induced in the copper drag against the motion', 'copper is magnetic', 'the pipe screens gravity', 'air resistance is larger in a pipe'],
            answer: 0,
            explain: 'The falling magnet\u2019s changing flux induces circulating eddy currents in the pipe wall; by Lenz\u2019s law their field brakes the fall, quickly reaching a terminal velocity v\u209c = mg/k. That same braking is used in eddy-current brakes and induction cooktops.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    window.addEventListener('resize', function () { draw(); update(); });
    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    update();
  });

  /* ---------------- mode ---------------- */

  function setMode(mode) {
    loop.stop();
    S.mode = mode;
    ['loop', 'rail'].forEach(function (m) {
      var b = G['btn-mode-' + m];
      if (b) b.className = 'btn ' + (m === mode ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
    });
    var show = mode === 'loop';
    var flip = G['btn-flip-pole']; if (flip) flip.style.display = show ? '' : 'none';
    ['row-k', 'row-mass'].forEach(function (id) {
      var el = document.getElementById(id); if (el) el.style.display = show ? 'none' : '';
    });
    if (!show) S.rail = { t: 0, pipe: { y: 0, v: 0 }, free: { y: 0, v: 0 }, tPipe: null, tFree: null, running: false };
    var runBtn = document.getElementById('run'); if (runBtn) runBtn.disabled = false;
    var pauseBtn = document.getElementById('pause'); if (pauseBtn) { pauseBtn.disabled = true; pauseBtn.innerHTML = 'Pause ' + U.icon('pause'); }
    var resetBtn = document.getElementById('reset'); if (resetBtn) resetBtn.disabled = false;
    update();
  }

  /* ---------------- readouts + graph ---------------- */

  function update() {
    if (G['m-pole']) {
      if (S.mode === 'loop') {
        var v = magV(), x = magX();
        var ap = sgn(v);
        if (ap !== 0) S.lastApproach = ap > 0;
        var approaching = S.lastApproach;
        var face = P.facingPole(approaching, S.facing);
        var dir = P.frontCurrentDir('left', face);
        var g = P.loopFluxGradient(PEAK, A_CHAR, x);
        var emf = -N_COIL * g * v;
        var I = P.inducedCurrent(emf, R_COIL);
        var F = P.dragForce(N_COIL, g, v, R_COIL);
        var trend = ap === 0 ? 'momentarily steady (v = 0)' : (approaching ? 'rising' : 'falling');
        G['m-pole'].innerHTML = face === 'N'
          ? '<span style="color:#D94F38;font-weight:700">N</span> <span class="unit">(repels while approaching)</span>'
          : '<span style="color:#5B8DEF;font-weight:700">S</span> <span class="unit">(attracts while retreating)</span>';
        G['m-cur'].innerHTML = dir + ' <span class="unit">on the front strand</span>';
        G['m-flux'].innerHTML = csci(P.loopFlux(PEAK, A_CHAR, x), 2) + ' <span class="unit">Wb \u00b7 ' + trend + '</span>';
        G['m-emf'].innerHTML = csci(emf, 2) + ' <span class="unit">V</span>';
        G['m-force'].innerHTML = csci(Math.abs(F), 2) + ' <span class="unit">N, ' + (F < 0 ? 'pushing back' : F > 0 ? 'pulling along' : 'zero') + '</span>';
        G['m-aux'].innerHTML = csci(I, 2) + ' <span class="unit">A \u00b7 ' + csci(P.dissipatedPower(N_COIL, g, v, R_COIL), 2) + ' W dissipated</span>';
        if (G['sim-badge']) {
          G['sim-badge'].textContent = approaching ? 'magnet approaching \u00b7 induced face ' + face : 'magnet retreating \u00b7 induced face ' + face;
        }
        if (graph) {
          var pts = [];
          for (var xx = MAG_MIN; xx <= 0.001; xx += 0.01) pts.push({ x: xx, y: Math.abs(P.loopFluxGradient(PEAK, A_CHAR, xx)) });
          graph.setSeries([{ points: pts, color: '#FF6B50', label: 'Coupling |d\u03a6/dx| (Wb/m)' }],
            { xLabel: 'Magnet position x (m)', yLabel: '|d\u03a6/dx| (Wb/m)' });
          graph.setMarker(x, Math.abs(g), '#172747');
          graph.draw();
        }
      } else {
        var r = S.rail;
        var vt = P.terminalVelocity(S.mass, 9.8, S.k);
        G['m-pole'].innerHTML = U.fmt(r.t, 2) + ' <span class="unit">s elapsed</span>';
        G['m-cur'].innerHTML = U.fmt(r.pipe.v, 2) + ' <span class="unit">m/s in pipe</span>';
        G['m-flux'].innerHTML = U.fmt(r.free.v, 2) + ' <span class="unit">m/s free fall</span>';
        G['m-emf'].innerHTML = U.fmt(vt, 2) + ' <span class="unit">m/s terminal (mg/k)</span>';
        G['m-force'].innerHTML = csci(Math.abs(P.eddyDrag(S.k, r.pipe.v)), 2) + ' <span class="unit">N eddy drag now</span>';
        G['m-aux'].innerHTML = 'pipe ' + (r.tPipe == null ? 'falling' : U.fmt(r.tPipe, 2) + ' s') +
          ' \u00b7 air ' + (r.tFree == null ? 'falling' : U.fmt(r.tFree, 2) + ' s') + ' <span class="unit">for ' + U.fmt(RAIL_H, 1) + ' m</span>';
        if (G['sim-badge']) {
          G['sim-badge'].textContent = 'copper pipe vs free fall \u00b7 v\u209c = ' + U.fmt(vt, 2) + ' m/s';
        }
        if (graph) {
          var tau = S.mass / S.k;
          var pp = [], tEnd = Math.max(2.5, (r.tPipe == null ? r.t + 0.5 : r.tPipe + 0.2));
          for (var t = 0; t <= tEnd; t += tEnd / 60) pp.push({ x: t, y: vt * (1 - Math.exp(-t / tau)) });
          var tFree = Math.sqrt(2 * RAIL_H / 9.8);
          var fp = [];
          for (var t2 = 0; t2 <= tFree; t2 += tFree / 24) fp.push({ x: t2, y: P.freeFallVelocity(0, 9.8, t2) });
          graph.setSeries([
            { points: pp, color: '#5B8DEF', label: 'in copper pipe' },
            { points: fp, color: '#FF6B50', label: 'free fall' }
          ], { xLabel: 'Time (s)', yLabel: 'Speed (m/s)' });
          graph.setMarker(r.t, r.pipe.v, '#172747');
          graph.draw();
        }
      }
    }
  }

  /* ---------------- drawing ---------------- */

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    if (S.mode === 'loop') drawLoop(ctx, W, H);
    else drawRail(ctx, W, H);
  }

  function drawLoop(ctx, W, H) {
    var x0 = 26, x1 = W - 26;
    var worldMin = -0.42, worldMax = 0.16;
    function X(x) { return x0 + (x - worldMin) / (worldMax - worldMin) * (x1 - x0); }
    var cy = H * 0.42;

    var x = magX(), v = magV();
    var ap = sgn(v);
    if (ap !== 0) S.lastApproach = ap > 0;
    var approaching = S.lastApproach;
    var face = P.facingPole(approaching, S.facing);
    var dir = P.frontCurrentDir('left', face);
    var g = P.loopFluxGradient(PEAK, A_CHAR, x);
    var Fbrake = P.dragForce(N_COIL, g, v, R_COIL);

    /* coil */
    var turns = 9, ry = Math.min(84, H * 0.26), rx = 12, span = 96;
    var coilCx = X(0);
    var i;
    for (i = 0; i < turns; i++) {
      var ex = coilCx - span / 2 + span * i / (turns - 1);
      ctx.strokeStyle = 'rgba(23,39,71,.75)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(ex, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
    }
    /* front strand carrying the induced current */
    var fxx = coilCx + span / 2 + 4;
    ctx.strokeStyle = C.mintDeep; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(fxx, cy - ry - 6); ctx.lineTo(fxx, cy + ry + 6); ctx.stroke();
    arrowHead(ctx, fxx, dir === 'up' ? cy - ry - 10 : cy + ry + 10, dir === 'up' ? -Math.PI / 2 : Math.PI / 2, C.mintDeep);
    ctx.fillStyle = C.mintDeep; ctx.font = '700 11px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('I ' + (dir === 'up' ? '\u2191' : '\u2193'), fxx + 8, cy - ry - 14);

    /* induced facing-pole badge on the left face */
    var bx = coilCx - span / 2 - 26;
    ctx.beginPath(); ctx.arc(bx, cy, 17, 0, Math.PI * 2);
    ctx.fillStyle = face === 'N' ? 'rgba(255,107,80,.9)' : 'rgba(141,181,244,.95)';
    ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '700 16px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(face, bx, cy - 1);
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('induced face', bx, cy + 22);

    /* induced B arrow inside the coil */
    ctx.strokeStyle = C.mintDeep; ctx.lineWidth = 2.6;
    var bw = 40;
    ctx.beginPath();
    if (face === 'N') { ctx.moveTo(coilCx + bw / 2, cy); ctx.lineTo(coilCx - bw / 2, cy); ctx.stroke(); arrowHead(ctx, coilCx - bw / 2, cy, Math.PI, C.mintDeep); }
    else { ctx.moveTo(coilCx - bw / 2, cy); ctx.lineTo(coilCx + bw / 2, cy); ctx.stroke(); arrowHead(ctx, coilCx + bw / 2, cy, 0, C.mintDeep); }
    ctx.fillStyle = C.mintDeep; ctx.font = '600 10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText('induced B', coilCx, cy - 8);

    /* magnet arcs */
    var mx = X(x), mHalf = 40, mH = 16;
    ctx.strokeStyle = 'rgba(23,39,71,.28)'; ctx.lineWidth = 1.2;
    [[-1, 42], [1, 42]].forEach(function (arc) {
      ctx.beginPath();
      ctx.moveTo(mx + mHalf, cy + arc[0] * (mH + 2));
      ctx.bezierCurveTo(mx + mHalf + arc[1] * 0.9, cy + arc[0] * arc[1] * 0.6,
        mx - mHalf - arc[1] * 0.9, cy + arc[0] * arc[1] * 0.6, mx - mHalf, cy + arc[0] * (mH + 2));
      ctx.stroke();
    });

    /* the magnet (right end faces the coil) */
    ctx.fillStyle = S.facing === 'N' ? 'rgba(141,181,244,.85)' : 'rgba(255,107,80,.85)';
    ctx.fillRect(mx - mHalf, cy - mH, mHalf, 2 * mH);
    ctx.fillStyle = S.facing === 'N' ? 'rgba(255,107,80,.85)' : 'rgba(141,181,244,.85)';
    ctx.fillRect(mx, cy - mH, mHalf, 2 * mH);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.6;
    ctx.strokeRect(mx - mHalf, cy - mH, 2 * mHalf, 2 * mH);
    ctx.fillStyle = '#fff'; ctx.font = '700 13px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(S.facing === 'N' ? 'S' : 'N', mx - mHalf / 2, cy);
    ctx.fillText(S.facing, mx + mHalf / 2, cy);
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(approaching ? 'approaching' : 'retreating', mx, cy + mH + 8);
    if (Math.abs(v) > 0.02) {
      ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(mx, cy - mH - 14); ctx.lineTo(mx + (v > 0 ? 26 : -26), cy - mH - 14); ctx.stroke();
      arrowHead(ctx, mx + (v > 0 ? 30 : -30), cy - mH - 14, v > 0 ? 0 : Math.PI, C.ink);
    }

    /* opposing-force meter */
    var mY = H - 58, mCx = W / 2, half = Math.min(150, W * 0.22);
    ctx.fillStyle = 'rgba(250,248,243,.9)';
    ctx.strokeStyle = 'rgba(23,39,71,.25)'; ctx.lineWidth = 1;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(mCx - half - 46, mY - 26, 2 * half + 92, 52, 10); else ctx.rect(mCx - half - 46, mY - 26, 2 * half + 92, 52);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(23,39,71,.3)';
    ctx.beginPath(); ctx.moveTo(mCx, mY - 12); ctx.lineTo(mCx, mY + 12); ctx.stroke();
    var Fmax = 0.3;
    var fl = U.clamp(Math.abs(Fbrake) / Fmax, 0, 1) * half;
    if (fl > 1) {
      ctx.fillStyle = C.coralDeep;
      var dirx = Fbrake < 0 ? -1 : 1;      // force sign: negative pushes the magnet back (left)
      ctx.fillRect(dirx < 0 ? mCx - fl : mCx, mY - 7, fl, 14);
      ctx.fillStyle = C.ink; ctx.font = '700 11.5px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText('opposing force ' + csci(Math.abs(Fbrake), 2) + ' N \u00b7 ' +
        (Fbrake < 0 ? 'repels the approach' : Fbrake > 0 ? 'drags the retreat' : 'no motion'), mCx, mY + 16);
    } else {
      ctx.fillStyle = C.ink; ctx.font = '600 11.5px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText('opposing force 0 N (v = 0 at the turnaround)', mCx, mY + 16);
    }
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('repel \u2190', mCx - half - 40, mY);
    ctx.textAlign = 'right';
    ctx.fillText('\u2192 attract', mCx + half + 40, mY);
  }

  function drawRail(ctx, W, H) {
    var r = S.rail;
    var top = 24, bot = H - 40;
    var laneW = Math.min(150, W * 0.26);
    var pipeX = W * 0.5 - laneW / 2 - 24 - laneW;
    var airX = W * 0.5 + 24;

    function laneFrame(x, title, pipe) {
      ctx.fillStyle = pipe ? 'rgba(141,181,244,.16)' : 'rgba(157,217,199,.10)';
      ctx.fillRect(x, top, laneW, bot - top);
      ctx.strokeStyle = pipe ? 'rgba(91,141,239,.8)' : 'rgba(23,39,71,.3)';
      ctx.lineWidth = pipe ? 4 : 1.6;
      if (pipe) {
        ctx.strokeRect(x + 2, top, laneW - 4, bot - top);
      } else {
        ctx.setLineDash([4, 6]);
        ctx.strokeRect(x, top, laneW, bot - top);
        ctx.setLineDash([]);
      }
      ctx.fillStyle = C.soft; ctx.font = '700 11.5px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(title, x + laneW / 2, 4);
    }
    laneFrame(pipeX, 'copper pipe', true);
    laneFrame(airX, 'free fall', false);

    function magnet(x, y, pipe) {
      var mH = 22, mW = Math.min(56, laneW * 0.5);
      var cy = top + (bot - top) * (y / RAIL_H);
      cy = U.clamp(cy, top + mH / 2, bot - mH / 2);
      ctx.fillStyle = 'rgba(141,181,244,.9)';
      ctx.fillRect(x + laneW / 2 - mW / 2, cy - mH / 2, mW / 2, mH);
      ctx.fillStyle = 'rgba(255,107,80,.9)';
      ctx.fillRect(x + laneW / 2, cy - mH / 2, mW / 2, mH);
      ctx.strokeStyle = C.ink; ctx.lineWidth = 1.4;
      ctx.strokeRect(x + laneW / 2 - mW / 2, cy - mH / 2, mW, mH);
      ctx.fillStyle = '#fff'; ctx.font = '700 11px Segoe UI, system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('S', x + laneW / 2 - mW / 4, cy);
      ctx.fillText('N', x + laneW / 2 + mW / 4, cy);
      /* eddy-current swirls in the pipe */
      if (pipe && r.tPipe == null && y > 0 && y < RAIL_H) {
        ctx.strokeStyle = 'rgba(30,158,123,.8)'; ctx.lineWidth = 1.8;
        [[-1, 0], [1, 0]].forEach(function (s) {
          var ex = x + laneW / 2 + s[0] * (mW / 2 + 14);
          ctx.beginPath();
          ctx.ellipse(ex, cy, 5, 9, 0, 0, Math.PI * 2);
          ctx.stroke();
          arrowHead(ctx, ex + 5, cy - 4, -0.5, 'rgba(30,158,123,.9)');
        });
      }
      return cy;
    }

    var cyP = magnet(pipeX, r.pipe.y, true);
    var cyA = magnet(airX, r.free.y, false);

    /* speed labels */
    ctx.font = '600 11px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillStyle = C.blueDeep;
    ctx.fillText('v = ' + U.fmt(r.pipe.v, 2) + ' m/s', pipeX + laneW / 2, Math.min(cyP + 18, bot - 30));
    ctx.fillStyle = C.coralDeep;
    ctx.fillText('v = ' + U.fmt(r.free.v, 2) + ' m/s', airX + laneW / 2, Math.min(cyA + 18, bot - 30));

    /* timers on the ground */
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(pipeX - 10, bot + 8); ctx.lineTo(pipeX + laneW + 10, bot + 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(airX - 10, bot + 8); ctx.lineTo(airX + laneW + 10, bot + 8); ctx.stroke();
    ctx.fillStyle = C.ink; ctx.font = '700 12px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(r.tPipe == null ? U.fmt(r.t, 2) + ' s' : 'landed ' + U.fmt(r.tPipe, 2) + ' s', pipeX + laneW / 2, bot + 14);
    ctx.fillText(r.tFree == null ? U.fmt(r.t, 2) + ' s' : 'landed ' + U.fmt(r.tFree, 2) + ' s', airX + laneW / 2, bot + 14);

    /* centre note */
    ctx.fillStyle = C.soft; ctx.font = '600 11px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('same magnet \u00b7 ' + U.fmt(RAIL_H, 1) + ' m drop \u00b7 v\u209c = mg/k = ' +
      U.fmt(P.terminalVelocity(S.mass, 9.8, S.k), 2) + ' m/s in the pipe', W / 2, H - 16);
  }

  function arrowHead(ctx, x, y, ang, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(ang) * 7, y + Math.sin(ang) * 7);
    ctx.lineTo(x + Math.cos(ang + 2.6) * 6, y + Math.sin(ang + 2.6) * 6);
    ctx.lineTo(x + Math.cos(ang - 2.6) * 6, y + Math.sin(ang - 2.6) * 6);
    ctx.closePath(); ctx.fill();
  }
})(window.NERDLYY = window.NERDLYY || {});
