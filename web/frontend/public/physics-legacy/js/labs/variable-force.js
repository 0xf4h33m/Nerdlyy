/* Nerdlyy — Variable Force Workbench: stretch a spring, watch the work
   accumulate as the shaded area under the live F–x curve. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics['variable-force'], K = N.labkit;
  var LAB = 'variable-force';
  var STRETCH_V = 0.05;      // stretch speed, m/s

  var S = {
    params: { k: 200, xL: 0.4, x: 0.3, beyond: false },
    cur: 0,                  // current extension, m (animated)
    mode: 'idle'
  };
  var G = {}, loop;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'run', 'pause', 'reset', 'allow-beyond',
     'm-k', 'm-x', 'm-f', 'm-w', 'm-naive', 'm-diff', 'm-favg',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('k', setP('k'), function (v) { return U.fmt(v, 0) + ' N/m'; });
    K.bindSlider('xL', setP('xL'), function (v) { return U.fmt(v, 2) + ' m'; });
    K.bindSlider('x', setP('x'), function (v) { return U.fmt(v, 2) + ' m'; });
    if (G['allow-beyond']) G['allow-beyond'].addEventListener('change', function () {
      S.params.beyond = G['allow-beyond'].checked;
      resetSim();
    });

    loop = K.makeLoop({
      subDt: 1 / 120,
      step: function (dt) {
        S.cur += STRETCH_V * dt;
        if (S.cur >= targetX()) { S.cur = targetX(); return false; }
        return true;
      },
      draw: draw,
      onDone: function () {
        S.mode = 'done';
        var p = S.params;
        var w = P.workTo(p.k, S.cur, p.xL);
        var naive = P.hookeWork(p.k, S.cur);
        U.toast('Stretched to ' + U.fmt(S.cur, 2) + ' m: work = ' + U.fmt(w, 2) + ' J' +
          (Math.abs(naive - w) > 0.01 ? ' (½kx\u00b2 would claim ' + U.fmt(naive, 1) + ' J)' : ' — matches ½kx\u00b2 exactly.'), 'ok');
        draw();
      }
    });

    var btns = K.runButtons({
      onRun: function () {
        if (S.mode === 'done') resetSim();
        S.mode = 'running';
        loop.start();
        btns.set('running');
      },
      onPause: function () {
        if (S.mode === 'running') { S.mode = 'paused'; loop.stop(); }
        else if (S.mode === 'paused') { S.mode = 'running'; loop.start(); }
        btns.set(S.mode); draw();
      },
      onReset: function () { resetSim(); btns.set('idle'); }
    });
    btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var p = S.params;
        var x = clampTarget(p.x, p.xL, p.beyond);
        return {
          actual: P.workTo(p.k, x, p.xL), unit: 'J', digits: 2,
          note: 'Area under F(x) from 0 to ' + U.fmt(x, 2) + ' m with k = ' + U.fmt(p.k, 0) + ' N/m' +
            (x <= p.xL + 1e-9 ? ' (inside the elastic limit, so it equals ½kx\u00b2).' : ' (past the limit — the curve has flattened).')
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Variable forces & spring work \u2014 check your understanding',
        questions: [
          {
            q: 'Why does stretching an ideal spring from 0 to x cost ½kx² rather than kx²?',
            options: ['The spring gets easier to stretch as it extends', 'The force starts at zero and only reaches kx at the end, so the average force is kx/2', 'Half the work goes into heating the spring', 'The formula is a convention'],
            answer: 1,
            explain: 'Work = average force \u00d7 distance = (kx/2) \u00d7 x = ½kx\u00b2. Graphically: the area under the F\u2013x line is a triangle, half of the kx-by-x rectangle.'
          },
          {
            q: 'A spring with k = 200 N/m is stretched 0.30 m from its natural length (within the limit). The work done is:',
            options: ['60 J', '30 J', '9.0 J', '18 J'],
            answer: 2,
            explain: 'W = ½kx\u00b2 = ½ \u00d7 200 \u00d7 0.09 = 9.0 J. Watch the shaded triangle reach exactly that area in the lab.'
          },
          {
            q: 'Past the elastic limit, the force–extension curve flattens. Compared with ½kx², the true work to reach the same x is:',
            options: ['larger', 'smaller', 'identical', 'undefined'],
            answer: 1,
            explain: 'A flattened curve has less area under it than the straight Hooke line, so the true work is smaller — and a real spring also fails to return all of it on release (hysteresis).'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); });
    resetSim();
  });

  function clampTarget(x, xL, beyond) { return beyond ? x : Math.min(x, xL); }
  function targetX() { return clampTarget(S.params.x, S.params.xL, S.params.beyond); }

  function setP(key) {
    return function (v) {
      S.params[key] = v;
      resetSim();
    };
  }

  function resetSim() {
    if (loop) loop.stop();
    S.cur = 0; S.mode = 'idle';
    draw();
  }

  function draw() {
    var p = S.params;
    var x = Math.min(S.cur, targetX());
    var F = P.forceAt(p.k, x, p.xL);
    var W = P.workTo(p.k, x, p.xL);
    var naive = P.hookeWork(p.k, x);

    if (G['m-k']) {
      G['m-k'].innerHTML = U.fmt(p.k, 0) + ' <span class="unit">N/m</span>';
      G['m-x'].innerHTML = U.fmt(x, 2) + ' <span class="unit">m</span>';
      G['m-f'].innerHTML = U.fmt(F, 0) + ' <span class="unit">N</span>';
      G['m-w'].innerHTML = U.fmt(W, 2) + ' <span class="unit">J</span>';
      G['m-naive'].innerHTML = U.fmt(naive, 2) + ' <span class="unit">J</span>';
      G['m-diff'].innerHTML = U.fmt(naive - W, 2) + ' <span class="unit">J</span>';
      G['m-favg'].innerHTML = (x > 0 ? U.fmt(P.averageForce(p.k, x, p.xL), 1) : '\u2014') + ' <span class="unit">N</span>';
    }

    drawScene(x, F, W);
    drawGraph(x, F);

    if (G['sim-badge']) {
      G['sim-badge'].textContent =
        S.mode === 'running' ? 'Stretching \u00b7 x = ' + U.fmt(x, 2) + ' m \u00b7 F = ' + U.fmt(F, 0) + ' N'
        : S.mode === 'paused' ? 'Paused at x = ' + U.fmt(x, 2) + ' m'
        : S.mode === 'done' ? 'Held at x = ' + U.fmt(x, 2) + ' m \u00b7 W = ' + U.fmt(W, 2) + ' J'
        : 'Ready \u00b7 target x = ' + U.fmt(targetX(), 2) + ' m';
    }
  }

  function drawScene(x, F, W) {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var Fc = U.fitCanvas(cv), ctx = Fc.ctx, Wp = Fc.w, H = Fc.h;
    ctx.clearRect(0, 0, Wp, H);

    var wallX = 46, maxX = 0.8;
    var usable = Wp - wallX - 120;
    function sx(m) { return wallX + (m / maxX) * usable; }

    /* wall */
    ctx.fillStyle = '#E7E1D5'; ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 2;
    ctx.fillRect(wallX - 14, 60, 14, H - 130);
    ctx.strokeRect(wallX - 14, 60, 14, H - 130);

    /* ruler under the spring */
    var railY = H - 62;
    ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 1;
    ctx.fillStyle = '#4A5A75'; ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'center';
    for (var cm = 0; cm <= 80; cm += 10) {
      var rx = sx(cm / 100);
      ctx.beginPath(); ctx.moveTo(rx, railY); ctx.lineTo(rx, railY + 5); ctx.stroke();
      ctx.fillText(cm + '', rx, railY + 17);
    }
    ctx.fillText('cm', wallX - 24, railY + 17);

    /* spring zigzag from wall to block at x */
    var x0 = wallX, x1 = sx(x);
    var midY = H / 2 - 40;
    var coils = 9;
    ctx.strokeStyle = '#3E4F6D'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0, midY);
    var lead = Math.min(18, (x1 - x0) * 0.18);
    ctx.lineTo(x0 + lead, midY);
    var seg = (x1 - x0 - 2 * lead);
    for (var i = 0; i < coils; i++) {
      var t0 = x0 + lead + seg * i / coils, t1 = x0 + lead + seg * (i + 1) / coils;
      ctx.lineTo((t0 + t1) / 2, midY + (i % 2 === 0 ? -13 : 13));
      ctx.lineTo(t1, midY);
    }
    ctx.lineTo(x1 - lead, midY);
    ctx.lineTo(x1, midY);
    ctx.stroke();

    /* block / handle */
    var bh = 46;
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2;
    ctx.fillRect(x1, midY - bh / 2, 26, bh); ctx.strokeRect(x1, midY - bh / 2, 26, bh);
    ctx.fillStyle = '#FFFFFF'; ctx.font = '600 9.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('hand', x1 + 13, midY + 3);

    /* forces at the hand: your pull (right, coral) vs spring pull (left, blue) */
    var fl = Math.max(12, Math.min(120, F * 0.55));
    drawArrow(ctx, x1 + 30, midY, x1 + 30 + fl, midY, '#FF6B50', 3);
    labelAt(ctx, x1 + 30 + fl + 6, midY - 8, 'your pull ' + U.fmt(F, 0) + ' N', '#E4573F', 'left');
    drawArrow(ctx, x1 - 2, midY - 34, x1 - 2 - Math.max(10, fl * 0.9), midY - 34, '#8DB5F4', 2.4);
    labelAt(ctx, x1 - 8 - Math.max(10, fl * 0.9), midY - 46, 'spring pulls back', '#5B8DEF', 'right');

    /* elastic limit marker on the rail */
    var lx = sx(S.params.xL);
    ctx.strokeStyle = '#A87B00'; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(lx, midY - bh / 2 - 14); ctx.lineTo(lx, railY + 4); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#A87B00'; ctx.font = '700 10px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('elastic limit', lx, midY - bh / 2 - 20);

    /* work odometer */
    var ow = 178, oh = 60, ox = Wp - ow - 12, oy = 12;
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#E3E8F0'; ctx.lineWidth = 1.5;
    roundRect(ctx, ox, oy, ow, oh, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4A5A75'; ctx.font = '700 9.5px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('WORK = SHADED AREA', ox + 12, oy + 17);
    ctx.fillStyle = '#E4573F'; ctx.font = '700 21px ui-monospace, monospace';
    ctx.fillText(U.fmt(W, 2) + ' J', ox + 12, oy + 43);

    if (x > S.params.xL + 1e-9) {
      flagAt(ctx, Wp / 2, H - 26, 'BEYOND THE ELASTIC LIMIT \u2014 the F\u2013x curve has flattened', '#A87B00');
    }
  }

  function drawGraph(x, F) {
    var cv = G['graph-canvas'];
    if (!cv) return;
    var Fc = U.fitCanvas(cv), ctx = Fc.ctx, Wp = Fc.w, H = Fc.h;
    ctx.clearRect(0, 0, Wp, H);
    var p = S.params;
    var pad = { l: 52, r: 16, t: 14, b: 34 };
    var pw = Wp - pad.l - pad.r, ph = H - pad.t - pad.b;
    var xMax = 0.8;
    var fMax = Math.max(80, P.forceAt(p.k, xMax, p.xL) * 1.08);
    function X(m) { return pad.l + (m / xMax) * pw; }
    function Y(f) { return pad.t + ph - (f / fMax) * ph; }

    /* grid + ticks */
    ctx.strokeStyle = 'rgba(23,39,71,.08)'; ctx.lineWidth = 1;
    ctx.font = '10px ui-monospace, monospace'; ctx.fillStyle = '#3E4F6D';
    [0, 0.2, 0.4, 0.6, 0.8].forEach(function (m) {
      ctx.beginPath(); ctx.moveTo(X(m), pad.t); ctx.lineTo(X(m), pad.t + ph); ctx.stroke();
      ctx.textAlign = 'center'; ctx.fillText(U.fmt(m, 1), X(m), H - 12);
    });
    var fStep = fMax > 300 ? 100 : 50;
    for (var f = 0; f <= fMax; f += fStep) {
      ctx.beginPath(); ctx.moveTo(pad.l, Y(f)); ctx.lineTo(pad.l + pw, Y(f)); ctx.stroke();
      ctx.textAlign = 'right'; ctx.fillText(U.fmt(f, 0), pad.l - 6, Y(f) + 3);
    }
    /* axes */
    ctx.strokeStyle = '#4A5A75'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, pad.t + ph); ctx.lineTo(pad.l + pw, pad.t + ph); ctx.stroke();

    /* shaded area under the ACTUAL curve from 0 to x (= work done) */
    ctx.beginPath();
    ctx.moveTo(X(0), Y(0));
    var steps = 80;
    for (var i = 1; i <= steps; i++) {
      var m = x * i / steps;
      ctx.lineTo(X(m), Y(P.forceAt(p.k, m, p.xL)));
    }
    ctx.lineTo(X(x), Y(0));
    ctx.closePath();
    ctx.fillStyle = 'rgba(157,217,199,.45)';
    ctx.fill();

    /* ideal Hooke line (dashed gray) — for contrast beyond the limit */
    ctx.strokeStyle = 'rgba(91,107,132,.55)'; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(xMax), Y(p.k * xMax)); ctx.stroke();
    ctx.setLineDash([]);

    /* actual F(x) curve (coral) */
    ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    var st2 = 140;
    for (var j = 0; j <= st2; j++) {
      var m2 = xMax * j / st2;
      var pt = X(m2), ptY = Y(P.forceAt(p.k, m2, p.xL));
      if (j === 0) ctx.moveTo(pt, ptY); else ctx.lineTo(pt, ptY);
    }
    ctx.stroke();

    /* elastic limit line */
    ctx.strokeStyle = '#A87B00'; ctx.lineWidth = 1.4; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(X(p.xL), pad.t); ctx.lineTo(X(p.xL), pad.t + ph); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#A87B00'; ctx.font = '700 9.5px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('limit', X(p.xL) + 4, pad.t + 11);

    /* current point + droplines */
    ctx.strokeStyle = 'rgba(23,39,71,.3)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(X(x), Y(F)); ctx.lineTo(X(x), pad.t + ph); ctx.moveTo(X(x), Y(F)); ctx.lineTo(pad.l, Y(F)); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#172747';
    ctx.beginPath(); ctx.arc(X(x), Y(F), 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();

    /* labels */
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 10.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('extension x (m)', pad.l + pw / 2, H - 1);
    ctx.save(); ctx.translate(11, pad.t + ph / 2); ctx.rotate(-Math.PI / 2);
    ctx.textBaseline = 'top'; ctx.fillText('force F (N)', 0, 0); ctx.restore();

    /* area annotation */
    ctx.fillStyle = '#1E9E7B'; ctx.font = '700 10.5px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('shaded area = W = ' + U.fmt(P.workTo(p.k, x, p.xL), 2) + ' J', pad.l + 10, pad.t + 6);
    ctx.fillStyle = 'rgba(91,107,132,.9)'; ctx.font = '10px Segoe UI, sans-serif';
    ctx.fillText('dashed gray: ideal Hooke line', pad.l + 10, pad.t + 20);
  }

  /* ---------- small canvas helpers ---------- */
  function drawArrow(ctx, x1, y1, x2, y2, color, width) {
    var dx = x2 - x1, dy = y2 - y1, len = Math.sqrt(dx * dx + dy * dy);
    if (len < 2) return;
    var ang = Math.atan2(dy, dx), hs = Math.min(9, 3 + width * 1.6);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - dx / len * hs, y2 - dy / len * hs); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hs * Math.cos(ang - 0.42), y2 - hs * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - hs * Math.cos(ang + 0.42), y2 - hs * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fill();
  }
  function labelAt(ctx, x, y, text, color, align) {
    ctx.fillStyle = color; ctx.font = '700 10.5px Segoe UI, sans-serif'; ctx.textAlign = align || 'left';
    ctx.fillText(text, x, y);
  }
  function flagAt(ctx, cx, y, text, color) {
    ctx.font = '700 11px Segoe UI, sans-serif';
    var w = ctx.measureText(text).width + 22;
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    roundRect(ctx, cx - w / 2, y - 12, w, 22, 11); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.4;
    roundRect(ctx, cx - w / 2, y - 12, w, 22, 11); ctx.stroke();
    ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.fillText(text, cx, y + 4);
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
