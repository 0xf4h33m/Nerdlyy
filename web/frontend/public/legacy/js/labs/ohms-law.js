/* Nerdlyy — Ohm's Law Lab (Chapter 9): V-I characterization bench.
   Choose a component (ohmic resistor, filament lamp, diode), sweep the
   terminal voltage, record meter readings into a table and watch the V-I
   graph assemble itself: straight line, flattening curve, one-way valve.
   Physics lives in js/physics/ohms-law.js (pure); this file is rendering
   + UI only. */
(function (N) {
  'use strict';
  var U = N.utils, K = N.labkit;
  var P = N.physics.ohmsLaw;
  var LAB = 'ohms-law';

  var C = {
    ink: '#172747', soft: '#3E4F6D', gray: '#4A5A75',
    coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#8DB5F4', blueDeep: '#5B8DEF',
    mintDeep: '#1E9E7B', wire: '#2B3B5C'
  };

  var SWEEPS = {
    resistor: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    lamp: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    diode: [-6, -3, -1, -0.5, 0, 0.3, 0.5, 0.6, 0.65, 0.7, 0.75, 0.8, 0.9, 1.0, 1.2, 1.5, 2, 3, 5, 8, 12]
  };
  var COMP_COLORS = { resistor: '#FF6B50', lamp: '#5B8DEF', diode: '#1E9E7B' };
  var COMP_LABELS = { resistor: 'Ohmic resistor (300 Ω)', lamp: 'Filament lamp', diode: 'Semiconductor diode' };

  var S = {
    comp: 'resistor',
    V: 3.0,
    data: { resistor: [], lamp: [], diode: [] },
    t: 0, running: false
  };
  var G = {}, loop, graph;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'sim-badge', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result',
     'm-v', 'm-i', 'm-r', 'm-comp', 'data-body', 'data-cap',
     'btn-record', 'btn-sweep', 'btn-clear'
    ].forEach(function (id) { G[id] = document.getElementById(id); });
    init();
    K.completeButton(LAB);
    window.addEventListener('pagehide', function () { if (loop) loop.stop(); if (graph) graph.destroy(); });
  });

  function init() {
    [['btn-comp-resistor', 'resistor'], ['btn-comp-lamp', 'lamp'], ['btn-comp-diode', 'diode']].forEach(function (pair) {
      var b = document.getElementById(pair[0]);
      if (b) b.addEventListener('click', function () {
        S.comp = pair[1];
        setCompButtons();
        update();
      });
    });
    setCompButtons();

    K.bindSlider('V', function (v) { S.V = v; update(); }, function (v) { return U.fmt(v, 1) + ' V'; });

    if (G['btn-record']) G['btn-record'].addEventListener('click', record);
    if (G['btn-sweep']) G['btn-sweep'].addEventListener('click', sweep);
    if (G['btn-clear']) G['btn-clear'].addEventListener('click', function () {
      S.data[S.comp] = [];
      U.toast('Cleared the ' + compName() + ' readings.', 'info');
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
        loop.stop(); S.running = false; S.t = 0; S.V = 3.0;
        var sl = document.getElementById('V');
        if (sl) { sl.value = 3.0; sl.dispatchEvent(new Event('input')); }
        btns.set('idle'); update();
        U.toast('Bench reset to 3.0 V — recorded readings kept.', 'info');
      }
    });
    btns.set('idle');

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: P.resistorCurrent(9) * 1000, unit: 'mA', digits: 1,
          note: 'Ohmic resistor: I = V/R = 9.0 V / 300 Ω = 0.030 A = 30 mA. Set the resistor at 9.0 V on the bench to see the meters agree — then try the same voltage on the lamp and diode.'
        };
      }
    });

    quiz();
    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('resize', draw);
    update();
  }

  function setCompButtons() {
    [['btn-comp-resistor', 'resistor'], ['btn-comp-lamp', 'lamp'], ['btn-comp-diode', 'diode']].forEach(function (pair) {
      var b = document.getElementById(pair[0]);
      if (b) b.className = 'btn ' + (S.comp === pair[1] ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
    });
  }
  function compName() { return COMP_LABELS[S.comp]; }
  function currentI() { return P.componentCurrent(S.comp, S.V); }

  /* ------------------------------ data ------------------------------ */

  function record() {
    var row = { V: S.V, I: currentI() };
    var dup = S.data[S.comp].some(function (r) { return Math.abs(r.V - row.V) < 1e-9; });
    if (dup) { U.toast('Already recorded at ' + U.fmt(S.V, 1) + ' V.', 'warn'); return; }
    S.data[S.comp].push(row);
    U.toast('Recorded: ' + U.fmt(row.V, 1) + ' V, ' + U.fmt(row.I * 1000, 1) + ' mA.', 'ok');
    update();
  }

  function sweep() {
    SWEEPS[S.comp].forEach(function (v) {
      if (!S.data[S.comp].some(function (r) { return Math.abs(r.V - v) < 1e-9; })) {
        S.data[S.comp].push({ V: v, I: P.componentCurrent(S.comp, v) });
      }
    });
    U.toast('Swept 0–12 V and filled the table for the ' + compName() + '.', 'ok');
    update();
  }

  /* ------------------------------ update ------------------------------ */

  function update() {
    var I = currentI();
    var R = P.resistanceFromVI(S.V, I);
    if (G['m-v']) {
      G['m-comp'].textContent = compName();
      G['m-v'].innerHTML = U.fmt(S.V, 1) + ' <span class="unit">V</span>';
      G['m-i'].innerHTML = U.fmt(I * 1000, I * 1000 >= 100 ? 0 : 1) + ' <span class="unit">mA</span>';
      G['m-r'].innerHTML = isFinite(R) ? U.fmt(R, R >= 100 ? 0 : 1) + ' <span class="unit">Ω</span>' : '—';
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = compName() + ' · V = ' + U.fmt(S.V, 1) + ' V · I = ' +
        U.fmt(I * 1000, 1) + ' mA · R = V/I = ' + (isFinite(R) ? U.fmt(R, 1) + ' Ω' : 'no conduction');
    }
    if (G['data-cap']) G['data-cap'].textContent = compName() + ' — ' + S.data[S.comp].length + ' recorded reading' + (S.data[S.comp].length === 1 ? '' : 's');

    /* table */
    if (G['data-body']) {
      G['data-body'].innerHTML = S.data[S.comp].map(function (r) {
        var rr = P.resistanceFromVI(r.V, r.I);
        return '<tr><td>' + U.fmt(r.V, 2) + ' V</td>' +
          '<td>' + U.fmt(r.I * 1000, Math.abs(r.I * 1000) >= 100 ? 0 : 1) + ' mA</td>' +
          '<td>' + (isFinite(rr) ? U.fmt(rr, rr >= 100 ? 0 : 1) + ' Ω' : '—') + '</td></tr>';
      }).join('') || '<tr><td colspan="3" class="txt muted" style="text-align:center">No readings yet — set a voltage and press Record reading.</td></tr>';
    }

    /* graph: every component that has data */
    if (graph) {
      var series = [];
      Object.keys(S.data).forEach(function (k) {
        var pts = S.data[k].slice().sort(function (a, b) { return a.V - b.V; })
          .map(function (r) { return { x: r.V, y: r.I * 1000 }; });
        if (pts.length) series.push({ points: pts, color: COMP_COLORS[k], label: COMP_LABELS[k] });
      });
      if (!series.length) {
        series = [{ points: [{ x: 0, y: 0 }, { x: 12, y: 0 }], color: 'rgba(141,153,173,.0)' }];
      }
      graph.setSeries(series, { xLabel: 'terminal voltage V (V)', yLabel: 'current I (mA)' });
      graph.setMarker(S.V, I * 1000, C.ink);
      graph.draw();
    }
    draw();
  }

  /* ------------------------------ drawing ------------------------------ */

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var I = currentI();
    var L = 96, R = W - 60, T = 118, B = H - 66;
    var cx = (L + R) / 2;

    drawBattery(ctx, L, T, B, S.V);
    wire(ctx, L, T, cx - 62, T);
    wire(ctx, cx + 62, T, R, T);
    wire(ctx, R, T, R, B);
    wire(ctx, R, B, L, B);
    wire(ctx, L, B, L, T + 30);

    /* component under test */
    if (S.comp === 'resistor') drawResistor(ctx, cx, T, 'R = 300 Ω');
    else if (S.comp === 'lamp') drawLampSym(ctx, cx, T);
    else drawDiodeSym(ctx, cx, T);

    /* voltmeter across the component */
    voltmeter(ctx, cx, T - 64, S.V);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = C.gray; ctx.lineWidth = 1.4;
    line(ctx, cx - 52, T, cx - 52, T - 64 + 14);
    line(ctx, cx + 52, T, cx + 52, T - 64 + 14);
    ctx.restore();

    /* ammeter in the bottom wire */
    ammeter(ctx, cx, B, I);

    /* current dots (conventional direction) */
    var imA = I * 1000;
    var speed = 22 + 0.55 * Math.min(Math.abs(imA), 700);
    var spacing = 46;
    var period = spacing / speed;
    var phase = (S.t % period) / period;
    var dir = I >= 0 ? 1 : -1;
    var segs = [
      [L, T, R, T], [R, T, R, B], [R, B, L, B], [L, B, L, T]
    ];
    if (Math.abs(I) > 1e-9) {
      ctx.fillStyle = 'rgba(255,107,80,.8)';
      segs.forEach(function (sg) {
        var x1 = dir > 0 ? sg[0] : sg[2], y1 = dir > 0 ? sg[1] : sg[3];
        var x2 = dir > 0 ? sg[2] : sg[0], y2 = dir > 0 ? sg[3] : sg[1];
        var len = Math.hypot(x2 - x1, y2 - y1);
        var n = Math.max(1, Math.floor(len / spacing));
        for (var i = 0; i < n; i++) {
          var f = (i + phase) / n;
          ctx.beginPath();
          ctx.arc(x1 + (x2 - x1) * f, y1 + (y2 - y1) * f, 2.6, 0, Math.PI * 2); ctx.fill();
        }
      });
    } else {
      ctx.fillStyle = C.gray; ctx.font = '600 11px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText('open circuit — no current', cx, B + 26);
    }
  }

  function wire(ctx, x1, y1, x2, y2) {
    ctx.strokeStyle = C.wire; ctx.lineWidth = 2.4;
    line(ctx, x1, y1, x2, y2);
  }

  function drawBattery(ctx, x, T, B, V) {
    var cy = (T + B) / 2;
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - 15, cy - 18); ctx.lineTo(x + 15, cy - 18); ctx.stroke();
    ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(x - 8, cy); ctx.lineTo(x + 8, cy); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - 15, cy + 18); ctx.lineTo(x + 15, cy + 18); ctx.stroke();
    ctx.fillStyle = C.soft; ctx.font = '700 10px Segoe UI, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('+', x + 20, cy - 18);
    ctx.fillText('−', x + 20, cy + 2);
    ctx.fillStyle = C.coralDeep; ctx.font = '700 12px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('supply', x - 34, cy + 28);
    ctx.fillText(U.fmt(V, 1) + ' V', x - 34, cy + 43);
  }

  function drawResistor(ctx, x, y, label) {
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = C.coral; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.rect(x - 46, y - 13, 92, 26); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '700 11px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y + 1);
  }

  function drawLampSym(ctx, x, y) {
    ctx.fillStyle = '#fff'; ctx.strokeStyle = C.ink; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(x, y, 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = C.gray; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 6); ctx.lineTo(x - 4, y + 6); ctx.lineTo(x + 4, y - 6); ctx.lineTo(x + 10, y + 6);
    ctx.stroke();
    ctx.fillStyle = C.soft; ctx.font = '600 10px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('filament lamp', x, y + 23);
  }

  function drawDiodeSym(ctx, x, y) {
    ctx.strokeStyle = C.ink; ctx.fillStyle = C.mintDeep; ctx.lineWidth = 2.2;
    ctx.beginPath();                                   // triangle pointing right (anode left)
    ctx.moveTo(x - 30, y - 14); ctx.lineTo(x - 30, y + 14); ctx.lineTo(x - 4, y);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();                                   // cathode bar
    ctx.moveTo(x - 4, y - 16); ctx.lineTo(x - 4, y + 16);
    ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = C.soft; ctx.font = '600 10px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('diode — conducts →', x - 8, y + 20);
  }

  function voltmeter(ctx, x, y, V) {
    ctx.fillStyle = '#fff'; ctx.strokeStyle = C.blueDeep; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.blueDeep; ctx.font = '700 12px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('V', x, y + 1);
    ctx.fillStyle = C.blueDeep; ctx.font = '700 11px ui-monospace, monospace';
    ctx.textBaseline = 'top';
    ctx.fillText(U.fmt(V, 1) + ' V', x, y + 18);
  }

  function ammeter(ctx, x, y, I) {
    ctx.fillStyle = '#fff'; ctx.strokeStyle = C.coralDeep; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.coralDeep; ctx.font = '700 12px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('A', x, y + 1);
    ctx.fillStyle = C.coralDeep; ctx.font = '700 11px ui-monospace, monospace';
    ctx.textBaseline = 'top';
    ctx.fillText(U.fmt(I * 1000, Math.abs(I * 1000) >= 100 ? 0 : 1) + ' mA', x, y + 19);
  }

  function line(ctx, x1, y1, x2, y2) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }

  /* ------------------------------ quiz ------------------------------ */

  function quiz() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Ohm\u2019s law — check your understanding',
      questions: [
        {
          q: 'A component is ohmic if its V–I graph is',
          options: ['any curve through the origin', 'a straight line through the origin (constant R)', 'always horizontal', 'a straight line with a nonzero intercept'],
          answer: 1,
          explain: 'Ohm\u2019s law V = IR with constant R is exactly the equation of a straight line through the origin. The resistor\u2019s 13-point sweep in this lab is that line; slope = 1/R.'
        },
        {
          q: 'The filament lamp\u2019s V–I curve flattens at higher voltages because',
          options: ['the wire gets thinner', 'its resistance rises as the filament heats up', 'electrons run out', 'the battery weakens'],
          answer: 1,
          explain: 'More voltage → more power → hotter filament → lattice ions vibrate more → resistance climbs (here 10 Ω cold to 70 Ω at 12 V). Each extra volt therefore delivers less extra current.'
        },
        {
          q: 'With the supply reversed (negative V), the diode passes',
          options: ['the same current as forward', 'half the current', 'essentially zero current', 'an infinite current'],
          answer: 2,
          explain: 'A diode conducts only forward and only above about 0.7 V. Reverse-bias it in the lab and the ammeter stays at 0 mA — the one-way valve of electronics (idealized here as perfectly open in reverse).'
        },
        {
          q: 'A student records 9.0 V across a component with 30 mA through it. The resistance is',
          options: ['0.27 Ω', '270 Ω', '300 Ω', '3 kΩ'],
          answer: 2,
          explain: 'R = V/I = 9.0 / 0.030 = 300 Ω. The table\u2019s third column computes exactly this for every reading — watch it stay fixed for the resistor and grow for the lamp.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }
})(window.NERDLYY = window.NERDLYY || {});
