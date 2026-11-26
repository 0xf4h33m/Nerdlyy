/* Nerdlyy — Fluid Pressure Lab: two experiments on one page.
   'depth'    — a diver at adjustable depth: gauge P = ρgh, absolute P = P0 + ρgh,
                with a mercury manometer showing the pressure as a column height.
   'hydraulic'— Pascal's principle: F2 = F1 A2/A1 with animated pistons.
   Physics in js/physics/pressure.js (pure, Node-tested). */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.pressure, K = N.labkit;
  var LAB = 'fluid-pressure';
  var INK = '#172747', CORAL = '#FF6B50', BLUE = '#5B8DEF', MINT = '#1E9E7B',
    TRACK = '#9FB0C8', MUTED = '#4A5A75', HG = '#9AA3B2';

  var S = {
    mode: 'depth', fluid: 'water', h: 5,
    A1: 0.001, A2: 0.02, F1: 100,
    press: 0, g: 9.8
  };
  var G = {}, loop, btns;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'mode', 'fluid', 'h', 'A1', 'A2', 'F1', 'run', 'pause', 'reset',
      'm-gauge', 'm-abs', 'm-atm', 'm-mano', 'm-status',
      'm-p', 'm-f2', 'm-d2', 'm-work', 'm-hstatus', 'sim-badge',
      'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (G['mode']) G['mode'].addEventListener('change', function () {
      S.mode = G['mode'].value;
      refreshMode();
      draw();
    });
    if (G['fluid']) G['fluid'].addEventListener('change', function () { S.fluid = G['fluid'].value; draw(); });
    K.bindSlider('h', function (v) { S.h = v; S.dive = v; draw(); }, function (v) { return U.fmt(v, 1) + ' m'; });
    K.bindSlider('A1', function (v) { S.A1 = v; draw(); }, function (v) { return U.fmt(v * 1e4, 1) + ' cm²'; });
    K.bindSlider('A2', function (v) { S.A2 = v; draw(); }, function (v) { return U.fmt(v * 1e4, 0) + ' cm²'; });
    K.bindSlider('F1', function (v) { S.F1 = v; draw(); }, function (v) { return U.fmt(v, 0) + ' N'; });
    refreshMode();

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        if (S.mode === 'depth') {
          // dive toward the target depth
          var target = S.h;
          S.dive = (S.dive == null ? 0 : S.dive) + (target - S.dive) * Math.min(1, dt * 1.4);
          if (Math.abs(target - S.dive) < 0.02) { S.dive = target; return false; }
          return true;
        }
        // hydraulic press cycle: 0 -> 1 -> 0
        S.press += (S.rev ? -1 : 1) * dt / 1.6;
        if (S.press >= 1) { S.press = 1; S.rev = true; }
        if (S.press <= 0 && S.rev) { S.press = 0; S.rev = false; return false; }
        return true;
      },
      draw: draw
    });
    btns = K.runButtons({
      onRun: function () {
        if (S.mode === 'depth') { S.dive = 0; }
        else { S.press = 0; S.rev = false; }
        loop.start(); btns.set('running');
      },
      onPause: function () {
        if (loop.isRunning()) { loop.stop(); btns.set('paused'); }
        else { loop.start(); btns.set('running'); }
      },
      onReset: function () {
        loop.stop();
        if (S.mode === 'depth') S.dive = S.h; else S.press = 0;
        btns.set('idle'); draw();
      }
    });
    btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: P.hydraulicForce(100, 0.001, 0.02), unit: 'N', digits: 0,
          note: 'F₂ = F₁ A₂/A₁ = 100 × (0.02/0.001) = 2000 N. The pressure F₁/A₁ = 100 kPa acts undiminished on the big piston (set A₁ = 10 cm², A₂ = 200 cm², F₁ = 100 N).'
        };
      }
    });
    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Fluid pressure — check your understanding',
        questions: [
          {
            q: 'The gauge pressure 10 m below the surface of a lake (ρ = 1000 kg/m³, g = 9.8 m/s²) is about',
            options: ['9.8 Pa', '9.8 kPa', '98 kPa', '1 MPa'],
            answer: 2,
            explain: 'P = ρ g h = 1000 × 9.8 × 10 = 98,000 Pa ≈ 98 kPa — almost exactly one extra atmosphere for every 10 m of water, a rule every diver knows.'
          },
          {
            q: 'A hydraulic press has A₁ = 0.001 m² and A₂ = 0.02 m². A 100 N force on the small piston produces',
            options: ['5 N', '100 N', '2000 N', '20,000 N'],
            answer: 2,
            explain: 'Pascal’s principle: the pressure 100/0.001 = 100 kPa is transmitted undiminished, so F₂ = P × A₂ = 100 kPa × 0.02 m² = 2000 N — twenty times the force.'
          },
          {
            q: 'The hydraulic press multiplies the force by 20. It multiplies the output piston’s displacement by',
            options: ['20', '1 (unchanged)', '1/20', '400'],
            answer: 2,
            explain: 'Volume conservation: the small piston must sweep 20 × farther, so the big piston moves 1/20 of its distance. Work in = work out — hydraulics trades distance for force, never energy for free.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }
    window.addEventListener('pagehide', function () { loop.stop(); });
    S.dive = S.h;
    draw();
  });

  function refreshMode() {
    ['depth-fields', 'hyd-fields', 'depth-read', 'hyd-read'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.style.display = (id.indexOf(S.mode === 'depth' ? 'depth' : 'hyd') === 0) ? '' : 'none';
    });
  }

  function draw() {
    var cv = G['sim-canvas']; if (!cv) return;
    var f = U.fitCanvas(cv), ctx = f.ctx, W = f.w, H = f.h;
    ctx.clearRect(0, 0, W, H);
    if (S.mode === 'depth') drawDepth(ctx, W, H);
    else drawHydraulic(ctx, W, H);
  }

  /* ---------------- depth explorer ---------------- */
  function drawDepth(ctx, W, H) {
    var fluid = P.FLUIDS[S.fluid];
    var h = (S.dive == null ? S.h : S.dive);
    var Pg = P.gaugePressure(fluid.rho, h, S.g);
    var Pa = P.absolutePressure(fluid.rho, h, S.g);
    var atm = Pa / P.ATM;
    var dh = P.manometerHeight(Pg, 13600, S.g);   // mercury column for this gauge pressure

    /* water column, left */
    var colL = 40, colR = W * 0.46, surfY = 60, depthMax = 30;
    var ppm = (H - surfY - 46) / depthMax;
    ctx.fillStyle = hexA(fluid.tint, 0.4);
    ctx.fillRect(colL, surfY, colR - colL, depthMax * ppm);
    ctx.strokeStyle = TRACK; ctx.lineWidth = 3;
    ctx.strokeRect(colL, surfY, colR - colL, depthMax * ppm);
    // surface wave
    ctx.strokeStyle = fluid.tint; ctx.lineWidth = 2;
    ctx.beginPath();
    for (var x = colL; x <= colR; x += 5) {
      var y = surfY + Math.sin(x / 16) * 1.5;
      if (x === colL) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    txt(ctx, 'surface · P₀ = 101.3 kPa', colL + 8, surfY - 14, { color: MUTED, size: 10.5, align: 'left' });
    // depth ruler
    ctx.font = '10.5px ui-monospace, monospace'; ctx.fillStyle = MUTED; ctx.textAlign = 'left';
    for (var d = 0; d <= depthMax; d += 5) {
      var ry = surfY + d * ppm;
      line(ctx, colR, ry, colR + 8, ry, '#C3CDDD', 1);
      if (d % 10 === 0) txt(ctx, d + ' m', colR + 12, ry, { color: MUTED, size: 10, align: 'left' });
    }
    // isobars
    ctx.setLineDash([4, 5]);
    for (var d2 = 10; d2 <= depthMax; d2 += 10) {
      line(ctx, colL, surfY + d2 * ppm, colR, surfY + d2 * ppm, 'rgba(23,39,71,.15)', 1);
    }
    ctx.setLineDash([]);
    // diver
    var dy = surfY + h * ppm, dx = (colL + colR) / 2;
    ctx.fillStyle = CORAL; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(dx, dy, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(dx + 5, dy - 3, 3.4, 0, Math.PI * 2); ctx.fill();
    txt(ctx, 'diver', dx, dy + 24, { color: INK, size: 10.5 });
    // pressure arrows crushing inward, length ∝ gauge P
    var aLen = 16 + 40 * Math.min(1, Pg / (P.gaugePressure(13600, 20, S.g)));
    arrow2(ctx, dx - (aLen + 16), dy, aLen, 0, INK);
    arrow2(ctx, dx + (aLen + 16), dy, -aLen, 0, INK);
    arrow2(ctx, dx, dy - (aLen * 0.7 + 16), 0, aLen * 0.7, INK);
    txt(ctx, 'P = ρ g h = ' + U.fmt(Pg / 1000, 1) + ' kPa', dx, dy - (aLen * 0.7 + 34), { color: INK, size: 11, weight: 700 });

    /* mercury manometer, right */
    var mx = W * 0.64, mw = 26, tubeTop = 70, tubeBot = H - 70;
    var hcm = Math.min((tubeBot - tubeTop) * 0.92, dh * 90);  // 90 px per metre of mercury
    var midY = (tubeTop + tubeBot) / 2;
    ctx.strokeStyle = TRACK; ctx.lineWidth = 2;
    // glass tubes
    ctx.strokeRect(mx, tubeTop, mw, tubeBot - tubeTop);
    ctx.strokeRect(mx + 74, tubeTop, mw, tubeBot - tubeTop);
    // connecting bend
    ctx.beginPath();
    ctx.moveTo(mx + mw, tubeBot);
    ctx.lineTo(mx + 74, tubeBot);
    ctx.stroke();
    // mercury columns: left limb low (connected to pressure), right limb high
    ctx.fillStyle = HG;
    ctx.fillRect(mx + 1, midY + hcm / 2, mw - 2, tubeBot - midY - hcm / 2 - 1);
    ctx.fillRect(mx + 75, midY - hcm / 2, mw - 2, tubeBot - midY + hcm / 2 - 1);
    // labels
    txt(ctx, 'to diver', mx + mw / 2, tubeTop - 12, { color: MUTED, size: 10 });
    txt(ctx, 'open', mx + 74 + mw / 2, tubeTop - 12, { color: MUTED, size: 10 });
    line(ctx, mx + mw + 6, midY - hcm / 2, mx + 70, midY - hcm / 2, CORAL, 1.2);
    line(ctx, mx + mw + 6, midY + hcm / 2, mx + 70, midY + hcm / 2, CORAL, 1.2);
    ctx.setLineDash([3, 3]);
    line(ctx, mx + mw + 6, midY, mx + 70, midY, MUTED, 1);
    ctx.setLineDash([]);
    txt(ctx, 'Δh = ' + U.fmt(dh * 100, 1) + ' cm Hg', mx + 40, midY - hcm / 2 - 12, { color: CORAL, size: 11, weight: 700 });
    txt(ctx, 'mercury manometer', mx + 49, tubeBot + 18, { color: MUTED, size: 10.5 });

    /* readouts */
    if (G['m-gauge']) G['m-gauge'].innerHTML = U.fmt(Pg / 1000, 1) + ' <span class="unit">kPa</span>';
    if (G['m-abs']) G['m-abs'].innerHTML = U.fmt(Pa / 1000, 1) + ' <span class="unit">kPa</span>';
    if (G['m-atm']) G['m-atm'].innerHTML = U.fmt(atm, 2) + ' <span class="unit">atm</span>';
    if (G['m-mano']) G['m-mano'].innerHTML = U.fmt(dh * 100, 1) + ' <span class="unit">cm Hg</span>';
    if (G['m-status']) {
      G['m-status'].textContent = 'Gauge P = ρgh with ρ(' + fluid.name + ') = ' + U.fmt(fluid.rho, 0) +
        ' kg/m³. Absolute P adds the atmosphere: ' + U.fmt(P.ATM / 1000, 1) + ' + ' + U.fmt(Pg / 1000, 1) +
        ' = ' + U.fmt(Pa / 1000, 1) + ' kPa. Every ' + U.fmt(P.ATM / (fluid.rho * S.g), 1) + ' m of this fluid adds one atmosphere.';
    }
    if (G['sim-badge']) G['sim-badge'].textContent = 'Depth ' + U.fmt(h, 1) + ' m · gauge ' + U.fmt(Pg / 1000, 1) + ' kPa · absolute ' + U.fmt(Pa / 1000, 1) + ' kPa';
  }

  /* ---------------- hydraulic press ---------------- */
  function drawHydraulic(ctx, W, H) {
    var p = P.pressure(S.F1, S.A1);
    var F2 = P.hydraulicForce(S.F1, S.A1, S.A2);
    var d1 = 0.2, d2 = P.hydraulicDistance(d1, S.A1, S.A2);
    var t = S.press || 0;

    var baseY = H - 60;
    // connecting pipe
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W * 0.30, baseY);
    ctx.lineTo(W * 0.70, baseY);
    ctx.stroke();
    ctx.fillStyle = hexA('#8DB5F4', 0.5);
    ctx.fillRect(W * 0.30 - 4, baseY - 4, W * 0.4 + 8, 8);
    txt(ctx, 'oil — pressure transmitted unchanged', W * 0.5, baseY + 20, { color: MUTED, size: 10.5 });

    // cylinders
    var c1x = W * 0.30, c2x = W * 0.70;
    var w1 = Math.max(18, 8 + S.A1 * 6000);      // px widths ~ areas
    var w2 = Math.max(24, 8 + S.A2 * 600);
    var hMax = H - 200;
    // small cylinder
    ctx.strokeStyle = TRACK; ctx.lineWidth = 3;
    ctx.strokeRect(c1x - w1, baseY - hMax, 2 * w1, hMax);
    ctx.fillStyle = hexA('#8DB5F4', 0.45);
    var p1y = baseY - hMax * 0.45 - t * 60;      // piston moves down 60 px over the stroke
    ctx.fillRect(c1x - w1 + 1.5, p1y, 2 * w1 - 3, baseY - p1y - 3);
    ctx.fillStyle = INK;
    ctx.fillRect(c1x - w1, p1y - 12, 2 * w1, 12);
    // big cylinder
    ctx.strokeStyle = TRACK; ctx.lineWidth = 3;
    ctx.strokeRect(c2x - w2, baseY - hMax, 2 * w2, hMax);
    ctx.fillStyle = hexA('#8DB5F4', 0.45);
    var rise = t * 60 * (S.A1 / S.A2) * (w2 / w1); // volume conservation in px
    var p2y = baseY - hMax * 0.45 - rise;
    ctx.fillRect(c2x - w2 + 1.5, p2y, 2 * w2 - 3, baseY - p2y - 3);
    ctx.fillStyle = INK;
    ctx.fillRect(c2x - w2, p2y - 12, 2 * w2, 12);
    // car on the big piston
    drawCar(ctx, c2x, p2y - 12);

    // force arrows
    arrow2(ctx, c1x, p1y - 22, 0, 34, CORAL, 'F₁ = ' + U.fmt(S.F1, 0) + ' N');
    arrow2(ctx, c2x, p2y - 42, 0, 30, MINT, 'F₂ = ' + U.fmt(F2, 0) + ' N');
    // labels
    txt(ctx, 'A₁ = ' + U.fmt(S.A1 * 1e4, 1) + ' cm²', c1x, baseY - hMax - 12, { color: INK, size: 11, weight: 600 });
    txt(ctx, 'A₂ = ' + U.fmt(S.A2 * 1e4, 0) + ' cm²', c2x, baseY - hMax - 12, { color: INK, size: 11, weight: 600 });

    /* readouts */
    if (G['m-p']) G['m-p'].innerHTML = U.fmt(p / 1000, 1) + ' <span class="unit">kPa</span>';
    if (G['m-f2']) G['m-f2'].innerHTML = U.fmt(F2, 0) + ' <span class="unit">N</span>';
    if (G['m-d2']) G['m-d2'].innerHTML = U.fmt(d2 * 100, 1) + ' <span class="unit">cm</span>';
    if (G['m-work']) G['m-work'].innerHTML = U.fmt(S.F1 * d1, 0) + ' <span class="unit">J = J</span>';
    if (G['m-hstatus']) {
      var ratio = S.A2 / S.A1;
      G['m-hstatus'].textContent = 'Force ratio A₂/A₁ = ' + U.fmt(ratio, 1) + '×. When the small piston sweeps d₁ = 20 cm, the big piston rises only ' +
        U.fmt(d2 * 100, 1) + ' cm — work in (' + U.fmt(S.F1 * d1, 0) + ' J) = work out (' + U.fmt(F2 * d2, 0) + ' J).';
    }
    if (G['sim-badge']) G['sim-badge'].textContent = 'Hydraulic press · P = ' + U.fmt(p / 1000, 0) + ' kPa · F₂ = ' + U.fmt(F2, 0) + ' N · force ratio ' + U.fmt(S.A2 / S.A1, 1) + '×';
  }

  function drawCar(ctx, x, y) {
    ctx.fillStyle = '#2B3B5C';
    roundRect(ctx, x - 34, y - 26, 68, 16, 5); ctx.fill();
    roundRect(ctx, x - 20, y - 38, 34, 14, 4); ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(x - 20, y - 8, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 20, y - 8, 6, 0, Math.PI * 2); ctx.fill();
  }

  /* ---------- helpers ---------- */
  function hexA(hex, a) {
    var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }
  function line(ctx, x1, y1, x2, y2, color, w) {
    ctx.strokeStyle = color || '#C3CDDD'; ctx.lineWidth = w || 1;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  function txt(ctx, s, x, y, o) {
    ctx.fillStyle = (o && o.color) || INK;
    ctx.font = ((o && o.weight) || 400) + ' ' + ((o && o.size) || 11) + 'px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = (o && o.align) || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function arrow2(ctx, x, y, dx, dy, color, label) {
    var len = Math.hypot(dx, dy);
    if (len < 2) return;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke();
    var ang = Math.atan2(dy, dx);
    ctx.beginPath();
    ctx.moveTo(x + dx, y + dy);
    ctx.lineTo(x + dx - 9 * Math.cos(ang - 0.42), y + dy - 9 * Math.sin(ang - 0.42));
    ctx.lineTo(x + dx - 9 * Math.cos(ang + 0.42), y + dy - 9 * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fill();
    if (label) {
      ctx.font = '10.5px ui-monospace, monospace';
      ctx.textAlign = Math.abs(dy) < 1 ? (dx > 0 ? 'left' : 'right') : 'center';
      ctx.fillText(label, x + dx + (Math.abs(dy) < 1 ? (dx > 0 ? 6 : -6) : 0), y + dy / 2);
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
