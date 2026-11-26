/* Nerdlyy — Artificial Gravity Lab: rotating station with rim inhabitants,
   g_art = ω²r meter at any radius, comfort diagnostics, design challenge,
   and a Coriolis drop test (ball released from an inner platform). */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.artificialGravity, K = N.labkit;
  var LAB = 'artificial-gravity';
  var VIS_SLOW = 3;                     /* visual time slowdown — geometry preserved */
  var PERSON_H = 2;                     /* inhabitant height for the gradient readout, m */

  var S = {
    params: { R: 100, T: 20, frac: 1 },
    psi: 0,                             /* station visual angle */
    running: false,
    ball: null                          /* {t, tImpact, r0} drop-test ball */
  };
  var G = {}, loop;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'run', 'pause', 'reset', 'drop-btn',
     'm-omega', 'm-rpm', 'm-grim', 'm-gprobe', 'm-vrim', 'm-grad', 'm-cor', 'm-comfort',
     'gmeter', 'gmeter-val',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('R', function (v) { S.params.R = v; onParam(); }, function (v) { return U.fmt(v, 0) + ' m'; });
    K.bindSlider('T', function (v) { S.params.T = v; onParam(); }, function (v) { return U.fmt(v, 1) + ' s'; });
    K.bindSlider('frac', function (v) { S.params.frac = v; draw(); }, function (v) { return U.fmt(v * 100, 0) + '% of R'; });

    loop = K.makeLoop({
      subDt: 1 / 120,
      step: function (dt) {
        var w = P.omegaFromPeriod(S.params.T) / VIS_SLOW;   /* visual spin */
        S.psi += w * dt;
        if (S.ball) {
          S.ball.t += dt;
          if (S.ball.t >= S.ball.tImpact) {
            finishBall();
            return true;
          }
        }
        return true;
      },
      draw: draw
    });

    var btnRef;
    var btns = K.runButtons({
      onRun: function () { S.running = true; loop.start(); setBtns('running'); },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else { S.running = true; loop.start(); }
        setBtns(S.running ? 'running' : 'paused'); draw();
      },
      onReset: function () {
        loop.stop(); S.running = false; S.psi = 0; S.ball = null;
        setBtns('idle'); draw();
      }
    });
    function setBtns(st) { btnRef.set(st); }
    btnRef = btns;
    btns.set('idle');

    if (G['drop-btn']) G['drop-btn'].addEventListener('click', function () {
      var w = P.omegaFromPeriod(S.params.T);
      var r0 = 0.6 * S.params.R;                    /* inner platform */
      var d = P.dropTest(w, r0, S.params.R);
      if (!d) { U.toast('The station must spin for a drop test — press Run first.', 'warn'); return; }
      S.ball = { t: 0, tImpact: d.t * VIS_SLOW, r0: r0, deflectionDeg: d.deflectionDeg, thetaR: S.psi + Math.PI / 2 };
      if (!S.running) { S.running = true; loop.start(); setBtns('running'); }
      U.toast('Test ball released from the platform at r = ' + U.fmt(r0, 0) + ' m. Watch where it lands relative to “down”.', 'info');
    });

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: P.periodForG(S.params.R, 9.81), unit: 's', digits: 2,
          note: 'T = 2π√(r/g) with r = ' + U.fmt(S.params.R, 0) + ' m and g = 9.81 m/s². Design-challenge answer for this radius.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Artificial gravity — check your understanding',
        questions: [
          {
            q: 'A 100 m radius station rotates with a 20 s period. The artificial gravity on the rim is about:',
            options: ['1.0 m/s²', '3.1 m/s²', '9.9 m/s²', '98 m/s²'],
            answer: 2,
            explain: 'g_art = 4π²r/T² = 39.48 × 100 / 400 ≈ 9.87 m/s² — the default setting of this lab, a convincing 1 g.'
          },
          {
            q: 'The “gravity” of a rotating station is really:',
            options: ['gravity made by the station’s mass', 'the inward push of the floor turning you in a circle', 'a centrifugal force field filling the room', 'magnetism in the boots'],
            answer: 1,
            explain: 'Nothing attracts you. The floor must push you inward (centripetal, toward the axis) to turn you with the station, and you feel that push as a floor. Dropped objects travel straight while the floor curves up to meet them.'
          },
          {
            q: 'Why do designers prefer large, slowly rotating stations?',
            options: ['small ones cannot reach 1 g', 'fast spins cause Coriolis effects and head-to-foot gravity differences', 'large ones need less energy', 'small ones would fly apart'],
            answer: 1,
            explain: 'Any radius can reach 1 g by spinning fast enough — but the head (closer to the axis) then feels noticeably less g, and moving objects curve oddly. Big radius + slow spin keeps both effects small.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); });
    draw();
  });

  function onParam() {
    if (S.ball) S.ball = null;
    draw();
  }

  function finishBall() {
    var d = S.ball.deflectionDeg;
    U.toast('Ball landed ' + U.fmt(Math.abs(d), 1) + '° ' + (d < 0 ? 'behind (antispinward of) ' : 'ahead of ') + 'the release point’s “down”. In the station frame its path curved — the Coriolis effect.', 'ok');
    S.ball = null;
  }

  function draw() {
    var p = S.params;
    var w = P.omegaFromPeriod(p.T);
    var gRim = P.gArtFromOmega(w, p.R);
    var rProbe = p.frac * p.R;
    var gProbe = P.gArtFromOmega(w, rProbe);
    var rpm = w * 60 / (2 * Math.PI);

    if (G['m-omega']) {
      G['m-omega'].innerHTML = U.fmt(w, 3) + ' <span class="unit">rad/s</span>';
      G['m-rpm'].innerHTML = U.fmt(rpm, 2) + ' <span class="unit">rpm</span>';
      G['m-grim'].innerHTML = U.fmt(gRim, 2) + ' <span class="unit">m/s²</span>';
      G['m-gprobe'].innerHTML = U.fmt(gProbe, 2) + ' <span class="unit">m/s²</span>';
      G['m-vrim'].innerHTML = U.fmt(P.rimSpeed(w, p.R), 1) + ' <span class="unit">m/s</span>';
      G['m-grad'].innerHTML = U.fmt(P.headFootGradient(w, PERSON_H), 2) + ' <span class="unit">m/s²</span>';
      G['m-cor'].innerHTML = U.fmt(P.coriolisAccel(w, 1.4), 2) + ' <span class="unit">m/s²</span>';
      var comfort = rpm <= 2 ? 'Comfortable spin (≤ 2 rpm)' : rpm <= 4 ? 'Tolerable — some nausea risk' : 'Uncomfortable — fast spin';
      G['m-comfort'].textContent = comfort;
      G['m-comfort'].style.color = rpm <= 2 ? 'var(--ok)' : rpm <= 4 ? 'var(--warn)' : 'var(--err)';
    }

    /* DOM g-meter for the probe position */
    if (G['gmeter']) {
      var pct = U.clamp(gProbe / 15 * 100, 0, 100);
      G['gmeter'].style.width = pct + '%';
      G['gmeter'].style.background = Math.abs(gProbe - 9.81) < 0.3 ? 'var(--ok)' : 'linear-gradient(90deg, var(--nerdlyy-blue), var(--nerdlyy-coral))';
      G['gmeter-val'].textContent = 'g at probe: ' + U.fmt(gProbe, 2) + ' m/s² (' + U.fmt(gProbe / 9.81, 2) + ' g)';
    }

    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var cx = W / 2, cy = H / 2;
    var Rpx = Math.min(W, H) * 0.38;

    /* station ring (top view) */
    ctx.strokeStyle = '#2B3B5C'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.arc(cx, cy, Rpx, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, Rpx - 9, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, Rpx + 9, 0, Math.PI * 2); ctx.stroke();

    /* spokes + hub (rotating with psi) */
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 2;
    for (var i = 0; i < 4; i++) {
      var a = S.psi + i * Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12);
      ctx.lineTo(cx + Math.cos(a) * (Rpx - 12), cy + Math.sin(a) * (Rpx - 12));
      ctx.stroke();
    }
    ctx.fillStyle = '#172747';
    ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '600 9px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('axis', cx, cy + 3);

    /* rim markings so rotation is visible */
    for (var k = 0; k < 12; k++) {
      var am = S.psi + k * Math.PI / 6;
      ctx.strokeStyle = '#4A5A75'; ctx.lineWidth = k % 3 === 0 ? 2.4 : 1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(am) * (Rpx - 10), cy + Math.sin(am) * (Rpx - 10));
      ctx.lineTo(cx + Math.cos(am) * (Rpx + 10), cy + Math.sin(am) * (Rpx + 10));
      ctx.stroke();
    }

    /* inhabitant on the rim, with outward "down" arrow = g_art */
    var ha = S.psi;                                     /* habitant angle */
    var hx = cx + Math.cos(ha) * Rpx, hy = cy + Math.sin(ha) * Rpx;
    drawPerson(ctx, hx, hy, ha, Rpx);
    var uox = Math.cos(ha), uoy = Math.sin(ha);         /* outward unit */
    arrow(ctx, hx + uox * 10, hy + uoy * 10, uox * Math.min(gRim * 4, 70), uoy * Math.min(gRim * 4, 70),
      '#FF6B50', 'g_art = ' + U.fmt(gRim, 1) + ' m/s²');

    /* probe position */
    if (rProbe > 1) {
      var px2 = cx + Math.cos(ha + Math.PI / 2) * rProbe / p.R * Rpx;
      var py2 = cy + Math.sin(ha + Math.PI / 2) * rProbe / p.R * Rpx;
      ctx.fillStyle = '#5B8DEF';
      ctx.beginPath(); ctx.arc(px2, py2, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = '#3D5A8A'; ctx.font = '10.5px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText('probe r = ' + U.fmt(rProbe, 0) + ' m', px2, py2 - 12);
    }

    /* spin direction hint */
    ctx.strokeStyle = '#9DD9C7'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, Rpx + 22, S.psi, S.psi + 1.1); ctx.stroke();
    var ea = S.psi + 1.1;
    arrowHead(ctx, cx + Math.cos(ea) * (Rpx + 22), cy + Math.sin(ea) * (Rpx + 22), ea + Math.PI / 2, '#9DD9C7');

    /* drop-test ball: released from an inner platform, it travels in a straight
       line in the inertial frame; the station rotates on, so relative to the
       habitat its path curves — the honest Coriolis picture */
    if (S.ball) {
      var r0px = S.ball.r0 / p.R * Rpx;
      var hpx = Math.sqrt(Rpx * Rpx - r0px * r0px);        /* tangent distance to the rim */
      var tFrac = Math.min(S.ball.t / S.ball.tImpact, 1);
      var rx = r0px, ry = hpx * tFrac;                     /* release-frame position */
      var ca = Math.cos(S.ball.thetaR), sa = Math.sin(S.ball.thetaR);
      var wx = rx * ca - ry * sa;
      var wy = rx * sa + ry * ca;
      ctx.fillStyle = '#1E9E7B';
      ctx.beginPath(); ctx.arc(cx + wx, cy + wy, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = '#1E9E7B'; ctx.font = '10.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('test ball', cx + wx, cy + wy - 12);
    }

    ctx.font = '11.5px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillStyle = '#FF6B50'; ctx.fillText('“down” is outward — the floor pushes you inward', 14, 22);
    ctx.fillStyle = '#3E4F6D'; ctx.font = '10.5px ui-monospace, monospace';
    ctx.fillText('top view · spin slowed ' + VIS_SLOW + '× for visibility (geometry exact)', 14, H - 14);

    if (G['sim-badge']) {
      G['sim-badge'].textContent = S.running
        ? 'Spinning · T = ' + U.fmt(p.T, 1) + ' s · rim g = ' + U.fmt(gRim, 2) + ' m/s²'
        : 'Paused · press Run to spin up';
    }
  }

  function drawPerson(ctx, x, y, angle, Rpx) {
    /* simple standing figure on the rim: feet on ring, head toward axis */
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + Math.PI / 2);          /* local up = toward axis */
    ctx.strokeStyle = '#2B3B5C'; ctx.fillStyle = '#2B3B5C'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -14, 3.5, 0, Math.PI * 2); ctx.fill();       /* head */
    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, 0); ctx.stroke();     /* body */
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(-4, -3); ctx.moveTo(0, -8); ctx.lineTo(4, -3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-3, 6); ctx.moveTo(0, 0); ctx.lineTo(3, 6); ctx.stroke();
    ctx.restore();
  }

  function arrowHead(ctx, x, y, ang, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 8 * Math.cos(ang - 0.42), y - 8 * Math.sin(ang - 0.42));
    ctx.lineTo(x - 8 * Math.cos(ang + 0.42), y - 8 * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fill();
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
