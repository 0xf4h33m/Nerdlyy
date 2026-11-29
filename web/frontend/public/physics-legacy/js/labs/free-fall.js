/* Nerdlyy — Free Fall Lab: drop or throw a ball on Earth, the Moon or
   Jupiter, with stroboscopic snapshots, an optional simple air-drag model,
   and a two-mass comparison that shows why mass matters only WITH air. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.freeFall, K = N.labkit;
  var LAB = 'free-fall';

  var S = {
    params: { g: 9.8, h: 45, v0: 0, dragOn: false, k: 0.5, compare: true },
    A: null, B: null,       // ball states: {t, y, v, landed, maxY}
    strobes: [],            // {t, yA, yB} every 0.25 s
    mode: 'idle'
  };
  var G = {}, loop, gv;
  var MASS_A = 1, MASS_B = 5;   // kg — the two comparison balls

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'graph-v', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result',
     'm-t', 'm-y', 'm-v', 'm-apex', 'm-fall', 'm-impact', 'm-term', 'm-status'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    var gSel = document.getElementById('g-preset');
    if (gSel) gSel.addEventListener('change', function () {
      S.params.g = parseFloat(gSel.value) || 9.8; resetSim();
    });
    K.bindSlider('h', function (v) { S.params.h = v; resetSim(); }, function (v) { return U.fmt(v, 0) + ' m'; });
    K.bindSlider('v0', function (v) { S.params.v0 = v; resetSim(); }, function (v) { return U.fmt(v, 1) + ' m/s up'; });
    K.bindSlider('k', function (v) { S.params.k = v; if (S.params.dragOn) resetSim(); }, function (v) { return U.fmt(v, 2) + ' N·s/m'; });
    var dragSw = document.getElementById('drag-on');
    if (dragSw) dragSw.addEventListener('change', function () { S.params.dragOn = dragSw.checked; resetSim(); });
    var cmpSw = document.getElementById('compare');
    if (cmpSw) cmpSw.addEventListener('change', function () { S.params.compare = cmpSw.checked; resetSim(); });

    loop = K.makeLoop({
      subDt: 1 / 120,
      step: function (dt) {
        var p = pp();
        var a1 = P.step(S.A, p, dt);
        var b1 = S.params.compare ? P.step(S.B, pb(), dt) : true;
        var last = S.strobes.length ? S.strobes[S.strobes.length - 1].t : 0;
        if (S.A.t - last >= 0.25 - 1e-9 && !S.A.landed) {
          S.strobes.push({ t: S.A.t, yA: S.A.y, yB: S.B.y, vA: S.A.v, vB: S.B.v });
        }
        if (S.A.landed && (!S.params.compare || S.B.landed)) { S.mode = 'done'; return false; }
        return true;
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
        var t = (p.v0 + Math.sqrt(p.v0 * p.v0 + 2 * p.g * p.h)) / p.g;
        return {
          actual: t, unit: 's', digits: 2,
          note: 'Vacuum formula: t = (v₀ + √(v₀² + 2 g h)) / g with v₀ = ' + U.fmt(p.v0, 1) + ' m/s, h = ' + U.fmt(p.h, 0) + ' m, g = ' + U.fmt(p.g, 2) + ' m/s². (For a drop from rest this is √(2h/g).)'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Free fall — check your understanding',
        questions: [
          {
            q: 'A ball is dropped from 45 m on Earth (g = 9.8 m/s², no air). The fall takes about:',
            options: ['3.0 s', '4.6 s', '9.2 s', '2.1 s'],
            answer: 0,
            explain: 't = √(2h/g) = √(90/9.8) = 3.03 s, arriving at v = √(2gh) = 29.7 m/s. Halving the answer would need four times g — or a quarter of h.'
          },
          {
            q: 'A 1 kg and a 5 kg ball are dropped together in vacuum. They land:',
            options: ['the heavier one first', 'the lighter one first', 'at the same instant with the same speed', 'at the same instant but different speeds'],
            answer: 2,
            explain: 'With g the same for both masses (a = F/m = mg/m), every kinematic result is mass-free: same trajectory, same landing time, same impact speed. Mass only enters through air drag.'
          },
          {
            q: 'You throw a ball straight up at 15 m/s. Neglecting air, it returns to your hand with:',
            options: ['less speed than 15 m/s', 'exactly 15 m/s', 'more speed than 15 m/s', 'zero speed'],
            answer: 1,
            explain: 'The up and down halves are mirror images: time up = time down and impact speed = launch speed. Only the velocity’s sign flips — the v–t graph is one straight, symmetric line.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    gv = new SignedPlot(G['graph-v']);
    window.addEventListener('pagehide', function () { loop.stop(); });
    window.addEventListener('resize', draw);
    resetSim();
  });

  function pp() {
    var p = S.params;
    return { g: p.g, m: MASS_A, drag: p.dragOn, k: p.k };
  }
  function pb() {
    var p = S.params;
    return { g: p.g, m: MASS_B, drag: p.dragOn, k: p.k };
  }

  function resetSim() {
    if (loop) loop.stop();   /* loop not built yet during first slider init */
    var p = S.params;
    S.A = { t: 0, y: p.h, v: p.v0, landed: false, maxY: p.h };
    S.B = { t: 0, y: p.h, v: p.v0, landed: false, maxY: p.h };
    S.strobes = [];
    S.mode = 'idle';
    draw();
  }

  function updateReadouts() {
    if (!G['m-t']) return;
    var p = S.params;
    var vac = { fall: P.fallTime(p.h, p.g), impact: P.impactSpeed(p.h, p.g), apex: P.apex(p.v0, p.g) };
    G['m-t'].innerHTML = U.fmt(S.A.t, 2) + ' <span class="unit">s</span>';
    G['m-y'].innerHTML = U.fmt(S.A.y, 1) + ' <span class="unit">m</span>';
    G['m-v'].innerHTML = U.fmt(S.A.v, 2) + ' <span class="unit">m/s</span>';
    G['m-apex'].innerHTML = U.fmt(Math.max(p.h, p.h + vac.apex.h), 1) + ' <span class="unit">m</span>';
    G['m-fall'].innerHTML = p.v0 > 0 ? '— (throw: see status)' : U.fmt(vac.fall, 2) + ' <span class="unit">s</span>';
    G['m-impact'].innerHTML = p.v0 > 0 ? '—' : U.fmt(vac.impact, 1) + ' <span class="unit">m/s</span>';
    G['m-term'].innerHTML = p.dragOn ? U.fmt(P.terminalSpeed(MASS_A, p.g, p.k), 1) + ' <span class="unit">m/s</span>' : 'no drag';
    if (G['m-status']) {
      var lines = [];
      if (S.mode === 'done') {
        lines.push('Ball A (1 kg) landed at t = ' + U.fmt(S.A.t, 2) + ' s with v = ' + U.fmt(Math.abs(S.A.v), 1) + ' m/s.');
        if (S.params.compare) {
          lines.push(S.B.landed
            ? 'Ball B (5 kg) landed at t = ' + U.fmt(S.B.t, 2) + ' s — ' + (Math.abs(S.A.t - S.B.t) < 0.02 ? 'together with A: without air, mass does not matter.' : 'BEFORE A: with air drag, the heavier ball wins.')
            : 'Ball B (5 kg) still falling.');
        }
      } else if (S.mode === 'idle') {
        lines.push(p.v0 > 0
          ? 'Throw-up: the ball rises to ' + U.fmt(p.h + vac.apex.h, 1) + ' m (' + U.fmt(vac.apex.h, 1) + ' m above the launch) in ' + U.fmt(vac.apex.t, 2) + ' s, then falls the whole way back.'
          : 'Drop from rest: vacuum predicts t = ' + U.fmt(vac.fall, 2) + ' s and impact v = ' + U.fmt(vac.impact, 1) + ' m/s.');
        if (p.dragOn) lines.push('Linear drag F = −k v is ON (k = ' + U.fmt(p.k, 2) + ' N·s/m for both balls) — a simplification of real quadratic drag.');
      } else {
        lines.push(S.A.v > 0.05 ? 'Rising: gravity and drag both point down.' : S.A.v < -0.05 ? 'Falling.' : 'At the apex: v = 0 momentarily, a = g still.');
      }
      G['m-status'].innerHTML = lines.join(' ');
    }
  }

  /* ---------------- drawing ---------------- */
  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var f = U.fitCanvas(cv), ctx = f.ctx, W = f.w, H = f.h;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    var p = S.params;
    var yTop = Math.max(p.h, p.h + P.apex(p.v0, p.g).h) * 1.06;
    var groundY = H - 46;
    var topY = 26;
    function wy(y) { return topY + (1 - y / yTop) * (groundY - topY); }
    var ax = W * 0.42, bx = W * 0.58;

    /* height ruler */
    ctx.strokeStyle = 'rgba(23,39,71,.12)'; ctx.lineWidth = 1;
    ctx.fillStyle = '#4A5A75'; ctx.font = '10.5px ui-monospace, monospace'; ctx.textAlign = 'right';
    var step = yTop > 80 ? 20 : 10;
    for (var ym = 0; ym <= yTop; ym += step) {
      line(ctx, 44, wy(ym), W - 14, wy(ym));
      ctx.fillText(ym + ' m', 40, wy(ym) + 3);
    }

    /* ground */
    ctx.fillStyle = '#E7E1D5';
    ctx.fillRect(0, groundY, W, H - groundY);
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 3;
    line(ctx, 0, groundY, W, groundY);

    /* launch marker + apex line */
    if (p.v0 > 0) {
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(23,39,71,.3)';
      line(ctx, 44, wy(p.h), W - 14, wy(p.h));
      ctx.setLineDash([]);
      ctx.fillStyle = '#3E4F6D'; ctx.font = '10.5px ui-monospace, monospace'; ctx.textAlign = 'left';
      ctx.fillText('launch ' + U.fmt(p.h, 0) + ' m', 48, wy(p.h) - 5);
    }
    var apexY = Math.max(p.h, p.h + P.apex(p.v0, p.g).h);
    if (p.v0 > 0 && S.A.maxY > p.h + 0.5) {
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(255,107,80,.5)';
      line(ctx, 44, wy(apexY), W - 14, wy(apexY));
      ctx.setLineDash([]);
      ctx.fillStyle = '#FF6B50'; ctx.textAlign = 'left';
      ctx.fillText('apex ' + U.fmt(apexY, 1) + ' m', 48, wy(apexY) - 5);
    }

    /* stroboscopic snapshots (every 0.25 s) */
    S.strobes.forEach(function (s) {
      ctx.strokeStyle = 'rgba(255,107,80,.38)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(ax, wy(s.yA), 7, 0, Math.PI * 2); ctx.stroke();
      if (S.params.compare) {
        ctx.strokeStyle = 'rgba(74,125,224,.32)';
        ctx.beginPath(); ctx.arc(bx, wy(s.yB), 9, 0, Math.PI * 2); ctx.stroke();
      }
    });

    /* ball B (5 kg) */
    if (S.params.compare) {
      ctx.fillStyle = '#4A7DE0';
      ctx.beginPath(); ctx.arc(bx, wy(S.B.y), 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '600 9.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('5 kg', bx, wy(S.B.y) + 3.5);
    }

    /* ball A (1 kg) with velocity arrow */
    ctx.fillStyle = S.mode === 'running' ? '#FF6B50' : '#2B3B5C';
    ctx.beginPath(); ctx.arc(ax, wy(S.A.y), 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '600 8.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('1', ax, wy(S.A.y) + 3);
    var vsc = 2.6;
    if (Math.abs(S.A.v) > 0.05 && !S.A.landed) {
      arrow(ctx, ax, wy(S.A.y), 0, -S.A.v * vsc, '#172747', U.fmt(S.A.v, 1) + ' m/s');
    }

    updateReadouts();
    drawGraph();
    if (G['sim-badge']) {
      G['sim-badge'].textContent = S.mode === 'running' ? 'Falling · t = ' + U.fmt(S.A.t, 2) + ' s · v = ' + U.fmt(S.A.v, 1) + ' m/s'
        : S.mode === 'paused' ? 'Paused at t = ' + U.fmt(S.A.t, 2) + ' s'
        : S.mode === 'done' ? 'Landed · t = ' + U.fmt(S.A.t, 2) + ' s'
        : 'Ready · g = ' + U.fmt(p.g, 2) + ' m/s²';
    }
  }

  function drawGraph() {
    if (!gv) return;
    var p = S.params;
    var series = [];
    /* analytic vacuum v(t) for comparison (dashed) */
    var tEnd = Math.max(S.A.t, 0.5);
    var vac = [];
    for (var t = 0; t <= tEnd; t += Math.max(0.02, tEnd / 120)) {
      vac.push({ x: t, y: p.v0 - p.g * t });
      if (p.v0 - p.g * t < -Math.sqrt(p.v0 * p.v0 + 2 * p.g * p.h) - 1) break;
    }
    series.push({ points: strobesToV(), color: '#FF6B50', label: 'v (m/s)' });
    if (S.params.compare) series.push({ points: strobesToVB(), color: '#4A7DE0', label: '5 kg ball' });
    if (!p.dragOn) series.push({ points: vac, color: '#4A5A75', dashed: true, label: 'vacuum v = v₀ − g t' });
    gv.draw(series, { xmin: 0, xmax: Math.max(tEnd, 2), xLabel: 'Time (s)', yLabel: 'v (m/s)' },
      { x: S.A.t, y: S.A.v, color: '#172747' });
  }

  /* dense v–t samples of ball A from the strobe log + current point */
  function strobesToV() {
    var out = S.strobes.map(function (s) { return { x: s.t, y: s.vA }; });
    out.push({ x: S.A.t, y: S.A.v });
    return out.length ? out : [{ x: 0, y: S.params.v0 }];
  }
  function strobesToVB() {
    var out = S.strobes.map(function (s) { return { x: s.t, y: s.vB }; });
    out.push({ x: S.B.t, y: S.B.v });
    return out.length ? out : [{ x: 0, y: S.params.v0 }];
  }

  /* ---------------- canvas helpers ---------------- */
  function line(ctx, x1, y1, x2, y2, color, w) {
    ctx.strokeStyle = color || 'rgba(23,39,71,.12)'; ctx.lineWidth = w || 1;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  function arrow(ctx, x, y, dx, dy, color, label) {
    var len = Math.hypot(dx, dy);
    if (len < 3) return;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke();
    var ang = Math.atan2(dy, dx);
    ctx.beginPath();
    ctx.moveTo(x + dx, y + dy);
    ctx.lineTo(x + dx - 8 * Math.cos(ang - 0.42), y + dy - 8 * Math.sin(ang - 0.42));
    ctx.lineTo(x + dx - 8 * Math.cos(ang + 0.42), y + dy - 8 * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fill();
    if (label) {
      ctx.font = '10.5px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(label, x + 14, y + dy / 2);
    }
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
    var yPad = (ymax - ymin) * 0.1;
    ymin -= yPad; ymax += yPad;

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
      ctx.strokeStyle = s.color || '#FF6B50'; ctx.lineWidth = s.dashed ? 1.4 : 2;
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
