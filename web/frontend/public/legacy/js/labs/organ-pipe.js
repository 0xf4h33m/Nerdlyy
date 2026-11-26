/* Nerdlyy — Organ Pipe Resonance Lab: air column with selectable open/closed
   ends, gas selector, animated displacement dots and pressure curve, odd-only
   harmonics for the closed pipe and a 343 Hz water-column tuning challenge. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.organPipe, K = N.labkit;
  var LAB = 'organ-pipe';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var T_DISPLAY = 1.2;    // s the visual oscillation is stretched to
  var FORK = 343;         // Hz tuning fork at the mouth of the pipe

  var S = { mode: 'closed', gas: 'air', v: 343, L: 0.85, n: 1, t: 0, running: false };
  var G = {}, loop, harmBtns = [];

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'pipe-mode', 'gas', 'harm-row', 'n-val', 'run', 'pause', 'reset',
     'm-fn', 'm-lam', 'm-v', 'm-nodes', 'm-fork', 'm-fork-kv', 'ladder-body', 'ladder-note',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (G['pipe-mode']) G['pipe-mode'].addEventListener('change', function () {
      S.mode = G['pipe-mode'].value; update();
    });
    if (G['gas']) G['gas'].addEventListener('change', function () {
      var v = P.GASES[G['gas'].value];
      if (v == null) return;                      // custom: keep the slider value
      S.gas = G['gas'].value; S.v = v;
      var sl = document.getElementById('v');
      if (sl) sl.value = v;
      update();
    });
    K.bindSlider('v', function (v) {
      S.v = v;
      S.gas = (Math.abs(v - P.GASES.air) < 0.5) ? 'air'
        : (Math.abs(v - P.GASES.helium) < 0.5) ? 'helium' : 'custom';
      if (G['gas']) G['gas'].value = S.gas;
      update();
    }, function (v) { return U.fmt(v, 0) + ' m/s'; });
    K.bindSlider('L', function (v) { S.L = v; update(); }, function (v) { return U.fmt(v, 3) + ' m'; });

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
        var closed = S.mode === 'closed';
        var f1 = P.harmonicFrequency(1, S.v, S.L, closed);
        return {
          actual: f1, unit: 'Hz', digits: 1,
          note: (closed ? 'Closed pipe: f₁ = v/4L = ' + U.fmt(S.v, 0) + ' / (4 × ' + U.fmt(S.L, 3) + ')'
                        : 'Open pipe: f₁ = v/2L = ' + U.fmt(S.v, 0) + ' / (2 × ' + U.fmt(S.L, 3) + ')') +
            ' — with the recommended defaults (closed, air, 0.850 m) this is 100.9 Hz.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Organ pipes — check your understanding',
        questions: [
          {
            q: 'A pipe closed at one end sounds which harmonics of its fundamental?',
            options: ['all of them: f, 2f, 3f …', 'only the odd ones: f, 3f, 5f …', 'only the even ones: 2f, 4f …', 'only the fundamental'],
            answer: 1,
            explain: 'The closed end must stay a displacement node and the open end an antinode, so only an odd number of quarter-wavelengths fits: fₙ = (2n−1)v/4L. That is why closed pipes sound hollower — the even harmonics are missing.'
          },
          {
            q: 'An open pipe and a closed pipe have the same length. Their fundamentals compare as',
            options: ['they are equal', 'the closed pipe is an octave lower', 'the closed pipe is an octave higher', 'it depends on the gas'],
            answer: 1,
            explain: 'f₁(open) = v/2L but f₁(closed) = v/4L — exactly half, i.e. one octave down. Switch the pipe type in the lab with L = 0.85 m and air: 200 Hz becomes 100 Hz.'
          },
          {
            q: 'At the water surface closing off a resonance column, the air has',
            options: ['a displacement antinode and a pressure node', 'a displacement node and a pressure antinode', 'nodes of both', 'antinodes of both'],
            answer: 1,
            explain: 'The water blocks motion, so displacement is zero there (node) — and the reflected pressure wave returns in phase, piling up to a pressure antinode. At the open mouth the roles swap: displacement antinode, pressure node.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); });
    window.addEventListener('resize', draw);
    setHarmButtons();
    update();
  });

  function setHarmButtons() {
    harmBtns.forEach(function (b) {
      var on = (parseInt(b.getAttribute('data-n'), 10) === S.n);
      b.className = 'btn ' + (on ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
    });
    if (G['n-val']) G['n-val'].textContent = 'mode ' + S.n;
  }

  function update() {
    var closed = S.mode === 'closed';
    var list = P.harmonicList(S.v, S.L, closed, 4);
    var cur = list[S.n - 1] || list[0];
    if (G['m-fn']) {
      G['m-fn'].innerHTML = cur ? U.fmt(cur.f, 1) + ' <span class="unit">Hz</span>' : '—';
      G['m-lam'].innerHTML = cur ? U.fmt(cur.lambda, 3) + ' <span class="unit">m</span>' : '—';
      G['m-v'].innerHTML = U.fmt(S.v, 0) + ' <span class="unit">m/s</span>';
      G['m-nodes'].innerHTML = closed ? (S.n + ' (incl. closed end)') : (Math.max(0, S.n - 1) + ' interior');
    }
    // fork meter
    var mismatch = P.resonanceMismatch(FORK, S.v, S.L, closed, 4);
    if (G['m-fork']) {
      var resonant = mismatch <= 1;
      G['m-fork'].innerHTML = (mismatch <= 0.05 ? '0.0' : U.fmt(mismatch, 1)) + ' <span class="unit">Hz</span>' +
        (resonant ? ' — RESONANT' : '');
      G['m-fork-kv'].className = 'kv ' + (resonant ? 'hl' : '');
    }
    if (G['ladder-body']) {
      G['ladder-body'].innerHTML = list.map(function (r) {
        var cur2 = (r.n === S.n);
        var ord = ['1st', '2nd', '3rd', '4th'][r.n - 1] || (r.n + 'th');
        return '<tr' + (cur2 ? ' style="background:rgba(255,107,80,.08)"' : '') + '>' +
          '<td class="txt">' + ord + ' mode' + (cur2 ? ' (shown)' : '') + '</td>' +
          '<td>' + r.harmonic + (r.harmonic === 1 ? 'st' : r.harmonic === 3 ? 'rd' : 'th') + '</td>' +
          '<td>' + U.fmt(r.f, 1) + '</td>' +
          '<td>' + U.fmt(r.lambda, 3) + '</td></tr>';
      }).join('');
    }
    if (G['ladder-note']) {
      G['ladder-note'].textContent = closed ? 'closed pipe: odd harmonics only' : 'open pipe: all harmonics';
    }
    draw();
  }

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var closed = S.mode === 'closed';
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var list = P.harmonicList(S.v, S.L, closed, 4);
    var cur = list[S.n - 1] || list[0];
    if (!cur) return;

    var pxM = (H - 130) / 1.6;                 // pixels per metre of air column
    var pipeW = 66;
    var cx = Math.max(120, W * 0.26);          // pipe centre x
    var yTop = 64;                             // open mouth
    var colH = S.L * pxM;                      // air column height in px
    var yBot = yTop + colH;                    // closed end (water surface) or lower open end
    // x = 0 is the CLOSED end (bottom) in closed mode, the TOP end in open mode
    var Y = function (x) { return closed ? yBot - x * pxM : yTop + x * pxM; };

    // pipe walls
    ctx.strokeStyle = '#2B3B5C'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - pipeW / 2, yTop - 14); ctx.lineTo(cx - pipeW / 2, yBot + (closed ? 60 : 14));
    ctx.moveTo(cx + pipeW / 2, yTop - 14); ctx.lineTo(cx + pipeW / 2, yBot + (closed ? 60 : 14));
    ctx.stroke();

    // water below the closed end
    if (closed) {
      ctx.fillStyle = 'rgba(141,181,244,.35)';
      ctx.fillRect(cx - pipeW / 2 + 2, yBot, pipeW - 4, 58);
      ctx.strokeStyle = '#5B8DEF'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - pipeW / 2 + 2, yBot); ctx.lineTo(cx + pipeW / 2 - 2, yBot); ctx.stroke();
      ctx.strokeStyle = '#8DB5F4'; ctx.lineWidth = 1.2;
      for (var wx = cx - pipeW / 2 + 6; wx < cx + pipeW / 2 - 6; wx += 10) {
        ctx.beginPath(); ctx.moveTo(wx, yBot + 58); ctx.lineTo(wx + 8, yBot + 48); ctx.stroke();
      }
      ctx.fillStyle = '#3E4F6D'; ctx.font = '10.5px ui-monospace, monospace'; ctx.textAlign = 'left';
      ctx.fillText('water — closed end', cx + pipeW / 2 + 10, yBot + 34);
    }

    // end labels
    ctx.fillStyle = '#3E4F6D'; ctx.font = '10.5px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('open end: displacement A, pressure N', cx - pipeW / 2 - 8, yTop - 26);
    if (closed) {
      ctx.fillText('closed end: displacement N, pressure A', cx - pipeW / 2 - 8, yBot + 16);
    } else {
      ctx.fillText('open end: displacement A, pressure N', cx - pipeW / 2 - 8, yBot + 32);
    }
    ctx.fillText('L = ' + U.fmt(S.L, 3) + ' m', cx - pipeW / 2 - 8, (yTop + yBot) / 2 + 40);

    // animation phase (slowed)
    var w = P.omega(S.n, S.L, S.v, closed);
    var tEq = w > 0 ? (S.t / T_DISPLAY) * (2 * Math.PI) / w : 0;

    // air molecules: rest rows, displaced horizontally by s(x, t)
    var rows = Math.max(8, Math.round(colH / 16));
    ctx.fillStyle = '#172747';
    for (var i = 0; i <= rows; i++) {
      var x = S.L * i / rows;
      var s = P.displacement(x, tEq, S.n, S.L, S.v, closed, 1);   // amplitude 1 -> pixel scale
      var defl = s * (pipeW * 0.30);
      var y = Y(x);
      for (var c = -1; c <= 1; c++) {
        ctx.beginPath();
        ctx.arc(cx + c * pipeW * 0.24 + defl * (c === 0 ? 1 : 0.6), y, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // displacement nodes / antinodes on the left wall
    // closed: s ~ sin((2n-1)pi x/2L) -> nodes x = 2jL/(2n-1), antinodes x = (2j+1)L/(2n-1)
    // open:   s ~ cos(n pi x/L)     -> antinodes x = jL/n, nodes x = (2j+1)L/(2n)
    var nodes = [], ants = [], j;
    if (closed) {
      for (j = 0; 2 * j * S.L / (2 * S.n - 1) <= S.L + 1e-9; j++) nodes.push(2 * j * S.L / (2 * S.n - 1));
      for (j = 0; ; j++) {
        var xa = (2 * j + 1) * S.L / (2 * S.n - 1);
        if (xa > S.L + 1e-9) break;
        ants.push(xa);
      }
    } else {
      for (j = 0; j <= S.n; j++) ants.push(S.L * j / S.n);
      for (j = 0; ; j++) {
        var xn = (2 * j + 1) * S.L / (2 * S.n);
        if (xn >= S.L - 1e-9) break;
        nodes.push(xn);
      }
    }
    ctx.fillStyle = '#FF6B50';
    nodes.forEach(function (xn) {
      ctx.beginPath(); ctx.arc(cx - pipeW / 2 - 12, Y(xn), 4, 0, Math.PI * 2); ctx.fill();
    });
    ctx.strokeStyle = '#3FA98B'; ctx.lineWidth = 2.2;
    ants.forEach(function (xa) {
      ctx.beginPath(); ctx.arc(cx - pipeW / 2 - 12, Y(xa), 5, 0, Math.PI * 2); ctx.stroke();
    });
    ctx.fillStyle = '#FF6B50'; ctx.font = '10.5px ui-monospace, monospace'; ctx.textAlign = 'right';
    ctx.fillText('N', cx - pipeW / 2 - 24, Y(nodes[0]) + 4);
    ctx.fillStyle = '#3FA98B';
    ctx.fillText('A', cx - pipeW / 2 - 24, Y(ants[ants.length - 1]) + 4);

    // pressure curve to the right of the pipe
    var pAxis = cx + pipeW / 2 + 120;
    var pScale = Math.min(58, W - pAxis - 30);
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(pAxis, yTop - 6); ctx.lineTo(pAxis, yBot + 6); ctx.stroke();
    ctx.strokeStyle = '#D94F38'; ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (var k = 0; k <= 120; k++) {
      var xk = S.L * k / 120;
      var p = P.pressure(xk, tEq, S.n, S.L, S.v, closed, 1);
      var px = pAxis + p * pScale, py = Y(xk);
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.fillStyle = '#3E4F6D'; ctx.font = '11px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('pressure p(x)', pAxis - 10, yTop - 22);
    ctx.fillText('+', pAxis + pScale + 4, yTop - 4);
    ctx.fillText('−', pAxis - pScale - 10, yTop - 4);

    // tuning fork + resonance flash
    var mismatch = P.resonanceMismatch(FORK, S.v, S.L, closed, 4);
    var fx = Math.min(W - 90, pAxis + 150), fy = yTop + 6;
    ctx.strokeStyle = '#3E4F6D'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(fx - 10, fy); ctx.lineTo(fx - 10, fy + 26);
    ctx.moveTo(fx - 16, fy - 6); ctx.lineTo(fx - 16, fy + 4);
    ctx.moveTo(fx - 4, fy - 6); ctx.lineTo(fx - 4, fy + 4);
    ctx.moveTo(fx - 18, fy + 4); ctx.lineTo(fx - 2, fy + 4);
    ctx.stroke();
    ctx.fillStyle = '#3E4F6D'; ctx.font = '11px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('tuning fork 343 Hz', fx - 40, fy + 44);
    if (mismatch <= 1) {
      ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(fx - 10, fy - 2, 30 + 4 * Math.sin(S.t * 6), 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#D94F38'; ctx.font = '600 12px ui-monospace, monospace';
      ctx.fillText('RESONANT', fx - 40, fy + 60);
    }

    if (G['sim-badge']) {
      var slow = cur.f * T_DISPLAY;
      G['sim-badge'].textContent = (S.running ? 'Sounding' : 'Paused') +
        ' · ' + (closed ? 'closed' : 'open') + ' pipe · mode ' + S.n +
        ' (' + cur.harmonic + (cur.harmonic === 1 ? 'st' : cur.harmonic === 3 ? 'rd' : 'th') + ' harmonic)' +
        ' · f = ' + U.fmt(cur.f, 1) + ' Hz · λ = ' + U.fmt(cur.lambda, 3) + ' m' +
        ' · slow-motion ×' + (slow >= 10 ? U.fmt(slow, 0) : U.fmt(slow, 1));
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
