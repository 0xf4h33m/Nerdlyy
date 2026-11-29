/* Nerdlyy — Continuity Equation Lab: a pipe with two sections of adjustable
   area. Particles speed up through the constriction while the volume flow
   rate Q = A v stays constant (mass conservation, incompressible flow).
   Physics in js/physics/continuity.js (pure, Node-tested). */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.continuity, K = N.labkit;
  var LAB = 'continuity';
  var INK = '#172747', CORAL = '#FF6B50', BLUE = '#5B8DEF', MINT = '#1E9E7B',
    TRACK = '#9FB0C8', MUTED = '#4A5A75';

  var S = {
    A1: 0.01, A2: 0.002, v1: 2, rho: 1000,
    t: 0, parts: []
  };
  var G = {}, loop, btns;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'A1', 'A2', 'v1', 'run', 'pause', 'reset',
      'm-v1', 'm-v2', 'm-q', 'm-mfr', 'm-d1', 'm-d2', 'm-status', 'sim-badge',
      'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('A1', function (v) { S.A1 = v; draw(); }, function (v) { return U.fmt(v * 1e4, 0) + ' cm²'; });
    K.bindSlider('A2', function (v) { S.A2 = v; draw(); }, function (v) { return U.fmt(v * 1e4, 1) + ' cm²'; });
    K.bindSlider('v1', function (v) { S.v1 = v; draw(); }, function (v) { return U.fmt(v, 1) + ' m/s'; });

    seed();
    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        S.t += dt;
        var Q = P.flowRate(S.A1, S.v1);
        var vMax = Q / Math.min(S.A1, S.A2);
        S.parts.forEach(function (p) {
          var A = areaAt(p.x);
          var v = Q / A;                       // local speed
          p.x += v / vMax * 0.22 * dt;         // visual: cross pipe in ~4.5 s at max speed
          if (p.x > 1) { p.x -= 1; p.f = (Math.random() * 2 - 1) * 0.85; }
        });
        return true;
      },
      draw: draw
    });
    btns = K.runButtons({
      onRun: function () { if (!S.parts.length) seed(); loop.start(); btns.set('running'); },
      onPause: function () {
        if (loop.isRunning()) { loop.stop(); btns.set('paused'); }
        else { loop.start(); btns.set('running'); }
      },
      onReset: function () { loop.stop(); S.t = 0; seed(); btns.set('idle'); draw(); }
    });
    btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: P.velocityOut(0.01, 2, 0.002), unit: 'm/s', digits: 1,
          note: 'A₁v₁ = A₂v₂ → v₂ = 0.01 × 2 / 0.002 = 10 m/s, five times faster in the throat (set A₁ = 100 cm², v₁ = 2 m/s, A₂ = 20 cm²).'
        };
      }
    });
    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Continuity — check your understanding',
        questions: [
          {
            q: 'Water flows at 2 m/s through a pipe of area 0.01 m² that narrows to 0.002 m². In the narrow section the speed is',
            options: ['0.4 m/s', '2 m/s', '10 m/s', '20 m/s'],
            answer: 2,
            explain: 'A₁v₁ = A₂v₂ = 0.02 m³/s, so v₂ = 0.02/0.002 = 10 m/s. The flow rate is fixed; squeeze the area and the speed must rise.'
          },
          {
            q: 'The volume flow rate Q is measured in',
            options: ['m/s', 'm²', 'm³/s', 'kg'],
            answer: 2,
            explain: 'Q = A v has units m² × m/s = m³/s — a volume every second. Multiply by density to get the mass flow rate in kg/s, which is what is truly conserved.'
          },
          {
            q: 'You partly thumb the end of a garden hose and the jet speeds up because',
            options: ['pressure from your thumb adds energy', 'the reduced exit area forces the same flow rate through less area', 'water shrinks under pressure', 'gravity pulls harder on a narrow stream'],
            answer: 1,
            explain: 'The pump pushes roughly the same volume per second; constricting the exit lowers the effective area, and A v = constant does the rest — continuity, not extra energy.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }
    window.addEventListener('pagehide', function () { loop.stop(); });
    draw();
  });

  function seed() {
    S.parts = [];
    for (var i = 0; i < 46; i++) {
      S.parts.push({ x: Math.random(), f: (Math.random() * 2 - 1) * 0.85 });
    }
  }

  /** Smooth area profile along the pipe: A1 → A2 → A1 with cosine transitions. */
  function areaAt(x) {
    var lo = 0.32, hi = 0.68;
    if (x <= lo || x >= hi) return S.A1;
    var u = (x - lo) / (hi - lo);
    return S.A1 + (S.A2 - S.A1) * smooth(u);
  }
  function smooth(u) {
    // 0 at u=0, 1 at u=0.5, back to 0 at u=1
    return u <= 0.5 ? (0.5 - 0.5 * Math.cos(Math.PI * 2 * u)) : (0.5 + 0.5 * Math.cos(Math.PI * 2 * (u - 0.5)));
  }

  function draw() {
    var cv = G['sim-canvas']; if (!cv) return;
    var f = U.fitCanvas(cv), ctx = f.ctx, W = f.w, H = f.h;
    ctx.clearRect(0, 0, W, H);
    var v2 = P.velocityOut(S.A1, S.v1, S.A2);
    var Q = P.flowRate(S.A1, S.v1);

    /* pipe geometry: half-height ∝ sqrt(area) */
    var pipeL = 26, pipeR = W - 26, cy = H * 0.47;
    var hMax = Math.min(H * 0.3, 100);
    var r1 = hMax;                                   // A1 maps to the full half-height
    var r2 = hMax * Math.sqrt(S.A2 / S.A1);
    function halfAt(x) {
      var a = areaAt(x);
      return hMax * Math.sqrt(a / S.A1);
    }
    // fluid fill + walls
    ctx.beginPath();
    ctx.moveTo(pipeL, cy - r1);
    for (var x = pipeL; x <= pipeR; x += 4) ctx.lineTo(x, cy - halfAt((x - pipeL) / (pipeR - pipeL)));
    for (var x2 = pipeR; x2 >= pipeL; x2 -= 4) ctx.lineTo(x2, cy + halfAt((x2 - pipeL) / (pipeR - pipeL)));
    ctx.closePath();
    ctx.fillStyle = 'rgba(141,181,244,.32)';
    ctx.fill();
    ctx.strokeStyle = TRACK; ctx.lineWidth = 4;
    ctx.stroke();
    txt(ctx, 'section 1 · A₁ = ' + U.fmt(S.A1 * 1e4, 0) + ' cm² (d = ' + U.fmt(P.diameterForArea(S.A1) * 1000, 0) + ' mm)',
      pipeL + (pipeR - pipeL) * 0.16, cy + r1 + 20, { color: MUTED, size: 10.5 });
    txt(ctx, 'throat · A₂ = ' + U.fmt(S.A2 * 1e4, 1) + ' cm² (d = ' + U.fmt(P.diameterForArea(S.A2) * 1000, 0) + ' mm)',
      pipeL + (pipeR - pipeL) * 0.5, cy + r2 - 16, { color: INK, size: 10.5, weight: 600 });

    /* particles */
    var vMax = Q / Math.min(S.A1, S.A2);
    S.parts.forEach(function (p) {
      var px = pipeL + p.x * (pipeR - pipeL);
      var hr = halfAt(p.x);
      var py = cy + p.f * hr * 0.86;
      var A = areaAt(p.x);
      var v = Q / A;
      var big = v / vMax > 0.7;
      ctx.fillStyle = big ? CORAL : BLUE;
      ctx.beginPath(); ctx.arc(px, py, 2.7, 0, Math.PI * 2); ctx.fill();
    });

    /* Q meters above the two sections */
    meter(ctx, pipeL + (pipeR - pipeL) * 0.16, cy - r1 - 34, 'Q = A₁v₁ = ' + U.sci(Q, 2) + ' m³/s');
    meter(ctx, pipeL + (pipeR - pipeL) * 0.5, cy - r2 - 34, 'Q = A₂v₂ = ' + U.sci(Q, 2) + ' m³/s');

    /* speed labels */
    arrowH(ctx, pipeL + (pipeR - pipeL) * 0.16, cy, 60, 'v₁ = ' + U.fmt(S.v1, 1) + ' m/s', BLUE);
    arrowH(ctx, pipeL + (pipeR - pipeL) * 0.62, cy, 60 + 44 * Math.min(2, v2 / Math.max(S.v1, 0.01)) * 0.5, 'v₂ = ' + U.fmt(v2, 1) + ' m/s', CORAL);

    /* readouts */
    if (G['m-v1']) G['m-v1'].innerHTML = U.fmt(S.v1, 2) + ' <span class="unit">m/s</span>';
    if (G['m-v2']) G['m-v2'].innerHTML = U.fmt(v2, 2) + ' <span class="unit">m/s</span>';
    if (G['m-q']) G['m-q'].innerHTML = U.sci(Q, 3) + ' <span class="unit">m³/s</span>';
    if (G['m-mfr']) G['m-mfr'].innerHTML = U.fmt(P.massFlowRate(S.rho, S.A1, S.v1), 1) + ' <span class="unit">kg/s</span>';
    if (G['m-d1']) G['m-d1'].innerHTML = U.fmt(P.diameterForArea(S.A1) * 1000, 1) + ' <span class="unit">mm</span>';
    if (G['m-d2']) G['m-d2'].innerHTML = U.fmt(P.diameterForArea(S.A2) * 1000, 1) + ' <span class="unit">mm</span>';
    if (G['m-status']) {
      G['m-status'].textContent = 'A₁v₁ = ' + U.sci(S.A1 * S.v1, 2) + ' = A₂v₂ = ' + U.sci(S.A2 * v2, 2) +
        ' m³/s. Speed ratio v₂/v₁ = A₁/A₂ = ' + U.fmt(S.A1 / S.A2, 1) + '×.';
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = (loop && loop.isRunning() ? 'Flowing · ' : 'Paused · ') +
        'Q = ' + U.sci(Q, 2) + ' m³/s everywhere · v₂ = ' + U.fmt(v2, 1) + ' m/s';
    }
  }

  function meter(ctx, x, y, label) {
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = MINT; ctx.lineWidth = 1.6;
    roundRect(ctx, x - 92, y - 13, 184, 26, 13); ctx.fill(); ctx.stroke();
    txt(ctx, label, x, y, { color: MINT, size: 10.5, weight: 700 });
  }
  function arrowH(ctx, x, y, len, label, color) {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.lineTo(x + len / 2, y); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + len / 2, y);
    ctx.lineTo(x + len / 2 - 9, y - 5);
    ctx.lineTo(x + len / 2 - 9, y + 5);
    ctx.closePath(); ctx.fill();
    txt(ctx, label, x, y + 16, { color: color, size: 10.5, weight: 700 });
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
})(window.NERDLYY = window.NERDLYY || {});
