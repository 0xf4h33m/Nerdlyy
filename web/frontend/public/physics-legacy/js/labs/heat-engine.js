/* Nerdlyy — Heat Engine Lab: animated energy-flow diagram. Heat Q_h flows in
   from the hot reservoir, the engine converts part to work W, and the rest
   Q_c is dumped to the cold reservoir: W = Q_h − Q_c, η = W/Q_h = 1 −
   Q_c/Q_h, with the Carnot ceiling η_C = 1 − T_c/T_h. A "quality" slider
   models how much of that ceiling a real engine achieves. Physics (pure) in
   js/physics/heat-engine.js. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.heatEngine, K = N.labkit;
  var LAB = 'heat-engine';

  var INK = '#172747', CORAL = '#FF6B50', BLUE = '#5B8DEF', MINT = '#1E9E7B',
    YELLOW = '#A87B00', MUTED = '#4A5A75';

  var S = {
    Th: 500, Tc: 300, quality: 0.6, Qh: 1000,
    t: 0, dots: [], mode: 'idle',
    // running totals (accumulated once per cycle-time while running)
    acc: 0, cycles: 0, totQh: 0, totW: 0, totQc: 0
  };
  var CYCLE_T = 1.5;   // seconds of animation per engine cycle
  var G = {}, loop;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'Th', 'Tc', 'QUAL', 'QH',
      'run', 'pause', 'reset', 'sim-badge',
      'm-eta', 'm-eta-c', 'm-qh', 'm-qc', 'm-w', 'm-status',
      'm-tqh', 'm-tw', 'm-tqc', 'm-cyc',
      'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('Th', function (v) { S.Th = v; draw(); }, function (v) { return U.fmt(v, 0) + ' K'; });
    K.bindSlider('Tc', function (v) { S.Tc = v; draw(); }, function (v) { return U.fmt(v, 0) + ' K'; });
    K.bindSlider('QUAL', function (v) { S.quality = v; draw(); }, function (v) { return U.fmt(v * 100, 0) + '% of Carnot'; });
    K.bindSlider('QH', function (v) { S.Qh = v; draw(); }, function (v) { return U.fmt(v, 0) + ' J per cycle'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        S.t += dt;
        stepDots(dt);
        // running totals: one engine cycle every CYCLE_T seconds of animation
        var m = P.engineModel(S.Th, S.Tc, S.quality, S.Qh);
        if (m.valid) {
          S.acc += dt;
          while (S.acc >= CYCLE_T) {
            S.acc -= CYCLE_T;
            S.cycles++;
            S.totQh += m.Qh; S.totW += m.W; S.totQc += m.Qc;
          }
        }
        return true;
      },
      draw: draw
    });
    var btns = K.runButtons({
      onRun: function () { S.mode = 'running'; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.mode === 'running') { S.mode = 'paused'; loop.stop(); }
        else if (S.mode === 'paused') { S.mode = 'running'; loop.start(); }
        btns.set(S.mode); draw();
      },
      onReset: function () { S.t = 0; S.dots = []; S.mode = 'idle'; S.acc = 0; S.cycles = 0; S.totQh = 0; S.totW = 0; S.totQc = 0; btns.set('idle'); draw(); }
    });
    btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: P.engineFlows(1000, 600).eta * 100, unit: '%', digits: 0,
          note: 'η = W/Q_h = (Q_h − Q_c)/Q_h = (1000 − 600)/1000 = 40%. The remaining 60% of the heat must be dumped — no engine avoids the dump.'
        };
      }
    });
    if (G['quiz-box']) N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Heat engines — check your understanding',
      questions: [
        {
          q: 'An engine takes in 1000 J and dumps 600 J. The work delivered and the efficiency are',
          options: ['W = 400 J, η = 40%', 'W = 600 J, η = 60%', 'W = 400 J, η = 67%', 'W = 1600 J, η = 62.5%'],
          answer: 0,
          explain: 'W = Q_h − Q_c = 400 J and η = W/Q_h = 400/1000 = 40%. Efficiency is work over heat <em>input</em>, never over the heat dumped.'
        },
        {
          q: 'Why can no engine turn heat into work with 100% efficiency?',
          options: ['friction in the moving parts only', 'the second law: dumping some heat to a colder reservoir is unavoidable', 'energy is not conserved in engines', 'fuel burns incompletely'],
          answer: 1,
          explain: 'Even a frictionless engine must return to its starting state each cycle, and the second law forces it to export entropy — which costs heat. Kelvin\u2019s statement: no cyclic process can convert heat <em>entirely</em> into work.'
        },
        {
          q: 'A petrol engine manages about 25–30% and a large diesel 35–40%. The main reason real engines fall short of Carnot is',
          options: ['they run too slowly', 'irreversibilities — finite-speed, friction, heat flow across finite temperature differences', 'the fuel is too cold', 'Carnot\u2019s theorem forbids engines above 25%'],
          answer: 1,
          explain: 'Carnot sets the ceiling for the reservoir temperatures; real machines lose margin to every irreversibility. The quality slider in this lab models exactly that gap.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });

    window.addEventListener('pagehide', function () { loop.stop(); });
    draw();
  });

  /** energy packets: hot pipe (top) carries Q_h in; W exits upward; Q_c exits down. */
  function stepDots(dt) {
    var m = P.engineModel(S.Th, S.Tc, S.quality, S.Qh);
    if (!m.valid) return;
    var rateIn = 3 + 9 * U.clamp(S.Qh / 3000, 0, 1);         // packets/s on the input pipe
    var fracW = m.W / m.Qh;
    // spawn
    if (Math.random() < rateIn * dt) {
      S.dots.push({ leg: 'in', u: 0 });
    }
    for (var i = S.dots.length - 1; i >= 0; i--) {
      var d = S.dots[i];
      d.u += dt * 0.55;
      if (d.leg === 'in' && d.u >= 1) {
        d.leg = Math.random() < fracW ? 'work' : 'cold';
        d.u = 0;
      } else if (d.u >= 1) {
        S.dots.splice(i, 1);
      }
    }
  }

  function draw() {
    var cv = G['sim-canvas']; if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var m = P.engineModel(S.Th, S.Tc, S.quality, S.Qh);
    var etaC = P.carnotEfficiency(S.Th, S.Tc);

    /* reservoirs */
    var hotW = Math.min(W * 0.44, 230), hotH = 40;
    var hx = (W - hotW) / 2, hy = 16;
    box(ctx, hx, hy, hotW, hotH, CORAL, 'hot reservoir · T_h = ' + U.fmt(S.Th, 0) + ' K');
    var coldY = H - 58;
    box(ctx, hx, coldY, hotW, hotH, BLUE, 'cold reservoir · T_c = ' + U.fmt(S.Tc, 0) + ' K');

    /* engine block */
    var ew = Math.min(150, W * 0.30), eh = 54;
    var ex = (W - ew) / 2, ey = (H - eh) / 2 - 6;
    ctx.fillStyle = INK;
    rr(ctx, ex, ey, ew, eh, 9); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '700 13px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('ENGINE', ex + ew / 2, ey + eh / 2 - 5);
    ctx.font = '600 9.5px ui-monospace, monospace';
    ctx.fillText('η = ' + (m.valid ? U.fmt(m.eta * 100, 0) : '—') + '%', ex + ew / 2, ey + eh / 2 + 13);

    /* pipes: in (left of engine, from hot), cold (engine to cold), work (engine top exit) */
    var inX = hx + hotW, inY = hy + hotH / 2, inX2 = ex;
    var coldX = ex + ew, coldX2 = hx, coldYmid = coldY + hotH / 2;
    var workX = ex + ew / 2, workY1 = ey, workY0 = ey - 44;

    ctx.strokeStyle = 'rgba(23,39,71,.25)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(inX, inY); ctx.lineTo(inX2, inY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(inX2, inY); ctx.lineTo(inX2, ey + eh / 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ex + ew / 2, ey + eh); ctx.lineTo(ex + ew / 2, coldYmid); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(coldX2, coldYmid); ctx.lineTo(coldX, coldYmid); ctx.stroke();
    ctx.strokeStyle = 'rgba(23,39,71,.35)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(workX, workY1); ctx.lineTo(workX, workY0); ctx.stroke();

    /* flows labels */
    arrow(ctx, (inX + inX2) / 2, inY - 16, 1, 0, CORAL, 'Q_h = ' + U.fmt(m.Qh, 0) + ' J');
    arrow(ctx, (coldX + coldX2) / 2 + 20, coldYmid + 18, 1, 0, BLUE, 'Q_c = ' + (m.valid ? U.fmt(m.Qc, 0) : '—') + ' J');
    arrow(ctx, workX, (workY0 + workY1) / 2, 0, -1, MINT, 'W = ' + (m.valid ? U.fmt(m.W, 0) : '—') + ' J');
    // paddle/load at the work exit
    ctx.fillStyle = MINT;
    ctx.beginPath(); ctx.arc(workX, workY0 - 6, 7, 0, Math.PI * 2); ctx.fill();
    txt(ctx, 'output shaft', workX + 52, workY0 - 6, { color: MINT, size: 10, weight: 700 });

    /* energy packets */
    S.dots.forEach(function (d) {
      var pos;
      if (d.leg === 'in') {
        var u = d.u;
        if (u < 0.55) pos = { x: inX + (inX2 - inX) * (u / 0.55), y: inY };
        else pos = { x: inX2, y: inY + (ey + eh / 2 - inY) * ((u - 0.55) / 0.45) };
        dot(ctx, pos, CORAL);
      } else if (d.leg === 'work') {
        pos = { x: workX, y: workY1 - (workY1 - workY0 - 12) * d.u };
        dot(ctx, pos, MINT);
      } else {
        var v = d.u;
        if (v < 0.45) pos = { x: ex + ew / 2, y: ey + eh + (coldYmid - ey - eh) * (v / 0.45) };
        else pos = { x: ex + ew / 2 - (ex + ew / 2 - hx - 8) * ((v - 0.45) / 0.55), y: coldYmid };
        dot(ctx, pos, BLUE);
      }
    });

    /* efficiency meter on the right */
    if (m.valid) {
      var mx = W - 58, my0 = ey, my1 = ey + eh;
      ctx.strokeStyle = '#E7E1D5'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(mx, my1); ctx.lineTo(mx, my0); ctx.stroke();
      ctx.strokeStyle = MINT;
      ctx.beginPath(); ctx.moveTo(mx, my1); ctx.lineTo(mx, my1 - (my1 - my0) * U.clamp(m.eta, 0, 1)); ctx.stroke();
      ctx.strokeStyle = 'rgba(23,39,71,.4)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]);
      var cy2 = my1 - (my1 - my0) * U.clamp(etaC, 0, 1);
      ctx.beginPath(); ctx.moveTo(mx - 10, cy2); ctx.lineTo(mx + 10, cy2); ctx.stroke(); ctx.setLineDash([]);
      txt(ctx, 'η', mx, my0 - 12, { color: INK, size: 11, weight: 700 });
      txt(ctx, 'Carnot ' + U.fmt(etaC * 100, 0) + '%', mx - 4, cy2 - 10, { color: MUTED, size: 9 });
    }

    /* readouts */
    if (G['m-eta']) {
      G['m-eta'].innerHTML = m.valid ? U.fmt(m.eta * 100, 1) + ' <span class="unit">%</span>' : '—';
      G['m-eta-c'].innerHTML = U.fmt(etaC * 100, 1) + ' <span class="unit">%</span>';
      G['m-qh'].innerHTML = U.fmt(m.Qh, 0) + ' <span class="unit">J</span>';
      G['m-qc'].innerHTML = m.valid ? U.fmt(m.Qc, 0) + ' <span class="unit">J</span>' : '—';
      G['m-w'].innerHTML = m.valid ? U.fmt(m.W, 0) + ' <span class="unit">J</span>' : '—';
      if (G['m-tqh']) {
        G['m-tqh'].innerHTML = U.fmt(S.totQh, 0) + ' <span class="unit">J</span>';
        G['m-tw'].innerHTML = U.fmt(S.totW, 0) + ' <span class="unit">J</span>';
        G['m-tqc'].innerHTML = U.fmt(S.totQc, 0) + ' <span class="unit">J</span>';
        G['m-cyc'].innerHTML = S.cycles + ' <span class="unit">cycles</span>';
        if (S.cycles > 0) {
          G['m-tw'].innerHTML += ' <span class="unit">(η = ' + U.fmt(100 * S.totW / S.totQh, 1) + '%)</span>';
        }
      }
      if (G['m-status']) {
        G['m-status'].innerHTML = !m.valid
          ? 'Reservoirs invalid: T_h must exceed T_c (both in kelvin). No engine runs between equal temperatures.'
          : 'First law per cycle: W = Q_h − Q_c = ' + U.fmt(m.Qh, 0) + ' − ' + U.fmt(m.Qc, 0) + ' = ' + U.fmt(m.W, 0) +
            ' J. Carnot ceiling η_C = 1 − ' + U.fmt(S.Tc, 0) + '/' + U.fmt(S.Th, 0) + ' = ' + U.fmt(etaC * 100, 1) +
            '%; this engine achieves ' + U.fmt(m.quality * 100, 0) + '% of it.' +
            (S.cycles > 0 ? ' Running totals after ' + S.cycles + ' cycles: ' + U.fmt(S.totQh, 0) + ' J taken in, ' +
              U.fmt(S.totW, 0) + ' J delivered, ' + U.fmt(S.totQc, 0) + ' J dumped — W_total = Q_h,total − Q_c,total, always.' : '');
      }
    }
    if (G['sim-badge']) {
      G['sim-badge'].innerHTML = (S.mode === 'running' ? 'Running · ' : 'Ready · ') +
        'η = ' + (m.valid ? U.fmt(m.eta * 100, 0) : '—') + '% · Carnot ' + U.fmt(etaC * 100, 0) + '%';
    }

    function box(ctx, x, y, w, h, color, label) {
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = color; ctx.lineWidth = 2.5;
      rr(ctx, x, y, w, h, 8); ctx.fill(); ctx.stroke();
      txt(ctx, label, x + w / 2, y + h / 2, { color: color, size: 11.5, weight: 700 });
    }
    function dot(ctx, pos, color) {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(pos.x, pos.y, 4.2, 0, Math.PI * 2); ctx.fill();
    }
    function arrow(ctx, x, y, dx, dy, color, label) {
      ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(x - 26 * dx, y - 10 * dy); ctx.lineTo(x + 12 * dx, y + 5 * dy); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 20 * dx, y + 8 * dy);
      ctx.lineTo(x + 8 * dx - 6 * dy, y + 3 * dy - 5 * dx);
      ctx.lineTo(x + 8 * dx + 6 * dy, y + 3 * dy + 5 * dx);
      ctx.closePath(); ctx.fill();
      txt(ctx, label, x + 30 * dx + 46 * (1 - Math.abs(dx)), y + 16 * dy + (dy < 0 ? -14 : 0) + 12 * (1 - Math.abs(dy)), { color: color, size: 11, weight: 700 });
    }
  }

  function txt(ctx, s, x, y, o) {
    ctx.fillStyle = (o && o.color) || INK;
    ctx.font = ((o && o.weight) || 400) + ' ' + ((o && o.size) || 11) + 'px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = (o && o.align) || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
})(window.NERDLYY = window.NERDLYY || {});
