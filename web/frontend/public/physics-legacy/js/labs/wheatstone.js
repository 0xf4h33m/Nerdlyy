/* Nerdlyy — Wheatstone Bridge Lab (Chapter 9): null-method resistance
   measurement. Four resistors form two voltage dividers; a centre-zero
   galvanometer bridging the mid-points reads zero exactly when
   P/Q = R/S. Slide the decade resistance R until the needle sits on
   zero, then compute the unknown: S = QR/P.
   Physics lives in js/physics/wheatstone.js (pure); this file is
   rendering + UI only. */
(function (N) {
  'use strict';
  var U = N.utils, K = N.labkit;
  var P = N.physics.wheatstone;
  var LAB = 'wheatstone';

  var C = {
    ink: '#172747', soft: '#3E4F6D', gray: '#4A5A75',
    coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#8DB5F4', blueDeep: '#5B8DEF',
    mintDeep: '#1E9E7B', wire: '#2B3B5C'
  };

  var UNKNOWN_POOL = [250, 175, 420, 680, 88, 560];
  var IG_FULLSCALE = 8e-3;    // A for full needle swing
  var NULL_IG = 5e-6;         // A counted as a null

  var S = {
    P: 10, Q: 100, R: 40, V: 2, Rg: 100,
    unknown: 250,
    revealed: false,
    measured: null,
    t: 0, running: false
  };
  var G = {}, loop;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result',
     'm-ig', 'm-ratio', 'm-s', 'm-null', 'btn-new'
    ].forEach(function (id) { G[id] = document.getElementById(id); });
    init();
    K.completeButton(LAB);
    window.addEventListener('pagehide', function () { if (loop) loop.stop(); });
  });

  function init() {
    K.bindSlider('P', function (v) { S.P = v; update(); }, function (v) { return U.fmt(v, 0) + ' Ω'; });
    K.bindSlider('Q', function (v) { S.Q = v; update(); }, function (v) { return U.fmt(v, 0) + ' Ω'; });
    K.bindSlider('R', function (v) { S.R = v; update(); }, function (v) { return U.fmt(v, 0) + ' Ω'; });
    K.bindSlider('V', function (v) { S.V = v; update(); }, function (v) { return U.fmt(v, 1) + ' V'; });

    if (G['btn-new']) G['btn-new'].addEventListener('click', function () {
      var next;
      do { next = UNKNOWN_POOL[Math.floor(Math.random() * UNKNOWN_POOL.length)]; } while (next === S.unknown);
      S.unknown = next;
      S.revealed = false;
      S.measured = null;
      U.toast('A fresh unknown is wired into the S arm — hunt the null again.', 'info');
      update();
    });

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
        S.P = 10; S.Q = 100; S.R = 40; S.V = 2;
        S.unknown = 250; S.revealed = false; S.measured = null;
        ['P', 'Q', 'R', 'V'].forEach(function (id) {
          var s2 = document.getElementById(id);
          if (s2) { s2.value = { P: 10, Q: 100, R: 40, V: 2 }[id]; s2.dispatchEvent(new Event('input')); }
        });
        btns.set('idle'); update();
      }
    });
    btns.set('idle');

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: P.balanceS(S.P, S.Q, S.R), unit: 'Ω', digits: 0,
          note: 'At balance S = Q·R/P. With the default arms P = 10 Ω, Q = 100 Ω and the null found at R = 25 Ω: S = 100 × 25 / 10 = 250 Ω. The check uses your live slider values.'
        };
      }
    });

    quiz();
    window.addEventListener('resize', draw);
    update();
  }

  function ig() { return P.galvanometerCurrent(S.P, S.Q, S.R, S.unknown, S.V, S.Rg); }
  function balanced() { return Math.abs(ig()) <= NULL_IG; }

  /* ------------------------------ update ------------------------------ */

  function update() {
    var i = ig();
    var isNull = balanced();

    if (isNull && !S.revealed) {
      S.revealed = true;
      S.measured = P.balanceS(S.P, S.Q, S.R);
      U.toast('Null! S = Q·R/P = ' + U.fmt(S.measured, 0) + ' Ω — four significant figures from a zero reading.', 'ok');
    }

    if (G['m-ig']) {
      var mag = Math.abs(i);
      G['m-ig'].innerHTML = (mag >= 1e-3 ? U.fmt(i * 1e3, 2) + ' <span class="unit">mA</span>' : U.fmt(i * 1e6, 1) + ' <span class="unit">µA</span>');
      G['m-ig'].parentElement.className = 'kv' + (isNull ? ' ok' : ' hl');
      G['m-ratio'].innerHTML = 'P/Q = ' + U.fmt(S.P / S.Q, 3) + ' · R/S = ' +
        (S.revealed ? U.fmt(S.R / S.unknown, 3) : '??');
      G['m-s'].innerHTML = S.revealed
        ? U.fmt(S.measured, 0) + ' <span class="unit">Ω</span> <span class="tiny">(true value ' + U.fmt(S.unknown, 0) + ' Ω)</span>'
        : '??? <span class="unit">Ω</span>';
      G['m-null'].innerHTML = isNull
        ? '<span style="color:var(--ok);font-weight:700">NULL — bridge balanced</span>'
        : (i > 0 ? 'deflects L → M' : 'deflects M → L');
    }

    if (G['sim-badge']) {
      G['sim-badge'].textContent = isNull
        ? 'BALANCED at R = ' + U.fmt(S.R, 0) + ' Ω · S = Q·R/P = ' + U.fmt(P.balanceS(S.P, S.Q, S.R), 0) + ' Ω'
        : 'hunting the null · R = ' + U.fmt(S.R, 0) + ' Ω · I_g = ' +
        (Math.abs(i) >= 1e-3 ? U.fmt(i * 1e3, 2) + ' mA' : U.fmt(i * 1e6, 1) + ' µA');
    }
    draw();
  }

  /* ------------------------------ drawing ------------------------------ */

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var i = ig();
    var isNull = balanced();
    var T = 88, B = H - 96;
    var bx = 104;                       // battery x
    var xL = W * 0.30, xR = W * 0.74;   // divider columns
    var mid = (T + B) / 2;

    /* supply */
    drawVBattery(ctx, bx, (T + B) / 2, S.V);
    ctx.strokeStyle = C.wire; ctx.lineWidth = 2.4;
    line(ctx, bx, T, xR, T);
    line(ctx, bx, B, xR, B);

    /* divider columns */
    columnArm(ctx, xL, T, mid, 'P = ' + U.fmt(S.P, 0) + ' Ω', S.P);
    columnArm(ctx, xL, mid, B, 'R = ' + U.fmt(S.R, 0) + ' Ω', S.R);
    columnArm(ctx, xR, T, mid, 'Q = ' + U.fmt(S.Q, 0) + ' Ω', S.Q);
    var sLabel = S.revealed ? 'S = ' + U.fmt(S.unknown, 0) + ' Ω' : 'S = ??? Ω';
    columnArm(ctx, xR, mid, B, sLabel, S.unknown, S.revealed);

    /* mid nodes */
    node(ctx, xL, mid, 'L');
    node(ctx, xR, mid, 'M');

    /* galvanometer bridge between L and M */
    var gx = (xL + xR) / 2;
    ctx.strokeStyle = C.wire;
    line(ctx, xL, mid, gx - 44, mid);
    line(ctx, gx + 44, mid, xR, mid);
    drawGalvo(ctx, gx, mid, i, isNull);

    /* labels */
    ctx.fillStyle = C.gray; ctx.font = '10.5px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('supply', bx - 32, (T + B) / 2 + 40);
    ctx.fillStyle = C.soft; ctx.font = '600 11px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('balance condition: P/Q = R/S', gx, B + 26);

    /* current dots */
    if (S.running) {
      var iLeft = S.V / (S.P + S.R);
      var iRight = S.V / (S.Q + S.unknown);
      var iTot = iLeft + iRight;
      dotsOnSegs(ctx, [
        { x1: bx, y1: T, x2: xL, y2: T, amps: iTot },
        { x1: xL, y1: T, x2: xR, y2: T, amps: iRight },
        { x1: xL, y1: T, x2: xL, y2: B, amps: iLeft },
        { x1: xR, y1: T, x2: xR, y2: B, amps: iRight },
        { x1: xR, y1: B, x2: xL, y2: B, amps: iRight },
        { x1: xL, y1: B, x2: bx, y2: B, amps: iTot }
      ]);
    }
  }

  function columnArm(ctx, x, y1, y2, label, value, revealed) {
    ctx.strokeStyle = C.wire; ctx.lineWidth = 2.4;
    line(ctx, x, y1, x, y1 + (y1 < y2 ? 14 : -14));
    line(ctx, x, y2, x, y2 - (y1 < y2 ? 14 : -14));
    var cy = (y1 + y2) / 2;
    ctx.fillStyle = '#2B3B5C';
    ctx.strokeStyle = revealed ? C.mintDeep : C.coral;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.rect(x - 27, cy - 12, 54, 24); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '700 9.5px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, x, cy + 1);
  }

  function drawGalvo(ctx, x, y, i, isNull) {
    /* body */
    ctx.fillStyle = '#fff'; ctx.strokeStyle = C.ink; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(x, y, 40, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    /* centre-zero scale */
    ctx.strokeStyle = C.gray; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(x, y + 12, 32, -Math.PI * 0.78, -Math.PI * 0.22); ctx.stroke();
    for (var k = -3; k <= 3; k++) {
      var a = -Math.PI / 2 + k * 0.29;
      var c = Math.cos(a), s = Math.sin(a);
      ctx.beginPath();
      ctx.moveTo(x + c * 32, y + 12 + s * 32);
      ctx.lineTo(x + c * (k === 0 ? 24 : 28), y + 12 + s * (k === 0 ? 24 : 28));
      ctx.stroke();
    }
    /* needle: pivot below centre, swings ±55° */
    var frac = U.clamp(i / IG_FULLSCALE, -1, 1);
    var ang = -Math.PI / 2 + frac * (55 * Math.PI / 180);
    ctx.strokeStyle = isNull ? C.mintDeep : C.coralDeep;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x, y + 12);
    ctx.lineTo(x + Math.cos(ang) * 30, y + 12 + Math.sin(ang) * 30);
    ctx.stroke();
    ctx.fillStyle = C.ink;
    ctx.beginPath(); ctx.arc(x, y + 12, 3.4, 0, Math.PI * 2); ctx.fill();
    /* label + null lamp */
    ctx.fillStyle = C.soft; ctx.font = '700 10px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('galvanometer', x, y + 34);
    if (isNull) {
      ctx.fillStyle = C.mintDeep;
      ctx.beginPath(); ctx.arc(x + 40, y - 40, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.mintDeep; ctx.font = '700 10px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText('NULL', x + 40, y - 30);
    }
  }

  function drawVBattery(ctx, x, cy, V) {
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - 14, cy - 16); ctx.lineTo(x + 14, cy - 16); ctx.stroke();
    ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(x - 7, cy); ctx.lineTo(x + 7, cy); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - 14, cy + 16); ctx.lineTo(x + 14, cy + 16); ctx.stroke();
    ctx.strokeStyle = C.wire; ctx.lineWidth = 2.4;
    line(ctx, x, cy - 16, x, cy - 90);
    line(ctx, x, cy + 16, x, cy + 90);
    ctx.fillStyle = C.coralDeep; ctx.font = '700 11px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(U.fmt(V, 1) + ' V', x + 20, cy);
  }

  function node(ctx, x, y, name) {
    ctx.fillStyle = C.ink;
    ctx.beginPath(); ctx.arc(x, y, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.soft; ctx.font = '700 11px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(name, x, y + 16);
  }

  function dotsOnSegs(ctx, segs) {
    segs.forEach(function (sg) {
      if (!(sg.amps > 0)) return;
      var speed = 24 + 40 * Math.min(sg.amps, 0.5);
      var spacing = 40;
      var period = spacing / speed;
      var phase = (S.t % period) / period;
      var len = Math.hypot(sg.x2 - sg.x1, sg.y2 - sg.y1);
      var n = Math.max(1, Math.floor(len / spacing));
      ctx.fillStyle = 'rgba(255,107,80,.8)';
      for (var i = 0; i < n; i++) {
        var f = (i + phase) / n;
        ctx.beginPath();
        ctx.arc(sg.x1 + (sg.x2 - sg.x1) * f, sg.y1 + (sg.y2 - sg.y1) * f, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  function line(ctx, x1, y1, x2, y2) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }

  /* ------------------------------ quiz ------------------------------ */

  function quiz() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Wheatstone bridge — check your understanding',
      questions: [
        {
          q: 'The galvanometer reads zero at balance because',
          options: ['no current is drawn from the battery', 'the two mid-points L and M are at the same potential, so no voltage drives current through the meter', 'the meter is faulty', 'P and Q cancel each other'],
          answer: 1,
          explain: 'Each arm is a voltage divider. When R/(P+R) = S/(Q+S), points L and M sit at exactly the same potential — zero volts across the galvanometer, so zero current through it.'
        },
        {
          q: 'With P = 10 Ω, Q = 100 Ω and the null found at R = 25 Ω, the unknown is',
          options: ['25 Ω', '40 Ω', '250 Ω', '2.5 Ω'],
          answer: 2,
          explain: 'S = Q·R/P = 100 × 25 / 10 = 250 Ω. A 1 Ω step in R changes S by 10 Ω here — the ratio arms set the measurement\u2019s resolution.'
        },
        {
          q: 'Compared with measuring R by voltmeter–ammeter (R = V/I), the balanced bridge\u2019s big advantage is',
          options: ['it works without any battery', 'the result does not depend on the meters or the supply voltage — only on three known resistances', 'it is always faster', 'it measures current instead of resistance'],
          answer: 1,
          explain: 'At balance the answer comes from resistance ratios alone: the galvanometer only needs to detect zero, and the supply voltage cancels out entirely. That is how four-significant-figure measurements are made.'
        },
        {
          q: 'You raise the supply voltage V but change nothing else. At the balanced setting the galvanometer will read',
          options: ['a larger current', 'a smaller current', 'still exactly zero', 'it depends on the galvanometer resistance'],
          answer: 2,
          explain: 'Balance is the condition P·S = Q·R — no V anywhere in it. Both mid-point potentials scale with V, so their difference stays zero. (Off balance, a larger V gives a sharper, more sensitive needle.)'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }
})(window.NERDLYY = window.NERDLYY || {});
