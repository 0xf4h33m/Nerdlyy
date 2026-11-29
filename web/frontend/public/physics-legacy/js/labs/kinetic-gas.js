/* Nerdlyy — Kinetic Gas Simulator lab: ~150 hard-sphere molecules in a
   nanoscale box. The pressure gauge is fed ONLY by counted wall impulses
   (2·m·|v⊥| per hit); the speed histogram grows from real collisions. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.kineticGas, K = N.labkit;
  var LAB = 'kinetic-gas';

  /* physical box: 32 nm x 19.2 nm x 10 nm, 150 molecules -> ~1 atm at 300 K */
  var BOX = { Lx0: 32e-9, Ly: 19.2e-9, depth: 10e-9, N: 150 };
  var GASES = [
    { id: 'o2', name: 'Oxygen (O₂)', M: 0.032 },
    { id: 'n2', name: 'Nitrogen (N₂)', M: 0.028 },
    { id: 'he', name: 'Helium (He)', M: 0.004 },
    { id: 'h2', name: 'Hydrogen (H₂)', M: 0.002 },
    { id: 'co2', name: 'Carbon dioxide (CO₂)', M: 0.044 }
  ];
  var TIME_SCALE = 10e-12;      // 10 ps of simulated time per real second

  var S = { gas: 0, T: 300, volMult: 1, sim: null, flashes: [], mode: 'idle' };
  var G = {}, loop;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'hist-canvas', 'gas', 'T', 'VOL', 'run', 'pause', 'reset',
     'm-t', 'm-vrms', 'm-vrms-th', 'm-p', 'm-p-ideal', 'm-v', 'm-n', 'm-time',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    rebuild();

    if (G['gas']) G['gas'].addEventListener('change', function () { S.gas = +G['gas'].value; rebuild(); });
    K.bindSlider('T', function (v) {
      S.T = v;
      if (S.sim) P.setTemperature(S.sim, v);
      updateReadouts(); draw();
    }, function (v) { return U.fmt(v, 0) + ' K (' + U.fmt(v - 273.15, 0) + ' °C)'; });
    K.bindSlider('VOL', function (v) {
      S.volMult = v;
      if (S.sim) P.setVolumeLength(S.sim, BOX.Lx0 * v);
      updateReadouts(); draw();
    }, function (v) { return '×' + U.fmt(v, 2); });

    var btns = K.runButtons({
      onRun: function () { S.mode = 'running'; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.mode === 'running') { S.mode = 'paused'; loop.stop(); }
        else if (S.mode === 'paused') { S.mode = 'running'; loop.start(); }
        btns.set(S.mode); draw();
      },
      onReset: function () { rebuild(); btns.set('idle'); }
    });
    btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var gas = GASES[S.gas];
        return {
          actual: P.vrms(S.T, gas.M), unit: 'm/s', digits: 0,
          note: 'v<sub>rms</sub> = √(3RT/M) with ' + gas.name.split(' ')[0] + ', M = ' + gas.M +
            ' kg/mol, T = ' + U.fmt(S.T, 0) + ' K. Compare with the measured value from the molecules themselves.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Kinetic theory — check your understanding',
        questions: [
          {
            q: 'At 300 K, oxygen molecules (M = 0.032 kg/mol) have v<sub>rms</sub> ≈ 484 m/s. Hydrogen (M = 0.002 kg/mol) at the same temperature has v<sub>rms</sub> ≈',
            options: ['48 m/s', '484 m/s', '1934 m/s', '7740 m/s'],
            answer: 2,
            explain: 'v<sub>rms</sub> = √(3RT/M) ∝ 1/√M. Same temperature means the same average kinetic energy, so the 16× lighter molecule moves √16 = 4× faster: 4 × 484 ≈ 1934 m/s.'
          },
          {
            q: 'The pressure gauge in this lab reads a number that comes from',
            options: ['the ideal-gas formula P = NkT/V only', 'counting the impulse 2m|v⊥| delivered at every wall collision', 'the speed of the fastest molecule', 'the thermometer'],
            answer: 1,
            explain: 'The gauge accumulates real wall impulses (momentum per unit time per unit area). The formula P = NkT/V is only what that count converges to — watch both readouts agree over time.'
          },
          {
            q: 'You halve the box volume at constant temperature. The measured pressure',
            options: ['halves', 'stays the same', 'doubles', 'drops to zero'],
            answer: 2,
            explain: 'Boyle from the molecular side: same speeds, but twice the number density means twice as many wall hits per second per unit area, each of the same size. Try the volume slider and watch the counted pressure.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    loop = K.makeLoop({
      subDt: 1 / 240,
      step: function (dt) {
        P.step(S.sim, dt * TIME_SCALE);
        return true;
      },
      draw: draw
    });
    window.addEventListener('pagehide', function () { loop.stop(); });
    window.addEventListener('resize', function () { draw(); });
    updateReadouts();
    draw();
  });

  function rebuild() {
    var gas = GASES[S.gas];
    var wasRunning = !!(loop && loop.isRunning());
    if (loop) loop.stop();
    S.sim = P.createSim({
      N: BOX.N, Lx: BOX.Lx0 * S.volMult, Ly: BOX.Ly, depth: BOX.depth,
      M: gas.M, T: S.T, seed: 42, radius: 0.15e-9
    });
    S.mode = wasRunning ? 'running' : 'idle';
    if (wasRunning) loop.start();   // keep flying through gas changes
    updateReadouts();
    draw();
  }

  function gas() { return GASES[S.gas]; }

  function updateReadouts() {
    if (!S.sim || !G['m-t']) return;
    var sim = S.sim, g = gas();
    var V = P.volume(sim);
    G['m-t'].innerHTML = U.fmt(sim.T, 0) + ' <span class="unit">K</span>';
    G['m-vrms'].innerHTML = U.fmt(P.simVrms(sim), 0) + ' <span class="unit">m/s</span>';
    G['m-vrms-th'].innerHTML = U.fmt(P.vrms(S.T, g.M), 1) + ' <span class="unit">m/s</span>';
    G['m-p'].innerHTML = U.sci(P.measuredPressure(sim), 3) + ' <span class="unit">Pa</span>';
    G['m-p-ideal'].innerHTML = U.sci(P.idealPressure(BOX.N, S.T, V), 3) + ' <span class="unit">Pa</span>';
    G['m-v'].innerHTML = U.sci(V, 2) + ' <span class="unit">m³</span>';
    G['m-n'].innerHTML = BOX.N + ' <span class="unit">molecules</span>';
    if (G['m-time']) G['m-time'].innerHTML = U.fmt(S.sim.time * 1e12, 1) + ' <span class="unit">ps</span>';
  }

  /* ---------- drawing ---------- */
  function draw() {
    drawBox();
    drawHistogram();
    updateReadouts();
    if (G['sim-badge']) {
      var g = gas();
      G['sim-badge'].innerHTML = g.name + ' · ' + BOX.N + ' molecules · T = ' + U.fmt(S.T, 0) +
        ' K · P<sub>counted</sub> = ' + U.sci(P.measuredPressure(S.sim), 2) + ' Pa' +
        (S.mode === 'running' ? ' · running' : S.mode === 'paused' ? ' · paused' : '');
    }
  }

  function drawBox() {
    var cv = G['sim-canvas'];
    if (!cv || !S.sim) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var pad = 34;
    var boxW = Math.min(W - 2 * pad, (H - 2 * pad) * (S.sim.Lx / S.sim.Ly) * 1.6);
    var boxH = boxW * (S.sim.Ly / S.sim.Lx) / 1.6;
    if (boxH > H - 2 * pad) { boxH = H - 2 * pad; boxW = boxH * (S.sim.Lx / S.sim.Ly); }
    var x0 = (W - boxW) / 2, y0 = (H - boxH) / 2;

    // vessel
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#172747'; ctx.lineWidth = 3;
    roundRect(ctx, x0, y0, boxW, boxH, 8); ctx.fill(); ctx.stroke();
    // wall hatching = "pressure comes from here"
    ctx.strokeStyle = 'rgba(23,39,71,.25)'; ctx.lineWidth = 2;
    for (var hx = x0; hx < x0 + boxW; hx += 14) {
      ctx.beginPath(); ctx.moveTo(hx, y0 - 7); ctx.lineTo(hx - 5, y0 - 1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(hx, y0 + boxH + 7); ctx.lineTo(hx - 5, y0 + boxH + 1); ctx.stroke();
    }

    // molecules, colored by speed (blue slow -> coral fast)
    var vr = P.vrms(S.T, gas().M) || 1;
    var r = Math.max(2.4, boxW * 0.15e-9 / S.sim.Lx * 3);
    for (var i = 0; i < S.sim.N; i++) {
      var px = x0 + (S.sim.x[i] / S.sim.Lx) * boxW;
      var py = y0 + (S.sim.y[i] / S.sim.Ly) * boxH;
      var v = Math.sqrt(S.sim.vx[i] * S.sim.vx[i] + S.sim.vy[i] * S.sim.vy[i] + S.sim.vz[i] * S.sim.vz[i]);
      ctx.fillStyle = speedColor(v / vr);
      ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
    }

    // labels
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 11px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText(U.fmt(S.sim.Lx * 1e9, 1) + ' nm', x0, y0 - 14);
    ctx.textAlign = 'right';
    ctx.fillText(U.fmt(S.sim.Ly * 1e9, 1) + ' nm', x0 - 8, y0 + boxH / 2);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#4A5A75'; ctx.font = '10.5px Segoe UI, sans-serif';
    ctx.fillText('dots show the 2D projection of 3D motion · depth ' + U.fmt(S.sim.depth * 1e9, 0) + ' nm', x0, y0 + boxH + 20);
  }

  function drawHistogram() {
    var cv = G['hist-canvas'];
    if (!cv || !S.sim) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var vr = P.vrms(S.T, gas().M);
    var vmax = vr * 2.5, nbins = 24;
    var bins = P.histogram(S.sim, nbins, vmax);
    var maxC = Math.max(1, Math.max.apply(null, bins));

    var padL = 40, padB = 26, padT = 10;
    var plotW = W - padL - 12, plotH = H - padB - padT;
    // grid
    ctx.strokeStyle = 'rgba(23,39,71,.09)'; ctx.lineWidth = 1;
    ctx.font = '10px ui-monospace, monospace'; ctx.fillStyle = '#4A5A75'; ctx.textAlign = 'center';
    for (var b = 0; b <= 4; b++) {
      var gx = padL + plotW * b / 4;
      ctx.beginPath(); ctx.moveTo(gx, padT); ctx.lineTo(gx, padT + plotH); ctx.stroke();
      ctx.fillText(U.fmt(vmax * b / 4 / 100, 0) + '·10²', gx, H - 10);
    }
    // bars
    var bw = plotW / nbins;
    for (var i = 0; i < nbins; i++) {
      var h = bins[i] / maxC * (plotH - 4);
      ctx.fillStyle = speedColor((i + 0.5) * vmax / nbins / vr);
      ctx.fillRect(padL + i * bw + 1, padT + plotH - h, bw - 2, h);
    }
    // v_rms marker
    var mx = padL + plotW * Math.min(1, vr / vmax);
    ctx.strokeStyle = '#172747'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(mx, padT); ctx.lineTo(mx, padT + plotH); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#172747'; ctx.font = '600 10.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('v_rms = ' + U.fmt(vr, 0) + ' m/s', Math.min(W - 60, Math.max(50, mx)), padT + 10);
    // axis labels
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 10.5px Segoe UI, sans-serif';
    ctx.fillText('molecular speed (m/s)', padL + plotW / 2, H - 0);
    ctx.save(); ctx.translate(11, padT + plotH / 2); ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center'; ctx.fillText('molecules', 0, 0); ctx.restore();
  }

  function speedColor(f) {
    // f = speed / v_rms : 0 -> blue, 1 -> ink-ish, >1.6 -> coral
    var t = U.clamp((f - 0.25) / 1.35, 0, 1);
    var a = [141, 181, 244], b = [255, 107, 80];
    var c = [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * t); });
    return 'rgb(' + c.join(',') + ')';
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
