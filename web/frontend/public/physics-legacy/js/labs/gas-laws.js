/* Nerdlyy — Gas Laws Apparatus: a piston cylinder with a lock for each
   variable. Boyle mode fixes T (heat bath), Charles mode fixes P (floating
   piston under load), Gay-Lussac mode pins V. The graph draws each law's
   curve — including the absolute-zero extrapolation of the Charles line. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.gasLaws, K = N.labkit;
  var LAB = 'gas-laws';

  var N_MOL = 0.08;                 // mol
  var REF = { P: 1e5, V: 0.08 * 8.314 * 300 / 1e5, T: 300 };   // ~2.0 L at 300 K

  var S = {
    mode: 'boyle',
    T: 300,                       // bath temperature (locked in Boyle)
    Plock: 1e5,                   // piston load (locked in Charles)
    Vlock: REF.V,                 // pinned volume (locked in Gay-Lussac)
    V: REF.V,                     // current volume (Boyle slider)
    target: { P: REF.P, V: REF.V, T: REF.T },
    mode2: 'idle'
  };
  var G = {}, loop, graph;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'mode', 'T', 'PLOCK', 'VLOCK', 'VSL',
     'run', 'pause', 'reset', 'm-p', 'm-v', 'm-t', 'm-tc', 'm-nrt',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (G['mode']) G['mode'].addEventListener('change', function () { S.mode = G['mode'].value; applyMode(); });

    K.bindSlider('T', function (v) {
      S.T = v;
      if (S.mode === 'boyle') { /* bath: new isotherm */ }
      else if (S.mode === 'charles') { S.target = { P: S.Plock, V: N_MOL * 8.314 * v / S.Plock, T: v }; }
      else { S.target = { P: N_MOL * 8.314 * v / S.Vlock, V: S.Vlock, T: v }; }
      updateState();
    }, function (v) { return U.fmt(v, 0) + ' K (' + U.fmt(v - 273.15, 0) + ' °C)'; });
    K.bindSlider('PLOCK', function (v) {
      S.Plock = v * 1e5 / 1e5 * 1e5; // slider in units of 1e5 Pa
      S.Plock = v;
      if (S.mode === 'charles') S.target = { P: v, V: N_MOL * 8.314 * S.T / v, T: S.T };
      updateState();
    }, function (v) { return U.fmt(v / 1e5, 2) + ' ×10⁵ Pa'; });
    K.bindSlider('VLOCK', function (v) {
      S.Vlock = v;
      if (S.mode === 'gay') S.target = { P: N_MOL * 8.314 * S.T / v, V: v, T: S.T };
      updateState();
    }, function (v) { return U.fmt(v * 1e3, 2) + ' L'; });
    K.bindSlider('VSL', function (v) {
      if (S.mode === 'boyle') S.target = { P: N_MOL * 8.314 * S.T / v, V: v, T: S.T };
      updateState();
    }, function (v) { return U.fmt(v * 1e3, 2) + ' L'; });

    var btns = K.runButtons({
      onRun: function () { S.mode2 = 'running'; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.mode2 === 'running') { S.mode2 = 'paused'; loop.stop(); }
        else if (S.mode2 === 'paused') { S.mode2 = 'running'; loop.start(); }
        btns.set(S.mode2); draw();
      },
      onReset: function () {
        S.T = 300; S.Plock = 1e5; S.Vlock = REF.V;
        applyMode();
        if (G['T']) { G['T'].value = 300; }
        if (G['PLOCK']) G['PLOCK'].value = 1e5;
        if (G['VLOCK']) G['VLOCK'].value = REF.V;
        if (G['VSL']) G['VSL'].value = REF.V;
        ['T', 'PLOCK', 'VLOCK', 'VSL'].forEach(function (id) {
          var el = document.getElementById(id + '-val');
          if (el && G[id]) el.dispatchEvent ? null : null;
        });
        refreshLabels();
        btns.set('idle');
      }
    });
    btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        // Boyle check: current bath T, gas squeezed to 0.50 L
        return {
          actual: N_MOL * 8.314 * S.T / 0.5e-3, unit: 'Pa', digits: 0,
          note: 'Boyle: P₂ = nRT/V₂ with n = ' + U.fmt(N_MOL, 2) + ' mol, T = ' + U.fmt(S.T, 0) +
            ' K and V₂ = 0.50 × 10⁻³ m³. (At 300 K this gives 4.0 × 10⁵ Pa.)'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Gas laws — check your understanding',
        questions: [
          {
            q: 'A gas at 1.0 × 10⁵ Pa and 2.0 L is compressed to 0.50 L at constant temperature. The new pressure is',
            options: ['2.5 × 10⁴ Pa', '1.0 × 10⁵ Pa', '4.0 × 10⁵ Pa', '8.0 × 10⁵ Pa'],
            answer: 2,
            explain: 'Boyle: P₂ = P₁V₁/V₂ = (1.0 × 10⁵ × 2.0)/0.50 = 4.0 × 10⁵ Pa. Quarter the volume, four times the pressure.'
          },
          {
            q: 'In Charles mode you heat the gas from 300 K to 600 K. The volume',
            options: ['stays the same', 'doubles', 'halves', 'quadruples'],
            answer: 1,
            explain: 'With the piston free under a fixed load, V ∝ T: V₂ = V₁ × 600/300 = 2V₁. In kelvin — using 27 °C → 127 °C without converting would wrongly give almost no change.'
          },
          {
            q: 'The Charles graph extrapolates every gas\u2019s V–T line to zero volume at',
            options: ['0 °C', '−100 °C', '−273.15 °C', 'a different temperature for each gas'],
            answer: 2,
            explain: 'V ∝ T(K) means V = 0 at T = 0 K = −273.15 °C, for every gas. That universal intercept is how absolute zero was discovered on the Celsius axis.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        // animate piston toward target volume
        S.V += (S.target.V - S.V) * Math.min(1, dt * 6);
        return true;
      },
      draw: draw
    });
    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });

    applyMode();
    refreshLabels();
  });

  function refreshLabels() {
    // re-run slider label formatting after programmatic value changes
    ['T', 'PLOCK', 'VLOCK', 'VSL'].forEach(function (id) {
      var sl = document.getElementById(id);
      if (sl && sl.dispatchEvent) {
        try { sl.dispatchEvent(new Event('input')); } catch (e) { /* older engines */ }
      }
    });
  }

  function applyMode() {
    if (S.mode === 'boyle') S.target = { P: N_MOL * 8.314 * S.T / S.V, V: S.V, T: S.T };
    else if (S.mode === 'charles') S.target = { P: S.Plock, V: N_MOL * 8.314 * S.T / S.Plock, T: S.T };
    else S.target = { P: N_MOL * 8.314 * S.T / S.Vlock, V: S.Vlock, T: S.T };
    ['boyle', 'charles', 'gay'].forEach(function (m) {
      var el = document.getElementById(m + '-controls');
      if (el) el.style.display = (S.mode === m) ? '' : 'none';
    });
    updateState();
  }

  function updateState() {
    // current state derived from the mode's constraints (PV = nRT always)
    if (S.mode === 'boyle') {
      S.V = S.target.V;
      S.state = { P: N_MOL * 8.314 * S.T / S.V, V: S.V, T: S.T };
    } else if (S.mode === 'charles') {
      S.state = { P: S.Plock, V: N_MOL * 8.314 * S.T / S.Plock, T: S.T };
    } else {
      S.state = { P: N_MOL * 8.314 * S.T / S.Vlock, V: S.Vlock, T: S.T };
    }
    S.V = S.state.V;
    draw();
  }

  function state() { return S.state; }

  /* ---------- drawing ---------- */
  function draw() {
    drawCylinder();
    drawGraph();
    updateReadouts();
  }

  function drawCylinder() {
    var cv = G['sim-canvas'];
    if (!cv || !state()) return;
    var st = state();
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var x0 = W * 0.34, x1 = W * 0.66, yTop = 30, yBot = H - 42;
    var vMin = 0.2e-3, vMax = 4.5e-3;
    var vFrac = U.clamp((st.V - vMin) / (vMax - vMin), 0.08, 0.94);
    var py = yTop + (1 - vFrac) * (yBot - yTop);

    // cylinder
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#172747'; ctx.lineWidth = 3;
    roundRect(ctx, x0, yTop, x1 - x0, yBot - yTop, 8); ctx.fill(); ctx.stroke();

    // gas tint by temperature
    var tF = U.clamp((st.T - 200) / 500, 0, 1);
    var g = ctx.createLinearGradient(0, py, 0, yBot);
    g.addColorStop(0, 'rgba(141,181,244,' + (0.4 - 0.3 * tF) + ')');
    g.addColorStop(1, 'rgba(255,107,80,' + (0.10 + 0.4 * tF) + ')');
    ctx.fillStyle = g;
    ctx.fillRect(x0 + 2, py, x1 - x0 - 4, yBot - py - 2);

    // molecules (decorative, speed ∝ sqrt(T))
    if (!S.mol) {
      S.mol = [];
      for (var i = 0; i < 26; i++) S.mol.push({ x: Math.random(), y: Math.random(), a: Math.random() * 6.28, w: 0.6 + Math.random() * 1.4 });
    }
    var vr = Math.sqrt(st.T / 300);
    S.mol.forEach(function (d) {
      d.a += (Math.random() - 0.5) * 0.5;
      d.x += Math.cos(d.a) * d.w * vr * 0.004;
      d.y += Math.sin(d.a) * d.w * vr * 0.004;
      if (d.x < 0 || d.x > 1) d.a = Math.PI - d.a;
      if (d.y < 0 || d.y > 1) d.a = -d.a;
      var px = x0 + 7 + d.x * (x1 - x0 - 14);
      var pvy = py + 7 + d.y * (yBot - py - 14);
      ctx.fillStyle = 'rgba(23,39,71,.75)';
      ctx.beginPath(); ctx.arc(px, pvy, 3, 0, Math.PI * 2); ctx.fill();
    });

    // piston + rod + lock badge
    ctx.fillStyle = '#172747';
    roundRect(ctx, x0 - 10, py - 13, (x1 - x0) + 20, 15, 5); ctx.fill();
    ctx.strokeStyle = '#172747'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo((x0 + x1) / 2, py - 13); ctx.lineTo((x0 + x1) / 2, 8); ctx.stroke();
    var locked = S.mode === 'gay';
    // pin
    if (locked) {
      ctx.fillStyle = '#FF6B50';
      ctx.beginPath(); ctx.arc((x0 + x1) / 2 + 26, py - 6, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect((x0 + x1) / 2 + 20, py - 11, 12, 10);
      ctx.fillStyle = '#FFFFFF'; ctx.font = '700 9px Segoe UI, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('PIN', (x0 + x1) / 2 + 26, py - 2.5);
    }
    // weights on piston for Charles
    if (S.mode === 'charles') {
      ctx.fillStyle = '#3E4F6D';
      var ww = 46, wh = 12;
      roundRect(ctx, (x0 + x1) / 2 - ww / 2, py - 13 - wh - 3, ww, wh, 3); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '600 9px Segoe UI, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('load ' + U.fmt(S.Plock / 1e5, 2) + '·10⁵ Pa', (x0 + x1) / 2, py - 15 - wh + 10);
    }

    // labels + lock summary
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 11px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('V = ' + U.fmt(st.V * 1e3, 2) + ' L', x0 + 8, py + 24);
    ctx.fillText('P = ' + U.fmt(st.P / 1e5, 2) + ' ×10⁵ Pa', x0 + 8, py + 40);
    ctx.textAlign = 'center'; ctx.fillStyle = '#172747'; ctx.font = '700 11px Segoe UI, sans-serif';
    var lockTxt = S.mode === 'boyle' ? 'T locked (heat bath at ' + U.fmt(S.T, 0) + ' K)' :
      S.mode === 'charles' ? 'P locked (piston floats under load)' : 'V locked (piston pinned)';
    ctx.fillText(lockTxt, (x0 + x1) / 2, yBot + 18);
    ctx.fillStyle = '#4A5A75'; ctx.font = '10.5px Segoe UI, sans-serif';
    ctx.fillText('n = ' + U.fmt(N_MOL, 2) + ' mol · PV = nRT holds at every setting', (x0 + x1) / 2, yBot + 33);

    // pressure gauge
    var gx = W - 64, gy0 = yTop + 10, gy1 = yBot - 10;
    ctx.strokeStyle = '#E7E1D5'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(gx, gy0); ctx.lineTo(gx, gy1); ctx.stroke();
    var pFrac = U.clamp((st.P - 0.2e5) / (4.3e5 - 0.2e5), 0, 1);
    ctx.strokeStyle = '#FF6B50';
    ctx.beginPath(); ctx.moveTo(gx, gy1); ctx.lineTo(gx, gy1 - pFrac * (gy1 - gy0)); ctx.stroke();
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 10px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.save(); ctx.translate(gx - 14, (gy0 + gy1) / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText('pressure gauge', 0, 0); ctx.restore();

    function roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  }

  function drawGraph() {
    if (!graph || !state()) return;
    var st = state();
    if (S.mode === 'boyle') {
      var pts = [];
      for (var i = 0; i <= 60; i++) {
        var V = 0.25e-3 + i / 60 * (4.2e-3);
        pts.push({ x: V * 1e3, y: N_MOL * 8.314 * S.T / V / 1e5 });
      }
      graph.setSeries([
        { points: pts, color: '#FF6B50', label: 'isotherm T = ' + U.fmt(S.T, 0) + ' K (P vs V)' }
      ], { xLabel: 'Volume (L)', yLabel: 'Pressure (×10⁵ Pa)' });
      graph.setMarker(st.V * 1e3, st.P / 1e5, '#172747');
    } else if (S.mode === 'charles') {
      // V vs T(°C), solid in the physical range + dashed extrapolation to -273.15
      var tMin = -40, tMax = 220;
      var solid = [];
      for (var c = 0; c <= tMax; c += 20) {
        solid.push({ x: c, y: P.charlesVolumeAtCelsius(st.V, S.T, c) * 1e3 });
      }
      var dash = [
        { x: -273.15, y: 0 },
        { x: 0, y: P.charlesVolumeAtCelsius(st.V, S.T, 0) * 1e3 }
      ];
      graph.setSeries([
        { points: solid, color: '#FF6B50', label: 'Charles line (V vs t °C)' },
        { points: dash, color: '#5B8DEF', dashed: true, label: 'extrapolation to absolute zero' }
      ], { xLabel: 'Temperature (°C)', yLabel: 'Volume (L)' });
      graph.setMarker(S.T - 273.15, st.V * 1e3, '#172747');
    } else {
      var sMin = -40, sMax = 220;
      var line = [];
      for (var c2 = 0; c2 <= sMax; c2 += 20) {
        line.push({ x: c2, y: P.gayLussacPressure(st.P, S.T, c2 + 273.15) / 1e5 });
      }
      var dash2 = [
        { x: -273.15, y: 0 },
        { x: 0, y: P.gayLussacPressure(st.P, S.T, 273.15) / 1e5 }
      ];
      graph.setSeries([
        { points: line, color: '#FF6B50', label: 'Gay-Lussac line (P vs t °C)' },
        { points: dash2, color: '#5B8DEF', dashed: true, label: 'extrapolation to absolute zero' }
      ], { xLabel: 'Temperature (°C)', yLabel: 'Pressure (×10⁵ Pa)' });
      graph.setMarker(S.T - 273.15, st.P / 1e5, '#172747');
    }
    graph.draw();
  }

  function updateReadouts() {
    if (!G['m-p'] || !state()) return;
    var st = state();
    var nRt = st.P * st.V / st.T;
    G['m-p'].innerHTML = U.fmt(st.P / 1e5, 2) + ' <span class="unit">×10⁵ Pa</span>';
    G['m-v'].innerHTML = U.fmt(st.V * 1e3, 2) + ' <span class="unit">L</span>';
    G['m-t'].innerHTML = U.fmt(st.T, 0) + ' <span class="unit">K</span>';
    G['m-tc'].innerHTML = U.fmt(st.T - 273.15, 0) + ' <span class="unit">°C</span>';
    G['m-nrt'].innerHTML = U.fmt(nRt, 3) + ' <span class="unit">J/K = nR</span>';
    if (G['sim-badge']) {
      var law = S.mode === 'boyle' ? 'Boyle (T fixed)' : S.mode === 'charles' ? 'Charles (P fixed)' : 'Gay-Lussac (V fixed)';
      G['sim-badge'].innerHTML = law + ' · P = ' + U.fmt(st.P / 1e5, 2) + '×10⁵ Pa · V = ' +
        U.fmt(st.V * 1e3, 2) + ' L · T = ' + U.fmt(st.T, 0) + ' K';
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
