/* Nerdlyy — PV Work Lab: a quasi-static piston you drive at a controlled
   pressure. Every volume change adds W = P·dV to the ledger and paints a
   trapezoid on the PV diagram — the growing shaded area IS the work.
   Sign convention (physics): W > 0 when the gas expands (work by the gas);
   W < 0 under compression (work done on the gas).
   Physics (pure, Node-tested) lives in js/physics/pv-work.js. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.pvWork, K = N.labkit;
  var LAB = 'pv-work';

  var INK = '#172747', CORAL = '#FF6B50', BLUE = '#5B8DEF', MINT = '#1E9E7B',
    TRACK = '#9FB0C8', MUTED = '#4A5A75';

  var VMIN = 0.4e-3, VMAX = 4.6e-3;      // piston travel (m³)
  var V0 = 2e-3, P0 = 1e5;              // starting state

  var S = {
    piston: null,
    Vtarget: V0,
    mode: 'idle',
    drag: false,
    geo: null,                           // last cylinder geometry (for dragging)
    hintOn: true
  };
  var G = {}, loop, btns;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'pv-canvas', 'P', 'VT', 'run', 'pause', 'reset',
     'm-p', 'm-v', 'm-dv', 'm-w', 'm-status', 'sim-badge',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    S.piston = P.createPiston({ V: V0, P: P0 });

    K.bindSlider('P', function (v) {
      P.setPressure(S.piston, v);
      draw();
    }, function (v) { return U.fmt(v / 1e5, 2) + ' ×10⁵ Pa'; });
    K.bindSlider('VT', function (v) {
      S.Vtarget = v;
      if (S.mode !== 'running') startRun();   // scrubbing the target glides the piston
      draw();
    }, function (v) { return U.fmt(v * 1e3, 2) + ' L'; });

    btns = K.runButtons({
      onRun: startRun,
      onPause: function () {
        if (S.mode === 'running') { S.mode = 'paused'; loop.stop(); }
        else if (S.mode === 'paused') { S.mode = 'running'; loop.start(); }
        btns.set(S.mode); draw();
      },
      onReset: function () {
        loop.stop();
        S.piston = P.createPiston({ V: V0, P: P0 });
        S.Vtarget = V0; S.mode = 'idle'; S.hintOn = true;
        if (G['P']) G['P'].value = P0;
        if (G['VT']) G['VT'].value = V0;
        ['P', 'VT'].forEach(function (id) {
          var sl = document.getElementById(id);
          if (sl && sl.dispatchEvent) { try { sl.dispatchEvent(new Event('input')); } catch (e) { /* older engines */ } }
        });
        btns.set('idle'); draw();
      }
    });
    btns.set('idle');

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        // quasi-static glide toward the target volume at the current pressure
        var dV = (S.Vtarget - S.piston.V) * Math.min(1, dt * 3.2);
        if (Math.abs(S.Vtarget - S.piston.V) < 5e-7) {
          P.moveTo(S.piston, S.Vtarget);
          return false;                      // arrived — stop the stroke
        }
        P.moveTo(S.piston, S.piston.V + dV);
        return true;
      },
      draw: draw,
      onDone: function () { S.mode = 'idle'; btns.set('idle'); draw(); }
    });

    /* drag the piston head directly (mouse / touch / pen) */
    var cv = G['sim-canvas'];
    if (cv) {
      cv.style.touchAction = 'none';
      cv.addEventListener('pointerdown', function (e) {
        if (!S.geo) return;
        var x = e.clientX - cv.getBoundingClientRect().left;
        var y = e.clientY - cv.getBoundingClientRect().top;
        var py = S.geo.py;
        var cx = (S.geo.x0 + S.geo.x1) / 2;
        var onPiston = y > py - 26 && y < py + 26;
        var onGrip = y > 0 && y < 30 && Math.abs(x - cx) < 46;
        if (onPiston || onGrip) {
          S.drag = true; S.hintOn = false;
          try { cv.setPointerCapture(e.pointerId); } catch (err) { /* older engines */ }
          e.preventDefault();
        }
      });
      cv.addEventListener('pointermove', function (e) {
        if (!S.drag || !S.geo) return;
        var rect = cv.getBoundingClientRect();
        var y = e.clientY - rect.top;
        var frac = U.clamp((S.geo.yBot - y) / (S.geo.yBot - S.geo.yTop), 0, 1);
        var V = VMIN + frac * (VMAX - VMIN);
        P.moveTo(S.piston, V);
        S.Vtarget = V;
        if (G['VT']) { G['VT'].value = V; }
        var lab = document.getElementById('VT-val');
        if (lab) lab.innerHTML = U.fmt(V * 1e3, 2) + ' L';
        draw();
      });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
        cv.addEventListener(ev, function () { S.drag = false; });
      });
    }

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: P.workConstantP(1e5, 2e-3), unit: 'J', digits: 0,
          note: 'W = P·ΔV = 1.0 × 10⁵ Pa × 2.0 × 10⁻³ m³ = 200 J done BY the gas. Compressing by the same amount at the same pressure would give −100 J per 1.0 × 10⁻³ m³ — the sign flips, the gas is then absorbing work.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'PV work — check your understanding',
        questions: [
          {
            q: 'A gas at a constant 1.0 × 10⁵ Pa expands by 2.0 × 10⁻³ m³. The work done by the gas is',
            options: ['50 J', '200 J', '2.0 × 10⁻³ J', '−200 J'],
            answer: 1,
            explain: 'W = PΔV = 1.0 × 10⁵ × 2.0 × 10⁻³ = 200 J. On the PV diagram that is exactly the shaded rectangle under the constant-pressure line.'
          },
          {
            q: 'The same gas is now compressed by 1.0 × 10⁻³ m³ at 1.0 × 10⁵ Pa. Using the physics sign convention (W = work done by the gas), the work is',
            options: ['+100 J', '−100 J', '+0.1 J', 'zero — compression is free'],
            answer: 1,
            explain: 'ΔV is negative, so W = PΔV = −100 J: the surroundings do 100 J of work ON the gas. Chemistry writes this same event as +100 J of work on the gas in ΔU = Q + W — a different bookkeeping, not a different physics.'
          },
          {
            q: 'A gas expands by 2.0 × 10⁻³ m³ at 2.0 × 10⁵ Pa, then is compressed back along a lower 1.0 × 10⁵ Pa isobar. Over the full cycle the net work is',
            options: ['−200 J', 'zero — it returns to the start', '+200 J', '+600 J'],
            answer: 2,
            explain: 'Out at high pressure (+400 J), back at low pressure (−200 J): net +200 J, the enclosed area on the PV diagram. Expand high, squeeze low — every heat engine runs on this loop, and running it backwards is how refrigerators pay for their cooling.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); });
    window.addEventListener('resize', draw);
    draw();
  });

  function startRun() {
    if (!loop || S.mode === 'running') return;   // loop not built yet during slider init
    S.mode = 'running'; S.hintOn = false;
    loop.start(); btns.set('running');
  }

  /* ================= drawing ================= */
  function draw() {
    drawCylinder();
    drawPV();
    updateReadouts();
  }

  function drawCylinder() {
    var cv = G['sim-canvas']; if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var p = S.piston;

    var x0 = W * 0.30, x1 = W * 0.64, yTop = 40, yBot = H - 46;
    var frac = U.clamp((p.V - VMIN) / (VMAX - VMIN), 0, 1);
    var py = yBot - frac * (yBot - yTop);
    S.geo = { x0: x0, x1: x1, yTop: yTop, yBot: yBot, py: py };

    /* cylinder */
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    rr(ctx, x0, yTop, x1 - x0, yBot - yTop, 8); ctx.fill(); ctx.stroke();
    /* gas — blue tint, darker when compressed (higher pressure) */
    var pF = U.clamp((p.P - 0.4e5) / (4.2e5 - 0.4e5), 0, 1);
    var g = ctx.createLinearGradient(0, py, 0, yBot);
    g.addColorStop(0, 'rgba(141,181,244,' + (0.5 - 0.25 * pF) + ')');
    g.addColorStop(1, 'rgba(91,141,239,' + (0.22 + 0.3 * pF) + ')');
    ctx.fillStyle = g;
    ctx.fillRect(x0 + 2, py, x1 - x0 - 4, yBot - py - 2);

    /* pressure arrows on the piston face: external load pushing down */
    var nArr = 4;
    for (var i = 0; i < nArr; i++) {
      var ax = x0 + 18 + i * ((x1 - x0 - 36) / (nArr - 1));
      arrowV(ctx, ax, py - 34, 16 + 14 * pF, CORAL);
    }

    /* piston + rod + grip */
    ctx.fillStyle = INK;
    rr(ctx, x0 - 12, py - 13, (x1 - x0) + 24, 15, 5); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo((x0 + x1) / 2, py - 13); ctx.lineTo((x0 + x1) / 2, 16); ctx.stroke();
    /* grip handle */
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = CORAL; ctx.lineWidth = 3;
    rr(ctx, (x0 + x1) / 2 - 34, 6, 68, 16, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = CORAL;
    for (var hx = (x0 + x1) / 2 - 24; hx <= (x0 + x1) / 2 + 24; hx += 12) {
      ctx.beginPath(); ctx.moveTo(hx, 9); ctx.lineTo(hx, 19); ctx.stroke();
    }
    if (S.hintOn) {
      txt(ctx, 'drag the grip to move the piston', (x0 + x1) / 2 + 88, 14, { color: MUTED, size: 10.5, align: 'left' });
    }

    /* volume scale beside the cylinder */
    ctx.strokeStyle = 'rgba(23,39,71,.25)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x1 + 26, yTop); ctx.lineTo(x1 + 26, yBot); ctx.stroke();
    ctx.font = '10px ui-monospace, monospace'; ctx.fillStyle = MUTED; ctx.textAlign = 'left';
    for (var L = 0; L <= 4; L += 1) {
      var Vy = yBot - U.clamp((L * 1e-3 - VMIN) / (VMAX - VMIN), 0, 1) * (yBot - yTop);
      ctx.beginPath(); ctx.moveTo(x1 + 22, Vy); ctx.lineTo(x1 + 30, Vy); ctx.stroke();
      ctx.fillText(U.fmt(L, 0) + ' L', x1 + 34, Vy + 3);
    }

    /* live labels */
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 11px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('V = ' + U.fmt(p.V * 1e3, 2) + ' L', x0 + 8, py + 26);
    ctx.fillText('P = ' + U.fmt(p.P / 1e5, 2) + ' ×10⁵ Pa', x0 + 8, py + 42);
    ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.font = '700 11px Segoe UI, sans-serif';
    ctx.fillText('quasi-static piston · pressure set by the slider', (x0 + x1) / 2, yBot + 16);
    ctx.fillStyle = MUTED; ctx.font = '10.5px Segoe UI, sans-serif';
    ctx.fillText('gas pressure follows the controlled load at every instant', (x0 + x1) / 2, yBot + 31);

    /* work chip: sign of the latest motion */
    var dV = P.netDV(p);
    var dW = p.W;
    if (Math.abs(dW) > 0.5 || S.drag || S.mode === 'running') {
      var chip = dW >= 0 ? 'W = +' + U.fmt(dW, 1) + ' J (by the gas)' : 'W = ' + U.fmt(dW, 1) + ' J (on the gas)';
      var col = dW >= 0 ? CORAL : BLUE;
      if (Math.abs(dV) > 1e-9) {
        arrowV(ctx, x0 - 30, py + (dV > 0 ? -20 : 4), dV > 0 ? -26 : 26, col);
      }
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = col; ctx.lineWidth = 1.6;
      rr(ctx, 16, yTop + 6, 128, 26, 13); ctx.fill(); ctx.stroke();
      txt(ctx, chip, 80, yTop + 19, { color: col, size: 10.5, weight: 700 });
    }
  }

  function drawPV() {
    var cv = G['pv-canvas']; if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var p = S.piston;

    /* fixed plot box: V 0–5 L, P 0–4.6e5 Pa */
    var VMAXP = 5e-3, PMAXP = 4.6e5;
    var padL = 52, padB = 40, padT = 26, padR = 16;
    var pw = W - padL - padR, ph = H - padT - padB;
    function X(V) { return padL + (V / VMAXP) * pw; }
    function Y(Pa) { return padT + ph - (Pa / PMAXP) * ph; }

    /* grid + ticks */
    ctx.font = '10px ui-monospace, monospace';
    ctx.strokeStyle = 'rgba(23,39,71,.09)'; ctx.lineWidth = 1;
    ctx.fillStyle = MUTED; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (var L = 0; L <= 5; L++) {
      var gx = X(L * 1e-3);
      ctx.beginPath(); ctx.moveTo(gx, padT); ctx.lineTo(gx, padT + ph); ctx.stroke();
      ctx.fillText(String(L), gx, padT + ph + 7);
    }
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (var Pb = 0; Pb <= 4; Pb++) {
      var gy = Y(Pb * 1e5);
      ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(padL + pw, gy); ctx.stroke();
      ctx.fillText(String(Pb), padL - 8, gy);
    }
    /* axes */
    ctx.strokeStyle = '#4A5A75'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + ph); ctx.lineTo(padL + pw, padT + ph); ctx.stroke();
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 11px Segoe UI, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText('Volume (L)', padL + pw / 2, H - 4);
    ctx.save(); ctx.translate(12, padT + ph / 2); ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('Pressure (×10⁵ Pa)', 0, 0); ctx.restore();

    /* shaded work area: one trapezoid per path segment, colored by sign */
    var path = p.path;
    for (var i = 0; i + 1 < path.length; i++) {
      var a = path[i], b = path[i + 1];
      var dV = b.V - a.V;
      if (Math.abs(dV) < 1e-12) continue;          // vertical reset: zero area
      ctx.fillStyle = dV > 0 ? 'rgba(255,107,80,.30)' : 'rgba(91,141,239,.30)';
      ctx.beginPath();
      ctx.moveTo(X(a.V), Y(0));
      ctx.lineTo(X(a.V), Y(a.P));
      ctx.lineTo(X(b.V), Y(b.P));
      ctx.lineTo(X(b.V), Y(0));
      ctx.closePath();
      ctx.fill();
    }

    /* the path itself */
    if (path.length > 1) {
      ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath();
      path.forEach(function (pt, j) {
        var px = X(pt.V), py2 = Y(pt.P);
        if (j === 0) ctx.moveTo(px, py2); else ctx.lineTo(px, py2);
      });
      ctx.stroke();
    }

    /* start + current markers */
    ctx.fillStyle = MINT;
    ctx.beginPath(); ctx.arc(X(path[0].V), Y(path[0].P), 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = CORAL;
    ctx.beginPath(); ctx.arc(X(p.V), Y(p.P), 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.6; ctx.stroke();

    /* annotation */
    var col = p.W >= 0 ? CORAL : BLUE;
    ctx.fillStyle = INK; ctx.font = '700 11.5px Segoe UI, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('W = ∫ P dV = ' + (p.W >= 0 ? '+' : '') + U.fmt(p.W, 1) + ' J', padL + 10, padT + 4);
    ctx.fillStyle = MUTED; ctx.font = '10.5px Segoe UI, sans-serif';
    ctx.fillText('shaded area = work · coral: by the gas (expansion) · blue: on the gas (compression)', padL + 10, padT + 20);
    ctx.fillStyle = MINT;
    ctx.fillText('start', X(path[0].V) + 7, Y(path[0].P) - 7);
  }

  function updateReadouts() {
    if (!G['m-p'] || !S.piston) return;
    var p = S.piston;
    var dV = P.netDV(p);
    var verdict = P.describe(p.W);
    G['m-p'].innerHTML = U.fmt(p.P / 1e5, 2) + ' <span class="unit">×10⁵ Pa</span>';
    G['m-v'].innerHTML = U.fmt(p.V * 1e3, 2) + ' <span class="unit">L</span>';
    G['m-dv'].innerHTML = (dV >= 0 ? '+' : '') + U.sci(dV, 2) + ' <span class="unit">m³</span>';
    G['m-w'].innerHTML = (p.W >= 0 ? '+' : '') + U.fmt(p.W, 1) + ' <span class="unit">J</span>';
    if (G['m-status']) {
      var area = P.trapezoidWork(p.path);
      G['m-status'].innerHTML = 'Physics convention: W = ∫P dV counts work done BY the gas — currently ' +
        (p.W >= 0 ? '+' : '') + U.fmt(p.W, 1) + ' J, ' + verdict.by + '. Shaded-area check: Σ½(Pᵢ+Pᵢ₊₁)ΔVᵢ = ' +
        U.fmt(area, 1) + ' J (matches the ledger). Chemistry flips the sign and writes ΔU = Q + W.';
    }
    if (G['sim-badge']) {
      G['sim-badge'].innerHTML = (S.mode === 'running' ? 'Gliding · ' : S.drag ? 'Dragging · ' : S.mode === 'paused' ? 'Paused · ' : 'Ready · ') +
        'P = ' + U.fmt(p.P / 1e5, 2) + '×10⁵ Pa · V = ' + U.fmt(p.V * 1e3, 2) + ' L · W = ' +
        (p.W >= 0 ? '+' : '') + U.fmt(p.W, 1) + ' J';
    }
  }

  /* ---------- small canvas helpers ---------- */
  function arrowV(ctx, x, y, len, color) {
    if (Math.abs(len) < 3) return;
    var dir = len > 0 ? 1 : -1;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + len); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y + len);
    ctx.lineTo(x - 4.5, y + len - 7 * dir);
    ctx.lineTo(x + 4.5, y + len - 7 * dir);
    ctx.closePath(); ctx.fill();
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
