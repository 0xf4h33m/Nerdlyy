/* Nerdlyy — Rocket Propulsion Lab: burn fuel at a chosen rate and exhaust
   speed. The live mass drops, thrust = u|dm/dt| pushes, and the achieved Δv
   is checked against the Tsiolkovsky rocket equation Δv = u ln(m₀/m_f). */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.rocket, K = N.labkit;
  var LAB = 'rocket';

  var S = {
    params: { u: 2000, m0: 3000, mFuel: 2000, burn: 20 },
    state: null,
    samples: [],     // {t, v}
    exhaust: [],     // {x, y, vx, vy, life}
    xSeen: 1000,
    mode: 'idle'
  };
  var G = {}, loop, graph;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'graph-canvas', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result',
     'm-t', 'm-mass', 'm-fuel', 'm-f', 'm-v', 'm-dv', 'm-tb', 'm-status'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('u', setP('u'), function (v) { return U.fmt(v, 0) + ' m/s'; });
    K.bindSlider('m0', function (v) {
      S.params.m0 = v;
      /* keep the fuel load possible: at most 90 % of the ship */
      var maxFuel = Math.floor(v * 0.9);
      if (S.params.mFuel > maxFuel) {
        S.params.mFuel = maxFuel;
        var sl = document.getElementById('fuel');
        if (sl) { sl.value = maxFuel; }
        var lab = document.getElementById('fuel-val');
        if (lab) lab.textContent = U.fmt(maxFuel, 0) + ' kg';
      }
      resetSim();
    }, function (v) { return U.fmt(v, 0) + ' kg'; });
    K.bindSlider('fuel', setP('mFuel'), function (v) { return U.fmt(v, 0) + ' kg'; });
    K.bindSlider('burn', setP('burn'), function (v) { return U.fmt(v, 0) + ' kg/s'; });

    loop = K.makeLoop({
      subDt: 1 / 120,
      step: function (dt) {
        P.step(S.state, S.params, dt);
        S.xSeen = Math.max(S.xSeen, S.state.x * 1.05, 500);
        if (S.samples.length === 0 || S.state.t - S.samples[S.samples.length - 1].t > 0.1) {
          S.samples.push({ t: S.state.t, v: S.state.v });
        }
        /* exhaust particles while thrusting */
        if (!S.state.burnout && Math.random() < 0.85) {
          S.exhaust.push({
            x: S.state.x, y: (Math.random() - 0.5) * 8,
            vx: S.state.v - (80 + Math.random() * 120),
            vy: (Math.random() - 0.5) * 40,
            life: 1
          });
        }
        for (var i = S.exhaust.length - 1; i >= 0; i--) {
          var e = S.exhaust[i];
          e.x += e.vx * dt; e.y += e.vy * dt; e.life -= dt * 1.4;
          if (e.life <= 0) S.exhaust.splice(i, 1);
        }
        var tb = P.burnTime(S.params);
        if (S.state.t > tb + 15) { S.mode = 'done'; return false; }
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
        var mf = P.finalMass(p);
        return {
          actual: P.tsiolkovsky(p.u, p.m0, mf), unit: 'm/s', digits: 0,
          note: 'Tsiolkovsky: Δv = u ln(m₀/m_f) = ' + U.fmt(p.u, 0) + ' × ln(' + U.fmt(p.m0, 0) + '/' + U.fmt(mf, 0) + ') = ' + U.fmt(P.tsiolkovsky(p.u, p.m0, mf), 0) + ' m/s. The simulation should land within a few m/s of this.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Rocket propulsion — check your understanding',
        questions: [
          {
            q: 'A rocket burns fuel at 20 kg/s with exhaust speed 2000 m/s. The thrust is:',
            options: ['40 N', '40 000 N', '100 N', '2000 N'],
            answer: 1,
            explain: 'F = u × |dm/dt| = 2000 × 20 = 40 000 N. Thrust is the momentum carried away per second — exhaust speed times the rate mass leaves.'
          },
          {
            q: 'Doubling the fuel (same u, same dry mass) changes Δv by:',
            options: ['it doubles', 'it more than doubles', 'it less than doubles (Δv ∝ ln of the mass ratio)', 'no change'],
            answer: 2,
            explain: 'Δv = u ln(m₀/m_f) grows only logarithmically: halving m_f adds u ln 2, but halving it again adds less. This "tyranny of the logarithm" is why rockets stage instead of carrying ever-bigger tanks.'
          },
          {
            q: 'In empty space with nothing to push against, a rocket accelerates because:',
            options: ['it pushes against its own exhaust (momentum conservation)', 'it cannot — rockets need air', 'solar wind helps', 'it pushes against the launch pad for a while'],
            answer: 0,
            explain: 'The rocket + exhaust system conserves momentum: throw mass backwards fast, and the ship must gain forward momentum. No air, ground or pad is involved — the exhaust is what is being pushed.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    window.addEventListener('resize', draw);
    resetSim();
  });

  function setP(key) {
    return function (v) { S.params[key] = v; resetSim(); };
  }

  function resetSim() {
    if (loop) loop.stop();   /* loop not built yet during first slider init */
    S.state = { t: 0, m: S.params.m0, v: 0, x: 0, burnout: false };
    S.samples = [{ t: 0, v: 0 }];
    S.exhaust = [];
    S.xSeen = 1000;
    S.mode = 'idle';
    draw();
  }

  function analyticV(t) {
    var p = S.params;
    return p.u * Math.log(p.m0 / P.massAt(p, t));
  }

  function updateReadouts() {
    if (!G['m-t']) return;
    var p = S.params, st = S.state;
    var mf = P.finalMass(p);
    var tb = P.burnTime(p);
    G['m-t'].innerHTML = U.fmt(st.t, 1) + ' <span class="unit">s</span>';
    G['m-mass'].innerHTML = U.fmt(st.m, 0) + ' <span class="unit">kg</span>';
    G['m-fuel'].innerHTML = U.fmt(Math.max(0, st.m - mf), 0) + ' <span class="unit">kg</span>';
    G['m-f'].innerHTML = st.burnout ? '0 <span class="unit">N</span>' : U.fmt(P.thrust(p.u, p.burn), 0) + ' <span class="unit">N</span>';
    G['m-v'].innerHTML = U.fmt(st.v, 0) + ' <span class="unit">m/s</span>';
    G['m-dv'].innerHTML = U.fmt(P.tsiolkovsky(p.u, p.m0, mf), 0) + ' <span class="unit">m/s</span>';
    G['m-tb'].innerHTML = isFinite(tb) ? U.fmt(tb, 1) + ' <span class="unit">s</span>' : '—';
    if (G['m-status']) {
      if (S.mode === 'idle') {
        G['m-status'].textContent = 'm₀ = ' + U.fmt(p.m0, 0) + ' kg of which ' + U.fmt(p.mFuel, 0) + ' kg is fuel (m_f = ' + U.fmt(mf, 0) + ' kg, ratio m₀/m_f = ' + U.fmt(p.m0 / mf, 2) + '). Press Run to burn.';
      } else if (st.burnout) {
        var dvT = P.tsiolkovsky(p.u, p.m0, mf);
        G['m-status'].textContent = 'Burnout at t = ' + U.fmt(tb, 1) + ' s: achieved Δv = ' + U.fmt(st.v, 0) + ' m/s vs Tsiolkovsky ' + U.fmt(dvT, 0) + ' m/s (difference ' + U.fmt(dvT - st.v, 1) + ' m/s — the tiny price of stepwise integration). Now coasting: no fuel, no thrust, constant v.';
      } else {
        G['m-status'].textContent = 'Burning: mass falls, so the same thrust produces growing acceleration — watch the v–t curve bend upward.';
      }
    }
  }

  /* ---------------- drawing ---------------- */
  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var f = U.fitCanvas(cv), ctx = f.ctx, W = f.w, H = f.h;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    var p = S.params, st = S.state;
    var groundY = H - 58;
    var x0 = 60, x1 = W - 90;
    var pxPerM = (x1 - x0) / S.xSeen;
    function wx(m) { return x0 + m * pxPerM; }

    /* flight path line + distance ticks */
    ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 2;
    line(ctx, x0, groundY, x1 + 70, groundY);
    ctx.fillStyle = '#4A5A75'; ctx.font = '10.5px ui-monospace, monospace'; ctx.textAlign = 'center';
    var tickStep = niceStep(S.xSeen / 6);
    for (var d = 0; d <= S.xSeen; d += tickStep) {
      line(ctx, wx(d), groundY, wx(d), groundY + 7, '#C3CDDD', 1.2);
      if (d > 0) ctx.fillText(fmtKm(d), wx(d), groundY + 20);
    }

    /* exhaust plume */
    S.exhaust.forEach(function (e) {
      ctx.fillStyle = 'rgba(255,107,80,' + (0.55 * e.life) + ')';
      ctx.beginPath();
      ctx.arc(wx(e.x), groundY - 26 + e.y, 2.6 + 2 * (1 - e.life), 0, Math.PI * 2);
      ctx.fill();
    });

    /* rocket */
    var rx = wx(st.x);
    ctx.save();
    ctx.translate(rx, groundY - 26);
    /* flame */
    if (!st.burnout && S.mode !== 'idle') {
      var fl = 18 + 12 * Math.min(1, p.burn / 40);
      ctx.fillStyle = '#FF6B50';
      ctx.beginPath();
      ctx.moveTo(-9, -4); ctx.lineTo(-9 - fl, 0); ctx.lineTo(-9, 4);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FFD166';
      ctx.beginPath();
      ctx.moveTo(-9, -2); ctx.lineTo(-9 - fl * 0.55, 0); ctx.lineTo(-9, 2);
      ctx.closePath(); ctx.fill();
    }
    /* body */
    ctx.fillStyle = S.mode === 'running' && !st.burnout ? '#2B3B5C' : '#2B3B5C';
    ctx.strokeStyle = '#172747'; ctx.lineWidth = 2;
    roundRect(ctx, -9, -14, 18, 28, 4); ctx.fill(); ctx.stroke();
    /* nose */
    ctx.fillStyle = '#FF6B50';
    ctx.beginPath();
    ctx.moveTo(-9, -14); ctx.lineTo(0, -26); ctx.lineTo(9, -14);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    /* fins */
    ctx.fillStyle = '#8DB5F4';
    ctx.beginPath(); ctx.moveTo(-9, 6); ctx.lineTo(-16, 16); ctx.lineTo(-9, 14); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(9, 6); ctx.lineTo(16, 16); ctx.lineTo(9, 14); ctx.closePath(); ctx.fill();
    ctx.restore();

    /* velocity label */
    ctx.fillStyle = '#172747'; ctx.font = '600 11px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('v = ' + U.fmt(st.v, 0) + ' m/s', rx + 20, groundY - 40);

    /* fuel gauge */
    var fuelFrac = Math.max(0, (st.m - P.finalMass(p)) / Math.max(p.mFuel, 1e-9));
    var gx = x0, gy = 26, gw = Math.min(220, W / 2.4);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(gx, gy, gw, 12);
    ctx.fillStyle = '#9DD9C7';
    ctx.fillRect(gx, gy, gw * fuelFrac, 12);
    ctx.strokeStyle = '#172747'; ctx.lineWidth = 1.4;
    ctx.strokeRect(gx, gy, gw, 12);
    ctx.fillStyle = '#3E4F6D'; ctx.font = '10.5px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('fuel ' + U.fmt(fuelFrac * 100, 0) + '% (' + U.fmt(Math.max(0, st.m - P.finalMass(p)), 0) + ' kg)', gx, gy + 24);

    updateReadouts();
    drawGraph();
    if (G['sim-badge']) {
      G['sim-badge'].textContent = S.mode === 'running'
        ? (st.burnout ? 'Coasting · v = ' + U.fmt(st.v, 0) + ' m/s' : 'Thrusting · F = ' + U.fmt(P.thrust(p.u, p.burn), 0) + ' N · m = ' + U.fmt(st.m, 0) + ' kg')
        : S.mode === 'paused' ? 'Paused at t = ' + U.fmt(st.t, 1) + ' s'
        : S.mode === 'done' ? 'Done · Δv = ' + U.fmt(st.v, 0) + ' m/s'
        : 'Ready · F = u |dm/dt| = ' + U.fmt(P.thrust(p.u, p.burn), 0) + ' N';
    }
  }

  function drawGraph() {
    if (!graph || !S.samples.length) return;
    var p = S.params;
    var tb = P.burnTime(p);
    var tEnd = Math.max(S.state.t, Math.min(tb + 15, tb * 1.2 + 15));
    var simPts = S.samples.map(function (s) { return { x: s.t, y: s.v }; });
    var anaPts = [];
    for (var t = 0; t <= tEnd; t += Math.max(0.2, tEnd / 90)) {
      anaPts.push({ x: t, y: analyticV(Math.min(t, tb + 15)) });
    }
    graph.setSeries([
      { points: simPts, color: '#FF6B50', label: 'simulated v (m/s)' },
      { points: anaPts, color: '#4A7DE0', label: 'Tsiolkovsky u ln(m₀/m)', dashed: true }
    ], { xLabel: 'Time (s)', yLabel: 'v (m/s)' });
    graph.setMarker(S.state.t, S.state.v, '#172747');
    graph.draw();
  }

  /* ---------------- helpers ---------------- */
  function line(ctx, x1, y1, x2, y2, color, w) {
    ctx.strokeStyle = color || '#C3CDDD'; ctx.lineWidth = w || 1;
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
  function niceStep(span) {
    if (span <= 0 || !isFinite(span)) return 1000;
    var mag = Math.pow(10, Math.floor(Math.log10(span)));
    var norm = span / mag;
    return (norm >= 5 ? 10 : norm >= 2 ? 5 : norm >= 1 ? 2 : 1) * mag;
  }
  function fmtKm(m) {
    if (m >= 1000) return U.fmt(m / 1000, 0) + ' km';
    return U.fmt(m, 0) + ' m';
  }
})(window.NERDLYY = window.NERDLYY || {});
