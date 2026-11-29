/* Nerdlyy — Thermal Mixing lab: hot and cold liquids relax toward a common
   temperature while (optionally) leaking heat to the room. Live thermometers
   and a T–t graph; the ideal final temperature is the energy-balance answer. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.thermalMix, K = N.labkit;
  var LAB = 'thermal-equilibrium';

  var S = {
    m1: 0.2, T1: 90, sub1: 'water',
    m2: 0.3, T2: 20, sub2: 'water',
    insulation: 100,          // % quality
    state: null, tData: [], mode: 'idle'
  };
  var G = {}, loop, graph, btns;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'm1', 'T1', 'sub1', 'm2', 'T2', 'sub2', 'INS',
     'run', 'pause', 'reset', 'm-t1', 'm-t2', 'm-tf', 'm-q', 'm-leak', 'm-status',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('m1', function (v) { S.m1 = v; resetState(); }, function (v) { return U.fmt(v, 2) + ' kg'; });
    K.bindSlider('T1', function (v) { S.T1 = v; resetState(); }, function (v) { return U.fmt(v, 0) + ' °C'; });
    K.bindSlider('m2', function (v) { S.m2 = v; resetState(); }, function (v) { return U.fmt(v, 2) + ' kg'; });
    K.bindSlider('T2', function (v) { S.T2 = v; resetState(); }, function (v) { return U.fmt(v, 0) + ' °C'; });
    K.bindSlider('INS', function (v) { S.insulation = v; resetState(); }, function (v) { return U.fmt(v, 0) + '%'; });
    if (G['sub1']) G['sub1'].addEventListener('change', function () { S.sub1 = G['sub1'].value; resetState(); });
    if (G['sub2']) G['sub2'].addEventListener('change', function () { S.sub2 = G['sub2'].value; resetState(); });

    btns = K.runButtons({
      onRun: function () { S.mode = 'running'; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.mode === 'running') { S.mode = 'paused'; loop.stop(); }
        else if (S.mode === 'paused') { S.mode = 'running'; loop.start(); }
        btns.set(S.mode); draw();
      },
      onReset: function () { resetState(); btns.set('idle'); }
    });
    btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var c1 = P.specificHeat(S.sub1), c2 = P.specificHeat(S.sub2);
        return {
          actual: P.mixTemperature(S.m1, c1, S.T1, S.m2, c2, S.T2), unit: '°C', digits: 1,
          note: 'T<sub>f</sub> = (m<sub>1</sub>c<sub>1</sub>T<sub>1</sub> + m<sub>2</sub>c<sub>2</sub>T<sub>2</sub>) / (m<sub>1</sub>c<sub>1</sub> + m<sub>2</sub>c<sub>2</sub>) with your current settings' +
            (S.insulation < 100 ? ' — but the running simulation will drift past it while it leaks to the room!' : ' (perfect insulation).')
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Temperature & equilibrium — check your understanding',
        questions: [
          {
            q: '0.2 kg of water at 90 °C is mixed with 0.3 kg of water at 20 °C in a perfect insulated cup. The final temperature is',
            options: ['55 °C (the average)', '48 °C', '35 °C', '70 °C'],
            answer: 1,
            explain: 'T<sub>f</sub> = (0.2×90 + 0.3×20)/0.5 = 48 °C. The larger cold thermal mass pulls the average toward 20 °C: equal masses would give 55 °C, unequal masses do not.'
          },
          {
            q: 'Two bodies are in thermal equilibrium when',
            options: ['they hold equal internal energy', 'their temperatures are equal and the net heat flow is zero', 'they have the same mass', 'no molecules move'],
            answer: 1,
            explain: 'Equilibrium is about matched temperatures, not matched energies: a thimble and a lake at 15 °C are in equilibrium despite wildly different energy contents.'
          },
          {
            q: 'You replace the cold water with the same mass of alcohol (c ≈ 2440 J/(kg·K)). Compared with the water case, the final temperature',
            options: ['is unchanged', 'moves toward the alcohol\u2019s temperature', 'moves toward the hot water\u2019s temperature', 'becomes exactly 50 °C'],
            answer: 2,
            explain: 'Lower specific heat means a smaller thermal mass m·c for the cold side, so the hot water dominates the weighted average — the mixture ends warmer. Try it with the substance selectors.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        P.stepMix(S.state, dt);
        if (S.tData.length < 3000 && (S.tData.length === 0 || S.state.t - S.tData[S.tData.length - 1].t > 0.25)) {
          S.tData.push({ t: S.state.t, T1: S.state.T1, T2: S.state.T2 });
        }
        return true;
      },
      draw: draw
    });
    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });

    resetState();
  });

  function resetState() {
    if (loop) loop.stop();
    var leak = (1 - S.insulation / 100) * 15;   // W/K to the room
    S.state = P.createMix({
      m1: S.m1, c1: P.specificHeat(S.sub1), T1: S.T1,
      m2: S.m2, c2: P.specificHeat(S.sub2), T2: S.T2,
      Troom: 25, kMix: 60, kLeak: leak
    });
    S.tData = []; S.mode = 'idle';
    if (btns) btns.set('idle');
    if (graph) graph.setSeries([], {});
    draw();
  }

  function draw() {
    updateReadouts();
    drawVessels();
    drawGraph();
    if (G['sim-badge']) {
      var ideal = P.mixTemperature(S.m1, P.specificHeat(S.sub1), S.T1, S.m2, P.specificHeat(S.sub2), S.T2);
      G['sim-badge'].innerHTML = (S.mode === 'running' ? 'Mixing · t = ' + U.fmt(S.state.t, 0) + ' s · ' :
        S.mode === 'paused' ? 'Paused · t = ' + U.fmt(S.state.t, 0) + ' s · ' : 'Ready · ') +
        'ideal T<sub>f</sub> = ' + U.fmt(ideal, 1) + ' °C' + (S.insulation < 100 ? ' · leaking to 25 °C room' : ' · perfectly insulated');
    }
  }

  function updateReadouts() {
    if (!G['m-t1'] || !S.state) return;
    var ideal = P.mixTemperature(S.m1, P.specificHeat(S.sub1), S.T1, S.m2, P.specificHeat(S.sub2), S.T2);
    G['m-t1'].innerHTML = U.fmt(S.state.T1, 1) + ' <span class="unit">°C</span>';
    G['m-t2'].innerHTML = U.fmt(S.state.T2, 1) + ' <span class="unit">°C</span>';
    G['m-tf'].innerHTML = U.fmt(ideal, 1) + ' <span class="unit">°C</span>';
    G['m-q'].innerHTML = U.fmt(S.state.Qexchanged, 0) + ' <span class="unit">J</span>';
    G['m-leak'].innerHTML = U.fmt(S.state.Qleaked, 0) + ' <span class="unit">J</span>';
    if (G['m-status']) {
      var dT = Math.abs(S.state.T1 - S.state.T2);
      G['m-status'].textContent = dT < 0.3
        ? (S.insulation < 100 ? 'Mixed — now both drift toward the 25 °C room through the leaky walls.' : 'Thermal equilibrium reached: one shared temperature, no net heat flow.')
        : 'Heat flowing from ' + (S.state.T1 > S.state.T2 ? 'hot to cold' : 'cold to hot (check your settings!)') + ' at ΔT = ' + U.fmt(dT, 1) + ' °C.';
    }
  }

  function drawVessels() {
    var cv = G['sim-canvas'];
    if (!cv || !S.state) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var lo = Math.min(S.state.T1, S.state.T2, 15), hi = Math.max(S.state.T1, S.state.T2, 95);
    var tmin = Math.min(lo, 25) - 8, tmax = Math.max(hi, 25) + 8;
    function tempColor(t) {
      var f = U.clamp((t - tmin) / (tmax - tmin), 0, 1);
      var cold = [141, 181, 244], hot = [255, 107, 80];
      return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(cold[i] + (hot[i] - cold[i]) * f); }).join(',') + ')';
    }

    // room background band
    ctx.fillStyle = '#FAF8F3';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(23,39,71,.15)'; ctx.setLineDash([6, 5]); ctx.lineWidth = 1.5;
    var roomY = tempY(25);
    ctx.beginPath(); ctx.moveTo(30, roomY); ctx.lineTo(W - 30, roomY); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#4A5A75'; ctx.font = '10.5px Segoe UI, sans-serif'; ctx.textAlign = 'right';
    ctx.fillText('room 25 °C', W - 34, roomY - 6);

    function tempY(t) { return 40 + (1 - (t - tmin) / (tmax - tmin)) * (H - 110); }

    // two vessels
    var vw = Math.min(190, W * 0.26), vh = H - 130, vy = 46;
    var vx1 = W * 0.5 - vw - 60, vx2 = W * 0.5 + 60;
    drawVessel(ctx, vx1, vy, vw, vh, S.state.T1, S.m1, tempColor, 'Hot sample', P.SUBSTANCES[S.sub1].name);
    drawVessel(ctx, vx2, vy, vw, vh, S.state.T2, S.m2, tempColor, 'Cold sample', P.SUBSTANCES[S.sub2].name);

    // conducting link between them
    var ly = vy + vh * 0.55;
    ctx.strokeStyle = '#172747'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(vx1 + vw, ly); ctx.lineTo(vx2, ly); ctx.stroke();
    var nFins = 7;
    for (var i = 0; i < nFins; i++) {
      var fx = vx1 + vw + (i + 0.5) * (vx2 - vx1 - vw) / nFins;
      ctx.beginPath(); ctx.moveTo(fx, ly - 6); ctx.lineTo(fx, ly + 6); ctx.stroke();
    }
    ctx.fillStyle = '#3E4F6D'; ctx.font = '10.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(S.insulation >= 100 ? 'insulated contact (no leak)' : 'contact + leak to room', (vx1 + vw + vx2) / 2, ly + 22);

    function drawVessel(ctx, x, y, w, h, T, m, color, label, sub) {
      // liquid fill height proportional to mass
      var fill = U.clamp(0.15 + m * 0.8, 0.15, 0.92);
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#172747'; ctx.lineWidth = 2.5;
      roundRect(ctx, x, y, w, h, 10); ctx.fill(); ctx.stroke();
      // liquid
      ctx.save();
      roundRect(ctx, x + 3, y + h * (1 - fill) + 3, w - 6, h * fill - 6, 7);
      ctx.clip();
      var grad = ctx.createLinearGradient(0, y, 0, y + h);
      var c = color(T);
      grad.addColorStop(0, c); grad.addColorStop(1, 'rgba(255,255,255,.55)');
      ctx.fillStyle = grad;
      ctx.fillRect(x + 3, y + h * (1 - fill) + 3, w - 6, h * fill - 6);
      ctx.restore();
      // thermometer readout
      ctx.fillStyle = '#172747'; ctx.font = '700 15px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(U.fmt(T, 1) + ' °C', x + w / 2, y + h + 24);
      ctx.fillStyle = '#3E4F6D'; ctx.font = '600 11px Segoe UI, sans-serif';
      ctx.fillText(label + ' · ' + U.fmt(m, 2) + ' kg ' + sub, x + w / 2, y - 10);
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
  }

  function drawGraph() {
    if (!graph || !S.tData.length) return;
    graph.setSeries([
      { points: S.tData.map(function (d) { return { x: d.t, y: d.T1 }; }), color: '#FF6B50', label: 'hot sample (°C)' },
      { points: S.tData.map(function (d) { return { x: d.t, y: d.T2 }; }), color: '#5B8DEF', label: 'cold sample (°C)' }
    ], { xLabel: 'Time (s)', yLabel: 'Temperature (°C)' });
    graph.draw();
  }
})(window.NERDLYY = window.NERDLYY || {});
