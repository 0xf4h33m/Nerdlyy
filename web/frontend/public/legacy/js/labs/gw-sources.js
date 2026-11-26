/* Nerdlyy — Binary Inspirals & Gravitational-Wave Sources Lab.
   A clearly-labeled leading-order MODEL, not a measurement: Newtonian
   circular two-body orbits (Kepler) plus Peters radiation reaction, from
   js/physics/gw-sources.js (pure). Two compact objects spiral together,
   the orbit shrinks, f_GW = 2 f_orb rises and the strain envelope grows —
   the chirp. The model stops at the merger scale (Schwarzschild radius);
   real detections come from LIGO, Virgo and KAGRA. */
(function (N) {
  'use strict';
  var U = N.utils, K = N.labkit, P = N.physics.gwSources;
  var LAB = 'gw-sources';
  var MPC = 3.0857e22;   // m per megaparsec

  var C = {
    ink: '#172747', body: '#2B3B5C', coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#5B8DEF', mint: '#1E9E7B', soft: '#3E4F6D', gray: '#4A5A75',
    grid: 'rgba(23,39,71,.10)', axis: '#B9C4D6'
  };

  var S = {
    m1: 10, m2: 10, r0: 1000, D: 400, warp: 1,
    t: 0, running: false, merged: false,
    buf: [],            // waveform ring buffer {t, value, h} in model time
    hist: [],           // f_GW history {x: t, y: fGw}
    trail: [],          // wall-time trail points
    lastHist: -1
  };
  var G = {}, loop, btns, graph;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'graph-canvas', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result', 'run', 'pause', 'reset', 'warp',
     'm-r', 'm-forb', 'm-fgw', 'm-h', 'm-mc', 'm-tc', 'm-status'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('m1', function (v) { S.m1 = v; resetTime(); update(); }, function (v) { return U.fmt(v, 0) + ' M☉'; });
    K.bindSlider('m2', function (v) { S.m2 = v; resetTime(); update(); }, function (v) { return U.fmt(v, 0) + ' M☉'; });
    K.bindSlider('r0', function (v) { S.r0 = v; resetTime(); update(); }, function (v) { return U.fmt(v, 0) + ' km'; });
    K.bindSlider('D', function (v) { S.D = v; update(); }, function (v) { return U.fmt(v, 0) + ' Mpc'; });
    if (G['warp']) G['warp'].addEventListener('change', function () {
      S.warp = parseInt(G['warp'].value, 10) || 1;
      var wv = document.getElementById('warp-val');
      if (wv) wv.textContent = '×' + S.warp;
    });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        var m1 = S.m1 * P.MSUN, m2 = S.m2 * P.MSUN, r0 = S.r0 * 1000;
        var tc = P.coalescenceTime(m1, m2, r0);
        var rM = P.mergeRadius(m1 + m2);
        var tStop = tc * (1 - Math.pow(rM / r0, 4));
        var modelDt = S.warp * dt;
        S.t = Math.min(S.t + modelDt, tStop);
        // feed the waveform buffer
        var wf = P.waveform(m1, m2, r0, S.t, S.D * MPC);
        var n = Math.max(1, Math.min(120, Math.ceil(modelDt / 0.004)));
        for (var i = 1; i <= n; i++) {
          var ti = S.t - modelDt + modelDt * i / n;
          var w = P.waveform(m1, m2, r0, ti, S.D * MPC);
          S.buf.push({ t: ti, value: w.value, h: w.h });
        }
        while (S.buf.length && S.buf[0].t < S.t - 0.30) S.buf.shift();
        // f_GW history
        if (S.t - S.lastHist >= 0.05 || (S.t >= tStop && !S.merged)) {
          S.lastHist = S.t;
          S.hist.push({ x: S.t, y: wf.fGw });
          if (S.hist.length > 1600) S.hist.splice(0, S.hist.length - 1600);
        }
        if (S.t >= tStop - 1e-9) {
          S.merged = true;
          return false;
        }
        return true;
      },
      draw: draw,
      onDone: function () { S.running = false; btns.set('done'); update(); draw(); }
    });
    btns = K.runButtons({
      onRun: function () {
        if (S.merged) resetTime();
        S.running = true; loop.start(); btns.set('running');
      },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else { S.running = true; loop.start(); }
        btns.set(S.running ? 'running' : 'paused'); draw();
      },
      onReset: function () { resetTime(); btns.set('idle'); update(); draw(); }
    });

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: P.gwFrequency((S.m1 + S.m2) * P.MSUN, S.r0 * 1000), unit: 'Hz', digits: 1,
          note: 'Kepler: f_orb = (1/2π)√(GM/r³) with M = ' + U.fmt(S.m1 + S.m2, 0) +
            ' M☉ and r = ' + U.fmt(S.r0, 0) + ' km, then double it: the mass quadrupole repeats every half-orbit, so f_GW = 2 f_orb. (Defaults 10 + 10 M☉ at 1000 km: f_orb = 8.2 Hz, f_GW = 16.4 Hz.)'
        };
      }
    });
    quiz();
    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { if (loop) loop.stop(); if (graph) graph.destroy(); });
    window.addEventListener('resize', draw);
    update();
  });

  function resetTime() {
    S.t = 0; S.merged = false; S.buf = []; S.hist = []; S.trail = []; S.lastHist = -1;
  }

  function update() {
    var m1 = S.m1 * P.MSUN, m2 = S.m2 * P.MSUN, r0 = S.r0 * 1000;
    var tc = P.coalescenceTime(m1, m2, r0);
    var rM = P.mergeRadius(m1 + m2);
    var tStop = tc * (1 - Math.pow(rM / r0, 4));
    var wf = P.waveform(m1, m2, r0, Math.min(S.t, tStop), S.D * MPC);
    var Mc = P.chirpMass(m1, m2);
    if (G['m-r']) {
      G['m-r'].innerHTML = U.fmt(wf.r / 1000, 0) + ' <span class="unit">km</span>';
      G['m-forb'].innerHTML = U.fmt(wf.fGw / 2, 1) + ' <span class="unit">Hz</span>';
      G['m-fgw'].innerHTML = U.fmt(wf.fGw, 1) + ' <span class="unit">Hz</span>';
      G['m-h'].innerHTML = U.sci(wf.h, 2);
      G['m-mc'].innerHTML = U.fmt(Mc / P.MSUN, 1) + ' <span class="unit">M☉</span>';
      G['m-tc'].innerHTML = S.merged ? '0 — merged' : U.fmt(Math.max(0, tStop - S.t), 1) + ' <span class="unit">s</span>';
      G['m-status'].innerHTML = S.merged ? 'merged (model ends at merger scale)' : 'inspiralling';
    }
    if (graph && S.hist.length >= 2) {
      graph.setSeries([{ points: S.hist, color: C.coral, label: 'f_GW = 2 f_orb (chirp)' }],
        { xLabel: 'Model time (s)', yLabel: 'f_GW (Hz)' });
      graph.setMarker(S.hist[S.hist.length - 1].x, S.hist[S.hist.length - 1].y, C.ink);
      graph.draw();
    }
    draw();
  }

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var m1 = S.m1, m2 = S.m2;
    var m1kg = m1 * P.MSUN, m2kg = m2 * P.MSUN, r0 = S.r0 * 1000;
    var tc = P.coalescenceTime(m1kg, m2kg, r0);
    var rM = P.mergeRadius(m1kg + m2kg);
    var tStop = tc * (1 - Math.pow(rM / r0, 4));
    var t = Math.min(S.t, tStop);
    var wf = P.waveform(m1kg, m2kg, r0, t, S.D * MPC);

    /* ---------- orbital view ---------- */
    var cx = W * 0.5, cy = H * 0.28;
    var Rvis = Math.min(W * 0.30, H * 0.21);
    var M = m1 + m2;
    var scale = Rvis / (r0 * Math.max(m1, m2) / M);
    var phase = P.orbitalPhase(m1kg, m2kg, r0, t);
    var r1 = wf.r * m2 / M, r2 = wf.r * m1 / M;    // distances from the centre of mass

    // start orbit guide (dashed grey) + current orbit (dashed blue)
    ctx.strokeStyle = 'rgba(141,153,173,.5)'; ctx.lineWidth = 1; ctx.setLineDash([4, 5]);
    ctx.beginPath(); ctx.arc(cx, cy, r0 * Math.max(m1, m2) / M * scale, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(91,142,239,.55)';
    ctx.beginPath(); ctx.arc(cx, cy, r2 * scale, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = C.soft; ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('start orbit r₀ = ' + U.fmt(S.r0, 0) + ' km', 14, 18);

    // trail
    var nowW = performance.now();
    S.trail = S.trail.filter(function (p) { return nowW - p.w < 1300; });
    S.trail.forEach(function (p) {
      var a = 0.5 * (1 - (nowW - p.w) / 1300);
      ctx.fillStyle = 'rgba(255,107,80,' + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(91,142,239,' + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(p.x2, p.y2, 1.8, 0, Math.PI * 2); ctx.fill();
    });

    if (S.merged || wf.r <= rM * 1.001) {
      // merged remnant
      ctx.fillStyle = C.ink;
      ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = C.coral; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(cx, cy, 20, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = C.soft; ctx.font = '600 11px Segoe UI, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('merged — model ends at the merger scale (2GM/c² = ' + U.fmt(rM / 1000, 0) + ' km)', cx, cy + 38);
    } else {
      var a1 = phase, a2 = phase + Math.PI;
      var x1 = cx + Math.cos(a1) * r1 * scale, y1 = cy + Math.sin(a1) * r1 * scale;
      var x2 = cx + Math.cos(a2) * r2 * scale, y2 = cy + Math.sin(a2) * r2 * scale;
      // separation line + label
      ctx.strokeStyle = 'rgba(23,39,71,.35)'; ctx.lineWidth = 1; ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = C.soft; ctx.font = '10.5px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('r = ' + U.fmt(wf.r / 1000, 0) + ' km', (x1 + x2) / 2, (y1 + y2) / 2 - 8);
      // the bodies
      var rad1 = 5 + m1 * 0.45, rad2 = 5 + m2 * 0.45;
      ctx.fillStyle = C.coral;
      ctx.beginPath(); ctx.arc(x1, y1, rad1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.blue;
      ctx.beginPath(); ctx.arc(x2, y2, rad2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.soft; ctx.font = '10px ui-monospace, monospace';
      ctx.fillText(m1 + ' M☉', x1, y1 - rad1 - 8);
      ctx.fillText(m2 + ' M☉', x2, y2 - rad2 - 8);
      S.trail.push({ x: x1, y: y1, x2: x2, y2: y2, w: nowW });
    }

    /* ---------- strain waveform (chirp display) ---------- */
    var wy0 = Math.round(H * 0.64), wy1 = Math.round(H * 0.94);
    var wx0 = 46, wx1 = W - 14;
    var mid = (wy0 + wy1) / 2;
    var twin = 0.30;
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('strain h at D = ' + U.fmt(S.D, 0) + ' Mpc — last ' + U.fmt(twin, 2) + ' s of model time', wx0, wy0 - 8);
    // axes
    ctx.strokeStyle = C.axis; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(wx0, wy0); ctx.lineTo(wx0, wy1); ctx.lineTo(wx1, wy1); ctx.stroke();
    ctx.strokeStyle = 'rgba(91,107,132,.35)'; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(wx0, mid); ctx.lineTo(wx1, mid); ctx.stroke();
    ctx.setLineDash([]);

    if (S.buf.length >= 2) {
      var hMax = 1e-24;
      S.buf.forEach(function (p) { hMax = Math.max(hMax, p.h); });
      hMax *= 1.18;
      var amp = (wy1 - wy0) * 0.42;
      var TX = function (tt) { return wx0 + (1 - (S.t - tt) / twin) * (wx1 - wx0 - 4) + 2; };
      // envelope band
      ctx.fillStyle = 'rgba(157,217,199,.35)';
      ctx.beginPath();
      S.buf.forEach(function (p, i) {
        var px = TX(p.t), py = mid - p.h / hMax * amp;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      for (var i2 = S.buf.length - 1; i2 >= 0; i2--) {
        var p2 = S.buf[i2];
        ctx.lineTo(TX(p2.t), mid + p2.h / hMax * amp);
      }
      ctx.closePath();
      ctx.fill();
      // oscillating trace
      ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5;
      ctx.beginPath();
      S.buf.forEach(function (p, i) {
        var px = TX(p.t), py = mid - p.value / hMax * amp;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
      // scale label
      ctx.fillStyle = C.soft; ctx.font = '10px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('±' + U.sci(hMax / 1.18, 1), wx0 + 6, wy0 + 12);
    } else {
      ctx.fillStyle = C.gray; ctx.font = '11px Segoe UI, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('press Run to watch the inspiral', (wx0 + wx1) / 2, mid - 10);
    }

    if (G['sim-badge']) {
      G['sim-badge'].textContent = 'MODEL — not a measurement · time ×' + S.warp +
        ' · f_GW = ' + U.fmt(wf.fGw, 1) + ' Hz · r = ' + U.fmt(wf.r / 1000, 0) + ' km · h = ' + U.sci(wf.h, 2) +
        (S.merged ? ' · merged' : ' · ' + U.fmt(Math.max(0, tStop - S.t), 1) + ' s to merger');
    }
  }

  function quiz() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Gravitational-wave sources — check your understanding',
      questions: [
        {
          q: 'Why is the dominant gravitational-wave frequency of a circular binary twice its orbital frequency?',
          options: ['Because the wave travels twice as fast as light', 'The mass quadrupole pattern repeats every half-orbit, so the radiation peaks at 2 f_orbit', 'Because there are two objects', 'Because energy is radiated in pairs of waves'],
          answer: 1,
          explain: 'After half an orbit the two bodies have merely swapped places — the quadrupole (shape) pattern is back to its starting value. The source pattern repeats twice per orbit, and the radiation follows suit: f_GW = 2 f_orbit.'
        },
        {
          q: 'As a binary loses energy to gravitational waves, its separation shrinks. What happens to the orbital frequency?',
          options: ['It falls, because energy is being lost', 'It stays constant', 'It rises, because Kepler’s law gives f ∝ r^−3/2', 'It rises linearly with the mass'],
          answer: 2,
          explain: 'Tighter orbit means faster motion: f_orbit ∝ r^−3/2. The frequency climb, with the growing amplitude, is the chirp the model displays.'
        },
        {
          q: 'Which statement about this inspiral lab is honest?',
          options: ['It records real spacetime strain', 'It is a leading-order physical model; real detections come from LIGO/Virgo/KAGRA', 'It solves the full merger with numerical relativity', 'It proves string theory’s extra dimensions'],
          answer: 1,
          explain: 'The lab computes Kepler orbits plus leading-order radiation reaction and stops at the merger scale. The final orbits need numerical relativity, and real detections belong to the interferometer observatories — the model never claims to be a measurement.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }
})(window.NERDLYY = window.NERDLYY || {});
