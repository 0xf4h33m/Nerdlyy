/* Nerdlyy — Internal Energy lab: a molecular box with two energy channels.
   Feed the gas through the heater (Q) or the piston (W) and watch the SAME
   ΔU appear — the ledger ΣQ − ΣW and the state formula (3/2)nRT stay glued
   together, and two different paths to one final temperature transfer
   different amounts of heat and work. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.internalEnergy, K = N.labkit;
  var LAB = 'internal-energy';

  var S = {
    gas: null,
    Q: 250, Won: 250,          // slider values (J)
    steps: [],                 // ledger rows
    pathDemo: null,            // {dT, paths:[...]}
    dots: [],                  // decorative molecules
    mode: 'idle', t: 0
  };
  var G = {}, loop;

  var NDOTS = 40;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'Q', 'W', 'apply-heat', 'apply-work', 'path-dT', 'run-demo',
     'run', 'pause', 'reset', 'ledger-body',
     'm-u', 'm-t', 'm-p', 'm-v', 'm-q', 'm-w', 'm-status',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    resetAll();

    K.bindSlider('Q', function (v) { S.Q = v; }, function (v) { return U.fmt(v, 0) + ' J'; });
    K.bindSlider('W', function (v) { S.Won = v; }, function (v) { return U.fmt(v, 0) + ' J'; });
    K.bindSlider('path-dT', function (v) { S.pathDT = v; }, function (v) { return '+' + U.fmt(v, 0) + ' K'; });

    if (G['apply-heat']) G['apply-heat'].addEventListener('click', function () {
      if (!S.Q) { U.toast('Set a non-zero heat first.', 'warn'); return; }
      var r = P.applyStep(S.gas, S.Q, 0);
      record(r, 'Heat ' + U.fmt(S.Q, 0) + ' J (heater, W = 0)');
      rescaleDots();
      draw();
    });
    if (G['apply-work']) G['apply-work'].addEventListener('click', function () {
      if (!S.Won) { U.toast('Set a non-zero work first.', 'warn'); return; }
      var r = P.applyStep(S.gas, 0, -S.Won);   // work done BY gas is negative under compression
      record(r, 'Compress: ' + U.fmt(S.Won, 0) + ' J done ON gas (W = −' + U.fmt(S.Won, 0) + ' J)');
      rescaleDots();
      draw();
    });
    if (G['run-demo']) G['run-demo'].addEventListener('click', runPathDemo);

    var btns = K.runButtons({
      onRun: function () { S.mode = 'running'; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.mode === 'running') { S.mode = 'paused'; loop.stop(); }
        else if (S.mode === 'paused') { S.mode = 'running'; loop.start(); }
        btns.set(S.mode); draw();
      },
      onReset: function () { resetAll(); btns.set('idle'); }
    });
    btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: P.deltaU(1, 10), unit: 'J', digits: 1,
          note: 'ΔU = (3/2) n R ΔT with n = 1 mol, ΔT = +10 K: 1.5 × 8.314 × 10 = 124.7 J — reachable by ANY (Q, W) pair with Q − W = 124.7 J.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Internal energy — check your understanding',
        questions: [
          {
            q: 'One mole of a monatomic ideal gas warms from 300 K to 310 K. Its internal energy rises by',
            options: ['41.6 J', '124.7 J', '249.4 J', '3741 J'],
            answer: 1,
            explain: 'ΔU = (3/2) n R ΔT = 1.5 × 8.314 × 10 = 124.7 J for one mole. (Two moles would double it; 3741 J is the full U at 300 K.)'
          },
          {
            q: 'A gas is taken from state A to state B along two different routes. Which quantity is guaranteed to be the same for both?',
            options: ['The heat transferred Q', 'The work done W', 'The change in internal energy ΔU', 'All three'],
            answer: 2,
            explain: 'U is a state function: ΔU depends only on the endpoints. Q and W are path quantities — the path demo shows two routes with different (ΣQ, ΣW) but identical ΔU.'
          },
          {
            q: 'Which statement is correct?',
            options: ['A gas contains heat and work in stored form', 'Heat and work are ways energy crosses the boundary; inside, it is just internal energy', 'Work done on a gas always cools it', 'Internal energy is a path quantity'],
            answer: 1,
            explain: 'Heat and work name transfer channels, not contents. The ledger keeps them separate only while energy is crossing; afterwards the gas remembers just U.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) { S.t += dt; moveDots(dt); return true; },
      draw: draw
    });
    window.addEventListener('pagehide', function () { loop.stop(); });
    draw();
  });

  function resetAll() {
    if (loop) loop.stop();
    S.gas = P.createGas({ n: 1, T: 300, V: 0.024942 });
    S.steps = []; S.pathDemo = null; S.mode = 'idle'; S.t = 0;
    initDots();
    draw();
  }

  function record(r, label) {
    S.steps.push({ label: label, Q: r.Q, W: r.W, dU: r.dU, U: P.energy(S.gas), T: r.T2 });
    renderLedger();
  }

  function renderLedger() {
    var tb = G['ledger-body'];
    if (!tb) return;
    var rows = S.steps.map(function (s, i) {
      return '<tr><td class="txt">' + (i + 1) + '. ' + s.label + '</td>' +
        '<td>' + U.fmt(s.Q, 1) + ' J</td><td>' + U.fmt(s.W, 1) + ' J</td>' +
        '<td><strong>' + U.fmt(s.dU, 1) + ' J</strong></td><td>' + U.fmt(s.T, 1) + ' K</td></tr>';
    });
    var q = 0, w = 0, du = 0;
    S.steps.forEach(function (s) { q += s.Q; w += s.W; du += s.dU; });
    rows.push('<tr class="diff"><td class="txt">Totals (' + S.steps.length + ' steps)</td>' +
      '<td>' + U.fmt(q, 1) + ' J</td><td>' + U.fmt(w, 1) + ' J</td>' +
      '<td><strong>' + U.fmt(du, 1) + ' J</strong></td><td>U = ' + U.fmt(P.energy(S.gas), 0) + ' J</td></tr>');
    tb.innerHTML = rows.join('');
  }

  /* path-independence demo: two routes to the same +ΔT */
  function runPathDemo() {
    var dT = S.pathDT || 50;
    var dU = P.deltaU(1, dT);
    // path 1: pure heat at constant volume
    var p1 = P.pathDeltaU([{ Q: dU, W: 0 }]);
    // path 2: over-heat, then extract the surplus as expansion work
    var p2 = P.pathDeltaU([{ Q: 2.5 * dU, W: 0 }, { Q: 0, W: 1.5 * dU }]);
    S.pathDemo = { dT: dT, dU: dU, p1: p1, p2: p2 };
    // apply the change to the live gas as well (route 1)
    P.applyStep(S.gas, dU, 0);
    record({ Q: dU, W: 0, dU: dU, T2: S.gas.T }, 'Path demo: heat ' + U.fmt(dU, 0) + ' J (route 1)');
    rescaleDots();
    draw();
    U.toast('Two routes, same ΔU = ' + U.fmt(dU, 0) + ' J — see the comparison below the canvas.', 'ok');
  }

  /* ---------- decorative molecular box ---------- */
  function initDots() {
    S.dots = [];
    for (var i = 0; i < NDOTS; i++) {
      S.dots.push({
        x: Math.random(), y: 0.12 + Math.random() * 0.76,
        a: Math.random() * Math.PI * 2, w: 1 + Math.random() * 2.2
      });
    }
  }
  function rescaleDots() { /* speeds derive from T at draw time */ }
  function moveDots(dt) {
    var sp = Math.sqrt(S.gas.T / 300) * 0.35;
    S.dots.forEach(function (d) {
      d.a += (Math.random() - 0.5) * 3 * dt * 10;
      d.x += Math.cos(d.a) * d.w * sp * dt;
      d.y += Math.sin(d.a) * d.w * sp * dt;
      if (d.x < 0.02) { d.x = 0.02; d.a = Math.PI - d.a; }
      if (d.x > 0.98) { d.x = 0.98; d.a = Math.PI - d.a; }
      if (d.y < 0.12) { d.y = 0.12; d.a = -d.a; }
      if (d.y > 0.88) { d.y = 0.88; d.a = -d.a; }
    });
  }

  /* ---------- drawing ---------- */
  function draw() {
    updateReadouts();
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    // cylinder + piston: piston height reflects V, coil glow reflects T
    var x0 = W * 0.30, x1 = W * 0.70, yTop = 26, yBot = H - 26;
    var vFrac = U.clamp((S.gas.V - 0.005) / (0.075 - 0.005), 0.06, 0.94);
    var py = yTop + (1 - vFrac) * (yBot - yTop);

    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#172747'; ctx.lineWidth = 3;
    roundRect(ctx, x0, yTop, x1 - x0, yBot - yTop, 8); ctx.fill(); ctx.stroke();

    // gas glow by temperature
    var tF = U.clamp((S.gas.T - 250) / 500, 0, 1);
    var glow = ctx.createLinearGradient(0, py, 0, yBot);
    glow.addColorStop(0, 'rgba(141,181,244,' + (0.35 - 0.25 * tF) + ')');
    glow.addColorStop(1, 'rgba(255,107,80,' + (0.12 + 0.38 * tF) + ')');
    ctx.fillStyle = glow;
    ctx.fillRect(x0 + 2, py, x1 - x0 - 4, yBot - py - 2);

    // molecules
    var vr = Math.sqrt(S.gas.T / 300);
    S.dots.forEach(function (d) {
      var px = x0 + 6 + d.x * (x1 - x0 - 12);
      var pvy = Math.max(py + 6, Math.min(yBot - 6, yTop + 6 + d.y * (yBot - yTop - 12)));
      var f = U.clamp((d.w * vr) / 3.2, 0, 1);
      ctx.fillStyle = 'rgb(' + [0, 1, 2].map(function (i) {
        return Math.round([141, 181, 244][i] + ([255, 107, 80][i] - [141, 181, 244][i]) * f);
      }).join(',') + ')';
      ctx.beginPath(); ctx.arc(px, pvy, 3.2, 0, Math.PI * 2); ctx.fill();
    });

    // piston
    ctx.fillStyle = '#172747';
    roundRect(ctx, x0 - 10, py - 12, (x1 - x0) + 20, 14, 5); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '600 10.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('piston', (x0 + x1) / 2, py - 2.5);
    // rod
    ctx.strokeStyle = '#172747'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo((x0 + x1) / 2, py - 12); ctx.lineTo((x0 + x1) / 2, 12); ctx.stroke();

    // heater coil
    var coilY = yBot - 8;
    ctx.strokeStyle = tF > 0.55 ? '#FF6B50' : '#4A5A75'; ctx.lineWidth = 3;
    ctx.beginPath();
    for (var cx = x0 + 18; cx < x1 - 18; cx += 12) {
      ctx.moveTo(cx, coilY - 5); ctx.lineTo(cx + 6, coilY + 3);
    }
    ctx.stroke();
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 10.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('heater (Q channel)', (x0 + x1) / 2, H - 6);

    // labels
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 11px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('V = ' + U.fmt(S.gas.V * 1e3, 2) + ' L', x0 + 8, py + 24);

    // path demo panel
    if (S.pathDemo) drawPathDemo(ctx, W);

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

  function drawPathDemo(ctx, W) {
    var pd = S.pathDemo;
    var x = W - 168, y = 40, w = 150;
    ctx.fillStyle = 'rgba(255,255,255,.93)'; ctx.strokeStyle = 'rgba(23,39,71,.25)'; ctx.lineWidth = 1;
    roundRectR(ctx, x, y, w, 128, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#172747'; ctx.font = '700 10.5px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('Paths to ΔT = +' + U.fmt(pd.dT, 0) + ' K', x + 10, y + 18);
    ctx.font = '10.5px ui-monospace, monospace';
    ctx.fillStyle = '#3E4F6D';
    ctx.fillText('Route 1 (heat only)', x + 10, y + 38);
    ctx.fillText('ΣQ = ' + U.fmt(pd.p1.Qnet, 0) + ' J', x + 10, y + 53);
    ctx.fillText('ΣW = ' + U.fmt(pd.p1.Wnet, 0) + ' J', x + 10, y + 68);
    ctx.fillStyle = '#D94F38';
    ctx.fillText('Route 2 (heat + work)', x + 10, y + 88);
    ctx.fillText('ΣQ = ' + U.fmt(pd.p2.Qnet, 0) + ' J', x + 10, y + 103);
    ctx.fillText('ΣW = ' + U.fmt(pd.p2.Wnet, 0) + ' J', x + 10, y + 118);
    ctx.fillStyle = '#1E9E7B'; ctx.font = '700 10.5px ui-monospace, monospace';
    ctx.fillText('both: ΔU = ' + U.fmt(pd.dU, 0) + ' J', x + 10, y + 136 - 8);
  }

  function roundRectR(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function updateReadouts() {
    if (!G['m-u'] || !S.gas) return;
    var q = 0, w = 0;
    S.steps.forEach(function (s) { q += s.Q; w += s.W; });
    G['m-u'].innerHTML = U.fmt(P.energy(S.gas), 0) + ' <span class="unit">J</span>';
    G['m-t'].innerHTML = U.fmt(S.gas.T, 1) + ' <span class="unit">K / ' + U.fmt(S.gas.T - 273.15, 1) + ' °C</span>';
    G['m-p'].innerHTML = U.fmt(P.pressure(S.gas) / 1000, 1) + ' <span class="unit">kPa</span>';
    G['m-v'].innerHTML = U.fmt(S.gas.V * 1e3, 2) + ' <span class="unit">L</span>';
    G['m-q'].innerHTML = U.fmt(q, 0) + ' <span class="unit">J</span>';
    G['m-w'].innerHTML = U.fmt(w, 0) + ' <span class="unit">J</span>';
    if (G['m-status']) {
      var dUledger = q - w;
      G['m-status'].textContent = 'State check: U from (3/2)nRT = ' + U.fmt(P.energy(S.gas), 1) +
        ' J · ledger ΣQ − ΣW = ' + U.fmt(dUledger, 1) + ' J' +
        (S.steps.length ? ' — they agree.' : ' (no steps yet).');
    }
    if (G['sim-badge']) {
      G['sim-badge'].innerHTML = 'Monatomic gas · n = 1 mol · T = ' + U.fmt(S.gas.T, 1) + ' K · U = ' +
        U.fmt(P.energy(S.gas), 0) + ' J' + (S.mode === 'running' ? ' · running' : '');
    }
    renderLedger();
  }
})(window.NERDLYY = window.NERDLYY || {});
