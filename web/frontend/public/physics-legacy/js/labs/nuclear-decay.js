/* Nerdlyy — Radioactive Decay Simulator / Half-Life Lab. ONE engine, TWO
   pages: nuclear-decay.html (mode 'decay') focuses on the statistics of
   random per-nucleus decay; half-life.html (mode 'halflife') adds the
   curve-ruler measurement of t½, the half-life ladder, and C-14 dating.
   Each page sets window.LAB_CONFIG = { mode: '...' } before this loads. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.nuclearDecay, K = N.labkit;
  var MODE = (window.LAB_CONFIG && window.LAB_CONFIG.mode) || 'decay';
  var LAB = MODE === 'halflife' ? 'half-life' : 'nuclear-decay';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var INTERVAL = 0.5;            /* real seconds per simulated interval */
  var RAD = {
    alpha: { label: '\u03b1', color: '#FF6B50', eq: '\u03b1 decay: X \u2192 Y + \u2074He (2p + 2n leave)' },
    beta: { label: '\u03b2\u207b', color: '#5B8DEF', eq: '\u03b2\u207b decay: n \u2192 p + e\u207b + \u1d48\u03bd' },
    gamma: { label: '\u03b3', color: '#1E9E7B', eq: '\u03b3 emission: X* \u2192 X + \u03b3 (energy only, Z and N unchanged)' }
  };

  var S = { lambda: 0.1, N0: 400, radiation: 'beta', sim: null, running: false, acc: 0, tMax: 35, ruler: 0, dating: 0.25 };
  var G = {}, loop;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'curve-canvas', 'lam-val', 'N0sel', 'rad-row', 'run', 'pause', 'reset',
     'm-n', 'm-decayed', 'm-a', 'm-at', 'm-t', 'm-t12', 'ladder', 'ruler-row', 'ruler-val',
     'm-rt', 'm-rf', 'dating', 'dating-val', 'dating-n', 'dating-age',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    rebuild();

    K.bindSlider('lam', function (v) { S.lambda = v; rebuild(); }, function (v) { return U.fmt(v, 2) + ' /s'; });
    if (G['N0sel']) G['N0sel'].addEventListener('change', function () {
      S.N0 = parseInt(G['N0sel'].value, 10) || 400;
      rebuild();
    });
    if (G['rad-row']) {
      Array.prototype.forEach.call(G['rad-row'].querySelectorAll('button'), function (b) {
        b.addEventListener('click', function () {
          S.radiation = b.getAttribute('data-rad');
          setRadButtons();
          draw();
        });
      });
    }
    setRadButtons();

    if (G['ruler-row']) K.bindSlider('ruler', function (v) { S.ruler = v; drawCurve(); drawRulerReadout(); }, function (v) { return U.fmt(v, 1) + ' s'; });
    if (G['dating']) K.bindSlider('dating', function (v) { S.dating = v; updateDating(); }, function (v) { return 'N/N\u2080 = ' + U.fmt(v, 3); });
    updateDating();

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        S.acc += dt;
        while (S.acc >= INTERVAL) {
          S.acc -= INTERVAL;
          if (S.sim.N > 0 && S.sim.t < S.tMax) P.stepInterval(S.sim);
        }
        updateLadder();
        return S.sim.N > 0 && S.sim.t < S.tMax;
      },
      draw: draw,
      onDone: function () { S.running = false; btns.set('done'); draw(); }
    });

    var btns = K.runButtons({
      onRun: function () { S.running = true; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else { S.running = true; loop.start(); }
        btns.set(S.running ? 'running' : 'paused'); draw();
      },
      onReset: function () { rebuild(); btns.set('idle'); }
    });
    btns.set('idle');

    K.completeButton(LAB);
    if (MODE === 'decay') {
      K.prediction({
        inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
        compute: function () {
          var n10 = P.remaining(S.N0, S.lambda, 10);
          return {
            actual: n10, unit: 'nuclei', digits: 0,
            note: 'N = N\u2080e^(\u2212\u03bbt) = ' + S.N0 + ' \u00d7 e^(\u2212' + U.fmt(S.lambda, 2) + ' \u00d7 10) = ' + S.N0 +
              ' \u00d7 ' + U.fmt(Math.exp(-S.lambda * 10), 3) + ' = ' + U.fmt(n10, 1) + ' nuclei. The smooth law is the average of many random runs \u2014 any single run jitters around it.'
          };
        }
      });
    } else {
      K.prediction({
        inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
        compute: function () {
          var age = P.ageFromFraction(5730, S.dating);
          return {
            actual: age, unit: 'years', digits: 0,
            note: 'N/N\u2080 = ' + U.fmt(S.dating, 3) + ' = (1/2)^' + U.fmt(P.halfLivesIn(S.dating), 2) +
              ' \u2014 that is ' + U.fmt(P.halfLivesIn(S.dating), 1) + ' half-lives. t = (t\u00bd/ln2)\u00b7ln(N\u2080/N) = (5730 y/0.693) \u00d7 ln(1/' + U.fmt(S.dating, 3) + ') = ' +
              U.fmt(age, 0) + ' years.'
          };
        }
      });
    }

    if (G['quiz-box']) renderQuiz();

    window.addEventListener('pagehide', function () { loop.stop(); });
    window.addEventListener('resize', draw);
    draw();
  });

  function rebuild() {
    var wasRunning = !!(loop && loop.isRunning());
    if (loop) loop.stop();
    lastLadder = '';
    S.tMax = Math.max(15, Math.min(60, Math.ceil(5 * P.halfLife(S.lambda))));
    S.sim = P.createSim({ N0: S.N0, lambda: S.lambda, dt: 1, seed: (Math.random() * 1e9) | 0 });
    S.ruler = 0; S.acc = 0;
    var rl = document.getElementById('ruler');
    if (rl) { rl.max = String(S.tMax); rl.value = '0'; if (G['ruler-val']) G['ruler-val'].textContent = '0.0 s'; }
    S.running = wasRunning;
    if (wasRunning) loop.start();
    updateLadder();
    updateReadouts();
    draw();
  }

  function setRadButtons() {
    if (!G['rad-row']) return;
    Array.prototype.forEach.call(G['rad-row'].querySelectorAll('button'), function (b) {
      var on = b.getAttribute('data-rad') === S.radiation;
      b.className = 'btn ' + (on ? 'btn-ink' : 'btn-ghost') + ' btn-sm';
    });
  }

  function updateReadouts() {
    var sim = S.sim;
    if (!sim || !G['m-n']) return;
    G['m-n'].innerHTML = sim.N + ' <span class="unit">of ' + sim.N0 + '</span>';
    G['m-decayed'].innerHTML = sim.decayedTotal + ' <span class="unit">decayed</span>';
    G['m-a'].innerHTML = U.fmt(sim.lastDecays / sim.dt, 0) + ' <span class="unit">Bq (counted)</span>';
    G['m-at'].innerHTML = U.fmt(P.activity(S.lambda, sim.N), 1) + ' <span class="unit">Bq = \u03bbN</span>';
    G['m-t'].innerHTML = U.fmt(sim.t, 0) + ' <span class="unit">s</span>';
    G['m-t12'].innerHTML = U.fmt(P.halfLife(S.lambda), 2) + ' <span class="unit">s</span>';
    drawRulerReadout();
  }

  function drawRulerReadout() {
    if (!G['m-rt'] || !S.sim) return;
    var f = P.fraction(S.lambda, S.ruler);
    G['m-rt'].innerHTML = U.fmt(S.ruler, 1) + ' <span class="unit">s</span>';
    G['m-rf'].innerHTML = U.fmt(f, 3) + ' <span class="unit">(' + U.fmt(P.remaining(S.sim.N0, S.lambda, S.ruler), 0) + ' nuclei)</span>';
  }

  var lastLadder = '';
  function updateLadder() {
    if (!G['ladder'] || !S.sim) return;
    var cr = P.halfLifeCrossings(S.sim, 5);
    var t12 = P.halfLife(S.lambda);
    var html = cr.map(function (c) {
      var done = c.t != null;
      return '<span class="badge ' + (done ? 'badge-ok' : 'badge-dim') + '">' +
        '1/' + Math.pow(2, c.n) +
        ' \u00b7 t = ' + (done ? U.fmt(c.t, 0) + ' s' : '\u2014') +
        ' (theory ' + U.fmt(t12 * c.n, 1) + ' s)</span>';
    }).join(' ');
    if (html !== lastLadder) { lastLadder = html; G['ladder'].innerHTML = html; }
  }

  function updateDating() {
    if (!G['dating-n'] || !S.dating) return;
    var n = P.halfLivesIn(S.dating);
    G['dating-n'].innerHTML = U.fmt(n, 2) + ' <span class="unit">half-lives</span>';
    G['dating-age'].innerHTML = U.fmt(P.ageFromFraction(5730, S.dating), 0) + ' <span class="unit">years</span>';
  }

  /* ---------------- drawing ---------------- */

  function draw() {
    drawGrid();
    drawCurve();
    updateReadouts();
    if (G['sim-badge']) {
      var sim = S.sim, r = RAD[S.radiation];
      G['sim-badge'].innerHTML = 't = ' + U.fmt(sim.t, 0) + ' s \u00b7 N = ' + sim.N + ' \u00b7 A = ' +
        U.fmt(P.activity(S.lambda, sim.N), 1) + ' Bq \u00b7 ' + r.label + ' \u00b7 ' + (S.running ? 'running' : sim.N === 0 ? 'all decayed' : 'paused');
    }
  }

  function drawGrid() {
    var cv = G['sim-canvas'];
    if (!cv || !S.sim) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var sim = S.sim;
    var g = Math.ceil(Math.sqrt(sim.N0));
    var pad = 14;
    var cell = Math.min((W - 2 * pad) / g, (H - 2 * pad - 26) / g);
    var gw = cell * g, gh = cell * g;
    var x0 = (W - gw) / 2, y0 = (H - gh) / 2 + 10;
    var r = Math.max(1.6, cell * 0.3);

    /* faint grid frame */
    ctx.strokeStyle = 'rgba(23,39,71,.18)'; ctx.lineWidth = 1;
    ctx.strokeRect(x0 - 4, y0 - 4, gw + 8, gh + 8);

    var i, gx, gy;
    for (i = 0; i < sim.N0; i++) {
      gx = x0 + (i % g) * cell + cell / 2;
      gy = y0 + Math.floor(i / g) * cell + cell / 2;
      if (sim.alive[i]) {
        ctx.fillStyle = '#172747';
        ctx.beginPath(); ctx.arc(gx, gy, r, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.strokeStyle = '#DDD6C8'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(gx, gy, r * 0.8, 0, Math.PI * 2); ctx.stroke();
      }
    }

    /* emitted radiation symbols flying out */
    var rad = RAD[S.radiation];
    sim.flash.forEach(function (fl) {
      var age = (sim.t - fl.born) / (2.5 * sim.dt);          /* 0..1 */
      var cx = x0 + (fl.i % g) * cell + cell / 2;
      var cy = y0 + Math.floor(fl.i / g) * cell + cell / 2;
      var d = 6 + age * 46;
      var px = cx + Math.cos(fl.angle) * d, py = cy + Math.sin(fl.angle) * d;
      ctx.globalAlpha = Math.max(0, 1 - age);
      if (S.radiation === 'alpha') {
        ctx.fillStyle = rad.color;
        ctx.beginPath(); ctx.arc(px - 3, py, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(px + 3, py, 3.2, 0, Math.PI * 2); ctx.fill();
      } else if (S.radiation === 'beta') {
        ctx.strokeStyle = rad.color; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(fl.angle) * 4, cy + Math.sin(fl.angle) * 4);
        ctx.lineTo(px, py); ctx.stroke();
        ctx.fillStyle = rad.color;
        ctx.beginPath(); ctx.arc(px, py, 2.6, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.strokeStyle = rad.color; ctx.lineWidth = 2;
        ctx.beginPath();
        for (var s = 0; s <= 12; s++) {
          var dd = 6 + s / 12 * d;
          var wig = Math.sin(s * 1.25) * 3 * (1 - s / 14);
          var sx = cx + Math.cos(fl.angle) * dd - Math.sin(fl.angle) * wig;
          var sy = cy + Math.sin(fl.angle) * dd + Math.cos(fl.angle) * wig;
          if (s === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    });

    /* legend */
    ctx.font = '11px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillStyle = '#172747';
    ctx.fillText('undecayed', x0 + 2, y0 - 12);
    ctx.beginPath(); ctx.arc(x0 + 68, y0 - 16, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#DDD6C8'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(x0 + 108, y0 - 16, 3, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#3E4F6D';
    ctx.fillText('decayed', x0 + 116, y0 - 12);
    ctx.textAlign = 'right';
    ctx.fillStyle = rad.color; ctx.font = '600 11px Segoe UI, sans-serif';
    ctx.fillText(rad.label + ' emitted', W - pad - 2, y0 - 12);
    ctx.fillStyle = '#3E4F6D'; ctx.font = '10.5px Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(RAD[S.radiation].eq, x0, y0 + gh + 20);
  }

  function drawCurve() {
    var cv = G['curve-canvas'];
    if (!cv || !S.sim) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var sim = S.sim;

    var padL = 46, padB = 34, padT = 14, padR = 14;
    var pw = W - padL - padR, ph = H - padT - padB;
    var tMax = Math.max(S.tMax, sim.t, 2);
    function X(t) { return padL + t / tMax * pw; }
    function Y(n) { return padT + ph - n / sim.N0 * ph; }

    /* axes + grid */
    ctx.font = '10.5px ui-monospace, monospace'; ctx.fillStyle = '#4A5A75';
    ctx.strokeStyle = 'rgba(23,39,71,.09)'; ctx.lineWidth = 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    var stepT = niceStep(tMax);
    for (var t = 0; t <= tMax + 1e-9; t += stepT) {
      ctx.beginPath(); ctx.moveTo(X(t), padT); ctx.lineTo(X(t), padT + ph); ctx.stroke();
      ctx.fillText(U.fmt(t, 0), X(t), padT + ph + 7);
    }
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    [0, 0.5, 1].forEach(function (f) {
      var y = Y(f * sim.N0);
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + pw, y); ctx.stroke();
      ctx.fillText(U.fmt(f * sim.N0, 0), padL - 6, y);
    });
    ctx.strokeStyle = '#4A5A75'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + ph); ctx.lineTo(padL + pw, padT + ph); ctx.stroke();
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 10.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('time t (s)', padL + pw / 2, H - 4);
    ctx.save(); ctx.translate(11, padT + ph / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText('undecayed nuclei N', 0, 0); ctx.restore();

    /* smooth law N = N0 e^(-lambda t) */
    var th = P.theoryCurve(sim.N0, S.lambda, tMax, 140);
    ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2.2;
    ctx.beginPath();
    th.forEach(function (p, i) {
      if (i === 0) ctx.moveTo(X(p.t), Y(p.N)); else ctx.lineTo(X(p.t), Y(p.N));
    });
    ctx.stroke();
    ctx.fillStyle = '#D94F38'; ctx.font = '600 10.5px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('N = N\u2080e^(\u2212\u03bbt)', padL + 8, Y(0.82 * sim.N0));

    /* the stochastic record */
    ctx.strokeStyle = '#172747'; ctx.lineWidth = 1.8;
    ctx.beginPath();
    sim.history.forEach(function (h, i) {
      if (i === 0) ctx.moveTo(X(h.t), Y(h.N)); else ctx.lineTo(X(h.t), Y(h.N));
    });
    ctx.stroke();
    if (sim.history.length) {
      var last = sim.history[sim.history.length - 1];
      ctx.fillStyle = '#172747';
      ctx.beginPath(); ctx.arc(X(last.t), Y(last.N), 4, 0, Math.PI * 2); ctx.fill();
    }

    /* half-life markers (half-life mode) */
    if (MODE === 'halflife') {
      var t12 = P.halfLife(S.lambda);
      ctx.setLineDash([4, 4]); ctx.lineWidth = 1.4;
      for (var n = 1; n <= 5; n++) {
        var tm = t12 * n;
        if (tm > tMax) break;
        ctx.strokeStyle = 'rgba(30,158,123,.7)';
        ctx.beginPath(); ctx.moveTo(X(tm), padT); ctx.lineTo(X(tm), padT + ph); ctx.stroke();
        ctx.fillStyle = '#1E9E7B'; ctx.font = '600 10px ui-monospace, monospace'; ctx.textAlign = 'center';
        ctx.fillText('1/' + Math.pow(2, n), X(tm), Y(sim.N0 / Math.pow(2, n)) - 7);
      }
      ctx.setLineDash([]);
    }

    /* ruler (half-life mode): draggable vertical measure line */
    if (MODE === 'halflife' && G['ruler-row']) {
      var rx = X(Math.min(S.ruler, tMax));
      ctx.strokeStyle = '#B07E00'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(rx, padT - 4); ctx.lineTo(rx, padT + ph); ctx.stroke();
      var ry = Y(P.remaining(sim.N0, S.lambda, S.ruler));
      ctx.fillStyle = '#B07E00';
      ctx.beginPath(); ctx.arc(rx, ry, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#172747'; ctx.font = '600 10.5px ui-monospace, monospace';
      ctx.textAlign = rx > padL + pw * 0.7 ? 'right' : 'left';
      ctx.fillText('t = ' + U.fmt(S.ruler, 1) + ' s \u00b7 N/N\u2080 = ' + U.fmt(P.fraction(S.lambda, S.ruler), 3), rx + (rx > padL + pw * 0.7 ? -8 : 8), ry - 10);
    }
  }

  function niceStep(range) {
    var raw = range / 6;
    var pow = Math.pow(10, Math.floor(Math.log10(raw)));
    var m = raw / pow;
    return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * pow;
  }

  /* ---------------- quiz ---------------- */

  function renderQuiz() {
    if (MODE === 'decay') {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Radioactive decay — check your understanding',
        questions: [
          {
            q: 'A nucleus that has not yet decayed',
            options: ['gets more likely to decay as it ages', 'decays at a fixed probability per unit time, regardless of age', 'will decay at a predictable, predetermined instant', 'stops decaying once its neighbours have decayed'],
            answer: 1,
            explain: 'Radioactive decay is memoryless: every surviving nucleus carries the same decay constant \u03bb, so the per-interval chance p = 1 \u2212 e^(\u2212\u03bb\u0394t) never changes. Only the population average is predictable \u2014 which is why 400 random nuclei trace the smooth exponential so faithfully.'
          },
          {
            q: 'With \u03bb = 0.1 /s, the fraction of nuclei remaining after 10 s is',
            options: ['exactly zero \u2014 everything is gone after 10 half-lives', 'e^(\u22121) \u2248 0.368 (37%)', '0.1 \u00d7 10 = 1.0 (100%)', '0.5, because 10 s is close to one half-life'],
            answer: 1,
            explain: 'N/N\u2080 = e^(\u2212\u03bbt) = e^(\u22120.1\u00d710) = e^(\u22121) \u2248 0.368. Exponentials never reach zero \u2014 after each second 9.5% of the survivors decay, an ever-shrinking pool.'
          },
          {
            q: 'As a sample ages, its activity A = \u03bbN falls because',
            options: ['each nucleus becomes less likely to decay', 'there are fewer undecayed nuclei left to decay', 'the radiation is absorbed by the decayed nuclei', '\u03bb itself slowly decreases with time'],
            answer: 1,
            explain: '\u03bb is a property of the nuclide and never changes; what shrinks is N. Since A = \u03bbN, the counting rate falls in lock-step with the population \u2014 watch both readouts fall together in the simulator.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    } else {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Half-life — check your understanding',
        questions: [
          {
            q: 'After 3 half-lives, the fraction of a radioactive sample remaining is',
            options: ['1/3', '1/6', '1/8 (12.5%)', 'zero'],
            answer: 2,
            explain: 'Each half-life halves what is left: 1/2 \u00d7 1/2 \u00d7 1/2 = 1/8 = 0.125 = 12.5%. The ladder in the lab shows the same (1/2)\u207f rule measured straight off the stochastic run.'
          },
          {
            q: 'An archaeological bone contains carbon-14 at 1/32 of the level in living tissue. Its age is about',
            options: ['5730 years', '11 460 years', '28 650 years', '183 360 years'],
            answer: 2,
            explain: '1/32 = (1/2)\u2075, so five half-lives have passed: 5 \u00d7 5730 y = 28 650 y. Equivalently t = (5730/ln2)\u00b7ln(32) \u2014 the dating workbench does it either way.'
          },
          {
            q: 'A hospital wants a tracer for a diagnostic scan. The best half-life is',
            options: ['a few hours \u2014 long enough to image, short enough to clear', 'billions of years, like uranium', 'about 5730 years, like carbon-14', 'half-life is irrelevant for medical use'],
            answer: 0,
            explain: 'Technetium-99m (t\u00bd = 6 h) is the workhorse of imaging: it lasts long enough to make the picture and is gone within a day or two. Therapy isotopes such as I-131 (8 d) stay long enough to deliver a radiation dose to the thyroid. Carbon-14\u2019s 5730 y would give the patient a lifelong dose for no diagnostic benefit.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
