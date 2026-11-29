/* Nerdlyy — Resistivity Lab (Chapter 9): wire resistance experiment.
   Choose a material, stretch the wire, change the gauge and read the
   ohmmeter: R = ρL/A. Then flip to the Unknown alloy, measure R at a
   known L and d, and extract ρ = RA/L yourself.
   Physics lives in js/physics/resistivity.js (pure); this file is
   rendering + UI only. */
(function (N) {
  'use strict';
  var U = N.utils, K = N.labkit;
  var P = N.physics.resistivity;
  var LAB = 'resistivity';

  var C = {
    ink: '#172747', soft: '#3E4F6D', gray: '#4A5A75',
    coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#8DB5F4', blueDeep: '#5B8DEF',
    mintDeep: '#1E9E7B', wire: '#2B3B5C'
  };

  var S = { mat: 'copper', L: 10, d: 0.8, t: 0, running: false, phase: 0 };
  var G = {}, loop, graph;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'sim-badge', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result',
     'm-r', 'm-rho', 'm-area', 'm-l', 'm-d', 'graph-cap'
    ].forEach(function (id) { G[id] = document.getElementById(id); });
    init();
    K.completeButton(LAB);
    window.addEventListener('pagehide', function () { if (loop) loop.stop(); if (graph) graph.destroy(); });
  });

  function init() {
    var sel = document.getElementById('mat');
    if (sel) {
      Object.keys(P.MATERIALS).forEach(function (k) {
        var o = document.createElement('option');
        o.value = k;
        o.textContent = P.MATERIALS[k].name +
          (k === 'unknown' ? ' (ρ hidden — your challenge)' : ' (ρ = ' + U.sci(P.MATERIALS[k].rho, 2) + ' Ω·m)');
        sel.appendChild(o);
      });
      sel.value = S.mat;
      sel.addEventListener('change', function () { S.mat = sel.value; update(); });
    }
    K.bindSlider('L', function (v) { S.L = v; update(); }, function (v) { return U.fmt(v, 1) + ' m'; });
    K.bindSlider('d', function (v) { S.d = v; update(); }, function (v) { return U.fmt(v, 2) + ' mm'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) { S.t += dt; S.phase = (S.phase + dt * 0.10) % 1; return true; },
      draw: draw
    });
    var btns = K.runButtons({
      onRun: function () { S.running = true; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else { S.running = true; loop.start(); }
        btns.set(S.running ? 'running' : 'paused'); draw();
      },
      onReset: function () {
        loop.stop(); S.running = false; S.t = 0;
        S.mat = 'copper'; S.L = 10; S.d = 0.8;
        if (sel) { sel.value = 'copper'; }
        ['L', 'd'].forEach(function (id) {
          var s2 = document.getElementById(id);
          if (s2) { s2.value = { L: 10, d: 0.8 }[id]; s2.dispatchEvent(new Event('input')); }
        });
        btns.set('idle'); update();
      }
    });
    btns.set('idle');

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: P.MATERIALS.unknown.rho, unit: 'Ω·m', digits: 3,
          note: 'Select the Unknown alloy, read R at your chosen L and d, then ρ = R·A/L with A = πd²/4 (d in metres). ' +
            'Example: at L = 2.00 m, d = 1.00 mm the meter reads 1.76 Ω, so ρ = 1.76 × 7.85×10⁻⁷ / 2 ≈ 6.9×10⁻⁷ Ω·m. Enter your answer like 6.9e-7.'
        };
      }
    });

    quiz();
    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('resize', draw);
    update();
  }

  function mat() { return P.MATERIALS[S.mat] || P.MATERIALS.copper; }
  function dM() { return S.d * 1e-3; }
  function areaM2() { return P.area(dM()); }
  function resistance() { return P.resistance(mat().rho, S.L, dM()); }

  /* ------------------------------ update ------------------------------ */

  function update() {
    var R = resistance();
    var hidden = S.mat === 'unknown';
    if (G['m-r']) {
      G['m-r'].innerHTML = (R >= 1 ? U.fmt(R, 2) : U.fmt(R, 3)) + ' <span class="unit">Ω</span>';
      G['m-rho'].innerHTML = hidden ? '???' : U.sci(mat().rho, 2) + ' <span class="unit">Ω·m</span>';
      G['m-area'].innerHTML = U.fmt(areaM2() * 1e6, 3) + ' <span class="unit">mm²</span>';
      G['m-l'].innerHTML = U.fmt(S.L, 1) + ' <span class="unit">m</span>';
      G['m-d'].innerHTML = U.fmt(S.d, 2) + ' <span class="unit">mm</span>';
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = mat().name + ' · L = ' + U.fmt(S.L, 1) + ' m · d = ' + U.fmt(S.d, 2) +
        ' mm · A = ' + U.fmt(areaM2() * 1e6, 3) + ' mm² · R = ' + (R >= 1 ? U.fmt(R, 2) : U.fmt(R, 3)) + ' Ω';
    }
    if (G['graph-cap']) {
      G['graph-cap'].textContent = hidden
        ? 'R–L line hidden for the unknown alloy — that slope is exactly what you are extracting'
        : 'R = (ρ/A)·L — the slope of this line is ρ/A = ' + U.sci(mat().rho / areaM2(), 2) + ' Ω/m';
    }

    if (graph) {
      if (hidden) {
        graph.setSeries([{ points: [{ x: S.L, y: R }], color: C.coralDeep, label: 'your measurement' }],
          { xLabel: 'length L (m)', yLabel: 'resistance R (Ω)' });
      } else {
        var pts = [];
        for (var i = 0; i <= 20; i++) {
          var L = 10 * i / 20;
          pts.push({ x: L, y: P.resistance(mat().rho, L, dM()) });
        }
        graph.setSeries([{ points: pts, color: '#8DB5F4', label: 'R = ρL/A (this gauge)' }],
          { xLabel: 'length L (m)', yLabel: 'resistance R (Ω)' });
      }
      graph.setMarker(S.L, R, C.ink);
      graph.draw();
    }
    draw();
  }

  /* ------------------------------ drawing ------------------------------ */

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var R = resistance();
    var hidden = S.mat === 'unknown';
    var x0 = 96, x1 = W - 96;
    var span = x1 - x0;
    var wl = span * S.L / 10;                            // drawn length ∝ L
    var wx0 = x0 + (span - wl) / 2, wx1 = wx0 + wl;
    var yw = H * 0.42;
    var hW = U.clamp(9 + S.d * 13, 11, 40);              // drawn thickness ∝ d

    /* ruler along the top (metres) */
    ctx.strokeStyle = C.gray; ctx.lineWidth = 1.2;
    ctx.fillStyle = C.gray; ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (var m = 0; m <= 10; m += 1) {
      var rx = x0 + span * m / 10;
      var major = m % 2 === 0;
      line(ctx, rx, 40, rx, major ? 50 : 46);
      if (major) ctx.fillText(m + ' m', rx, 53);
    }
    line(ctx, x0, 40, x1, 40);

    /* dimension line for the drawn wire */
    ctx.strokeStyle = C.soft; ctx.lineWidth = 1.2;
    line(ctx, wx0, yw - hW / 2 - 18, wx1, yw - hW / 2 - 18);
    line(ctx, wx0, yw - hW / 2 - 23, wx0, yw - hW / 2 - 13);
    line(ctx, wx1, yw - hW / 2 - 23, wx1, yw - hW / 2 - 13);
    ctx.fillStyle = C.soft; ctx.font = '700 11px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText('L = ' + U.fmt(S.L, 1) + ' m', (wx0 + wx1) / 2, yw - hW / 2 - 24);

    /* the wire */
    var grad = ctx.createLinearGradient(0, yw - hW / 2, 0, yw + hW / 2);
    grad.addColorStop(0, '#DCE6F4');
    grad.addColorStop(0.5, '#B9CBE4');
    grad.addColorStop(1, '#93A9C9');
    ctx.fillStyle = grad;
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
    roundRect(ctx, wx0, yw - hW / 2, wl, hW, hW / 2);
    ctx.fill(); ctx.stroke();

    /* terminals */
    ctx.fillStyle = C.coralDeep;
    ctx.fillRect(wx0 - 7, yw - hW / 2 - 5, 7, hW + 10);
    ctx.fillRect(wx1, yw - hW / 2 - 5, 7, hW + 10);

    /* measurement-current dots while running */
    if (S.running) {
      ctx.fillStyle = 'rgba(91,141,239,.85)';
      var n = Math.max(3, Math.floor(wl / 34));
      for (var i = 0; i < n; i++) {
        var f = (i / n + S.phase) % 1;
        ctx.beginPath(); ctx.arc(wx0 + 8 + (wl - 16) * f, yw + (i % 2 ? 4 : -4), 2.4, 0, Math.PI * 2); ctx.fill();
      }
    }

    /* cross-section disc on the right */
    var cx = W - 62, cy = yw, rIns = U.clamp(6 + S.d * 17, 8, 44);
    ctx.fillStyle = 'rgba(141,184,244,.32)';
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, rIns, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('A = πd²/4', cx, cy + rIns + 6);
    ctx.fillText(U.fmt(areaM2() * 1e6, 3) + ' mm²', cx, cy + rIns + 19);

    /* labels under the wire */
    ctx.fillStyle = C.ink; ctx.font = '700 12px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(mat().name + (hidden ? ' — ρ = ???' : ' · ρ = ' + U.sci(mat().rho, 2) + ' Ω·m'), x0, yw + hW / 2 + 18);
    ctx.fillStyle = C.gray; ctx.font = '10.5px ui-monospace, monospace';
    ctx.fillText('d = ' + U.fmt(S.d, 2) + ' mm', x0, yw + hW / 2 + 36);

    /* ohmmeter */
    var my = H - 58;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = C.coralDeep; ctx.lineWidth = 2.4;
    roundRect(ctx, (W - 190) / 2, my, 190, 44, 8);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.coralDeep; ctx.font = '700 17px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('R = ' + (R >= 1 ? U.fmt(R, 2) : U.fmt(R, 3)) + ' Ω', W / 2, my + 16);
    ctx.fillStyle = C.soft; ctx.font = '600 9.5px ui-monospace, monospace';
    ctx.fillText('OHMMETER', W / 2, my + 34);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = C.coralDeep; ctx.lineWidth = 1.4;
    line(ctx, wx0 + 3, yw + hW / 2 + 5, W / 2 - 95, my + 8);
    line(ctx, wx1 - 3, yw + hW / 2 + 5, W / 2 + 95, my + 8);
    ctx.restore();
  }

  function line(ctx, x1, y1, x2, y2) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, h / 2, w / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* ------------------------------ quiz ------------------------------ */

  function quiz() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Resistivity — check your understanding',
      questions: [
        {
          q: 'A wire is stretched to twice its length (same material, same diameter). Its resistance',
          options: ['halves', 'stays the same', 'doubles', 'quadruples'],
          answer: 2,
          explain: 'R = ρL/A is directly proportional to L. Doubling the length doubles the distance carriers must drift, with the same cross-section — so R doubles. Confirm with the L slider.'
        },
        {
          q: 'Keeping everything else fixed, changing the diameter from 0.8 mm to 0.4 mm makes the resistance',
          options: ['half as large', 'twice as large', 'four times as large', 'unchanged'],
          answer: 2,
          explain: 'A = πd²/4 goes as the SQUARE of d: halving d quarters the area, and R = ρL/A quadruples. The cross-section disc in the lab shrinks to a quarter of its area too.'
        },
        {
          q: 'Ranking copper, constantan and nichrome by resistivity at room temperature:',
          options: ['nichrome < constantan < copper', 'copper < constantan < nichrome', 'all equal', 'copper < nichrome < constantan'],
          answer: 1,
          explain: 'Copper 1.7×10⁻⁸, constantan 4.9×10⁻⁷, nichrome 1.1×10⁻⁶ Ω·m. Pure metals conduct best; alloys are engineered for higher ρ — which is why heating elements are nichrome, not copper.'
        },
        {
          q: 'You measure R = 1.76 Ω for a 2.00 m wire of diameter 1.00 mm. The resistivity is',
          options: ['3.5×10⁻⁷ Ω·m', '6.9×10⁻⁷ Ω·m', '1.8×10⁻⁶ Ω·m', '8.8×10⁻⁷ Ω·m'],
          answer: 1,
          explain: 'ρ = RA/L = 1.76 × (π×(10⁻³)²/4) / 2 = 1.76 × 7.85×10⁻⁷ / 2 ≈ 6.9×10⁻⁷ Ω·m — exactly the Unknown-alloy challenge in this lab.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }
})(window.NERDLYY = window.NERDLYY || {});
