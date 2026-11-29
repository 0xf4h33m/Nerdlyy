/* Nerdlyy — Coulomb's Law Lab (Chapter 9): two charges with adjustable
   magnitude, sign and separation. Reads the force pair F = k q1 q2 / r^2,
   plots log F against log r (a straight line of slope -2), can release
   the charges to watch the force accelerate them, and compares the
   electrostatic force with Newtonian gravity. All physics lives in
   js/physics/coulomb.js (pure); this file is rendering + UI only. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.coulomb, K = N.labkit;
  var LAB = 'coulomb';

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

  var R_MIN = 0.02, R_MAX = 0.5;    // slider range, m
  var VIEW = 0.6;                    // metres of x shown when released

  var S = {
    q1m: 2, q1s: 1, q2m: 3, q2s: 1,   // magnitudes (uC) and signs
    rSet: 0.05,                        // separation set on the slider, m
    mass: 1,                           // grams, each sphere
    grav: false,
    released: false, running: false,
    x1: -0.025, x2: 0.025, v1: 0, v2: 0, t: 0
  };
  var G = {}, loop, graph;

  function q1() { return S.q1s * S.q1m * 1e-6; }
  function q2() { return S.q2s * S.q2m * 1e-6; }
  function rNow() { return Math.abs(S.x2 - S.x1); }

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'sim-badge', 'run', 'pause', 'reset',
     'q1-sign', 'q2-sign', 'btn-grav',
     'm-f', 'm-verdict', 'm-r', 'm-a1', 'm-a2', 'm-fg', 'm-ratio',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('q1m', function (v) { S.q1m = v; parkIfNotReleased(); }, function (v) { return U.fmt(v, 1) + ' \u00b5C'; });
    K.bindSlider('q2m', function (v) { S.q2m = v; parkIfNotReleased(); }, function (v) { return U.fmt(v, 1) + ' \u00b5C'; });
    K.bindSlider('r', function (v) { S.rSet = v; parkIfNotReleased(); }, function (v) { return U.fmt(v * 100, 1) + ' cm'; });
    K.bindSlider('mass', function (v) { S.mass = v; update(); }, function (v) { return U.fmt(v, 1) + ' g each'; });

    if (G['q1-sign']) G['q1-sign'].addEventListener('click', function () { S.q1s *= -1; parkIfNotReleased(); });
    if (G['q2-sign']) G['q2-sign'].addEventListener('click', function () { S.q2s *= -1; parkIfNotReleased(); });
    if (G['btn-grav']) G['btn-grav'].addEventListener('click', function () {
      S.grav = !S.grav;
      G['btn-grav'].className = 'btn ' + (S.grav ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
      update();
    });

    loop = K.makeLoop({
      subDt: 1 / 240,
      step: step,
      draw: draw
    });
    var btns = K.runButtons({
      onRun: function () {
        if (!S.released) release();
        S.running = true; loop.start(); btns.set('running');
      },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else { S.running = true; loop.start(); }
        btns.set(S.running ? 'running' : 'paused'); draw();
      },
      onReset: function () {
        loop.stop(); S.running = false; S.released = false;
        S.x1 = -S.rSet / 2; S.x2 = S.rSet / 2; S.v1 = S.v2 = 0; S.t = 0;
        btns.set('idle'); update();
      }
    });
    btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var f = P.forceMag(q1(), q2(), rNow());
        return {
          actual: f, unit: 'N', digits: 2,
          note: 'F = k q\u2081 q\u2082 / r\u00b2 = 8.99\u00d710\u2079 \u00d7 (' + U.fmt(S.q1m, 1) + '\u00d710\u207b\u2076) \u00d7 (' +
            U.fmt(S.q2m, 1) + '\u00d710\u207b\u2076) / (' + U.fmt(rNow(), 3) + ')\u00b2. With the recommended defaults (+2.0 \u00b5C, +3.0 \u00b5C, r = 5.0 cm) this is 21.58 N.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Coulomb\u2019s law \u2014 check your understanding',
        questions: [
          {
            q: 'Two charges attract with 4.0 N at a separation of 10 cm. Pulled apart to 20 cm, the force becomes',
            options: ['8.0 N', '2.0 N', '1.0 N', '4.0 N (unchanged)'],
            answer: 2,
            explain: 'Inverse square: doubling r divides F by 2\u00b2 = 4, so 4.0 N \u2192 1.0 N. Watch the marker slide down the straight log F\u2013log r line of slope \u22122 in the graph.'
          },
          {
            q: 'Two 1 kg metal spheres 1 m apart each carry +1 \u00b5C. Compared with their electrostatic repulsion, their gravitational attraction is about',
            options: ['10\u00b9\u2070 times stronger', 'roughly equal', 'about 10\u00b9\u2074 times weaker', 'exactly zero'],
            answer: 2,
            explain: 'F_e = 8.99\u00d710\u2079 \u00d7 10\u207b\u00b9\u00b2/1\u00b2 \u2248 9\u00d710\u207b\u00b3 N while F_g = 6.67\u00d710\u207b\u00b9\u00b9 N \u2014 gravity loses by a factor of order 10\u00b9\u00b3\u201310\u00b9\u2074. Toggle the gravity comparison to see the ledger.'
          },
          {
            q: 'Charges q\u2081 = +2 \u00b5C and q\u2082 = \u22123 \u00b5C sit 5 cm apart. The magnitude of the force',
            options: ['is negative because one charge is negative', 'is 21.58 N, attractive', 'is 21.58 N, repulsive', 'cannot be found without the masses'],
            answer: 1,
            explain: 'The sign of q\u2081q\u2082 only decides direction: negative product \u2192 attraction. The magnitude is k|q\u2081q\u2082|/r\u00b2 = 8.99\u00d710\u2079 \u00d7 6\u00d710\u207b\u00b9\u00b2 / 2.5\u00d710\u207b\u00b3 = 21.58 N either way.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    window.addEventListener('resize', draw);
    parkIfNotReleased();
  });

  function parkIfNotReleased() {
    if (!S.released) {
      S.x1 = -S.rSet / 2; S.x2 = S.rSet / 2; S.v1 = S.v2 = 0;
    }
    update();
  }

  function release() {
    S.released = true;
    U.toast('Charges released \u2014 they now accelerate under F = kq\u2081q\u2082/r\u00b2 (slow motion \u00d720).', 'info');
  }

  /** One physics substep: mutual force, a = F/m, semi-implicit Euler. */
  function step(dt) {
    var simDt = dt / 20;   // slow motion x20
    var m = S.mass / 1000;
    var f1 = P.forceOnTarget(q1(), S.x1, 0, q2(), S.x2, 0);
    var f2 = P.forceOnTarget(q2(), S.x2, 0, q1(), S.x1, 0);
    S.v1 += (f1.x / m) * simDt;
    S.v2 += (f2.x / m) * simDt;
    S.x1 += S.v1 * simDt;
    S.x2 += S.v2 * simDt;
    S.t += simDt;
    if (rNow() < 0.008) {
      U.toast('Contact \u2014 the spheres touch at r \u2248 8 mm. Pause and Reset to separate them again.', 'warn');
      return false;
    }
    if (S.x1 < -VIEW / 2 - 0.1 || S.x2 > VIEW / 2 + 0.1 || S.x1 > VIEW / 2 + 0.1 || S.x2 < -VIEW / 2 - 0.1) {
      U.toast('A charge left the bench \u2014 the inverse-square force wins in the end. Reset to try again.', 'warn');
      return false;
    }
    update();
    return true;
  }

  function update() {
    var r = rNow();
    var fs = P.forceSigned(q1(), q2(), r);
    var fmag = Math.abs(fs);
    var m = S.mass / 1000;
    if (G['m-f']) {
      G['m-f'].innerHTML = U.sci(fmag, 3) + ' <span class="unit">N</span>';
      G['m-verdict'].innerHTML = (fmag < 1e-12 ? 'zero force' : fs > 0 ? 'repulsive (push)' : 'attractive (pull)');
      G['m-r'].innerHTML = U.fmt(r * 100, 2) + ' <span class="unit">cm</span>';
      G['m-a1'].innerHTML = U.sci(fmag / m, 3) + ' <span class="unit">m/s\u00b2</span>';
      G['m-a2'].innerHTML = U.sci(fmag / m, 3) + ' <span class="unit">m/s\u00b2</span>';
      var fg = P.gravityMag(1, 1, r);
      G['m-fg'].innerHTML = U.sci(fg, 3) + ' <span class="unit">N</span>';
      G['m-ratio'].innerHTML = fmag > 0 && fg > 0 ? csciDom(fmag / fg) : '\u2014';
    }
    if (G['q1-sign']) G['q1-sign'].innerHTML = S.q1s > 0 ? 'sign: positive +' : 'sign: negative \u2212';
    if (G['q2-sign']) G['q2-sign'].innerHTML = S.q2s > 0 ? 'sign: positive +' : 'sign: negative \u2212';
    if (G['sim-badge']) {
      G['sim-badge'].textContent = (S.released ? (S.running ? 'released \u00b7 slow motion \u00d720' : 'released \u00b7 paused') : 'parked on the slider positions') +
        ' \u00b7 F = ' + csci(fmag, 2) + ' N \u00b7 r = ' + U.fmt(r * 100, 1) + ' cm';
    }
    if (graph) {
      var theory = P.logSample(q1(), q2(), R_MIN, R_MAX, 40);
      var meas = [];
      for (var i = 0; i <= 40; i++) {
        var rr = R_MIN * Math.pow(R_MAX / R_MIN, i / 40);
        meas.push({ x: Math.log10(rr), y: Math.log10(Math.max(P.forceMag(q1(), q2(), rr), 1e-12)) });
      }
      graph.setSeries([
        { points: meas, color: '#FF6B50', label: 'log\u2081\u2080 F vs log\u2081\u2080 r (slope \u22122)' }
      ], { xLabel: 'log\u2081\u2080 r (m)', yLabel: 'log\u2081\u2080 F (N)' });
      if (fmag > 0) graph.setMarker(Math.log10(r), Math.log10(fmag), '#172747');
      graph.draw();
    }
    draw();
  }

  function csciDom(v) {
    return U.sci(v, 2);
  }

  /* ------------------------------ rendering ------------------------------ */

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var cy = Math.round(H * 0.5);
    var scale = (W - 120) / VIEW;     // px per metre
    var X = function (x) { return W / 2 + x * scale; };

    // track
    ctx.strokeStyle = 'rgba(23,39,71,.18)'; ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(40, cy); ctx.lineTo(W - 40, cy); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#4A5A75'; ctx.font = '11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    [-0.2, -0.1, 0, 0.1, 0.2].forEach(function (tick) {
      ctx.fillText((tick * 100) + '', X(tick), cy + 16);
      ctx.beginPath(); ctx.moveTo(X(tick), cy - 4); ctx.lineTo(X(tick), cy + 4);
      ctx.strokeStyle = '#B9C4D6'; ctx.stroke();
    });

    var r = rNow();
    var fs = P.forceSigned(q1(), q2(), r);
    var fmag = Math.abs(fs);

    // charges
    var rad1 = 14 + 6 * Math.sqrt(S.q1m / 10), rad2 = 14 + 6 * Math.sqrt(S.q2m / 10);
    drawCharge(ctx, X(S.x1), cy, rad1, S.q1s, S.q1m, 'q\u2081');
    drawCharge(ctx, X(S.x2), cy, rad2, S.q2s, S.q2m, 'q\u2082');

    // force arrows: equal and opposite, length ~ log-scaled
    if (fmag > 1e-9) {
      var len = 26 + 44 * U.clamp((Math.log10(fmag) + 6) / 8, 0.05, 1);
      var dir = fs > 0 ? -1 : 1;   // on q1: repulsion pushes -x
      arrow(ctx, X(S.x1), cy - rad1 - 10, dir * len, 0, '#D94F38', 'F\u2081 = ' + csci(fmag, 2) + ' N');
      arrow(ctx, X(S.x2), cy - rad2 - 10, -dir * len, 0, '#D94F38', 'F\u2082 = ' + csci(fmag, 2) + ' N');
    }

    // separation ruler
    var ry = cy + 44;
    ctx.strokeStyle = '#D94F38'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(X(S.x1), ry); ctx.lineTo(X(S.x2), ry); ctx.stroke();
    [S.x1, S.x2].forEach(function (xx) {
      ctx.beginPath(); ctx.moveTo(X(xx), ry - 6); ctx.lineTo(X(xx), ry + 6); ctx.stroke();
    });
    ctx.fillStyle = '#D94F38'; ctx.font = '600 12px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('r = ' + U.fmt(r * 100, 1) + ' cm', (X(S.x1) + X(S.x2)) / 2, ry + 9);

    // gravity stub (exaggerated, when comparison is on)
    if (S.grav) {
      ctx.strokeStyle = '#4A5A75'; ctx.lineWidth = 2;
      arrow(ctx, X(S.x1), cy + rad1 + 12, 14, 0, '#4A5A75', '');
      arrow(ctx, X(S.x2), cy + rad2 + 12, -14, 0, '#4A5A75', '');
      ctx.fillStyle = '#3E4F6D'; ctx.font = '600 10.5px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText('gravity (exaggerated stub \u2014 true length would be invisible)', W / 2, ry + 34);
    }
  }

  function drawCharge(ctx, px, py, rad, sgn, mag, label) {
    ctx.fillStyle = sgn > 0 ? '#FF6B50' : '#8DB5F4';
    ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(23,39,71,.35)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '700 ' + Math.round(rad * 0.9) + 'px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(sgn > 0 ? '+' : '\u2212', px, py + 1);
    ctx.fillStyle = '#172747'; ctx.font = '700 12px ui-monospace, monospace';
    ctx.textBaseline = 'bottom';
    ctx.fillText(label + ' = ' + (sgn > 0 ? '+' : '\u2212') + U.fmt(mag, 1) + ' \u00b5C', px, py - rad - 6);
  }

  function arrow(ctx, x, y, dx, dy, color, label) {
    var L = Math.hypot(dx, dy);
    if (L < 2) return;
    var ux = dx / L, uy = dy / L;
    var hx = x + dx, hy = y + dy;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx - ux * 9 - uy * 4.5, hy - uy * 9 + ux * 4.5);
    ctx.lineTo(hx - ux * 9 + uy * 4.5, hy - uy * 9 - ux * 4.5);
    ctx.closePath(); ctx.fill();
    if (label) {
      ctx.font = '600 11px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText(label, x + dx / 2, y - 5);
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
