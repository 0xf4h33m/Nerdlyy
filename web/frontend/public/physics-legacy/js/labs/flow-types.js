/* Nerdlyy — Streamline & Turbulent Flow Lab: dye streaks advected through a
   pipe at increasing speed. Laminar flow keeps the dye threads parallel
   (with a parabolic Poiseuille profile); turbulence shreds them. The live
   Reynolds number Re = ρ v d / η gives the verdict. Physics in
   js/physics/flowtypes.js. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.flowtypes, K = N.labkit;
  var LAB = 'flow-types';
  var INK = '#172747', CORAL = '#FF6B50', BLUE = '#5B8DEF', MINT = '#1E9E7B',
    TRACK = '#9FB0C8', MUTED = '#4A5A75';

  var S = {
    fluid: 'water', v: 0.5, d: 0.02,
    t: 0, running: false,
    streaks: []   // dye particles: {x (0..1), y (-1..1 across radius), hue}
  };
  var G = {}, loop, btns;

  var COLORS = [CORAL, BLUE, MINT, '#B07E00', '#8D6AD9'];

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'fluid', 'v', 'd', 'run', 'pause', 'reset',
      'm-re', 'm-regime', 'm-v', 'm-d', 'm-eta', 'm-status', 'sim-badge',
      'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (G['fluid']) G['fluid'].addEventListener('change', function () { S.fluid = G['fluid'].value; seed(); draw(); });
    K.bindSlider('v', function (v) { S.v = v; draw(); }, function (v) { return U.fmt(v, 2) + ' m/s'; });
    K.bindSlider('d', function (v) { S.d = v; draw(); }, function (v) { return U.fmt(v * 1000, 0) + ' mm'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        S.t += dt;
        var fluid = P.FLUIDS[S.fluid];
        var Re = P.reynolds(fluid.rho, S.v, S.d, fluid.eta);
        var turb = Math.max(0, Math.min(1, (Re - 2000) / 4000)); // 0 laminar -> 1 fully turbulent
        S.streaks.forEach(function (p) {
          // Poiseuille-like profile: centre faster than walls
          var vLocal = S.v * (1.35 - 0.7 * p.y * p.y);
          p.x += vLocal * dt / 8;            // visual transit ~ 8 s at v
          p.x += turb * 0.2 * dt;            // slight extra mixing drift
          if (turb > 0.02) {
            p.y += (Math.random() - 0.5) * turb * 2.4 * dt;
            p.jit = (p.jit || 0) + (Math.random() - 0.5) * turb * 2.2 * dt;
          }
          if (p.x > 1.02) { p.x -= 1.04; p.y = p.y0; p.jit = 0; }
          p.y = Math.max(-0.94, Math.min(0.94, p.y));
        });
        return true;
      },
      draw: draw
    });
    btns = K.runButtons({
      onRun: function () { if (!S.streaks.length) seed(); loop.start(); btns.set('running'); },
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
          actual: P.reynolds(1000, 0.5, 0.02, 0.001), unit: '', digits: 0,
          note: 'Re = ρ v d / η = 1000 × 0.5 × 0.02 / 0.001 = 10,000 — well above 3000, so the flow is turbulent. (Predict the Reynolds number as a plain number.)'
        };
      }
    });
    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Flow regimes — check your understanding',
        questions: [
          {
            q: 'Water (ρ = 1000 kg/m³, η = 0.001 Pa·s) flows at 0.5 m/s through a 2 cm pipe. Re = ρvd/η is',
            options: ['100 — laminar', '1000 — laminar', '10,000 — turbulent', '0.01 — barely moving'],
            answer: 2,
            explain: 'Re = 1000 × 0.5 × 0.02 / 0.001 = 10,000, far above the ~3000 threshold: eddies dominate. Slow to 0.05 m/s and Re = 1000 — comfortably laminar.'
          },
          {
            q: 'At the same speed, replacing water with a much more viscous oil makes the flow',
            options: ['more likely to go turbulent', 'more likely to stay laminar', 'unchanged — viscosity is not in Re', 'impossible to classify'],
            answer: 1,
            explain: 'η sits in the denominator of Re = ρvd/η: more viscosity means a smaller Reynolds number, and viscous damping smooths the disturbances that would grow into turbulence.'
          },
          {
            q: 'In steady laminar pipe flow, a dye thread injected at one point',
            options: ['diffuses across the pipe within seconds', 'travels along a smooth line without crossing its neighbours', 'immediately spirals', 'sinks to the bottom of the pipe'],
            answer: 1,
            explain: 'Laminar (streamline) flow means layers slide smoothly past each other — the dye marks one streamline and stays on it. Only turbulence mixes it across the pipe.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }
    window.addEventListener('pagehide', function () { loop.stop(); });
    seed();
    draw();
  });

  function seed() {
    S.streaks = [];
    var rows = 5;
    for (var i = 0; i < rows; i++) {
      var y = -0.75 + 1.5 * i / (rows - 1);
      for (var j = 0; j < 14; j++) {
        S.streaks.push({ x: j / 14 + Math.random() * 0.03, y: y, y0: y, jit: 0, hue: i % COLORS.length });
      }
    }
  }

  function draw() {
    var cv = G['sim-canvas']; if (!cv) return;
    var f = U.fitCanvas(cv), ctx = f.ctx, W = f.w, H = f.h;
    ctx.clearRect(0, 0, W, H);
    var fluid = P.FLUIDS[S.fluid];
    var Re = P.reynolds(fluid.rho, S.v, S.d, fluid.eta);
    var reg = P.regime(Re);
    var turb = Math.max(0, Math.min(1, (Re - 2000) / 4000));

    /* pipe */
    var pipeL = 30, pipeR = W - 30, cy = H * 0.46, R = Math.min(H * 0.26, 86);
    ctx.fillStyle = hexA(fluid.tint, 0.3);
    roundRect(ctx, pipeL, cy - R, pipeR - pipeL, 2 * R, R); ctx.fill();
    ctx.strokeStyle = TRACK; ctx.lineWidth = 4;
    roundRect(ctx, pipeL, cy - R, pipeR - pipeL, 2 * R, R); ctx.stroke();
    txt(ctx, 'pipe · d = ' + U.fmt(S.d * 1000, 0) + ' mm · ' + fluid.name, pipeL + 8, cy - R - 16, { color: MUTED, size: 11, align: 'left' });

    /* laminar streamlines (static guides) */
    if (turb < 0.5) {
      ctx.setLineDash([3, 5]);
      for (var i = -2; i <= 2; i++) {
        var yy = cy + i * R * 0.38;
        ctx.strokeStyle = 'rgba(91,141,239,' + (0.5 - turb) + ')';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pipeL + 20, yy);
        ctx.lineTo(pipeR - 20, yy);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    /* dye particles */
    S.streaks.forEach(function (p) {
      var px = pipeL + 14 + p.x * (pipeR - pipeL - 28);
      var py = cy + (p.y + (p.jit || 0)) * R * 0.82;
      ctx.fillStyle = COLORS[p.hue];
      ctx.globalAlpha = 0.9 - 0.5 * turb;
      ctx.beginPath();
      ctx.arc(px, py, 2.6 + 1.2 * turb, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    });

    /* injector */
    ctx.fillStyle = INK;
    roundRect(ctx, pipeL + 2, cy - 8, 10, 16, 2); ctx.fill();
    txt(ctx, 'dye', pipeL + 7, cy - 22, { color: INK, size: 10, weight: 600 });

    /* regime banner */
    var banner = {
      laminar: { c: MINT, t: 'LAMINAR — smooth streamlines' },
      transitional: { c: '#B07E00', t: 'TRANSITIONAL — bursts of disorder' },
      turbulent: { c: CORAL, t: 'TURBULENT — eddies and mixing' }
    }[reg.id];
    ctx.fillStyle = banner.c;
    roundRect(ctx, W / 2 - 150, H - 74, 300, 30, 15); ctx.fill();
    txt(ctx, banner.t, W / 2, H - 59, { color: '#fff', size: 12.5, weight: 700 });
    txt(ctx, 'Re = ρ v d / η = ' + U.sci(Re, 2) + '   ·   ' + reg.hint, W / 2, H - 30, { color: MUTED, size: 10.5 });

    /* readouts */
    if (G['m-re']) G['m-re'].innerHTML = U.sci(Re, 2);
    if (G['m-regime']) {
      G['m-regime'].innerHTML = reg.label;
      G['m-regime'].style.color = banner.c;
    }
    if (G['m-v']) G['m-v'].innerHTML = U.fmt(S.v, 2) + ' <span class="unit">m/s</span>';
    if (G['m-d']) G['m-d'].innerHTML = U.fmt(S.d * 1000, 0) + ' <span class="unit">mm</span>';
    if (G['m-eta']) G['m-eta'].innerHTML = U.sci(fluid.eta, 2) + ' <span class="unit">Pa·s</span>';
    if (G['m-status']) {
      G['m-status'].textContent = fluid.name + ': ρ = ' + U.fmt(fluid.rho, 0) + ' kg/m³, η = ' + U.sci(fluid.eta, 2) +
        ' Pa·s. Pipe thresholds (empirical): Re < 2000 laminar · 2000–3000 transitional · > 3000 turbulent.';
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = (loop && loop.isRunning() ? 'Flowing · ' : 'Paused · ') +
        'v = ' + U.fmt(S.v, 2) + ' m/s · Re = ' + U.sci(Re, 2) + ' · ' + reg.short;
    }
  }

  /* ---------- helpers ---------- */
  function hexA(hex, a) {
    var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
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
