/* Nerdlyy — Flywheel & Gyroscope Lab: constant-power charge, stored-energy
   bar, constant-torque discharge into dimming bulbs, power curve; plus a
   simplified gyroscope precession toy. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.flywheel, K = N.labkit;
  var LAB = 'flywheel';
  var GYRO_R = 0.30;                     // gyroscope wheel radius, m

  var S = {
    mode: 'fly',                          // 'fly' | 'gyro'
    fly: { I: 4.8, P: 240, wt: 10, tau: 2.4, w: 0, E: 0, phase: 'empty', phi: 0, resumePhase: 'charging' },
    gyro: { w: 20, m: 2, d: 0.10, psi: 0, phi: 0, running: false },
    t: 0,
    runState: 'idle',
    history: []
  };
  var G = {}, loop, graph;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'run', 'pause', 'reset', 'btn-discharge',
     'mode-fly', 'mode-gyro', 'fly-controls', 'gyro-controls', 'fly-readouts', 'gyro-readouts',
     'm-w', 'm-rpm', 'm-e', 'm-efrac', 'm-p', 'm-st',
     'g-i', 'g-l', 'g-tau', 'g-om', 'g-t',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('I', function (v) { S.fly.I = v; onFlyParam(); }, function (v) { return U.fmt(v, 1) + ' kg\u00b7m\u00b2'; });
    K.bindSlider('Pm', function (v) { S.fly.P = v; draw(); }, function (v) { return U.fmt(v, 0) + ' W'; });
    K.bindSlider('wt', function (v) { S.fly.wt = v; onFlyParam(); }, function (v) { return U.fmt(v, 0) + ' rad/s'; });
    K.bindSlider('tau', function (v) { S.fly.tau = v; draw(); }, function (v) { return U.fmt(v, 1) + ' N\u00b7m'; });
    K.bindSlider('gw', function (v) { S.gyro.w = v; draw(); }, function (v) { return U.fmt(v, 0) + ' rad/s'; });
    K.bindSlider('gm', function (v) { S.gyro.m = v; draw(); }, function (v) { return U.fmt(v, 1) + ' kg'; });
    K.bindSlider('gd', function (v) { S.gyro.d = v; draw(); }, function (v) { return U.fmt(v, 2) + ' m'; });

    if (G['mode-fly']) G['mode-fly'].addEventListener('click', function () { setMode('fly'); });
    if (G['mode-gyro']) G['mode-gyro'].addEventListener('click', function () { setMode('gyro'); });

    loop = K.makeLoop({
      subDt: 1 / 120,
      step: function (dt) {
        S.t += dt;
        var f = S.fly;
        if (S.mode === 'fly') {
          if (f.phase === 'charging') {
            f.E = Math.min(P.energy(f.I, f.wt), f.E + f.P * dt);
            f.w = Math.sqrt((2 * f.E) / f.I);
            f.phi += f.w * dt;
            if (f.E >= P.energy(f.I, f.wt) - 1e-9) {
              f.w = f.wt; f.phase = 'charged';
              U.toast('Charged: E = \u00bdI\u03c9\u00b2 = ' + U.fmt(f.E, 0) + ' J at \u03c9 = ' + U.fmt(f.wt, 0) + ' rad/s.', 'ok');
              settle();
            }
          } else if (f.phase === 'discharging') {
            f.w = P.dischargeOmega(f.w, f.tau, f.I, dt);
            f.phi += f.w * dt;
            f.E = P.energy(f.I, f.w);
            if (f.w <= 0) {
              f.phase = 'empty'; f.E = 0;
              U.toast('Fully discharged \u2014 all ' + U.fmt(P.energy(f.I, f.wt), 0) + ' J went to the load (as heat and light).', 'info');
              settle();
            }
          }
          var pw = f.phase === 'charging' ? f.P : f.phase === 'discharging' ? P.powerOut(f.tau, f.w) : 0;
          pushHistory(pw);
        } else {
          var g = S.gyro;
          g.psi += P.precessionRate(gyroI(), g.w, g.m, g.d) * dt;
          g.phi += g.w * dt;
        }
        return true;
      },
      draw: draw
    });

    var btns = K.runButtons({
      onRun: function () {
        if (S.mode === 'fly') {
          var f = S.fly;
          if (f.phase === 'charged') { U.toast('Already charged \u2014 press Discharge to empty it, or raise the target \u03c9.', 'info'); return; }
          if (f.phase === 'empty' || f.phase === 'paused') { f.phase = f.phase === 'paused' ? f.resumePhase : 'charging'; }
          S.runState = 'running'; loop.start(); btns.set('running');
          G['btn-discharge'].disabled = true;
        } else {
          S.gyro.running = true;
          S.runState = 'running'; loop.start(); btns.set('running');
        }
      },
      onPause: function () {
        if (S.runState === 'running') {
          S.runState = 'paused'; loop.stop();
          if (S.mode === 'fly') { S.fly.resumePhase = S.fly.phase; S.fly.phase = 'paused'; }
        } else if (S.runState === 'paused') {
          S.runState = 'running';
          if (S.mode === 'fly') S.fly.phase = S.fly.resumePhase || (S.fly.w <= 0 ? 'charging' : 'discharging');
          loop.start();
        }
        btns.set(S.runState); draw();
      },
      onReset: function () {
        loop.stop();
        if (S.mode === 'fly') { S.fly.w = 0; S.fly.E = 0; S.fly.phase = 'empty'; S.fly.phi = 0; }
        else { S.gyro.psi = 0; S.gyro.phi = 0; S.gyro.running = false; }
        S.t = 0; S.runState = 'idle'; S.history = [];
        settle();
      }
    });
    btns.set('idle');

    if (G['btn-discharge']) G['btn-discharge'].addEventListener('click', function () {
      var f = S.fly;
      if (f.w <= 0) return;
      f.phase = 'discharging';
      S.runState = 'running'; loop.start(); btns.set('running');
      draw();
    });

    function settle() {
      loop.stop();
      S.runState = 'idle';
      btns.set('idle');
      if (G['btn-discharge']) G['btn-discharge'].disabled = S.mode !== 'fly' || S.fly.w <= 0;
      draw();
    }
    S._settle = settle;

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: P.energy(4.8, 10), unit: 'J', digits: 1,
          note: 'E = \u00bd I \u03c9\u00b2 = \u00bd \u00d7 4.8 \u00d7 10\u00b2 = 240 J. At 20 rad/s the same wheel banks 960 J \u2014 the \u03c9\u00b2 law is why flywheel designers chase speed before mass.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Flywheels &amp; gyroscopes \u2014 check your understanding',
        questions: [
          {
            q: 'A flywheel stores 240 J at 10 rad/s. At 20 rad/s the same wheel stores:',
            options: ['480 J', '720 J', '960 J', '2400 J'],
            answer: 2,
            explain: 'E = \u00bdI\u03c9\u00b2: doubling \u03c9 multiplies E by four \u2192 960 J. This quadratic scaling is why flywheel designers chase rotational speed before mass.'
          },
          {
            q: 'A spinning bicycle wheel is hung by one end of its axle. Instead of toppling, it slowly rotates about the vertical. This motion is:',
            options: ['centripetal acceleration', 'precession', 'conservation of energy', 'resonance'],
            answer: 1,
            explain: 'Gravity\u2019s torque changes the direction of L, and the axis swings horizontally at rate \u03a9 = \u03c4/L \u2014 precession. The wheel drifts sideways from the push, the signature gyroscope behaviour.'
          },
          {
            q: 'A spacecraft spins up an internal reaction wheel clockwise. The spacecraft body:',
            options: ['also rotates clockwise', 'rotates anticlockwise (total L conserved)', 'does not move at all', 'accelerates forward'],
            answer: 1,
            explain: 'With zero external torque, total L stays constant: giving the wheel +L forces the body to \u2212L, an equal anticlockwise rotation. Spacecraft point themselves this way, with no propellant.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    settle();
  });

  function setMode(m) {
    loop.stop();
    S.mode = m;
    S.t = 0; S.runState = 'idle'; S.history = [];
    S.fly = { I: S.fly.I, P: S.fly.P, wt: S.fly.wt, tau: S.fly.tau, w: 0, E: 0, phase: 'empty', phi: 0, resumePhase: 'charging' };
    S.gyro.psi = 0; S.gyro.phi = 0; S.gyro.running = false;
    if (G['fly-controls']) G['fly-controls'].style.display = m === 'fly' ? '' : 'none';
    if (G['gyro-controls']) G['gyro-controls'].style.display = m === 'gyro' ? '' : 'none';
    if (G['fly-readouts']) G['fly-readouts'].style.display = m === 'fly' ? '' : 'none';
    if (G['gyro-readouts']) G['gyro-readouts'].style.display = m === 'gyro' ? '' : 'none';
    if (G['mode-fly']) G['mode-fly'].className = 'btn btn-sm ' + (m === 'fly' ? 'btn-primary' : 'btn-ghost');
    if (G['mode-gyro']) G['mode-gyro'].className = 'btn btn-sm ' + (m === 'gyro' ? 'btn-primary' : 'btn-ghost');
    if (G['run']) G['run'].innerHTML = m === 'fly' ? 'Charge ' : 'Spin up ' + U.icon('play');
    if (G['btn-discharge']) G['btn-discharge'].disabled = true;
    if (S._settle) S._settle(); else draw();
  }

  function gyroI() { return 0.5 * S.gyro.m * GYRO_R * GYRO_R; }

  function onFlyParam() {
    var f = S.fly;
    if (f.phase === 'charging' || f.phase === 'discharging') { /* live-safe: recompute targets */ }
    if (f.w > f.wt) { f.w = f.wt; f.E = P.energy(f.I, f.wt); }
    else f.E = P.energy(f.I, f.w);
    draw();
  }

  function pushHistory(pw) {
    if (S.history.length === 0 || S.t - S.history[S.history.length - 1].t > 0.03) {
      S.history.push({ t: S.t, p: pw });
    }
  }

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    if (S.mode === 'fly') drawFly(); else drawGyro();
    drawGraph();
    if (G['sim-badge']) {
      var f = S.fly;
      G['sim-badge'].textContent = S.mode === 'fly'
        ? (f.phase === 'charging' ? 'Charging \u00b7 \u03c9 = ' + U.fmt(f.w, 1) + ' rad/s \u00b7 E = ' + U.fmt(f.E, 0) + ' J'
          : f.phase === 'discharging' ? 'Discharging \u00b7 \u03c9 = ' + U.fmt(f.w, 1) + ' rad/s \u00b7 P = ' + U.fmt(P.powerOut(f.tau, f.w), 0) + ' W'
          : f.phase === 'charged' ? 'Charged \u00b7 E = ' + U.fmt(f.E, 0) + ' J \u00b7 press Discharge'
          : f.phase === 'paused' ? 'Paused at \u03c9 = ' + U.fmt(f.w, 1) + ' rad/s'
          : 'Empty \u00b7 press Charge')
        : (S.gyro.running ? 'Precessing at \u03a9 = ' + U.fmt(P.precessionRate(gyroI(), S.gyro.w, S.gyro.m, S.gyro.d), 3) + ' rad/s (simplified model)'
          : 'Ready \u00b7 press Spin up');
    }
  }

  function drawFly() {
    var cv = G['sim-canvas'];
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var f = S.fly;
    var cx = W * 0.40, cy = H * 0.52;
    var R = Math.min(W, H) * 0.21;
    var eMax = Math.max(P.energy(f.I, f.wt), 1);

    /* wires: motor (left) and load (right) */
    var charging = f.phase === 'charging', discharging = f.phase === 'discharging';
    ctx.lineWidth = 2;
    ctx.strokeStyle = charging ? '#FF6B50' : '#C3CDDD';
    ctx.beginPath(); ctx.moveTo(40, cy); ctx.lineTo(cx - R - 8, cy); ctx.stroke();
    ctx.strokeStyle = discharging ? '#FFD166' : '#C3CDDD';
    ctx.beginPath(); ctx.moveTo(cx + R + 8, cy); ctx.lineTo(W * 0.64, cy); ctx.stroke();

    /* motor box */
    ctx.fillStyle = charging ? '#FFF3EF' : '#FAF8F3';
    ctx.strokeStyle = charging ? '#FF6B50' : '#9FB0C8'; ctx.lineWidth = 2;
    roundRect(ctx, 26, cy - 22, 44, 44, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = charging ? '#E4573F' : '#4A5A75';
    ctx.font = '700 16px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('M', 48, cy + 6);
    ctx.font = '9.5px ui-monospace, monospace';
    ctx.fillText(charging ? f.P + ' W in' : 'motor', 48, cy + 36);

    /* flywheel */
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.6;
    for (var k = 0; k < 4; k++) {
      var a = f.phi + k * Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + (R - 4) * Math.cos(a), cy + (R - 4) * Math.sin(a)); ctx.stroke();
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();

    /* bulbs */
    var pNow = discharging ? P.powerOut(f.tau, f.w) : 0;
    var pMax = Math.max(f.tau * f.wt, 1);
    var glow = Math.min(1, pNow / pMax);
    for (var b = 0; b < 3; b++) {
      var bx = W * 0.64 + 34, by = cy - 44 + b * 44;
      if (glow > 0.02) {
        var grad = ctx.createRadialGradient(bx, by, 3, bx, by, 30);
        grad.addColorStop(0, 'rgba(255,209,102,' + (0.85 * glow) + ')');
        grad.addColorStop(1, 'rgba(255,209,102,0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(bx, by, 30, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = discharging ? '#B07E00' : '#9FB0C8'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx - 6, by + 5); ctx.lineTo(bx - 2, by - 4); ctx.lineTo(bx + 2, by + 5); ctx.lineTo(bx + 6, by - 4); ctx.stroke();
      ctx.fillStyle = glow > 0.02 ? '#B07E00' : '#4A5A75';
      ctx.font = '9px ui-monospace, monospace'; ctx.textAlign = 'left';
      ctx.fillText('load ' + (discharging ? U.fmt(pNow, 0) + ' W' : 'off'), bx + 18, by + 4);
    }

    /* energy bar */
    var barX = W - 64, barW = 34, barTop = 44, barBot = H - 64;
    ctx.fillStyle = 'rgba(23,39,71,.05)';
    ctx.fillRect(barX, barTop, barW, barBot - barTop);
    var frac = U.clamp(f.E / eMax, 0, 1);
    var hh = frac * (barBot - barTop);
    ctx.fillStyle = frac > 0.66 ? '#1E9E7B' : frac > 0.33 ? '#FFD166' : '#FF6B50';
    ctx.fillRect(barX, barBot - hh, barW, hh);
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 1.5;
    ctx.strokeRect(barX, barTop, barW, barBot - barTop);
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 10px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('E', barX + barW / 2, barTop - 10);
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillText(U.fmt(f.E, 0) + ' J', barX + barW / 2, barBot + 16);
    ctx.fillText(U.fmt(frac * 100, 0) + '%', barX + barW / 2, barBot + 30);
    ctx.fillStyle = '#4A5A75'; ctx.font = '9.5px ui-monospace, monospace';
    ctx.save();
    ctx.translate(barX - 8, (barTop + barBot) / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText('\u00bdI\u03c9\u00b2 stored', 0, 0);
    ctx.restore();

    /* readouts */
    if (G['m-w']) {
      G['m-w'].innerHTML = U.fmt(f.w, 2) + ' <span class="unit">rad/s</span>';
      G['m-rpm'].innerHTML = U.fmt(f.w * 60 / (2 * Math.PI), 1) + ' <span class="unit">rpm</span>';
      G['m-e'].innerHTML = U.fmt(f.E, 1) + ' <span class="unit">J</span>';
      G['m-efrac'].innerHTML = U.fmt(frac * 100, 0) + ' <span class="unit">%</span>';
      G['m-p'].innerHTML = (charging ? U.fmt(f.P, 0) : discharging ? U.fmt(pNow, 0) : '0') + ' <span class="unit">W</span>';
      G['m-st'].innerHTML = f.phase;
    }
  }

  function drawGyro() {
    var cv = G['sim-canvas'];
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var g = S.gyro;
    var I = gyroI(), L = I * g.w, tau = P.gyroTorque(g.m, g.d), Om = P.precessionRate(I, g.w, g.m, g.d);

    var cx = W * 0.36, cy = H * 0.5;
    var dPx = 90 + (g.d / 0.30) * 70;                 // pivot-to-wheel distance on screen
    var wx = cx + dPx * Math.cos(g.psi), wy = cy + dPx * Math.sin(g.psi) * 0.42;  // elliptical top view

    /* precession circle */
    ctx.strokeStyle = 'rgba(23,39,71,.14)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.ellipse(cx, cy, dPx, dPx * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    /* pivot (top view of the suspension point) */
    ctx.fillStyle = '#4A5A75';
    ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3E4F6D'; ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText('pivot', cx, cy + 22);

    /* axle = L vector */
    arrow(ctx, cx, cy, wx - cx, wy - cy, '#FF6B50', 3);
    ctx.fillStyle = '#E4573F'; ctx.font = '700 11px Segoe UI, sans-serif';
    ctx.fillText('L = I\u03c9 = ' + U.fmt(L, 2) + ' kg\u00b7m\u00b2/s', (cx + wx) / 2, (cy + wy) / 2 - 12);

    /* the wheel: foreshortened ellipse, spinning marker */
    var tilt = 0.32 + 0.16 * Math.sin(g.psi);
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = '#5B8DEF'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(wx, wy, 30, 30 * tilt, g.psi, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#9DD9C7'; ctx.lineWidth = 2;
    var ma = g.phi;
    ctx.beginPath();
    ctx.moveTo(wx + 26 * Math.cos(ma) * Math.cos(g.psi), wy + 26 * Math.cos(ma) * Math.sin(g.psi) * tilt / 0.42 * 0.42);
    ctx.lineTo(wx - 26 * Math.cos(ma) * Math.cos(g.psi), wy - 26 * Math.cos(ma) * Math.sin(g.psi) * tilt / 0.42 * 0.42);
    ctx.stroke();

    /* precession arrow around the circle */
    var pa = g.psi + 0.5;
    var ax = cx + dPx * Math.cos(pa), ay = cy + dPx * 0.42 * Math.sin(pa);
    var tang = { x: -Math.sin(pa), y: 0.42 * Math.cos(pa) };
    arrow(ctx, ax - tang.x * 14, ay - tang.y * 14, tang.x * 28, tang.y * 28, '#A87B00', 2.4);
    ctx.fillStyle = '#A87B00'; ctx.font = '700 11px Segoe UI, sans-serif';
    ctx.fillText('\u03a9 = ' + U.fmt(Om, 3) + ' rad/s', ax + tang.x * 30, ay + tang.y * 30 + 4);

    /* simplified-model label */
    ctx.fillStyle = '#4A5A75'; ctx.font = '10.5px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('Simplified model: uniform precession \u03a9 = \u03c4/L = mgd/(I\u03c9) \u2014 nutation and friction ignored.', 18, H - 18);

    /* readouts */
    if (G['g-i']) {
      G['g-i'].innerHTML = U.fmt(I, 3) + ' <span class="unit">kg\u00b7m\u00b2</span>';
      G['g-l'].innerHTML = U.fmt(L, 2) + ' <span class="unit">kg\u00b7m\u00b2/s</span>';
      G['g-tau'].innerHTML = U.fmt(tau, 2) + ' <span class="unit">N\u00b7m</span>';
      G['g-om'].innerHTML = U.fmt(Om, 3) + ' <span class="unit">rad/s</span>';
      G['g-t'].innerHTML = (isFinite(Om) && Om > 0 ? U.fmt(2 * Math.PI / Om, 2) : '\u2014') + ' <span class="unit">s</span>';
    }
  }

  function drawGraph() {
    if (!graph) return;
    if (S.mode === 'gyro') {
      graph.setSeries([{ points: [{ x: 0, y: 0 }, { x: 1, y: 0 }], color: '#FF6B50', label: '' }], { xLabel: '', yLabel: '' });
      graph.draw();
      return;
    }
    var pts = S.history;
    if (pts.length < 2) {
      graph.setSeries([{ points: [{ x: 0, y: 0 }, { x: 1, y: 0 }], color: '#FF6B50', label: 'power (W)' }], { xLabel: 'Time (s)', yLabel: 'Power (W)' });
      graph.draw();
      return;
    }
    graph.setSeries([
      { points: pts.map(function (p) { return { x: p.t, y: p.p }; }), color: '#FF6B50', label: 'power (W)' }
    ], { xLabel: 'Time (s)', yLabel: 'Power (W)' });
    var last = pts[pts.length - 1];
    graph.setMarker(last.t, last.p, '#172747');
    graph.draw();
  }

  function arrow(ctx, x, y, dx, dy, color, width) {
    var len = Math.hypot(dx, dy);
    if (len < 2) return;
    var ang = Math.atan2(dy, dx), hs = Math.min(10, 3 + width * 1.8);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + dx, y + dy);
    ctx.lineTo(x + dx - hs * Math.cos(ang - 0.42), y + dy - hs * Math.sin(ang - 0.42));
    ctx.lineTo(x + dx - hs * Math.cos(ang + 0.42), y + dy - hs * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fill();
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
