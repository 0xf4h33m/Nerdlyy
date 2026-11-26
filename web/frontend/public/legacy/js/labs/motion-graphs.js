/* Nerdlyy — Motion Graph Analyzer: drag the velocity–time graph joint by
   joint; position–time and acceleration–time are derived live, with slope
   and area arithmetic shown for every phase. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.motionGraphs, K = N.labkit;
  var LAB = 'motion-graphs';

  /* three phases; joints j1/j2/j3 are the end-of-phase velocities.
     phase[0].v0 = 0 (journey starts from rest). */
  var S = {
    durs: [5, 5, 5],
    joints: [10, 10, 0],
    pt: null,           // playback time (null = idle)
    mode: 'idle'
  };
  var G = {}, R = {}, loop, gx, ga;

  function phases() {
    return [
      { dur: S.durs[0], v0: 0, v1: S.joints[0] },
      { dur: S.durs[1], v0: S.joints[0], v1: S.joints[1] },
      { dur: S.durs[2], v0: S.joints[1], v1: S.joints[2] }
    ];
  }

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result',
     'm-t', 'm-v', 'm-a', 'm-x', 'phase-body'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    R.d1 = K.bindSlider('d1', setDur(0), lbl('s', 1));
    R.d2 = K.bindSlider('d2', setDur(1), lbl('s', 1));
    R.d3 = K.bindSlider('d3', setDur(2), lbl('s', 1));
    R.j1 = K.bindSlider('j1', setJoint(0), lbl('m/s', 1));
    R.j2 = K.bindSlider('j2', setJoint(1), lbl('m/s', 1));
    R.j3 = K.bindSlider('j3', setJoint(2), lbl('m/s', 1));

    bindDragging();

    loop = K.makeLoop({
      subDt: 1 / 120,
      step: function (dt) {
        var T = P.totals(phases()).T;
        var rate = Math.max(1, T / 12);
        S.pt += dt * rate;
        if (S.pt >= T) { S.pt = T; S.mode = 'done'; return false; }
        return true;
      },
      draw: draw,
      onDone: function () { btns.set('done'); }   /* re-enable Run after a natural end */
    });

    var btns = K.runButtons({
      onRun: function () {
        if (S.mode === 'done') { S.pt = 0; }
        S.mode = 'running'; loop.start(); btns.set('running');
      },
      onPause: function () {
        if (S.mode === 'running') { S.mode = 'paused'; loop.stop(); }
        else if (S.mode === 'paused') { S.mode = 'running'; loop.start(); }
        btns.set(S.mode); draw();
      },
      onReset: function () { loop.stop(); S.pt = null; S.mode = 'idle'; btns.set('idle'); draw(); }
    });
    btns.set('idle');

    K.completeButton(LAB);

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var ph = phases()[0];
        return {
          actual: P.phaseDisp(ph), unit: 'm', digits: 2,
          note: 'Area of phase 1 = (v₀ + v₁)/2 × Δt = (' + U.fmt(ph.v0, 1) + ' + ' + U.fmt(ph.v1, 1) + ')/2 × ' + U.fmt(ph.dur, 1) + ' s — the trapezium under the first ramp.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Motion graphs — check your understanding',
        questions: [
          {
            q: 'A velocity–time graph rises in a straight line from 0 to 10 m/s over 5 s. The displacement in those 5 s is:',
            options: ['50 m', '25 m', '10 m', '2 m'],
            answer: 1,
            explain: 'Displacement is the area under the v–t curve: a triangle of base 5 s and height 10 m/s gives ½ × 5 × 10 = 25 m. (50 m would be the area of the full rectangle — forgetting the ½.)'
          },
          {
            q: 'On a position–time graph, a straight steep line means:',
            options: ['large acceleration', 'large constant velocity (slope = v)', 'the object is at rest', 'the velocity is changing'],
            answer: 1,
            explain: 'The slope of x–t IS velocity: Δx/Δt. A straight line means constant velocity — the steeper, the faster. Acceleration would show as curvature.'
          },
          {
            q: 'The acceleration–time graph of this journey consists of:',
            options: ['straight sloping lines', 'horizontal steps: a = Δv/Δt of each phase', 'a parabola', 'it is always zero'],
            answer: 1,
            explain: 'Within each phase v changes linearly, so a is constant there: a = (v₁ − v₀)/Δt. Joints between phases appear as sudden steps in a–t — set one phase flat (a = 0) and watch its step sit on the axis.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    gx = new SignedPlot(G['graph-x']);
    ga = new SignedPlot(G['graph-a']);
    window.addEventListener('pagehide', function () { loop.stop(); });
    window.addEventListener('resize', draw);
    draw();
  });

  function lbl(unit, d) { return function (v) { return U.fmt(v, d) + ' ' + unit; }; }
  function setDur(i) {
    return function (v) { S.durs[i] = v; stopPlay(); draw(); };
  }
  function setJoint(i) {
    return function (v) { S.joints[i] = v; stopPlay(); draw(); };
  }
  function stopPlay() {
    if (S.mode === 'running' || S.mode === 'paused') { loop.stop(); S.mode = 'idle'; S.pt = null; }
  }

  /* ---------------- drag editing on the v–t canvas ---------------- */
  function bindDragging() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    cv.style.touchAction = 'none';
    var drag = -1;

    function geom() {
      var f = U.fitCanvas(cv);
      var pad = { l: 48, r: 16, t: 18, b: 34 };
      var ph = phases();
      var T = P.totals(ph).T;
      var vmin = Math.min(0, Math.min.apply(null, S.joints) ), vmax = Math.max(2, Math.max.apply(null, S.joints));
      var vp = (vmax - vmin) * 0.15 + 0.5;
      vmin -= vp; vmax += vp;
      var pw = f.w - pad.l - pad.r, phh = f.h - pad.t - pad.b;
      return {
        ctx: f.ctx, W: f.w, H: f.h, pad: pad,
        T: T, vmin: vmin, vmax: vmax,
        X: function (t) { return pad.l + t / T * pw; },
        Y: function (v) { return pad.t + phh - (v - vmin) / (vmax - vmin) * phh; },
        tOf: function (px) { return (px - pad.l) / pw * T; },
        vOf: function (py) { return vmax - (py - pad.t) / phh * (vmax - vmin); }
      };
    }

    cv.addEventListener('pointerdown', function (e) {
      var rect = cv.getBoundingClientRect();
      var gx2 = e.clientX - rect.left, gy2 = e.clientY - rect.top;
      var g = geom();
      var ends = jointPts(g);
      var best = -1, bd = 18;
      ends.forEach(function (p, i) {
        var d = Math.hypot(p.x - gx2, p.y - gy2);
        if (d < bd) { bd = d; best = i; }
      });
      if (best >= 0) {
        drag = best;
        cv.setPointerCapture(e.pointerId);
        stopPlay();
        e.preventDefault();
      }
    });
    cv.addEventListener('pointermove', function (e) {
      if (drag < 0) return;
      var rect = cv.getBoundingClientRect();
      var g = geom();
      var v = Math.max(-10, Math.min(15, g.vOf(e.clientY - rect.top)));
      v = Math.round(v * 2) / 2;
      S.joints[drag] = v;
      sync(R['j' + (drag + 1)], v);
      draw();
    });
    function up() { drag = -1; }
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
  }
  function sync(ref, v) { if (ref && ref.el) { ref.el.value = v; ref.refresh(); } }

  function jointPts(g) {
    var ph = phases();
    var t1 = ph[0].dur, t2 = t1 + ph[1].dur, t3 = t2 + ph[2].dur;
    return [
      { x: g.X(t1), y: g.Y(S.joints[0]) },
      { x: g.X(t2), y: g.Y(S.joints[1]) },
      { x: g.X(t3), y: g.Y(S.joints[2]) }
    ];
  }

  /* ---------------- drawing ---------------- */
  function draw() {
    drawVT();
    drawDerived();
    updateReadouts();
    if (G['sim-badge']) {
      var T = P.totals(phases()).T;
      G['sim-badge'].textContent = S.mode === 'running' || S.mode === 'paused'
        ? 'Playback · t = ' + U.fmt(S.pt, 1) + ' s of ' + U.fmt(T, 1) + ' s'
        : S.mode === 'done' ? 'Journey complete'
        : 'Drag the white handles to edit the v–t graph';
    }
  }

  function drawVT() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var f = U.fitCanvas(cv), ctx = f.ctx, W = f.w, H = f.h;
    ctx.clearRect(0, 0, W, H);
    var pad = { l: 48, r: 16, t: 18, b: 34 };
    var ph = phases();
    var T = P.totals(ph).T;
    var vmin = Math.min(0, Math.min.apply(null, S.joints)), vmax = Math.max(2, Math.max.apply(null, S.joints));
    var vp = (vmax - vmin) * 0.15 + 0.5;
    vmin -= vp; vmax += vp;
    var pw = W - pad.l - pad.r, phh = H - pad.t - pad.b;
    function X(t) { return pad.l + t / T * pw; }
    function Y(v) { return pad.t + phh - (v - vmin) / (vmax - vmin) * phh; }

    /* grid */
    ctx.font = '10.5px ui-monospace, monospace';
    ctx.strokeStyle = 'rgba(23,39,71,.09)'; ctx.lineWidth = 1;
    ctx.fillStyle = '#3E4F6D';
    ticks(0, T, 8).forEach(function (tv) {
      ctx.beginPath(); ctx.moveTo(X(tv), pad.t); ctx.lineTo(X(tv), pad.t + phh); ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(fmt(tv), X(tv), pad.t + phh + 6);
    });
    ticks(vmin, vmax, 5).forEach(function (tv) {
      ctx.beginPath(); ctx.moveTo(pad.l, Y(tv)); ctx.lineTo(pad.l + pw, Y(tv)); ctx.stroke();
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(fmt(tv), pad.l - 6, Y(tv));
    });

    /* area under the curve = displacement */
    var smp = P.samples(ph, 0.05);
    ctx.fillStyle = 'rgba(157,217,199,.35)';
    ctx.beginPath();
    ctx.moveTo(X(0), Y(0));
    smp.forEach(function (s) { ctx.lineTo(X(s.t), Y(s.v)); });
    ctx.lineTo(X(T), Y(0));
    ctx.closePath(); ctx.fill();
    var tot = P.totals(ph);
    ctx.fillStyle = '#1E9E7B'; ctx.font = '600 11.5px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText('shaded area = displacement = ' + U.fmt(tot.disp, 1) + ' m', pad.l + pw / 2, Y(0) + (vmin < 0 ? -18 : 20));

    /* axes */
    ctx.strokeStyle = '#4A5A75'; ctx.lineWidth = 1.4;
    if (0 > vmin && 0 < vmax) line(ctx, pad.l, Y(0), pad.l + pw, Y(0), '#4A5A75', 1.4);
    ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, pad.t + phh); ctx.lineTo(pad.l + pw, pad.t + phh); ctx.stroke();

    /* v–t segments */
    ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(X(0), Y(0));
    var tAcc = 0;
    ph.forEach(function (p) {
      tAcc += p.dur;
      ctx.lineTo(X(tAcc), Y(p.v1));
    });
    ctx.stroke();

    /* joint handles */
    jointPts({ X: X, Y: Y }).forEach(function (p) {
      ctx.beginPath(); ctx.arc(p.x, p.y, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF'; ctx.fill();
      ctx.strokeStyle = '#172747'; ctx.lineWidth = 2.2; ctx.stroke();
    });

    /* phase labels + slope callouts */
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 10.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    tAcc = 0;
    ph.forEach(function (p, i) {
      var tm = tAcc + p.dur / 2;
      ctx.fillText('phase ' + (i + 1), X(tm), pad.t + 10);
      tAcc += p.dur;
    });

    /* playback cursor */
    if (S.pt != null) {
      var vNow = P.vAt(ph, S.pt);
      ctx.strokeStyle = 'rgba(23,39,71,.4)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(X(S.pt), pad.t); ctx.lineTo(X(S.pt), pad.t + phh); ctx.stroke();
      ctx.fillStyle = '#172747';
      ctx.beginPath(); ctx.arc(X(S.pt), Y(vNow), 4.5, 0, Math.PI * 2); ctx.fill();
    }

    /* axis labels */
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 11px Segoe UI, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText('Time (s)', pad.l + pw / 2, H - 2);
    ctx.save();
    ctx.translate(12, pad.t + phh / 2); ctx.rotate(-Math.PI / 2);
    ctx.textBaseline = 'top'; ctx.fillText('v (m/s)', 0, 0);
    ctx.restore();
  }

  function drawDerived() {
    if (!gx) return;
    var ph = phases();
    var smp = P.samples(ph, 0.05);
    var tMax = P.totals(ph).T;
    var marker = S.pt != null ? { x: S.pt, y: P.vAt(ph, S.pt) } : null;
    gx.draw([{ points: smp.map(function (s) { return { x: s.t, y: s.x }; }), color: '#5B8DEF', label: 'x (m)' }],
      { xmin: 0, xmax: tMax, xLabel: 'Time (s)', yLabel: 'x (m)' }, marker);
    ga.draw([{ points: smp.map(function (s) { return { x: s.t, y: s.a }; }), color: '#1E9E7B', label: 'a (m/s²)' }],
      { xmin: 0, xmax: tMax, xLabel: 'Time (s)', yLabel: 'a (m/s²)' },
      S.pt != null ? { x: S.pt, y: P.aAt(ph, S.pt) } : null);
  }

  function updateReadouts() {
    if (!G['m-t']) return;
    var ph = phases();
    var t = S.pt == null ? 0 : S.pt;
    G['m-t'].innerHTML = U.fmt(t, 2) + ' <span class="unit">s</span>';
    G['m-v'].innerHTML = U.fmt(P.vAt(ph, t), 2) + ' <span class="unit">m/s</span>';
    G['m-a'].innerHTML = U.fmt(P.aAt(ph, t), 2) + ' <span class="unit">m/s²</span>';
    G['m-x'].innerHTML = U.fmt(P.xAt(ph, t), 2) + ' <span class="unit">m</span>';

    if (G['phase-body']) {
      var acc = 0, html = '';
      ph.forEach(function (p, i) {
        var a = P.phaseAccel(p);
        var d = P.phaseDisp(p);
        acc += d;
        html += '<tr><td>' + (i + 1) + '</td><td>' + U.fmt(p.dur, 1) + ' s</td><td>' +
          U.fmt(p.v0, 1) + ' → ' + U.fmt(p.v1, 1) + ' m/s</td><td>' +
          U.fmt(a, 2) + ' m/s²</td><td>' + U.fmt(d, 1) + ' m</td><td>' + U.fmt(acc, 1) + ' m</td></tr>';
      });
      G['phase-body'].innerHTML = html;
    }
  }

  /* ---------------- helpers ---------------- */
  function line(ctx, x1, y1, x2, y2, color, w) {
    ctx.strokeStyle = color || '#C3CDDD'; ctx.lineWidth = w || 1;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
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

  /* Local signed-axis plotter (shared graph.js clamps y to non-negative). */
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
    var yPad = (ymax - ymin) * 0.12;
    ymin -= yPad; ymax += yPad;
    if (ymin > 0 && ymin < (ymax - ymin) * 0.4) ymin = 0;

    function X(x) { return pad.l + (x - xmin) / (xmax - xmin) * pw; }
    function Y(y) { return pad.t + ph - (y - ymin) / (ymax - ymin) * ph; }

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
    if (0 > ymin && 0 < ymax) line(ctx, pad.l, Y(0), pad.l + pw, Y(0), '#4A5A75', 1.4);
    ctx.strokeStyle = '#4A5A75'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, pad.t + ph); ctx.lineTo(pad.l + pw, pad.t + ph); ctx.stroke();

    (series || []).forEach(function (s) {
      if (!s.points || !s.points.length) return;
      ctx.strokeStyle = s.color || '#FF6B50'; ctx.lineWidth = 2;
      if (s.dashed) ctx.setLineDash([5, 4]);
      ctx.beginPath();
      s.points.forEach(function (p, i) { if (i === 0) ctx.moveTo(X(p.x), Y(p.y)); else ctx.lineTo(X(p.x), Y(p.y)); });
      ctx.stroke();
      ctx.setLineDash([]);
    });

    if (marker && isFinite(marker.x) && isFinite(marker.y)) {
      ctx.strokeStyle = 'rgba(23,39,71,.35)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(X(marker.x), pad.t); ctx.lineTo(X(marker.x), pad.t + ph); ctx.stroke();
      ctx.fillStyle = marker.color || '#172747';
      ctx.beginPath(); ctx.arc(X(marker.x), Y(marker.y), 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 1.6; ctx.stroke();
    }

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
})(window.NERDLYY = window.NERDLYY || {});
