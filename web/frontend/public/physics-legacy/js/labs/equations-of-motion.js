/* Nerdlyy — Equations of Motion Lab: a rider on a track with chosen v0 and a.
   Ticker dots, x–t and v–t graphs, and a live audit that verifies all three
   equations of motion against the simulated measurements. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.eom, K = N.labkit;
  var LAB = 'equations-of-motion';

  var S = {
    params: { v0: 0, a: 2, wallOn: false, wallD: 100 },
    state: null,
    samples: [],      // {t, x, v}
    dots: [],         // ticker positions every 0.5 s
    mode: 'idle'
  };
  var G = {}, loop, gx, gv;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result',
     'm-t', 'm-v', 'm-s', 'm-status',
     'eq1', 'eq2', 'eq3'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('v0', setP('v0'), function (v) { return U.fmt(v, 1) + ' m/s'; });
    K.bindSlider('a', setP('a'), function (v) { return U.fmt(v, 1) + ' m/s²'; });
    K.bindSlider('wall-d', setP('wallD'), function (v) { return U.fmt(v, 0) + ' m'; });
    var wallSw = document.getElementById('wall-on');
    if (wallSw) wallSw.addEventListener('change', function () { S.params.wallOn = wallSw.checked; resetSim(); });

    loop = K.makeLoop({
      subDt: 1 / 120,
      step: function (dt) {
        var lastT = S.state.t;
        var alive = P.step(S.state, { a: S.params.a, wall: S.params.wallOn ? S.params.wallD : null }, dt);
        var d5 = Math.floor(S.state.t / 0.5);
        if (d5 > Math.floor(lastT / 0.5)) S.dots.push(S.state.x);
        if (S.samples.length === 0 || S.state.t - S.samples[S.samples.length - 1].t > 0.05) {
          S.samples.push({ t: S.state.t, x: S.state.x, v: S.state.v });
        }
        if (S.state.t > 40) { S.state.stopped = true; S.state.stopReason = 'time'; alive = false; }
        if (!alive) { S.mode = 'done'; updateEquations(); }
        return alive;
      },
      draw: draw,
      onDone: function () { btns.set('done'); }   /* re-enable Run after a natural end */
    });

    var btns = K.runButtons({
      onRun: function () {
        if (S.mode === 'done') resetSim();
        S.mode = 'running'; loop.start(); btns.set('running');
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
          actual: P.finalV(p.v0, p.a, 5), unit: 'm/s', digits: 2,
          note: 'v = v₀ + a t with v₀ = ' + U.fmt(p.v0, 1) + ' m/s, a = ' + U.fmt(p.a, 1) + ' m/s², t = 5.0 s. Check it against the live v readout when the rider passes t = 5 s (pause there).'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Equations of motion — check your understanding',
        questions: [
          {
            q: 'A cart starts from rest and accelerates at 2 m/s². After 5 s its speed and displacement are:',
            options: ['10 m/s and 25 m', '10 m/s and 50 m', '5 m/s and 25 m', '2.5 m/s and 10 m'],
            answer: 0,
            explain: 'v = v₀ + at = 0 + 2×5 = 10 m/s; S = v₀t + ½at² = ½×2×25 = 25 m. Half the v×t product — the average speed on a linear ramp is only v/2.'
          },
          {
            q: 'Which equation of motion does NOT contain the time t?',
            options: ['v = v₀ + at', 'S = v₀t + ½at²', '2aS = v² − v₀²', 'all three contain t'],
            answer: 2,
            explain: 'The third equation, v² = v₀² + 2aS, is what you use when the problem gives distances and speeds but no time (braking distances are the classic case).'
          },
          {
            q: 'A rider moves at 20 m/s and decelerates at 4 m/s². Where does she momentarily come to rest?',
            options: ['after 5 s and 50 m', 'after 4 s and 40 m', 'after 5 s and 100 m', 'she never stops'],
            answer: 0,
            explain: 't = v₀/a = 20/4 = 5 s, and 2aS = v₀² gives S = v₀²/(2a) = 400/8 = 50 m exactly. Beyond that instant she reverses — the equations keep working with signed numbers.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    gx = new SignedPlot(G['graph-x']);
    gv = new SignedPlot(G['graph-v']);
    window.addEventListener('pagehide', function () { loop.stop(); });
    window.addEventListener('resize', draw);
    resetSim();
  });

  function setP(key) {
    return function (v) { S.params[key] = v; resetSim(); };
  }

  function resetSim() {
    if (loop) loop.stop();   /* loop not built yet during first slider init */
    S.state = { t: 0, x: 0, v: S.params.v0, maxS: 0, stopped: false, stopReason: '' };
    S.samples = [{ t: 0, x: 0, v: S.params.v0 }];
    S.dots = [];
    S.mode = 'idle';
    draw();
  }

  /* -------- live audit: the three equations vs the simulation -------- */
  function updateEquations() {
    if (!G['eq1']) return;
    var st = S.state, p = S.params;
    var t = st.t;
    var vPred = P.finalV(p.v0, p.a, t);
    var sPred = P.displacement(p.v0, p.a, t);
    var v2Pred = P.vSquared(p.v0, p.a, st.x);
    G['eq1'].innerHTML = 'v = v₀ + a t = ' + U.fmt(p.v0, 1) + ' + (' + U.fmt(p.a, 1) + ')(' + U.fmt(t, 2) + ') = <strong>' + U.fmt(vPred, 2) + ' m/s</strong> · measured v = <strong>' + U.fmt(st.v, 2) + ' m/s</strong>';
    G['eq2'].innerHTML = 'S = v₀ t + ½ a t² = (' + U.fmt(p.v0, 1) + ')(' + U.fmt(t, 2) + ') + ½(' + U.fmt(p.a, 1) + ')(' + U.fmt(t, 2) + ')² = <strong>' + U.fmt(sPred, 2) + ' m</strong> · measured S = <strong>' + U.fmt(st.x, 2) + ' m</strong>';
    G['eq3'].innerHTML = 'v² = v₀² + 2 a S = ' + U.fmt(p.v0 * p.v0, 1) + ' + 2(' + U.fmt(p.a, 1) + ')(' + U.fmt(st.x, 2) + ') = <strong>' + U.fmt(v2Pred, 2) + ' m²/s²</strong> · measured v² = <strong>' + U.fmt(st.v * st.v, 2) + ' m²/s²</strong>';
  }

  function updateReadouts() {
    if (!G['m-t']) return;
    var st = S.state, p = S.params;
    G['m-t'].innerHTML = U.fmt(st.t, 2) + ' <span class="unit">s</span>';
    G['m-v'].innerHTML = U.fmt(st.v, 2) + ' <span class="unit">m/s</span>';
    G['m-s'].innerHTML = U.fmt(st.x, 2) + ' <span class="unit">m</span>';
    if (G['m-status']) {
      if (S.mode === 'done' && st.stopReason === 'wall') {
        G['m-status'].textContent = 'Stopped at the wall: S = ' + U.fmt(st.x, 1) + ' m at t = ' + U.fmt(st.t, 2) + ' s, arriving at v = ' + U.fmt(Math.abs(st.v), 2) + ' m/s (the wall absorbs the remaining speed).';
      } else if (S.mode === 'done' && st.stopReason === 'offtrack') {
        var sd = P.stopDistance(p.v0, p.a);
        var stp = P.stopTime(p.v0, p.a);
        if (isFinite(sd) && Math.abs(st.v) < 1e-6) {
          G['m-status'].textContent = 'Momentarily at rest at S = ' + U.fmt(st.x, 2) + ' m (t = ' + U.fmt(st.t, 2) + ' s) — with a still negative a the rider would now reverse.';
        } else if (isFinite(stp) && st.t > stp) {
          G['m-status'].textContent = 'The rider reversed after resting at S = ' + U.fmt(sd, 1) + ' m at t = ' + U.fmt(stp, 1) + ' s and has left the visible track.';
        } else {
          G['m-status'].textContent = 'Rider has left the visible track — press Reset and try other settings.';
        }
      } else if (S.mode === 'done' && st.stopReason === 'time') {
        G['m-status'].textContent = 'Run capped at 40 s — the rider would keep going.';
      } else if (S.mode === 'idle') {
        var sd2 = P.stopDistance(p.v0, p.a), st2 = P.stopTime(p.v0, p.a);
        G['m-status'].textContent = (p.a < 0 && isFinite(sd2))
          ? 'Decelerating: momentarily at rest after S = ' + U.fmt(sd2, 1) + ' m at t = ' + U.fmt(st2, 1) + ' s — then the motion reverses.'
          : 'Press Run and watch the three equations track the simulation exactly.';
      } else {
        G['m-status'].textContent = 'Ticker dots drop every 0.5 s — their spacing grows with the speed.';
      }
    }
    updateEquations();
  }

  /* ---------------- drawing ---------------- */
  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var f = U.fitCanvas(cv), ctx = f.ctx, W = f.w, H = f.h;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    var trackY = H - 78;
    var xMin = -10, xMax = 160;
    var x0 = 40, x1 = W - 18;
    function wx(m) { return x0 + (m - xMin) / (xMax - xMin) * (x1 - x0); }

    /* track */
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 4;
    line(ctx, x0, trackY, x1, trackY);
    ctx.fillStyle = '#4A5A75'; ctx.font = '10.5px ui-monospace, monospace'; ctx.textAlign = 'center';
    for (var m = 0; m <= 150; m += 25) {
      line(ctx, wx(m), trackY, wx(m), trackY + 8, '#C3CDDD', 1.5);
      ctx.fillText(m + ' m', wx(m), trackY + 22);
    }

    /* wall */
    if (S.params.wallOn) {
      var wxx = wx(S.params.wallD);
      ctx.fillStyle = 'rgba(255,107,80,.85)';
      ctx.fillRect(wxx - 3, trackY - 92, 6, 92);
      ctx.fillStyle = '#B3402C'; ctx.font = '600 10.5px Segoe UI, sans-serif';
      ctx.fillText('wall ' + U.fmt(S.params.wallD, 0) + ' m', wxx, trackY - 98);
    }

    /* ticker dots (dropped every 0.5 s) */
    ctx.fillStyle = '#5B8DEF';
    S.dots.forEach(function (xm) {
      ctx.beginPath(); ctx.arc(wx(xm), trackY + 34, 3, 0, Math.PI * 2); ctx.fill();
    });
    if (S.dots.length) {
      ctx.fillStyle = '#5B8DEF'; ctx.font = '10.5px ui-monospace, monospace'; ctx.textAlign = 'left';
      ctx.fillText('ticker: 1 dot each 0.5 s', x0, trackY + 52);
    }

    /* rider */
    var rx = wx(S.state.x), size = 26;
    ctx.fillStyle = S.mode === 'running' ? '#FF6B50' : '#2B3B5C';
    ctx.strokeStyle = S.mode === 'running' ? '#172747' : '#41527A'; ctx.lineWidth = 2;
    roundRect(ctx, rx - size / 2, trackY - size - 8, size, size, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '600 10px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('rider', rx, trackY - size / 2 - 4);

    /* velocity arrow */
    var vscale = 2.2;
    if (Math.abs(S.state.v) > 0.05) {
      arrow(ctx, rx, trackY - size - 22, S.state.v * vscale, 0, '#FF6B50', 'v = ' + U.fmt(S.state.v, 1) + ' m/s');
    }

    updateReadouts();
    drawGraphs();
    if (G['sim-badge']) {
      G['sim-badge'].textContent = S.mode === 'running' ? 'Running · t = ' + U.fmt(S.state.t, 1) + ' s · v = ' + U.fmt(S.state.v, 1) + ' m/s'
        : S.mode === 'paused' ? 'Paused at t = ' + U.fmt(S.state.t, 1) + ' s'
        : S.mode === 'done' ? 'Stopped · ' + (S.state.stopReason === 'wall' ? 'hit the wall' : 'end of run')
        : 'Ready · set v₀ and a, then Run';
    }
  }

  function drawGraphs() {
    if (!gx || !S.samples.length) return;
    var xs = S.samples.map(function (s) { return { x: s.t, y: s.x }; });
    var vs = S.samples.map(function (s) { return { x: s.t, y: s.v }; });
    var tMax = Math.max(S.samples[S.samples.length - 1].t, 5);
    var marker = { x: S.state.t, y: S.state.v };
    gx.draw([{ points: xs, color: '#5B8DEF', label: 'S (m)' }],
      { xmin: 0, xmax: tMax, xLabel: 'Time (s)', yLabel: 'S (m)' },
      { x: S.state.t, y: S.state.x, color: '#172747' });
    gv.draw([{ points: vs, color: '#FF6B50', label: 'v (m/s)', fill: true }],
      { xmin: 0, xmax: tMax, xLabel: 'Time (s)', yLabel: 'v (m/s)' },
      marker);
  }

  /* ---------------- canvas helpers ---------------- */
  function line(ctx, x1, y1, x2, y2, color, w) {
    ctx.strokeStyle = color || '#C3CDDD'; ctx.lineWidth = w || 1;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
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
  function arrow(ctx, x, y, dx, dy, color, label) {
    var len = Math.hypot(dx, dy);
    if (len < 3) return;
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
      ctx.textAlign = dx >= 0 ? 'left' : 'right';
      ctx.fillText(label, x + dx + (dx >= 0 ? 6 : -6), y - 6);
    }
  }

  /* Local signed-axis plotter (the shared graph.js clamps its y-range to
     non-negative values, which would hide the reversal below v = 0). */
  function SignedPlot(canvas) {
    this.canvas = canvas;
  }
  SignedPlot.prototype.draw = function (series, meta, marker) {
    if (!this.canvas) return;
    var f = U.fitCanvas(this.canvas), ctx = f.ctx, W = f.w, H = f.h;
    ctx.clearRect(0, 0, W, H);
    var pad = { l: 48, r: 14, t: 16, b: 32 };
    var pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
    meta = meta || {};
    var xmin = meta.xmin != null ? meta.xmin : Infinity;
    var xmax = meta.xmax != null ? meta.xmax : -Infinity;
    var ymin = Infinity, ymax = -Infinity;
    (series || []).forEach(function (s) {
      (s.points || []).forEach(function (p) {
        if (p.x < xmin) xmin = p.x; if (p.x > xmax) xmax = p.x;
        if (p.y < ymin) ymin = p.y; if (p.y > ymax) ymax = p.y;
      });
    });
    if (!isFinite(ymin)) { ymin = 0; ymax = 1; }
    if (xmax - xmin < 1e-9) xmax = xmin + 1;
    if (ymax - ymin < 1e-9) { ymin -= 1; ymax += 1; }
    var yPad = (ymax - ymin) * 0.1;
    ymin -= yPad; ymax += yPad;
    if (ymin > 0 && ymin < (ymax - ymin) * 0.4) ymin = 0;

    function X(x) { return pad.l + (x - xmin) / (xmax - xmin) * pw; }
    function Y(y) { return pad.t + ph - (y - ymin) / (ymax - ymin) * ph; }

    /* horizontal grid + ticks */
    ctx.font = '10.5px ui-monospace, monospace';
    ctx.fillStyle = '#3E4F6D'; ctx.strokeStyle = 'rgba(23,39,71,.09)'; ctx.lineWidth = 1;
    ticks(xmin, xmax, 6).forEach(function (tv) {
      var x = X(tv);
      ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, pad.t + ph); ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(fmt(tv), x, pad.t + ph + 6);
    });
    ticks(ymin, ymax, 4).forEach(function (tv) {
      var y = Y(tv);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + pw, y); ctx.stroke();
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(fmt(tv), pad.l - 6, y);
    });

    /* v = 0 axis, emphasized when inside range */
    if (0 > ymin && 0 < ymax) {
      ctx.strokeStyle = '#4A5A75'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(pad.l, Y(0)); ctx.lineTo(pad.l + pw, Y(0)); ctx.stroke();
    }
    ctx.strokeStyle = '#4A5A75'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, pad.t + ph); ctx.lineTo(pad.l + pw, pad.t + ph); ctx.stroke();

    /* series */
    (series || []).forEach(function (s) {
      if (!s.points || !s.points.length) return;
      if (s.fill) {
        ctx.fillStyle = 'rgba(157,217,199,.30)';
        ctx.beginPath();
        ctx.moveTo(X(s.points[0].x), Y(Math.max(ymin, Math.min(ymax, 0))));
        s.points.forEach(function (p) { ctx.lineTo(X(p.x), Y(p.y)); });
        ctx.lineTo(X(s.points[s.points.length - 1].x), Y(Math.max(ymin, Math.min(ymax, 0))));
        ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = s.color || '#FF6B50'; ctx.lineWidth = 2;
      if (s.dashed) ctx.setLineDash([5, 4]);
      ctx.beginPath();
      s.points.forEach(function (p, i) { if (i === 0) ctx.moveTo(X(p.x), Y(p.y)); else ctx.lineTo(X(p.x), Y(p.y)); });
      ctx.stroke();
      ctx.setLineDash([]);
    });

    /* marker */
    if (marker && isFinite(marker.x) && isFinite(marker.y)) {
      ctx.strokeStyle = 'rgba(23,39,71,.35)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(X(marker.x), pad.t); ctx.lineTo(X(marker.x), pad.t + ph); ctx.stroke();
      ctx.fillStyle = marker.color || '#172747';
      ctx.beginPath(); ctx.arc(X(marker.x), Y(marker.y), 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 1.6; ctx.stroke();
    }

    /* labels + legend */
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 11px Segoe UI, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    if (meta.xLabel) ctx.fillText(meta.xLabel, pad.l + pw / 2, H - 2);
    if (meta.yLabel) {
      ctx.save();
      ctx.translate(12, pad.t + ph / 2); ctx.rotate(-Math.PI / 2);
      ctx.textBaseline = 'top'; ctx.fillText(meta.yLabel, 0, 0);
      ctx.restore();
    }
    ctx.font = '11px Segoe UI, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    var ly = pad.t + 8;
    (series || []).forEach(function (s) {
      if (!s.label) return;
      ctx.fillStyle = s.color || '#FF6B50';
      ctx.fillRect(pad.l + 8, ly - 4, 14, 3.5);
      ctx.fillStyle = '#3E4F6D';
      ctx.fillText(s.label, pad.l + 28, ly - 2);
      ly += 15;
    });
  };
  function ticks(min, max, count) {
    var span = max - min;
    if (span <= 0 || !isFinite(span)) return [min];
    var step0 = span / count;
    var mag = Math.pow(10, Math.floor(Math.log10(step0)));
    var norm = step0 / mag;
    var step = (norm >= 5 ? 10 : norm >= 2 ? 5 : norm >= 1 ? 2 : 1) * mag;
    var out = [];
    for (var v = Math.ceil(min / step) * step; v <= max + step * 1e-6; v += step) out.push(Math.abs(v) < step * 1e-6 ? 0 : v);
    return out;
  }
  function fmt(v) {
    if (Math.abs(v) >= 1e5 || (Math.abs(v) < 1e-3 && v !== 0)) return v.toExponential(1);
    return String(Math.round(v * 100) / 100);
  }
})(window.NERDLYY = window.NERDLYY || {});
