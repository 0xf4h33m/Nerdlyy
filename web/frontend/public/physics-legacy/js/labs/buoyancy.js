/* Nerdlyy — Buoyancy Lab: a block hung from a spring scale, dipped into a
   selectable fluid. Upthrust, displaced volume and apparent weight are
   computed from Archimedes' principle (js/physics/buoyancy.js). */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.buoyancy, K = N.labkit;
  var LAB = 'buoyancy';
  var INK = '#172747', CORAL = '#FF6B50', BLUE = '#5B8DEF', MINT = '#1E9E7B',
    TRACK = '#9FB0C8', MUTED = '#4A5A75';

  var S = {
    fluid: 'water', rhoB: 2700, V: 0.002, dip: 0, g: 9.8,
    run: { phase: 'idle' }, trace: []
  };
  var G = {}, loop, graph, btns;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'fluid', 'rhoB', 'V', 'dip', 'run', 'pause', 'reset',
      'm-w', 'm-fb', 'm-read', 'm-vd', 'm-rho', 'm-status', 'sim-badge',
      'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (G['fluid']) G['fluid'].addEventListener('change', function () { S.fluid = G['fluid'].value; S.trace = []; draw(); });
    K.bindSlider('rhoB', function (v) { S.rhoB = v; draw(); }, function (v) { return U.fmt(v, 0) + ' kg/m³'; });
    K.bindSlider('V', function (v) { S.V = v; draw(); }, function (v) { return U.fmt(v * 1000, 1) + ' L'; });
    K.bindSlider('dip', function (v) {
      S.dip = v / 100;
      recordTrace();
      if (S.run.phase !== 'idle') { loop.stop(); S.run.phase = 'idle'; btns.set('idle'); }
      draw();
    }, function (v) { return U.fmt(v, 0) + ' %'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        // dip animation: lower the block smoothly to full submersion
        S.dip += 0.22 * dt;
        if (S.dip >= 1) { S.dip = 1; recordTrace(); return false; }
        if (G['dip']) G['dip'].value = S.dip * 100;
        var lab = document.getElementById('dip-val');
        if (lab) lab.innerHTML = U.fmt(S.dip * 100, 0) + ' %';
        recordTrace();
        return true;
      },
      draw: draw
    });
    btns = K.runButtons({
      onRun: function () { S.run.phase = 'dipping'; loop.start(); btns.set('running'); },
      onPause: function () {
        if (loop.isRunning()) { loop.stop(); btns.set('paused'); }
        else { loop.start(); btns.set('running'); }
      },
      onReset: function () {
        loop.stop(); S.dip = 0; S.run.phase = 'idle'; S.trace = [];
        if (G['dip']) { G['dip'].value = 0; var l = document.getElementById('dip-val'); if (l) l.innerHTML = '0 %'; }
        btns.set('idle'); draw();
      }
    });
    btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: P.upthrust(1000, 0.002, 9.8), unit: 'N', digits: 1,
          note: 'F_b = ρ_f V g = 1000 × 0.002 × 9.8 = 19.6 N — a 2-litre block fully submerged in water (set V = 2.0 L, dip 100%).'
        };
      }
    });
    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Buoyancy — check your understanding',
        questions: [
          {
            q: 'A 2 × 10⁻³ m³ block is fully submerged in water (ρ = 1000 kg/m³, g = 9.8 m/s²). The upthrust on it is',
            options: ['19.6 N', '1.96 N', '196 N', 'depends on the block’s density'],
            answer: 0,
            explain: 'F_b = ρ_f V g = 1000 × 2 × 10⁻³ × 9.8 = 19.6 N. Only the displaced fluid matters — the block’s own density changes the weight, never the upthrust on a fully submerged body.'
          },
          {
            q: 'A block weighs 52.9 N in air and 33.3 N when fully submerged in water. The upthrust is',
            options: ['33.3 N', '19.6 N', '52.9 N', '86.2 N'],
            answer: 1,
            explain: 'The apparent weight loss equals the upthrust: 52.9 − 33.3 = 19.6 N — the weight of the displaced water. This is exactly how density is measured by double weighing.'
          },
          {
            q: 'The same block is moved from water to mercury (ρ = 13,600 kg/m³), still fully submerged. The upthrust',
            options: ['stays the same', 'decreases', 'increases by a factor of 13.6', 'becomes zero'],
            answer: 2,
            explain: 'F_b = ρ_f V g scales with the fluid density: mercury is 13.6 × denser than water, so the same displaced volume pushes up 13.6 × harder — hard enough to float steel.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }
    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    draw();
  });

  function recordTrace() {
    var f = Math.round(S.dip * 20) / 20;
    if (!S.trace.length || Math.abs(S.trace[S.trace.length - 1].x - f * 100) > 1) {
      var im = P.immersion(S.rhoB, S.V, S.g, P.FLUIDS[S.fluid].rho, S.dip);
      S.trace.push({ x: f * 100, y: im.Fb });
      if (S.trace.length > 200) S.trace.shift();
    }
  }

  function draw() {
    var cv = G['sim-canvas']; if (!cv) return;
    var f = U.fitCanvas(cv), ctx = f.ctx, W = f.w, H = f.h;
    ctx.clearRect(0, 0, W, H);
    var fluid = P.FLUIDS[S.fluid];
    var im = P.immersion(S.rhoB, S.V, S.g, fluid.rho, S.dip);

    /* tank */
    var tankL = 60, tankR = W - 60, surfY = H * 0.44, tankB = H - 34;
    ctx.fillStyle = hexA(fluid.tint, 0.35);
    ctx.fillRect(tankL, surfY, tankR - tankL, tankB - surfY);
    ctx.strokeStyle = TRACK; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tankL, surfY); ctx.lineTo(tankL, tankB); ctx.lineTo(tankR, tankB); ctx.lineTo(tankR, surfY);
    ctx.stroke();
    // wavy surface
    ctx.strokeStyle = fluid.tint; ctx.lineWidth = 2;
    ctx.beginPath();
    for (var x = tankL; x <= tankR; x += 6) {
      var y = surfY + Math.sin(x / 18) * 1.6;
      if (x === tankL) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    txt(ctx, fluid.name + ' · ρ_f = ' + U.fmt(fluid.rho, 0) + ' kg/m³', tankL + 10, surfY - 12, { color: MUTED, size: 11, align: 'left' });

    /* spring scale + wire + block */
    var s = Math.cbrt(S.V);                       // block side (m)
    var ppm = Math.min(430, 110 / s);             // px per metre (block ~ 60–110 px)
    var cx = W * 0.5;
    var scaleH = 74, scaleW = 58, scaleY = 16;
    // scale body
    ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    roundRect(ctx, cx - scaleW / 2, scaleY, scaleW, scaleH, 6); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 1;
    for (var t = 1; t <= 5; t++) line(ctx, cx - scaleW / 2 + 6, scaleY + t * 11, cx - 6, scaleY + t * 11, '#C3CDDD', 1);
    txt(ctx, 'scale', cx, scaleY - 8, { color: MUTED, size: 10 });
    txt(ctx, U.fmt(im.reading, 1) + ' N', cx, scaleY + scaleH / 2 + 2, { color: INK, size: 13, weight: 700 });
    // hook wire from scale to block
    var blockTop = surfY - s * ppm * (1 - S.dip);
    line(ctx, cx, scaleY + scaleH, cx, blockTop, INK, 2);

    /* block: above-water part solid, submerged part tinted */
    var bs = s * ppm;
    var submergedPx = S.dip * bs;
    var topPx = blockTop;
    ctx.fillStyle = '#2B3B5C';
    roundRect(ctx, cx - bs / 2, topPx, bs, bs - submergedPx, 4); ctx.fill();
    if (submergedPx > 0.5) {
      ctx.fillStyle = hexA(CORAL, 0.45);
      ctx.strokeStyle = CORAL; ctx.lineWidth = 2;
      roundRect(ctx, cx - bs / 2, topPx + bs - submergedPx, bs, submergedPx, 4); ctx.fill(); ctx.stroke();
      // displaced-volume callout
      arrow(ctx, cx + bs / 2 + 16, topPx + bs - submergedPx / 2, 26, 0, CORAL, null);
      txt(ctx, 'V_disp = ' + U.fmt(im.Vdisp * 1000, 2) + ' L', cx + bs / 2 + 48, topPx + bs - submergedPx / 2, { color: CORAL, size: 11, weight: 700, align: 'left' });
    }
    txt(ctx, U.fmt(S.rhoB, 0) + ' kg/m³', cx, topPx + Math.max(12, (bs - submergedPx) / 2), { color: '#fff', size: 10.5, weight: 600 });

    /* force arrows on the block */
    var fs = 70 / Math.max(im.W, im.Fb, 1);
    arrow(ctx, cx - bs / 2 - 18, topPx + bs / 2, 0, im.W * fs, INK, 'W = ' + U.fmt(im.W, 1) + ' N');
    if (im.Fb > 0.05) arrow(ctx, cx + bs / 2 + 18, topPx + bs - Math.min(im.Fb * fs, submergedPx + 30), 0, -im.Fb * fs, MINT, 'F_b = ' + U.fmt(im.Fb, 1) + ' N');

    /* readouts */
    if (G['m-w']) G['m-w'].innerHTML = U.fmt(im.W, 1) + ' <span class="unit">N</span>';
    if (G['m-fb']) G['m-fb'].innerHTML = U.fmt(im.Fb, 2) + ' <span class="unit">N</span>';
    if (G['m-read']) G['m-read'].innerHTML = U.fmt(im.reading, 1) + ' <span class="unit">N</span>';
    if (G['m-vd']) G['m-vd'].innerHTML = U.fmt(im.Vdisp * 1000, 2) + ' <span class="unit">L</span>';
    if (G['m-rho']) {
      if (S.dip >= 0.999 && !im.wouldFloat) {
        G['m-rho'].innerHTML = U.fmt(P.densityFromWeighing(im.W, im.reading, fluid.rho), 0) + ' <span class="unit">kg/m³</span>';
      } else {
        G['m-rho'].innerHTML = '<span class="muted">weigh fully submerged</span>';
      }
    }
    if (G['m-status']) {
      G['m-status'].textContent = im.wouldFloat
        ? 'F_b ≥ W — this block would float free; held under, it pushes UP on the scale (reading clamped at 0).'
        : 'Apparent weight loss = ' + U.fmt(im.loss, 2) + ' N = upthrust (check F_b). Densities: block ' + U.fmt(S.rhoB, 0) + ' vs fluid ' + U.fmt(fluid.rho, 0) + ' kg/m³.';
    }

    /* trace graph: F_b vs submerged % */
    if (graph && S.trace.length > 1) {
      graph.setSeries([
        { points: S.trace.map(function (p) { return { x: p.x, y: p.y }; }), color: MINT, label: 'F_b vs submerged fraction' }
      ], { xLabel: 'Submerged (%)', yLabel: 'F_b (N)' });
      graph.setMarker(S.dip * 100, im.Fb, INK);
      graph.draw();
    } else if (graph) {
      graph.setSeries([{ points: [{ x: 0, y: 0 }, { x: 100, y: P.upthrust(fluid.rho, S.V, S.g) }], color: '#C3CDDD', dashed: true, label: 'expected F_b line' }], { xLabel: 'Submerged (%)', yLabel: 'F_b (N)' });
      graph.draw();
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = S.dip <= 0 ? 'Block in air — dip it or press Run'
        : U.fmt(S.dip * 100, 0) + '% submerged · F_b = ' + U.fmt(im.Fb, 1) + ' N · scale reads ' + U.fmt(im.reading, 1) + ' N';
    }
  }

  /* ---------- helpers ---------- */
  function hexA(hex, a) {
    var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }
  function line(ctx, x1, y1, x2, y2, color, w) {
    ctx.strokeStyle = color || '#C3CDDD'; ctx.lineWidth = w || 1;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  function txt(ctx, s, x, y, o) {
    ctx.fillStyle = (o && o.color) || INK;
    ctx.font = ((o && o.weight) || 400) + ' ' + ((o && o.size) || 11) + 'px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = (o && o.align) || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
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
      ctx.textAlign = 'left';
      ctx.fillText(label, x + (Math.abs(dx) < 1 ? -34 : 0), y + dy + (dy > 0 ? 12 : -12));
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
