/* Nerdlyy — Standing Waves on a String Lab: harmonic stepper, animated string
   y = 2A sin(kx) cos(omega t), node/antinode markers, wavelength ruler and
   the frequency ladder f_n = n v / 2L with v = sqrt(T/mu). */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.standingWaves, K = N.labkit;
  var LAB = 'standing-waves';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var T_DISPLAY = 1.3;   // s the visual oscillation is stretched to, whatever the real f

  var S = { n: 1, T: 100, mu: 0.01, L: 2, t: 0, running: false };
  var G = {}, loop, graph, harmBtns = [];

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'harm-row', 'n-val', 'run', 'pause', 'reset',
     'm-v', 'm-fn', 'm-lam', 'm-half', 'm-nodes', 'm-anti', 'ladder-body',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (G['harm-row']) {
      harmBtns = Array.prototype.slice.call(G['harm-row'].querySelectorAll('button'));
      harmBtns.forEach(function (b) {
        b.addEventListener('click', function () {
          S.n = parseInt(b.getAttribute('data-n'), 10) || 1;
          setHarmButtons();
          update();
        });
      });
    }

    K.bindSlider('T', function (v) { S.T = v; update(); }, function (v) { return U.fmt(v, 0) + ' N'; });
    K.bindSlider('mu', function (v) { S.mu = v; update(); }, function (v) { return U.fmt(v, 3) + ' kg/m'; });
    K.bindSlider('L', function (v) { S.L = v; update(); }, function (v) { return U.fmt(v, 2) + ' m'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) { S.t += dt; return true; },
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
        btns.set('idle'); draw();
      }
    });

    if (!REDUCED) { S.running = true; loop.start(); btns.set('running'); }

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var v = P.waveSpeed(S.T, S.mu);
        var f2 = v / S.L;   // f2 = 2v/(2L) = v/L
        return {
          actual: f2, unit: 'Hz', digits: 1,
          note: 'v = √(T/μ) = √(' + U.fmt(S.T, 0) + ' N / ' + U.fmt(S.mu, 3) + ' kg/m) = ' + U.fmt(v, 1) +
            ' m/s, so f₂ = 2v/2L = v/L = ' + U.fmt(v, 1) + ' / ' + U.fmt(S.L, 2) + ' m. (With the recommended defaults this is 50 Hz.)'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Standing waves — check your understanding',
        questions: [
          {
            q: 'Adjacent nodes on a standing wave are always separated by',
            options: ['one wavelength λ', 'half a wavelength λ/2', 'a quarter wavelength λ/4', 'the amplitude 2A'],
            answer: 1,
            explain: 'Between two nodes the string forms one loop, and each loop spans half a wavelength: the wave goes node → antinode → node while its phase advances by only π. For n = 1 on a 2 m string, λ = 4 m but the nodes (the two fixed ends) are 2 m apart.'
          },
          {
            q: 'A string fixed at both ends is 2 m long and carries waves at 100 m/s. Its first three allowed frequencies are',
            options: ['25, 50, 75 Hz', '50, 100, 150 Hz', '25, 75, 125 Hz', '12.5, 25, 37.5 Hz'],
            answer: 0,
            explain: 'fₙ = nv/2L with n = 1, 2, 3: f₁ = 100/4 = 25 Hz, f₂ = 50 Hz, f₃ = 75 Hz. All integer multiples are allowed — the odd-only restriction belongs to closed pipes, not strings.'
          },
          {
            q: 'Quadrupling the tension in the string changes the fundamental frequency by a factor of',
            options: ['4', '2', '1/2', '16'],
            answer: 1,
            explain: 'v = √(T/μ) grows as √T, so 4T gives 2v, and since f₁ = v/2L is proportional to v the fundamental doubles. Try it with the tension slider and watch the whole ladder scale together.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    window.addEventListener('resize', draw);
    update();
  });

  function setHarmButtons() {
    harmBtns.forEach(function (b) {
      var on = (parseInt(b.getAttribute('data-n'), 10) === S.n);
      b.className = 'btn ' + (on ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
    });
    if (G['n-val']) G['n-val'].textContent = 'n = ' + S.n;
  }

  function update() {
    var v = P.waveSpeed(S.T, S.mu);
    var h = P.harmonic(S.n, S.L, v);
    if (G['m-v']) {
      G['m-v'].innerHTML = U.fmt(v, 1) + ' <span class="unit">m/s</span>';
      G['m-fn'].innerHTML = h ? U.fmt(h.f, 1) + ' <span class="unit">Hz</span>' : '—';
      G['m-lam'].innerHTML = h ? U.fmt(h.lambda, 3) + ' <span class="unit">m</span>' : '—';
      G['m-half'].innerHTML = h ? U.fmt(h.nodeSpacing, 3) + ' <span class="unit">m</span>' : '—';
      G['m-nodes'].innerHTML = h ? String(h.nodes.length) : '—';
      G['m-anti'].innerHTML = h ? String(h.antinodes.length) : '—';
    }
    // ladder table + graph
    var ladder = P.frequencyLadder(v, S.L, 6);
    if (G['ladder-body']) {
      G['ladder-body'].innerHTML = ladder.map(function (r) {
        var cur = (r.n === S.n);
        return '<tr' + (cur ? ' style="background:rgba(255,107,80,.08)"' : '') + '>' +
          '<td class="txt">n = ' + r.n + (cur ? ' (shown)' : '') + '</td>' +
          '<td>' + U.fmt(r.f, 1) + '</td>' +
          '<td>' + U.fmt(r.lambda, 3) + '</td>' +
          '<td>' + U.fmt(r.nodeSpacing, 3) + '</td>' +
          '<td>' + r.n + '</td></tr>';
      }).join('');
    }
    if (graph) {
      var pts = [{ x: 0, y: 0 }].concat(ladder.map(function (r) { return { x: r.n, y: r.f }; }));
      graph.setSeries([{ points: pts, color: '#FF6B50', label: 'fₙ = nv/2L' }], { xLabel: 'Harmonic number n', yLabel: 'Frequency (Hz)' });
      if (h) graph.setMarker(S.n, h.f, '#172747');
      graph.draw();
    }
    draw();
  }

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var v = P.waveSpeed(S.T, S.mu);
    var h = P.harmonic(S.n, S.L, v);
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    if (!h) return;

    var x0 = 60, x1 = W - 60;              // wall inner faces
    var cy = Math.round(H * 0.42);         // string centre line
    var ampPx = Math.min(72, H * 0.26);    // pixel height of 2A
    var X = function (x) { return x0 + (x1 - x0) * (x / S.L); };

    // walls
    [[x0 - 26, x0], [x1, x1 + 26]].forEach(function (w) {
      ctx.fillStyle = '#2B3B5C';
      ctx.fillRect(w[0], cy - ampPx - 44, w[1] - w[0], 2 * ampPx + 88);
      ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 1.4;
      for (var y = cy - ampPx - 40; y < cy + ampPx + 44; y += 11) {
        if (w[1] === x0) { ctx.beginPath(); ctx.moveTo(w[1], y); ctx.lineTo(w[1] - 10, y - 9); ctx.stroke(); }
        else { ctx.beginPath(); ctx.moveTo(w[0], y); ctx.lineTo(w[0] + 10, y - 9); ctx.stroke(); }
      }
    });

    // centre line
    ctx.strokeStyle = 'rgba(91,107,132,.4)'; ctx.lineWidth = 1; ctx.setLineDash([4, 5]);
    ctx.beginPath(); ctx.moveTo(x0, cy); ctx.lineTo(x1, cy); ctx.stroke();
    ctx.setLineDash([]);

    // animation phase: physical cos(omega t) replaced by cos(2 pi t / T_DISPLAY)
    var tEq = h.omega > 0 ? (S.t / T_DISPLAY) * (2 * Math.PI) / h.omega : 0;

    // envelope lobes (dashed)
    ctx.strokeStyle = '#8DB5F4'; ctx.lineWidth = 1.4; ctx.setLineDash([5, 4]);
    [1, -1].forEach(function (sgn) {
      ctx.beginPath();
      for (var i = 0; i <= 160; i++) {
        var xm = S.L * i / 160;
        var e = P.envelope(xm, S.n, S.L, 1);   // in units where 2A = 2
        var px = X(xm), py = cy - sgn * e * (ampPx / 2);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // the string
    ctx.strokeStyle = '#172747'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (var i = 0; i <= 200; i++) {
      var xm = S.L * i / 200;
      var y = P.displacement(xm, tEq, S.n, S.L, v, 1);
      var px = X(xm), py = cy - y * (ampPx / 2);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // node markers (coral dots)
    ctx.fillStyle = '#FF6B50';
    h.nodes.forEach(function (xn) {
      ctx.beginPath(); ctx.arc(X(xn), cy, 4.5, 0, Math.PI * 2); ctx.fill();
    });
    // antinode markers (mint rings)
    ctx.strokeStyle = '#3FA98B'; ctx.lineWidth = 2.4;
    h.antinodes.forEach(function (xa) {
      ctx.beginPath(); ctx.arc(X(xa), cy, 5.5, 0, Math.PI * 2); ctx.stroke();
    });

    // labels
    ctx.fillStyle = '#3E4F6D'; ctx.font = '11px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('node', x0 + 4, cy - ampPx / 2 - 28);
    ctx.fillStyle = '#FF6B50';
    ctx.beginPath(); ctx.arc(x0 + 14, cy - ampPx / 2 - 32, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3FA98B';
    ctx.beginPath(); ctx.arc(x0 + 58, cy - ampPx / 2 - 32, 4.5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#3E4F6D';
    ctx.fillText('antinode', x0 + 68, cy - ampPx / 2 - 28);
    ctx.textAlign = 'right';
    ctx.fillText('L = ' + U.fmt(S.L, 2) + ' m', x1, cy - ampPx / 2 - 28);

    // wavelength ruler: nodes[0] -> nodes[2] (= one wavelength) or the whole string for n = 1
    var ry = cy + ampPx + 34;
    var a = h.nodes[0];
    var b = (S.n >= 2) ? h.nodes[2] : h.nodes[1];
    var label = (S.n >= 2) ? 'λ' + S.n + ' = ' + U.fmt(h.lambda, 3) + ' m'
                           : 'λ₁/2 = L = ' + U.fmt(S.L, 2) + ' m';
    ruler(ctx, X(a), X(b), ry, label);

    if (G['sim-badge']) {
      var slow = h.f * T_DISPLAY;
      G['sim-badge'].textContent = (S.running ? 'Oscillating' : 'Paused') +
        ' · n = ' + S.n + ' · f' + S.n + ' = ' + U.fmt(h.f, 1) + ' Hz · λ' + S.n + ' = ' + U.fmt(h.lambda, 3) +
        ' m · slow-motion ×' + (slow >= 10 ? U.fmt(slow, 0) : U.fmt(slow, 1));
    }
  }

  function ruler(ctx, xa, xb, y, label) {
    ctx.strokeStyle = '#D94F38'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(xa, y); ctx.lineTo(xb, y); ctx.stroke();
    [xa, xb].forEach(function (x) {
      ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x, y + 6); ctx.stroke();
    });
    ctx.fillStyle = '#D94F38'; ctx.font = '600 11.5px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, (xa + xb) / 2, y + 20);
    // tick marks to the string
    ctx.strokeStyle = 'rgba(217,79,56,.4)';
    ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.moveTo(xa, y - 6); ctx.lineTo(xa, y - 26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(xb, y - 6); ctx.lineTo(xb, y - 26); ctx.stroke();
    ctx.setLineDash([]);
  }
})(window.NERDLYY = window.NERDLYY || {});
