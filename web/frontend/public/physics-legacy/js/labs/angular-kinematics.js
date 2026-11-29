/* Nerdlyy — Angular Acceleration Lab: wheel spun up from rest with constant α,
   then cruising at target ω. ω–t and θ–t graphs; tangential vs centripetal
   acceleration vectors at a rim point; live equation verification. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.angularKinematics, K = N.labkit;
  var LAB = 'angular-kinematics';
  var RUN_TAIL = 4;                 /* seconds of cruise shown after spin-up completes */

  var S = {
    params: { alpha: 2, wTarget: 12, r: 0.4 },
    t: 0,
    theta: 0,                       /* integrated angle for the drawn wheel */
    phase: 'idle',                  /* idle | spinup | cruise | done */
    running: false
  };
  /* loop starts as a no-op stub: labkit.bindSlider invokes its callback once at
     bind time, and slider handlers here call resetSim() → loop.stop() before the
     real loop exists. Replaced by K.makeLoop(...) during DOMContentLoaded. */
  var IDLE_LOOP = { start: function () {}, stop: function () {}, isRunning: function () { return false; }, drawOnce: function () {} };
  var G = {}, loop = IDLE_LOOP, gOmega, gTheta;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-omega', 'graph-theta', 'run', 'pause', 'reset',
     'm-t', 'm-phase', 'm-omega', 'm-rpm', 'm-theta', 'm-rev', 'm-at', 'm-ac', 'm-atot', 'm-check',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('alpha', function (v) { S.params.alpha = v; resetSim(); draw(); }, function (v) { return U.fmt(v, 1) + ' rad/s²'; });
    K.bindSlider('wTarget', function (v) { S.params.wTarget = v; resetSim(); draw(); }, function (v) { return U.fmt(v, 0) + ' rad/s'; });
    K.bindSlider('r', function (v) { S.params.r = v; draw(); }, function (v) { return U.fmt(v, 2) + ' m'; });

    loop = K.makeLoop({
      subDt: 1 / 240,
      step: function (dt) {
        var p = S.params;
        var tUp = P.spinUpTime(0, p.wTarget, p.alpha);
        S.t += dt;
        var w = Math.min(P.omegaAt(0, p.alpha, S.t), p.wTarget);
        S.theta += w * dt;
        S.phase = S.t < tUp ? 'spinup' : 'cruise';
        if (S.t >= tUp + RUN_TAIL) { S.phase = 'done'; return false; }
        return true;
      },
      draw: draw,
      onDone: function () {
        S.running = false; setBtns('done');
        if (G['sim-badge']) G['sim-badge'].textContent = 'Run complete — press Reset to repeat';
      }
    });

    var btns = K.runButtons({
      onRun: function () { S.running = true; loop.start(); setBtns('running'); },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else { S.running = true; loop.start(); }
        setBtns(S.running ? 'running' : 'paused'); draw();
      },
      onReset: function () { resetSim(); setBtns('idle'); draw(); }
    });
    var btnRef;
    function setBtns(st) { btnRef.set(st); }
    btnRef = btns;
    btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: P.spinUpTime(0, S.params.wTarget, S.params.alpha), unit: 's', digits: 2,
          note: 't = ω/α = ' + U.fmt(S.params.wTarget, 0) + ' / ' + U.fmt(S.params.alpha, 1) + ' — from rest with constant angular acceleration.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Angular acceleration — check your understanding',
        questions: [
          {
            q: 'A wheel spins up from rest with α = 2.0 rad/s². After 3.0 s, ω and θ are:',
            options: ['ω = 6.0 rad/s, θ = 9.0 rad', 'ω = 6.0 rad/s, θ = 18 rad', 'ω = 3.0 rad/s, θ = 9.0 rad', 'ω = 2.0 rad/s, θ = 6.0 rad'],
            answer: 0,
            explain: 'ω = αt = 2.0 × 3.0 = 6.0 rad/s and θ = ½αt² = ½ × 2.0 × 9.0 = 9.0 rad. The equations cross-check: 2αθ = 36 = ω².'
          },
          {
            q: 'While the wheel is still speeding up, a rim point experiences:',
            options: ['only a tangential acceleration', 'only a centripetal acceleration', 'both a_t = αr and a_c = ω²r', 'neither, until the target speed is reached'],
            answer: 2,
            explain: 'The tangential part αr changes the speed; the centripetal part ω²r turns the path. Watch the two vectors in the lab: a_c grows as ω² and takes over completely once the motor reaches its target speed.'
          },
          {
            q: 'Once the wheel cruises at constant target ω, the tangential acceleration a_t is:',
            options: ['equal to a_c', 'zero', 'still αr', 'infinite'],
            answer: 1,
            explain: 'Constant ω means α = 0, so a_t = αr = 0. Only the centripetal ω²r remains — exactly the uniform circular motion of Topic 3.3.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    if (G['graph-omega']) gOmega = new N.Graph(G['graph-omega']);
    if (G['graph-theta']) gTheta = new N.Graph(G['graph-theta']);
    window.addEventListener('pagehide', function () {
      loop.stop();
      if (gOmega) gOmega.destroy();
      if (gTheta) gTheta.destroy();
    });
    draw();
  });

  function resetSim() {
    loop.stop(); S.running = false;
    S.t = 0; S.theta = 0; S.phase = 'idle';
  }

  function draw() {
    var p = S.params;
    var tUp = P.spinUpTime(0, p.wTarget, p.alpha);
    var w = Math.min(P.omegaAt(0, p.alpha, S.t), p.wTarget);
    var theta = P.thetaAt(0, p.alpha, Math.min(S.t, tUp)) + Math.max(0, S.t - tUp) * p.wTarget;
    var at = S.t < tUp ? P.aTangential(p.alpha, p.r) : 0;
    var ac = P.aCentripetal(w, p.r);
    var atot = P.totalAcceleration(at, ac);

    if (G['m-t']) {
      G['m-t'].innerHTML = U.fmt(S.t, 2) + ' <span class="unit">s</span>';
      G['m-phase'].textContent = S.phase === 'spinup' ? 'Spinning up (α on)' : S.phase === 'cruise' ? 'Cruising (α = 0)' : S.phase === 'done' ? 'Run complete' : 'Ready';
      G['m-omega'].innerHTML = U.fmt(w, 2) + ' <span class="unit">rad/s</span>';
      G['m-rpm'].innerHTML = U.fmt(P.omegaToRpm(w), 0) + ' <span class="unit">rpm</span>';
      G['m-theta'].innerHTML = U.fmt(theta, 2) + ' <span class="unit">rad</span>';
      G['m-rev'].innerHTML = U.fmt(theta / (2 * Math.PI), 2) + ' <span class="unit">rev</span>';
      G['m-at'].innerHTML = U.fmt(at, 2) + ' <span class="unit">m/s²</span>';
      G['m-ac'].innerHTML = U.fmt(ac, 2) + ' <span class="unit">m/s²</span>';
      G['m-atot'].innerHTML = U.fmt(atot, 2) + ' <span class="unit">m/s²</span>';
      if (G['m-check']) {
        var lhs = 2 * p.alpha * theta, rhs = w * w;
        G['m-check'].innerHTML = '2αθ = ' + U.fmt(lhs, 1) + ' · ω² = ' + U.fmt(rhs, 1) + (Math.abs(lhs - rhs) < 0.05 * Math.max(1, rhs) ? ' ✓' : ' (run to complete)');
      }
    }

    /* scene: wheel with a marked rim point and acceleration vectors */
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var cx = W / 2, cy = H / 2;
    var R = Math.min(W, H) * 0.34;

    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#E7E1D5'; ctx.lineWidth = 1;
    for (var i = 0; i < 8; i++) {
      var a0 = i * Math.PI / 4 + S.theta;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a0) * R * 0.12, cy + Math.sin(a0) * R * 0.12);
      ctx.lineTo(cx + Math.cos(a0) * R * 0.95, cy + Math.sin(a0) * R * 0.95);
      ctx.stroke();
    }
    ctx.fillStyle = '#4A5A75';
    ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, Math.PI * 2); ctx.fill();

    /* rim point at angle θ */
    var px = cx + R * Math.cos(S.theta), py = cy + R * Math.sin(S.theta);
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();
    ctx.fillStyle = '#3E4F6D'; ctx.font = '11px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText('r = ' + U.fmt(p.r, 2) + ' m', (cx + px) / 2 + (py < cy ? 14 : -14), (cy + py) / 2 - 6);
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    /* tangential acceleration vector (along motion) */
    var tx = -Math.sin(S.theta), ty = Math.cos(S.theta);
    arrow(ctx, px, py, tx * at * 1.6, ty * at * 1.6, '#FF6B50', 'a_t = ' + U.fmt(at, 2) + ' m/s²');

    /* centripetal acceleration vector (toward centre) */
    var ux = (cx - px) / R, uy = (cy - py) / R;
    arrow(ctx, px, py, ux * ac * 1.6, uy * ac * 1.6, '#5B8DEF', 'a_c = ' + U.fmt(ac, 2) + ' m/s²');

    ctx.font = '11.5px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillStyle = '#FF6B50'; ctx.fillText('tangential a_t = αr (changes speed)', 14, 22);
    ctx.fillStyle = '#5B8DEF'; ctx.fillText('centripetal a_c = ω²r (turns path)', 14, 40);
    ctx.fillStyle = '#3E4F6D'; ctx.font = '10.5px ui-monospace, monospace';
    ctx.fillText('motor: α = ' + U.fmt(p.alpha, 1) + ' rad/s² → target ω = ' + U.fmt(p.wTarget, 0) + ' rad/s', 14, H - 14);

    if (G['sim-badge']) {
      G['sim-badge'].textContent = S.phase === 'idle'
        ? 'Ready · press Run to spin up from rest'
        : 't = ' + U.fmt(S.t, 1) + ' s · ω = ' + U.fmt(w, 2) + ' rad/s · θ = ' + U.fmt(theta, 1) + ' rad';
    }

    /* graphs: analytic curves from the equations of motion */
    if (gOmega) {
      var pw = [], tEnd = Math.max(S.t, tUp + RUN_TAIL);
      for (var tt = 0; tt <= tEnd + 0.001; tt += Math.max(tEnd / 160, 0.01)) {
        pw.push({ x: tt, y: Math.min(P.omegaAt(0, p.alpha, tt), p.wTarget) });
      }
      gOmega.setSeries([
        { points: pw, color: '#FF6B50', label: 'ω(t) = αt, then target ω' },
        { points: [{ x: 0, y: p.wTarget }, { x: tEnd, y: p.wTarget }], color: '#9DD9C7', dashed: true, label: 'target ω' }
      ], { xLabel: 'Time t (s)', yLabel: 'ω (rad/s)' });
      gOmega.setMarker(S.t, w, '#172747');
      gOmega.draw();
    }
    if (gTheta) {
      var pt = [], tEnd2 = Math.max(S.t, tUp + RUN_TAIL);
      for (var t2 = 0; t2 <= tEnd2 + 0.001; t2 += Math.max(tEnd2 / 160, 0.01)) {
        var tup = Math.min(t2, tUp);
        pt.push({ x: t2, y: P.thetaAt(0, p.alpha, tup) + Math.max(0, t2 - tUp) * p.wTarget });
      }
      gTheta.setSeries([{ points: pt, color: '#5B8DEF', label: 'θ(t) = ½αt², then linear' }], { xLabel: 'Time t (s)', yLabel: 'θ (rad)' });
      gTheta.setMarker(S.t, theta, '#172747');
      gTheta.draw();
    }
  }

  function arrow(ctx, x, y, dx, dy, color, label) {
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
      ctx.textAlign = 'center';
      ctx.fillText(label, x + dx + Math.cos(ang) * 14, y + dy + Math.sin(ang) * 14 + 3);
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
