/* Nerdlyy — Series & Parallel Circuits Lab: animated circuit diagram with
   current dots whose speed is proportional to the current in each branch. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.circuits, K = N.labkit;
  var LAB = 'circuits';

  var S = { mode: 'series', V: 12, rs: [10, 20, 30], t: 0 };
  var G = {}, loop;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'mode', 'V', 'R1', 'R2', 'R3',
     'm-rt', 'm-it', 'm-pt',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (G['mode']) G['mode'].addEventListener('change', function () { S.mode = G['mode'].value; update(); });
    K.bindSlider('V', function (v) { S.V = v; update(); }, function (v) { return U.fmt(v, 1) + ' V'; });
    K.bindSlider('R1', setR(0), function (v) { return U.fmt(v, 0) + ' Ω'; });
    K.bindSlider('R2', setR(1), function (v) { return U.fmt(v, 0) + ' Ω'; });
    K.bindSlider('R3', setR(2), function (v) { return U.fmt(v, 0) + ' Ω'; });

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return { actual: 0.2, unit: 'A', digits: 2, note: 'Series: R<sub>t</sub> = 10 + 20 + 30 = 60 Ω, so I = 12 V / 60 Ω = 0.2 A. (The check uses these fixed values; set Series, 12 V, 10/20/30 Ω to watch it flow.)' };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Circuits — check your understanding',
        questions: [
          {
            q: 'In a series circuit, the quantity that is the same through every resistor is',
            options: ['voltage', 'current', 'resistance', 'power'],
            answer: 1,
            explain: 'One path means one flow: charge conservation forces the same current through every element. The voltages divide in proportion to the resistances.'
          },
          {
            q: 'In a parallel circuit, the quantity that is the same across every branch is',
            options: ['current', 'voltage', 'resistance', 'charge'],
            answer: 1,
            explain: 'All branches connect the same two nodes, so every resistor sees the full supply voltage. The currents divide: I<sub>i</sub> = V/R<sub>i</sub>.'
          },
          {
            q: 'Adding a fourth resistor in parallel to a network always',
            options: ['increases the total resistance', 'decreases the total resistance below the smallest branch', 'keeps the total resistance the same', 'doubles the total resistance'],
            answer: 1,
            explain: 'Each new branch is another road for charge: 1/R<sub>t</sub> grows, so R<sub>t</sub> shrinks — always below the smallest branch resistance.'
          },
          {
            q: 'A 12 V battery drives a 60 Ω series chain. The total power dissipated is',
            options: ['0.2 W', '2.4 W', '5 W', '720 W'],
            answer: 1,
            explain: 'I = 12/60 = 0.2 A, so P = V I = 12 \u00d7 0.2 = 2.4 W (equivalently I\u00b2R = 0.04 \u00d7 60).'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) { S.t += dt; return true; },
      draw: draw
    });
    loop.start(); // ambient animation of current dots

    window.addEventListener('pagehide', function () { loop.stop(); });
    update();
  });

  function setR(i) {
    return function (v) { S.rs[i] = v; update(); };
  }

  function update() {
    var sol = S.mode === 'series' ? P.solveSeries(S.V, S.rs) : P.solveParallel(S.V, S.rs);
    if (G['m-rt']) {
      G['m-rt'].innerHTML = U.fmt(sol.Rt, 2) + ' <span class="unit">Ω</span>';
      G['m-it'].innerHTML = U.fmt(sol.I, 3) + ' <span class="unit">A</span>';
      G['m-pt'].innerHTML = U.fmt(sol.Ptotal, 2) + ' <span class="unit">W</span>';
    }
    // rebuild per-resistor table
    var tb = document.getElementById('table-body');
    if (tb) {
      tb.innerHTML = sol.perResistor.map(function (r, i) {
        return '<tr><td class="txt">R' + (i + 1) + ' = ' + U.fmt(r.R, 0) + ' Ω</td>' +
          '<td>' + U.fmt(r.V, 2) + ' V</td>' +
          '<td>' + U.fmt(r.I, 3) + ' A</td>' +
          '<td>' + U.fmt(r.P, 3) + ' W</td></tr>';
      }).join('');
    }
    draw();
  }

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var sol = S.mode === 'series' ? P.solveSeries(S.V, S.rs) : P.solveParallel(S.V, S.rs);
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var L = 40, R = W - 40, T = 34, B = H - 40;
    var ySeries = T + (B - T) * 0.5;

    // battery on the left
    drawBattery(ctx, L, T, B);
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 11px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText(U.fmt(S.V, 1) + ' V', L - 30, T - 8);

    if (S.mode === 'series') {
      // top and bottom rails
      wire(ctx, L, T, R, T); wire(ctx, L, B, R, B);
      wire(ctx, L, T, L, (T + B) / 2 - 18); wire(ctx, L, (T + B) / 2 + 18, L, B);
      // resistors along the top
      var span = R - L;
      var xs = [L + span * 0.22, L + span * 0.5, L + span * 0.78];
      xs.forEach(function (x, i) { drawResistor(ctx, x, T, S.rs[i], sol.perResistor[i]); });
      // ammeter readout
      ctx.fillStyle = '#D94F38'; ctx.textAlign = 'center'; ctx.font = '11px ui-monospace, monospace';
      ctx.fillText('I = ' + U.fmt(sol.I, 3) + ' A everywhere', (L + R) / 2, B + 22);
      // current dots along the loop
      dotsOnPath(ctx, [
        [L, T, R, T], [R, T, R, B], [R, B, L, B], [L, B, L, T]
      ], sol.I, 0.5);
    } else {
      // parallel: three branches between two vertical buses
      var busLx = L + 60, busRx = R - 40;
      wire(ctx, L, T, busRx, T);               // top rail from battery
      wire(ctx, L, T, L, (T + B) / 2 - 18); wire(ctx, L, (T + B) / 2 + 18, L, B);
      wire(ctx, L, B, busLx, B);               // bottom rail to left bus
      // vertical buses
      wire(ctx, busLx, T, busLx, B);
      wire(ctx, busRx, T, busRx, B);
      var ys = [T + (B - T) * 0.25, T + (B - T) * 0.5, T + (B - T) * 0.75];
      // horizontal top feed into bus
      ys.forEach(function (y, i) {
        wire(ctx, busLx, y, busRx, y);
        drawResistor(ctx, (busLx + busRx) / 2, y, S.rs[i], sol.perResistor[i]);
      });
      // current dots: main loop + each branch with its own current
      dotsOnPath(ctx, [[L, T, busLx, T], [L, B, busLx, B]], sol.I, 0.9);
      dotsOnPath(ctx, [[busLx, T, busLx, B]], sol.I, 0.5);
      ys.forEach(function (y, i) {
        dotsOnPath(ctx, [[busLx, y, busRx, y]], sol.perResistor[i].I, 0.5);
      });
      dotsOnPath(ctx, [[busRx, T, busRx, B]], sol.I, 0.5);
      dotsOnPath(ctx, [[busRx, T, L, T]], 0, 0); // (no dots on top rail left of bus for clarity)
    }

    if (G['sim-badge']) {
      G['sim-badge'].textContent = (S.mode === 'series' ? 'Series' : 'Parallel') +
        ' · R<sub>t</sub> = ' + U.fmt(sol.Rt, 2) + ' Ω · I<sub>total</sub> = ' + U.fmt(sol.I, 3) + ' A · P = ' + U.fmt(sol.Ptotal, 2) + ' W';
    }
  }

  function wire(ctx, x1, y1, x2, y2) {
    ctx.strokeStyle = '#2B3B5C'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }

  function drawBattery(ctx, x, T, B) {
    var cy = (T + B) / 2;
    ctx.strokeStyle = '#172747'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - 14, cy - 18); ctx.lineTo(x + 14, cy - 18); ctx.stroke(); // long (+)
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x - 7, cy); ctx.lineTo(x + 7, cy); ctx.stroke();             // short (−)
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - 14, cy + 18); ctx.lineTo(x + 14, cy + 18); ctx.stroke();
    wire(ctx, x, cy - 18, x, T);
    wire(ctx, x, cy + 18, x, B);
    ctx.fillStyle = '#3E4F6D'; ctx.font = '9.5px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('+', x + 18, cy - 16);
    ctx.fillText('\u2212', x + 18, cy + 4);
  }

  function drawResistor(ctx, x, y, R, pr) {
    var w = 46, h = 20;
    ctx.fillStyle = '#2B3B5C';
    ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.rect(x - w / 2, y - h / 2, w, h); ctx.stroke(); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '600 10.5px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(U.fmt(R, 0) + 'Ω', x, y + 3.5);
    ctx.fillStyle = '#4A5A75'; ctx.font = '9.5px ui-monospace, monospace';
    ctx.fillText(U.fmt(pr.V, 1) + 'V · ' + U.fmt(pr.I, 2) + 'A', x, y + h / 2 + 12);
  }

  function dotsOnPath(ctx, segments, amps, alpha) {
    if (amps <= 0 || alpha <= 0) return;
    var speed = 30 + 260 * Math.min(amps, 3);   // px/s, ∝ current
    var spacing = 46;
    var period = spacing / speed;
    var phase = (S.t % period) / period;
    ctx.fillStyle = 'rgba(255, 107, 80, ' + (0.55 + 0.35 * alpha) + ')';
    segments.forEach(function (sg) {
      var x1 = sg[0], y1 = sg[1], x2 = sg[2], y2 = sg[3];
      var len = Math.hypot(x2 - x1, y2 - y1);
      if (len < 4) return;
      var n = Math.max(1, Math.floor(len / spacing));
      for (var i = 0; i < n; i++) {
        var f = (i + phase) / n;
        var px = x1 + (x2 - x1) * f, py = y1 + (y2 - y1) * f;
        ctx.beginPath(); ctx.arc(px, py, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    });
  }
})(window.NERDLYY = window.NERDLYY || {});
