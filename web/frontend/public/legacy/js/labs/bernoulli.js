/* Nerdlyy — Bernoulli Lab. One page, two experiments on one engine
   (js/physics/bernoulli.js):
   Mode 'venturi'    — horizontal constriction with pressure taps and manometer
                       columns: continuity speeds the throat up, Bernoulli drops
                       its pressure, and the P + ½ρv² tracker stays constant
                       along the pipe. A P(x)/v(x) graph shows the trade.
   Mode 'torricelli' — draining tank: efflux v = √(2gh), jet range, live level. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.bernoulli, K = N.labkit;
  var LAB = 'bernoulli';

  var INK = '#172747', CORAL = '#FF6B50', BLUE = '#5B8DEF', MINT = '#1E9E7B',
    TRACK = '#9FB0C8', MUTED = '#4A5A75';

  var S = {
    mode: 'venturi',
    // venturi state
    A1: 0.01, A2: 0.002, v1: 2, P1: 2e5, rho: 1000,
    parts: [],
    // tank state
    h: 4, h0: 4, At: 1, Ao: 2e-4, yHole: 1.25, jetT: 0, tData: [],
    running: 'idle'
  };
  var G = {}, loop, graph, btns;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'mode', 'run', 'pause', 'reset', 'sim-badge',
      'A1', 'A2', 'v1', 'P1', 'h0', 'Ao', 'yHole',
      'm-v1', 'm-v2', 'm-q', 'm-p1', 'm-p2', 'm-dp', 'm-sum1', 'm-sum2',
      'm-h', 'm-vjet', 'm-range', 'm-time',
      'venturi-controls', 'tank-controls', 'venturi-readouts', 'tank-readouts',
      'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'm-status'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (G['mode']) G['mode'].addEventListener('change', function () {
      S.mode = G['mode'].value;
      applyMode();
    });

    K.bindSlider('A1', function (v) { S.A1 = v; draw(); }, function (v) { return U.fmt(v * 1e4, 0) + ' cm²'; });
    K.bindSlider('A2', function (v) { S.A2 = v; draw(); }, function (v) { return U.fmt(v * 1e4, 1) + ' cm²'; });
    K.bindSlider('v1', function (v) { S.v1 = v; draw(); }, function (v) { return U.fmt(v, 1) + ' m/s'; });
    K.bindSlider('P1', function (v) { S.P1 = v * 1e5; draw(); }, function (v) { return U.fmt(v, 1) + ' ×10⁵ Pa'; });
    K.bindSlider('h0', function (v) { S.h0 = v; resetTank(); }, function (v) { return U.fmt(v, 1) + ' m'; });
    K.bindSlider('Ao', function (v) { S.Ao = v; draw(); }, function (v) { return U.fmt(v * 1e4, 1) + ' cm²'; });
    K.bindSlider('yHole', function (v) { S.yHole = v; draw(); }, function (v) { return U.fmt(v, 2) + ' m'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        if (S.mode === 'venturi') stepVenturi(dt);
        else stepTank(dt);
        return true;
      },
      draw: draw
    });
    btns = K.runButtons({
      onRun: function () { S.running = 'running'; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.running === 'running') { S.running = 'paused'; loop.stop(); }
        else if (S.running === 'paused') { S.running = 'running'; loop.start(); }
        btns.set(S.running); draw();
      },
      onReset: function () {
        loop.stop(); S.running = 'idle';
        if (S.mode === 'venturi') seedParticles(); else resetTank();
        btns.set('idle'); draw();
      }
    });
    btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        if (S.mode === 'venturi') {
          return {
            actual: 0.5 * 1000 * (10 * 10 - 4), unit: 'Pa', digits: 0,
            note: 'ΔP = ½ρ(v₂² − v₁²) with water, v₁ = 2 m/s and v₂ = 10 m/s (areas 100 cm² → 20 cm²): ½ × 1000 × (100 − 4) = 48,000 Pa. Set the sliders to those values and read the taps.'
          };
        }
        return {
          actual: P.torricelli(S.h, 9.8), unit: 'm/s', digits: 1,
          note: 'v = √(2gh) with the current head h = ' + U.fmt(S.h, 2) + ' m. (At h = 5.0 m this gives 9.9 m/s.)'
        };
      }
    });

    if (G['quiz-box']) N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Bernoulli — check your understanding',
      questions: [
        {
          q: 'Water speeds up from 2 m/s to 10 m/s through a horizontal venturi. The pressure drop is',
          options: ['4.8 kPa', '48 kPa', '480 kPa', 'zero'],
          answer: 1,
          explain: 'P₁ − P₂ = ½ρ(v₂² − v₁²) = ½ × 1000 × (100 − 4) = 48,000 Pa. The extra kinetic energy per unit volume is paid for entirely by the pressure.'
        },
        {
          q: 'In the venturi, the Bernoulli sum P + ½ρv² along the pipe',
          options: ['rises in the throat', 'falls in the throat', 'stays constant (horizontal pipe)', 'depends on the pressure tap'],
          answer: 2,
          explain: 'For ideal horizontal flow the sum of pressure and dynamic pressure is conserved: speed up, pressure down, total unchanged. Watch the tracker in the live readouts.'
        },
        {
          q: 'A tank drains through a hole 5.0 m below its surface. The efflux speed is',
          options: ['4.9 m/s', '9.9 m/s', '22 m/s', 'depends on the hole size'],
          answer: 1,
          explain: 'Torricelli: v = √(2gh) = √(2 × 9.8 × 5) = √98 = 9.9 m/s — the free-fall speed from 5 m. The hole area sets only how fast the level falls, never the speed itself.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    applyMode();
    draw();
  });

  function applyMode() {
    var isV = S.mode === 'venturi';
    if (G['venturi-controls']) G['venturi-controls'].style.display = isV ? '' : 'none';
    if (G['tank-controls']) G['tank-controls'].style.display = isV ? 'none' : '';
    if (G['venturi-readouts']) G['venturi-readouts'].style.display = isV ? '' : 'none';
    if (G['tank-readouts']) G['tank-readouts'].style.display = isV ? 'none' : '';
    S.running = 'idle';
    loop.stop();
    if (btns) btns.set('idle');
    if (isV) seedParticles(); else resetTank();
    draw();
  }

  function seedParticles() {
    S.parts = [];
    for (var i = 0; i < 46; i++) S.parts.push({ x: Math.random(), f: (Math.random() * 2 - 1) * 0.85 });
  }
  function resetTank() {
    S.h = S.h0; S.jetT = 0; S.tData = [];
    if (graph) graph.setSeries([], {});
    draw();
  }

  /* smooth area profile along the venturi: A1 → A2 → A1 */
  function areaAt(x) {
    var lo = 0.32, hi = 0.68;
    if (x <= lo || x >= hi) return S.A1;
    var u = (x - lo) / (hi - lo);
    var s = u <= 0.5 ? (0.5 - 0.5 * Math.cos(Math.PI * 2 * u)) : (0.5 + 0.5 * Math.cos(Math.PI * 2 * (u - 0.5)));
    return S.A1 + (S.A2 - S.A1) * s;
  }

  function stepVenturi(dt) {
    var Q = P.flowRate(S.A1, S.v1);
    var vMax = Q / Math.min(S.A1, S.A2);
    S.parts.forEach(function (p) {
      var v = Q / areaAt(p.x);
      p.x += v / vMax * 0.22 * dt;
      if (p.x > 1) { p.x -= 1; p.f = (Math.random() * 2 - 1) * 0.85; }
    });
  }

  function stepTank(dt) {
    if (S.h > 0) {
      P.drainStep(S, { At: S.At, Ao: S.Ao, g: 9.8 }, dt);
      S.jetT += dt;
      if (S.tData.length < 4000 && (S.tData.length === 0 || S.jetT - S.tData[S.tData.length - 1].t > 0.5)) {
        S.tData.push({ t: S.jetT, h: S.h, v: P.torricelli(S.h, 9.8) });
      }
    }
    if (graph) {
      graph.setSeries([
        { points: S.tData.map(function (d) { return { x: d.t, y: d.v }; }), color: CORAL, label: 'efflux speed v (m/s)' },
        { points: S.tData.map(function (d) { return { x: d.t, y: d.h }; }), color: BLUE, dashed: true, label: 'water level h (m)' }
      ], { xLabel: 'Time (s)', yLabel: 'v (m/s) · h (m)' });
      graph.draw();
    }
  }

  /* ================= drawing ================= */
  function draw() {
    var cv = G['sim-canvas']; if (!cv) return;
    var f = U.fitCanvas(cv), ctx = f.ctx, W = f.w, H = f.h;
    ctx.clearRect(0, 0, W, H);
    if (S.mode === 'venturi') drawVenturi(ctx, W, H);
    else drawTank(ctx, W, H);
  }

  function drawVenturi(ctx, W, H) {
    var v2 = P.velocityOut(S.A1, S.v1, S.A2);
    var Q = P.flowRate(S.A1, S.v1);
    var ven = P.venturi(S.A1, S.v1, S.A2, S.rho, S.P1);

    var pipeL = 24, pipeR = W - 24, cy = H * 0.60;
    var hMax = Math.min(H * 0.17, 72);
    var r1 = hMax, r2 = hMax * Math.sqrt(S.A2 / Math.max(S.A1, 1e-9));
    function halfAt(x) { return hMax * Math.sqrt(areaAt(x) / Math.max(S.A1, 1e-9)); }

    /* manometer columns above the two tap positions */
    var tap1x = pipeL + (pipeR - pipeL) * 0.16, tap2x = pipeL + (pipeR - pipeL) * 0.5;
    var manTop = 30, manBase = cy - r1 - 22;
    var pMax = Math.max(S.P1, ven.P2) * 1.12;
    var col1 = (manBase - manTop) * S.P1 / pMax;
    var col2 = (manBase - manTop) * Math.max(0, ven.P2) / pMax;
    function column(x, hgt, color, label, val) {
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = TRACK; ctx.lineWidth = 1.6;
      rr(ctx, x - 17, manTop - 4, 34, manBase - manTop + 6, 6); ctx.fill(); ctx.stroke();
      if (hgt > 1) {
        ctx.fillStyle = color;
        rr(ctx, x - 14, manBase - hgt, 28, hgt, 4); ctx.fill();
      }
      ctx.strokeStyle = TRACK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, manBase + 3); ctx.lineTo(x, cy - (x === tap2x ? r2 : r1) + 1); ctx.stroke();
      txt(ctx, label, x, manTop - 14, { color: INK, size: 10.5, weight: 700 });
      txt(ctx, U.fmt(val / 1000, 1) + ' kPa', x, manBase - hgt - 10, { color: color, size: 10.5, weight: 700 });
    }
    column(tap1x, col1, BLUE, 'tap 1 (wide)', S.P1);
    column(tap2x, col2, CORAL, 'tap 2 (throat)', ven.P2);

    /* pipe + fluid */
    ctx.beginPath();
    ctx.moveTo(pipeL, cy - r1);
    for (var x = pipeL; x <= pipeR; x += 4) ctx.lineTo(x, cy - halfAt((x - pipeL) / (pipeR - pipeL)));
    for (var x2 = pipeR; x2 >= pipeL; x2 -= 4) ctx.lineTo(x2, cy + halfAt((x2 - pipeL) / (pipeR - pipeL)));
    ctx.closePath();
    ctx.fillStyle = 'rgba(141,181,244,.32)'; ctx.fill();
    ctx.strokeStyle = TRACK; ctx.lineWidth = 4; ctx.stroke();

    /* particles */
    var vMax = Q / Math.min(S.A1, S.A2);
    S.parts.forEach(function (p) {
      var px = pipeL + p.x * (pipeR - pipeL);
      var hr = halfAt(p.x);
      var py = cy + p.f * hr * 0.86;
      ctx.fillStyle = (Q / areaAt(p.x)) / vMax > 0.7 ? CORAL : BLUE;
      ctx.beginPath(); ctx.arc(px, py, 2.6, 0, Math.PI * 2); ctx.fill();
    });

    /* speed labels */
    arrowH(ctx, pipeL + (pipeR - pipeL) * 0.16, cy + r1 + 24, 52, 'v₁ = ' + U.fmt(S.v1, 1) + ' m/s', BLUE);
    arrowH(ctx, pipeL + (pipeR - pipeL) * 0.62, cy + r1 + 24, 52 + 40 * Math.min(2, v2 / Math.max(S.v1, 0.01)) * 0.5, 'v₂ = ' + U.fmt(v2, 1) + ' m/s', CORAL);

    /* Bernoulli tracker strip under the pipe */
    var stripY = H - 36;
    txt(ctx, 'Bernoulli sum  P + ½ρv² + ρgh  (constant along the pipe; horizontal: ρgh equal at the taps)', pipeL + 4, stripY - 24, { color: MUTED, size: 10, align: 'left' });
    barTracker(ctx, pipeL, stripY, (pipeR - pipeL) * 0.45, ven.total1, 'at tap 1', BLUE);
    barTracker(ctx, pipeL + (pipeR - pipeL) * 0.52, stripY, (pipeR - pipeL) * 0.45, ven.total2, 'at tap 2', CORAL);

    /* readouts */
    if (G['m-v1']) {
      G['m-v1'].innerHTML = U.fmt(S.v1, 2) + ' <span class="unit">m/s</span>';
      G['m-v2'].innerHTML = U.fmt(v2, 2) + ' <span class="unit">m/s</span>';
      G['m-q'].innerHTML = U.sci(Q, 2) + ' <span class="unit">m³/s</span>';
      G['m-p1'].innerHTML = U.fmt(S.P1 / 1000, 1) + ' <span class="unit">kPa</span>';
      G['m-p2'].innerHTML = U.fmt(ven.P2 / 1000, 1) + ' <span class="unit">kPa</span>';
      G['m-dp'].innerHTML = U.fmt(ven.dP / 1000, 1) + ' <span class="unit">kPa</span>';
      G['m-sum1'].innerHTML = U.fmt(ven.total1 / 1000, 1) + ' <span class="unit">kPa</span>';
      G['m-sum2'].innerHTML = U.fmt(ven.total2 / 1000, 1) + ' <span class="unit">kPa</span>';
      if (G['m-status']) {
        G['m-status'].innerHTML = 'P₁ + ½ρv₁² = ' + U.fmt(ven.total1 / 1000, 1) + ' kPa · P₂ + ½ρv₂² = ' +
          U.fmt(ven.total2 / 1000, 1) + ' kPa — equal: the traded pressure became kinetic energy per volume (½ρv² went from ' +
          U.fmt(ven.dyn1 / 1000, 1) + ' to ' + U.fmt(ven.dyn2 / 1000, 1) + ' kPa).';
      }
    }

    /* graph: pressure and speed along the pipe */
    if (graph) {
      var pPts = [], vPts = [];
      var total = ven.total1;
      for (var i = 0; i <= 60; i++) {
        var xx = i / 60;
        var vv = Q / areaAt(xx);
        vPts.push({ x: xx, y: vv });
        pPts.push({ x: xx, y: Math.max(0, total - 0.5 * S.rho * vv * vv) / 1000 });
      }
      graph.setSeries([
        { points: pPts, color: BLUE, label: 'pressure P(x) (kPa)' },
        { points: vPts.map(function (d) { return { x: d.x, y: d.y }; }), color: CORAL, dashed: true, label: 'speed v(x) (m/s)' }
      ], { xLabel: 'Position along pipe (0 → 1)', yLabel: 'P (kPa) · v (m/s)' });
      graph.draw();
    }

    if (G['sim-badge']) {
      G['sim-badge'].innerHTML = 'Venturi · Q = ' + U.sci(Q, 2) + ' m³/s · v₂ = ' + U.fmt(v2, 1) +
        ' m/s · ΔP = ' + U.fmt(ven.dP / 1000, 1) + ' kPa' + (S.running === 'running' ? ' · flowing' : '');
    }
  }

  function barTracker(ctx, x, y, w, val, label, color) {
    var frac = U.clamp(Math.abs(val) / 2.6e5, 0, 1);
    ctx.fillStyle = '#EDE7DA';
    rr(ctx, x, y - 12, w, 12, 6); ctx.fill();
    ctx.fillStyle = color;
    rr(ctx, x, y - 12, Math.max(6, w * frac), 12, 6); ctx.fill();
    txt(ctx, label + ': ' + U.fmt(val / 1000, 1) + ' kPa', x + w / 2, y + 6, { color: MUTED, size: 10 });
  }

  function drawTank(ctx, W, H) {
    var v = P.torricelli(S.h, 9.8);
    var range = S.h > 0 ? P.jetRange(S.h, S.yHole, 9.8) : 0;

    /* geometry: tank on the left, jet arcs to the right */
    var ground = H - 34;
    var scale = Math.min((H - 80) / (S.h0 + S.yHole + 0.6), (W * 0.5) / Math.max(range, 1.5));
    var tankX = 36, tankW = Math.min(W * 0.26, 150);
    var holeY = ground - S.yHole * scale;
    var surfY = holeY - S.h * scale;
    var topY = ground - (S.h0 + S.yHole) * scale - 8;

    /* water in tank */
    ctx.fillStyle = 'rgba(141,181,244,.4)';
    ctx.fillRect(tankX, surfY, tankW, holeY - surfY);
    /* tank walls (open top, hole on the right at holeY) */
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(tankX, topY); ctx.lineTo(tankX, ground);
    ctx.moveTo(tankX + tankW, topY); ctx.lineTo(tankX + tankW, holeY);
    ctx.moveTo(tankX, ground - 2); ctx.lineTo(tankX + 46, ground - 2);
    ctx.stroke();
    /* ground */
    ctx.strokeStyle = 'rgba(23,39,71,.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(14, ground); ctx.lineTo(W - 14, ground); ctx.stroke();

    /* hole + jet */
    ctx.fillStyle = CORAL;
    ctx.beginPath(); ctx.arc(tankX + tankW, holeY, 4.5, 0, Math.PI * 2); ctx.fill();
    if (S.h > 0.002) {
      ctx.strokeStyle = '#5B8DEF'; ctx.lineWidth = 3;
      ctx.beginPath();
      var steps = 40;
      var tLand = Math.sqrt(2 * S.yHole / 9.8);
      for (var i = 0; i <= steps; i++) {
        var tt = tLand * i / steps;
        var jx = tankX + tankW + v * tt * scale;
        var jy = holeY + 0.5 * 9.8 * tt * tt * scale;
        if (jy > ground) break;
        if (i === 0) ctx.moveTo(jx, jy); else ctx.lineTo(jx, jy);
      }
      ctx.stroke();
      var lx = tankX + tankW + range * scale;
      ctx.fillStyle = CORAL;
      ctx.beginPath();
      ctx.moveTo(lx - 6, ground); ctx.lineTo(lx, ground - 9); ctx.lineTo(lx + 6, ground);
      ctx.closePath(); ctx.fill();
      txt(ctx, 'range = ' + U.fmt(range, 2) + ' m', lx, ground + 12, { color: CORAL, size: 10.5, weight: 700 });
    }

    /* labels */
    txt(ctx, 'h = ' + U.fmt(S.h, 2) + ' m', tankX + tankW / 2, (surfY + holeY) / 2, { color: INK, size: 11, weight: 700 });
    ctx.strokeStyle = MUTED; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(tankX - 6, surfY); ctx.lineTo(tankX + tankW + 10, surfY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tankX - 6, holeY); ctx.lineTo(tankX + tankW + 10, holeY); ctx.stroke(); ctx.setLineDash([]);
    txt(ctx, 'surface', tankX + tankW + 16, surfY, { color: MUTED, size: 10, align: 'left' });
    txt(ctx, 'hole, ' + U.fmt(S.yHole, 2) + ' m up', tankX + tankW + 16, holeY, { color: MUTED, size: 10, align: 'left' });
    txt(ctx, 'v = √(2gh) = ' + U.fmt(v, 2) + ' m/s', tankX + tankW + 14, holeY - 18, { color: CORAL, size: 11, weight: 700, align: 'left' });

    /* readouts */
    if (G['m-h']) {
      G['m-h'].innerHTML = U.fmt(S.h, 2) + ' <span class="unit">m</span>';
      G['m-vjet'].innerHTML = U.fmt(v, 2) + ' <span class="unit">m/s</span>';
      G['m-range'].innerHTML = U.fmt(range, 2) + ' <span class="unit">m</span>';
      G['m-time'].innerHTML = U.fmt(S.jetT, 0) + ' <span class="unit">s</span>';
      if (G['m-status']) {
        G['m-status'].textContent = S.h <= 0.002
          ? 'Tank drained: h → 0 so v = √(2gh) → 0. Reset and try a bigger hole — the level (and the jet) then fall faster.'
          : 'Torricelli: v = √(2 × 9.8 × ' + U.fmt(S.h, 2) + ') = ' + U.fmt(v, 2) + ' m/s — the free-fall speed from the surface to the hole.';
      }
    }
    if (G['sim-badge']) {
      G['sim-badge'].innerHTML = (S.running === 'running' ? 'Draining · ' : S.running === 'paused' ? 'Paused · ' : 'Ready · ') +
        'h = ' + U.fmt(S.h, 2) + ' m · v = ' + U.fmt(v, 2) + ' m/s';
    }
  }

  function arrowH(ctx, x, y, len, label, color) {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.lineTo(x + len / 2, y); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + len / 2, y);
    ctx.lineTo(x + len / 2 - 9, y - 5);
    ctx.lineTo(x + len / 2 - 9, y + 5);
    ctx.closePath(); ctx.fill();
    txt(ctx, label, x, y - 13, { color: color, size: 10.5, weight: 700 });
  }
  function txt(ctx, s, x, y, o) {
    ctx.fillStyle = (o && o.color) || INK;
    ctx.font = ((o && o.weight) || 400) + ' ' + ((o && o.size) || 11) + 'px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = (o && o.align) || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
})(window.NERDLYY = window.NERDLYY || {});
