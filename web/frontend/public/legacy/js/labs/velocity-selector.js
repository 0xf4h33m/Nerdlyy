/* Nerdlyy — Velocity Selector Lab (Chapter 10): crossed E (up) and B (out
   of the page) fields guard a slit gate. A beam of model charges with a
   spread of speeds pours in; only v = E/B feels zero net force and sails
   straight through the slit. Fast particles bend toward the magnetic side,
   slow ones toward the electric side, and flipping the charge sign swaps
   the sides without moving the selected speed. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.velsel, K = N.labkit;
  var LAB = 'velocity-selector';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var C = {
    ink: '#172747', soft: '#3E4F6D', gray: '#4A5A75',
    coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#8DB5F4', blueDeep: '#5B8DEF', mintDeep: '#1E9E7B'
  };

  /* world: x in [0, 1.3] m, y in [-0.09, 0.09] m */
  var WX = 1.3, WY = 0.09;
  var PLATE_X0 = 0.25, PLATE_X1 = 0.75, GAP = 0.06;      // half-gap
  var SLIT_X = 0.86, SLIT_HALF = 0.013, DET_X = 1.16;
  var CLASSES = [2.4, 3.6, 4.8, 6.0, 7.5, 9.0, 11.5];    // speeds x 1e5 m/s
  var SIM_RATE = 9e-7;      // sim seconds per real second
  var QM_MODEL = 2.5e8;     // model charge-to-mass ratio (C/kg), see note

  var S = {
    E: 3000, B: 0.005, qSign: 1,
    particles: [], marks: [], passed: 0, stopped: 0,
    emitAcc: 0, classIdx: 0, running: false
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

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'graph-canvas', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result',
     'm-vsel', 'm-eforce', 'm-bforce', 'm-counts', 'm-spread'
    ].forEach(function (id) { G[id] = document.getElementById(id); });
    G['btn-sign'] = document.getElementById('btn-sign');

    G['btn-sign'].addEventListener('click', function () {
      S.qSign *= -1;
      G['btn-sign'].textContent = S.qSign > 0 ? 'Charge sign: positive (+q)' : 'Charge sign: negative (\u2212q)';
      U.toast(S.qSign > 0
        ? 'Positive charges: slow ones bend toward the electric side (up), fast ones toward the magnetic side (down).'
        : 'Negative charges: both forces flip, so the sides swap — but the selected speed v = E/B is unchanged.', 'info');
    });

    K.bindSlider('E', function (v) { S.E = v; update(); }, function (v) { return U.fmt(v, 0) + ' V/m'; });
    K.bindSlider('B', function (v) { S.B = v; update(); }, function (v) { return U.fmt(v * 1e3, 1) + ' mT (' + U.fmt(v, 4) + ' T)'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        var sdt = dt * SIM_RATE;
        // emit a new particle every 0.12 s of real time
        S.emitAcc += dt;
        if (S.emitAcc >= 0.12) {
          S.emitAcc = 0;
          emit();
        }
        // substep the particles (several tiny steps per frame for accuracy)
        var n = 8, i, j;
        for (j = 0; j < n; j++) {
          for (i = S.particles.length - 1; i >= 0; i--) {
            if (!stepOne(S.particles[i], sdt / n)) S.particles.splice(i, 1);
          }
        }
        S.marks.forEach(function (m) { m.age += dt; });
        S.marks = S.marks.filter(function (m) { return m.age < 4; });
        if (S.particles.length > 90) S.particles.splice(0, S.particles.length - 90);
        return true;
      },
      draw: draw
    });

    var btns = K.runButtons({
      onRun: function () { S.running = true; loop.start(); btns.set('running'); },
      onPause: function () {
        if (loop.isRunning()) loop.stop(); else loop.start();
        btns.set(loop.isRunning() ? 'running' : 'paused'); draw();
      },
      onReset: function () {
        loop.stop(); S.running = false; btns.set('idle');
        S.particles = []; S.marks = []; S.passed = 0; S.stopped = 0;
        S.E = 3000; S.B = 0.005; S.qSign = 1; S.emitAcc = 0; S.classIdx = 0;
        G['btn-sign'].textContent = 'Charge sign: positive (+q)';
        ['E', 'B'].forEach(function (id) {
          var sl = document.getElementById(id);
          if (sl) sl.dispatchEvent(new Event('input'));
        });
        update();
      }
    });

    if (!REDUCED) { S.running = true; loop.start(); btns.set('running'); }
    else btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var v = P.selectedSpeed(S.E, S.B);
        return {
          actual: v / 1e5, unit: '\u00d710\u2075 m/s', digits: 2,
          note: 'v = E/B = ' + U.fmt(S.E, 0) + ' V/m \u00f7 ' + U.fmt(S.B * 1e3, 1) + ' mT = ' + csci(v, 2) +
            ' m/s. Only particles within a few percent of this speed squeeze through the slit gate.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'The velocity selector \u2014 check your understanding',
        questions: [
          {
            q: 'A selector has E = 3000 V/m and B = 0.005 T. The speed that passes straight through is',
            options: ['6\u00d710\u2075 m/s', '1.5\u00d710\u2075 m/s', '6\u00d710\u2078 m/s', '6\u00d710\u2075 V'],
            answer: 0,
            explain: 'Balance qE = qvB gives v = E/B = 3000/0.005 = 6\u00d710\u2075 m/s. Doubling E to 6000 V/m would double the selected speed; doubling B would halve it.'
          },
          {
            q: 'A particle travels FASTER than E/B. Inside the selector it drifts toward',
            options: ['the magnetic-force side', 'the electric-force side', 'straight through anyway', 'it stops'],
            answer: 0,
            explain: 'The magnetic force grows with v (qvB) while the electric force (qE) does not. Too fast and qvB > qE: the magnetic push wins and the particle veers to that side. Too slow and the electric push wins instead.'
          },
          {
            q: 'In a mass spectrometer, the velocity selector is placed before the B-only sector because',
            options: ['it makes every ion the same speed, so the semicircle radius r = mv/qB then depends only on mass', 'it speeds the ions up', 'it separates isotopes by itself', 'it removes the magnetic field'],
            answer: 0,
            explain: 'Same v, same q, same B \u2192 r \u221d m. The selector guarantees the "same v" part, so the detector pattern becomes a clean mass spectrum \u2014 heavier isotopes land farther from the slit.'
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

  /* ---------------- beam ---------------- */

  function emit() {
    var speed = CLASSES[S.classIdx % CLASSES.length] * 1e5 * (0.96 + Math.random() * 0.08);
    S.classIdx++;
    var rel = speed / P.selectedSpeed(S.E, S.B);
    S.particles.push({
      x: 0.05, y: (Math.random() - 0.5) * 0.01,
      vx: speed, vy: 0,
      q: S.qSign * 2.5e-4, m: 1e-12,
      color: Math.abs(rel - 1) < 0.045 ? C.mintDeep : (rel > 1 ? C.coral : C.blueDeep),
      trail: [], alive: true
    });
  }

  /* advance one particle; returns false when it leaves the scene */
  function stepOne(p, sdt) {
    var E = (p.x >= PLATE_X0 && p.x <= PLATE_X1) ? S.E : 0;
    var B = (p.x >= PLATE_X0 && p.x <= PLATE_X1) ? S.B : 0;
    P.stepParticle(p, p.q, p.m, E, B, sdt);
    p.trail.push({ x: p.x, y: p.y });
    if (p.trail.length > 16) p.trail.shift();

    if (p.x >= PLATE_X0 && p.x <= PLATE_X1 && Math.abs(p.y) >= GAP) {
      S.stopped++;
      S.marks.push({ x: p.x, y: U.clamp(p.y, -GAP, GAP) * 0.98, kind: 'plate', age: 0 });
      return false;
    }
    if (p.x >= SLIT_X) {
      if (Math.abs(p.y) >= SLIT_HALF) {
        S.stopped++;
        S.marks.push({ x: SLIT_X, y: p.y, kind: 'wall', age: 0 });
        return false;
      }
      if (p.x >= DET_X) {
        S.passed++;
        S.marks.push({ x: DET_X, y: p.y, kind: 'det', age: 0, keep: true });
        return false;
      }
    }
    return p.x < WX && p.x > 0;
  }

  /* ---------------- readouts + graph ---------------- */

  function update() {
    var v = P.selectedSpeed(S.E, S.B);
    var qAbs = 2.5e-4;
    if (G['m-vsel']) {
      G['m-vsel'].innerHTML = csci(v, 2) + ' <span class="unit">m/s</span>';
      G['m-eforce'].innerHTML = csci(qAbs * S.E, 2) + ' <span class="unit">N (up)</span>';
      G['m-bforce'].innerHTML = csci(qAbs * v * S.B, 2) + ' <span class="unit">N (down) at v\u209b</span>';
      G['m-counts'].innerHTML = S.passed + ' passed \u00b7 ' + S.stopped +
        ' <span class="unit">absorbed (since reset)</span>';
      G['m-spread'].innerHTML = '2.4\u201311.5\u00d710\u2075 <span class="unit">m/s in 7 classes</span>';
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = 'v = E/B = ' + csci(v, 2) + ' m/s \u00b7 ' +
        S.passed + ' through the slit';
    }
    if (graph) {
      var pts = [];
      for (var vv = 1e5; vv <= 1.3e6 + 1; vv += 5e4) {
        pts.push({ x: vv, y: P.netForceY(S.qSign * qAbs, vv, S.E, S.B) });
      }
      graph.setSeries([
        { points: pts, color: '#FF6B50', label: 'F\u1d67 = q(E \u2212 vB) on the model charge' }
      ], { xLabel: 'Speed v (m/s)', yLabel: 'F\u1d67 (N)' });
      graph.setMarker(v, 0, '#172747');
      graph.draw();
    }
  }

  /* ---------------- drawing ---------------- */

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var s = Math.min(W / WX, H / (2 * WY));
    function X(x) { return x / WX * (W - 24) + 12; }
    function Y(y) { return H / 2 - y * s; }

    /* beam axis */
    ctx.strokeStyle = 'rgba(23,39,71,.16)'; ctx.lineWidth = 1;
    ctx.setLineDash([5, 6]);
    ctx.beginPath(); ctx.moveTo(X(0.05), Y(0)); ctx.lineTo(X(DET_X), Y(0)); ctx.stroke();
    ctx.setLineDash([]);

    /* plates */
    var x0 = X(PLATE_X0), x1 = X(PLATE_X1), gy = Y(-GAP) - Y(0);
    ctx.fillStyle = 'rgba(141,181,244,.85)';
    ctx.fillRect(x0, Y(GAP) - 9, x1 - x0, 9);
    ctx.fillStyle = 'rgba(255,107,80,.85)';
    ctx.fillRect(x0, Y(-GAP), x1 - x0, 9);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.2;
    ctx.strokeRect(x0, Y(GAP) - 9, x1 - x0, 9);
    ctx.strokeRect(x0, Y(-GAP), x1 - x0, 9);
    ctx.fillStyle = C.ink; ctx.font = '700 12px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    var i, hx;
    for (i = 0; i < 6; i++) {
      hx = x0 + (x1 - x0) * (i + 0.5) / 6;
      ctx.fillText('\u2212', hx, Y(GAP) - 10);      // top plate: negative
      ctx.textBaseline = 'top';
      ctx.fillText('+', hx, Y(-GAP) + 10);          // bottom plate: positive
      ctx.textBaseline = 'bottom';
    }
    ctx.fillStyle = C.soft; ctx.font = '600 11px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    ctx.fillText('\u2212 plate', x0, Y(GAP) - 24);
    ctx.textBaseline = 'top';
    ctx.fillText('+ plate \u00b7 E points up', x0, Y(-GAP) + 24);

    /* E arrows (up, from + to \u2212) */
    ctx.strokeStyle = C.mintDeep; ctx.fillStyle = C.mintDeep; ctx.lineWidth = 2;
    for (i = 0; i < 4; i++) {
      var ax = x0 + (x1 - x0) * (i + 0.5) / 4;
      var ay0 = Y(-GAP) - 6, ay1 = Y(GAP) + 12;
      ctx.beginPath(); ctx.moveTo(ax, ay0); ctx.lineTo(ax, ay1); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ax, ay1 - 7); ctx.lineTo(ax - 4.5, ay1 + 3); ctx.lineTo(ax + 4.5, ay1 + 3);
      ctx.closePath(); ctx.fill();
    }

    /* B out-of-page symbols between the plates */
    ctx.strokeStyle = 'rgba(23,39,71,.55)'; ctx.fillStyle = 'rgba(23,39,71,.55)'; ctx.lineWidth = 1.6;
    for (i = 0; i < 6; i++) {
      var bx = x0 + (x1 - x0) * (0.12 + 0.15 * i);
      var by = Y(0) + (i % 2 === 0 ? -gy * 0.55 : gy * 0.55);
      ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(bx, by, 1.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = C.soft; ctx.font = '600 11px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('B \u2299 out of page', (x0 + x1) / 2, Y(0) + 4);

    /* slit gate */
    var sx = X(SLIT_X), sh = SLIT_HALF * s;
    ctx.fillStyle = C.ink;
    ctx.fillRect(sx - 3, 14, 6, Y(0) - sh - 14);
    ctx.fillRect(sx - 3, Y(0) + sh, 6, H - 28 - (Y(0) + sh) + 14);
    ctx.fillStyle = C.soft; ctx.font = '600 11px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('slit', sx, Y(0) + sh + 4);

    /* detector */
    var dx = X(DET_X);
    ctx.fillStyle = C.mintDeep;
    ctx.fillRect(dx - 4, 14, 8, H - 42);
    ctx.fillStyle = '#fff'; ctx.font = '700 11px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.save();
    ctx.translate(dx, 26); ctx.rotate(-Math.PI / 2);
    ctx.fillText('detector', 0, 0);
    ctx.restore();

    /* source */
    ctx.fillStyle = C.soft;
    ctx.fillRect(X(0.05) - 16, Y(0) - 9, 24, 18);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.4;
    ctx.strokeRect(X(0.05) - 16, Y(0) - 9, 24, 18);
    ctx.fillStyle = C.ink; ctx.font = '600 10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('beam source', X(0.05) - 4, Y(0) + 14);
    ctx.fillText('mixed speeds', X(0.05) - 4, Y(0) + 26);

    /* marks (plate hits, wall hits, detector landings) */
    S.marks.forEach(function (m) {
      var a = m.keep ? 0.9 : Math.max(0, 1 - m.age / 4);
      var mx = X(m.x), my = Y(m.y);
      if (m.kind === 'det') {
        ctx.strokeStyle = 'rgba(30,158,123,' + a + ')'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(mx - 7, my); ctx.lineTo(mx + 7, my); ctx.stroke();
      } else if (m.kind === 'wall') {
        ctx.strokeStyle = 'rgba(217,79,56,' + a + ')'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(mx - 4, my - 4); ctx.lineTo(mx + 4, my + 4);
        ctx.moveTo(mx + 4, my - 4); ctx.lineTo(mx - 4, my + 4);
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(217,79,56,' + (a * 0.8) + ')';
        ctx.beginPath(); ctx.arc(mx, my, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    });

    /* particles + trails */
    S.particles.forEach(function (p) {
      if (p.trail.length > 1) {
        ctx.strokeStyle = p.color; ctx.lineWidth = 1; ctx.globalAlpha = 0.28;
        ctx.beginPath();
        p.trail.forEach(function (t, i2) {
          if (i2 === 0) ctx.moveTo(X(t.x), Y(t.y)); else ctx.lineTo(X(t.x), Y(t.y));
        });
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1;
      ctx.stroke();
    });

    /* caption */
    ctx.fillStyle = 'rgba(250,248,243,.9)';
    ctx.strokeStyle = 'rgba(23,39,71,.25)'; ctx.lineWidth = 1;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(12, H - 40, 330, 28, 8); else ctx.rect(12, H - 40, 330, 28);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.soft; ctx.font = '10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('mint = near v\u209b \u00b7 coral = too fast \u00b7 blue = too slow (sign of q swaps the sides)', 22, H - 26);
  }
})(window.NERDLYY = window.NERDLYY || {});
