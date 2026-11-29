/* Nerdlyy — Electric Potential Labs (Chapter 9). ONE engine, TWO pages:
   labs/epotential.html (mode 'potential': equipotential map, draggable
   voltmeter probe, W = q dV between two probe points) and
   labs/potential-gradient.html (mode 'gradient': parallel plates and a
   point charge, step-probe readings, E = -dV/dr). Each page sets
   window.LAB_CONFIG = { mode: '...' } before this script loads and
   carries its own learn section, controls, prediction and quiz.
   All physics lives in js/physics/epot.js (pure); this file is
   rendering + UI only. */
(function (N) {
  'use strict';
  var U = N.utils, K = N.labkit;
  var MODE = (window.LAB_CONFIG && window.LAB_CONFIG.mode) || 'potential';
  var LAB = MODE === 'gradient' ? 'potential-gradient' : 'epotential';
  var P = N.physics.epot;
  var E_CHARGE = 1.602e-19;

  var C = {
    ink: '#172747', soft: '#3E4F6D', gray: '#4A5A75',
    coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#8DB5F4', blueDeep: '#5B8DEF',
    mintDeep: '#1E9E7B', grid: 'rgba(23,39,71,.08)', axis: '#C7D0DE'
  };
  var XV = 1.1, YV = 0.68;
  var MAXQ = 4;
  var LEVELS = [0.5, 1, 2, 5, 10, 20, 50];   // x 1e4 V contour ladder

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
    pot: {
      charges: [{ q: 2e-6, x: -0.3, y: 0 }],
      probe: { x: -0.2, y: 0 },
      va: null, vb: null, pa: null, pb: null, tc: 'u1', running: false, t: 0
    },
    grad: {
      kind: 'plates',                 // 'plates' | 'point'
      V0: 100, d: 0.04,               // plates: volts, gap (m)
      q: 2,                           // point charge (uC)
      xp: 0.02, step: 0.01,           // probe position + step size (m)
      readings: [],                    // [{x, v}]
      running: false, t: 0
    }
  };
  var G = {}, loop, graph = null, mapCache = null, mapKey = '', lastMap = 0;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result'].forEach(function (id) { G[id] = document.getElementById(id); });
    if (MODE === 'potential') initPot();
    else initGrad();
    K.completeButton(LAB);
    window.addEventListener('pagehide', function () { if (loop) loop.stop(); });
  });

  /* =========================== mode: potential =========================== */

  function initPot() {
    ['run', 'pause', 'reset', 'btn-add-pos', 'btn-add-neg', 'btn-remove',
     'btn-set-a', 'btn-set-b', 'btn-tc-e', 'btn-tc-p', 'btn-tc-u',
     'm-v', 'm-v1', 'm-v2', 'm-v3', 'm-va', 'm-vb', 'm-dv', 'm-w', 'm-ev'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (G['btn-add-pos']) G['btn-add-pos'].addEventListener('click', function () {
      if (S.pot.charges.length >= MAXQ) { U.toast('Bench full \u2014 remove a charge first (max ' + MAXQ + ').', 'warn'); return; }
      S.pot.charges.push({ q: 2e-6, x: 0.25, y: 0.25 });
      mapDirty(); updatePot();
    });
    if (G['btn-add-neg']) G['btn-add-neg'].addEventListener('click', function () {
      if (S.pot.charges.length >= MAXQ) { U.toast('Bench full \u2014 remove a charge first (max ' + MAXQ + ').', 'warn'); return; }
      S.pot.charges.push({ q: -2e-6, x: 0.25, y: -0.25 });
      mapDirty(); updatePot();
    });
    if (G['btn-remove']) G['btn-remove'].addEventListener('click', function () {
      if (!S.pot.charges.length) return;
      S.pot.charges.pop();
      mapDirty(); updatePot();
    });

    if (G['btn-set-a']) G['btn-set-a'].addEventListener('click', function () {
      S.pot.va = P.potentialAt(S.pot.charges, S.pot.probe.x, S.pot.probe.y);
      S.pot.pa = { x: S.pot.probe.x, y: S.pot.probe.y };
      U.toast('Point A set at the probe: V_A = ' + csci(S.pot.va, 3) + ' V.', 'info');
      updatePot();
    });
    if (G['btn-set-b']) G['btn-set-b'].addEventListener('click', function () {
      S.pot.vb = P.potentialAt(S.pot.charges, S.pot.probe.x, S.pot.probe.y);
      S.pot.pb = { x: S.pot.probe.x, y: S.pot.probe.y };
      U.toast('Point B set at the probe: V_B = ' + csci(S.pot.vb, 3) + ' V.', 'info');
      updatePot();
    });

    function setTc(kind) {
      return function () {
        S.pot.tc = kind;
        ['btn-tc-e', 'btn-tc-p', 'btn-tc-u'].forEach(function (id) { if (G[id]) G[id].className = 'btn btn-ghost btn-sm'; });
        var map = { e: 'btn-tc-e', p: 'btn-tc-p', u1: 'btn-tc-u' };
        if (G[map[kind]]) G[map[kind]].className = 'btn btn-primary btn-sm';
        updatePot();
      };
    }
    if (G['btn-tc-e']) G['btn-tc-e'].addEventListener('click', setTc('e'));
    if (G['btn-tc-p']) G['btn-tc-p'].addEventListener('click', setTc('p'));
    if (G['btn-tc-u']) G['btn-tc-u'].addEventListener('click', setTc('u1'));

    bindDragPot();

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) { S.pot.t += dt; return true; },
      draw: function () { drawPot(); }
    });
    var btns = K.runButtons({
      onRun: function () { S.pot.running = true; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.pot.running) { S.pot.running = false; loop.stop(); }
        else { S.pot.running = true; loop.start(); }
        btns.set(S.pot.running ? 'running' : 'paused'); drawPot();
      },
      onReset: function () {
        loop.stop(); S.pot.running = false; S.pot.t = 0;
        S.pot.charges = [{ q: 2e-6, x: -0.3, y: 0 }];
        S.pot.probe = { x: -0.2, y: 0 };
        S.pot.va = S.pot.vb = null; S.pot.pa = S.pot.pb = null;
        mapDirty();
        btns.set('idle'); updatePot();
      }
    });
    btns.set('idle');

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var v = P.potentialAt(S.pot.charges, S.pot.probe.x, S.pot.probe.y);
        return {
          actual: v, unit: 'V', digits: 2,
          note: 'V is the SCALAR sum of the kq\u1d62/r\u1d62 terms. With exactly one +2.0 \u00b5C charge parked 10 cm from the probe: V = 8.99\u00d710\u2079 \u00d7 2\u00d710\u207b\u2076 / 0.1 = 1.80\u00d710\u2075 V.'
        };
      }
    });
    quizPot();
    window.addEventListener('resize', function () { mapDirty(); drawPot(); });
    updatePot();
  }

  function tcLabel() {
    return S.pot.tc === 'e' ? 'electron (\u2212e)' : S.pot.tc === 'p' ? 'proton (+e)' : '+1.0 \u00b5C test charge';
  }
  function tcCharge() {
    return S.pot.tc === 'e' ? -E_CHARGE : S.pot.tc === 'p' ? E_CHARGE : 1e-6;
  }

  function updatePot(skipDraw) {
    var s = S.pot;
    var v = P.potentialAt(s.charges, s.probe.x, s.probe.y);
    if (G['m-v']) {
      G['m-v'].innerHTML = U.sci(v, 3) + ' <span class="unit">V</span>';
      for (var i = 0; i < 3; i++) {
        var c = s.charges[i];
        G['m-v' + (i + 1)].innerHTML = c ? U.sci(P.potentialOfCharge(c.q, c.x, c.y, s.probe.x, s.probe.y), 3) + ' <span class="unit">V</span>' : '\u2014';
      }
      G['m-va'].innerHTML = s.va == null ? '\u2014 set A at the probe' : U.sci(s.va, 3) + ' <span class="unit">V</span>';
      G['m-vb'].innerHTML = s.vb == null ? '\u2014 set B at the probe' : U.sci(s.vb, 3) + ' <span class="unit">V</span>';
      if (s.va != null && s.vb != null) {
        var dv = s.va - s.vb;      // V_A - V_B
        var w = tcCharge() * dv;
        G['m-dv'].innerHTML = U.sci(dv, 3) + ' <span class="unit">V</span>';
        G['m-w'].innerHTML = U.sci(w, 3) + ' <span class="unit">J</span> <span class="unit">(' + tcLabel() + ')</span>';
        G['m-ev'].innerHTML = U.sci(Math.abs(w) / E_CHARGE, 3) + ' <span class="unit">eV</span>';
      } else {
        G['m-dv'].innerHTML = '\u2014';
        G['m-w'].innerHTML = '\u2014';
        G['m-ev'].innerHTML = '\u2014';
      }
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = s.charges.length + ' charge' + (s.charges.length === 1 ? '' : 's') +
        ' \u00b7 V(probe) = ' + csci(v, 2) + ' V \u00b7 equipotentials every 0.5/1/2/5\u2026\u00d710\u2074 V';
    }
    if (!skipDraw) drawPot();
  }

  function quizPot() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Electric potential \u2014 check your understanding',
      questions: [
        {
          q: 'A +2.0 \u00b5C point charge sits at the origin. The potential 10 cm away is',
          options: ['1.80 \u00d7 10\u2075 V', '1.80 \u00d7 10\u2076 V', '3.60 \u00d7 10\u2075 V', '1.80 \u00d7 10\u2076 N/C'],
          answer: 0,
          explain: 'V = kq/r = 8.99\u00d710\u2079 \u00d7 2\u00d710\u207b\u2076 / 0.1 = 1.798\u00d710\u2075 V \u2014 one power of r, not two: potential is a scalar, not a vector, so there is no direction to resolve.'
        },
        {
          q: 'At the exact midpoint between two equal positive charges, compared with the potential 10 cm from a single one of them, the potential is',
          options: ['zero (they cancel)', 'the same', 'double', 'half'],
          answer: 2,
          explain: 'Potentials add as SCALARS with no direction to cancel: each charge contributes kq/0.1, so the midpoint reads twice a single charge\u2019s value. The FIELD there is zero, but the potential is not \u2014 never confuse the two sums.'
        },
        {
          q: 'Moving a +1 \u00b5C charge from point A (V = +500 V) to point B (V = +300 V), the work done by the field is',
          options: ['+2 \u00d7 10\u207b\u2074 J', '\u22122 \u00d7 10\u207b\u2074 J', '+800 J', 'zero'],
          answer: 0,
          explain: 'W = q\u0394V = q(V_A \u2212 V_B) = 10\u207b\u2076 \u00d7 200 = +2\u00d710\u207b\u2074 J \u2014 positive charge falling to lower potential gains energy from the field, exactly like a mass rolling downhill.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }

  /** Offscreen potential wash + mint dashed equipotential contours. */
  function renderMap(W, H, charges) {
    var off = document.createElement('canvas');
    off.width = Math.max(80, Math.round(W));
    off.height = Math.max(60, Math.round(H));
    var ctx = off.getContext('2d');
    var g = geom(W, H);
    var cell = 4;
    for (var py = 0; py < off.height; py += cell) {
      for (var px = 0; px < off.width; px += cell) {
        var wx = (px + cell / 2 - off.width / 2) / g.s;
        var wy = (off.height / 2 - (py + cell / 2)) / g.s;
        var v = P.potentialAt(charges, wx, wy);
        // tint: coral for +V, blue for -V
        var a = U.clamp(Math.abs(v) / 2.5e5, 0, 1) * 0.16;
        if (a > 0.008) {
          ctx.fillStyle = v > 0 ? 'rgba(255,107,80,' + a.toFixed(3) + ')' : 'rgba(91,141,239,' + a.toFixed(3) + ')';
          ctx.fillRect(px, py, cell, cell);
        }
        // equipotential dashes
        for (var li = 0; li < LEVELS.length; li++) {
          var L = LEVELS[li] * 1e4;
          if (Math.abs(v - L) < Math.abs(L) * 0.045) {
            ctx.fillStyle = 'rgba(30,158,123,.85)';
            ctx.fillRect(px, py, cell - 1, 2);
            break;
          }
          if (Math.abs(v + L) < Math.abs(L) * 0.045) {
            ctx.fillStyle = 'rgba(30,158,123,.85)';
            ctx.fillRect(px, py, cell - 1, 2);
            break;
          }
        }
      }
    }
    return off;
  }

  function drawPot() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var s = S.pot;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    var g = geom(W, H);
    ctx.clearRect(0, 0, W, H);

    var key = JSON.stringify(s.charges) + '|' + W + 'x' + H;
    var now = performance.now();
    if (mapKey !== key || !mapCache) {
      if (now - lastMap > 90) {   // throttle redraws during drags
        mapCache = renderMap(W, H, s.charges);
        mapKey = key;
        lastMap = now;
      }
    }
    if (mapCache) ctx.drawImage(mapCache, 0, 0, W, H);

    drawRulers(ctx, g);

    // A / B markers stay where they were set
    if (s.va != null && s.pa) drawMarker(ctx, g, s.pa, 'A', C.coralDeep);
    if (s.vb != null && s.pb) drawMarker(ctx, g, s.pb, 'B', C.blueDeep);

    s.charges.forEach(function (c) { drawCharge(ctx, g, c); });

    // voltmeter probe
    var px = g.X(s.probe.x), py = g.Y(s.probe.y);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = C.ink; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = C.mintDeep; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.stroke();
    var v = P.potentialAt(s.charges, s.probe.x, s.probe.y);
    ctx.fillStyle = C.ink; ctx.font = '700 11.5px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    ctx.fillText('V = ' + csci(v, 2) + ' V', px + 12, py - 8);
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px ui-monospace, monospace';
    ctx.fillText('voltmeter probe (drag)', px + 12, py - 22);
  }

  function bindDragPot() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    cv.style.touchAction = 'none';
    var dragTarget = null;
    cv.addEventListener('pointerdown', function (e) {
      var rect = cv.getBoundingClientRect();
      var px = e.clientX - rect.left, py = e.clientY - rect.top;
      var g = geom(rect.width || 800, rect.height || 430);
      var s = S.pot;
      if (Math.hypot(g.X(s.probe.x) - px, g.Y(s.probe.y) - py) < 20) dragTarget = { kind: 'probe' };
      else {
        for (var i = s.charges.length - 1; i >= 0; i--) {
          var c = s.charges[i];
          if (Math.hypot(g.X(c.x) - px, g.Y(c.y) - py) < 22) { dragTarget = { kind: 'charge', index: i }; break; }
        }
      }
      if (dragTarget) { cv.setPointerCapture(e.pointerId); e.preventDefault(); }
    });
    cv.addEventListener('pointermove', function (e) {
      if (!dragTarget) return;
      var rect = cv.getBoundingClientRect();
      var g = geom(rect.width || 800, rect.height || 430);
      var w = g.toWorld(e.clientX - rect.left, e.clientY - rect.top);
      w.x = U.clamp(w.x, -XV + 0.04, XV - 0.04);
      w.y = U.clamp(w.y, -YV + 0.04, YV - 0.04);
      var s = S.pot;
      if (dragTarget.kind === 'probe') { s.probe.x = w.x; s.probe.y = w.y; }
      else { s.charges[dragTarget.index].x = w.x; s.charges[dragTarget.index].y = w.y; }
      updatePot(true);
      drawPot();
    });
    function up() { dragTarget = null; mapDirty(); updatePot(); }
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
  }

  /* =========================== mode: gradient =========================== */

  function initGrad() {
    ['run', 'pause', 'reset', 'btn-plates', 'btn-point', 'btn-step', 'btn-clear',
     'm-x', 'm-v', 'm-dv', 'm-emeas', 'm-etheory', 'graph-canvas', 'readings-body'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (G['btn-plates']) G['btn-plates'].addEventListener('click', function () {
      S.grad.kind = 'plates';
      document.body.setAttribute('data-epot-kind', 'plates');
      G['btn-plates'].className = 'btn btn-primary btn-sm';
      if (G['btn-point']) G['btn-point'].className = 'btn btn-ghost btn-sm';
      clearReadings();
      U.toast('Parallel plates: V falls linearly across the gap \u2014 E = V/d.', 'info');
      updateGrad();
    });
    if (G['btn-point']) G['btn-point'].addEventListener('click', function () {
      S.grad.kind = 'point';
      document.body.setAttribute('data-epot-kind', 'point');
      G['btn-point'].className = 'btn btn-primary btn-sm';
      if (G['btn-plates']) G['btn-plates'].className = 'btn btn-ghost btn-sm';
      clearReadings();
      U.toast('Point charge: V = kq/r \u2014 steeper gradient closer in.', 'info');
      updateGrad();
    });

    K.bindSlider('V0', function (v) { S.grad.V0 = v; updateGrad(); }, function (v) { return U.fmt(v, 0) + ' V'; });
    K.bindSlider('dgap', function (v) {
      S.grad.d = v;
      if (S.grad.xp > v) {
        S.grad.xp = v;
        var slx = document.getElementById('xp');
        if (slx) { slx.value = v; }
      }
      updateGrad();
    }, function (v) { return U.fmt(v * 100, 1) + ' cm'; });
    K.bindSlider('qp', function (v) { S.grad.q = v; updateGrad(); }, function (v) { return U.fmt(v, 1) + ' \u00b5C'; });
    K.bindSlider('xp', function (v) { S.grad.xp = v; updateGrad(); }, function (v) { return U.fmt(v * 100, 1) + ' cm'; });
    K.bindSlider('step', function (v) { S.grad.step = v; updateGrad(); }, function (v) { return U.fmt(v * 100, 1) + ' cm'; });

    if (G['btn-step']) G['btn-step'].addEventListener('click', function () {
      var s = S.grad;
      var v = probeV(s.xp);
      s.readings.push({ x: s.xp, v: v });
      if (s.readings.length > 40) s.readings.shift();
      // advance the probe one step, if it stays in range
      var nx = s.xp + s.step;
      if (nx <= maxPos()) { s.xp = nx; var sl = document.getElementById('xp'); if (sl) { sl.value = nx; sl.dispatchEvent(new Event('input')); } }
      updateGrad();
    });
    if (G['btn-clear']) G['btn-clear'].addEventListener('click', function () { clearReadings(); updateGrad(); });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) { S.grad.t += dt; return true; },
      draw: function () { drawGrad(); }
    });
    var btns = K.runButtons({
      onRun: function () { S.grad.running = true; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.grad.running) { S.grad.running = false; loop.stop(); }
        else { S.grad.running = true; loop.start(); }
        btns.set(S.grad.running ? 'running' : 'paused'); drawGrad();
      },
      onReset: function () {
        loop.stop(); S.grad.running = false; S.grad.t = 0;
        S.grad.xp = S.grad.kind === 'plates' ? 0.005 : 0.02;
        var sl = document.getElementById('xp');
        if (sl) { sl.value = S.grad.xp; sl.dispatchEvent(new Event('input')); }
        clearReadings();
        btns.set('idle'); updateGrad();
      }
    });
    btns.set('idle');

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var s = S.grad;
        var actual = s.kind === 'plates' ? P.platesField(s.V0, s.d) : 8.99e9 * s.q * 1e-6 / Math.pow(Math.max(s.xp, 1e-4), 2);
        return {
          actual: actual, unit: 'V/m', digits: 0,
          note: s.kind === 'plates'
            ? 'E = V/d = ' + U.fmt(s.V0, 0) + ' V / ' + U.fmt(s.d * 100, 1) + ' cm. With the recommended defaults (100 V across 2.0 cm) this is 5000 V/m \u2014 and every consecutive pair of your probe readings should give the same value.'
            : 'E = \u2212dV/dr at the probe (r = ' + U.fmt(s.xp * 100, 1) + ' cm) \u2014 for a point charge E = kq/r\u00b2.'
        };
      }
    });
    quizGrad();
    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('resize', drawGrad);
    updateGrad();
  }

  function maxPos() { return S.grad.kind === 'plates' ? S.grad.d : 0.25; }
  function probeV(x) {
    var s = S.grad;
    if (s.kind === 'plates') return P.platesPotential(x, s.V0, s.d);
    return 8.99e9 * s.q * 1e-6 / Math.max(x, 1e-4);
  }
  function clearReadings() { S.grad.readings = []; }

  function updateGrad() {
    var s = S.grad;
    var v = probeV(s.xp);
    var n = s.readings.length;
    var last = n ? s.readings[n - 1] : null;
    var prev = n > 1 ? s.readings[n - 2] : null;
    var dv = null, em = null;
    if (last && prev) {
      dv = last.v - prev.v;
      em = P.gradientFromReadings(prev.v, last.v, last.x - prev.x);
    }
    var et = s.kind === 'plates' ? P.platesField(s.V0, s.d) : 8.99e9 * s.q * 1e-6 / Math.pow(Math.max(s.xp, 1e-4), 2);
    if (G['m-x']) {
      G['m-x'].innerHTML = U.fmt(s.xp * 100, 1) + ' <span class="unit">cm</span>';
      G['m-v'].innerHTML = U.sci(v, 3) + ' <span class="unit">V</span>';
      G['m-dv'].innerHTML = dv == null ? '\u2014 take two steps' : U.sci(dv, 3) + ' <span class="unit">V</span>';
      G['m-emeas'].innerHTML = em == null ? '\u2014' : U.sci(em, 3) + ' <span class="unit">V/m</span>';
      G['m-etheory'].innerHTML = U.sci(et, 3) + ' <span class="unit">V/m</span>';
    }
    if (G['readings-body']) {
      G['readings-body'].innerHTML = s.readings.slice(-12).map(function (r, i, arr) {
        var j = i + Math.max(0, s.readings.length - 12);
        var pr = j > 0 ? s.readings[j - 1] : null;
        var e = pr ? P.gradientFromReadings(pr.v, r.v, r.x - pr.x) : null;
        return '<tr><td class="txt">' + U.fmt(r.x * 100, 1) + ' cm</td>' +
          '<td>' + U.sci(r.v, 3) + '</td>' +
          '<td>' + (pr ? U.sci(r.v - pr.v, 2) : '\u2014') + '</td>' +
          '<td>' + (e == null ? '\u2014' : U.sci(e, 2)) + '</td></tr>';
      }).join('');
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = (s.kind === 'plates'
        ? 'plates: V\u2080 = ' + U.fmt(s.V0, 0) + ' V, d = ' + U.fmt(s.d * 100, 1) + ' cm'
        : 'point charge: q = ' + U.fmt(s.q, 1) + ' \u00b5C') +
        ' \u00b7 V(probe) = ' + csci(v, 2) + ' V \u00b7 E = ' + csci(et, 2) + ' V/m' +
        (em != null ? ' \u00b7 measured E = ' + csci(em, 2) + ' V/m' : '');
    }
    if (graph) {
      var pts = [];
      if (s.kind === 'plates') {
        for (var i = 0; i <= 40; i++) pts.push({ x: s.d * i / 40, y: P.platesPotential(s.d * i / 40, s.V0, s.d) });
      } else {
        for (var k = 0; k <= 60; k++) {
          var r = 0.005 + (0.25 - 0.005) * k / 60;
          pts.push({ x: r, y: 8.99e9 * s.q * 1e-6 / r });
        }
      }
      var series = [{ points: pts, color: '#8DB5F4', label: 'V(x) theory' }];
      if (s.readings.length > 1) {
        series.push({ points: s.readings.map(function (r) { return { x: r.x, y: Math.max(r.v, 0) }; }), color: '#FF6B50', label: 'your readings' });
      }
      graph.setSeries(series, {
        xLabel: s.kind === 'plates' ? 'position x across the gap (m)' : 'distance r from the charge (m)',
        yLabel: 'potential V (V)'
      });
      graph.setMarker(s.xp, Math.max(v, 0), '#172747');
      graph.draw();
    }
    drawGrad();
  }

  function quizGrad() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Potential gradient \u2014 check your understanding',
      questions: [
        {
          q: 'Two parallel plates 2.0 cm apart hold a potential difference of 100 V. The field between them is',
          options: ['200 V/m', '5000 V/m', '50 V/m', '2 V/m'],
          answer: 1,
          explain: 'E = V/d = 100 V / 0.020 m = 5000 V/m, uniform everywhere between the plates \u2014 your step readings drop the same volts every equal step.'
        },
        {
          q: 'On an equipotential map, the electric field points',
          options: ['along the equipotential lines', 'from closely spaced to widely spaced lines', 'from low to high potential', 'perpendicular to the equipotentials, downhill in V'],
          answer: 3,
          explain: 'E = \u2212\u2207V: the field is perpendicular to equipotentials and points the way V falls. Where the mint contours crowd together the gradient \u2014 and the field \u2014 is strongest.'
        },
        {
          q: 'A probe marches outward from an isolated point charge; consecutive readings of V shrink in magnitude. The measured E = \u2212\u0394V/\u0394r',
          options: ['stays constant', 'increases with distance', 'decreases roughly as 1/r\u00b2', 'is zero because V is scalar'],
          answer: 2,
          explain: 'V = kq/r has slope dV/dr = \u2212kq/r\u00b2, so the field deduced from the readings falls off as 1/r\u00b2 \u2014 the same Coulomb field, discovered without ever computing a force.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }

  function drawGrad() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var s = S.grad;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var cy = Math.round(H * 0.55);
    var v = probeV(s.xp);

    if (s.kind === 'plates') {
      var x0 = 70, x1 = W - 70;
      var X = function (x) { return x0 + (x / s.d) * (x1 - x0); };
      // plates
      ctx.fillStyle = C.coral;
      ctx.fillRect(X(0) - 9, cy - 110, 9, 220);
      ctx.fillStyle = C.blue;
      ctx.fillRect(X(s.d), cy - 110, 9, 220);
      ctx.fillStyle = '#fff'; ctx.font = '700 12px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (var yy = cy - 96; yy <= cy + 96; yy += 24) ctx.fillText('+', X(0) - 4.5, yy);
      for (var y2 = cy - 96; y2 <= cy + 96; y2 += 24) ctx.fillText('\u2212', X(s.d) + 4.5, y2);
      ctx.fillStyle = C.coralDeep; ctx.font = '700 12px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText('V = +' + U.fmt(s.V0, 0) + ' V', X(0), cy - 118);
      ctx.fillStyle = C.blueDeep;
      ctx.fillText('V = 0', X(s.d), cy - 118);
      // uniform field arrows (E from + plate to - plate)
      ctx.strokeStyle = 'rgba(23,39,71,.55)'; ctx.fillStyle = 'rgba(23,39,71,.55)'; ctx.lineWidth = 1.6;
      for (var ya = cy - 96; ya <= cy + 96; ya += 32) {
        for (var xa = X(0) + 26; xa < X(s.d) - 20; xa += 52) {
          lineArrow(ctx, xa, ya, 30, 0);
        }
      }
      ctx.fillStyle = C.soft; ctx.font = '600 11px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText('E = V/d = ' + csci(P.platesField(s.V0, s.d), 2) + ' V/m (uniform)', (X(0) + X(s.d)) / 2, cy + 118);
      // probe on the rail
      drawRailProbe(ctx, X(s.xp), cy, v, 'drag or use the slider \u00b7 step to record');
      // dimension
      dimLineH(ctx, X(0), cy + 152, X(s.d), 'd = ' + U.fmt(s.d * 100, 1) + ' cm');
    } else {
      var cxq = 80;
      var XR = function (r) { return cxq + (r / 0.25) * (W - 150 - cxq); };
      // charge
      ctx.fillStyle = C.coral;
      ctx.beginPath(); ctx.arc(cxq, cy, 17, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '700 15px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('+', cxq, cy + 1);
      ctx.fillStyle = C.coralDeep; ctx.font = '700 11.5px ui-monospace, monospace';
      ctx.textBaseline = 'top';
      ctx.fillText('q = ' + U.fmt(s.q, 1) + ' \u00b5C', cxq, cy + 24);
      // radial ticks every 5 cm
      ctx.fillStyle = C.gray; ctx.font = '10px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (var rt = 0.05; rt <= 0.25; rt += 0.05) {
        ctx.fillText(U.fmt(rt * 100, 0), XR(rt), cy + 14);
        ctx.strokeStyle = C.axis; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(XR(rt), cy - 6); ctx.lineTo(XR(rt), cy + 6); ctx.stroke();
      }
      // rail
      ctx.strokeStyle = 'rgba(23,39,71,.18)'; ctx.lineWidth = 1.4; ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(cxq + 22, cy); ctx.lineTo(XR(0.25), cy); ctx.stroke();
      ctx.setLineDash([]);
      // outward field arrows fading with r
      ctx.strokeStyle = 'rgba(23,39,71,.5)'; ctx.fillStyle = 'rgba(23,39,71,.5)'; ctx.lineWidth = 1.6;
      for (var rr = 0.04; rr < 0.25; rr += 0.033) {
        var len = 8 + 26 * (0.25 - rr) / 0.25;
        lineArrow(ctx, XR(rr), cy - 60, len, 0);
        lineArrow(ctx, XR(rr), cy + 60, len, 0);
      }
      drawRailProbe(ctx, XR(s.xp), cy, v, 'probe r = ' + U.fmt(s.xp * 100, 1) + ' cm \u00b7 step to record');
    }

    // recorded reading markers along the rail
    ctx.fillStyle = C.mintDeep;
    s.readings.forEach(function (r) {
      var x = s.kind === 'plates' ? 70 + (r.x / s.d) * (W - 140) : 80 + (r.x / 0.25) * (W - 230);
      ctx.beginPath(); ctx.arc(x, cy - 22, 3.4, 0, Math.PI * 2); ctx.fill();
    });
  }

  function drawRailProbe(ctx, px, cy, v, label) {
    // stem from top
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px, cy - 150); ctx.lineTo(px, cy - 12); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.strokeStyle = C.ink; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(px, cy, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.mintDeep;
    ctx.beginPath(); ctx.arc(px, cy, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.ink; ctx.font = '700 12px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText('V = ' + csci(v, 2) + ' V', px, cy - 156);
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px ui-monospace, monospace';
    ctx.fillText(label, px, cy - 172);
  }

  function dimLineH(ctx, xa, ya, xb, label) {
    ctx.strokeStyle = '#D94F38'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(xa, ya); ctx.lineTo(xb, ya); ctx.stroke();
    [xa, xb].forEach(function (x) {
      ctx.beginPath(); ctx.moveTo(x, ya - 5); ctx.lineTo(x, ya + 5); ctx.stroke();
    });
    ctx.fillStyle = '#D94F38'; ctx.font = '600 11px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(label, (xa + xb) / 2, ya + 7);
  }

  /* =========================== shared helpers =========================== */

  function geom(W, H) {
    var s = Math.min(W / (2 * XV), H / (2 * YV));
    return {
      s: s,
      X: function (x) { return W / 2 + x * s; },
      Y: function (y) { return H / 2 - y * s; },
      toWorld: function (px, py) { return { x: (px - W / 2) / s, y: (H / 2 - py) / s }; }
    };
  }

  function mapDirty() { mapKey = ''; }

  function drawRulers(ctx, g) {
    ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
    for (var x = -1; x <= 1.001; x += 0.1) {
      ctx.beginPath(); ctx.moveTo(g.X(x), g.Y(-YV)); ctx.lineTo(g.X(x), g.Y(YV)); ctx.stroke();
    }
    for (var y = -0.6; y <= 0.601; y += 0.1) {
      ctx.beginPath(); ctx.moveTo(g.X(-XV), g.Y(y)); ctx.lineTo(g.X(XV), g.Y(y)); ctx.stroke();
    }
  }

  function drawCharge(ctx, g, c) {
    var px = g.X(c.x), py = g.Y(c.y);
    var rad = 11 + 7 * Math.min(Math.abs(c.q) / 5e-6, 1);
    ctx.fillStyle = c.q >= 0 ? C.coral : C.blue;
    ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(23,39,71,.4)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '700 ' + Math.round(rad * 0.95) + 'px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(c.q > 0 ? '+' : '\u2212', px, py + 1);
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText((c.q > 0 ? '+' : '\u2212') + U.fmt(Math.abs(c.q) * 1e6, 1) + ' \u00b5C', px, py + rad + 4);
  }

  function drawMarker(ctx, g, p, label, color) {
    var px = g.X(p.x), py = g.Y(p.y);
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px, py, 15, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = color; ctx.font = '700 11px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText(label, px, py - 17);
  }

  function lineArrow(ctx, x, y, dx, dy) {
    var L = Math.hypot(dx, dy);
    if (L < 3) return;
    var ux = dx / L, uy = dy / L;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + dx, y + dy);
    ctx.lineTo(x + dx - ux * 6 - uy * 3, y + dy - uy * 6 + ux * 3);
    ctx.lineTo(x + dx - ux * 6 + uy * 3, y + dy - uy * 6 - ux * 3);
    ctx.closePath(); ctx.fill();
  }
})(window.NERDLYY = window.NERDLYY || {});
