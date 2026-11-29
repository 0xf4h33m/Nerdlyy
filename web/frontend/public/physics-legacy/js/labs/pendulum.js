/* Nerdlyy — Pendulum & SHM Lab: exact nonlinear pendulum (RK4) with
   small-angle comparison. Mass is deliberately shown but never enters
   the motion — students can verify that themselves. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.pendulum, K = N.labkit;
  var LAB = 'pendulum';
  var G_PRESETS = { earth: 9.81, moon: 1.62, mars: 3.71 };

  var S = {
    params: { L: 1, theta0: 15, m: 1, g: 9.81 },
    state: { th: 0, w: 0 },
    t: 0,
    running: false,
    history: []    // {t, thDeg}
  };
  var G = {}, loop, graph;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'run', 'pause', 'reset', 'g-preset',
     'm-t0', 'm-t', 'm-f', 'm-th', 'm-vmax',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('L', setP('L'), function (v) { return U.fmt(v, 2) + ' m'; });
    K.bindSlider('theta0', setP('theta0'), function (v) { return U.fmt(v, 0) + '\u00b0'; });
    K.bindSlider('m', function (v) { S.params.m = v; draw(); }, function (v) { return U.fmt(v, 1) + ' kg (no effect)'; });
    K.bindSlider('g', setP('g'), function (v) { return U.fmt(v, 2) + ' m/s\u00b2'; });
    if (G['g-preset']) G['g-preset'].addEventListener('change', function () {
      var v = G_PRESETS[G['g-preset'].value];
      if (v == null) return;
      var sl = document.getElementById('g');
      if (sl) sl.value = v;
      setP('g')(v);
    });

    loop = K.makeLoop({
      subDt: 1 / 240,
      step: function (dt) {
        P.stepRK4(S.state, S.params, dt);
        S.t += dt;
        if (S.history.length < 3000 && (S.history.length === 0 || S.t - S.history[S.history.length - 1].t > 0.02)) {
          S.history.push({ t: S.t, th: S.state.th * 180 / Math.PI });
        }
        return true;
      },
      draw: draw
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
        S.state = { th: S.params.theta0 * Math.PI / 180, w: 0 };
        S.history = [];
        btns.set('idle'); draw();
      }
    });
    btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var p = S.params;
        return { actual: P.periodSmall(p.L, p.g), unit: 's', digits: 3, note: 'T\u2080 = 2\u03c0\u221a(L/g) with L = ' + U.fmt(p.L, 2) + ' m, g = ' + U.fmt(p.g, 2) + ' m/s\u00b2 (small-angle; at ' + U.fmt(p.theta0, 0) + '\u00b0 the true period is about ' + U.fmt(P.periodSeries(p.L, p.g, p.theta0), 3) + ' s).' };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Pendulum &amp; SHM — check your understanding',
        questions: [
          {
            q: 'To make a pendulum clock tick twice as fast (half the period), you should',
            options: ['double the length', 'quadruple the length', 'quarter the length', 'double the mass'],
            answer: 2,
            explain: 'T = 2\u03c0\u221a(L/g), so T \u221d \u221aL. Halving T needs L divided by 4. Mass never appears in the formula.'
          },
          {
            q: 'The same pendulum is taken to the Moon (g = 1.62 m/s²). Its period',
            options: ['gets shorter', 'gets longer', 'stays the same', 'become zero'],
            answer: 1,
            explain: 'T \u221d 1/\u221ag. Weaker gravity pulls more gently, so the pendulum swings more slowly: on the Moon a 1 m pendulum takes about 4.9 s per swing instead of 2.0 s.'
          },
          {
            q: 'Releasing the pendulum from 60° instead of 10° (same length, same g) changes the small-angle period prediction by',
            options: ['nothing — angle never matters', 'about 7% longer in reality', 'about 7% shorter', 'it doubles'],
            answer: 1,
            explain: 'T = 2\u03c0\u221a(L/g) is a small-angle approximation. At 60° the exact period is ~7.3% longer than T\u2080; the lab integrates the true equation so you can see the difference.'
          },
          {
            q: 'A 1 m pendulum on Earth (g = 9.81 m/s²) has a period of about',
            options: ['1.0 s', '2.0 s', '3.1 s', '0.5 s'],
            answer: 1,
            explain: 'T = 2\u03c0\u221a(1/9.81) = 2.006 s \u2014 the classic metre-long, two-second pendulum.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    S.state = { th: S.params.theta0 * Math.PI / 180, w: 0 };
    draw();
  });

  function setP(key) {
    return function (v) {
      S.params[key] = v;
      if (key === 'g') {
        var sel = G['g-preset'];
        if (sel) {
          var match = Object.keys(G_PRESETS).filter(function (k) { return Math.abs(G_PRESETS[k] - v) < 0.005; })[0];
          sel.value = match || 'custom';
        }
      }
      if (loop) loop.stop();
      S.running = false; S.t = 0;
      S.state = { th: S.params.theta0 * Math.PI / 180, w: 0 };
      S.history = [];
      draw();
    };
  }

  function draw() {
    var p = S.params;
    var T0 = P.periodSmall(p.L, p.g);
    var Ts = P.periodSeries(p.L, p.g, p.theta0);
    var vmax = P.vMax(p.L, p.g, p.theta0);

    if (G['m-t0']) {
      G['m-t0'].innerHTML = U.fmt(T0, 3) + ' <span class="unit">s</span>';
      G['m-t'].innerHTML = U.fmt(Ts, 3) + ' <span class="unit">s</span>';
      G['m-f'].innerHTML = U.fmt(1 / T0, 3) + ' <span class="unit">Hz</span>';
      G['m-th'].innerHTML = U.fmt(S.state.th * 180 / Math.PI, 1) + ' <span class="unit">\u00b0</span>';
      G['m-vmax'].innerHTML = U.fmt(vmax, 3) + ' <span class="unit">m/s</span>';
    }

    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var px = W / 2, py = 44;
    var maxPix = Math.min(H - py - 90, H * 0.62);
    var pixPerM = maxPix / Math.max(p.L, 0.2);
    var Lp = p.L * pixPerM;

    // ceiling
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(px - 60, py); ctx.lineTo(px + 60, py); ctx.stroke();
    // hatch
    for (var i = -58; i < 60; i += 12) {
      ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(px + i, py); ctx.lineTo(px + i + 9, py - 9); ctx.stroke();
    }

    // equilibrium line + angle arc
    ctx.strokeStyle = 'rgba(91,107,132,.4)'; ctx.lineWidth = 1; ctx.setLineDash([4, 5]);
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + Lp + 34); ctx.stroke();
    ctx.setLineDash([]);

    var bx = px + Lp * Math.sin(S.state.th);
    var by = py + Lp * Math.cos(S.state.th);

    // angle arc
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(px, py, 34, Math.PI / 2, Math.PI / 2 - S.state.th, S.state.th > 0); ctx.stroke();
    ctx.fillStyle = '#4A5A75'; ctx.font = '10.5px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText('\u03b8 = ' + U.fmt(S.state.th * 180 / Math.PI, 1) + '\u00b0', px + 52 * Math.sin(S.state.th / 2), py + 52 * Math.cos(S.state.th / 2));

    // string
    ctx.strokeStyle = '#3E4F6D'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(bx, by); ctx.stroke();

    // pivot
    ctx.fillStyle = '#4A5A75';
    ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();

    // bob
    var br = 9 + 6 * Math.cbrt(p.m / 5);
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // velocity arrow (tangential)
    var v = S.state.w * p.L;
    if (Math.abs(v) > 0.02) {
      var tx = Math.cos(S.state.th), ty = -Math.sin(S.state.th); // tangent direction for increasing theta
      var s = 26 / Math.max(0.4, vmax);
      arrow(ctx, bx, by, tx * v * s, ty * v * s, '#1E9E7B', 'v = ' + U.fmt(Math.abs(v), 2) + ' m/s');
    }

    // length label
    ctx.fillStyle = '#3E4F6D'; ctx.font = '11px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('L = ' + U.fmt(p.L, 2) + ' m', px + 10, py + Lp / 2);

    if (G['sim-badge']) {
      G['sim-badge'].textContent = S.running ? 'Swinging · t = ' + U.fmt(S.t, 2) + ' s · \u03b8 = ' + U.fmt(S.state.th * 180 / Math.PI, 1) + '\u00b0'
        : 'Ready · release from ' + U.fmt(p.theta0, 0) + '\u00b0';
    }

    // graph: theta vs t (last ~3 periods)
    if (graph) {
      var window = Math.max(3 * Ts, 2);
      var pts = S.history.filter(function (s) { return s.t >= S.t - window; })
        .map(function (s) { return { x: s.t, y: s.th }; });
      graph.setSeries([{ points: pts, color: '#FF6B50', label: '\u03b8 (deg)' }], { xLabel: 'Time (s)', yLabel: 'Angle \u03b8 (\u00b0)' });
      if (pts.length) graph.setMarker(S.t, S.state.th * 180 / Math.PI, '#172747');
      graph.draw();
    }
  }

  function arrow(ctx, x, y, dx, dy, color, label) {
    var len = Math.hypot(dx, dy);
    if (len < 2) return;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke();
    var ang = Math.atan2(dy, dx);
    ctx.beginPath();
    ctx.moveTo(x + dx, y + dy);
    ctx.lineTo(x + dx - 9 * Math.cos(ang - 0.42), y + dy - 9 * Math.sin(ang - 0.42));
    ctx.lineTo(x + dx - 9 * Math.cos(ang + 0.42), y + dy - 9 * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fill();
    if (label) {
      ctx.font = '10.5px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + dx + Math.cos(ang) * 14, y + dy + Math.sin(ang) * 14 + 3);
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
