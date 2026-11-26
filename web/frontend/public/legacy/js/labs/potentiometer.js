/* Nerdlyy — Potentiometer Lab (Chapter 9): EMF comparison by null method.
   A driver battery holds a uniform potential gradient k = V/L along a
   2.00 m wire. A standard cell (then an unknown cell) is opposed to the
   wire through a galvanometer; slide the jockey until the needle rests
   on zero — there, k·l = E. Comparing two cells: E₂/E₁ = l₂/l₁.
   Physics lives in js/physics/potentiometer.js (pure); this file is
   rendering + UI only. */
(function (N) {
  'use strict';
  var U = N.utils, K = N.labkit;
  var P = N.physics.potentiometer;
  var LAB = 'potentiometer';

  var C = {
    ink: '#172747', soft: '#3E4F6D', gray: '#4A5A75',
    coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#8DB5F4', blueDeep: '#5B8DEF',
    mintDeep: '#1E9E7B', wire: '#2B3B5C'
  };

  var WIRE_L = 2.0;          // m of driver wire on the bench
  var E1 = 1.5;              // V, standard cell
  var RLOOP = 1000;          // Ω, assumed cell-loop resistance (disclosed)
  var NULL_V = 0.005;        // V, half a millivolt-scale tick counts as null
  var UNKNOWN_POOL = [1.2, 1.34, 1.45, 1.18, 1.25, 1.08];

  var S = {
    Vd: 2,
    mode: 'standard',        // 'standard' | 'unknown'
    l: 0.5,                  // jockey position, m
    l1: null, l2: null,
    unknown: 1.2,
    t: 0, running: false
  };
  var G = {}, loop;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result',
     'm-k', 'm-l', 'm-vl', 'm-ig',
     'm-l1', 'm-l2', 'm-e2', 'm-ratio',
     'btn-standard', 'btn-unknown', 'btn-record', 'btn-new'
    ].forEach(function (id) { G[id] = document.getElementById(id); });
    init();
    K.completeButton(LAB);
    window.addEventListener('pagehide', function () { if (loop) loop.stop(); });
  });

  function init() {
    if (G['btn-standard']) G['btn-standard'].addEventListener('click', function () {
      S.mode = 'standard'; setModeButtons(); update();
    });
    if (G['btn-unknown']) G['btn-unknown'].addEventListener('click', function () {
      S.mode = 'unknown'; setModeButtons(); update();
    });
    setModeButtons();

    K.bindSlider('Vd', function (v) { S.Vd = v; update(); }, function (v) { return U.fmt(v, 1) + ' V'; });
    K.bindSlider('l', function (v) { S.l = v; update(); }, function (v) { return U.fmt(v, 2) + ' m'; });

    if (G['btn-record']) G['btn-record'].addEventListener('click', record);
    if (G['btn-new']) G['btn-new'].addEventListener('click', function () {
      var next;
      do { next = UNKNOWN_POOL[Math.floor(Math.random() * UNKNOWN_POOL.length)]; } while (next === S.unknown);
      S.unknown = next;
      S.l2 = null;
      U.toast('A fresh unknown cell is connected — find its null again.', 'info');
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
        S.Vd = 2; S.l = 0.5; S.l1 = null; S.l2 = null; S.mode = 'standard';
        ['Vd', 'l'].forEach(function (id) {
          var s2 = document.getElementById(id);
          if (s2) { s2.value = { Vd: 2, l: 0.5 }[id]; s2.dispatchEvent(new Event('input')); }
        });
        setModeButtons();
        btns.set('idle'); update();
      }
    });
    btns.set('idle');

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: P.balanceLength(E1, P.gradient(S.Vd, WIRE_L)), unit: 'm', digits: 2,
          note: 'Null when k·l = E, so l = E/k. With the 2 V driver across 2.00 m, k = 1.000 V/m and the 1.500 V standard cell must balance at l = 1.50 m. The check uses your live driver voltage.'
        };
      }
    });

    quiz();
    window.addEventListener('resize', draw);
    update();
  }

  function setModeButtons() {
    if (G['btn-standard']) G['btn-standard'].className = 'btn ' + (S.mode === 'standard' ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
    if (G['btn-unknown']) G['btn-unknown'].className = 'btn ' + (S.mode === 'unknown' ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
  }

  function k() { return P.gradient(S.Vd, WIRE_L); }
  function cellE() { return S.mode === 'standard' ? E1 : S.unknown; }
  function ig() { return P.galvanometerCurrent(cellE(), k(), S.l, RLOOP); }
  function atNull() { return Math.abs(k() * S.l - cellE()) <= NULL_V; }

  function record() {
    if (!atNull()) {
      U.toast('Not at null — the needle still deflects. Slide the jockey until it rests on zero.', 'warn');
      return;
    }
    if (S.mode === 'standard') {
      S.l1 = S.l;
      U.toast('Standard cell: null recorded at l\u2081 = ' + U.fmt(S.l, 2) + ' m.', 'ok');
    } else {
      S.l2 = S.l;
      U.toast('Unknown cell: null recorded at l\u2082 = ' + U.fmt(S.l, 2) + ' m.', 'ok');
    }
    update();
  }

  /* ------------------------------ update ------------------------------ */

  function update() {
    var kk = k();
    var vContact = kk * S.l;
    var i = ig();
    if (G['m-k']) {
      G['m-k'].innerHTML = U.fmt(kk, 3) + ' <span class="unit">V/m</span>';
      G['m-l'].innerHTML = U.fmt(S.l, 2) + ' <span class="unit">m</span>';
      G['m-vl'].innerHTML = U.fmt(vContact, 3) + ' <span class="unit">V</span>';
      G['m-ig'].innerHTML = (Math.abs(i) >= 1e-3 ? U.fmt(i * 1e3, 2) + ' <span class="unit">mA</span>' : U.fmt(i * 1e6, 1) + ' <span class="unit">µA</span>');
      G['m-ig'].parentElement.className = 'kv' + (atNull() ? ' ok' : ' hl');
    }
    /* comparison panel */
    if (G['m-l1']) {
      G['m-l1'].innerHTML = S.l1 == null ? '—' : U.fmt(S.l1, 2) + ' <span class="unit">m</span>';
      G['m-l2'].innerHTML = S.l2 == null ? '—' : U.fmt(S.l2, 2) + ' <span class="unit">m</span>';
      G['m-e2'].innerHTML = (S.l1 != null && S.l2 != null)
        ? U.fmt(P.emfFromLength(k(), S.l2), 3) + ' <span class="unit">V</span>'
        : '—';
      G['m-ratio'].innerHTML = (S.l1 != null && S.l2 != null)
        ? 'l\u2082/l\u2081 = ' + U.fmt(S.l2 / S.l1, 3) + ' = E\u2082/E\u2081'
        : 'record both nulls';
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = (S.mode === 'standard' ? 'standard cell E\u2081 = 1.500 V' : 'unknown cell E\u2082 = ??? V') +
        ' · k = ' + U.fmt(kk, 3) + ' V/m · l = ' + U.fmt(S.l, 2) + ' m · k·l = ' + U.fmt(vContact, 3) + ' V' +
        (atNull() ? ' · NULL' : '');
    }
    draw();
  }

  /* ------------------------------ drawing ------------------------------ */

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var x0 = 150, x1 = W - 150;
    var yW = H * 0.62;
    var yb = H - 58;
    var l2x = function (l) { return x0 + (x1 - x0) * l / WIRE_L; };

    /* driver battery + return path */
    drawBatteryH(ctx, (x0 + x1) / 2, yb, 'driver ' + U.fmt(S.Vd, 1) + ' V');
    ctx.strokeStyle = C.wire; ctx.lineWidth = 2.4;
    line(ctx, x1, yW, x1, yb);
    line(ctx, x1, yb, (x0 + x1) / 2 + 26, yb);
    line(ctx, (x0 + x1) / 2 - 26, yb, x0, yb);
    line(ctx, x0, yb, x0, yW);

    /* the driver wire (thick) + end labels */
    ctx.strokeStyle = C.ink; ctx.lineWidth = 6;
    line(ctx, x0, yW, x1, yW);
    ctx.fillStyle = C.soft; ctx.font = '700 11px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText('A (0 V)', x0, yW - 14);
    ctx.fillText('B (' + U.fmt(S.Vd, 1) + ' V)', x1, yW - 14);
    ctx.fillStyle = C.gray; ctx.font = '10.5px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('driver wire, ' + WIRE_L.toFixed(2) + ' m, uniform gradient k = ' + U.fmt(k(), 3) + ' V/m', (x0 + x1) / 2, yW + 34);

    /* ruler */
    ctx.strokeStyle = C.gray; ctx.lineWidth = 1.2;
    ctx.fillStyle = C.gray; ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (var q = 0; q <= 8; q++) {
      var m = q * 0.25;
      var rx = l2x(m);
      var major = q % 2 === 0;
      line(ctx, rx, yW + 6, rx, major ? yW + 16 : yW + 12);
      if (major) ctx.fillText(U.fmt(m, 2) + ' m', rx, yW + 19);
    }

    /* cell + galvanometer shelf */
    var shelfY = 96;
    var cellX = 150, galX = 330;
    drawBatteryH(ctx, cellX, shelfY, S.mode === 'standard' ? 'E\u2081 = 1.500 V' : 'E\u2082 = ??? V', true);
    ctx.strokeStyle = C.wire; ctx.lineWidth = 2.4;
    line(ctx, cellX - 26, shelfY, cellX - 60, shelfY);
    line(ctx, cellX - 60, shelfY, cellX - 60, yW - 6);
    line(ctx, cellX + 26, shelfY, galX - 30, shelfY);
    line(ctx, galX + 30, shelfY, galX + 30, 40);
    line(ctx, galX + 30, 40, l2x(S.l), 40);
    line(ctx, l2x(S.l), 40, l2x(S.l), yW - 8);

    drawGalvo(ctx, galX, shelfY, ig(), atNull());

    /* jockey knob */
    ctx.fillStyle = '#fff'; ctx.strokeStyle = C.coralDeep; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(l2x(S.l), 40, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.coralDeep; ctx.font = '700 10.5px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText('jockey l = ' + U.fmt(S.l, 2) + ' m', l2x(S.l), 30);

    /* contact potential marker */
    ctx.fillStyle = C.blueDeep; ctx.font = '600 10.5px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('k·l = ' + U.fmt(k() * S.l, 3) + ' V', l2x(S.l), yW + 40);

    /* driver current dots */
    if (S.running) {
      var iD = S.Vd / 5;                      // visual driver current, A
      var speed = 30 + 34 * Math.min(iD, 1.5);
      var spacing = 42;
      var period = spacing / speed;
      var phase = (S.t % period) / period;
      ctx.fillStyle = 'rgba(255,107,80,.8)';
      [[x0, yW, x1, yW], [x1, yW, x1, yb], [x1, yb, x0, yb], [x0, yb, x0, yW]].forEach(function (sg) {
        var len = Math.hypot(sg[2] - sg[0], sg[3] - sg[1]);
        var n = Math.max(1, Math.floor(len / spacing));
        for (var i = 0; i < n; i++) {
          var f = (i + phase) / n;
          ctx.beginPath();
          ctx.arc(sg[0] + (sg[2] - sg[0]) * f, sg[1] + (sg[3] - sg[1]) * f, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }
  }

  function drawBatteryH(ctx, x, y, label, isCell) {
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - 8, y - 15); ctx.lineTo(x - 8, y + 15); ctx.stroke();
    ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(x + 8, y - 7); ctx.lineTo(x + 8, y + 7); ctx.stroke();
    ctx.strokeStyle = C.wire; ctx.lineWidth = 2.4;
    line(ctx, x - 26, y, x - 8, y);
    line(ctx, x + 8, y, x + 26, y);
    ctx.fillStyle = C.soft; ctx.font = '700 10px Segoe UI, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('+', x - 22, y - 20);
    ctx.fillStyle = isCell ? C.coralDeep : C.coralDeep;
    ctx.font = '700 10.5px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y + 26);
  }

  function drawGalvo(ctx, x, y, i, isNull) {
    ctx.fillStyle = '#fff'; ctx.strokeStyle = C.ink; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(x, y, 27, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = C.gray; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(x, y + 8, 22, -Math.PI * 0.8, -Math.PI * 0.2); ctx.stroke();
    for (var k2 = -2; k2 <= 2; k2++) {
      var a = -Math.PI / 2 + k2 * 0.3;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 22, y + 8 + Math.sin(a) * 22);
      ctx.lineTo(x + Math.cos(a) * (k2 === 0 ? 15 : 18), y + 8 + Math.sin(a) * (k2 === 0 ? 15 : 18));
      ctx.stroke();
    }
    var frac = U.clamp(i / 1e-3, -1, 1);
    var ang = -Math.PI / 2 + frac * (50 * Math.PI / 180);
    ctx.strokeStyle = isNull ? C.mintDeep : C.coralDeep;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    ctx.lineTo(x + Math.cos(ang) * 21, y + 8 + Math.sin(ang) * 21);
    ctx.stroke();
    ctx.fillStyle = C.ink;
    ctx.beginPath(); ctx.arc(x, y + 8, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.soft; ctx.font = '700 9.5px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('galvo', x, y + 22);
    if (isNull) {
      ctx.fillStyle = C.mintDeep; ctx.font = '700 10px ui-monospace, monospace';
      ctx.fillText('NULL', x + 30, y - 10);
    }
  }

  function line(ctx, x1, y1, x2, y2) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }

  /* ------------------------------ quiz ------------------------------ */

  function quiz() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'The potentiometer — check your understanding',
      questions: [
        {
          q: 'The galvanometer reads zero when the jockey sits at length l because',
          options: ['the wire resistance there equals the cell resistance', 'the wire potential k·l exactly equals the cell EMF, so nothing drives current', 'the cell is disconnected', 'the driver battery is off'],
          answer: 1,
          explain: 'The cell is wired in opposition to the wire. When the potential of the contact point (k·l, measured from the zero end) matches the EMF, the net voltage around the cell loop is zero — no current, no deflection.'
        },
        {
          q: 'Compared with a voltmeter, the potentiometer measures a cell\u2019s EMF better because at balance it',
          options: ['draws a huge current', 'draws no current from the cell, so it reads the true EMF and not a reduced terminal voltage', 'averages many readings', 'uses a stronger battery'],
          answer: 1,
          explain: 'A voltmeter must draw some current, and the cell\u2019s internal resistance then drops the terminal voltage below the EMF. The null method draws zero current — the reading is the EMF itself.'
        },
        {
          q: 'A 1.5 V standard cell balances at 1.50 m and an unknown cell at 1.20 m on the same wire. The unknown EMF is',
          options: ['1.20 V', '1.25 V', '1.44 V', '1.88 V'],
          answer: 0,
          explain: 'E₂/E₁ = l₂/l₁ = 1.20/1.50 = 0.8, so E₂ = 0.8 × 1.5 V = 1.20 V. The gradient cancels in the ratio — no calibrated voltmeter needed.'
        },
        {
          q: 'You double the driver voltage (gradient k doubles). The balance length of a given cell will',
          options: ['double', 'halve', 'stay the same', 'become zero'],
          answer: 1,
          explain: 'l = E/k: a steeper gradient reaches the cell\u2019s EMF over a shorter length. That is also why the driver voltage never appears in the ratio method.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }
})(window.NERDLYY = window.NERDLYY || {});
