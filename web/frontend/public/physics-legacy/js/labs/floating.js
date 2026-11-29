/* Nerdlyy — Floating Bodies Lab: a tank in float mode. Watch how deep a block
   sits (submerged fraction = ρ_body/ρ_fluid), drop an iceberg preset, and load
   a boat until it is on the verge of swamping. Physics in js/physics/floating.js. */
(function (N) {
  'use strict';
  var U = N.utils, B = N.physics.buoyancy, P = N.physics.floating, K = N.labkit;
  var LAB = 'floating-bodies';
  var INK = '#172747', CORAL = '#FF6B50', BLUE = '#5B8DEF', MINT = '#1E9E7B',
    TRACK = '#9FB0C8', MUTED = '#4A5A75';

  var S = {
    mode: 'block', fluid: 'water', rhoB: 600, side: 0.3,
    boatM: 1200, boatV: 3.2, boatH: 1.2, cargo: 0, g: 9.8,
    y: 0, v: 0, running: false
  };
  var G = {}, loop, btns;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'mode', 'fluid', 'rhoB', 'side', 'cargo', 'iceberg', 'run', 'pause', 'reset',
      'm-frac', 'm-draft', 'm-free', 'm-status', 'm-mass', 'm-maxload', 'sim-badge',
      'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (G['mode']) G['mode'].addEventListener('change', function () { S.mode = G['mode'].value; settle(); draw(); });
    if (G['fluid']) G['fluid'].addEventListener('change', function () { S.fluid = G['fluid'].value; settle(); draw(); });
    K.bindSlider('rhoB', function (v) { S.rhoB = v; settle(); draw(); }, function (v) { return U.fmt(v, 0) + ' kg/m³'; });
    K.bindSlider('side', function (v) { S.side = v; settle(); draw(); }, function (v) { return U.fmt(v, 2) + ' m'; });
    K.bindSlider('cargo', function (v) { S.cargo = v; settle(); draw(); }, function (v) { return U.fmt(v, 0) + ' kg'; });
    if (G['iceberg']) G['iceberg'].addEventListener('click', function () {
      S.mode = 'block'; S.fluid = 'seawater';
      S.rhoB = 920;
      if (G['mode']) G['mode'].value = 'block';
      if (G['fluid']) G['fluid'].value = 'seawater';
      if (G['rhoB']) { G['rhoB'].value = 920; var l = document.getElementById('rhoB-val'); if (l) l.innerHTML = '920 kg/m³'; }
      settle(); draw();
      U.toast('Iceberg preset: ice (920 kg/m³) in sea water — about 90% hidden. Switch to fresh water for the full 92%.', 'info');
    });

    loop = K.makeLoop({
      subDt: 1 / 240,
      step: function (dt) {
        P.settleStep(S, physics(), dt);
        return true;
      },
      draw: draw
    });
    btns = K.runButtons({
      onRun: function () {
        // release the body from just above the surface and let it settle
        S.y = -0.45 * (S.mode === 'boat' ? S.boatH : S.side); S.v = 0;
        loop.start(); btns.set('running');
      },
      onPause: function () {
        if (loop.isRunning()) { loop.stop(); btns.set('paused'); }
        else { loop.start(); btns.set('running'); }
      },
      onReset: function () { loop.stop(); settle(); btns.set('idle'); draw(); }
    });
    btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: P.submergedFraction(600, 1000) * 100, unit: '%', digits: 0,
          note: 'Submerged fraction = ρ_b/ρ_f = 600/1000 = 0.60 → 60% below the waterline (set the block to 600 kg/m³ in water).'
        };
      }
    });
    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Floating bodies — check your understanding',
        questions: [
          {
            q: 'A block floats in water with exactly 60% of its volume submerged. Its density is',
            options: ['400 kg/m³', '600 kg/m³', '1000 kg/m³', '1600 kg/m³'],
            answer: 1,
            explain: 'Floating equilibrium: ρ_b V g = ρ_f (0.6 V) g, so ρ_b = 0.6 × 1000 = 600 kg/m³. The submerged fraction is the density ratio.'
          },
          {
            q: 'Ice has density ≈ 920 kg/m³. The fraction of an iceberg hidden below sea water (ρ ≈ 1000 kg/m³) is about',
            options: ['8%', '50%', '92%', '100%'],
            answer: 2,
            explain: '920/1000 ≈ 0.92 of the volume must displace water matching the ice’s weight — so roughly 90% of an iceberg is invisible, which is what makes them dangerous to ships.'
          },
          {
            q: 'Cargo is loaded onto a ship. The ship',
            options: ['floats higher because it is heavier', 'sits deeper, displacing extra water whose weight equals the cargo', 'immediately sinks', 'rises to keep the same draft'],
            answer: 1,
            explain: 'Each tonne aboard must be matched by a tonne of displaced water: the hull sinks until the extra displaced volume provides it. When the average density of the whole ship reaches the water’s, the deck reaches the waterline — any more and it swamps.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }
    window.addEventListener('pagehide', function () { loop.stop(); });
    settle();
    draw();
  });

  function physics() {
    var rhoF = B.FLUIDS[S.fluid].rho;
    if (S.mode === 'boat') {
      var As = S.boatV / S.boatH;                    // hull waterplane area (uniform prism model)
      return { rhoF: rhoF, g: S.g, area: As, height: S.boatH, m: S.boatM + S.cargo, c: 900 };
    }
    return { rhoF: rhoF, g: S.g, area: S.side * S.side, height: S.side, m: S.rhoB * S.side * S.side * S.side, c: 55 };
  }

  /** Snap to the static equilibrium (used on control changes and reset). */
  function settle() {
    var rhoF = B.FLUIDS[S.fluid].rho;
    if (S.mode === 'boat') S.y = P.loadedFraction(S.boatM + S.cargo, S.boatV, rhoF) * S.boatH;
    else S.y = P.submergedFraction(S.rhoB, rhoF) * S.side;
    S.v = 0;
  }

  function draw() {
    var cv = G['sim-canvas']; if (!cv) return;
    var f = U.fitCanvas(cv), ctx = f.ctx, W = f.w, H = f.h;
    ctx.clearRect(0, 0, W, H);
    var fluid = B.FLUIDS[S.fluid], rhoF = fluid.rho;
    var isBoat = S.mode === 'boat';

    /* tank */
    var tankL = 54, tankR = W - 54, surfY = H * 0.42, tankB = H - 30;
    ctx.fillStyle = hexA(fluid.tint, 0.35);
    ctx.fillRect(tankL, surfY, tankR - tankL, tankB - surfY);
    ctx.strokeStyle = TRACK; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tankL, surfY); ctx.lineTo(tankL, tankB); ctx.lineTo(tankR, tankB); ctx.lineTo(tankR, surfY);
    ctx.stroke();
    ctx.strokeStyle = fluid.tint; ctx.lineWidth = 2;
    ctx.beginPath();
    for (var x = tankL; x <= tankR; x += 6) {
      var wy = surfY + Math.sin(x / 18) * 1.6;
      if (x === tankL) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
    }
    ctx.stroke();
    txt(ctx, fluid.name + ' · ρ_f = ' + U.fmt(rhoF, 0) + ' kg/m³', tankL + 10, surfY - 12, { color: MUTED, size: 11, align: 'left' });

    /* body geometry */
    var ppm, height;
    if (isBoat) { height = S.boatH; ppm = Math.min(230, 240 / height); }
    else { height = S.side; ppm = Math.min(300, 190 / height); }
    var draft = Math.max(-0.6 * height, Math.min(S.y, height * 2.2)); // px clamp
    var bodyH = height * ppm;
    var cx = W * 0.5;
    var topY = surfY + draft * ppm - bodyH;

    if (isBoat) drawBoat(ctx, cx, topY, bodyH, W * 0.34, ppm, draft, height);
    else drawBlock(ctx, cx, topY, bodyH, S.side * ppm, draft, height, ppm);

    /* draft / freeboard dimension lines (right side) */
    var dx = cx + W * 0.17 + 26;
    if (draft > 0.01 * height && draft < height * 1.6) {
      dim(ctx, dx, surfY, surfY + Math.min(draft, height) * ppm, 'draft ' + U.fmt(Math.min(draft, height), 2) + ' m', MINT);
      if (draft < height) dim(ctx, dx + 74, topY, surfY, 'freeboard ' + U.fmt(height - draft, 2) + ' m', BLUE);
    }

    /* readouts */
    var frac = isBoat
      ? P.loadedFraction(S.boatM + S.cargo, S.boatV, rhoF)
      : P.submergedFraction(S.rhoB, rhoF);
    if (G['m-frac']) G['m-frac'].innerHTML = U.fmt(frac * 100, 0) + ' <span class="unit">%</span>';
    if (G['m-draft']) G['m-draft'].innerHTML = U.fmt(Math.min(frac, 1) * (isBoat ? S.boatH : S.side), 2) + ' <span class="unit">m</span>';
    if (G['m-free']) G['m-free'].innerHTML = U.fmt(Math.max(0, 1 - frac) * (isBoat ? S.boatH : S.side), 2) + ' <span class="unit">m</span>';
    if (isBoat) {
      var crit = P.criticalCargo(S.boatM, S.boatV, rhoF);
      if (G['m-mass']) G['m-mass'].innerHTML = U.fmt(S.boatM + S.cargo, 0) + ' <span class="unit">kg</span>';
      if (G['m-maxload']) {
        G['m-maxload'].innerHTML = U.fmt(crit, 0) + ' <span class="unit">kg</span>';
        G['m-maxload'].style.color = S.cargo >= crit ? 'var(--err)' : 'var(--ok)';
      }
      if (G['m-status']) {
        var mt = S.boatM + S.cargo;
        G['m-status'].textContent = mt > rhoF * S.boatV
          ? 'Overloaded: total mass exceeds the displaced-water maximum (' + U.fmt(rhoF * S.boatV, 0) + ' kg). The deck is under water — this boat is swamped.'
          : mt === rhoF * S.boatV ? 'Exactly at the critical load: the deck sits at the waterline.'
            : 'Floating: hull ' + U.fmt(frac * 100, 0) + '% submerged. Load limit ' + U.fmt(crit, 0) + ' kg of cargo.';
      }
    } else {
      if (G['m-mass']) G['m-mass'].innerHTML = U.fmt(S.rhoB * S.side * S.side * S.side, 0) + ' <span class="unit">kg</span>';
      if (G['m-maxload']) { G['m-maxload'].innerHTML = '—'; G['m-maxload'].style.color = ''; }
      if (G['m-status']) {
        G['m-status'].textContent = S.rhoB < rhoF
          ? 'Floating: fraction submerged = ρ_b/ρ_f = ' + U.fmt(S.rhoB, 0) + '/' + U.fmt(rhoF, 0) + ' = ' + U.fmt(frac * 100, 0) + '%.'
          : S.rhoB === rhoF ? 'Neutral: the block can rest at any depth.'
            : 'Sinking: ρ_b = ' + U.fmt(S.rhoB, 0) + ' > ρ_f = ' + U.fmt(rhoF, 0) + ' kg/m³ — it cannot displace its own weight.';
      }
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = loop && loop.isRunning()
        ? 'Settling… draft ' + U.fmt(Math.max(0, Math.min(draft, height)), 2) + ' m'
        : (isBoat ? 'Boat + cargo ' + U.fmt(S.boatM + S.cargo, 0) + ' kg' : 'Block ρ = ' + U.fmt(S.rhoB, 0) + ' kg/m³') + ' · ' + U.fmt(frac * 100, 0) + '% submerged';
    }
  }

  function drawBlock(ctx, cx, topY, bodyH, bodyW, draft, height, ppm) {
    var submergedPx = Math.max(0, Math.min(draft, height)) * ppm;
    // above-water part
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    roundRect(ctx, cx - bodyW / 2, topY, bodyW, bodyH - submergedPx, 4); ctx.fill(); ctx.stroke();
    // submerged part
    if (submergedPx > 0.5) {
      ctx.fillStyle = hexA(CORAL, 0.4); ctx.strokeStyle = CORAL;
      roundRect(ctx, cx - bodyW / 2, topY + bodyH - submergedPx, bodyW, submergedPx, 4); ctx.fill(); ctx.stroke();
    }
    // equilibrium draft marker
    var rhoF = B.FLUIDS[S.fluid].rho;
    var eqY = topY + bodyH - P.submergedFraction(S.rhoB, rhoF) * bodyH;
    ctx.setLineDash([4, 4]);
    line(ctx, cx - bodyW / 2 - 14, eqY, cx + bodyW / 2 + 14, eqY, MINT, 1.2);
    ctx.setLineDash([]);
    txt(ctx, 'equilibrium draft', cx + bodyW / 2 + 18, eqY, { color: MINT, size: 10, align: 'left' });
    txt(ctx, U.fmt(S.rhoB, 0) + ' kg/m³', cx, topY + Math.max(12, (bodyH - submergedPx) / 2), { color: '#fff', size: 11, weight: 600 });
  }

  function drawBoat(ctx, cx, topY, bodyH, halfW, ppm, draft, height) {
    var submergedPx = Math.max(0, Math.min(draft, height)) * ppm;
    // hull (trapezoid): deck at topY, keel at topY+bodyH
    var keelW = halfW * 0.55;
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - halfW, topY);
    ctx.lineTo(cx + halfW, topY);
    ctx.lineTo(cx + keelW, topY + bodyH);
    ctx.lineTo(cx - keelW, topY + bodyH);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // deck line
    line(ctx, cx - halfW, topY, cx + halfW, topY, MUTED, 1.5);
    // cargo crates on deck
    var nC = Math.min(6, Math.floor(S.cargo / 350));
    for (var i = 0; i < nC; i++) {
      ctx.fillStyle = i % 2 ? '#B07E00' : '#8A6400';
      roundRect(ctx, cx - halfW + 14 + i * 34, topY - 22, 26, 20, 2); ctx.fill();
    }
    if (nC > 0) txt(ctx, 'cargo ' + U.fmt(S.cargo, 0) + ' kg', cx, topY - 34, { color: '#B07E00', size: 10.5, weight: 700 });
    // submerged tint
    if (submergedPx > 0.5) {
      ctx.fillStyle = hexA(CORAL, 0.35);
      ctx.beginPath();
      ctx.moveTo(cx - halfW, topY + bodyH - submergedPx);
      ctx.lineTo(cx + halfW, topY + bodyH - submergedPx);
      ctx.lineTo(cx + keelW, topY + bodyH);
      ctx.lineTo(cx - keelW, topY + bodyH);
      ctx.closePath(); ctx.fill();
    }
    txt(ctx, 'hull 1200 kg · V = ' + U.fmt(S.boatV, 1) + ' m³', cx, topY + bodyH - Math.max(12, submergedPx / 2), { color: '#fff', size: 10.5, weight: 600 });
  }

  /* ---------- helpers ---------- */
  function dim(ctx, x, y1, y2, label, color) {
    line(ctx, x, y1, x, y2, color, 1.4);
    line(ctx, x - 5, y1, x + 5, y1, color, 1.4);
    line(ctx, x - 5, y2, x + 5, y2, color, 1.4);
    ctx.save();
    ctx.translate(x + 8, (y1 + y2) / 2); ctx.rotate(-Math.PI / 2);
    txt(ctx, label, 0, 0, { color: color, size: 10.5, weight: 600 });
    ctx.restore();
  }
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
})(window.NERDLYY = window.NERDLYY || {});
