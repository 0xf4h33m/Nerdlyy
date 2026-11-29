/* Nerdlyy — Simultaneity Lab app: Einstein's train and lightning.
   Strikes at both ends simultaneous in the GROUND frame; two coral light
   spheres expand at c; the mid-train rider meets the front sphere first,
   the mid-track ground observer receives both together. The animation is a
   linear time-warp of the exact Lorentz-transform times (constant displayed
   speeds, fixed duration); all verdicts come from the pure physics module. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.simultaneity, K = N.labkit;
  var LAB = 'simultaneity';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var C = P.C;
  var DUR = 4.5;   /* display seconds for the whole flight (0 .. tR) */

  var CLR = {
    ink: '#172747', soft: '#3E4F6D', gray: '#4A5A75', track: '#E7E1D5',
    coral: '#FF6B50', coralDeep: '#D94F38', blue: '#8DB5F4', blueDeep: '#5B8DEF',
    mint: '#3FA98B'
  };

  var S = { beta: 0.5, L0: 600, t: 0, running: false, done: false };
  var G = {}, loop, btns;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'beta', 'beta-val', 'L0', 'L0-val', 'run', 'pause', 'reset',
     'm-gamma', 'm-L', 'm-tf', 'm-tr', 'm-tg', 'm-gap',
     'verdict-ground', 'verdict-train',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('beta', function (v) { S.beta = v; resetSim(); update(); },
      function (v) { return U.fmt(v, 2) + ' c'; });
    K.bindSlider('L0', function (v) { S.L0 = v; resetSim(); update(); },
      function (v) { return U.fmt(v, 0) + ' m'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        S.t += dt * (tR() / DUR);
        if (S.t >= tR()) { S.t = tR(); S.done = true; return false; }
        return true;
      },
      draw: draw,
      onDone: function () { S.running = false; btns.set('done'); draw(); }
    });

    btns = K.runButtons({
      onRun: function () {
        if (S.done || S.t >= tR()) resetSim();
        S.running = true; loop.start(); btns.set('running');
      },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else { S.running = true; loop.start(); }
        btns.set(S.running ? 'running' : 'paused'); draw();
      },
      onReset: function () { resetSim(); btns.set('idle'); draw(); }
    });

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var gapUs = P.trainArrivalGap(S.beta, S.L0) * 1e6;
        return {
          actual: gapUs, unit: '\u00b5s', digits: 2,
          note: 'vL\u2080/c\u00b2 = ' + U.fmt(S.beta, 2) + ' \u00d7 ' + U.fmt(S.L0, 0) +
            ' m / (2.998 \u00d7 10\u2078 m/s)\u00b2 = ' + U.fmt(gapUs, 2) +
            ' \u00b5s on the rider\u2019s own clock. In the ground frame the same two arrival events are separated by ' +
            U.fmt(P.groundArrivalGap(S.beta, P.contractedLength(S.L0, S.beta)) * 1e6, 2) +
            ' \u00b5s \u2014 longer, because the ground sees the rider\u2019s clock running slow.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Relativity of simultaneity — check your understanding',
        questions: [
          {
            q: 'The lightning strikes are simultaneous in the ground frame. The rider at the middle of the train receives',
            options: ['both flashes together', 'the front flash first', 'the rear flash first', 'no flash at all'],
            answer: 1,
            explain: 'The rider moves toward the front strike\u2019s emission point and away from the rear one, so the front light has less distance to close: t\u2091 = (L/2)/(c+v) beats t\u1d63 = (L/2)/(c\u2212v). Being equidistant from both ends in the train frame, the rider concludes the front strike happened earlier.'
          },
          {
            q: 'The ground observer at the middle of the track receives both flashes together because',
            options: [
              'light travels faster toward stationary observers',
              'the strikes were simultaneous in her frame and she is equidistant from both',
              'the train shields one of the flashes',
              'she subconsciously averages her measurements'
            ],
            answer: 1,
            explain: 'Simultaneous emission, equal distances L/2 each way, one speed c: equal flight times. Her verdict "simultaneous" is exactly as valid as the rider\u2019s "front first".'
          },
          {
            q: 'With L\u2080 = 600 m and v = 0.5c, the rider\u2019s clock shows the two arrivals separated by about',
            options: ['0.5 \u00b5s', '1.0 \u00b5s', '2.0 \u00b5s', '6.0 \u00b5s'],
            answer: 1,
            explain: 'vL\u2080/c\u00b2 = (0.5 \u00d7 600 m)/(3.0 \u00d7 10\u2078 m/s) = 300/3 \u00d7 10\u2078 \u2248 1.0 \u00d7 10\u207b\u2076 s = 1.0 \u00b5s. Doubling the speed or the length doubles the disagreement.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); });
    window.addEventListener('resize', draw);
    if (!REDUCED) { S.running = true; loop.start(); btns.set('running'); }
    update();
  });

  function tR() { return P.rearArrival(S.beta, P.contractedLength(S.L0, S.beta)); }
  function resetSim() { S.t = 0; S.done = false; }

  function update() {
    var g = P.gamma(S.beta);
    var L = P.contractedLength(S.L0, S.beta);
    var tF = P.frontArrival(S.beta, L);
    var tRv = tR();
    var tG = P.groundObserverArrival(L);
    if (G['m-gamma']) {
      G['m-gamma'].innerHTML = U.fmt(g, 4);
      G['m-L'].innerHTML = U.fmt(L, 1) + ' <span class="unit">m</span>';
      G['m-tf'].innerHTML = U.fmt(tF * 1e6, 2) + ' <span class="unit">\u00b5s</span>';
      G['m-tr'].innerHTML = U.fmt(tRv * 1e6, 2) + ' <span class="unit">\u00b5s</span>';
      G['m-tg'].innerHTML = U.fmt(tG * 1e6, 2) + ' <span class="unit">\u00b5s (both)</span>';
      G['m-gap'].innerHTML = U.fmt(P.trainArrivalGap(S.beta, S.L0) * 1e6, 2) + ' <span class="unit">\u00b5s</span>';
    }
    verdicts(tF, tRv, tG);
    draw();
  }

  function verdicts(tF, tRv, tG) {
    var t = S.t;
    if (G['verdict-ground']) {
      if (t < tG) G['verdict-ground'].textContent = 'flashes still in flight\u2026';
      else G['verdict-ground'].innerHTML = 'Both flashes arrived together at t = ' + U.fmt(tG * 1e6, 2) +
        ' \u00b5s \u2014 equidistant strikes, simultaneous in my frame. Verdict: <strong>simultaneous</strong>.';
    }
    if (G['verdict-train']) {
      if (t < tF) G['verdict-train'].textContent = 'flashes still in flight\u2026';
      else if (t < tRv) G['verdict-train'].innerHTML = 'Front flash received at ' + U.fmt(tF * 1e6, 2) +
        ' \u00b5s \u2014 rear flash still coming\u2026';
      else G['verdict-train'].innerHTML = 'Front flash at ' + U.fmt(tF * 1e6, 2) + ' \u00b5s, rear flash at ' +
        U.fmt(tRv * 1e6, 2) + ' \u00b5s \u2014 the front led by ' + U.fmt(P.trainArrivalGap(S.beta, S.L0) * 1e6, 2) +
        ' \u00b5s on my clock (ground clock: ' + U.fmt((tRv - tF) * 1e6, 2) + ' \u00b5s). Verdict: <strong>front first</strong>.';
    }
  }

  /* ---------- drawing (ground frame view) ---------- */
  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);

    var g = P.gamma(S.beta), L = P.contractedLength(S.L0, S.beta);
    var tF = P.frontArrival(S.beta, L), tRv = tR(), tG = P.groundObserverArrival(L);
    var cx = W * 0.5, cy = Math.round(H * 0.70);            /* track level */
    var pxm = (W * 0.46) / (S.L0 / 2);                       /* px per metre (L0 always fits) */
    var t = S.t;
    var riderXm = S.beta * C * t;                            /* rider position, metres from centre */

    /* track */
    ctx.strokeStyle = CLR.gray; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(W, cy); ctx.stroke();
    ctx.strokeStyle = 'rgba(141,153,173,.5)'; ctx.lineWidth = 1;
    for (var x = 10; x < W; x += 24) { ctx.beginPath(); ctx.moveTo(x, cy); ctx.lineTo(x, cy + 8); ctx.stroke(); }

    /* scorch marks at the strike points (fixed ground events) */
    [1, -1].forEach(function (s) {
      var sx = cx + s * (L / 2) * pxm;
      ctx.strokeStyle = CLR.coralDeep; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(sx - 7, cy + 2); ctx.lineTo(sx + 7, cy + 2); ctx.stroke();
    });

    /* lightning bolts, fading after the strike instant */
    var boltAlpha = Math.max(0, 1 - t / (tRv * 0.22));
    if (boltAlpha > 0.02) {
      [1, -1].forEach(function (s) {
        var sx = cx + s * (L / 2) * pxm;
        drawBolt(ctx, sx, cy - 14, boltAlpha, s > 0 ? 'front strike' : 'rear strike');
      });
    }

    /* expanding light spheres (coral), centre fixed at each strike point */
    [1, -1].forEach(function (s) {
      var r = C * t * pxm;
      if (r <= 0.5) return;
      ctx.strokeStyle = CLR.coral; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(cx + s * (L / 2) * pxm, cy - 46, r, 0, Math.PI * 2); ctx.stroke();
      if (r > 14) {
        ctx.strokeStyle = 'rgba(255,107,80,.38)';
        ctx.beginPath(); ctx.arc(cx + s * (L / 2) * pxm, cy - 46, r * 0.66, 0, Math.PI * 2); ctx.stroke();
      }
    });

    /* train (contracted), rider at its midpoint */
    var trainX = cx + riderXm * pxm, trainW = L * pxm, trainH = 30;
    ctx.fillStyle = CLR.blue; ctx.strokeStyle = CLR.blueDeep; ctx.lineWidth = 1.6;
    roundRect(ctx, trainX - trainW / 2, cy - trainH - 10, trainW, trainH, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff';
    var nw = 4, pad = 8;
    for (var i = 0; i < nw; i++) {
      var ww = (trainW - 2 * pad - (nw - 1) * 5) / nw;
      ctx.fillRect(trainX - trainW / 2 + pad + i * (ww + 5), cy - trainH - 3, ww, 10);
    }
    ctx.fillStyle = CLR.ink;
    [trainX - trainW * 0.3, trainX + trainW * 0.3].forEach(function (wx) {
      ctx.beginPath(); ctx.arc(wx, cy - 5, 4.5, 0, Math.PI * 2); ctx.fill();
    });
    /* rider marker at train centre */
    ctx.fillStyle = CLR.coralDeep;
    ctx.beginPath(); ctx.arc(trainX, cy - trainH / 2 - 10, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = CLR.soft; ctx.font = '600 10.5px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center';
    ctx.fillText('mid-train rider', trainX, cy - trainH - 22);

    /* ground observer at centre */
    drawObserver(ctx, cx, cy, CLR.ink, 'ground observer');

    /* arrival flash markers */
    if (t >= tF) burst(ctx, cx + S.beta * C * tF * pxm, cy - trainH / 2 - 10);
    if (t >= tG) burst(ctx, cx, cy - 30);
    if (t >= tRv) burst(ctx, cx + S.beta * C * tRv * pxm, cy - trainH / 2 - 10);

    /* length annotation */
    ctx.strokeStyle = 'rgba(91,107,132,.75)'; ctx.lineWidth = 1.2; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(cx - (L / 2) * pxm, cy + 26); ctx.lineTo(cx + (L / 2) * pxm, cy + 26); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = CLR.soft; ctx.font = '600 11px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center';
    ctx.fillText('train length in ground frame L = L\u2080/\u03b3 = ' + U.fmt(L, 0) + ' m', cx, cy + 42);
    ctx.textAlign = 'left';

    if (G['sim-badge']) {
      var slow = tRv / DUR;
      G['sim-badge'].textContent = (S.done ? 'Complete' : S.running ? 'Running' : 'Paused') +
        ' \u00b7 v = ' + U.fmt(S.beta, 2) + 'c \u00b7 L\u2080 = ' + U.fmt(S.L0, 0) + ' m \u00b7 \u03b3 = ' + U.fmt(g, 3) +
        ' \u00b7 slow-motion \u00d7' + U.sci(1 / slow, 1);
    }
  }

  function drawBolt(ctx, x, y, alpha, label) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = CLR.coralDeep; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 5, y - 34); ctx.lineTo(x + 3, y - 18); ctx.lineTo(x - 2, y - 16); ctx.lineTo(x + 6, y);
    ctx.stroke();
    ctx.fillStyle = CLR.coralDeep; ctx.font = '600 10.5px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center';
    ctx.fillText(label, x, y - 42);
    ctx.restore();
    ctx.textAlign = 'left';
  }

  function drawObserver(ctx, x, groundY, color) {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, groundY - 34, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, groundY - 29); ctx.lineTo(x, groundY - 14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, groundY - 14); ctx.lineTo(x - 5, groundY); ctx.moveTo(x, groundY - 14); ctx.lineTo(x + 5, groundY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, groundY - 25); ctx.lineTo(x + 8, groundY - 19); ctx.moveTo(x, groundY - 25); ctx.lineTo(x - 8, groundY - 19); ctx.stroke();
    ctx.font = '600 10.5px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center';
    ctx.fillText('ground observer', x, groundY + 22);
    ctx.textAlign = 'left';
  }

  function burst(ctx, x, y) {
    ctx.strokeStyle = CLR.coral; ctx.lineWidth = 2.4;
    for (var a = 0; a < 8; a++) {
      var ang = a * Math.PI / 4 + 0.39;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(ang) * 5, y + Math.sin(ang) * 5);
      ctx.lineTo(x + Math.cos(ang) * 12, y + Math.sin(ang) * 12);
      ctx.stroke();
    }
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
