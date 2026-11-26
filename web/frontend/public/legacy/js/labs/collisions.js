/* Nerdlyy — Collision Lab: two carts on a frictionless air track. Choose
   masses, approach speeds and the collision type; momentum is always
   conserved, and the kinetic-energy audit classifies the collision. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.collisions, K = N.labkit;
  var LAB = 'collisions';

  var TYPES = {
    elastic: { e: 1, label: 'elastic (e = 1)' },
    inelastic: { e: 0.5, label: 'partially inelastic (e = 0.5)' },
    stuck: { e: 0, label: 'perfectly inelastic (e = 0, stick together)' }
  };

  var S = {
    params: { m1: 2, m2: 3, u1: 3, u2: -1, type: 'elastic' },
    carts: null,
    t: 0,
    tColl: null,
    ledger: null,
    samples: [],     // {t, v1, v2}
    flash: 0,
    mode: 'idle'
  };
  var G = {}, loop, gv;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'graph-v', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result',
     'm-t', 'm-v1', 'm-v2', 'm-p', 'm-ke', 'm-status', 'ledger-body', 'type-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('m1', setP('m1'), function (v) { return U.fmt(v, 1) + ' kg'; });
    K.bindSlider('m2', setP('m2'), function (v) { return U.fmt(v, 1) + ' kg'; });
    K.bindSlider('u1', setP('u1'), function (v) { return U.fmt(v, 1) + ' m/s'; });
    K.bindSlider('u2', setP('u2'), function (v) { return U.fmt(v, 1) + ' m/s'; });
    var typeSel = document.getElementById('type');
    if (typeSel) typeSel.addEventListener('change', function () {
      S.params.type = TYPES[typeSel.value] ? typeSel.value : 'elastic';
      resetSim();
    });

    loop = K.makeLoop({
      subDt: 1 / 240,
      step: function (dt) {
        var e = TYPES[S.params.type].e;
        var res = P.step(S.carts, dt, e);
        S.t += dt;
        if (S.flash > 0) S.flash -= dt;
        if (res.collided && S.tColl == null) {
          S.tColl = S.t;
          S.ledger = res;
          S.flash = 0.6;
        }
        if (S.samples.length === 0 || S.t - S.samples[S.samples.length - 1].t > 0.04) {
          S.samples.push({ t: S.t, v1: S.carts[0].v, v2: S.carts[1].v });
        }
        var out = Math.abs(S.carts[0].x) > 14 || Math.abs(S.carts[1].x) > 14;
        var enough = S.tColl != null ? S.t - S.tColl > 3 : S.t > 6;
        if (out || enough) { S.mode = 'done'; return false; }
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
        var L = P.ledger(p.m1, p.m2, p.u1, p.u2, TYPES[p.type].e);
        return {
          actual: L.v2, unit: 'm/s', digits: 2,
          note: TYPES[p.type].label + ': solve m₁u₁ + m₂u₂ = m₁v₁ + m₂v₂ together with ' +
            (p.type === 'elastic' ? 'v₁ − v₂ = −(u₁ − u₂)' : p.type === 'stuck' ? 'v₁ = v₂' : 'v₁ − v₂ = −e(u₁ − u₂), e = 0.5') +
            '. Momentum before: ' + U.fmt(L.pBefore, 2) + ' kg·m/s.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Collisions — check your understanding',
        questions: [
          {
            q: 'A 2 kg cart at 3 m/s hits a 3 kg cart at −1 m/s head-on, elastically. The final velocities are:',
            options: ['v₁ = −1.8, v₂ = +2.2 m/s', 'v₁ = v₂ = 0.6 m/s', 'v₁ = +2.2, v₂ = −1.8 m/s', 'both stop'],
            answer: 0,
            explain: 'Momentum: 2(3) + 3(−1) = 3 kg·m/s is conserved, and elasticity adds v₁ − v₂ = −(u₁ − u₂) = −4. Solving: v₁ = −1.8 m/s, v₂ = +2.2 m/s — the carts bounce apart, KE fully conserved at 10.5 J.'
          },
          {
            q: 'The same carts stick together instead. They move off at:',
            options: ['3 m/s', '1.2 m/s', '0.6 m/s', 'zero — they stop'],
            answer: 2,
            explain: 'Perfectly inelastic: v = (m₁u₁ + m₂u₂)/(m₁ + m₂) = 3/5 = 0.6 m/s. Momentum survives; kinetic energy drops from 10.5 J to 0.9 J — the missing 9.6 J went into deformation, heat and sound.'
          },
          {
            q: 'In which collision is kinetic energy conserved?',
            options: ['every collision — energy is always conserved', 'elastic collisions only', 'perfectly inelastic collisions only', 'none'],
            answer: 1,
            explain: 'Total energy is always conserved, but kinetic energy survives intact only when e = 1. The lab’s ledger shows ΔKE = 0 for elastic and ΔKE < 0 otherwise — that deficit is the honest bookkeeping of deformation and heat.'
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

  function setP(key) {
    return function (v) { S.params[key] = v; resetSim(); };
  }

  function hw(m) { return 0.4 + 0.25 * Math.cbrt(m); }

  function resetSim() {
    if (loop) loop.stop();   /* loop not built yet during first slider init */
    var p = S.params;
    S.carts = [
      { x: -5, v: p.u1, m: p.m1, hw: hw(p.m1) },
      { x: 5, v: p.u2, m: p.m2, hw: hw(p.m2) }
    ];
    S.t = 0; S.tColl = null; S.ledger = null;
    S.samples = [{ t: 0, v1: p.u1, v2: p.u2 }];
    S.flash = 0; S.mode = 'idle';
    draw();
  }

  function previewLedger() {
    var p = S.params;
    return P.ledger(p.m1, p.m2, p.u1, p.u2, TYPES[p.type].e);
  }

  function updateReadouts() {
    if (!G['m-t']) return;
    var c = S.carts;
    var L = S.ledger || previewLedger();
    var before = S.tColl == null;
    G['m-t'].innerHTML = U.fmt(S.t, 2) + ' <span class="unit">s</span>';
    G['m-v1'].innerHTML = U.fmt(before ? c[0].v : L.v1, 2) + ' <span class="unit">m/s</span>';
    G['m-v2'].innerHTML = U.fmt(before ? c[1].v : L.v2, 2) + ' <span class="unit">m/s</span>';
    G['m-p'].innerHTML = U.fmt(c[0].m * c[0].v + c[1].m * c[1].v, 2) + ' <span class="unit">kg·m/s</span>';
    G['m-ke'].innerHTML = U.fmt(P.ke(c[0].m, c[0].v) + P.ke(c[1].m, c[1].v), 2) + ' <span class="unit">J</span>';

    if (G['ledger-body']) {
      var p = S.params;
      var kB = P.ke(p.m1, p.u1) + P.ke(p.m2, p.u2);
      var rows = [
        ['v₁ (m/s)', U.fmt(p.u1, 2), U.fmt(L.v1, 2)],
        ['v₂ (m/s)', U.fmt(p.u2, 2), U.fmt(L.v2, 2)],
        ['p total (kg·m/s)', U.fmt(L.pBefore, 2), U.fmt(L.pAfter, 2)],
        ['KE total (J)', U.fmt(kB, 2), U.fmt(L.keAfter, 2)]
      ];
      var html = rows.map(function (r) {
        return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td></tr>';
      }).join('');
      html += '<tr><td>ΔKE (J)</td><td colspan="2">' + U.fmt(L.dKE, 2) + (L.dKE > -1e-9 ? ' (none — elastic)' : ' (lost to deformation & heat)') + '</td></tr>';
      G['ledger-body'].innerHTML = html;
    }
    if (G['type-badge']) {
      var t = TYPES[S.params.type];
      G['type-badge'].className = 'badge ' + (S.params.type === 'elastic' ? 'badge-ok' : S.params.type === 'stuck' ? 'badge-plan' : 'badge-info');
      G['type-badge'].innerHTML = t.label + ' · momentum conserved, ' +
        (S.params.type === 'elastic' ? 'KE conserved' : 'KE not conserved');
    }
    if (G['m-status']) {
      if (S.mode === 'idle') {
        G['m-status'].textContent = S.params.u1 - S.params.u2 > 0
          ? 'Carts approaching at ' + U.fmt(S.params.u1 - S.params.u2, 1) + ' m/s relative speed — press Run.'
          : 'u₁ ≤ u₂: the carts never touch (they move apart). Change the speeds to make them approach.';
      } else if (S.tColl == null) {
        G['m-status'].textContent = 'Approaching…';
      } else if (S.mode === 'done') {
        G['m-status'].textContent = S.params.type === 'stuck'
          ? 'Stuck together: both carts move at v = ' + U.fmt(S.carts[0].v, 2) + ' m/s with ' + U.fmt(Math.abs(S.ledger.dKE), 1) + ' J of KE lost (' + U.fmt(Math.abs(S.ledger.dKE) / Math.max(S.ledger.keBefore, 1e-9) * 100, 0) + '% of the original).'
          : 'Collision done: p = ' + U.fmt(S.ledger.pAfter, 2) + ' kg·m/s before AND after; KE ' + U.fmt(S.ledger.keBefore, 2) + ' → ' + U.fmt(S.ledger.keAfter, 2) + ' J.';
      } else {
        G['m-status'].textContent = S.params.type === 'stuck' ? 'Moving as one body.' : 'Separating after the bounce.';
      }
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

    var trackY = H - 84;
    var x0 = 40, x1 = W - 16;
    function wx(m) { return x0 + ((m + 15) / 30) * (x1 - x0); }

    /* air track */
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 4;
    line(ctx, x0, trackY, x1, trackY);
    /* air holes */
    ctx.fillStyle = '#C3CDDD';
    for (var hx = x0 + 10; hx < x1 - 6; hx += 18) {
      ctx.beginPath(); ctx.arc(hx, trackY + 8, 1.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#4A5A75'; ctx.font = '10.5px ui-monospace, monospace'; ctx.textAlign = 'center';
    for (var m = -15; m <= 15; m += 5) {
      line(ctx, wx(m), trackY, wx(m), trackY + 6, '#C3CDDD', 1.2);
      ctx.fillText(m + ' m', wx(m), trackY + 24);
    }

    /* carts */
    var pxPerM = (x1 - x0) / 30;
    drawCart(ctx, wx(S.carts[0].x), trackY, S.carts[0], '#FF6B50', 'm₁', pxPerM);
    drawCart(ctx, wx(S.carts[1].x), trackY, S.carts[1], '#4A7DE0', 'm₂', pxPerM);

    /* velocity arrows */
    [0, 1].forEach(function (i) {
      var c = S.carts[i];
      if (Math.abs(c.v) > 0.05) {
        arrow(ctx, wx(c.x), trackY - cartH(c) - 16, c.v * 9, 0, i === 0 ? '#FF6B50' : '#4A7DE0',
          U.fmt(Math.abs(c.v), 1) + ' m/s ' + (c.v > 0 ? '→' : '←'));
      }
    });

    /* collision flash */
    if (S.flash > 0 && S.tColl != null) {
      var fx = (wx(S.carts[0].x) + wx(S.carts[1].x)) / 2;
      var fr = (0.6 - S.flash) / 0.6 * 34 + 8;
      ctx.strokeStyle = 'rgba(255,209,102,' + (S.flash / 0.6) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(fx, trackY - 14, fr, 0, Math.PI * 2); ctx.stroke();
    }

    updateReadouts();
    drawGraph();
    if (G['sim-badge']) {
      G['sim-badge'].textContent = S.mode === 'running' ? (S.tColl == null ? 'Approaching · t = ' + U.fmt(S.t, 2) + ' s' : 'After collision · t = ' + U.fmt(S.t, 2) + ' s')
        : S.mode === 'paused' ? 'Paused at t = ' + U.fmt(S.t, 2) + ' s'
        : S.mode === 'done' ? 'Done'
        : 'Ready · ' + TYPES[S.params.type].label;
    }
  }

  function cartH(c) { return 18 + 26 * Math.cbrt(c.m / 10); }

  function drawCart(ctx, x, trackY, c, color, label, pxPerM) {
    var h = cartH(c), w = Math.max(14, c.hw * 2 * pxPerM);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#172747'; ctx.lineWidth = 2;
    roundRect(ctx, x - w / 2, trackY - h, w, h, 5);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '600 11px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label + ' ' + U.fmt(c.m, 1) + ' kg', x, trackY - h / 2 + 4);
  }

  function drawGraph() {
    if (!gv) return;
    var s1 = S.samples.map(function (s) { return { x: s.t, y: s.v1 }; });
    var s2 = S.samples.map(function (s) { return { x: s.t, y: s.v2 }; });
    gv.draw([
      { points: s1, color: '#FF6B50', label: 'v₁ (m/s)' },
      { points: s2, color: '#4A7DE0', label: 'v₂ (m/s)' }
    ], { xmin: 0, xmax: Math.max(S.t, 2), xLabel: 'Time (s)', yLabel: 'v (m/s)' },
      { x: S.t, y: S.carts[0].v, color: '#172747' });
  }

  /* ---------------- helpers ---------------- */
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
      ctx.beginPath();
      s.points.forEach(function (p, i) { if (i === 0) ctx.moveTo(X(p.x), Y(p.y)); else ctx.lineTo(X(p.x), Y(p.y)); });
      ctx.stroke();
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
