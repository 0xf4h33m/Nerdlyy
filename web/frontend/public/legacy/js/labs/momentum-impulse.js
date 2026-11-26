/* Nerdlyy — Momentum & Impulse Lab: a cart is pushed by a force pulse of
   chosen size, duration and shape. The shaded force–time area is the impulse,
   and the before/after bookkeeping verifies J = Δp = m v − m v₀. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.momentumImpulse, K = N.labkit;
  var LAB = 'momentum-impulse';

  var S = {
    params: { m: 4, F: 50, T: 0.4, shape: 'constant' },
    state: null,
    mode: 'idle'
  };
  var G = {}, loop;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'pulse-canvas', 'sim-badge', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result',
     'm-t', 'm-f', 'm-j', 'm-v', 'm-p', 'm-ke', 'm-status', 'airbag-line'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('m', setP('m'), function (v) { return U.fmt(v, 1) + ' kg'; });
    K.bindSlider('F', setP('F'), function (v) { return U.fmt(v, 0) + ' N'; });
    K.bindSlider('T', setP('T'), function (v) { return U.fmt(v, 2) + ' s'; });
    var shapeSel = document.getElementById('shape');
    if (shapeSel) shapeSel.addEventListener('change', function () {
      S.params.shape = shapeSel.value === 'half-sine' ? 'half-sine' : 'constant';
      resetSim();
    });

    loop = K.makeLoop({
      subDt: 1 / 120,
      step: function (dt) {
        var res = P.step(S.state, S.params, dt);
        S.state.J += res.J;
        if (S.state.t >= S.params.T + 2.5 || S.state.x > 23) { S.mode = 'done'; return false; }
        return true;
      },
      draw: draw,
      onDone: function () { btns.set('done'); }   /* re-enable Run after a natural end */
    });

    var btns = K.runButtons({
      onRun: function () {
        if (S.mode === 'done') resetSim();
        S.mode = 'running'; loop.start(); btns.set('running');
      },
      onPause: function () {
        if (S.mode === 'running') { S.mode = 'paused'; loop.stop(); }
        else if (S.mode === 'paused') { S.mode = 'running'; loop.start(); }
        btns.set(S.mode); draw();
      },
      onReset: function () { resetSim(); btns.set('idle'); }
    });
    btns.set('idle');

    K.completeButton(LAB);

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var p = S.params;
        var v = P.velocityAfter(p.m, 0, P.impulseOf(p.shape, p.F, p.T));
        return {
          actual: v, unit: 'm/s', digits: 2,
          note: 'J = ' + (p.shape === 'half-sine' ? '2 F T / π' : 'F × T') + ' = ' +
            U.fmt(P.impulseOf(p.shape, p.F, p.T), 1) + ' N·s, then v = J / m = ' +
            U.fmt(P.impulseOf(p.shape, p.F, p.T), 1) + ' / ' + U.fmt(p.m, 1) + ' kg.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Momentum & impulse — check your understanding',
        questions: [
          {
            q: 'A 50 N force acts on a 4 kg cart at rest for 0.4 s. The cart’s final speed is:',
            options: ['5 m/s', '12.5 m/s', '20 m/s', '0.4 m/s'],
            answer: 0,
            explain: 'J = F Δt = 50 × 0.4 = 20 N·s, and J = Δp = m v (it started at rest), so v = 20/4 = 5 m/s. The same impulse on a heavier cart would buy less speed.'
          },
          {
            q: 'An airbag protects a passenger mainly by:',
            options: ['removing the momentum change', 'spreading the same momentum change over a longer time, so the peak force is smaller', 'reducing the passenger’s mass', 'increasing the impulse'],
            answer: 1,
            explain: 'The Δp is fixed by the crash (same mass, same speed change). F_avg = Δp/Δt: inflate Δt and the force drops proportionally. Airbags, crumple zones and bent knees all buy time, not less momentum change.'
          },
          {
            q: 'On a force–time graph, the impulse is:',
            options: ['the slope of the curve', 'the area under the curve', 'the peak height', 'the final value of F'],
            answer: 1,
            explain: 'J = ∫F dt — literally the area. A tall narrow pulse and a short wide one can deliver the same impulse: 100 N for 0.2 s matches 50 N for 0.4 s. Watch the shaded area stay put when you trade height for width.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); });
    window.addEventListener('resize', draw);
    resetSim();
  });

  function setP(key) {
    return function (v) { S.params[key] = v; resetSim(); };
  }

  function resetSim() {
    if (loop) loop.stop();   /* loop not built yet during first slider init */
    S.state = { t: 0, x: 0, v: 0, J: 0 };
    S.mode = 'idle';
    draw();
  }

  function updateReadouts() {
    if (!G['m-t']) return;
    var p = S.params, st = S.state;
    var inPulse = st.t < p.T;
    var fNow = inPulse ? P.forceAt(p.shape, p.F, p.T, st.t) : 0;
    G['m-t'].innerHTML = U.fmt(st.t, 2) + ' <span class="unit">s</span>';
    G['m-f'].innerHTML = U.fmt(fNow, 1) + ' <span class="unit">N</span>';
    G['m-j'].innerHTML = U.fmt(st.J, 2) + ' <span class="unit">N·s</span>';
    G['m-v'].innerHTML = U.fmt(st.v, 2) + ' <span class="unit">m/s</span>';
    G['m-p'].innerHTML = U.fmt(P.momentum(p.m, st.v), 2) + ' <span class="unit">kg·m/s</span>';
    G['m-ke'].innerHTML = U.fmt(P.kineticEnergy(p.m, st.v), 2) + ' <span class="unit">J</span>';
    if (G['m-status']) {
      if (S.mode === 'done') {
        var vFinal = P.velocityAfter(p.m, 0, P.impulseOf(p.shape, p.F, p.T));
        G['m-status'].textContent = 'Pulse over: J = ' + U.fmt(P.impulseOf(p.shape, p.F, p.T), 1) + ' N·s delivered, cart coasts at v = ' +
          U.fmt(vFinal, 2) + ' m/s with p = ' + U.fmt(P.momentum(p.m, vFinal), 1) + ' kg·m/s. J = Δp checks out.';
      } else if (inPulse && S.mode !== 'idle') {
        G['m-status'].textContent = 'Pushing: the shaded area so far (' + U.fmt(st.J, 1) + ' N·s) equals the momentum gained so far.';
      } else if (S.mode === 'idle') {
        G['m-status'].textContent = 'Cart at rest, p₀ = 0. Press Run to deliver the pulse.';
      } else {
        G['m-status'].textContent = 'Pulse finished — no net force, so the cart coasts at constant velocity (Newton’s first law).';
      }
    }
    if (G['airbag-line']) {
      var J = P.impulseOf(p.shape, p.F, p.T);
      var Favg = J / Math.max(p.T, 1e-9);
      var long = p.T * 10;
      G['airbag-line'].innerHTML = 'Airbag arithmetic: the same J = ' + U.fmt(J, 1) + ' N·s spread over ' +
        U.fmt(long, 1) + ' s (ten times longer) would need only F<sub>avg</sub> = J/Δt = ' + U.fmt(J / long, 1) +
        ' N instead of ' + U.fmt(Favg, 1) + ' N.';
    }
  }

  /* ---------------- drawing ---------------- */
  function draw() {
    drawTrack();
    drawPulse();
    updateReadouts();
    if (G['sim-badge']) {
      var p = S.params;
      G['sim-badge'].textContent = S.mode === 'running'
        ? (S.state.t < p.T ? 'Pushing · F = ' + U.fmt(P.forceAt(p.shape, p.F, p.T, S.state.t), 0) + ' N' : 'Coasting') + ' · t = ' + U.fmt(S.state.t, 2) + ' s'
        : S.mode === 'paused' ? 'Paused at t = ' + U.fmt(S.state.t, 2) + ' s'
        : S.mode === 'done' ? 'Done · v = ' + U.fmt(S.state.v, 2) + ' m/s'
        : 'Ready · pulse ' + U.fmt(p.F, 0) + ' N × ' + U.fmt(p.T, 2) + ' s';
    }
  }

  function drawTrack() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var f = U.fitCanvas(cv), ctx = f.ctx, W = f.w, H = f.h;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    var p = S.params;
    var trackY = H - 70;
    var x0 = 46, x1 = W - 16;
    function wx(m) { return x0 + (m / 25) * (x1 - x0); }

    /* track + scale */
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 4;
    line(ctx, x0, trackY, x1, trackY);
    ctx.fillStyle = '#4A5A75'; ctx.font = '10.5px ui-monospace, monospace'; ctx.textAlign = 'center';
    for (var m = 0; m <= 25; m += 5) {
      line(ctx, wx(m), trackY, wx(m), trackY + 8, '#C3CDDD', 1.5);
      ctx.fillText(m + ' m', wx(m), trackY + 22);
    }

    /* cart */
    var size = 24 + 14 * Math.cbrt(p.m / 10);
    var cx = wx(S.state.x);
    ctx.fillStyle = S.mode === 'running' && S.state.t < p.T ? '#FF6B50' : '#2B3B5C';
    ctx.strokeStyle = '#172747'; ctx.lineWidth = 2;
    roundRect(ctx, cx - size / 2, trackY - size, size, size, 6);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '600 11px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(U.fmt(p.m, 1) + ' kg', cx, trackY - size / 2 + 4);

    /* force arrow while the pulse is on */
    if (S.state.t < p.T && S.mode !== 'idle') {
      var fNow = P.forceAt(p.shape, p.F, p.T, S.state.t);
      var sc = 60 / Math.max(40, p.F);
      arrow(ctx, cx, trackY - size - 12, fNow * sc, 0, '#FF6B50', 'F = ' + U.fmt(fNow, 0) + ' N');
    }

    /* momentum bar under the cart */
    var pNow = P.momentum(p.m, S.state.v);
    var pMax = P.impulseOf(p.shape, p.F, p.T);
    var barW = Math.min(1, Math.abs(pNow) / Math.max(pMax, 1e-9)) * 120;
    if (barW > 1) {
      ctx.fillStyle = '#9DD9C7';
      ctx.fillRect(cx - 60, trackY + 32, barW, 8);
      ctx.strokeStyle = '#1E9E7B'; ctx.lineWidth = 1;
      ctx.strokeRect(cx - 60, trackY + 32, 120, 8);
      ctx.fillStyle = '#1E9E7B'; ctx.font = '10.5px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText('p = ' + U.fmt(pNow, 1) + ' kg·m/s', cx, trackY + 55);
    }
  }

  function drawPulse() {
    var cv = G['pulse-canvas'];
    if (!cv) return;
    var f = U.fitCanvas(cv), ctx = f.ctx, W = f.w, H = f.h;
    ctx.clearRect(0, 0, W, H);
    var p = S.params;
    var pad = { l: 48, r: 14, t: 18, b: 34 };
    var pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
    var tMax = Math.max(p.T * 1.15, 0.5);
    var fMax = p.F * 1.12;
    function X(t) { return pad.l + t / tMax * pw; }
    function Y(fv) { return pad.t + ph - fv / fMax * ph; }

    /* grid + ticks */
    ctx.font = '10.5px ui-monospace, monospace';
    ctx.fillStyle = '#3E4F6D'; ctx.strokeStyle = 'rgba(23,39,71,.09)'; ctx.lineWidth = 1;
    var tStep = niceStep(tMax / 5);
    for (var tv = 0; tv <= tMax + 1e-9; tv += tStep) {
      line(ctx, X(tv), pad.t, X(tv), pad.t + ph);
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(fmt(tv), X(tv), pad.t + ph + 6);
    }
    var fStep = niceStep(fMax / 4);
    for (var fv = 0; fv <= fMax + 1e-9; fv += fStep) {
      line(ctx, pad.l, Y(fv), pad.l + pw, Y(fv));
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(fmt(fv), pad.l - 6, Y(fv));
    }

    /* pulse curve */
    var pts = [];
    for (var t = 0; t <= Math.min(p.T, tMax) + 1e-9; t += Math.max(0.005, p.T / 100)) {
      pts.push({ x: X(t), y: Y(P.forceAt(p.shape, p.F, p.T, t)) });
    }
    pts.push({ x: X(Math.min(p.T, tMax)), y: Y(0) });
    /* shaded area = impulse */
    ctx.fillStyle = 'rgba(157,217,199,.45)';
    ctx.beginPath();
    ctx.moveTo(X(0), Y(0));
    pts.forEach(function (pt) { ctx.lineTo(pt.x, pt.y); });
    ctx.lineTo(X(Math.min(p.T, tMax)), Y(0));
    ctx.closePath(); ctx.fill();
    /* outline */
    ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    pts.forEach(function (pt, i) { if (i === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y); });
    ctx.stroke();

    /* elapsed portion (up to current time) */
    if (S.state.t > 0 && S.state.t < p.T) {
      ctx.strokeStyle = '#172747'; ctx.lineWidth = 1.2;
      line(ctx, X(S.state.t), pad.t, X(S.state.t), pad.t + ph, 'rgba(23,39,71,.4)', 1.2);
    }

    /* axes */
    ctx.strokeStyle = '#4A5A75'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, pad.t + ph); ctx.lineTo(pad.l + pw, pad.t + ph); ctx.stroke();

    /* labels */
    var J = P.impulseOf(p.shape, p.F, p.T);
    ctx.fillStyle = '#1E9E7B'; ctx.font = '600 11.5px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText('area = J = ' + U.fmt(J, 1) + ' N·s', X(p.T / 2), Y(p.F * 0.55) - 8);
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 11px Segoe UI, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText('Time (s)', pad.l + pw / 2, H - 2);
    ctx.save();
    ctx.translate(12, pad.t + ph / 2); ctx.rotate(-Math.PI / 2);
    ctx.textBaseline = 'top'; ctx.fillText('F (N)', 0, 0);
    ctx.restore();
  }

  /* ---------------- helpers ---------------- */
  function line(ctx, x1, y1, x2, y2, color, w) {
    ctx.strokeStyle = color || 'rgba(23,39,71,.09)'; ctx.lineWidth = w || 1;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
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
  function arrow(ctx, x, y, dx, dy, color, label) {
    var len = Math.hypot(dx, dy);
    if (len < 3) return;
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
      ctx.textAlign = dx >= 0 ? 'left' : 'right';
      ctx.fillText(label, x + dx + (dx >= 0 ? 6 : -6), y - 6);
    }
  }
  function niceStep(span) {
    if (span <= 0 || !isFinite(span)) return 1;
    var mag = Math.pow(10, Math.floor(Math.log10(span)));
    var norm = span / mag;
    return (norm >= 5 ? 10 : norm >= 2 ? 5 : norm >= 1 ? 2 : 1) * mag;
  }
  function fmt(v) {
    if (Math.abs(v) >= 1e5 || (Math.abs(v) < 1e-3 && v !== 0)) return v.toExponential(1);
    return String(Math.round(v * 100) / 100);
  }
})(window.NERDLYY = window.NERDLYY || {});
