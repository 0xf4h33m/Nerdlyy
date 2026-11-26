/* Nerdlyy — Electric Current Lab (Chapter 9): electron-drift model.
   A copper wire under the microscope: lattice ions fixed, electrons
   drifting at v_d (watch them crawl) while the lamp lights the instant
   the circuit closes — the signal travels near light speed, the charge
   carriers do not. Live ammeter: I = n q A v_d.
   Physics lives in js/physics/electric-current.js (pure); this file is
   rendering + UI only. */
(function (N) {
  'use strict';
  var U = N.utils, K = N.labkit;
  var P = N.physics.electricCurrent;
  var LAB = 'electric-current';

  var C = {
    ink: '#172747', soft: '#3E4F6D', gray: '#4A5A75',
    coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#8DB5F4', blueDeep: '#5B8DEF',
    mintDeep: '#1E9E7B', wire: '#2B3B5C'
  };

  var WIRE_LEN = 1.0;   // metres of conductor on screen

  var S = {
    mat: 'copper',
    A: 1.0,             // cross-section, mm²
    vd: 100,            // drift speed, µm/s
    t: 0, phase: 0,
    running: false,
    pulse: 1,           // signal-front progress 0..1 (1 = arrived)
    lampOn: true
  };
  var G = {}, loop;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result',
     'm-i', 'm-eps', 'm-carriers', 'm-time', 'm-vd', 'm-area', 'm-n'
    ].forEach(function (id) { G[id] = document.getElementById(id); });
    init();
    K.completeButton(LAB);
    window.addEventListener('pagehide', function () { if (loop) loop.stop(); });
  });

  function init() {
    var sel = document.getElementById('mat');
    if (sel) {
      Object.keys(P.MATERIALS).forEach(function (k) {
        var o = document.createElement('option');
        o.value = k; o.textContent = P.MATERIALS[k].name + ' (n = ' + U.sci(P.MATERIALS[k].n, 2) + ' m⁻³)';
        sel.appendChild(o);
      });
      sel.value = S.mat;
      sel.addEventListener('change', function () { S.mat = sel.value; update(); });
    }
    K.bindSlider('A', function (v) { S.A = v; update(); }, function (v) { return U.fmt(v, 2) + ' mm²'; });
    K.bindSlider('vd', function (v) { S.vd = v; update(); }, function (v) { return U.fmt(v, 0) + ' µm/s'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        S.t += dt;
        if (S.pulse < 1) S.pulse = Math.min(1, S.pulse + dt / 0.45);
        var vpx = 4 + S.vd * 0.26;                       // px/s, exaggerated for the eye
        S.phase = (S.phase + dt * vpx / 620) % 1;        // one wrap of the wire view
        return true;
      },
      draw: draw
    });
    var btns = K.runButtons({
      onRun: function () {
        S.running = true; S.pulse = 0; loop.start(); btns.set('running');
      },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else { S.running = true; loop.start(); }
        btns.set(S.running ? 'running' : 'paused'); draw();
      },
      onReset: function () {
        loop.stop(); S.running = false; S.t = 0; S.phase = 0;
        S.pulse = 1; S.lampOn = true;
        btns.set('idle'); update();
      }
    });
    btns.set('idle');

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: currentA(), unit: 'A', digits: 2,
          note: 'I = n q A v_d. Copper: 8.5×10²⁸ × 1.602×10⁻¹⁹ × 10⁻⁶ × 10⁻⁴ = 1.36 A. ' +
            'The check uses your live slider settings (defaults: copper, 1.00 mm², 100 µm/s).'
        };
      }
    });

    quiz();
    window.addEventListener('resize', draw);
    update();
  }

  function mat() { return P.MATERIALS[S.mat] || P.MATERIALS.copper; }
  function areaM2() { return S.A * 1e-6; }
  function vdM() { return S.vd * 1e-6; }
  function currentA() { return P.current(mat().n, P.ELECTRON_CHARGE, areaM2(), vdM()); }

  /* ------------------------------ update ------------------------------ */

  function update() {
    var I = currentA();
    var eps = P.electronsPerSecond(I, P.ELECTRON_CHARGE);
    var carriers = P.carriersInWire(mat().n, areaM2(), WIRE_LEN);
    var tCross = P.crossingTime(WIRE_LEN, vdM());
    if (G['m-i']) {
      G['m-i'].innerHTML = U.fmt(I, I < 1 ? 3 : 2) + ' <span class="unit">A</span>';
      G['m-eps'].innerHTML = U.sci(eps, 2) + ' <span class="unit">/s</span>';
      G['m-carriers'].innerHTML = U.sci(carriers, 2) + ' <span class="unit">electrons</span>';
      G['m-time'].innerHTML = tCross === Infinity ? '—' :
        (tCross >= 3600 ? U.fmt(tCross / 3600, 1) + ' <span class="unit">h</span>' : U.fmt(tCross, 0) + ' <span class="unit">s</span>');
      G['m-vd'].innerHTML = U.fmt(S.vd, 0) + ' <span class="unit">µm/s</span>';
      G['m-area'].innerHTML = U.fmt(S.A, 2) + ' <span class="unit">mm²</span>';
      G['m-n'].innerHTML = U.sci(mat().n, 2) + ' <span class="unit">m⁻³</span>';
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = mat().name + ' · A = ' + U.fmt(S.A, 2) + ' mm² · v_d = ' + U.fmt(S.vd, 0) +
        ' µm/s · I = ' + U.fmt(I, 2) + ' A';
    }
    draw();
  }

  /* ------------------------------ drawing ------------------------------ */

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var I = currentA();
    var dmm = Math.sqrt(4 * S.A / Math.PI);              // equivalent diameter, mm
    var yw = H * 0.46;                                   // wire centre line
    var x1 = 128, x2 = W - 168;                          // zoomed conductor span
    var hW = U.clamp(8 + dmm * 11, 12, 40);              // wire thickness, px

    /* circuit frame: battery left, lamp right, return wire below */
    var yb = H * 0.86;
    drawBattery(ctx, 78, yw, yb);
    lampGlow(ctx, W - 108, yw, I, S.pulse >= 1 && S.lampOn);
    ctx.strokeStyle = C.wire; ctx.lineWidth = 2.4;
    line(ctx, 78, yw, x1 - 4, yw);                        // battery → conductor
    line(ctx, x2 + 4, yw, W - 108, yw);                   // conductor → lamp
    line(ctx, W - 108, yw + 24, W - 108, yb);             // lamp → return
    line(ctx, W - 108, yb, 78, yb);                       // return wire
    drawAmmeter(ctx, (x1 + x2) / 2, yb, I);

    /* the conductor, drawn thick: body */
    ctx.fillStyle = 'rgba(141,184,244,.22)';
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2.2;
    roundRect(ctx, x1, yw - hW / 2, x2 - x1, hW, hW / 2);
    ctx.fill(); ctx.stroke();

    /* lattice ions (fixed) */
    ctx.fillStyle = 'rgba(139,153,173,.55)';
    var nIon = Math.max(6, Math.floor((x2 - x1) / 46));
    for (var i = 0; i <= nIon; i++) {
      var ix = x1 + 16 + (x2 - x1 - 32) * i / nIon;
      ctx.beginPath(); ctx.arc(ix, yw - hW / 4 - 1.5, 2.1, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ix, yw + hW / 4 + 1.5, 2.1, 0, Math.PI * 2); ctx.fill();
    }

    /* drifting electrons (blue) — crawl opposite to conventional current */
    var nE = Math.round(10 + 16 * mat().n / 8.5e28);
    ctx.fillStyle = C.blueDeep;
    for (var e = 0; e < nE; e++) {
      var f = (e / nE + S.phase) % 1;
      var ex = x2 - 14 - (x2 - x1 - 28) * f;              // moving right → left
      var lane = (e % 3 - 1) * (hW / 3.4);
      ctx.beginPath(); ctx.arc(ex, yw + lane, 2.8, 0, Math.PI * 2); ctx.fill();
      if (e === 0) {                                      // label one electron
        ctx.fillStyle = C.soft; ctx.font = '600 10px Segoe UI, system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.fillText('electron, v_d = ' + U.fmt(S.vd, 0) + ' µm/s', ex, yw - hW / 2 - 4);
        ctx.fillStyle = C.blueDeep;
      }
    }

    /* conventional-current arrow above the conductor */
    arrow(ctx, x1 + 30, yw - hW / 2 - 26, (x2 - x1) - 60, 0, C.coralDeep);
    ctx.fillStyle = C.coralDeep; ctx.font = '700 11px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    ctx.fillText('conventional current I = ' + U.fmt(I, 2) + ' A', x1 + 34, yw - hW / 2 - 32);

    /* signal front while the news travels to the lamp */
    if (S.pulse < 1) {
      var px = x1 + (x2 + 60 - x1) * S.pulse;
      ctx.strokeStyle = C.coral; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(px, yw - hW / 2 - 14); ctx.lineTo(px, yw + hW / 2 + 14); ctx.stroke();
      ctx.fillStyle = C.coral; ctx.font = '700 10.5px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('signal ~10⁸ m/s', px + 8, yw + hW / 2 + 26);
    }

    /* cross-section inset */
    var cx = W - 84, cy = 58, rIns = U.clamp(7 + dmm * 15, 9, 46);
    ctx.fillStyle = 'rgba(141,184,244,.30)';
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, rIns, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(91,141,239,.5)';
    for (var k = 0; k < 7; k++) {
      var aa = k / 7 * Math.PI * 2 + 0.4;
      ctx.beginPath(); ctx.arc(cx + Math.cos(aa) * rIns * 0.55, cy + Math.sin(aa) * rIns * 0.55, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('cross-section', cx, cy + rIns + 6);
    ctx.fillText('A = ' + U.fmt(S.A, 2) + ' mm²', cx, cy + rIns + 19);

    /* caption under the wire */
    ctx.fillStyle = C.gray; ctx.font = '10.5px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(WIRE_LEN.toFixed(2) + ' m of ' + mat().name.toLowerCase() + ', magnified — ions fixed, electrons drifting', x1, yw + hW / 2 + 12);
  }

  function drawBattery(ctx, x, yTop, yBot) {
    var cy = (yTop + yBot) / 2 - 24;
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - 15, cy - 15); ctx.lineTo(x + 15, cy - 15); ctx.stroke();
    ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(x - 8, cy); ctx.lineTo(x + 8, cy); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - 15, cy + 15); ctx.lineTo(x + 15, cy + 15); ctx.stroke();
    ctx.strokeStyle = C.wire; ctx.lineWidth = 2.4;
    line(ctx, x, cy - 15, x, yTop);
    line(ctx, x, cy + 15, x, yBot);
    ctx.fillStyle = C.soft; ctx.font = '700 10px Segoe UI, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('+', x + 20, cy - 15);
    ctx.fillText('−', x + 20, cy + 15);
    ctx.fillStyle = C.gray; ctx.font = '10px ui-monospace, monospace';
    ctx.fillText('cell', x - 34, cy + 36);
  }

  function lampGlow(ctx, x, y, I, lit) {
    var frac = U.clamp(I / 2, 0, 1);
    if (lit && frac > 0.02) {
      var g = ctx.createRadialGradient(x, y, 4, x, y, 26 + 46 * frac);
      g.addColorStop(0, 'rgba(255,175,80,' + (0.85 * frac) + ')');
      g.addColorStop(1, 'rgba(255,175,80,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, 26 + 46 * frac, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff'; ctx.strokeStyle = C.ink; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = lit && frac > 0.02 ? '#E8912B' : C.gray; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x - 11, y - 7); ctx.lineTo(x - 4, y + 7); ctx.lineTo(x + 4, y - 7); ctx.lineTo(x + 11, y + 7);
    ctx.stroke();
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(lit && frac > 0.02 ? 'lamp ON' : 'lamp off', x, y + 24);
  }

  function drawAmmeter(ctx, x, y, I) {
    ctx.fillStyle = '#fff'; ctx.strokeStyle = C.coralDeep; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.coralDeep; ctx.font = '700 12px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('A', x, y + 1);
    ctx.fillStyle = C.coralDeep; ctx.font = '700 11px ui-monospace, monospace';
    ctx.textBaseline = 'top';
    ctx.fillText(U.fmt(I, I < 1 ? 3 : 2) + ' A', x, y + 19);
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
  function arrow(ctx, x, y, dx, dy, color) {
    var L = Math.hypot(dx, dy);
    if (L < 6) return;
    var ux = dx / L, uy = dy / L;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + dx, y + dy);
    ctx.lineTo(x + dx - ux * 9 - uy * 4.5, y + dy - uy * 9 + ux * 4.5);
    ctx.lineTo(x + dx - ux * 9 + uy * 4.5, y + dy - uy * 9 - ux * 4.5);
    ctx.closePath(); ctx.fill();
  }

  /* ------------------------------ quiz ------------------------------ */

  function quiz() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Electric current — check your understanding',
      questions: [
        {
          q: 'In I = n q A v_d, doubling the cross-sectional area of the wire (nothing else changed) will',
          options: ['halve the current', 'double the current', 'quadruple the current', 'leave the current unchanged'],
          answer: 1,
          explain: 'I is the product n q A v_d, so it is directly proportional to A: twice the area means twice as many carriers crossing every second. Try it with the slider — the ammeter tracks your hand.'
        },
        {
          q: 'Electrons drift at about 10⁻⁴ m/s, yet a lamp lights the instant the switch closes. This is because',
          options: ['the electrons accelerate to near light speed', 'the electric field signal propagates through the circuit at near light speed, pushing every electron at once', 'the lamp stores charge beforehand', 'vacuum in the wire carries the current'],
          answer: 1,
          explain: 'Switching on establishes an electric field around the whole circuit almost instantly (a large fraction of c). All free electrons everywhere begin drifting together — the lamp sees charge move immediately, even though each electron crawls.'
        },
        {
          q: 'The direction of conventional current in a wire is',
          options: ['the direction the electrons drift', 'opposite to the electron drift', 'perpendicular to the wire', 'undefined for metals'],
          answer: 1,
          explain: 'Conventional current is defined as the flow of positive charge, so in a metal — where only negative electrons move — it points opposite to the electron drift. In this lab the coral arrow and the blue electrons move against each other.'
        },
        {
          q: 'A current of 1 A corresponds to how many electrons passing a cross-section each second?',
          options: ['about 6.2×10¹⁸', 'about 1.6×10⁻¹⁹', 'about 8.5×10²²', 'exactly one coulomb'],
          answer: 0,
          explain: 'N = I/e = 1 / 1.602×10⁻¹⁹ ≈ 6.2×10¹⁸ electrons per second — an astonishing number, which is exactly why the slow drift still transports plenty of charge.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }
})(window.NERDLYY = window.NERDLYY || {});
