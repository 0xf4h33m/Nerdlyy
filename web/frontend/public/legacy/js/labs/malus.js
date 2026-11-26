/* Nerdlyy — Malus's Law Lab: rotate an analyzer in fixed steps, record the
   transmitted intensity (with small realistic reading noise), tabulate it,
   and fit it against the cos^2 curve. All physics lives in
   js/physics/malus.js (pure); the checkpoints 0/30/45/60/90 deg are
   highlighted in the table. */
(function (N) {
  'use strict';
  var U = N.utils, K = N.labkit, P = N.physics.malus;
  var LAB = 'malus-law';

  var C = {
    ink: '#172747', body: '#2B3B5C', coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#5B8DEF', mint: '#1E9E7B', soft: '#3E4F6D', gray: '#4A5A75',
    grid: 'rgba(23,39,71,.10)', axis: '#B9C4D6'
  };
  var DWELL = 0.45;      // s the analyzer rests at each angle
  var CHECKPOINTS = [0, 30, 45, 60, 90];

  var S = { theta: 0, step: 5, data: [], dwell: 0, running: false };
  var G = {}, loop, btns;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'graph-canvas', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result', 'run', 'pause', 'reset', 'step',
     'm-theta', 'm-read', 'm-n', 'm-fit', 'data-body', 'ckpt-body'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (G['step']) G['step'].addEventListener('change', function () {
      S.step = parseInt(G['step'].value, 10) || 5;
      var sv = document.getElementById('step-val');
      if (sv) sv.textContent = S.step + '° per reading';
      restart();
    });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        S.dwell += dt;
        if (S.dwell >= DWELL) {
          S.dwell = 0;
          recordReading(S.theta);
          S.theta += S.step;
          if (S.theta > 180 + 1e-9) {
            recordReading(180);
            return false;
          }
          refreshTables();
        }
        return true;
      },
      draw: draw,
      onDone: function () { S.running = false; btns.set('done'); refreshTables(); draw(); }
    });
    btns = K.runButtons({
      onRun: function () {
        if (S.theta > 180) restart();
        S.running = true; loop.start(); btns.set('running');
      },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else { S.running = true; loop.start(); }
        btns.set(S.running ? 'running' : 'paused'); draw();
      },
      onReset: function () { restart(); btns.set('idle'); draw(); }
    });

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: P.transmittedFraction(60) * 100, unit: '%', digits: 1,
          note: 'I = I₀ cos²θ with θ = 60°: cos 60° = 0.5, so I/I₀ = 0.25 = 25%. Your simulated meter at 60° may read a percent or so off — real polarizers and meters are like that too.'
        };
      }
    });
    quiz();
    window.addEventListener('pagehide', function () { if (loop) loop.stop(); });
    window.addEventListener('resize', function () { draw(); drawChart(); });
    refreshTables();
    draw();
  });

  function restart() {
    if (loop) loop.stop();
    S.theta = 0; S.data = []; S.dwell = 0; S.running = false;
    refreshTables();
  }

  function recordReading(theta) {
    var exact = P.transmittedFraction(theta);
    var noisy = Math.max(0, Math.min(1, exact + (Math.random() - 0.5) * 0.04));   // ±2% reading noise
    var t = Math.round(theta);
    for (var i = 0; i < S.data.length; i++) {
      if (S.data[i].theta === t) { S.data[i].frac = noisy; return; }
    }
    S.data.push({ theta: t, frac: noisy });
    S.data.sort(function (a, b) { return a.theta - b.theta; });
  }

  function refreshTables() {
    if (G['data-body']) {
      G['data-body'].innerHTML = S.data.map(function (r) {
        var exact = P.transmittedFraction(r.theta);
        var isCk = CHECKPOINTS.indexOf(r.theta) >= 0;
        var cur = Math.abs(r.theta - S.theta) < 1e-9;
        return '<tr' + (cur ? ' style="background:rgba(255,107,80,.08)"' : '') + '>' +
          '<td class="txt">' + r.theta + '°' + (isCk ? ' ●' : '') + '</td>' +
          '<td>' + U.fmt(r.frac * 100, 1) + '</td>' +
          '<td>' + U.fmt(exact * 100, 1) + '</td>' +
          '<td>' + (r.frac * 100 - exact * 100 >= 0 ? '+' : '') + U.fmt((r.frac - exact) * 100, 1) + '</td></tr>';
      }).join('');
    }
    if (G['ckpt-body']) {
      G['ckpt-body'].innerHTML = CHECKPOINTS.map(function (ck) {
        var hit = null;
        S.data.forEach(function (r) { if (r.theta === ck) hit = r; });
        return '<tr><td class="txt">' + ck + '°</td>' +
          '<td>' + (hit ? U.fmt(hit.frac * 100, 1) : '—') + '</td>' +
          '<td>' + U.fmt(P.transmittedFraction(ck) * 100, 1) + '</td></tr>';
      }).join('');
    }
    if (G['m-theta']) {
      var th = Math.min(S.theta, 180);
      G['m-theta'].innerHTML = U.fmt(th, 0) + ' <span class="unit">°</span>';
      G['m-read'].innerHTML = U.fmt(P.transmittedFraction(th) * 100, 1) + ' <span class="unit">% (law)</span>';
      G['m-n'].innerHTML = String(S.data.length);
      var fit = P.fitResult(S.data);
      G['m-fit'].innerHTML = S.data.length >= 3
        ? U.fmt(fit.rms * 100, 1) + ' <span class="unit">% rms · ' + fit.verdict + '</span>'
        : 'need more readings';
    }
    drawChart();
  }

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var th = Math.min(S.theta, 180);
    var frac = P.transmittedFraction(th);

    /* ---------- analyzer dial (protractor 0..180 deg from the polarizer axis) ---------- */
    var dcx = W * 0.5, dcy = H * 0.56, R = Math.min(W * 0.34, H * 0.40);
    ctx.strokeStyle = C.axis; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(dcx, dcy, R, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    // ticks
    ctx.font = '10px ui-monospace, monospace';
    for (var d = 0; d <= 180; d += 15) {
      var a = d * Math.PI / 180;
      var c = Math.cos(a), s = Math.sin(a);
      var major = d % 45 === 0;
      ctx.strokeStyle = major ? C.soft : C.gray; ctx.lineWidth = major ? 1.6 : 1;
      ctx.beginPath();
      ctx.moveTo(dcx + s * R, dcy - c * R);
      ctx.lineTo(dcx + s * (R - (major ? 10 : 5)), dcy - c * (R - (major ? 10 : 5)));
      ctx.stroke();
      if (major) {
        ctx.fillStyle = C.soft; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(d + '°', dcx + s * (R + 16), dcy - c * (R + 16));
        ctx.textBaseline = 'alphabetic';
      }
    }
    // polarizer axis reference (vertical)
    ctx.strokeStyle = 'rgba(23,39,71,.5)'; ctx.lineWidth = 1.2; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(dcx, dcy - R - 6); ctx.lineTo(dcx, dcy + R + 6); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = C.soft; ctx.font = '10.5px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('polarizer axis (θ = 0°)', dcx, dcy - R - 30);

    // analyzer transmission axis
    var aa = th * Math.PI / 180;
    var ax = Math.sin(aa), ay = -Math.cos(aa);
    ctx.strokeStyle = C.coral; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(dcx - ax * R, dcy - ay * R); ctx.lineTo(dcx + ax * R, dcy - ay * R); ctx.stroke();
    // analyzer sheet: short bar through the centre perpendicular to the beam (drawn as the rotated plate)
    ctx.strokeStyle = 'rgba(91,142,239,.5)'; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(dcx + Math.cos(aa) * 26, dcy + Math.sin(aa) * 26);
    ctx.lineTo(dcx - Math.cos(aa) * 26, dcy - Math.sin(aa) * 26);
    ctx.stroke();

    // theta arc
    ctx.strokeStyle = C.mint; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(dcx, dcy, R * 0.4, -Math.PI / 2, -Math.PI / 2 + aa); ctx.stroke();
    ctx.fillStyle = C.mint; ctx.font = '600 12px ui-monospace, monospace';
    var midA = aa / 2;
    ctx.fillText('θ = ' + U.fmt(th, 0) + '°', dcx + Math.sin(midA) * R * 0.52, dcy - Math.cos(midA) * R * 0.52);

    // dwell progress ring while resting at an angle
    if (S.running && S.dwell > 0) {
      ctx.strokeStyle = 'rgba(255,107,80,.65)'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(dcx, dcy, R * 0.24, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * Math.min(1, S.dwell / DWELL));
      ctx.stroke();
    }

    // input (polarized, vertical) and output (at theta) field vectors
    ctx.strokeStyle = 'rgba(23,39,71,.75)'; ctx.lineWidth = 2;
    [[-1, 0], [1, 0]].forEach(function (sd) {
      var bx = dcx + sd[0] * (R + 42);
      ctx.beginPath(); ctx.moveTo(bx, dcy - 20); ctx.lineTo(bx, dcy + 20); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx, dcy - 20); ctx.lineTo(bx - 4, dcy - 13); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx, dcy - 20); ctx.lineTo(bx + 4, dcy - 13); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx, dcy + 20); ctx.lineTo(bx - 4, dcy + 13); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx, dcy + 20); ctx.lineTo(bx + 4, dcy + 13); ctx.stroke();
    });
    ctx.fillStyle = C.soft; ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('polarized in', dcx - (R + 42), dcy + 36);
    // output vector at angle theta, amplitude |cos|
    var ox = dcx + (R + 42), oy = dcy;
    var amp = Math.abs(Math.cos(aa));
    var half = 20 * amp;
    ctx.strokeStyle = C.coralDeep; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(ox - Math.sin(aa) * half, oy + Math.cos(aa) * half);
    ctx.lineTo(ox + Math.sin(aa) * half, oy - Math.cos(aa) * half);
    ctx.stroke();
    ctx.fillStyle = C.coralDeep;
    ctx.fillText('transmitted', ox, dcy + 36);

    /* ---------- intensity bar ---------- */
    var bx0 = 60, bx1 = W - 60, by = Math.round(H * 0.90), bh = 20;
    ctx.strokeStyle = C.gray; ctx.lineWidth = 1.4;
    ctx.strokeRect(bx0, by, bx1 - bx0, bh);
    ctx.fillStyle = C.coral;
    ctx.fillRect(bx0 + 1.5, by + 1.5, (bx1 - bx0 - 3) * frac, bh - 3);
    [0, 0.25, 0.5, 0.75, 1].forEach(function (v) {
      var tx = bx0 + (bx1 - bx0) * v;
      ctx.strokeStyle = C.gray; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(tx, by + bh); ctx.lineTo(tx, by + bh + 5); ctx.stroke();
      ctx.fillStyle = C.soft; ctx.font = '9.5px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(Math.round(v * 100)), tx, by + bh + 16);
    });
    // measured reading marker at the current angle, if one exists
    var hit = null;
    S.data.forEach(function (r) { if (r.theta === Math.round(th)) hit = r; });
    if (hit) {
      var mx = bx0 + (bx1 - bx0) * hit.frac;
      ctx.fillStyle = C.ink;
      ctx.beginPath(); ctx.arc(mx, by + bh / 2, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = C.ink; ctx.font = '700 13px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('I / I₀ = ' + U.fmt(frac * 100, 1) + '%' + (hit ? ' · meter reads ' + U.fmt(hit.frac * 100, 1) + '%' : ''),
      (bx0 + bx1) / 2, by - 8);

    if (G['sim-badge']) {
      G['sim-badge'].textContent = (S.running ? 'Stepping ' + S.step + '° per reading' : (S.data.length ? 'Paused at ' + U.fmt(th, 0) + '°' : 'Ready')) +
        ' · θ = ' + U.fmt(th, 0) + '° · I/I₀ = ' + U.fmt(frac * 100, 1) + '% · ' + S.data.length + ' readings';
    }
  }

  /* ---------- the I-theta chart with cos^2 overlay (custom, dot support) ---------- */
  function drawChart() {
    var cv = G['graph-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var pl = 46, pr = 12, pt = 14, pb = 36;
    var X = function (d) { return pl + d / 180 * (W - pl - pr); };
    var Y = function (v) { return pt + (1 - v) * (H - pt - pb); };

    ctx.font = '10px ui-monospace, monospace';
    ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
    ctx.fillStyle = C.soft; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (var d = 0; d <= 180; d += 30) {
      ctx.beginPath(); ctx.moveTo(X(d), pt); ctx.lineTo(X(d), H - pb); ctx.stroke();
      ctx.fillText(d + '°', X(d), H - pb + 6);
    }
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    [0, 25, 50, 75, 100].forEach(function (v) {
      ctx.beginPath(); ctx.moveTo(pl, Y(v / 100)); ctx.lineTo(W - pr, Y(v / 100)); ctx.stroke();
      ctx.fillText(String(v), pl - 5, Y(v / 100));
    });
    ctx.textBaseline = 'alphabetic';
    ctx.strokeStyle = C.axis; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(pl, pt); ctx.lineTo(pl, H - pb); ctx.lineTo(W - pr, H - pb); ctx.stroke();
    ctx.fillStyle = C.soft; ctx.font = '600 11px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Analyzer angle θ (°)', pl + (W - pl - pr) / 2, H - 4);
    ctx.save();
    ctx.translate(12, pt + (H - pt - pb) / 2); ctx.rotate(-Math.PI / 2);
    ctx.textBaseline = 'top';
    ctx.fillText('I / I₀ (%)', 0, 0);
    ctx.restore();

    // cos^2 overlay
    ctx.strokeStyle = C.blue; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]);
    ctx.beginPath();
    for (var i = 0; i <= 180; i += 2) {
      var px = X(i), py = Y(P.transmittedFraction(i));
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // measured data points
    S.data.forEach(function (r) {
      ctx.fillStyle = C.coral;
      ctx.beginPath(); ctx.arc(X(r.theta), Y(r.frac), 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.4; ctx.stroke();
    });

    // legend
    ctx.font = '11.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = C.blue; ctx.fillRect(pl + 10, pt + 8, 14, 3.5);
    ctx.fillStyle = C.soft; ctx.fillText('cos²θ law', pl + 30, pt + 10);
    ctx.fillStyle = C.coral; ctx.beginPath(); ctx.arc(pl + 100, pt + 10, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.soft; ctx.fillText('your readings', pl + 112, pt + 10);
    ctx.textBaseline = 'alphabetic';
  }

  function quiz() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Malus’s law — check your understanding',
      questions: [
        {
          q: 'Polarized light meets an analyzer at 60°. The fraction transmitted is',
          options: ['60%', '50%', '25%', '13%'],
          answer: 2,
          explain: 'I/I₀ = cos²60° = (0.5)² = 0.25 = 25%. The amplitude projects by cos 60° = 0.5 and intensity squares it — the checkpoint your meter reads at 60°.'
        },
        {
          q: 'Your data table reads 48% at 45°. The most likely explanation is',
          options: ['Malus’s law is wrong at 45°', 'experimental error or non-ideal polarizers — the prediction is 50%', 'the angle should be doubled before using the law', 'the light was unpolarized'],
          answer: 1,
          explain: 'cos²45° = 0.500 exactly; a 48% reading is a 2% deviation, entirely typical of real polarizer absorption and meter noise — exactly the size of noise this lab’s meter adds. The law survives; the equipment apologizes.'
        },
        {
          q: 'An analyzer is rotated from θ = 80° to θ = 85°. The transmitted intensity',
          options: ['changes very little', 'falls by roughly a factor of three or more', 'doubles', 'increases'],
          answer: 1,
          explain: 'cos²80° = 0.030, cos²85° = 0.0076 — a drop by a factor of about four. Near extinction every degree matters; this steepness is precisely what makes polarization measurements sensitive.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }
})(window.NERDLYY = window.NERDLYY || {});
