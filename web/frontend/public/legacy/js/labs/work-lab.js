/* Nerdlyy — Work Lab: box dragged by a rope at an adjustable angle,
   live force decomposition, work odometer W = F d cos θ, W–d meter. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics['work-lab'], K = N.labkit;
  var LAB = 'work-lab';
  var DRAG_V = 1.2;          // constant dragging speed, m/s

  var S = {
    params: { F: 50, theta: 60, d: 10 },
    x: 0,                    // distance dragged so far, m
    mode: 'idle'
  };
  var G = {}, loop;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'plot-canvas', 'run', 'pause', 'reset',
     'm-f', 'm-theta', 'm-cos', 'm-fx', 'm-fy', 'm-d', 'm-w', 'm-p',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('F', setP('F'), function (v) { return U.fmt(v, 0) + ' N'; });
    K.bindSlider('theta', setP('theta'), function (v) { return U.fmt(v, 0) + '\u00b0'; });
    K.bindSlider('d', setP('d'), function (v) { return U.fmt(v, 1) + ' m'; });

    loop = K.makeLoop({
      subDt: 1 / 120,
      step: function (dt) {
        S.x += DRAG_V * dt;
        if (S.x >= S.params.d) { S.x = S.params.d; return false; }
        return true;
      },
      draw: draw,
      onDone: function () {
        S.mode = 'done';
        var W = P.work(S.params.F, S.params.d, S.params.theta);
        U.toast('Drag complete: W = F d cos \u03b8 = ' + U.fmt(W, 1) + ' J with \u03b8 = ' + S.params.theta + '\u00b0.', 'ok');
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
        return {
          actual: P.work(p.F, p.d, p.theta), unit: 'J', digits: 1,
          note: 'W = F d cos \u03b8 = ' + U.fmt(p.F, 0) + ' \u00d7 ' + U.fmt(p.d, 1) + ' \u00d7 cos ' + p.theta + '\u00b0 (' + U.fmt(P.cosTheta(p.theta), 3) + ').'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Work by a constant force \u2014 check your understanding',
        questions: [
          {
            q: 'The rope is set to exactly 90\u00b0 while the box is dragged forward. The work odometer',
            options: ['counts up quickly', 'stays at 0 J the whole drag', 'counts down', 'reads F \u00d7 d'],
            answer: 1,
            explain: 'cos 90\u00b0 = 0, so W = F d cos \u03b8 = 0 however far the box moves: a force perpendicular to the displacement transfers no energy. Watch the meter stand still in the lab.'
          },
          {
            q: 'F = 50 N, d = 10 m, \u03b8 = 60\u00b0. The work done by the rope is:',
            options: ['500 J', '433 J', '250 J', '0 J'],
            answer: 2,
            explain: 'W = 50 \u00d7 10 \u00d7 cos 60\u00b0 = 50 \u00d7 10 \u00d7 0.5 = 250 J. Only the 25 N component of the rope along the motion does the working.'
          },
          {
            q: 'With \u03b8 = 150\u00b0 the odometer runs backwards because',
            options: ['the force has become smaller', 'the force component along the motion is negative \u2014 it opposes the displacement', 'the box is moving backwards', 'cos 150\u00b0 is undefined'],
            answer: 1,
            explain: 'cos 150\u00b0 \u2248 \u22120.87: the pull points partly backwards while the box moves forwards, so each metre removes energy \u2014 negative work, like friction or a brake.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); });
    resetSim();
  });

  function setP(key) {
    return function (v) {
      S.params[key] = v;
      resetSim();
    };
  }

  function resetSim() {
    if (loop) loop.stop();
    S.x = 0; S.mode = 'idle';
    draw();
  }

  function draw() {
    var p = S.params;
    var comp = P.components(p.F, p.theta);
    var cosT = P.cosTheta(p.theta);
    var W = P.work(p.F, S.x, p.theta);
    var Wtot = P.work(p.F, p.d, p.theta);

    if (G['m-f']) {
      G['m-f'].innerHTML = U.fmt(p.F, 0) + ' <span class="unit">N</span>';
      G['m-theta'].innerHTML = U.fmt(p.theta, 0) + '\u00b0';
      G['m-cos'].innerHTML = U.fmt(cosT, 3);
      G['m-fx'].innerHTML = U.fmt(comp.fx, 1) + ' <span class="unit">N</span>';
      G['m-fy'].innerHTML = U.fmt(comp.fy, 1) + ' <span class="unit">N</span>';
      G['m-d'].innerHTML = U.fmt(S.x, 2) + ' / ' + U.fmt(p.d, 1) + ' <span class="unit">m</span>';
      G['m-w'].innerHTML = U.fmt(W, 1) + ' <span class="unit">J</span>';
      G['m-p'].innerHTML = (S.mode === 'running' ? U.fmt(P.power(p.F, DRAG_V, p.theta), 1) : '\u2014') + ' <span class="unit">W</span>';
    }

    drawScene(W, cosT);
    drawPlot(W, Wtot);

    if (G['sim-badge']) {
      G['sim-badge'].textContent =
        S.mode === 'running' ? 'Dragging \u00b7 d = ' + U.fmt(S.x, 2) + ' m \u00b7 W = ' + U.fmt(W, 1) + ' J'
        : S.mode === 'paused' ? 'Paused at d = ' + U.fmt(S.x, 2) + ' m'
        : S.mode === 'done' ? 'Done \u00b7 W = ' + U.fmt(Wtot, 1) + ' J'
        : 'Ready \u00b7 F = ' + U.fmt(p.F, 0) + ' N at ' + p.theta + '\u00b0';
    }
  }

  function drawScene(W, cosT) {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, Wp = F.w, H = F.h;
    ctx.clearRect(0, 0, Wp, H);

    var groundY = H - 52;
    var worldM = 22;                       // metres across the canvas
    var padL = 34, padR = 20;
    function mx(m) { return padL + (m / worldM) * (Wp - padL - padR); }

    /* ground + ruler */
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(18, groundY); ctx.lineTo(Wp - 12, groundY); ctx.stroke();
    ctx.fillStyle = '#4A5A75'; ctx.font = '10.5px ui-monospace, monospace'; ctx.textAlign = 'center';
    for (var m = 0; m <= worldM; m += 2) {
      var tx = mx(m);
      ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(tx, groundY); ctx.lineTo(tx, groundY + 6); ctx.stroke();
      if (m % 4 === 0) ctx.fillText(m + ' m', tx, groundY + 19);
    }
    /* target flag at d */
    var dpx = mx(S.params.d);
    ctx.strokeStyle = '#9DD9C7'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(dpx, groundY); ctx.lineTo(dpx, groundY - 26); ctx.stroke();
    ctx.fillStyle = '#9DD9C7';
    ctx.beginPath(); ctx.moveTo(dpx, groundY - 26); ctx.lineTo(dpx + 12, groundY - 22); ctx.lineTo(dpx, groundY - 18); ctx.closePath(); ctx.fill();

    /* box */
    var bx = mx(S.x), bw = 40, bh = 30;
    var by = groundY - bh;
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.rect(bx - bw / 2, by, bw, bh); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '600 9.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('crate', bx, by + 18);

    /* force decomposition from the rope attachment */
    var ax = bx + bw / 2 - 6, ay = by - 4;
    var scale = Math.max(14, Math.min(130, S.params.F * 0.85));
    var rad = S.params.theta * Math.PI / 180;
    var fx2 = ax + scale * Math.cos(rad), fy2 = ay - scale * Math.sin(rad);
    /* guide triangle */
    ctx.strokeStyle = 'rgba(23,39,71,.25)'; ctx.lineWidth = 1; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(fx2, fy2); ctx.lineTo(fx2, ay); ctx.lineTo(ax, ay); ctx.stroke();
    ctx.setLineDash([]);
    /* components */
    drawArrow(ctx, ax, ay, fx2, ay, '#8DB5F4', 2);          // Fy direction guide uses blue for perpendicular part below
    drawArrow(ctx, fx2, ay, fx2, fy2, '#8DB5F4', 2);
    label(ctx, fx2 + (Math.cos(rad) >= 0 ? 8 : -8), ay + 13, 'F\u2225 = ' + U.fmt(P.components(S.params.F, S.params.theta).fx, 0) + ' N', '#5B8DEF', Math.cos(rad) >= 0 ? 'left' : 'right');
    label(ctx, fx2 + 8, (ay + fy2) / 2, 'F\u22a5', '#5B8DEF', 'left');
    /* total force (rope tension) */
    drawArrow(ctx, ax, ay, fx2, fy2, '#FF6B50', 3);
    label(ctx, ax + 10, fy2 - 10, 'F = ' + U.fmt(S.params.F, 0) + ' N', '#E4573F', 'left');
    /* rope continuation (hand side) */
    var rl = 46;
    ctx.strokeStyle = '#4A5A75'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(fx2, fy2); ctx.lineTo(fx2 + rl * Math.cos(rad), fy2 - rl * Math.sin(rad)); ctx.stroke();
    ctx.fillStyle = '#172747';
    ctx.beginPath(); ctx.arc(fx2 + rl * Math.cos(rad), fy2 - rl * Math.sin(rad), 5, 0, Math.PI * 2); ctx.fill();

    /* work odometer card */
    var ow = 172, oh = 64, ox = Wp - ow - 14, oy = 14;
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#E3E8F0'; ctx.lineWidth = 1.5;
    roundRect(ctx, ox, oy, ow, oh, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4A5A75'; ctx.font = '700 9.5px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('WORK ODOMETER', ox + 12, oy + 18);
    ctx.fillStyle = Math.abs(cosT) < 0.005 ? '#4A5A75' : cosT < 0 ? '#A87B00' : '#E4573F';
    ctx.font = '700 22px ui-monospace, monospace';
    ctx.fillText(U.fmt(W, 1) + ' J', ox + 12, oy + 45);
    ctx.font = '10px ui-monospace, monospace'; ctx.fillStyle = '#4A5A75';
    ctx.fillText('W = F d cos \u03b8', ox + ow - 78, oy + 45);

    /* status flag */
    if (Math.abs(cosT) < 0.005) flag(ctx, Wp / 2, 26, 'ZERO WORK \u2014 force \u22a5 displacement', '#1E9E7B');
    else if (cosT < 0) flag(ctx, Wp / 2, 26, 'NEGATIVE WORK \u2014 force opposes the motion', '#A87B00');
  }

  function drawPlot(W, Wtot) {
    var cv = G['plot-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, Wp = F.w, H = F.h;
    ctx.clearRect(0, 0, Wp, H);
    var p = S.params;
    var pad = { l: 52, r: 14, t: 12, b: 30 };
    var pw = Wp - pad.l - pad.r, ph = H - pad.t - pad.b;

    var wEnd = P.work(p.F, 20, p.theta);
    var yMax = Math.max(50, P.work(p.F, 20, 0) * 1.05);
    var yMin = Math.min(0, wEnd * 1.05);
    function X(d) { return pad.l + (d / 20) * pw; }
    function Y(w) { return pad.t + ph - (w - yMin) / (yMax - yMin) * ph; }

    /* grid */
    ctx.strokeStyle = 'rgba(23,39,71,.08)'; ctx.lineWidth = 1;
    ctx.font = '10px ui-monospace, monospace'; ctx.fillStyle = '#3E4F6D';
    [0, 5, 10, 15, 20].forEach(function (m) {
      ctx.beginPath(); ctx.moveTo(X(m), pad.t); ctx.lineTo(X(m), pad.t + ph); ctx.stroke();
      ctx.textAlign = 'center'; ctx.fillText(m, X(m), H - 10);
    });
    var stepY = niceStep(yMax - yMin);
    for (var w = Math.ceil(yMin / stepY) * stepY; w <= yMax; w += stepY) {
      ctx.beginPath(); ctx.moveTo(pad.l, Y(w)); ctx.lineTo(pad.l + pw, Y(w)); ctx.stroke();
      ctx.textAlign = 'right'; ctx.fillText(U.fmt(w, 0), pad.l - 6, Y(w) + 3);
    }
    /* zero-work axis, emphasised */
    ctx.strokeStyle = '#4A5A75'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(pad.l, Y(0)); ctx.lineTo(pad.l + pw, Y(0)); ctx.stroke();
    /* the W(d) line */
    ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(p.d), Y(Wtot)); ctx.stroke();
    /* projection beyond target, faint */
    ctx.strokeStyle = 'rgba(255,107,80,.35)'; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(X(p.d), Y(Wtot)); ctx.lineTo(X(20), Y(wEnd)); ctx.stroke();
    ctx.setLineDash([]);
    /* current point */
    ctx.fillStyle = '#172747';
    ctx.beginPath(); ctx.arc(X(S.x), Y(W), 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
    /* labels */
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 10.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('distance d (m)', pad.l + pw / 2, H - 0);
    ctx.save(); ctx.translate(11, pad.t + ph / 2); ctx.rotate(-Math.PI / 2);
    ctx.textBaseline = 'top'; ctx.fillText('work W (J)', 0, 0); ctx.restore();
    /* slope note */
    ctx.textAlign = 'left'; ctx.fillStyle = '#E4573F';
    ctx.fillText('slope = F cos \u03b8 = ' + U.fmt(P.components(p.F, p.theta).fx, 0) + ' N', pad.l + 10, pad.t + 4);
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
  function label(ctx, x, y, text, color, align) {
    ctx.fillStyle = color; ctx.font = '700 10.5px Segoe UI, sans-serif'; ctx.textAlign = align || 'left';
    ctx.fillText(text, x, y);
  }
  function flag(ctx, cx, y, text, color) {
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
  function niceStep(span) {
    var raw = span / 4;
    var mag = Math.pow(10, Math.floor(Math.log10(Math.max(raw, 1))));
    var n = raw / mag;
    return (n >= 5 ? 5 : n >= 2 ? 2 : 1) * mag;
  }
})(window.NERDLYY = window.NERDLYY || {});
