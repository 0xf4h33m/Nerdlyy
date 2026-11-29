/* Nerdlyy — Viscosity & Terminal Velocity Lab: a sphere falls through a fluid,
   decelerating its own acceleration via Stokes drag F = 6πηrv until it settles
   at v_t = 2r²(ρs − ρf)g / 9η. The v–t graph shows the approach to terminal
   velocity; the challenge mode hides the fluid's η and makes you measure it by
   timing the terminal fall between two marks. Physics (pure) in
   js/physics/viscosity.js. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.viscosity, K = N.labkit;
  var LAB = 'viscosity';

  var INK = '#172747', CORAL = '#FF6B50', BLUE = '#5B8DEF', MINT = '#1E9E7B',
    TRACK = '#9FB0C8', MUTED = '#4A5A75';

  var FALL = 0.25;             // cylinder working depth (m)
  var MARK_A = 0.05, MARK_B = 0.20;   // timing marks (m below release)

  var S = {
    sphere: 'steel', fluid: 'oil', r: 0.001, g: 9.8,
    play: 1,                   // playback speed multiplier (visual only)
    state: { y: 0, v: 0 },
    t: 0, vData: [], mode: 'idle', done: false,
    // challenge mode
    challenge: null            // {etaTrue, rhoF, tA, tB, running}
  };
  var G = {}, loop, graph, btns;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'sphere', 'fluid', 'r', 'play',
      'run', 'pause', 'reset', 'challenge-btn',
      'm-v', 'm-vt', 'm-y', 'm-fdrag', 'm-weff', 'm-re', 'm-status',
      'predict-input', 'predict-btn', 'predict-result',
      'ch-input', 'ch-check', 'ch-result', 'ch-note',
      'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (G['sphere']) G['sphere'].addEventListener('change', function () { S.sphere = G['sphere'].value; resetSim(); });
    if (G['fluid']) G['fluid'].addEventListener('change', function () { S.fluid = G['fluid'].value; resetSim(); });
    if (G['play']) G['play'].addEventListener('change', function () { S.play = +G['play'].value; });
    K.bindSlider('r', function (v) { S.r = v; resetSim(); }, function (v) { return U.fmt(v * 1000, 2) + ' mm radius'; });

    loop = K.makeLoop({
      subDt: 1 / 240,
      step: function (dt) {
        var fluid = curFluid();
        var p = { r: S.r, rhoS: curSphere().rho, rhoF: fluid.rho, eta: fluid.eta, g: S.g };
        P.step(S.state, p, dt * S.play);
        S.t += dt * S.play;
        if (S.vData.length < 4000 && (S.vData.length === 0 || S.t - S.vData[S.vData.length - 1].t > 0.005)) {
          S.vData.push({ t: S.t, v: S.state.v });
        }
        // challenge timing
        if (S.challenge) {
          if (S.challenge.tA == null && S.state.y >= MARK_A) S.challenge.tA = S.t;
          if (S.challenge.tA != null && S.challenge.tB == null && S.state.y >= MARK_B) {
            S.challenge.tB = S.t;
            updateChallengeNote();
          }
        }
        if (S.state.y >= FALL) { S.done = true; return false; }
        return true;
      },
      draw: draw
    });
    btns = K.runButtons({
      onRun: function () { S.mode = 'running'; loop.start(); btns.set('running'); },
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
        var fluid = curFluid();
        return {
          actual: P.terminalVelocity(S.r, curSphere().rho, fluid.rho, S.g, fluid.eta), unit: 'm/s', digits: 3,
          note: 'v_t = 2r²(ρ_s − ρ_f)g/(9η) with r = ' + U.fmt(S.r * 1000, 2) + ' mm, ' + curSphere().name +
            ' (ρ_s = ' + curSphere().rho + ' kg/m³), ' + fluid.name + ' (ρ_f = ' + fluid.rho + ', η = ' + fluid.eta + ' Pa·s).'
        };
      }
    });

    if (G['quiz-box']) N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Viscosity & Stokes\u2019 law — check your understanding',
      questions: [
        {
          q: 'A 1.0 mm radius steel sphere (ρ_s = 7800 kg/m³) falls through oil (ρ_f = 900 kg/m³, η = 0.5 Pa·s). Its terminal velocity is about',
          options: ['0.030 m/s', '0.30 m/s', '3.0 m/s', '15 m/s'],
          answer: 0,
          explain: 'v_t = 2r²(ρ_s − ρ_f)g/(9η) = 2 × 10⁻⁶ × 6900 × 9.8/(9 × 0.5) = 0.030 m/s — a slow, timeable fall, exactly why the falling-sphere method works.'
        },
        {
          q: 'Doubling the sphere\u2019s radius (same materials) multiplies the terminal velocity by',
          options: ['2', '4', '8', '½'],
          answer: 1,
          explain: 'Weight and buoyancy grow as r³ but Stokes drag grows only as r, so v_t ∝ r²: doubling r quadruples v_t.'
        },
        {
          q: 'Stokes\u2019 law F = 6πηrv is valid for a falling sphere only when',
          options: ['the fluid is water', 'the sphere Reynolds number is about 1 or less (creeping flow)', 'the sphere is hot', 'the fall is very fast'],
          answer: 1,
          explain: 'Stokes\u2019 result is a creeping-flow solution: Re_p = ρ_f v d/η must be ≲ 1 and the sphere far from walls. The lab shows Re_p live so you can police the regime yourself.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });

    if (G['challenge-btn']) G['challenge-btn'].addEventListener('click', startChallenge);
    if (G['ch-check']) G['ch-check'].addEventListener('click', checkChallenge);
    if (G['ch-input']) G['ch-input'].addEventListener('keydown', function (e) {
      if (e.key === 'Enter') checkChallenge();
    });

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    resetSim();
  });

  function curSphere() { return P.SPHERES[S.sphere] || P.SPHERES.steel; }
  function curFluid() {
    if (S.challenge) return { name: 'Mystery oil', rho: S.challenge.rhoF, eta: S.challenge.etaTrue, tint: '#D9C97F' };
    return P.FLUIDS[S.fluid] || P.FLUIDS.oil;
  }

  function resetSim() {
    if (loop) loop.stop();
    S.state = { y: 0, v: 0 };
    S.t = 0; S.vData = []; S.mode = 'idle'; S.done = false;
    S.challenge = null;
    if (btns) btns.set('idle');
    if (G['fluid']) G['fluid'].disabled = false;
    if (G['ch-input']) G['ch-input'].value = '';
    if (G['ch-result']) G['ch-result'].innerHTML = '';
    updateChallengeNote();
    draw();
  }

  function startChallenge() {
    var etas = [0.25, 0.4, 0.6, 0.8, 1.2];
    var eta = etas[Math.floor(Math.random() * etas.length)];
    S.challenge = { etaTrue: eta, rhoF: 900, tA: null, tB: null };
    if (loop) loop.stop();
    S.state = { y: 0, v: 0 }; S.t = 0; S.vData = []; S.mode = 'idle'; S.done = false;
    if (G['fluid']) G['fluid'].disabled = true;
    if (G['ch-input']) G['ch-input'].value = '';
    if (G['ch-result']) G['ch-result'].innerHTML = '';
    updateChallengeNote();
    U.toast('Mystery oil loaded: run the fall and read the timing between the marks.', 'info');
    draw();
  }

  function updateChallengeNote() {
    if (!G['ch-note']) return;
    if (!S.challenge) { G['ch-note'].innerHTML = 'Time the fall between the two marks and solve η = 2r²(ρ<sub>s</sub> − ρ<sub>f</sub>)g / (9 v).'; return; }
    if (S.challenge.tA == null) {
      G['ch-note'].innerHTML = 'Mystery oil (ρ<sub>f</sub> = 900 kg/m³): run the drop — the stopwatch starts at mark A.';
    } else if (S.challenge.tB == null) {
      G['ch-note'].innerHTML = 'Timing… the sphere is between the marks (0.15 m apart).';
    } else {
      var dt = S.challenge.tB - S.challenge.tA;
      var v = (MARK_B - MARK_A) / dt;
      G['ch-note'].innerHTML = 'Fall 0.150 m between marks took ' + U.fmt(dt, 2) + ' s → measured v = ' +
        U.fmt(v, 4) + ' m/s. Now solve for η and enter it (Pa·s).';
    }
  }

  function checkChallenge() {
    if (!S.challenge || S.challenge.tB == null) {
      U.toast('Run a challenge drop to the second mark first.', 'warn');
      return;
    }
    var el = G['ch-input'];
    var v = parseFloat(el && el.value);
    if (!isFinite(v)) { if (el) el.classList.add('err'); U.toast('Enter your η value first.', 'warn'); return; }
    if (el) el.classList.remove('err');
    var dt = S.challenge.tB - S.challenge.tA;
    var vMeas = (MARK_B - MARK_A) / dt;
    var etaMeas = P.etaFromTerminal(S.r, curSphere().rho, S.challenge.rhoF, S.g, vMeas);
    var pct = Math.abs(etaMeas - v) / Math.max(Math.abs(etaMeas), 1e-12) * 100;
    N.progress.recordPrediction(LAB, { predicted: v, actual: etaMeas });
    if (G['ch-result']) {
      G['ch-result'].innerHTML = '<span class="badge ' + (pct < 10 ? 'badge-ok' : 'badge-plan') + '">' +
        (pct < 10 ? 'Within ' : 'Off by ') + U.fmt(pct, 1) + '%</span> Your η: <strong>' + U.fmt(v, 3) +
        ' Pa·s</strong> · from the timing: <strong>' + U.fmt(etaMeas, 3) + ' Pa·s</strong>' +
        '<br><span class="muted small">η = 2r²(ρ_s − ρ_f)g / (9v) with v = 0.150 m / ' + U.fmt(dt, 2) + ' s = ' + U.fmt(vMeas, 4) + ' m/s.</span>';
    }
    U.toast(pct < 10 ? 'Excellent — η recovered within 10%.' : 'Recorded — check your arithmetic against the formula.', pct < 10 ? 'ok' : 'info');
  }

  /* ================= drawing ================= */
  function draw() {
    drawCylinder();
    drawGraph();
    updateReadouts();
  }

  function drawCylinder() {
    var cv = G['sim-canvas']; if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var fluid = curFluid();
    var vt = P.terminalVelocity(S.r, curSphere().rho, fluid.rho, S.g, fluid.eta);

    var cyL = 26, cyR = W * 0.46;         // cylinder x-extent
    var yTop = 22, yBot = H - 40;
    var yOf = function (y) { return yTop + (y / FALL) * (yBot - yTop); };

    /* fluid */
    ctx.fillStyle = fluid.tint || 'rgba(141,181,244,.35)';
    ctx.globalAlpha = 0.5;
    ctx.fillRect(cyL, yTop, cyR - cyL, yBot - yTop);
    ctx.globalAlpha = 1;
    /* vessel */
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cyL - 4, yTop - 8); ctx.lineTo(cyL - 4, yBot);
    ctx.lineTo(cyR + 4, yBot); ctx.lineTo(cyR + 4, yTop - 8);
    ctx.stroke();

    /* timing marks */
    [[MARK_A, 'A'], [MARK_B, 'B']].forEach(function (m) {
      var y = yOf(m[0]);
      ctx.strokeStyle = MINT; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(cyL - 14, y); ctx.lineTo(cyR + 14, y); ctx.stroke(); ctx.setLineDash([]);
      txt(ctx, m[1], cyR + 26, y, { color: MINT, size: 11, weight: 700 });
    });
    txt(ctx, 'marks 0.150 m apart', (cyL + cyR) / 2, yBot + 14, { color: MUTED, size: 10 });

    /* force arrows on the sphere */
    var sy = yOf(S.state.y);
    var sx = (cyL + cyR) / 2;
    var rad = 7;
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(sx, sy, rad, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(sx, sy, rad - 2, 0, Math.PI * 2); ctx.stroke();

    var Wtot = P.effectiveWeight(S.r, curSphere().rho, fluid.rho, S.g);
    var Fb = (4 / 3) * Math.PI * S.r * S.r * S.r * fluid.rho * S.g;
    var Fd = P.stokesForce(fluid.eta, S.r, S.state.v);
    var scale = 40 / Math.max(Wtot, 1e-12);   // px per newton
    arrowV(ctx, sx, sy, 44, 'W', INK);
    arrowV(ctx, sx - 26, sy, -Math.max(6, Fb * scale), 'F_b', BLUE);
    arrowV(ctx, sx + 26, sy, -Math.max(6, Fd * scale), 'F_d', CORAL);

    /* side panel: live v vs vt */
    var px = W - 116;
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = 'rgba(23,39,71,.25)'; ctx.lineWidth = 1;
    rr(ctx, px, 26, 100, 108, 8); ctx.fill(); ctx.stroke();
    txt(ctx, 'speed meter', px + 50, 40, { color: MUTED, size: 10, weight: 700 });
    var frac = U.clamp(S.state.v / Math.max(vt, 1e-9), 0, 1.15);
    ctx.fillStyle = '#EDE7DA';
    rr(ctx, px + 12, 52, 76, 12, 6); ctx.fill();
    ctx.fillStyle = CORAL;
    rr(ctx, px + 12, 52, Math.max(4, 76 * Math.min(1, frac)), 12, 6); ctx.fill();
    txt(ctx, 'v = ' + U.fmt(S.state.v * 1000, 1) + ' mm/s', px + 50, 78, { color: INK, size: 10.5, weight: 700 });
    ctx.strokeStyle = MINT; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.5;
    var vtY = 52 + 12 * (1 - Math.min(1, 1));
    txt(ctx, 'v_t = ' + U.fmt(vt * 1000, 1) + ' mm/s', px + 50, 94, { color: MINT, size: 10.5, weight: 700 });
    txt(ctx, S.done ? 'landed' : (S.mode === 'running' ? 'falling' : S.mode), px + 50, 114, { color: MUTED, size: 10 });

    /* challenge stopwatch */
    if (S.challenge && S.challenge.tA != null) {
      var tShow = S.challenge.tB != null ? S.challenge.tB - S.challenge.tA : S.t - S.challenge.tA;
      ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.strokeStyle = MINT; ctx.lineWidth = 1.5;
      rr(ctx, px - 10, 146, 120, 26, 13); ctx.fill(); ctx.stroke();
      txt(ctx, 'A→B: ' + U.fmt(tShow, 2) + ' s', px + 50, 159, { color: MINT, size: 11, weight: 700 });
    }
  }

  function drawGraph() {
    if (!graph) return;
    var fluid = curFluid();
    var vt = P.terminalVelocity(S.r, curSphere().rho, fluid.rho, S.g, fluid.eta);
    var series = [];
    if (S.vData.length) {
      series.push({ points: S.vData.map(function (d) { return { x: d.t, y: d.v * 1000 }; }), color: CORAL, label: 'speed v (mm/s)' });
      var tEnd = S.vData[S.vData.length - 1].t;
      series.push({ points: [{ x: 0, y: vt * 1000 }, { x: tEnd, y: vt * 1000 }], color: MINT, dashed: true, label: 'v_t theory (mm/s)' });
    }
    graph.setSeries(series, { xLabel: 'Time (s)', yLabel: 'Speed (mm/s)' });
    graph.draw();
  }

  function updateReadouts() {
    if (!G['m-v']) return;
    var fluid = curFluid();
    var sp = curSphere();
    var vt = P.terminalVelocity(S.r, sp.rho, fluid.rho, S.g, fluid.eta);
    var re = P.sphereReynolds(fluid.rho, S.state.v, S.r, fluid.eta);
    G['m-v'].innerHTML = U.fmt(S.state.v, 4) + ' <span class="unit">m/s</span>';
    G['m-vt'].innerHTML = U.fmt(vt, 4) + ' <span class="unit">m/s</span>';
    G['m-y'].innerHTML = U.fmt(S.state.y * 100, 1) + ' <span class="unit">cm fallen</span>';
    G['m-fdrag'].innerHTML = U.sci(P.stokesForce(fluid.eta, S.r, S.state.v), 2) + ' <span class="unit">N</span>';
    G['m-weff'].innerHTML = U.sci(P.effectiveWeight(S.r, sp.rho, fluid.rho, S.g), 2) + ' <span class="unit">N</span>';
    G['m-re'].innerHTML = U.fmt(re, 3) + (re <= 1 ? ' <span class="unit">(creeping — Stokes valid)</span>' : ' <span class="unit">(Stokes INVALID here)</span>');
    if (G['m-status']) {
      G['m-status'].innerHTML = re > 1
        ? 'Warning: sphere Reynolds number ' + U.fmt(re, 1) + ' > 1 — outside the creeping-flow regime, so the displayed v_t formula overestimates. Real falling-sphere work uses oils and glycerin precisely to avoid this.'
        : 'Balance check: at terminal speed F_d = 6πηrv_t must equal W − F_b = ' +
          U.sci(P.effectiveWeight(S.r, sp.rho, fluid.rho, S.g), 2) + ' N. Currently F_d = ' +
          U.sci(P.stokesForce(fluid.eta, S.r, S.state.v), 2) + ' N.';
    }
    if (G['sim-badge']) {
      G['sim-badge'].innerHTML = (S.challenge ? 'Challenge: mystery oil · ' : fluid.name + ' · ') +
        'r = ' + U.fmt(S.r * 1000, 2) + ' mm · v = ' + U.fmt(S.state.v * 1000, 1) + ' mm/s' +
        (S.mode === 'running' ? ' · falling' : '');
    }
  }

  function arrowV(ctx, x, y, len, label, color) {
    if (Math.abs(len) < 3) return;
    var dir = len > 0 ? 1 : -1;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + len); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y + len);
    ctx.lineTo(x - 4.5, y + len - 7 * dir);
    ctx.lineTo(x + 4.5, y + len - 7 * dir);
    ctx.closePath(); ctx.fill();
    txt(ctx, label, x, y + len / 2 - (dir > 0 ? 8 : -8), { color: color, size: 10, weight: 700 });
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
