/* Nerdlyy — Newton's Laws Lab: block on a track with free-body diagram. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.newton, K = N.labkit;
  var LAB = 'newtons-laws';

  var S = {
    params: { F: 25, m: 10, mu: 0.1, g: 9.81 },
    state: { x: 2, v: 0 },
    t: 0,
    vt: [],           // {t, v, a} samples for the graph
    mode: 'idle'
  };
  var G = {}, loop, graph;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'fbd-canvas', 'graph-canvas', 'run', 'pause', 'reset',
     'm-n', 'm-f', 'm-fnet', 'm-a', 'm-v', 'm-x', 'm-status',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    var sliders = {
      F: K.bindSlider('F', setP('F'), function (v) { return U.fmt(v, 0) + ' N'; }),
      m: K.bindSlider('m', setP('m'), function (v) { return U.fmt(v, 1) + ' kg'; }),
      mu: K.bindSlider('mu', setP('mu'), function (v) { return U.fmt(v, 2); })
    };

    loop = K.makeLoop({
      subDt: 1 / 240,
      step: function (dt) {
        var res = P.step(S.state, S.params, dt);
        S.t += dt;
        S.lastA = res;
        if (S.vt.length < 4000 && (S.vt.length === 0 || S.t - S.vt[S.vt.length - 1].t > 0.04)) {
          S.vt.push({ t: S.t, v: S.state.v, a: res.a });
        }
        return true; // runs until user stops or hits a wall (handled in draw)
      },
      draw: draw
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
        btns.set(S.mode);
        draw();
      },
      onReset: function () { resetSim(); btns.set('idle'); }
    });
    btns.set('idle');

    K.completeButton(LAB);

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var a = (25 - S.params.mu * 10 * 9.81) / 10; // with the recommended m=10, F=25
        return { actual: a, unit: 'm/s\u00b2', digits: 2, note: 'a = (F \u2212 \u03bc m g)/m with F = 25 N, m = 10 kg, \u03bc = ' + U.fmt(S.params.mu, 2) + '.' };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Newton\u2019s laws — check your understanding',
        questions: [
          {
            q: 'A 10 kg block is pushed with 25 N; kinetic friction acts with \u03bc = 0.1 (g = 9.81 m/s\u00b2). The acceleration is about:',
            options: ['2.5 m/s\u00b2', '1.52 m/s\u00b2', '0.98 m/s\u00b2', '0.5 m/s\u00b2'],
            answer: 1,
            explain: 'f = \u03bc m g = 9.81 N, so a = (25 \u2212 9.81)/10 = 1.52 m/s\u00b2. The push must first pay friction; only the remainder accelerates the block.'
          },
          {
            q: 'With the same applied force, doubling the mass causes the acceleration to',
            options: ['double', 'halve', 'stay the same', 'quadruple'],
            answer: 1,
            explain: 'a = F/m (minus a friction term that also grows with m). Pure F/m halves when m doubles — try it with \u03bc = 0 to isolate the effect.'
          },
          {
            q: 'The block slides right and the applied force is removed. Friction now acts',
            options: ['to the right, speeding it up', 'to the left, slowing it down', 'not at all', 'downward only'],
            answer: 1,
            explain: 'Kinetic friction always opposes the relative sliding. With no push, the block decelerates at a = \u03bc g \u2248 0.98 m/s\u00b2 for \u03bc = 0.1 — independent of mass.'
          },
          {
            q: 'A 5 N push is applied to the block at rest with \u03bc = 0.1 and m = 10 kg. The block',
            options: ['accelerates at 0.5 m/s\u00b2', 'stays at rest', 'moves at constant velocity', 'accelerates at 5 m/s\u00b2'],
            answer: 1,
            explain: 'Static friction adjusts up to \u03bc m g = 9.81 N. A 5 N push is below that ceiling, so friction matches it exactly: net force zero, no motion. Watch the status line in the lab for this case.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    draw();
    updateMeasurements();
  });

  function setP(key) {
    return function (v) {
      S.params[key] = v;
      if (S.mode === 'running' || S.mode === 'paused') {
        // changing parameters mid-run: keep it simple, stop and reset motion but keep time series? No — reset.
        resetSim();
      }
      draw();
      updateMeasurements();
    };
  }

  function resetSim() {
    loop.stop();
    S.state = { x: 2, v: 0 };
    S.t = 0; S.vt = []; S.lastA = null; S.mode = 'idle';
    draw(); updateMeasurements();
  }

  function frictionNow() {
    var p = S.params, v = S.state.v;
    var fsMax = P.frictionMax(p.mu, p.m, p.g);
    if (Math.abs(v) < 1e-6) {
      if (Math.abs(p.F) <= fsMax) return -p.F;           // static balance
      return -Math.sign(p.F) * fsMax;                     // about to move
    }
    return -Math.sign(v) * fsMax;                         // kinetic
  }

  function updateMeasurements() {
    if (!G['m-n']) return;
    var p = S.params;
    var f = frictionNow();
    var res = P.acceleration(S.state.v, p);
    var fnet = p.F + f;
    G['m-n'].innerHTML = U.fmt(P.normal(p.m, p.g), 1) + ' <span class="unit">N</span>';
    G['m-f'].innerHTML = U.fmt(f, 1) + ' <span class="unit">N</span>';
    G['m-fnet'].innerHTML = U.fmt(fnet, 1) + ' <span class="unit">N</span>';
    G['m-a'].innerHTML = U.fmt(res.a, 2) + ' <span class="unit">m/s\u00b2</span>';
    G['m-v'].innerHTML = U.fmt(S.state.v, 2) + ' <span class="unit">m/s</span>';
    G['m-x'].innerHTML = U.fmt(S.state.x, 1) + ' <span class="unit">m</span>';
    if (G['m-status']) {
      if (Math.abs(S.state.v) < 1e-6 && Math.abs(p.F) <= P.frictionMax(p.mu, p.m, p.g)) {
        G['m-status'].textContent = 'Static: applied force ' + U.fmt(Math.abs(p.F), 1) + ' N is fully balanced by static friction (\u03bcN = ' + U.fmt(P.frictionMax(p.mu, p.m, p.g), 1) + ' N) — the block stays at rest.';
      } else if (Math.abs(S.state.v) < 1e-6) {
        G['m-status'].textContent = 'Static limit exceeded — the block is starting to move.';
      } else {
        G['m-status'].textContent = 'Sliding ' + (S.state.v > 0 ? 'right' : 'left') + ' under kinetic friction.';
      }
    }
  }

  /* ---------------- drawing ---------------- */
  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var f = U.fitCanvas(cv), ctx = f.ctx, W = f.w, H = f.h;
    ctx.clearRect(0, 0, W, H);

    var trackY = H - 64;
    var x0 = 46, x1 = W - 16;
    function wx(m) { return x0 + (m / 50) * (x1 - x0); }

    // track
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 4;
    line(ctx, x0, trackY, x1, trackY);
    ctx.fillStyle = '#4A5A75'; ctx.font = '10.5px ui-monospace, monospace'; ctx.textAlign = 'center';
    for (var m = 0; m <= 50; m += 5) {
      line(ctx, wx(m), trackY, wx(m), trackY + 8, '#C3CDDD', 1.5);
      if (m % 10 === 0) ctx.fillText(m + ' m', wx(m), trackY + 22);
    }

    // block
    var size = 26 + 20 * Math.cbrt(S.params.m / 50);
    var bx = wx(S.state.x), by = trackY - size;
    ctx.fillStyle = S.mode === 'running' ? '#FF6B50' : '#2B3B5C';
    ctx.strokeStyle = S.mode === 'running' ? '#172747' : '#41527A'; ctx.lineWidth = 2;
    roundRect(ctx, bx - size / 2, by, size, size, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '600 12px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(U.fmt(S.params.m, 1) + ' kg', bx, by + size / 2 + 4);

    // force arrows on the block
    var scale = 60 / Math.max(40, Math.abs(S.params.F), P.frictionMax(S.params.mu, S.params.m, S.params.g));
    var fNow = frictionNow();
    arrow(ctx, bx, by - 14, S.params.F * scale, 0, '#FF6B50', 'F = ' + U.fmt(Math.abs(S.params.F), 0) + ' N');
    if (Math.abs(fNow) > 0.05) {
      arrow(ctx, bx, by - 14, fNow * scale, 0, '#B07E00', 'f = ' + U.fmt(Math.abs(fNow), 1) + ' N');
    }

    drawFBD(fNow, scale);
    drawGraph();
    updateMeasurements();

    if (G['sim-badge']) {
      G['sim-badge'].textContent = S.mode === 'running' ? 'Running · t = ' + U.fmt(S.t, 1) + ' s · v = ' + U.fmt(S.state.v, 2) + ' m/s'
        : S.mode === 'paused' ? 'Paused at t = ' + U.fmt(S.t, 1) + ' s'
        : 'Ready · set a force and press Run';
    }
  }

  function drawFBD(fNow, scale) {
    var cv = G['fbd-canvas'];
    if (!cv) return;
    var f = U.fitCanvas(cv), ctx = f.ctx, W = f.w, H = f.h;
    ctx.clearRect(0, 0, W, H);
    var cx = W / 2, cy = H / 2 + 14;
    var p = S.params;
    var Wt = p.m * p.g;

    // dot for the body
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    var s = 62 / Math.max(Wt, Math.abs(p.F), Math.abs(fNow), 1);
    // weight down (green)
    arrow(ctx, cx, cy, 0, Wt * s, '#1E9E7B', 'W = ' + U.fmt(Wt, 0) + ' N');
    // normal up (blue)
    arrow(ctx, cx, cy, 0, -P.normal(p.m, p.g) * s, '#4A7DE0', 'N = ' + U.fmt(P.normal(p.m, p.g), 0) + ' N');
    // applied (coral)
    arrow(ctx, cx, cy, p.F * s, 0, '#FF6B50', 'F = ' + U.fmt(Math.abs(p.F), 0) + ' N');
    // friction (amber)
    if (Math.abs(fNow) > 0.05) arrow(ctx, cx, cy, fNow * s, 0, '#B07E00', 'f = ' + U.fmt(Math.abs(fNow), 1) + ' N');

    ctx.fillStyle = '#4A5A75'; ctx.font = '10.5px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('Free-body diagram (not to scale)', 10, 16);
  }

  function drawGraph() {
    if (!graph || !S.vt.length) return;
    graph.setSeries([
      { points: S.vt.map(function (s) { return { x: s.t, y: s.v }; }), color: '#FF6B50', label: 'v (m/s)' },
      { points: S.vt.map(function (s) { return { x: s.t, y: s.a }; }), color: '#4A7DE0', label: 'a (m/s\u00b2)', dashed: true }
    ], { xLabel: 'Time (s)', yLabel: 'v / a' });
    graph.setMarker(S.t, S.state.v, '#172747');
    graph.draw();
  }

  /* ---------------- canvas helpers ---------------- */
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
      var tx = x + dx + (Math.abs(dy) < 1 ? Math.sign(dx || 1) * 6 : 0);
      var ty = y + dy + (Math.abs(dx) < 1 ? (dy > 0 ? 14 : -8) : -6);
      ctx.textAlign = Math.abs(dy) < 1 ? (dx > 0 ? 'left' : 'right') : 'center';
      ctx.fillText(label, tx, ty);
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
