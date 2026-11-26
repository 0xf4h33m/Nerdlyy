/* Nerdlyy — Relativistic Energy Lab app: an accelerator workbench.
   Top: a schematic linac tunnel where the selected particle (blue) chases a
   reference photon (coral, always c) at the slider speed. Bottom: the race
   between relativistic K = (gamma-1)mc^2 and classical 0.5mv^2 as bars
   scaled to K at the slider maximum (0.995c). Readouts and the plot come
   from js/physics/relativistic-energy.js (pure). */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.relativisticEnergy, K = N.labkit;
  var LAB = 'relativistic-energy';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var C = P.C;

  var CLR = {
    ink: '#172747', soft: '#3E4F6D', gray: '#4A5A75', track: '#F0EBE1',
    coral: '#FF6B50', coralDeep: '#D94F38', blue: '#8DB5F4', blueDeep: '#5B8DEF',
    mint: '#3FA98B'
  };

  var TUBE_M = 100;        /* drawn tunnel length in metres */
  var PHOTON_T = 2.6;      /* display seconds for the photon to cross the tunnel */

  var S = { pid: 'proton', beta: 0.9, t: 0, running: false };
  var G = {}, loop, btns, graph, slV;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'particle', 'v', 'v-val', 'run', 'pause', 'reset',
     'm-gamma', 'm-etot', 'm-rest', 'm-k', 'm-kclass', 'm-ratio', 'm-p', 'm-etotj',
     'conv-kg', 'conv-kg-out', 'conv-j', 'conv-j-out',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'graph-canvas'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    slV = K.bindSlider('v', function (v) { S.beta = v; update(); },
      function (v) { return U.fmt(v, 3) + ' c'; });

    if (G['particle']) {
      G['particle'].addEventListener('change', function () { S.pid = G['particle'].value; update(); });
    }

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        S.t += dt;
        if (S.t > 1e6) S.t = 0;
        return true;
      },
      draw: draw
    });

    btns = K.runButtons({
      onRun: function () { S.running = true; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else { S.running = true; loop.start(); }
        btns.set(S.running ? 'running' : 'paused'); draw();
      },
      onReset: function () {
        loop.stop(); S.running = false; S.t = 0;
        S.beta = 0.9; if (G['v']) G['v'].value = '0.9'; if (slV) slV.refresh();
        S.pid = 'proton'; if (G['particle']) G['particle'].value = 'proton';
        btns.set('idle'); update();
      }
    });

    /* mass-energy converter, both directions, live */
    function conv(fromId, outId, forward) {
      var inp = G[fromId], out = G[outId];
      if (!inp || !out) return;
      function run() {
        var v = parseFloat(inp.value);
        if (!isFinite(v)) { out.textContent = '\u2014'; return; }
        if (v < 0) { out.textContent = 'enter a value \u2265 0'; return; }
        var r = forward ? P.massEnergy(v) : P.energyMass(v);
        out.innerHTML = (r === 0 ? '0' : U.sci(r, 3)) + (forward ? ' J' : ' kg');
      }
      inp.addEventListener('input', run);
      run();
    }
    conv('conv-kg', 'conv-kg-out', true);
    conv('conv-j', 'conv-j-out', false);

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var E = P.massEnergy(1e-6);
        return {
          actual: E, unit: 'J', digits: 2,
          note: 'm = 1.00 mg = 1.0 \u00d7 10\u207b\u2076 kg, so E = mc\u00b2 = 1.0 \u00d7 10\u207b\u2076 \u00d7 8.99 \u00d7 10\u00b9\u2076 = 8.99 \u00d7 10\u00b9\u2070 J \u2248 9 \u00d7 10\u00b9\u2070 J \u2014 the punch of about 21.5 tonnes of TNT. The converter panel below confirms it live.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Relativistic energy — check your understanding',
        questions: [
          {
            q: 'At 0.9c a proton\u2019s kinetic energy is 1214 MeV, yet \u00bdmv\u00b2 promises only about 380 MeV. Why does the classical formula fail?',
            options: [
              'Near c the energy grows as \u03b3mc\u00b2 with \u03b3 \u2192 \u221e: speed saturates while energy keeps climbing, and \u00bdmv\u00b2 is only the low-speed limit of (\u03b3\u22121)mc\u00b2',
              'The proton gains mass from the accelerator',
              'Friction inside the accelerator adds the rest',
              'Classical physics is wrong at every speed'
            ],
            answer: 0,
            explain: '(\u03b3\u22121)mc\u00b2 expands to \u00bdmv\u00b2 + (3/8)mv\u2074/c\u00b2 + \u2026 \u2014 below 0.3c the extra terms are negligible (0.01c: 0.008% off), but at 0.9c \u03b3 = 2.294 and the true energy is 3.2\u00d7 the classical guess. The proton never needs to exceed c.'
          },
          {
            q: 'One milligram of rest mass converted entirely into energy releases about',
            options: ['9 \u00d7 10\u2077 J', '9 \u00d7 10\u00b9\u2070 J', '9 \u00d7 10\u2074 J', '300 J'],
            answer: 1,
            explain: 'E = mc\u00b2 = 10\u207b\u2076 kg \u00d7 9.0 \u00d7 10\u00b9\u2076 m\u00b2/s\u00b2 = 9 \u00d7 10\u00b9\u2070 J \u2014 roughly 21.5 tonnes of TNT. This is the accounting behind nuclear power, radioactive decay and the Sun\u2019s 4 million tonnes per second.'
          },
          {
            q: 'As v \u2192 c, the total energy E = \u03b3mc\u00b2 of a proton',
            options: [
              'settles at mc\u00b2, the maximum possible',
              'grows without bound \u2014 which is why accelerators quote beam energies in GeV rather than speeds',
              'stays exactly equal to \u00bdmv\u00b2',
              'decreases because time dilation slows the particle down'
            ],
            answer: 1,
            explain: '\u03b3 = 1/\u221a(1\u2212\u03b2\u00b2) diverges as \u03b2 \u2192 1, so any finite energy buys a speed just below c: LHC protons at 6.8 TeV have \u03b3 \u2248 7000 and v = 0.999999991c. Momentum p = \u03b3mv diverges the same way, which is what synchrotron bending magnets fight.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    window.addEventListener('resize', draw);
    if (!REDUCED) { S.running = true; loop.start(); btns.set('running'); }
    update();
  });

  function massKg() { return P.particle(S.pid).mKg; }

  /** MeV with adaptive precision: 0.025 MeV must not round to 0. */
  function fmtMeV(J) {
    var v = P.toMeV(J);
    if (v === 0) return '0';
    return (Math.abs(v) < 10 ? U.fmt(v, 3) : U.fmt(v, 1)) + ' <span class="unit">MeV</span>';
  }

  function update() {
    var m = massKg(), g = P.gamma(S.beta);
    var E = P.totalEnergy(m, S.beta), K = P.kinetic(m, S.beta), Kc = P.classicalKE(m, S.beta);
    var p = P.momentum(m, S.beta), ratio = P.ratioKE(m, S.beta);
    if (G['m-gamma']) {
      G['m-gamma'].innerHTML = U.fmt(g, 4);
      G['m-etot'].innerHTML = fmtMeV(E);
      G['m-rest'].innerHTML = fmtMeV(P.restEnergy(m));
      G['m-k'].innerHTML = fmtMeV(K);
      G['m-kclass'].innerHTML = fmtMeV(Kc);
      G['m-ratio'].innerHTML = (isFinite(ratio) ? U.fmt(ratio, 2) + ' \u00d7' : '\u2014');
      G['m-p'].innerHTML = (p === 0 ? '0' : U.sci(p, 3)) + ' <span class="unit">kg\u00b7m/s</span>';
      G['m-etotj'].innerHTML = (E === 0 ? '0' : U.sci(E, 3)) + ' <span class="unit">J</span>';
    }
    if (graph) {
      var rel = [], cls = [];
      for (var b = 0; b <= 0.99501; b += 0.005) {
        rel.push({ x: b, y: P.toMeV(P.kinetic(m, b)) });
        cls.push({ x: b, y: P.toMeV(P.classicalKE(m, b)) });
      }
      graph.setSeries([
        { points: rel, color: '#FF6B50', label: 'K = (\u03b3\u22121)mc\u00b2' },
        { points: cls, color: '#5B8DEF', dashed: true, label: '\u00bdmv\u00b2 (classical)' }
      ], { xLabel: 'Speed v/c', yLabel: 'Kinetic energy (MeV)' });
      graph.setMarker(S.beta, P.toMeV(K), '#172747');
      graph.draw();
    }
    draw();
  }

  /* ---------- drawing ---------- */
  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);

    var m = massKg(), g = P.gamma(S.beta);
    var K = P.kinetic(m, S.beta), Kc = P.classicalKE(m, S.beta);
    var Kmax = P.kinetic(m, 0.995);

    /* ---- tunnel ---- */
    var x0 = 34, x1 = W - 34, tubeW = x1 - x0, tubeY = 88, tubeH = 40;
    ctx.fillStyle = '#FAF8F3'; ctx.strokeStyle = CLR.gray; ctx.lineWidth = 1.6;
    roundRect(ctx, x0, tubeY, tubeW, tubeH, 10); ctx.fill(); ctx.stroke();
    /* RF cavities */
    var nc = Math.max(3, Math.floor(tubeW / 74));
    for (var i = 0; i < nc; i++) {
      var cxp = x0 + (i + 0.5) * tubeW / nc;
      ctx.fillStyle = i % 2 ? 'rgba(141,181,244,.5)' : 'rgba(255,107,80,.35)';
      ctx.fillRect(cxp - 4, tubeY + 6, 8, tubeH - 12);
    }
    /* distance scale */
    ctx.fillStyle = CLR.soft; ctx.font = '10px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center';
    for (var d = 0; d <= TUBE_M; d += 20) {
      var xd = x0 + d / TUBE_M * tubeW;
      ctx.fillText(d === 0 ? '0 m' : U.fmt(d, 0), xd, tubeY + tubeH + 16);
      ctx.strokeStyle = 'rgba(141,153,173,.5)';
      ctx.beginPath(); ctx.moveTo(xd, tubeY + tubeH); ctx.lineTo(xd, tubeY + tubeH + 5); ctx.stroke();
    }
    /* title + legend */
    ctx.textAlign = 'left'; ctx.fillStyle = CLR.ink; ctx.font = '600 12px Segoe UI, system-ui, sans-serif';
    ctx.fillText('Linac tunnel \u00b7 ' + P.particle(S.pid).name.toLowerCase() + ' vs a reference photon', x0, 40);
    ctx.strokeStyle = CLR.coralDeep; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x0 + 8, 56, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = CLR.soft; ctx.font = '10.5px ui-monospace, Consolas, monospace';
    ctx.fillText('photon, always c', x0 + 18, 60);
    ctx.fillStyle = CLR.blueDeep;
    ctx.beginPath(); ctx.arc(x0 + 118, 56, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = CLR.soft;
    ctx.fillText('your particle, v = ' + U.fmt(S.beta, 3) + 'c', x0 + 128, 60);

    /* moving dots: photon crosses in PHOTON_T s; particle at beta times that speed */
    var cy = tubeY + tubeH / 2;
    var speedC = tubeW / PHOTON_T;                    /* px per display second */
    var pause = 0.55;                                 /* brief dwell before re-fire */
    var phaseP = (S.t % (PHOTON_T + pause)) * speedC;
    if (phaseP <= tubeW) {
      ctx.strokeStyle = CLR.coralDeep; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x0 + phaseP, cy, 5, 0, Math.PI * 2); ctx.stroke();
    }
    if (S.beta > 0.001) {
      var partT = tubeW / (S.beta * speedC) + pause;
      var phaseN = (S.t % partT) * S.beta * speedC;
      if (phaseN <= tubeW) {
        if (S.pid === 'proton') {
          ctx.fillStyle = CLR.blue; ctx.strokeStyle = CLR.blueDeep; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(x0 + phaseN, cy, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = CLR.blueDeep;
          ctx.beginPath(); ctx.arc(x0 + phaseN, cy, 3, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = CLR.blueDeep;
          ctx.beginPath(); ctx.arc(x0 + phaseN, cy, 4.5, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    ctx.fillStyle = CLR.soft; ctx.font = '600 10.5px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center';
    ctx.fillText('v = ' + U.fmt(S.beta, 3) + ' c \u00b7 \u03b3 = ' + U.fmt(g, 3) + ' \u00b7 slow-motion \u00d7' + U.sci(PHOTON_T / (TUBE_M / C), 1),
      (x0 + x1) / 2, tubeY - 12);

    /* ---- the kinetic-energy race ---- */
    var raceY = 200;
    ctx.fillStyle = CLR.ink; ctx.font = '600 12px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('Kinetic energy race (MeV)', x0, raceY - 12);

    var barX = x0, barW = W - 2 * x0 - 118, barH = 24;
    var kmMeV = P.toMeV(Kmax);
    function bar(y, valMeV, color, label) {
      ctx.fillStyle = CLR.soft; ctx.font = '600 10.5px ui-monospace, Consolas, monospace';
      ctx.fillText(label, barX, y - 6);
      ctx.fillStyle = CLR.track;
      roundRect(ctx, barX, y, barW, barH, 5); ctx.fill();
      var w = U.clamp(valMeV / kmMeV, 0, 1) * barW;
      if (w > 0.5) {
        ctx.fillStyle = color;
        roundRect(ctx, barX, y, Math.max(w, 6), barH, 5); ctx.fill();
      }
      ctx.fillStyle = color; ctx.font = '700 11.5px ui-monospace, Consolas, monospace'; ctx.textAlign = 'right';
      ctx.fillText(U.fmt(valMeV, Math.abs(valMeV) < 10 && valMeV !== 0 ? 3 : 1) + ' MeV', W - x0, y + barH - 8);
      ctx.textAlign = 'left';
    }
    bar(raceY + 8, P.toMeV(K), CLR.coral, 'Relativistic K = (\u03b3\u22121)mc\u00b2');
    bar(raceY + 72, P.toMeV(Kc), CLR.blue, 'Classical \u00bdmv\u00b2');

    /* K = mc^2 marker on the relativistic bar (v = 0.866c, gamma = 2) */
    var restFrac = U.clamp(P.toMeV(P.restEnergy(m)) / kmMeV, 0, 1);
    var mx = barX + restFrac * barW;
    ctx.strokeStyle = CLR.ink; ctx.lineWidth = 1.4; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(mx, raceY + 4); ctx.lineTo(mx, raceY + 8 + barH + 8); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = CLR.ink; ctx.font = '600 10px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center';
    ctx.fillText('K = mc\u00b2 at v = 0.866c', Math.min(mx + 60, barX + barW - 40), raceY + 8 + barH + 22);
    ctx.textAlign = 'left';

    /* divergence callout */
    var ratio = P.ratioKE(m, S.beta);
    ctx.fillStyle = CLR.coralDeep; ctx.font = '700 11px ui-monospace, Consolas, monospace';
    ctx.fillText((isFinite(ratio) && ratio > 1.005
      ? 'relativity is ahead by \u00d7' + U.fmt(ratio, 2)
      : 'the two formulas agree \u2014 Newton country'), x0, raceY + 132);

    if (G['sim-badge']) {
      G['sim-badge'].textContent = (S.running ? 'Running' : 'Paused') +
        ' \u00b7 ' + P.particle(S.pid).name.toLowerCase() +
        ' \u00b7 v = ' + U.fmt(S.beta, 3) + 'c \u00b7 \u03b3 = ' + U.fmt(g, 3) +
        ' \u00b7 K = ' + U.fmt(P.toMeV(K), Math.abs(P.toMeV(K)) < 10 && P.toMeV(K) !== 0 ? 3 : 1) +
        ' MeV vs classical ' + U.fmt(P.toMeV(Kc), Math.abs(P.toMeV(Kc)) < 10 && P.toMeV(Kc) !== 0 ? 3 : 1) + ' MeV';
    }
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
