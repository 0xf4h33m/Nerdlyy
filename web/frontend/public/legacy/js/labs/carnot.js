/* Nerdlyy — Carnot Cycle Lab: the four reversible strokes (two isotherms,
   two adiabats) step through on a PV diagram with per-step Q/W tallies, and
   the efficiency lands exactly on η = 1 − T_c/T_h whatever the gas or the
   volumes. A second plot shows the η versus T_c/T_h ceiling line with the
   current operating point marked. Physics (pure) in js/physics/carnot.js. */
(function (N) {
  'use strict';
  var U = N.utils, C = N.physics.carnot, K = N.labkit;
  var LAB = 'carnot';
  var R = 8.314;

  var INK = '#172747', CORAL = '#FF6B50', BLUE = '#5B8DEF', MINT = '#1E9E7B',
    YELLOW = '#A87B00', MUTED = '#4A5A75';

  var S = {
    Th: 500, Tc: 300, ratio: 2, gamma: 5 / 3,
    step: 0,             // steps completed (0..4)
    u: 0,                // progress within current step (0..1)
    mode: 'idle',
    cy: null
  };
  var G = {}, loop, graph;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'eta-canvas', 'Th', 'Tc', 'RATIO', 'gamma',
      'run', 'pause', 'reset', 'next-step', 'sim-badge',
      'm-eta', 'm-eta-c', 'm-qh', 'm-qc', 'm-w', 'steps-body', 'm-status',
      'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    rebuild();
    K.bindSlider('Th', function (v) { S.Th = v; rebuild(); }, function (v) { return U.fmt(v, 0) + ' K'; });
    K.bindSlider('Tc', function (v) { S.Tc = v; rebuild(); }, function (v) { return U.fmt(v, 0) + ' K'; });
    K.bindSlider('RATIO', function (v) { S.ratio = v; rebuild(); }, function (v) { return 'V₂/V₁ = ' + U.fmt(v, 2) + '×'; });
    if (G['gamma']) G['gamma'].addEventListener('change', function () { S.gamma = +G['gamma'].value; rebuild(); });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        if (S.step >= 4) { S.mode = 'done'; return false; }
        S.u += dt / 1.4;                     // ~1.4 s per stroke
        while (S.u >= 1 && S.step < 4) {
          S.u -= 1; S.step++;
          if (S.step >= 4) { S.u = 0; break; }
        }
        return true;
      },
      draw: draw
    });
    var btns = K.runButtons({
      onRun: function () { S.mode = 'running'; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.mode === 'running') { S.mode = 'paused'; loop.stop(); }
        else if (S.mode === 'paused' || S.mode === 'done') { S.mode = 'running'; loop.start(); }
        btns.set('running'); draw();
      },
      onReset: function () { S.step = 0; S.u = 0; S.mode = 'idle'; btns.set('idle'); draw(); }
    });
    btns.set('idle');
    if (G['next-step']) G['next-step'].addEventListener('click', function () {
      if (S.step < 4) { S.step++; S.u = 0; }
      draw();
    });

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: C.carnotEfficiency(S.Th, S.Tc) * 100, unit: '%', digits: 0,
          note: 'η_C = 1 − T_c/T_h = 1 − ' + U.fmt(S.Tc, 0) + '/' + U.fmt(S.Th, 0) + ' — kelvin, always. (For 500 K and 300 K: exactly 40%.)'
        };
      }
    });
    if (G['quiz-box']) N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Carnot — check your understanding',
      questions: [
        {
          q: 'A Carnot engine runs between 500 K and 300 K. Its efficiency is',
          options: ['20%', '40%', '60%', '94%'],
          answer: 1,
          explain: 'η_C = 1 − T_c/T_h = 1 − 300/500 = 0.40. Celsius temperatures would give 1 − 27/227 ≈ 88% — nonsense; kelvin only.'
        },
        {
          q: 'The four strokes of a Carnot cycle are',
          options: ['four isotherms', 'two isotherms + two adiabats', 'two isobars + two isochors', 'one of each process'],
          answer: 1,
          explain: 'Expand isothermally at T_h (absorbing heat), expand adiabatically down to T_c, compress isothermally at T_c (dumping heat), compress adiabatically back up to T_h. The loop closes exactly.'
        },
        {
          q: 'Carnot\u2019s theorem says that between two given reservoirs',
          options: ['all real engines equal the Carnot efficiency', 'no engine — real or ideal — can exceed the Carnot efficiency', 'only steam engines reach Carnot', 'efficiency depends on the working substance'],
          answer: 1,
          explain: 'η_C = 1 − T_c/T_h is the unbeatable ceiling for <em>any</em> engine between those temperatures; real, irreversible engines fall strictly below it. The working substance cancels out entirely.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });

    if (G['eta-canvas']) graph = new N.Graph(G['eta-canvas']);
    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    draw();
  });

  function rebuild() {
    S.cy = C.carnotCycle({ n: 1, Th: S.Th, Tc: S.Tc, V1: 0.01, ratio: S.ratio, gamma: S.gamma });
    S.step = 0; S.u = 0;
    draw();
  }

  function draw() {
    if (!S.cy) return;
    drawPV();
    drawEtaPlot();
    renderTable();
    var t = S.cy.totals;
    if (G['m-eta']) {
      var showEta = S.step >= 4 ? t.eta : C.carnotEfficiency(S.Th, S.Tc);
      G['m-eta'].innerHTML = U.fmt(showEta * 100, 1) + ' <span class="unit">%</span>';
      G['m-eta-c'].innerHTML = U.fmt(t.etaCarnot * 100, 1) + ' <span class="unit">%</span>';
      var qh = 0, qc = 0, w = 0;
      for (var i = 0; i < S.step; i++) {
        var s = S.cy.steps[i];
        w += s.W;
        if (s.Q > 0) qh += s.Q; else qc += -s.Q;
      }
      G['m-qh'].innerHTML = U.fmt(qh, 1) + ' <span class="unit">J absorbed</span>';
      G['m-qc'].innerHTML = U.fmt(qc, 1) + ' <span class="unit">J dumped</span>';
      G['m-w'].innerHTML = U.fmt(w, 1) + ' <span class="unit">J net work</span>';
      if (G['m-status']) {
        G['m-status'].innerHTML = S.step === 0
          ? 'Press Run (or Next stroke) and watch each step\u2019s Q and W accumulate. After all four strokes, compare η from your own tallies with 1 − T_c/T_h.'
          : S.step < 4
            ? 'Stroke ' + S.step + ' of 4 done. ΣQ = ' + U.fmt(qh - qc, 1) + ' J, ΣW = ' + U.fmt(w, 1) + ' J so far.'
            : 'Cycle closed: η from the tallies = ' + U.fmt(t.eta * 100, 1) + '% versus 1 − T_c/T_h = ' +
              U.fmt(t.etaCarnot * 100, 1) + '% — identical, whatever you set the volumes or γ to. That is Carnot\u2019s theorem at work.';
      }
    }
    if (G['sim-badge']) {
      G['sim-badge'].innerHTML = 'T_h = ' + U.fmt(S.Th, 0) + ' K · T_c = ' + U.fmt(S.Tc, 0) + ' K · stroke ' +
        Math.min(S.step + 1, 4) + '/4 · η_C = ' + U.fmt(S.cy.totals.etaCarnot * 100, 0) + '%';
    }
  }

  function partialPoints(stepIdx, u) {
    var pts = S.cy.steps[stepIdx].points;
    var n = Math.max(2, Math.floor(pts.length * U.clamp(u, 0, 1)));
    return pts.slice(0, n);
  }

  function drawPV() {
    var cv = G['sim-canvas']; if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var st = S.cy.states;
    var vmax = st.C.V * 1.12, pmax = st.A.P * 1.15;
    var pad = { l: 56, r: 18, t: 30, b: 44 };
    var pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
    function X(V) { return pad.l + (V / vmax) * pw; }
    function Y(P) { return pad.t + ph - (P / pmax) * ph; }

    /* grid */
    ctx.font = '10px ui-monospace, monospace'; ctx.fillStyle = MUTED;
    ctx.strokeStyle = 'rgba(23,39,71,.09)'; ctx.lineWidth = 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (var i = 0; i <= 4; i++) {
      var vx = pad.l + pw * i / 4;
      ctx.beginPath(); ctx.moveTo(vx, pad.t); ctx.lineTo(vx, pad.t + ph); ctx.stroke();
      ctx.fillText(U.fmt(vmax * i / 4 * 1e3, 1), vx, pad.t + ph + 6);
    }
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (var j = 0; j <= 4; j++) {
      var pyy = pad.t + ph - ph * j / 4;
      ctx.beginPath(); ctx.moveTo(pad.l, pyy); ctx.lineTo(pad.l + pw, pyy); ctx.stroke();
      ctx.fillText(U.fmt(pmax * j / 4 / 1e5, 1), pad.l - 6, pyy);
    }
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 10.5px Segoe UI, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('Volume (L)', pad.l + pw / 2, H - 13);
    ctx.save(); ctx.translate(12, pad.t + ph / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText('Pressure (×10⁵ Pa)', 0, 0); ctx.restore();

    /* faint full cycle for orientation */
    var cols = [CORAL, YELLOW, BLUE, MINT];
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.18;
    S.cy.steps.forEach(function (s, i) {
      ctx.strokeStyle = cols[i];
      ctx.beginPath();
      s.points.forEach(function (p, k) { if (k === 0) ctx.moveTo(X(p.V), Y(p.P)); else ctx.lineTo(X(p.V), Y(p.P)); });
      ctx.stroke();
    });
    ctx.globalAlpha = 1;

    /* completed strokes bold + current stroke partial */
    ctx.lineWidth = 3;
    for (var k = 0; k < Math.min(S.step, 4); k++) {
      ctx.strokeStyle = cols[k];
      ctx.beginPath();
      S.cy.steps[k].points.forEach(function (p, m2) { if (m2 === 0) ctx.moveTo(X(p.V), Y(p.P)); else ctx.lineTo(X(p.V), Y(p.P)); });
      ctx.stroke();
    }
    if (S.step < 4) {
      var pts = partialPoints(S.step, S.mode === 'running' ? S.u : 1);
      ctx.strokeStyle = cols[S.step];
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      pts.forEach(function (p, m3) { if (m3 === 0) ctx.moveTo(X(p.V), Y(p.P)); else ctx.lineTo(X(p.V), Y(p.P)); });
      ctx.stroke();
      /* moving dot */
      var last = pts[pts.length - 1];
      ctx.fillStyle = cols[S.step];
      ctx.beginPath(); ctx.arc(X(last.V), Y(last.P), 5, 0, Math.PI * 2); ctx.fill();
    }

    /* state markers A B C D */
    var labels = ['A', 'B', 'C', 'D'];
    ['A', 'B', 'C', 'D'].forEach(function (key, i) {
      var m2 = st[key];
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(X(m2.V), Y(m2.P), 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '700 9px Segoe UI, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(labels[i], X(m2.V), Y(m2.P) + 0.5);
    });

    /* caption */
    var names = ['isothermal expansion at T_h', 'adiabatic expansion (cools)', 'isothermal compression at T_c', 'adiabatic compression (warms)'];
    ctx.fillStyle = INK; ctx.font = '700 10.5px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText((S.step < 4 ? 'Now: ' + (S.step + 1) + '. ' + names[S.step] : 'Cycle complete'), pad.l + 4, 14);
  }

  function drawEtaPlot() {
    if (!graph) return;
    var pts = [];
    for (var i = 0; i <= 50; i++) {
      var x = i / 50;
      pts.push({ x: x, y: Math.max(0, 1 - x) * 100 });
    }
    graph.setSeries([
      { points: pts, color: CORAL, label: 'η_C = 1 − T_c/T_h (%)' }
    ], { xLabel: 'T_c / T_h', yLabel: 'η (%)' });
    var cur = U.clamp(S.Tc / S.Th, 0, 1);
    graph.setMarker(cur, (1 - cur) * 100, INK);
    graph.draw();
  }

  function renderTable() {
    var tb = G['steps-body'];
    if (!tb) return;
    var names = ['1 · Isothermal expansion at T_hot', '2 · Adiabatic expansion (T_h → T_c)', '3 · Isothermal compression at T_cold', '4 · Adiabatic compression (T_c → T_h)'];
    var cols = [CORAL, YELLOW, BLUE, MINT];
    var rows = [];
    var qh = 0, qc = 0, w = 0;
    S.cy.steps.forEach(function (s, i) {
      var active = i < S.step;
      w += active ? s.W : 0;
      if (active) { if (s.Q > 0) qh += s.Q; else qc += -s.Q; }
      rows.push('<tr' + (active ? '' : ' style="opacity:.45"') + '><td class="txt"><span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:' + cols[i] + ';margin-right:6px"></span>' + names[i] + '</td>' +
        '<td>' + (s.Q === 0 ? '0 (adiabatic)' : U.fmt(s.Q, 1) + ' J') + '</td>' +
        '<td>' + U.fmt(s.W, 1) + ' J</td>' +
        '<td><strong>' + U.fmt(s.dU, 1) + ' J</strong></td></tr>');
    });
    var t = S.cy.totals;
    rows.push('<tr class="diff"><td class="txt">Full cycle — ΔU = 0</td>' +
      '<td>Q_h = ' + U.fmt(t.Qh, 1) + ' / Q_c = ' + U.fmt(t.Qc, 1) + ' J</td>' +
      '<td>W_net = ' + U.fmt(t.Wnet, 1) + ' J</td>' +
      '<td><strong>η = ' + U.fmt(t.eta * 100, 1) + '%</strong></td></tr>');
    tb.innerHTML = rows.join('');
  }
})(window.NERDLYY = window.NERDLYY || {});
