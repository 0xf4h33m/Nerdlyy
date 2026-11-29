/* Nerdlyy — shared thermodynamics lab app for three pages, driven by
   window.LAB_CONFIG.mode set in each page's inline script:
     'work'      — PV Work Lab: quasi-static piston, W = ∫P dV as the shaded
                   area under the PV curve, physics sign convention (W by gas).
     'firstlaw'  — First Law Tracker: ΔU = Q − W ledger steps on a PV diagram,
                   plus a scripted cycle where ΔU = 0 and Q_net = W_net.
     'processes' — Process Explorer: isothermal, adiabatic, isobaric and
                   isochoric paths between the same two states, per-path
                   Q, W, ΔU.
   Engine: js/physics/thermo.js (pure, Node-tested). Monatomic vs diatomic
   handled through Cv = R/(γ−1). */
(function (N) {
  'use strict';
  var U = N.utils, T = N.physics.thermo, K = N.labkit;
  var CFG = window.LAB_CONFIG || {};
  var MODE = CFG.mode || 'work';
  var LAB = CFG.labId || (MODE === 'work' ? 'pv-work' : MODE === 'firstlaw' ? 'first-law' : 'process-explorer');

  var INK = '#172747', CORAL = '#FF6B50', BLUE = '#5B8DEF', MINT = '#1E9E7B',
    YELLOW = '#A87B00', PURPLE = '#8D6AD9', MUTED = '#4A5A75';

  var R = 8.314;

  /* shared state */
  var S = {
    n: 1, T: 300, gamma: 5 / 3,
    // work mode
    pathType: 'isobaric', Pconst: 1e5, V: 0.025, V1: 0.025, V2target: 0.027,
    workPts: [], W: 0, running: false,
    // firstlaw mode
    gas: null, steps: [], Q: 500, Won: 200, cycle: null,
    // processes mode
    ratio: 2
  };
  var G = {}, loop;

  document.addEventListener('DOMContentLoaded', function () {
    var ids = ['sim-canvas', 'pv-canvas', 'run', 'pause', 'reset', 'sim-badge',
      'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'm-status'];
    if (MODE === 'work') {
      ids = ids.concat(['ptype', 'P', 'V2', 'm-w', 'm-dv', 'm-p', 'm-v', 'm-t']);
    } else if (MODE === 'firstlaw') {
      ids = ids.concat(['Q', 'W', 'apply-step', 'run-cycle', 'Th', 'Tc',
        'm-u', 'm-t', 'm-v', 'm-p', 'm-q', 'm-w', 'm-du', 'ledger-body']);
    } else {
      ids = ids.concat(['gamma', 'ratio', 'paths-body']);
    }
    ids.forEach(function (id) { G[id] = document.getElementById(id); });

    if (MODE === 'work') initWork();
    else if (MODE === 'firstlaw') initFirstLaw();
    else initProcesses();

    window.addEventListener('pagehide', function () { if (loop) loop.stop(); });
    window.addEventListener('resize', draw);
    draw();
  });

  /* ==================================================================
     MODE 'work' — PV Work Lab
     ================================================================== */
  function initWork() {
    if (G['ptype']) G['ptype'].addEventListener('change', function () { S.pathType = G['ptype'].value; resetWork(); });
    K.bindSlider('P', function (v) { S.Pconst = v; if (S.pathType === 'isobaric') resetWork(); }, function (v) { return U.fmt(v / 1e5, 2) + ' ×10⁵ Pa'; });
    K.bindSlider('V2', function (v) { S.V2target = v; }, function (v) { return U.fmt(v * 1e3, 2) + ' L'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        // quasi-static: creep toward the target volume
        var d = (S.V2target - S.V) * Math.min(1, dt * 1.2);
        if (Math.abs(S.V2target - S.V) < 5e-6) { S.V = S.V2target; recordWorkPoint(); return false; }
        S.V += d;
        recordWorkPoint();
        return true;
      },
      draw: draw
    });
    var btns = K.runButtons({
      onRun: function () { if (S.V === S.V2target) resetWork(true); S.running = true; loop.start(); btns.set('running'); },
      onPause: function () {
        if (loop.isRunning()) { loop.stop(); btns.set('paused'); }
        else { loop.start(); btns.set('running'); }
      },
      onReset: function () { resetWork(); btns.set('idle'); }
    });
    btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: T.workConstantP(1e5, 2e-3), unit: 'J', digits: 0,
          note: 'W = P ΔV with P = 1.0 × 10⁵ Pa and ΔV = +2.0 × 10⁻³ m³: 10⁵ × 0.002 = 200 J done BY the gas (positive by the physics convention).'
        };
      }
    });
    if (G['quiz-box']) N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'PV work — check your understanding',
      questions: [
        {
          q: 'A gas expands at a constant 1.0 × 10⁵ Pa by 2.0 × 10⁻³ m³. The work done by the gas is',
          options: ['50 J', '200 J', '2000 J', '−200 J'],
          answer: 1,
          explain: 'W = P ΔV = 10⁵ × 2 × 10⁻³ = 200 J. Expansion with ΔV > 0 means the gas does positive work on the piston.'
        },
        {
          q: 'On a PV diagram, the work of any quasi-static process equals',
          options: ['the slope of the curve', 'the area under the curve', 'the length of the curve', 'the area of the enclosing rectangle'],
          answer: 1,
          explain: 'W = ∫P dV is by definition the area under the P–V curve — which is why curved paths (isotherms) and straight paths between the same states deliver different work.'
        },
        {
          q: 'The same gas is compressed by 2.0 × 10⁻³ m³ at 1.0 × 10⁵ Pa. With W meaning work done BY the gas, the value is',
          options: ['+200 J', '0 J', '−200 J', '+400 J'],
          answer: 2,
          explain: 'ΔV is negative, so W = P ΔV = −200 J: the piston does 200 J of work ON the gas. Sign conventions differ between physics and chemistry — this lab states its convention on every readout.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
    resetWork();
  }

  function resetWork(keepPoints) {
    if (loop) loop.stop();
    S.running = false;
    S.V = S.V1;
    S.W = 0;
    if (!keepPoints) S.workPts = [{ V: S.V1, P: currentP() }];
    draw();
  }

  function currentP() {
    if (S.pathType === 'isobaric') return S.Pconst;
    return S.n * R * S.T / Math.max(S.V, 1e-6);   // isothermal
  }

  function recordWorkPoint() {
    var p = { V: S.V, P: currentP() };
    var last = S.workPts[S.workPts.length - 1];
    S.W += 0.5 * (last.P + p.P) * (p.V - last.V);
    S.workPts.push(p);
  }

  function drawWork() {
    /* readouts */
    var dV = S.V - S.V1;
    if (G['m-w']) {
      G['m-w'].innerHTML = U.fmt(S.W, 1) + ' <span class="unit">J</span>' + (S.W < 0 ? ' <span class="unit">(work done ON the gas)</span>' : '');
      G['m-dv'].innerHTML = U.fmt(dV * 1e3, 2) + ' <span class="unit">L</span>';
      G['m-p'].innerHTML = U.fmt(currentP() / 1e5, 2) + ' <span class="unit">×10⁵ Pa</span>';
      G['m-v'].innerHTML = U.fmt(S.V * 1e3, 2) + ' <span class="unit">L</span>';
      G['m-t'].innerHTML = (S.pathType === 'isothermal' ? U.fmt(S.T, 0) : U.fmt(S.T * S.V / S.V1, 0)) + ' <span class="unit">K</span>';
      if (G['m-status']) {
        G['m-status'].innerHTML = S.pathType === 'isobaric'
          ? 'Constant-pressure path: every metre of piston motion pushes at P = ' + U.fmt(S.Pconst / 1e5, 2) + ' ×10⁵ Pa, so W grows linearly — the shaded area is a rectangle.'
          : 'Isothermal path: P = nRT/V falls as the gas expands, so each extra litre delivers less work — the shaded area is under a hyperbola. Same ΔV, different W: work is path-dependent.';
      }
    }
    drawPiston(S.V);
    /* PV diagram with shaded work area */
    drawPV(G['pv-canvas'], {
      series: [{ points: S.workPts, color: CORAL, label: 'path taken' }],
      shade: { points: S.workPts, color: 'rgba(255,107,80,.22)' },
      markers: [
        { V: S.V1, P: currentP0(), color: BLUE, label: '1' },
        { V: S.V, P: currentP(), color: CORAL, label: '2' }
      ],
      xLabel: 'Volume (L)', yLabel: 'Pressure (×10⁵ Pa)',
      scaleX: 1e3, scaleY: 1e-5,
      caption: 'Shaded area = W = ' + U.fmt(S.W, 1) + ' J (by the gas)'
    });
    if (G['sim-badge']) {
      G['sim-badge'].innerHTML = (S.pathType === 'isobaric' ? 'Isobaric' : 'Isothermal') +
        ' · V = ' + U.fmt(S.V * 1e3, 2) + ' L · W = ' + U.fmt(S.W, 1) + ' J' + (S.running ? ' · moving' : '');
    }
  }
  function currentP0() { return S.pathType === 'isobaric' ? S.Pconst : S.n * R * S.T / S.V1; }

  /* ==================================================================
     MODE 'firstlaw' — First Law Tracker
     ================================================================== */
  function initFirstLaw() {
    S.gas = { n: 1, T: 300, V: 0.024942 };
    K.bindSlider('Q', function (v) { S.Q = v; }, function (v) { return U.fmt(v, 0) + ' J heat'; });
    K.bindSlider('W', function (v) { S.Won = v; }, function (v) { return U.fmt(v, 0) + ' J work by gas'; });
    K.bindSlider('Th', function (v) { S.Thot = v; }, function (v) { return U.fmt(v, 0) + ' K'; });
    K.bindSlider('Tc', function (v) { S.Tcold = v; }, function (v) { return U.fmt(v, 0) + ' K'; });

    if (G['apply-step']) G['apply-step'].addEventListener('click', function () {
      var r = T.applyLedgerStep(S.gas, S.Q, S.Won);
      S.steps.push(r);
      renderLedger();
      draw();
      U.toast('Step applied: ΔU = ' + U.fmt(r.dU, 1) + ' J.', 'info');
    });
    if (G['run-cycle']) G['run-cycle'].addEventListener('click', function () {
      var Th = Math.max(S.Thot || 400, (S.Tcold || 300) + 50);
      var Tc = S.Tcold || 300;
      S.cycle = T.scriptedCycle(1, Th, Tc, 2);
      S.steps = [];
      renderCycle();
      draw();
      U.toast('Cycle complete: ΣΔU = ' + U.fmt(S.cycle.dUnet, 1) + ' J — Q_net = W_net = ' + U.fmt(S.cycle.Wnet, 1) + ' J.', 'ok');
    });

    var btns = K.runButtons({
      onRun: function () { if (G['apply-step']) G['apply-step'].click(); },
      onPause: function () { },
      onReset: function () {
        S.gas = { n: 1, T: 300, V: 0.024942 };
        S.steps = []; S.cycle = null;
        renderLedger(); draw();
      }
    });

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: T.firstLaw(500, 200), unit: 'J', digits: 0,
          note: 'ΔU = Q − W = 500 − 200 = 300 J. The gas gained 300 J of internal energy — the other 200 J of heat left as work through the piston.'
        };
      }
    });
    if (G['quiz-box']) N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'First law — check your understanding',
      questions: [
        {
          q: 'A gas takes in 500 J of heat and does 200 J of work. Its internal energy changes by',
          options: ['+700 J', '+300 J', '−300 J', '0 J'],
          answer: 1,
          explain: 'ΔU = Q − W = 500 − 200 = +300 J. Energy in minus energy out is the whole law.'
        },
        {
          q: 'Over a complete cycle, a working gas returns to its starting state. Therefore',
          options: ['Q_net = 0', 'W_net = 0', 'ΔU = 0, so Q_net = W_net', 'ΔU = Q_net + W_net'],
          answer: 2,
          explain: 'U is a state function: returning to the start means ΔU = 0 over the cycle, and the first law then forces the net heat to equal the net work — the operating principle of every engine.'
        },
        {
          q: 'Which statement about Q and W between two fixed states is correct?',
          options: ['Both are the same for every path', 'Both depend on the path; only ΔU is path-independent', 'Q is path-independent, W is not', 'Neither can be measured'],
          answer: 1,
          explain: 'Heat and work are transfer bookkeeping — how energy crossed the boundary — so their totals depend on the route. U depends only on the state, and the difference ΔU = Q − W is the invariant.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
    renderLedger();
  }

  function renderLedger() {
    var tb = G['ledger-body'];
    if (!tb) return;
    var q = 0, w = 0;
    var rows = S.steps.map(function (r, i) {
      q += r.Q; w += r.W;
      return '<tr><td class="txt">' + (i + 1) + '. Q ' + U.fmt(r.Q, 0) + ' J · W ' + U.fmt(r.W, 0) + ' J</td>' +
        '<td>' + U.fmt(r.Q, 1) + ' J</td><td>' + U.fmt(r.W, 1) + ' J</td>' +
        '<td><strong>' + U.fmt(r.dU, 1) + ' J</strong></td><td>' + U.fmt(r.T2, 1) + ' K</td></tr>';
    });
    var du = q - w;
    rows.push('<tr class="diff"><td class="txt">Ledger totals (' + S.steps.length + ' steps)</td>' +
      '<td>' + U.fmt(q, 1) + ' J</td><td>' + U.fmt(w, 1) + ' J</td>' +
      '<td><strong>' + U.fmt(du, 1) + ' J</strong></td><td>U = ' + U.fmt(1.5 * R * S.gas.T, 0) + ' J</td></tr>');
    tb.innerHTML = rows.join('');
  }

  function renderCycle() {
    var tb = G['ledger-body'];
    if (!tb || !S.cycle) return;
    var rows = S.cycle.steps.map(function (s, i) {
      return '<tr><td class="txt">' + (i + 1) + '. ' + s.label + '</td>' +
        '<td>' + U.fmt(s.Q, 1) + ' J</td><td>' + U.fmt(s.W, 1) + ' J</td>' +
        '<td><strong>' + U.fmt(s.dU, 1) + ' J</strong></td><td>' + U.fmt(s.Tb, 0) + ' K</td></tr>';
    });
    var c = S.cycle;
    rows.push('<tr class="diff"><td class="txt">Cycle totals — ΔU = 0</td>' +
      '<td>Q_net = ' + U.fmt(c.Qnet, 1) + ' J</td><td>W_net = ' + U.fmt(c.Wnet, 1) + ' J</td>' +
      '<td><strong>' + U.fmt(c.dUnet, 1) + ' J</strong></td><td>η = ' + U.fmt(100 * c.Wnet / c.steps[0].Q, 1) + '%</td></tr>');
    tb.innerHTML = rows.join('');
  }

  function drawFirstLaw() {
    if (!S.gas) return;
    var U0 = 1.5 * R * S.gas.T;
    var q = 0, w = 0;
    S.steps.forEach(function (s) { q += s.Q; w += s.W; });
    if (G['m-u']) {
      G['m-u'].innerHTML = U.fmt(U0, 0) + ' <span class="unit">J</span>';
      G['m-t'].innerHTML = U.fmt(S.gas.T, 1) + ' <span class="unit">K</span>';
      G['m-v'].innerHTML = U.fmt(S.gas.V * 1e3, 2) + ' <span class="unit">L</span>';
      G['m-p'].innerHTML = U.fmt(S.gas.n * R * S.gas.T / S.gas.V / 1e5, 2) + ' <span class="unit">×10⁵ Pa</span>';
      G['m-q'].innerHTML = U.fmt(q, 0) + ' <span class="unit">J</span>';
      G['m-w'].innerHTML = U.fmt(w, 0) + ' <span class="unit">J</span>';
      G['m-du'].innerHTML = U.fmt(q - w, 1) + ' <span class="unit">J</span>';
      if (G['m-status']) {
        var Ustart = 1.5 * R * 300;
        G['m-status'].innerHTML = 'Convention: W = work done BY the gas, so ΔU = Q − W. State check: U = (3/2)nRT = ' +
          U.fmt(U0, 1) + ' J, a change of ' + U.fmt(U0 - Ustart, 1) + ' J from the start (300 K) — the ledger ΣQ − ΣW = ' +
          U.fmt(q - w, 1) + ' J agrees.';
      }
    }
    drawPiston(S.gas.V);
    /* PV diagram of the ledger steps (or the scripted cycle) */
    var series = [], markers = [];
    if (S.cycle) {
      var cp = cyclePoints(S.cycle);
      var cnames = ['1 isothermal exp (hot)', '2 adiabatic exp', '3 isothermal comp (cold)', '4 adiabatic comp'];
      series = cp.map(function (pts, i) {
        return { points: pts, color: [CORAL, YELLOW, BLUE, MINT][i % 4], label: cnames[i] };
      });
    } else if (S.steps.length) {
      series = [{
        points: [{ V: S.steps[0].V1, P: S.steps[0].P1 }].concat(S.steps.map(function (r) { return { V: r.V2, P: r.P2 }; })),
        color: CORAL, label: 'your steps'
      }];
    }
    drawPV(G['pv-canvas'], {
      series: series, markers: markers,
      xLabel: 'Volume (L)', yLabel: 'Pressure (×10⁵ Pa)', scaleX: 1e3, scaleY: 1e-5,
      caption: S.cycle ? 'Scripted cycle — enclosed area = W_net = ' + U.fmt(S.cycle.Wnet, 1) + ' J' :
        (S.steps.length ? 'Step history on the PV plane' : 'Apply steps to draw a path')
    });
    if (G['sim-badge']) {
      G['sim-badge'].innerHTML = 'Monatomic gas · T = ' + U.fmt(S.gas.T, 1) + ' K · U = ' + U.fmt(U0, 0) +
        ' J · ΔU so far = ' + U.fmt(q - w, 1) + ' J';
    }
  }

  /* ==================================================================
     MODE 'processes' — Process Explorer
     ================================================================== */
  function initProcesses() {
    if (G['gamma']) G['gamma'].addEventListener('change', function () { S.gamma = +G['gamma'].value; draw(); });
    K.bindSlider('ratio', function (v) { S.ratio = v; draw(); }, function (v) { return 'V₂/V₁ = ' + U.fmt(v, 2) + '×'; });

    var btns = K.runButtons({
      onRun: function () { draw(); U.toast('Paths recomputed — read the table for per-path Q, W and ΔU.', 'info'); },
      onPause: function () { },
      onReset: function () {
        S.gamma = 5 / 3; S.ratio = 2;
        if (G['gamma']) G['gamma'].value = '1.6667';
        var sl = document.getElementById('ratio');
        if (sl) sl.value = 2;
        var lb = document.getElementById('ratio-val');
        if (lb) lb.innerHTML = 'V₂/V₁ = 2×';
        draw();
      }
    });

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: T.isothermalWork(1, 300, 0.024942, 0.024942 * 2), unit: 'J', digits: 0,
          note: 'W = nRT ln(V₂/V₁) = 1 × 8.314 × 300 × ln 2 = 1729 J for the isothermal doubling. The adiabat delivers less (it cools); the isobar more.'
        };
      }
    });
    if (G['quiz-box']) N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Thermodynamic processes — check your understanding',
      questions: [
        {
          q: 'An ideal gas expands to twice its volume. Along which path does it do the LEAST work?',
          options: ['Isobaric', 'Isothermal', 'Adiabatic', 'All the same'],
          answer: 2,
          explain: 'The adiabat falls below the isotherm (the gas cools as it works), so its area — the work — is smallest. The isobar stays highest and delivers the most.'
        },
        {
          q: 'In an adiabatic process',
          options: ['Q = 0, so ΔU = −W', 'W = 0, so ΔU = Q', 'ΔT = 0 always', 'P is constant'],
          answer: 0,
          explain: 'Adiabatic means no heat exchange: Q = 0, and the first law gives ΔU = −W. An expanding gas pays for its work out of its own internal energy and cools.'
        },
        {
          q: 'A diatomic gas (γ = 7/5) and a monatomic gas (γ = 5/3) expand adiabatically from the same state to twice the volume. The final pressure is',
          options: ['higher for the monatomic gas', 'higher for the diatomic gas', 'the same', 'zero for both'],
          answer: 1,
          explain: 'P₂ = P₁ 2^(−γ): a larger γ suppresses P₂ more, so the monatomic gas ends at lower pressure (0.315 × 10⁵ vs 0.379 × 10⁵ Pa). Steeper adiabat, colder endpoint.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
    draw();
  }

  function drawProcesses() {
    var P1 = 1e5, V1 = R * 300 / 1e5, T1 = 300;
    var paths = T.allProcesses(P1, V1, T1, 1, S.gamma, S.ratio);
    var colors = { isothermal: BLUE, adiabatic: CORAL, isobaric: MINT, isochoric: YELLOW };
    var series = paths.map(function (p) {
      return { points: p.points, color: colors[p.type], label: p.type, dashed: p.type === 'isochoric' };
    });
    drawPV(G['pv-canvas'], {
      series: series,
      markers: [
        { V: V1, P: P1, color: INK, label: '1' },
        { V: paths[0].V2, P: paths[0].P2, color: BLUE, label: '2 (iso)' }
      ],
      xLabel: 'Volume (L)', yLabel: 'Pressure (×10⁵ Pa)', scaleX: 1e3, scaleY: 1e-5,
      caption: 'Four routes from one state (γ = ' + U.fmt(S.gamma, 3) + ', V₂/V₁ = ' + U.fmt(S.ratio, 2) + '×)'
    });
    /* table */
    var tb = G['paths-body'];
    if (tb) {
      var rows = paths.map(function (p) {
        return '<tr><td class="txt">' + p.type + (p.type === 'adiabatic' ? ' (PV<sup>γ</sup>)' : '') + '</td>' +
          '<td>' + U.fmt(p.Q, 1) + ' J</td><td>' + U.fmt(p.W, 1) + ' J</td>' +
          '<td><strong>' + U.fmt(p.dU, 1) + ' J</strong></td>' +
          '<td>' + U.fmt(p.T2, 0) + ' K</td></tr>';
      });
      tb.innerHTML = rows.join('');
    }
    if (G['sim-badge']) {
      G['sim-badge'].innerHTML = 'Four paths, one start · isothermal W = ' + U.fmt(paths[0].W, 0) +
        ' J · adiabatic W = ' + U.fmt(paths[1].W, 0) + ' J · isobaric W = ' + U.fmt(paths[2].W, 0) + ' J';
    }
    if (G['m-status']) {
      G['m-status'].innerHTML = 'Same two temperatures, same ΔU for isobaric vs isochoric (' + U.fmt(paths[2].dU, 1) +
        ' J) — but the isobaric route absorbs ' + U.fmt(paths[2].W, 1) + ' J extra heat to fund its work. ΔU is a state function; Q and W are not.';
    }
    drawPiston(V1 * (1 + (S.ratio - 1) / 2));
  }

  /** PV points of the scripted monatomic cycle: A(V1,Th) → B(V2,Th) →
      C(V2·k,Tc) → D(V1·k,Tc) → A, with k = (Th/Tc)^(1/(γ−1)), γ = 5/3. */
  function cyclePoints(c) {
    var gam = 5 / 3;
    var V1 = c.V1, V2 = c.V2, Th = c.Th, Tc = c.Tc;
    var k = Math.pow(Th / Tc, 1 / (gam - 1));
    var V3 = V2 * k, vD = V1 * k;
    function iso(T, Va, Vb) {
      var pts = [];
      for (var i = 0; i <= 40; i++) { var V = Va + (Vb - Va) * i / 40; pts.push({ V: V, P: R * T / V }); }
      return pts;
    }
    function adi(Ta, Va, Vb) {
      var Pa = R * Ta / Va, pts = [];
      for (var i = 0; i <= 40; i++) { var V = Va + (Vb - Va) * i / 40; pts.push({ V: V, P: Pa * Math.pow(Va / V, gam) }); }
      return pts;
    }
    return [iso(Th, V1, V2), adi(Th, V2, V3), iso(Tc, V3, vD), adi(Tc, vD, V1)];
  }

  /* ==================================================================
     shared renderers
     ================================================================== */
  function draw() {
    if (MODE === 'work') drawWork();
    else if (MODE === 'firstlaw') drawFirstLaw();
    else drawProcesses();
  }

  /** Animated piston in a cylinder, volume-proportional gas height. */
  function drawPiston(V) {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var x0 = W * 0.33, x1 = W * 0.67, yTop = 24, yBot = H - 30;
    var vMin = 0.005, vMax = 0.060;
    var frac = U.clamp((V - vMin) / (vMax - vMin), 0.06, 0.94);
    var py = yTop + (1 - frac) * (yBot - yTop);

    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    rr(ctx, x0, yTop, x1 - x0, yBot - yTop, 8); ctx.fill(); ctx.stroke();

    /* gas tint */
    var tF = 0.5;
    var g = ctx.createLinearGradient(0, py, 0, yBot);
    g.addColorStop(0, 'rgba(141,181,244,.35)');
    g.addColorStop(1, 'rgba(141,181,244,.55)');
    ctx.fillStyle = g;
    ctx.fillRect(x0 + 2, py, x1 - x0 - 4, yBot - py - 2);

    /* dots */
    if (!S.mol) {
      S.mol = [];
      for (var i = 0; i < 24; i++) S.mol.push({ x: Math.random(), y: Math.random(), a: Math.random() * 6.28, w: 0.5 + Math.random() * 1.3 });
    }
    ctx.fillStyle = 'rgba(23,39,71,.7)';
    S.mol.forEach(function (d) {
      d.a += (Math.random() - 0.5) * 0.4;
      d.x += Math.cos(d.a) * d.w * 0.004;
      d.y += Math.sin(d.a) * d.w * 0.004;
      if (d.x < 0 || d.x > 1) d.a = Math.PI - d.a;
      if (d.y < 0 || d.y > 1) d.a = -d.a;
      var px = x0 + 7 + d.x * (x1 - x0 - 14);
      var pvy = py + 7 + d.y * (Math.max(10, yBot - py - 14));
      ctx.beginPath(); ctx.arc(px, pvy, 3, 0, Math.PI * 2); ctx.fill();
    });

    /* piston + rod */
    ctx.fillStyle = INK;
    rr(ctx, x0 - 10, py - 12, (x1 - x0) + 20, 14, 5); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '600 10px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('piston', (x0 + x1) / 2, py - 2.5);
    ctx.strokeStyle = INK; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo((x0 + x1) / 2, py - 12); ctx.lineTo((x0 + x1) / 2, 10); ctx.stroke();

    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 11px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('V = ' + U.fmt(V * 1e3, 2) + ' L', x0 + 8, py + 22);

    function rr(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  }

  /** Custom PV diagram with optional shaded work area (drawn by hand for
      full control over the shading, which the generic Graph class lacks). */
  function drawPV(canvas, cfg) {
    if (!canvas) return;
    var F = U.fitCanvas(canvas), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var all = [];
    (cfg.series || []).forEach(function (s) { all = all.concat(s.points); });
    if (cfg.shade) all = all.concat(cfg.shade.points);
    if (cfg.markers) all = all.concat(cfg.markers.map(function (m) { return { V: m.V, P: m.P }; }));
    if (!all.length) return;
    var vmax = 0, pmax = 0;
    all.forEach(function (p) { if (p.V > vmax) vmax = p.V; if (p.P > pmax) pmax = p.P; });
    vmax *= 1.12; pmax *= 1.15;
    var pad = { l: 54, r: 16, t: 26, b: 42 };
    var pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
    var X = function (V) { return pad.l + (V / vmax) * pw; };
    var Y = function (P) { return pad.t + ph - (P / pmax) * ph; };
    var sx = cfg.scaleX || 1, sy = cfg.scaleY || 1;

    /* grid + ticks */
    ctx.font = '10px ui-monospace, monospace'; ctx.fillStyle = MUTED;
    ctx.strokeStyle = 'rgba(23,39,71,.09)'; ctx.lineWidth = 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (var i = 0; i <= 4; i++) {
      var vx = pad.l + pw * i / 4;
      ctx.beginPath(); ctx.moveTo(vx, pad.t); ctx.lineTo(vx, pad.t + ph); ctx.stroke();
      ctx.fillText(U.fmt(vmax * i / 4 * sx, 1), vx, pad.t + ph + 6);
    }
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (var j = 0; j <= 4; j++) {
      var pyy = pad.t + ph - ph * j / 4;
      ctx.beginPath(); ctx.moveTo(pad.l, pyy); ctx.lineTo(pad.l + pw, pyy); ctx.stroke();
      ctx.fillText(U.fmt(pmax * j / 4 * sy, 1), pad.l - 6, pyy);
    }
    /* axes labels */
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 10.5px Segoe UI, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(cfg.xLabel || 'V', pad.l + pw / 2, H - 14);
    ctx.save(); ctx.translate(12, pad.t + ph / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText(cfg.yLabel || 'P', 0, 0); ctx.restore();

    /* shaded area under the curve */
    if (cfg.shade && cfg.shade.points.length > 1) {
      ctx.beginPath();
      ctx.moveTo(X(cfg.shade.points[0].V), pad.t + ph);
      cfg.shade.points.forEach(function (p) { ctx.lineTo(X(p.V), Y(p.P)); });
      ctx.lineTo(X(cfg.shade.points[cfg.shade.points.length - 1].V), pad.t + ph);
      ctx.closePath();
      ctx.fillStyle = cfg.shade.color || 'rgba(255,107,80,.2)';
      ctx.fill();
    }

    /* series */
    (cfg.series || []).forEach(function (s) {
      if (!s.points.length) return;
      ctx.strokeStyle = s.color; ctx.lineWidth = 2.2;
      if (s.dashed) ctx.setLineDash([6, 4]);
      ctx.beginPath();
      s.points.forEach(function (p, i) {
        if (i === 0) ctx.moveTo(X(p.V), Y(p.P)); else ctx.lineTo(X(p.V), Y(p.P));
      });
      ctx.stroke(); ctx.setLineDash([]);
    });

    /* markers */
    (cfg.markers || []).forEach(function (m) {
      ctx.fillStyle = m.color;
      ctx.beginPath(); ctx.arc(X(m.V), Y(m.P), 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '700 8.5px Segoe UI, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(m.label, X(m.V), Y(m.P) + 0.5);
    });

    /* legend caption */
    if (cfg.caption) {
      ctx.fillStyle = INK; ctx.font = '700 10.5px Segoe UI, sans-serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(cfg.caption, pad.l + 6, 12);
    }
    /* small legend for series colors */
    var lx = W - 16, ly = 14;
    (cfg.series || []).slice().reverse().forEach(function (s) {
      if (!s.label || !s.points.length) return;
      ctx.strokeStyle = s.color; ctx.lineWidth = 2.5;
      if (s.dashed) ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(lx - 26, ly); ctx.lineTo(lx - 10, ly); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = MUTED; ctx.font = '9.5px Segoe UI, sans-serif'; ctx.textAlign = 'right';
      ctx.fillText(s.label, lx - 30, ly);
      ly += 13;
    });
  }
})(window.NERDLYY = window.NERDLYY || {});
