/* Nerdlyy — Refrigerator & Heat Pump Lab: the engine reversed. Work W_in is
   fed in at the side, heat Q_c is pumped out of the cold box, and both are
   dumped into the room as Q_h = Q_c + W. The live coefficient of performance
   COP = Q_c/W_in is compared with the Carnot limit COP_max = T_c/(T_h − T_c);
   widening the inside–outside gap always costs more. Physics (pure) in
   js/physics/refrigerator.js. */
(function (N) {
  'use strict';
  var U = N.utils, F = N.physics.fridge, K = N.labkit;
  var LAB = 'refrigerator';

  var INK = '#172747', CORAL = '#FF6B50', BLUE = '#5B8DEF', MINT = '#1E9E7B',
    YELLOW = '#A87B00', MUTED = '#4A5A75';

  var S = {
    Tc: 273, Th: 303, quality: 0.5, Qc: 900,
    t: 0, dots: [], mode: 'idle'
  };
  var G = {}, loop;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'Tc', 'Th', 'QUAL', 'QC',
      'run', 'pause', 'reset', 'sim-badge',
      'm-cop', 'm-copmax', 'm-qc', 'm-w', 'm-qh', 'm-cop-hp', 'm-status',
      'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('Tc', function (v) { S.Tc = v; draw(); }, function (v) { return U.fmt(v, 0) + ' K (' + U.fmt(v - 273.15, 0) + ' °C)'; });
    K.bindSlider('Th', function (v) { S.Th = v; draw(); }, function (v) { return U.fmt(v, 0) + ' K (' + U.fmt(v - 273.15, 0) + ' °C)'; });
    K.bindSlider('QUAL', function (v) { S.quality = v; draw(); }, function (v) { return U.fmt(v * 100, 0) + '% of Carnot'; });
    K.bindSlider('QC', function (v) { S.Qc = v; draw(); }, function (v) { return U.fmt(v, 0) + ' J removed per cycle'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        S.t += dt;
        stepDots(dt);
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
      onReset: function () { S.t = 0; S.dots = []; S.mode = 'idle'; btns.set('idle'); draw(); }
    });
    btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: F.carnotCop(S.Tc, S.Th), unit: '', digits: 1,
          note: 'COP_max = T_c/(T_h − T_c) with your sliders: ' + U.fmt(S.Tc, 0) + '/(' + U.fmt(S.Th, 0) + ' − ' +
            U.fmt(S.Tc, 0) + '). For 273 K inside and 303 K outside: 273/30 = 9.1 — an ideal fridge moves 9.1 J of heat per joule of work.'
        };
      }
    });
    if (G['quiz-box']) N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Refrigerators — check your understanding',
      questions: [
        {
          q: 'A fridge interior is at 273 K in a 303 K room. The best possible coefficient of performance is',
          options: ['0.11', '1.1', '9.1', '30'],
          answer: 2,
          explain: 'COP_max = T_c/(T_h − T_c) = 273/30 = 9.1: at the ideal limit each joule of work moves 9.1 J of heat out of the box. COPs above 1 are normal for fridges — they are not efficiencies.'
        },
        {
          q: 'Leaving the fridge door open in a sealed room eventually',
          options: ['cools the room', 'heats the room', 'changes nothing', 'cools the room then freezes it'],
          answer: 1,
          explain: 'The fridge pumps heat from box to room plus the work input: the room gains Q_c + W per cycle, more than it loses. Only the immediate blast in front of the box feels cold.'
        },
        {
          q: 'Why does a fridge in a hot kitchen work harder?',
          options: ['food spoils faster', 'the gap T_h − T_c widens, so COP_max = T_c/(T_h − T_c) drops', 'the motor overheats and slows', 'heat leaks in through the door faster only'],
          answer: 1,
          explain: 'COP_max falls as the room warms — the same heat removal costs more work. That is also why freezers (bigger gap) use more energy than fridge compartments.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });

    window.addEventListener('pagehide', function () { loop.stop(); });
    draw();
  });

  /** packets: cold pipe carries Q_c out of the box; work enters from the top;
      both leave together as Q_h into the room. */
  function stepDots(dt) {
    var m = F.fridgeModel(S.Tc, S.Th, S.quality, S.Qc);
    if (!m.valid) return;
    var wFrac = m.W / m.Qh;                    // share of the dump that is bought work
    if (Math.random() < 2.4 * dt) S.dots.push({ leg: 'cold', u: 0 });
    if (Math.random() < 2.4 * U.clamp(wFrac * 2.2, 0.05, 1) * dt) S.dots.push({ leg: 'work', u: 0 });
    for (var i = S.dots.length - 1; i >= 0; i--) {
      var d = S.dots[i];
      d.u += dt * 0.5;
      if (d.u >= 1) S.dots.splice(i, 1);
    }
  }

  function draw() {
    var cv = G['sim-canvas']; if (!cv) return;
    var Fx = U.fitCanvas(cv), ctx = Fx.ctx, W = Fx.w, H = Fx.h;
    ctx.clearRect(0, 0, W, H);
    var m = F.fridgeModel(S.Tc, S.Th, S.quality, S.Qc);
    var copMax = F.carnotCop(S.Tc, S.Th);

    /* cold box (left) and room (right) */
    var bw = Math.min(W * 0.30, 175), bh = 96;
    var bx = 26, by = (H - bh) / 2;
    box(ctx, bx, by, bw, bh, BLUE, 'cold box', 'T_c = ' + U.fmt(S.Tc, 0) + ' K (' + U.fmt(S.Tc - 273.15, 0) + ' °C)');
    var rw = Math.min(W * 0.30, 175), rh = 110;
    var rx = W - rw - 26, ry = (H - rh) / 2;
    box(ctx, rx, ry, rw, rh, CORAL, 'warm room', 'T_h = ' + U.fmt(S.Th, 0) + ' K (' + U.fmt(S.Th - 273.15, 0) + ' °C)');

    /* pump between them */
    var pw = 92, ph = 58;
    var px = (W - pw) / 2, py = (H - ph) / 2;
    ctx.fillStyle = INK;
    rr(ctx, px, py, pw, ph, 9); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '700 11.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('PUMP', px + pw / 2, py + ph / 2 - 5);
    ctx.font = '600 9.5px ui-monospace, monospace';
    ctx.fillText('COP = ' + (m.valid ? U.fmt(m.cop, 1) : '—'), px + pw / 2, py + ph / 2 + 12);

    /* pipes */
    var coldY = py + ph * 0.3, roomY = ry + rh * 0.35;
    ctx.strokeStyle = 'rgba(23,39,71,.25)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(bx + bw, coldY); ctx.lineTo(px, coldY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px + pw, roomY); ctx.lineTo(rx, roomY); ctx.stroke();
    /* work input from the top */
    var wx = px + pw / 2, wy0 = py - 46, wy1 = py;
    ctx.strokeStyle = 'rgba(23,39,71,.35)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(wx, wy0); ctx.lineTo(wx, wy1); ctx.stroke();
    /* wall socket */
    ctx.fillStyle = YELLOW;
    rr(ctx, wx - 13, wy0 - 16, 26, 18, 4); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '700 9px Segoe UI, sans-serif';
    ctx.fillText('W in', wx, wy0 - 7);

    /* flow arrows */
    arrow(ctx, (bx + bw + px) / 2, coldY - 15, 1, 0, BLUE, 'Q_c = ' + U.fmt(m.Qc, 0) + ' J');
    arrow(ctx, (px + pw + rx) / 2, roomY - 15, 1, 0, CORAL, 'Q_h = Q_c + W = ' + (m.valid ? U.fmt(m.Qh, 0) : '—') + ' J');
    arrow(ctx, wx, (wy0 + wy1) / 2, 0, 1, YELLOW, 'W_in = ' + (m.valid ? U.fmt(m.W, 0) : '—') + ' J');

    /* packets */
    S.dots.forEach(function (d) {
      if (d.leg === 'cold') {
        dot(ctx, bx + bw + (px - bx - bw) * d.u, coldY, BLUE);
      } else if (d.leg === 'work') {
        dot(ctx, wx, wy0 + (wy1 - wy0) * d.u, YELLOW);
      }
    });

    /* COP meter */
    if (m.valid) {
      var mx = W / 2, my = H - 34;
      var cap = Math.max(copMax, m.cop) * 1.15;
      ctx.fillStyle = '#E7E1D5';
      rr(ctx, mx - 130, my - 9, 260, 10, 5); ctx.fill();
      ctx.fillStyle = MINT;
      rr(ctx, mx - 130, my - 9, Math.max(6, 260 * m.cop / cap), 10, 5); ctx.fill();
      txt(ctx, 'COP ' + U.fmt(m.cop, 2) + '  ·  ideal ' + U.fmt(copMax, 2) + '  ·  pump does ' + U.fmt(S.quality * 100, 0) + '% of ideal', mx, my + 12, { color: MUTED, size: 10.5 });
    }

    /* readouts */
    if (G['m-cop']) {
      G['m-cop'].innerHTML = m.valid ? U.fmt(m.cop, 2) : '—';
      G['m-copmax'].innerHTML = U.fmt(copMax, 2);
      G['m-qc'].innerHTML = U.fmt(m.Qc, 0) + ' <span class="unit">J</span>';
      G['m-w'].innerHTML = m.valid ? U.fmt(m.W, 0) + ' <span class="unit">J</span>' : '—';
      G['m-qh'].innerHTML = m.valid ? U.fmt(m.Qh, 0) + ' <span class="unit">J</span>' : '—';
      G['m-cop-hp'].innerHTML = U.fmt(m.heatingCop, 2);
      if (G['m-status']) {
        G['m-status'].innerHTML = !m.valid
          ? 'Invalid setting: the room must be warmer than the box (kelvin).'
          : 'Energy audit: the room receives Q_h = Q_c + W_in = ' + U.fmt(m.Qc, 0) + ' + ' + U.fmt(m.W, 0) + ' = ' +
            U.fmt(m.Qh, 0) + ' J per cycle — that is why an open fridge door heats the kitchen. Carnot limit: T_c/(T_h − T_c) = ' +
            U.fmt(S.Tc, 0) + '/(' + U.fmt(S.Th, 0) + ' − ' + U.fmt(S.Tc, 0) + ') = ' + U.fmt(copMax, 2) + '.';
      }
    }
    if (G['sim-badge']) {
      G['sim-badge'].innerHTML = (S.mode === 'running' ? 'Pumping · ' : 'Ready · ') +
        'COP = ' + (m.valid ? U.fmt(m.cop, 1) : '—') + ' of ' + U.fmt(copMax, 1) + ' ideal';
    }

    function box(ctx, x, y, w, h, color, title, sub) {
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = color; ctx.lineWidth = 2.5;
      rr(ctx, x, y, w, h, 8); ctx.fill(); ctx.stroke();
      txt(ctx, title, x + w / 2, y + 20, { color: color, size: 12, weight: 700 });
      txt(ctx, sub, x + w / 2, y + 42, { color: MUTED, size: 10.5 });
    }
    function dot(ctx, x, y, color) {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(x, y, 4.2, 0, Math.PI * 2); ctx.fill();
    }
    function arrow(ctx, x, y, dx, dy, color, label) {
      ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(x - 22 * dx, y - 9 * dy); ctx.lineTo(x + 10 * dx, y + 4 * dy); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 18 * dx, y + 7 * dy);
      ctx.lineTo(x + 7 * dx - 6 * dy, y + 2 * dy - 5 * dx);
      ctx.lineTo(x + 7 * dx + 6 * dy, y + 2 * dy + 5 * dx);
      ctx.closePath(); ctx.fill();
      txt(ctx, label, x + (dx ? 30 * dx : 54), y + (dx ? (dy < 0 ? -12 : -12) : -6), { color: color, size: 10.5, weight: 700 });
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
