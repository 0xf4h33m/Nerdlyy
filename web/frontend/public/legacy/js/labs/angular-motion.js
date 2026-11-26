/* Nerdlyy — Angular Motion Lab: rotating disc with marker, θ/ω readouts
   in rad/rev/deg, radius probe demonstrating v = ωr, period & frequency. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.angularMotion, K = N.labkit;
  var LAB = 'angular-motion';
  var DISC_R = 1.0;                       /* physical disc radius, m */

  var S = {
    params: { T: 4, r: 0.5 },
    theta: 0,                             /* accumulated angle, rad */
    t: 0,
    running: false
  };
  var G = {}, loop, graph;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'run', 'pause', 'reset',
     'm-omega', 'm-f', 'm-t', 'm-theta-rad', 'm-theta-rev', 'm-theta-deg',
     'm-v', 'm-s', 'm-vcirc',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('T', function (v) { S.params.T = v; draw(); }, function (v) { return U.fmt(v, 1) + ' s'; });
    K.bindSlider('r', function (v) { S.params.r = v; draw(); }, function (v) { return U.fmt(v, 2) + ' m'; });

    loop = K.makeLoop({
      subDt: 1 / 240,
      step: function (dt) {
        S.theta += P.omegaFromPeriod(S.params.T) * dt;
        S.t += dt;
        return true;
      },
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
        loop.stop(); S.running = false; S.theta = 0; S.t = 0;
        btns.set('idle'); draw();
      }
    });
    btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var w = P.omegaFromPeriod(S.params.T);
        var v = P.linearSpeed(w, S.params.r);
        return {
          actual: v, unit: 'm/s', digits: 2,
          note: 'v = ωr with ω = 2π/T = ' + U.fmt(w, 3) + ' rad/s and r = ' + U.fmt(S.params.r, 2) + ' m.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Angular quantities — check your understanding',
        questions: [
          {
            q: 'The disc completes one revolution every 4.0 s. Its angular velocity is:',
            options: ['25.1 rad/s', '12.6 rad/s', '1.57 rad/s', '0.785 rad/s'],
            answer: 2,
            explain: 'ω = 2π/T = 6.283/4.0 ≈ 1.57 rad/s — the default setting of this lab. A longer period means slower rotation, so T divides.'
          },
          {
            q: 'With ω fixed, you move the radius probe from 0.25 m to 0.75 m. The probe’s linear speed:',
            options: ['triples', 'is unchanged', 'drops to a third', 'quadruples'],
            answer: 0,
            explain: 'v = ωr grows in direct proportion to r. Every point of the rigid disc shares the same ω, but the outer parts travel longer arcs per second.'
          },
          {
            q: 'One full revolution corresponds to an angular displacement of:',
            options: ['3.14 rad', '6.28 rad', '57.3 rad', '360 rad'],
            answer: 1,
            explain: 'One revolution = 2π rad ≈ 6.283 rad = 360°. Watch the θ readout in this lab pass 6.283 rad exactly as the rev counter ticks over.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    draw();
  });

  function draw() {
    var p = S.params;
    var w = P.omegaFromPeriod(p.T);
    var f = P.frequencyFromOmega(w);
    var v = P.linearSpeed(w, p.r);
    var s = P.arcLength(S.theta, p.r);
    var vRim = P.linearSpeed(w, DISC_R);

    /* measurements */
    if (G['m-omega']) {
      G['m-omega'].innerHTML = U.fmt(w, 3) + ' <span class="unit">rad/s</span>';
      G['m-f'].innerHTML = U.fmt(f, 3) + ' <span class="unit">Hz</span>';
      G['m-t'].innerHTML = U.fmt(p.T, 1) + ' <span class="unit">s</span>';
      G['m-theta-rad'].innerHTML = U.fmt(S.theta, 2) + ' <span class="unit">rad</span>';
      G['m-theta-rev'].innerHTML = U.fmt(P.radToRev(S.theta), 2) + ' <span class="unit">rev</span>';
      G['m-theta-deg'].innerHTML = U.fmt(P.radToDeg(S.theta), 0) + ' <span class="unit">°</span>';
      G['m-v'].innerHTML = U.fmt(v, 2) + ' <span class="unit">m/s</span>';
      G['m-s'].innerHTML = U.fmt(s, 2) + ' <span class="unit">m</span>';
      G['m-vcirc'].innerHTML = U.fmt(2 * Math.PI * p.r, 2) + ' <span class="unit">m</span>';
    }

    /* scene */
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var cx = W / 2, cy = H / 2;
    var R = Math.min(W, H) * 0.38;                       /* pixel radius of the disc */

    /* disc */
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    /* faint spokes every 30° so rotation is visible even at slow ω */
    ctx.strokeStyle = '#E7E1D5'; ctx.lineWidth = 1;
    for (var i = 0; i < 12; i++) {
      var a = i * Math.PI / 6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * R * 0.12, cy + Math.sin(a) * R * 0.12);
      ctx.lineTo(cx + Math.cos(a) * R * 0.96, cy + Math.sin(a) * R * 0.96);
      ctx.stroke();
    }

    /* reference tick at θ = 0 (fixed) */
    ctx.strokeStyle = '#4A5A75'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + R * 1.02, cy); ctx.lineTo(cx + R * 1.1, cy);
    ctx.stroke();
    ctx.fillStyle = '#3E4F6D'; ctx.font = '10.5px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('θ = 0', cx + R * 1.12, cy + 3);

    /* swept-angle arc from 0 to current angle (one turn max) */
    var sweep = S.theta % (Math.PI * 2);
    if (sweep > 0) {
      ctx.strokeStyle = 'rgba(141, 181, 244, .55)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(cx, cy, R * 0.88, 0, sweep, false); ctx.stroke();
    }

    /* centre */
    ctx.fillStyle = '#4A5A75';
    ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();

    /* rim marker (rotates with the disc) */
    var mx = cx + R * Math.cos(S.theta), my = cy + R * Math.sin(S.theta);
    ctx.fillStyle = '#FF6B50';
    ctx.beginPath(); ctx.arc(mx, my, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#B3402F'; ctx.font = '10.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('marker (r = 1.0 m)', mx, my - 13);

    /* radius probe at r, rotating with the disc */
    var pr = p.r / DISC_R * R;
    var px = cx + pr * Math.cos(S.theta), py = cy + pr * Math.sin(S.theta);
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();
    ctx.fillStyle = '#3E4F6D'; ctx.font = '11px ui-monospace, monospace';
    ctx.fillText('r = ' + U.fmt(p.r, 2) + ' m', (cx + px) / 2 + (py < cy ? 12 : -12), (cy + py) / 2 - 6);
    ctx.fillStyle = '#172747';
    ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();

    /* tangential velocity arrow at the probe: v = ωr */
    var vScale = 14;
    var tx = -Math.sin(S.theta), ty = Math.cos(S.theta);
    arrow(ctx, px, py, tx * v * vScale, ty * v * vScale, '#1E9E7B', 'v = ' + U.fmt(v, 2) + ' m/s');

    /* legend */
    ctx.font = '11.5px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillStyle = '#1E9E7B'; ctx.fillText('probe velocity (tangent), v = ωr', 14, 22);
    ctx.fillStyle = '#B3402F'; ctx.fillText('rim marker', 14, 40);

    if (G['sim-badge']) {
      G['sim-badge'].textContent = S.running
        ? 'Rotating · ' + U.fmt(P.radToRev(S.theta), 1) + ' rev · ' + U.fmt(P.radToDeg(S.theta), 0) + '°'
        : 'Paused · press Run to spin the disc';
    }

    /* graph: v vs r for current ω */
    if (graph) {
      var pts = [];
      for (var rr = 0; rr <= DISC_R + 0.001; rr += 0.05) pts.push({ x: rr, y: P.linearSpeed(w, rr) });
      graph.setSeries([{ points: pts, color: '#FF6B50', label: 'v = ωr (ω = ' + U.fmt(w, 3) + ' rad/s)' }], { xLabel: 'Probe radius r (m)', yLabel: 'Speed v (m/s)' });
      graph.setMarker(p.r, v, '#172747');
      graph.draw();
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
