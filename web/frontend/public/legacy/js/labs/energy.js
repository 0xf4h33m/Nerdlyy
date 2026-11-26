/* Nerdlyy — Work & Energy Lab: vertical drop/launch with energy bars and graph. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.energy, K = N.labkit;
  var LAB = 'energy';
  var G_PRESETS = { earth: 9.81, moon: 1.62, mars: 3.71 };

  var S = {
    params: { m: 2, h: 20, v0: 0, g: 9.81 },
    t: 0,
    mode: 'idle',
    history: []       // {t, ke, pe} samples
  };
  var G = {}, loop, graph;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'run', 'pause', 'reset', 'g-preset',
     'm-y', 'm-v', 'm-ke', 'm-pe', 'm-e', 'm-land',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('m', setP('m'), function (v) { return U.fmt(v, 1) + ' kg'; });
    K.bindSlider('h', setP('h'), function (v) { return U.fmt(v, 1) + ' m'; });
    K.bindSlider('v0', setP('v0'), function (v) { return U.fmt(v, 1) + ' m/s'; });
    K.bindSlider('g', setP('g'), function (v) { return U.fmt(v, 2) + ' m/s\u00b2'; });
    if (G['g-preset']) G['g-preset'].addEventListener('change', function () {
      var v = G_PRESETS[G['g-preset'].value];
      if (v == null) return;
      var sl = document.getElementById('g');
      if (sl) sl.value = v;
      setP('g')(v);
    });

    loop = K.makeLoop({
      subDt: 1 / 240,
      step: function (dt) {
        S.t += dt;
        var T = P.flightTime(S.params);
        if (S.t >= T) { S.t = T; return false; }
        return true;
      },
      draw: draw,
      onDone: function () {
        S.mode = 'done';
        if (G['run']) G['run'].disabled = false;
        U.toast('Landed. Landing speed: ' + U.fmt(P.landingSpeed(S.params), 2) + ' m/s — check the energy columns!', 'ok');
        draw();
      }
    });

    var btns = K.runButtons({
      onRun: function () {
        if (S.mode === 'done') resetSim();
        S.mode = 'running';
        loop.start();
        btns.set('running');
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
        return { actual: P.landingSpeed(p), unit: 'm/s', digits: 2, note: 'v = \u221a(v\u2080\u00b2 + 2 g h) with h = ' + U.fmt(p.h, 1) + ' m, v\u2080 = ' + U.fmt(p.v0, 1) + ' m/s, g = ' + U.fmt(p.g, 2) + ' — mass does not appear.' };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Work &amp; energy — check your understanding',
        questions: [
          {
            q: 'During the ideal drop, the quantity that stays constant is',
            options: ['kinetic energy', 'potential energy', 'kinetic + potential', 'velocity'],
            answer: 2,
            explain: 'With only gravity acting (a conservative force), K + U is conserved even though each part changes every instant. Watch the third bar in the lab.'
          },
          {
            q: 'A 2 kg ball drops from 20 m (g = 9.81 m/s²). Its landing speed is about',
            options: ['14.0 m/s', '19.8 m/s', '28.0 m/s', 'it depends on the mass'],
            answer: 1,
            explain: '\u00bd v\u00b2 = g h \u2192 v = \u221a(2 \u00d7 9.81 \u00d7 20) = 19.8 m/s. The mass cancels — heavier balls land at the same speed (no air resistance).'
          },
          {
            q: 'Doubling the drop height multiplies the landing speed by',
            options: ['2', '\u221a2 \u2248 1.41', '4', 'unchanged'],
            answer: 1,
            explain: 'v = \u221a(2 g h) grows as \u221ah. Doubling h multiplies v by \u221a2 \u2014 but the <em>energy</em> doubles exactly, because E = m g h is linear in h.'
          },
          {
            q: 'At the halfway point of the drop, compared with the start:',
            options: ['KE = PE', 'KE is half the total energy, PE the other half', 'PE is zero', 'KE exceeds the total energy'],
            answer: 1,
            explain: 'Energy conservation: at half the height, PE has fallen to half its initial value and KE has grown to the other half. Their sum is always the constant E = m g h.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    resetSim();
  });

  function setP(key) {
    return function (v) {
      S.params[key] = v;
      if (key === 'g') {
        var sel = G['g-preset'];
        if (sel) {
          var match = Object.keys(G_PRESETS).filter(function (k) { return Math.abs(G_PRESETS[k] - v) < 0.005; })[0];
          sel.value = match || 'custom';
        }
      }
      resetSim();
    };
  }

  function resetSim() {
    if (loop) loop.stop();
    S.t = 0; S.mode = 'idle'; S.history = [];
    draw();
  }

  function draw() {
    var p = S.params;
    var T = P.flightTime(p);
    var y = P.positionAt(p, S.t);
    var v = P.velocityAt(p, S.t);
    var ke = P.kinetic(p.m, v);
    var pe = P.potential(p.m, p.g, y);
    var e = ke + pe;
    var vLand = P.landingSpeed(p);

    if (G['m-y']) {
      G['m-y'].innerHTML = U.fmt(y, 1) + ' <span class="unit">m</span>';
      G['m-v'].innerHTML = U.fmt(v, 1) + ' <span class="unit">m/s</span>';
      G['m-ke'].innerHTML = U.fmt(ke, 0) + ' <span class="unit">J</span>';
      G['m-pe'].innerHTML = U.fmt(pe, 0) + ' <span class="unit">J</span>';
      G['m-e'].innerHTML = U.fmt(e, 0) + ' <span class="unit">J</span>';
      G['m-land'].innerHTML = U.fmt(vLand, 2) + ' <span class="unit">m/s</span>';
    }

    // record history for graph
    if (S.mode === 'running' && (S.history.length === 0 || S.t - S.history[S.history.length - 1].t > 0.03)) {
      S.history.push({ t: S.t, ke: ke, pe: pe });
    }

    // scene
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var groundY = H - 46;
    var topY = 40;
    var hMax = Math.max(p.h + (p.v0 > 0 ? p.v0 * p.v0 / (2 * p.g) : 0), 1);
    function wy(hm) { return groundY - (hm / hMax) * (groundY - topY); }

    // ground + height ruler
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(30, groundY); ctx.lineTo(W * 0.62, groundY); ctx.stroke();
    ctx.fillStyle = '#4A5A75'; ctx.font = '10.5px ui-monospace, monospace'; ctx.textAlign = 'right';
    var step = hMax > 30 ? 10 : 5;
    for (var hm = 0; hm <= hMax; hm += step) {
      var yy = wy(hm);
      ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(W * 0.56, yy); ctx.lineTo(W * 0.62, yy); ctx.stroke();
      ctx.fillText(hm + ' m', W * 0.55, yy + 3.5);
    }

    // ball
    var bx = W * 0.30, by = wy(y);
    var br = 9 + 6 * Math.cbrt(p.m / 10);
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // velocity arrow
    var vs = 7;
    if (Math.abs(v) > 0.05) {
      ctx.strokeStyle = '#1E9E7B'; ctx.fillStyle = '#1E9E7B'; ctx.lineWidth = 2.4;
      var vy = -v * vs;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by + vy); ctx.stroke();
      var ang = Math.atan2(vy, 0);
      ctx.beginPath();
      ctx.moveTo(bx, by + vy);
      ctx.lineTo(bx - 7 * Math.cos(ang - 1.2), by + vy - 7 * Math.sin(ang - 1.2));
      ctx.lineTo(bx + 7 * Math.cos(Math.PI / 2 - ang + 1.2), by + vy - 7 * Math.sin(Math.PI - ang + 1.2));
      ctx.closePath(); ctx.fill();
    }

    // energy bars (right side)
    var barX = W * 0.70, barW = Math.min(46, W * 0.09), gap = 16;
    var barBottom = groundY;
    var eMax = Math.max(e, pe, 1);
    var bars = [
      { label: 'KE', val: ke, color: '#1E9E7B' },
      { label: 'PE', val: pe, color: '#B07E00' },
      { label: 'Total', val: e, color: '#FF6B50' }
    ];
    bars.forEach(function (b, i) {
      var x = barX + i * (barW + gap);
      var hh = (b.val / eMax) * (groundY - topY);
      ctx.fillStyle = 'rgba(23,39,71,.05)';
      ctx.fillRect(x, topY, barW, groundY - topY);
      ctx.fillStyle = b.color;
      ctx.fillRect(x, groundY - hh, barW, hh);
      ctx.fillStyle = '#3E4F6D'; ctx.font = '600 11px Segoe UI, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(b.label, x + barW / 2, groundY + 16);
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText(U.fmt(b.val, 0) + ' J', x + barW / 2, groundY - hh - 6 > 16 ? groundY - hh - 6 : topY - 4);
    });

    if (G['sim-badge']) {
      G['sim-badge'].textContent = S.mode === 'running' ? 'Falling · t = ' + U.fmt(S.t, 2) + ' s · v = ' + U.fmt(v, 1) + ' m/s'
        : S.mode === 'paused' ? 'Paused at t = ' + U.fmt(S.t, 2) + ' s'
        : S.mode === 'done' ? 'Landed at ' + U.fmt(vLand, 2) + ' m/s'
        : 'Ready · drop from ' + U.fmt(p.h, 1) + ' m';
    }

    // graph
    if (graph) {
      var tShow = Math.max(T, 0.5);
      var kePts = S.history.map(function (s) { return { x: s.t, y: s.ke }; });
      var pePts = S.history.map(function (s) { return { x: s.t, y: s.pe }; });
      var ePts = [{ x: 0, y: e }, { x: tShow, y: e }];
      var series = [];
      if (kePts.length > 1) series.push({ points: kePts, color: '#1E9E7B', label: 'KE' });
      if (pePts.length > 1) series.push({ points: pePts, color: '#B07E00', label: 'PE' });
      series.push({ points: ePts, color: '#FF6B50', label: 'Total (constant)', dashed: true });
      graph.setSeries(series, { xLabel: 'Time (s)', yLabel: 'Energy (J)' });
      graph.setMarker(S.t, ke, '#172747');
      graph.draw();
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
