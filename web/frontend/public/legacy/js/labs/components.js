/* Nerdlyy — Thermistor & LDR Lab (Chapter 9): sensor characterization
   bench. Heat an NTC thermistor (R falls steeply), shine light on an LDR
   (R falls with lux), then wire either sensor into a potential divider
   and read V_out = V·R2/(R1+R2) live — the standard sensor circuit.
   Physics lives in js/physics/components.js (pure); this file is
   rendering + UI only. */
(function (N) {
  'use strict';
  var U = N.utils, K = N.labkit;
  var P = N.physics.components;
  var LAB = 'components';

  var C = {
    ink: '#172747', soft: '#3E4F6D', gray: '#4A5A75',
    coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#8DB5F4', blueDeep: '#5B8DEF',
    mintDeep: '#1E9E7B', wire: '#2B3B5C'
  };

  var S = {
    mode: 'thermistor',      // 'thermistor' | 'ldr' | 'divider'
    T: 25,                   // °C
    luxExp: 1,               // lux = 10^luxExp
    R1: 10,                  // kΩ, fixed divider arm
    V: 9,                    // V, divider supply
    dividerSensor: 'thermistor',
    t: 0, running: false
  };
  var G = {}, loop, graph;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'graph-cap', 'sim-badge', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result',
     'm-r', 'm-t', 'm-lux', 'm-vout',
     'field-T', 'field-lux', 'field-R1', 'field-V', 'field-sensor',
     'btn-thermistor', 'btn-ldr', 'btn-divider'
    ].forEach(function (id) { G[id] = document.getElementById(id); });
    init();
    K.completeButton(LAB);
    window.addEventListener('pagehide', function () { if (loop) loop.stop(); if (graph) graph.destroy(); });
  });

  function init() {
    [['btn-thermistor', 'thermistor'], ['btn-ldr', 'ldr'], ['btn-divider', 'divider']].forEach(function (pair) {
      var b = G[pair[0]];
      if (b) b.addEventListener('click', function () { S.mode = pair[1]; setModeButtons(); update(); });
    });
    setModeButtons();

    var sel = document.getElementById('sensor');
    if (sel) sel.addEventListener('change', function () { S.dividerSensor = sel.value; update(); });

    K.bindSlider('T', function (v) { S.T = v; update(); }, function (v) { return U.fmt(v, 0) + ' °C'; });
    K.bindSlider('lux', function (v) { S.luxExp = v; update(); }, function (v) { return U.fmt(luxOf(v), 0) + ' lux'; });
    K.bindSlider('R1', function (v) { S.R1 = v; update(); }, function (v) { return U.fmt(v, 0) + ' kΩ'; });
    K.bindSlider('V', function (v) { S.V = v; update(); }, function (v) { return U.fmt(v, 0) + ' V'; });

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
        S.mode = 'thermistor'; S.T = 25; S.luxExp = 1; S.R1 = 10; S.V = 9; S.dividerSensor = 'thermistor';
        ['T', 'lux', 'R1', 'V'].forEach(function (id) {
          var s2 = document.getElementById(id);
          if (s2) { s2.value = { T: 25, lux: 1, R1: 10, V: 9 }[id]; s2.dispatchEvent(new Event('input')); }
        });
        var sel2 = document.getElementById('sensor');
        if (sel2) sel2.value = 'thermistor';
        setModeButtons();
        btns.set('idle'); update();
      }
    });
    btns.set('idle');

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: P.dividerV(9, 10000, P.thermistorR(60)), unit: 'V', digits: 2,
          note: 'At 60 °C the thermistor has fallen to 5 kΩ, so V_out = 9 × 5/(10+5) = 3 V. (At 25 °C it sits at 4.5 V — the divider converts the resistance swing into a voltage swing.)'
        };
      }
    });

    quiz();
    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('resize', draw);
    update();
  }

  function setModeButtons() {
    [['btn-thermistor', 'thermistor'], ['btn-ldr', 'ldr'], ['btn-divider', 'divider']].forEach(function (pair) {
      var b = G[pair[0]];
      if (b) b.className = 'btn ' + (S.mode === pair[1] ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
    });
    /* show only the sliders the current mode needs */
    if (G['field-T']) G['field-T'].style.display = (S.mode === 'ldr') ? 'none' : '';
    if (G['field-lux']) G['field-lux'].style.display = (S.mode === 'thermistor') ? 'none' : '';
    if (G['field-R1']) G['field-R1'].style.display = (S.mode === 'divider') ? '' : 'none';
    if (G['field-V']) G['field-V'].style.display = (S.mode === 'divider') ? '' : 'none';
    if (G['field-sensor']) G['field-sensor'].style.display = (S.mode === 'divider') ? '' : 'none';
  }

  function luxOf(exp) { return Math.pow(10, exp); }
  function lux() { return luxOf(S.luxExp); }
  function thermR() { return P.thermistorR(S.T); }
  function ldrResistance() { return P.ldrR(lux()); }
  function sensorR() {
    if (S.mode === 'ldr') return ldrResistance();
    if (S.mode === 'divider') return S.dividerSensor === 'ldr' ? ldrResistance() : thermR();
    return thermR();
  }
  function vout() { return P.dividerV(S.V, S.R1 * 1000, sensorR()); }

  function fmtR(R) {
    if (!isFinite(R)) return '—';
    if (R >= 1e5) return U.fmt(R / 1000, 0);
    if (R >= 1e4) return U.fmt(R / 1000, 1);
    return U.fmt(R / 1000, 2);
  }

  /* ------------------------------ update ------------------------------ */

  function update() {
    var R = sensorR();
    if (G['m-r']) {
      G['m-r'].innerHTML = fmtR(R) + ' <span class="unit">kΩ</span>';
      G['m-t'].innerHTML = U.fmt(S.T, 0) + ' <span class="unit">°C</span>';
      G['m-lux'].innerHTML = U.fmt(lux(), 0) + ' <span class="unit">lux</span>';
      G['m-vout'].innerHTML = S.mode === 'divider'
        ? U.fmt(vout(), 2) + ' <span class="unit">V</span>'
        : '<span class="muted">divider mode</span>';
    }
    if (G['sim-badge']) {
      if (S.mode === 'thermistor') G['sim-badge'].textContent = 'NTC thermistor · T = ' + U.fmt(S.T, 0) + ' °C · R = ' + fmtR(R) + ' kΩ';
      else if (S.mode === 'ldr') G['sim-badge'].textContent = 'LDR · ' + U.fmt(lux(), 0) + ' lux · R = ' + fmtR(R) + ' kΩ';
      else G['sim-badge'].textContent = 'divider · ' + (S.dividerSensor === 'ldr' ? 'LDR ' + U.fmt(lux(), 0) + ' lux' : 'thermistor ' + U.fmt(S.T, 0) + ' °C') +
        ' · R_sensor = ' + fmtR(R) + ' kΩ · V_out = ' + U.fmt(vout(), 2) + ' V';
    }
    updateGraph();
    draw();
  }

  function updateGraph() {
    if (!graph) return;
    var series, meta, mx, my;
    if (S.mode === 'thermistor') {
      var pts = [];
      for (var i = 0; i <= 40; i++) {
        var T = 100 * i / 40;
        pts.push({ x: T, y: P.thermistorR(T) / 1000 });
      }
      series = [{ points: pts, color: '#FF6B50', label: 'NTC thermistor' }];
      meta = { xLabel: 'temperature T (°C)', yLabel: 'resistance R (kΩ)' };
      mx = S.T; my = thermR() / 1000;
      if (G['graph-cap']) G['graph-cap'].textContent = 'R falls by half for every ~35 °C: 18.3 kΩ at 0 °C → 10 kΩ at 25 °C → 5 kΩ at 60 °C → 2.66 kΩ at 100 °C';
    } else if (S.mode === 'ldr') {
      var pts2 = [];
      for (var j = 0; j <= 60; j++) {
        var lx = Math.pow(10, j / 20);        // 1 → 1000 lux, log-spaced sample points
        pts2.push({ x: lx, y: P.ldrR(lx) / 1000 });
      }
      series = [{ points: pts2, color: '#5B8DEF', label: 'LDR' }];
      meta = { xLabel: 'light level (lux)', yLabel: 'resistance R (kΩ)' };
      mx = lux(); my = ldrResistance() / 1000;
      if (G['graph-cap']) G['graph-cap'].textContent = 'each decade of brightness divides R by 10^0.8 ≈ 6.3: 631 kΩ at 1 lux → 100 kΩ at 10 lux → 15.8 kΩ at 100 lux → 2.5 kΩ at 1000 lux';
    } else {
      var pts3 = [];
      if (S.dividerSensor === 'thermistor') {
        for (var m = 0; m <= 40; m++) {
          var T2 = 100 * m / 40;
          pts3.push({ x: T2, y: P.dividerV(S.V, S.R1 * 1000, P.thermistorR(T2)) });
        }
        meta = { xLabel: 'temperature T (°C)', yLabel: 'output voltage V_out (V)' };
        mx = S.T; my = vout();
        series = [
          { points: pts3, color: '#1E9E7B', label: 'V_out vs T' },
          { points: [{ x: 0, y: S.V / 2 }, { x: 100, y: S.V / 2 }], color: '#4A5A75', dashed: true, label: 'V/2 (R sensor = R₁)' }
        ];
      } else {
        for (var n = 0; n <= 60; n++) {
          var lx2 = Math.pow(10, n / 20);
          pts3.push({ x: lx2, y: P.dividerV(S.V, S.R1 * 1000, P.ldrR(lx2)) });
        }
        meta = { xLabel: 'light level (lux)', yLabel: 'output voltage V_out (V)' };
        mx = lux(); my = vout();
        series = [
          { points: pts3, color: '#1E9E7B', label: 'V_out vs lux' },
          { points: [{ x: 1, y: S.V / 2 }, { x: 1000, y: S.V / 2 }], color: '#4A5A75', dashed: true, label: 'V/2 (R sensor = R₁)' }
        ];
      }
      if (G['graph-cap']) G['graph-cap'].textContent = 'the divider turns the sensor\u2019s resistance swing into a voltage swing a meter or microcontroller can read';
    }
    graph.setSeries(series, meta);
    graph.setMarker(mx, my, C.ink);
    graph.draw();
  }

  /* ------------------------------ drawing ------------------------------ */

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    if (S.mode === 'thermistor') drawThermistor(ctx, W, H);
    else if (S.mode === 'ldr') drawLDR(ctx, W, H);
    else drawDivider(ctx, W, H);
  }

  function drawThermistor(ctx, W, H) {
    var R = thermR();
    var cx = W * 0.44, top = 70, bh = 200, bw = 220;
    var y0 = top, y1 = top + bh;

    /* beaker + water tinted by temperature */
    var warm = U.clamp((S.T - 25) / 75, 0, 1);
    ctx.fillStyle = 'rgba(' + Math.round(141 + 100 * warm) + ',' + Math.round(184 - 60 * warm) + ',' + Math.round(244 - 150 * warm) + ',.38)';
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2.4;
    roundRect(ctx, cx - bw / 2, y0, bw, bh, 12);
    ctx.fill(); ctx.stroke();
    /* water surface line */
    ctx.strokeStyle = 'rgba(23,39,71,.35)'; ctx.lineWidth = 1.4;
    line(ctx, cx - bw / 2 + 6, y0 + 26, cx + bw / 2 - 6, y0 + 26);

    /* thermometer */
    var thx = cx - bw / 2 + 34;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = C.gray; ctx.lineWidth = 1.6;
    roundRect(ctx, thx - 5, y0 + 40, 10, bh - 80, 5); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(thx, y1 - 28, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    var frac = S.T / 100;
    ctx.fillStyle = C.coralDeep;
    ctx.beginPath(); ctx.arc(thx, y1 - 28, 6, 0, Math.PI * 2); ctx.fill();
    var mercH = (bh - 95) * frac;
    ctx.fillRect(thx - 3, y1 - 34 - mercH, 6, mercH);
    ctx.fillStyle = C.gray; ctx.font = '9px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('100', thx + 10, y0 + 46);
    ctx.fillText('50', thx + 10, y0 + 46 + (bh - 95) * 0.5);
    ctx.fillText('0', thx + 10, y1 - 34);

    /* NTC thermistor symbol in the bath */
    var sy = (y0 + y1) / 2 + 14;
    ctx.strokeStyle = C.wire; ctx.lineWidth = 2.2;
    line(ctx, cx + 46, sy - 40, cx + 46, sy - 11);
    line(ctx, cx + 46, sy + 11, cx + 46, sy + 46);
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = C.coral; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.rect(cx + 20, sy - 11, 52, 22); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
    line(ctx, cx + 14, sy + 16, cx + 78, sy - 16);        // the NTC slash
    ctx.fillStyle = '#fff'; ctx.font = '700 9px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText('NTC', cx + 46, sy - 14);

    /* heat waves when running */
    if (S.running && S.T > 28) {
      ctx.strokeStyle = 'rgba(217,79,56,' + (0.25 + 0.6 * warm) + ')';
      ctx.lineWidth = 2;
      for (var w = 0; w < 3; w++) {
        var hx = cx - 60 + w * 60;
        ctx.beginPath();
        for (var s = 0; s <= 16; s++) {
          var yy = y1 + 16 + s * 3.2;
          var xx = hx + Math.sin(s * 0.8 + S.t * 4 + w * 2) * 5;
          if (s === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
        }
        ctx.stroke();
      }
    }

    /* ohmmeter */
    var my = H - 54;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = C.coralDeep; ctx.lineWidth = 2.4;
    roundRect(ctx, cx - 95, my, 190, 42, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.coralDeep; ctx.font = '700 16px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('R = ' + fmtR(R) + ' kΩ', cx, my + 15);
    ctx.fillStyle = C.soft; ctx.font = '600 9.5px ui-monospace, monospace';
    ctx.fillText('OHMMETER · T = ' + U.fmt(S.T, 0) + ' °C', cx, my + 33);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = C.coralDeep; ctx.lineWidth = 1.4;
    line(ctx, cx + 46, sy + 46, cx + 46, my);
    line(ctx, cx - 46, my, cx - 46, y1 + 10);
    line(ctx, cx - 46, y1 + 10, cx - 46, sy);
    ctx.strokeStyle = C.wire; ctx.lineWidth = 2.2;
    line(ctx, cx - 46, sy, cx + 20, sy);
    ctx.restore();

    ctx.fillStyle = C.gray; ctx.font = '10.5px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('water bath (drag the temperature slider)', cx - bw / 2, y1 + 42);
  }

  function drawLDR(ctx, W, H) {
    var R = ldrResistance();
    var cx = W * 0.42, cy = H * 0.46;
    var bright = U.clamp((S.luxExp) / 3, 0, 1);

    /* lamp with rays */
    var lx = W * 0.80, ly = 64;
    if (bright > 0.03) {
      var g = ctx.createRadialGradient(lx, ly, 4, lx, ly, 30 + 90 * bright);
      g.addColorStop(0, 'rgba(255,196,80,' + (0.25 + 0.6 * bright) + ')');
      g.addColorStop(1, 'rgba(255,196,80,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(lx, ly, 30 + 90 * bright, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff'; ctx.strokeStyle = C.ink; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(lx, ly, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#E8912B'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(lx - 8, ly - 4); ctx.lineTo(lx - 3, ly + 5); ctx.lineTo(lx + 3, ly - 4); ctx.lineTo(lx + 8, ly + 5); ctx.stroke();
    /* rays toward the LDR */
    ctx.strokeStyle = 'rgba(230,160,40,' + (0.25 + 0.6 * bright) + ')';
    ctx.lineWidth = 1.6;
    for (var r = 0; r < 3; r++) {
      var off = (r - 1) * 26;
      ctx.beginPath();
      ctx.moveTo(lx - 24, ly + 18 + off * 0.4);
      ctx.lineTo(cx + 40, cy - 12 + off);
      ctx.stroke();
    }
    ctx.fillStyle = C.gray; ctx.font = '10.5px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('lamp · ' + U.fmt(lux(), 0) + ' lux', lx, ly + 24);

    /* LDR symbol: circle with two incoming arrows */
    ctx.fillStyle = '#fff'; ctx.strokeStyle = C.ink; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2B3B5C';
    ctx.fillRect(cx - 16, cy - 5, 12, 10);
    ctx.fillRect(cx + 4, cy - 5, 12, 10);
    ctx.strokeStyle = C.wire; ctx.lineWidth = 2.2;
    line(ctx, cx - 30, cy, cx - 74, cy);
    line(ctx, cx + 30, cy, cx + 74, cy);
    /* light arrows entering the circle */
    ctx.strokeStyle = '#C98A1B'; ctx.fillStyle = '#C98A1B'; ctx.lineWidth = 2.2;
    [[-1, -1], [1, -1]].forEach(function (d) {
      var ax = cx + d[0] * 26, ay = cy + d[1] * 26 + (d[0] > 0 ? 22 : 22);
      var dx = -d[0] * 14, dy = -14;
      line(ctx, ax, ay, ax + dx, ay + dy);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax - dx * 0.45 - dy * 0.2, ay - dy * 0.45 + dx * 0.2);
      ctx.lineTo(ax - dx * 0.45 + dy * 0.2, ay - dy * 0.45 - dx * 0.2);
      ctx.closePath(); ctx.fill();
    });
    ctx.fillStyle = C.soft; ctx.font = '700 11px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('LDR', cx, cy + 36);

    /* ohmmeter */
    var my = H - 54;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = C.coralDeep; ctx.lineWidth = 2.4;
    roundRect(ctx, cx - 95, my, 190, 42, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.coralDeep; ctx.font = '700 16px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('R = ' + fmtR(R) + ' kΩ', cx, my + 15);
    ctx.fillStyle = C.soft; ctx.font = '600 9.5px ui-monospace, monospace';
    ctx.fillText('OHMMETER · ' + U.fmt(lux(), 0) + ' lux', cx, my + 33);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = C.coralDeep; ctx.lineWidth = 1.4;
    line(ctx, cx - 74, cy, cx - 74, my);
    line(ctx, cx + 74, cy, cx + 74, my);
    ctx.restore();
  }

  function drawDivider(ctx, W, H) {
    var R = sensorR();
    var vo = vout();
    var L = 110, Rr = W - 150, T = 96, B = H - 110;
    var isLDR = S.dividerSensor === 'ldr';

    /* battery */
    drawBatteryH(ctx, L - 44, (T + B) / 2, U.fmt(S.V, 0) + ' V');
    ctx.strokeStyle = C.wire; ctx.lineWidth = 2.4;
    line(ctx, L - 44, T, L - 44, (T + B) / 2 - 18);
    line(ctx, L - 44, (T + B) / 2 + 18, L - 44, B);
    line(ctx, L - 44, T, (L + Rr) / 2 - 34, T);
    line(ctx, (L + Rr) / 2 + 34, T, Rr, T);
    line(ctx, Rr, T, Rr, B);
    line(ctx, Rr, B, L - 44, B);
    line(ctx, L - 44, B, L - 44, T + 30);

    /* fixed resistor R1 (top) */
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = C.coral; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.rect((L + Rr) / 2 - 34, T - 13, 68, 26); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '700 10.5px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('R\u2081 = ' + U.fmt(S.R1, 0) + ' kΩ', (L + Rr) / 2, T + 1);

    /* sensor (bottom) */
    ctx.strokeStyle = isLDR ? C.blueDeep : C.coral;
    ctx.beginPath(); ctx.rect((L + Rr) / 2 - 40, B - 13, 80, 26); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '700 10px ui-monospace, monospace';
    ctx.fillText((isLDR ? 'LDR ' + U.fmt(lux(), 0) + ' lux' : 'NTC ' + U.fmt(S.T, 0) + ' °C') + ' · ' + fmtR(R) + ' kΩ', (L + Rr) / 2, B + 1);

    /* nodes */
    node(ctx, Rr, T, '');
    node(ctx, Rr, B, '');

    /* V_out bracket */
    ctx.strokeStyle = C.mintDeep; ctx.lineWidth = 2.2;
    line(ctx, Rr + 8, T, Rr + 34, T);
    line(ctx, Rr + 8, B, Rr + 34, B);
    line(ctx, Rr + 34, T, Rr + 34, (T + B) / 2 - 8);
    ctx.beginPath();
    ctx.moveTo(Rr + 34, (T + B) / 2 - 8);
    ctx.lineTo(Rr + 27, (T + B) / 2 - 20);
    ctx.lineTo(Rr + 41, (T + B) / 2 - 20);
    ctx.closePath();
    ctx.fillStyle = C.mintDeep; ctx.fill();
    ctx.fillStyle = C.mintDeep; ctx.font = '700 15px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('V_out = ' + U.fmt(vo, 2) + ' V', Rr + 48, (T + B) / 2);
    ctx.fillStyle = C.soft; ctx.font = '600 10px ui-monospace, monospace';
    ctx.fillText('V·R\u2082/(R\u2081+R\u2082) across the sensor', Rr + 48, (T + B) / 2 + 20);

    /* current dots when running */
    if (S.running) {
      var iD = S.V / (S.R1 * 1000 + R);                  // A
      var speed = 24 + 40 * Math.min(Math.abs(iD) * 1000, 1.2);
      var spacing = 42;
      var period = spacing / speed;
      var phase = (S.t % period) / period;
      ctx.fillStyle = 'rgba(255,107,80,.8)';
      [[L - 44, T, Rr, T], [Rr, T, Rr, B], [Rr, B, L - 44, B], [L - 44, B, L - 44, T]].forEach(function (sg) {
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

  function drawBatteryH(ctx, x, y, label) {
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - 8, y - 15); ctx.lineTo(x - 8, y + 15); ctx.stroke();
    ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(x + 8, y - 7); ctx.lineTo(x + 8, y + 7); ctx.stroke();
    ctx.strokeStyle = C.wire; ctx.lineWidth = 2.4;
    line(ctx, x - 26, y, x - 8, y);
    line(ctx, x + 8, y, x + 26, y);
    ctx.fillStyle = C.soft; ctx.font = '700 10px Segoe UI, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('+', x - 24, y - 20);
    ctx.fillStyle = C.coralDeep; ctx.font = '700 10.5px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y + 26);
  }

  function node(ctx, x, y) {
    ctx.fillStyle = C.ink;
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
  }

  function line(ctx, x1, y1, x2, y2) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, h / 2, w / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* ------------------------------ quiz ------------------------------ */

  function quiz() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Thermistors, LDRs and dividers — check your understanding',
      questions: [
        {
          q: 'The "NTC" in NTC thermistor stands for negative temperature coefficient. This means',
          options: ['resistance rises as temperature rises', 'resistance falls as temperature rises', 'voltage falls as temperature rises', 'it only works below 0 °C'],
          answer: 1,
          explain: 'Heat frees more charge carriers in the semiconductor, so R drops steeply — here from 18.3 kΩ at 0 °C to 2.66 kΩ at 100 °C, halving between 25 °C and 60 °C.'
        },
        {
          q: 'An LDR moved from a dark corner (10 lux) into bright room light (1000 lux) will have its resistance',
          options: ['increase about 6×', 'decrease by a factor of about 40', 'stay the same', 'drop to exactly zero'],
          answer: 1,
          explain: 'R ∝ lux^(−0.8): two decades of light divide R by 10^1.6 ≈ 40 — from 100 kΩ at 10 lux to about 2.5 kΩ at 1000 lux. Watch the curve plunge on the log-sampled plot.'
        },
        {
          q: 'A 9 V divider has a fixed 10 kΩ on top and the thermistor (now 5 kΩ) below. V_out across the thermistor is',
          options: ['9 V', '6 V', '4.5 V', '3 V'],
          answer: 3,
          explain: 'V_out = V·R₂/(R₁+R₂) = 9 × 5/(10+5) = 3 V. The divider is the bridge between "a resistance that changes" and "a voltage a meter can read".'
        },
        {
          q: 'A sensor\u2019s resistance changes with temperature or light, but meters read voltages. The standard fix is to',
          options: ['measure the resistance directly with an ammeter', 'put the sensor in a potential divider and read the output voltage', 'heat the sensor until it glows', 'use a bigger battery'],
          answer: 1,
          explain: 'The divider converts the resistance swing into a proportional voltage swing (V·R₂/(R₁+R₂)) — exactly how thermostats, light meters and microcontroller inputs read these sensors.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }
})(window.NERDLYY = window.NERDLYY || {});
