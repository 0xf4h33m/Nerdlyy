/* Nerdlyy — Light Clock Lab app: time dilation on a rail cart.
   Ground frame view, animated in "ground ticks": the ground's own identical
   light clock (ink photon, vertical bounce) completes one round trip every
   TG display seconds; the cart's clock (coral photon) traces diagonals and
   completes a round trip every gamma*TG — slower by exactly 1/gamma. The
   zigzag geometry is drawn to scale: cart advance per half cart-tick is
   gamma*beta*D, so the diagonal is gamma*D long, as the derivation demands.
   All numbers come from js/physics/light-clock.js (pure). */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.lightClock, K = N.labkit;
  var LAB = 'light-clock';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var C = P.C;
  var TG = 2.2;      /* display seconds per GROUND clock round trip */

  var CLR = {
    ink: '#172747', soft: '#3E4F6D', gray: '#4A5A75', track: '#E7E1D5',
    coral: '#FF6B50', coralDeep: '#D94F38', blue: '#8DB5F4', blueDeep: '#5B8DEF',
    mint: '#3FA98B'
  };

  var S = { beta: 0.6, D: 1, t: 0, running: false, trail: [], wrapBase: 0 };
  var G = {}, loop, btns, graph;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'beta', 'beta-val', 'D', 'D-val', 'run', 'pause', 'reset',
     'm-gamma', 'm-tau', 'm-dt', 'm-diag', 'm-cart', 'm-ground', 'deriv-sub',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'graph-canvas'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('beta', function (v) { S.beta = v; update(); }, function (v) { return U.fmt(v, 2) + ' c'; });
    K.bindSlider('D', function (v) { S.D = v; update(); }, function (v) { return U.fmt(v, 2) + ' m'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        S.t += dt;
        if (S.t > 1e6) S.t = 0;
        return true;
      },
      draw: draw
    });

    btns = K.runButtons({
      onRun: function () { S.running = true; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else { S.running = true; loop.start(); }
        btns.set(S.running ? 'running' : 'paused'); draw();
      },
      onReset: function () { loop.stop(); S.running = false; S.t = 0; S.trail = []; S.wrapBase = 0; btns.set('idle'); draw(); }
    });

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var g = P.gamma(0.8);
        return {
          actual: g * 1.0, unit: 's', digits: 3,
          note: '\u03b3 at 0.8c = 1/\u221a(1 \u2212 0.64) = 1.667, so \u0394t = \u03b3\u0394\u03c4 = 1.667 \u00d7 1.00 s. The moving clock needs 1.667 ground seconds to log one of its own seconds \u2014 set the slider to 0.80c and compare the tick readouts.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Time dilation — check your understanding',
        questions: [
          {
            q: 'A light clock ticks once per 1.0 s in its own rest frame while moving past at 0.8c. The laboratory measures between its ticks',
            options: ['0.60 s', '1.0 s', '1.67 s', '0.80 s'],
            answer: 2,
            explain: '\u03b3 = 1/\u221a(1 \u2212 0.64) = 1.667, so \u0394t = \u03b3\u0394\u03c4 = 1.67 s. The frame in which the clock moves always measures the longer interval; the proper time \u0394\u03c4 is the shortest.'
          },
          {
            q: 'Why does the photon\u2019s ground-frame path matter in the derivation?',
            options: [
              'It shows light speeding up to keep the tick constant',
              'The diagonal path is longer than 2D, and since light still travels it at c, the tick must last longer',
              'It proves the mirrors get closer together at high speed',
              'It has no role — the result is postulated'
            ],
            answer: 1,
            explain: 'That is the whole derivation: Pythagoras gives (c\u0394t/2)\u00b2 = D\u00b2 + (v\u0394t/2)\u00b2, a longer path at the same speed c, hence a longer tick. No property of the clock changes — the geometry of light does.'
          },
          {
            q: 'Which observation most directly confirms time dilation with a known \u03b3?',
            options: [
              'Sea-level muons from cosmic rays living \u2248 10\u00d7 their rest-frame 2.2 \u00b5s lifetime at 0.995c',
              'Rivers flowing faster downstream',
              'A tuning fork sounding flat on a train',
              'Days getting longer in summer'
            ],
            answer: 0,
            explain: 'At 0.995c, \u03b3 = 10.0: the muon\u2019s internal clock runs tenfold slow for us, stretching its range from 0.66 km to 6.6 km. CERN storage-ring muons and GPS clocks repeat the same test with even better precision.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    window.addEventListener('resize', draw);
    if (!REDUCED) { S.running = true; loop.start(); btns.set('running'); }
    update();
  });

  function update() {
    var g = P.gamma(S.beta);
    var tau = P.properTick(S.D);
    var dt = P.groundTick(S.beta, S.D);
    if (G['m-gamma']) {
      G['m-gamma'].innerHTML = U.fmt(g, 4);
      G['m-tau'].innerHTML = U.fmt(tau * 1e9, 2) + ' <span class="unit">ns</span>';
      G['m-dt'].innerHTML = U.fmt(dt * 1e9, 2) + ' <span class="unit">ns</span>';
      G['m-diag'].innerHTML = U.fmt(P.diagonalLength(S.beta, S.D), 2) + ' <span class="unit">m (vs D = ' + U.fmt(S.D, 2) + ' m)</span>';
    }
    if (G['deriv-sub']) {
      G['deriv-sub'].innerHTML = 'Step 5 — your numbers: \u03b2 = ' + U.fmt(S.beta, 2) + ' \u2192 \u03b3 = ' + U.fmt(g, 4) +
        ', so \u0394t = \u03b3\u0394\u03c4 = ' + U.fmt(g, 3) + ' \u00d7 ' + U.fmt(tau * 1e9, 2) + ' ns = ' + U.fmt(dt * 1e9, 2) +
        ' ns. The diagonal the photon must cover is \u03b3D = ' + U.fmt(P.diagonalLength(S.beta, S.D), 2) +
        ' m against D = ' + U.fmt(S.D, 2) + ' m \u2014 a longer path at the same speed c means a longer tick.';
    }
    if (graph) {
      var pts = [];
      for (var b = 0; b <= 0.99001; b += 0.01) pts.push({ x: b, y: P.gamma(b) });
      graph.setSeries([{ points: pts, color: '#FF6B50', label: '\u03b3(\u03b2)' }],
        { xLabel: 'Speed v/c', yLabel: 'Lorentz factor \u03b3' });
      graph.setMarker(S.beta, g, '#172747');
      graph.draw();
    }
    draw();
  }

  /* ---------- drawing (ground frame) ---------- */
  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);

    var g = P.gamma(S.beta);
    var railY = Math.round(H * 0.82);
    var Dpx = Math.min(96, Math.max(56, H * 0.24));      /* mirror separation in px */
    var cartH = 26;

    /* rail */
    ctx.strokeStyle = CLR.gray; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, railY); ctx.lineTo(W, railY); ctx.stroke();
    ctx.strokeStyle = 'rgba(141,153,173,.5)'; ctx.lineWidth = 1;
    for (var x = 10; x < W; x += 24) { ctx.beginPath(); ctx.moveTo(x, railY); ctx.lineTo(x, railY + 8); ctx.stroke(); }

    /* ---- ground reference clock (identical, at rest) on the left ---- */
    var refX = Math.max(70, W * 0.09);
    var refCy = railY - cartH - Dpx / 2 - 14;
    drawClockFrame(ctx, refX, refCy, Dpx, 'ground clock (at rest)');
    var yRef = (Dpx / 2) * Math.cos(2 * Math.PI * S.t / TG);
    ctx.fillStyle = CLR.ink;
    ctx.beginPath(); ctx.arc(refX, refCy - yRef, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(23,39,71,.35)'; ctx.lineWidth = 1.6; ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.moveTo(refX, refCy - Dpx / 2); ctx.lineTo(refX, refCy + Dpx / 2); ctx.stroke();
    ctx.setLineDash([]);

    /* ---- the cart with its moving light clock ---- */
    var vDisp = 2 * S.beta * Dpx / TG;                    /* px per display second (to scale) */
    var worldW = W - 40;
    var cartX = ((S.wrapBase + vDisp * S.t) % (worldW + 120)) - 60 + 20;   /* wraps around */
    var cartCy = railY - cartH - Dpx / 2 - 14;
    /* cart body */
    ctx.fillStyle = CLR.blue; ctx.strokeStyle = CLR.blueDeep; ctx.lineWidth = 1.6;
    roundRect(ctx, cartX - 54, railY - cartH, 108, cartH, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = CLR.ink;
    [cartX - 30, cartX + 30].forEach(function (wx) {
      ctx.beginPath(); ctx.arc(wx, railY - 5, 4.5, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = CLR.soft; ctx.font = '600 10.5px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center';
    ctx.fillText('cart \u00b7 v = ' + U.fmt(S.beta, 2) + 'c', cartX, railY + 22);

    /* clock on the cart */
    drawClockFrame(ctx, cartX, cartCy, Dpx, 'cart\u2019s light clock (moving)');
    var cartPeriod = g * TG;                             /* ground-frame round trip of the moving clock */
    var yCart = (Dpx / 2) * Math.cos(2 * Math.PI * S.t / cartPeriod);

    /* photon trail (the zigzag) */
    S.trail.push({ x: cartX, y: cartCy - yCart, t: S.t });
    while (S.trail.length && S.t - S.trail[0].t > cartPeriod * 1.05) S.trail.shift();
    ctx.strokeStyle = CLR.coral; ctx.lineWidth = 1.8; ctx.setLineDash([5, 4]);
    ctx.beginPath();
    S.trail.forEach(function (p, i) { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
    ctx.stroke();
    ctx.setLineDash([]);

    /* photon */
    ctx.fillStyle = CLR.coralDeep;
    ctx.beginPath(); ctx.arc(cartX, cartCy - yCart, 5, 0, Math.PI * 2); ctx.fill();
    /* glow ring on bounce instants (y extremum) */
    var phase = (S.t % (cartPeriod / 2)) / (cartPeriod / 2);
    if (phase < 0.12) {
      ctx.strokeStyle = CLR.coral; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cartX, cartCy - yCart, 10 + phase * 40, 0, Math.PI * 2); ctx.stroke();
    }

    /* ---- tick comparison ---- */
    var cartT = S.t / cartPeriod, groundT = S.t / TG;
    if (G['m-cart']) {
      G['m-cart'].innerHTML = U.fmt(cartT, 2) + ' <span class="unit">ticks (moving clock)</span>';
      G['m-ground'].innerHTML = U.fmt(groundT, 2) + ' <span class="unit">ticks (ground clock)</span>';
    }

    if (G['sim-badge']) {
      var tauReal = P.properTick(S.D);
      G['sim-badge'].textContent = (S.running ? 'Running' : 'Paused') +
        ' \u00b7 v = ' + U.fmt(S.beta, 2) + 'c \u00b7 \u03b3 = ' + U.fmt(g, 3) +
        ' \u00b7 ground sees the cart clock tick every ' + U.fmt(P.groundTick(S.beta, S.D) * 1e9, 2) + ' ns' +
        ' \u00b7 slow-motion \u00d7' + U.sci(TG / (g * tauReal), 1);
    }
  }

  function drawClockFrame(ctx, cx, cy, Dpx, label) {
    /* mirrors */
    ctx.fillStyle = CLR.ink;
    ctx.fillRect(cx - 26, cy - Dpx / 2 - 5, 52, 6);
    ctx.fillRect(cx - 26, cy + Dpx / 2 - 1, 52, 6);
    /* posts */
    ctx.strokeStyle = 'rgba(23,39,71,.4)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(cx - 26, cy - Dpx / 2); ctx.lineTo(cx - 26, cy + Dpx / 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 26, cy - Dpx / 2); ctx.lineTo(cx + 26, cy + Dpx / 2); ctx.stroke();
    /* label */
    ctx.fillStyle = CLR.soft; ctx.font = '600 10.5px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, cy - Dpx / 2 - 16);
    ctx.textAlign = 'left';
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
})(window.NERDLYY = window.NERDLYY || {});
