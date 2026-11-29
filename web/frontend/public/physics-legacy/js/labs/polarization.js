/* Nerdlyy — Polarization Lab: unpolarized light through a polarizer and a
   rotatable analyzer (with the optional three-polarizer demonstration).
   Field-direction vectors show the polarization state of the beam; the
   transmitted fraction follows Malus's law. All physics lives in
   js/physics/polarization.js (pure). */
(function (N) {
  'use strict';
  var U = N.utils, K = N.labkit, P = N.physics.polarization;
  var LAB = 'polarization';

  var C = {
    ink: '#172747', body: '#2B3B5C', coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#5B8DEF', mint: '#1E9E7B', soft: '#3E4F6D', gray: '#4A5A75',
    axis: '#B9C4D6'
  };
  var UNPOL = [18, 62, 97, 131, 156, 43, 76, 112];   // fixed 'random' field directions (deg)

  var S = { theta: 0, middle: false, t: 0, running: false };
  var G = {}, loop, btns, graph;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'graph-canvas', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result', 'run', 'pause', 'reset',
     'middle-btn', 'm-first', 'm-theta', 'm-cos2', 'm-frac', 'm-status'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('theta', function (v) { S.theta = v; update(); }, function (v) { return U.fmt(v, 0) + '°'; });

    if (G['middle-btn']) G['middle-btn'].addEventListener('click', function () {
      S.middle = !S.middle;
      G['middle-btn'].className = 'btn btn-sm ' + (S.middle ? 'btn-primary' : 'btn-ghost');
      G['middle-btn'].textContent = 'Middle sheet at 45°: ' + (S.middle ? 'inserted' : 'off');
      update();
    });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) { S.t += dt; return true; },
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
        loop.stop(); S.running = false; S.t = 0; S.theta = 0; S.middle = false;
        var sl = document.getElementById('theta');
        if (sl) { sl.value = 0; sl.dispatchEvent(new Event('input')); }
        if (G['middle-btn']) {
          G['middle-btn'].className = 'btn btn-sm btn-ghost';
          G['middle-btn'].textContent = 'Middle sheet at 45°: off';
        }
        btns.set('idle'); update();
      }
    });

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: P.benchFraction(60, S.middle) * 100, unit: '%', digits: 1,
          note: S.middle
            ? 'Three sheets: ½ (first) × cos²45° (middle) × cos²(60° − 45°) (analyzer at 60° from the first axis) = 0.5 × 0.5 × 0.933 = 23.3% of I₀.'
            : 'Unpolarized light loses half at the first polarizer, then Malus multiplies by cos²θ: ½ × cos²60° = ½ × ¼ = 12.5% of I₀.'
        };
      }
    });
    quiz();
    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { if (loop) loop.stop(); if (graph) graph.destroy(); });
    window.addEventListener('resize', draw);
    update();
  });

  function update() {
    var frac = P.benchFraction(S.theta, S.middle);
    var cos2 = P.analyzerTransmission(1, S.theta);
    if (G['m-first']) {
      G['m-first'].innerHTML = U.fmt(P.polarizerOnUnpolarized(100), 1) + ' <span class="unit">% of I₀</span>';
      G['m-theta'].innerHTML = U.fmt(S.theta, 0) + ' <span class="unit">°</span>';
      G['m-cos2'].innerHTML = U.fmt(cos2 * 100, 1) + ' <span class="unit">% of polarized</span>';
      G['m-frac'].innerHTML = U.fmt(frac * 100, 1) + ' <span class="unit">% of I₀</span>';
      if (P.isCrossed(S.theta)) {
        G['m-status'].innerHTML = S.middle
          ? 'crossed pair + middle sheet: ' + U.fmt(P.threePolarizerChain(100, 45), 1) + '% still passes'
          : 'crossed — extinction';
      } else if (S.middle) {
        G['m-status'].innerHTML = 'middle sheet at 45° active';
      } else {
        G['m-status'].innerHTML = Math.abs(S.theta) < 0.5 || Math.abs(S.theta - 180) < 0.5 ? 'aligned — full passage' : 'partially crossed';
      }
    }
    if (graph) {
      var two = [], three = [];
      for (var d = 0; d <= 180; d += 3) {
        two.push({ x: d, y: P.benchFraction(d, false) * 100 });
        if (S.middle) three.push({ x: d, y: P.benchFraction(d, true) * 100 });
      }
      var series = [{ points: two, color: C.blue, dashed: true, label: 'two sheets: ½ cos²θ' }];
      if (S.middle) series.push({ points: three, color: C.coral, label: 'three sheets: ½ cos²45° cos²(θ−45°)' });
      graph.setSeries(series, { xLabel: 'Analyzer angle θ (°)', yLabel: 'Transmitted (% of I₀)' });
      graph.setMarker(S.theta, frac * 100, C.ink);
      graph.draw();
    }
    draw();
  }

  /** Double-headed field vector of direction angleDeg (0 = vertical) and length scale. */
  function fieldVector(ctx, x, y, angleDeg, len, color, lw) {
    var a = (angleDeg - 90) * Math.PI / 180;   // screen angle
    var dx = Math.cos(a) * len / 2, dy = Math.sin(a) * len / 2;
    ctx.strokeStyle = color; ctx.lineWidth = lw || 2;
    ctx.beginPath();
    ctx.moveTo(x - dx, y - dy); ctx.lineTo(x + dx, y + dy);
    ctx.stroke();
    [[dx, dy], [-dx, -dy]].forEach(function (tip) {
      var px = x + tip[0], py = y + tip[1];
      var s = 3.4, nx = tip[0] / (len / 2 || 1), ny = tip[1] / (len / 2 || 1);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - nx * s - ny * s * 0.6, py - ny * s + nx * s * 0.6);
      ctx.moveTo(px, py);
      ctx.lineTo(px - nx * s + ny * s * 0.6, py - ny * s - nx * s * 0.6);
      ctx.stroke();
    });
  }

  function sheet(ctx, x, cy, h, angleDeg, color, label, sub) {
    // vertical sheet on the bench + a face-on inset circle showing its axis
    ctx.save();
    ctx.translate(x, cy);
    ctx.fillStyle = 'rgba(141,181,244,.18)';
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.rect(-4, -h / 2, 8, h); ctx.fill(); ctx.stroke();
    // hatch ticks along the transmission axis (0 deg = vertical)
    ctx.save();
    ctx.beginPath(); ctx.rect(-4, -h / 2, 8, h); ctx.clip();
    var a = (angleDeg) * Math.PI / 180;
    ctx.strokeStyle = 'rgba(23,39,71,.4)'; ctx.lineWidth = 1;
    var step = 9;
    for (var k2 = -h / 2 + 6; k2 <= h / 2 - 6; k2 += step) {
      var tx = 0, ty = k2;
      var ux = Math.sin(a) * 4.5, uy = Math.cos(a) * 4.5;
      ctx.beginPath(); ctx.moveTo(tx - ux, ty - uy); ctx.lineTo(tx + ux, ty + uy); ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
    // face-on inset
    var ir = 15, ix = x, iy = cy + h / 2 + 26;
    ctx.strokeStyle = C.gray; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(ix, iy, ir, 0, Math.PI * 2); ctx.stroke();
    var aa = (angleDeg - 90) * Math.PI / 180;
    ctx.strokeStyle = color; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(ix - Math.cos(aa) * (ir - 3), iy - Math.sin(aa) * (ir - 3));
    ctx.lineTo(ix + Math.cos(aa) * (ir - 3), iy + Math.sin(aa) * (ir - 3));
    ctx.stroke();
    ctx.fillStyle = C.soft; ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(label, ix, iy + ir + 4);
    if (sub) ctx.fillText(sub, ix, iy + ir + 16);
    ctx.textBaseline = 'alphabetic';
  }

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var frac = P.benchFraction(S.theta, S.middle);
    var cy = Math.round(H * 0.34);
    var beamH = 30;
    var x0 = 26;
    var xP = Math.round(W * 0.24);                       // polarizer
    var xM = Math.round(W * 0.46);                       // middle sheet
    var xA = Math.round(W * 0.68);                       // analyzer
    var x1 = W - 96;
    var breathe = S.running ? Math.abs(Math.cos(2 * Math.PI * S.t / 1.4)) : 1;

    function beam(xa, xb, intensity) {
      var a = 0.10 + 0.62 * intensity;
      ctx.fillStyle = 'rgba(255,196,120,' + a.toFixed(3) + ')';
      ctx.fillRect(xa, cy - beamH / 2, xb - xa, beamH);
      ctx.strokeStyle = 'rgba(23,39,71,.16)'; ctx.lineWidth = 1;
      ctx.strokeRect(xa, cy - beamH / 2, xb - xa, beamH);
    }
    beam(x0, xP - 8, 1);
    beam(xP + 8, S.middle ? xM - 8 : xA - 8, 0.5);
    if (S.middle) beam(xM + 8, xA - 8, 0.5 * Math.cos(Math.PI / 4) * Math.cos(Math.PI / 4));
    beam(xA + 8, x1, frac);

    // region intensity labels
    ctx.fillStyle = C.soft; ctx.font = '600 11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('unpolarized 100%', (x0 + xP) / 2, cy - beamH / 2 - 24);
    ctx.fillText('50%', (xP + (S.middle ? xM : xA)) / 2, cy - beamH / 2 - 24);
    if (S.middle) ctx.fillText('25%', (xM + xA) / 2, cy - beamH / 2 - 24);
    ctx.fillStyle = C.coralDeep;
    ctx.fillText(U.fmt(frac * 100, 1) + '% of I₀', (xA + x1) / 2, cy - beamH / 2 - 24);

    // sheets
    var sh = Math.round(H * 0.34);
    sheet(ctx, xP, cy, sh, 0, C.blue, 'polarizer', 'axis 0°');
    sheet(ctx, xA, cy, sh, S.theta, C.coral, 'analyzer', 'θ = ' + U.fmt(S.theta, 0) + '°');
    if (S.middle) sheet(ctx, xM, cy, sh, 45, C.mint, 'middle sheet', 'axis 45°');

    // field vectors along the beam
    var vs = 24 * (0.6 + 0.4 * breathe);
    var vColor = 'rgba(23,39,71,.75)';
    // unpolarized: fixed pseudo-random directions
    UNPOL.forEach(function (ang, i) {
      fieldVector(ctx, x0 + 16 + (xP - 24 - x0) * (i + 0.5) / UNPOL.length, cy, ang, vs * 0.9, vColor, 1.6);
    });
    // after polarizer: vertical
    [0.25, 0.5, 0.75].forEach(function (f) {
      fieldVector(ctx, xP + 12 + ((S.middle ? xM : xA) - xP - 24) * f, cy, 0, vs, vColor, 1.8);
    });
    // after middle sheet: at 45°, amplitude cos45
    if (S.middle) {
      [0.3, 0.7].forEach(function (f) {
        fieldVector(ctx, xM + 12 + (xA - xM - 24) * f, cy, 45, vs * Math.cos(Math.PI / 4), vColor, 1.8);
      });
    }
    // after analyzer: at theta, amplitude |cos(theta)| — shrinks to zero when crossed
    var amp = Math.abs(Math.cos(S.theta * Math.PI / 180));
    [0.25, 0.5, 0.75].forEach(function (f) {
      fieldVector(ctx, xA + 12 + (x1 - xA - 16) * f, cy, S.theta, vs * amp, C.coralDeep, 2);
    });

    // crossed-pair warning
    if (P.isCrossed(S.theta) && !S.middle) {
      ctx.fillStyle = C.coralDeep; ctx.font = '700 12px Segoe UI, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CROSSED AT 90° — EXTINCTION', (xA + x1) / 2, cy + beamH / 2 + 26);
    }

    // intensity meter
    var mx = W - 70, my0 = cy - sh / 2, my1 = cy + sh / 2;
    ctx.strokeStyle = C.gray; ctx.lineWidth = 1.4;
    ctx.strokeRect(mx, my0, 26, my1 - my0);
    var fh = (my1 - my0) * Math.min(1, frac);
    ctx.fillStyle = C.coral;
    ctx.fillRect(mx + 2, my1 - fh, 22, Math.max(0, fh - 0));
    [0, 0.25, 0.5, 0.75, 1].forEach(function (v) {
      var yy = my1 - (my1 - my0) * v;
      ctx.strokeStyle = C.gray; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(mx - 5, yy); ctx.lineTo(mx, yy); ctx.stroke();
      ctx.fillStyle = C.soft; ctx.font = '9.5px ui-monospace, monospace';
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(String(Math.round(v * 100)), mx - 7, yy);
      ctx.textBaseline = 'alphabetic';
    });
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('transmitted', mx + 13, my1 + 16);
    ctx.fillText('I / I₀ (%)', mx + 13, my1 + 29);

    if (G['sim-badge']) {
      G['sim-badge'].textContent = (S.running ? 'Field oscillating' : 'Paused') +
        ' · analyzer θ = ' + U.fmt(S.theta, 0) + '°' +
        (S.middle ? ' · middle sheet 45°' : '') +
        ' · transmitted ' + U.fmt(frac * 100, 1) + '% of I₀' +
        (P.isCrossed(S.theta) ? ' · crossed' : '');
    }
  }

  function quiz() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Polarization — check your understanding',
      questions: [
        {
          q: 'Which of these waves could be polarized?',
          options: ['Sound in air', 'A wave on a stretched string', 'A pressure pulse in water', 'A slinky wave pushed along its own length'],
          answer: 1,
          explain: 'Only transverse waves have a transverse direction to filter. The string waves sideways, so a slot can select its plane; sound, pressure pulses and longitudinal slinky waves oscillate along the propagation direction and cannot be polarized.'
        },
        {
          q: 'Unpolarized light of intensity I₀ passes one ideal polarizer. The emerging intensity is',
          options: ['I₀', 'I₀/2', 'I₀/4', 'zero'],
          answer: 1,
          explain: 'Averaged over all field directions, the component along the transmission axis carries exactly half the intensity — geometry, not material imperfection. The lab’s first readout shows 50.0% whatever the analyzer does.'
        },
        {
          q: 'Two polarizers are crossed (axes 90° apart). Inserting a third polarizer at 45° between them makes the transmitted intensity',
          options: ['stay zero', 'become 12.5% of the original', 'become 50% of the original', 'become 25% of the original'],
          answer: 1,
          explain: 'Each sheet projects: ½ × cos²45° × cos²45° = ⅛ = 12.5% of the original. The middle sheet re-prepares the polarization so the final sheet has something to project — insert it with the lab’s toggle and read the meter.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }
})(window.NERDLYY = window.NERDLYY || {});
