/* Nerdlyy — Gravitational-Wave Detector Model Lab: a scaled Michelson
   interferometer MODEL, not a real detector (LIGO and Virgo are the real
   observatories). A passing strain h stretches one arm by +hL/2 and squeezes
   the other by -hL/2; the photodetector sees the fringe shift 4dL/lambda.
   Mirror motion and fringe brightness are exaggerated ~10^11x for visibility
   (clearly labeled) — the true numbers live in the readouts. All physics is
   in js/physics/gw-detector.js (pure). */
(function (N) {
  'use strict';
  var U = N.utils, K = N.labkit, P = N.physics.gwDetector;
  var LAB = 'gw-detector';
  var LAM = 1.064e-6;      // LIGO's laser wavelength (m)
  var F_VIS = 0.4;         // Hz the passing wave is slowed to for display
  var WIN = 6;             // s of detector output shown

  var C = {
    ink: '#172747', body: '#2B3B5C', coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#5B8DEF', mint: '#1E9E7B', soft: '#3E4F6D', gray: '#4A5A75',
    grid: 'rgba(23,39,71,.10)', axis: '#B9C4D6'
  };
  var ARMS = [
    { id: '4km', name: 'LIGO-style 4 km', L: 4000 },
    { id: '3km', name: 'Virgo-style 3 km', L: 3000 },
    { id: 'bench', name: 'Table-top 1 m', L: 1 }
  ];

  var S = { hExp: -21, arm: '4km', noiseExp: -22, t: 0, running: false, buf: [] };
  var G = {}, loop, btns;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'graph-canvas', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result', 'run', 'pause', 'reset', 'arm',
     'm-h', 'm-l', 'm-dl', 'm-proton', 'm-pd', 'm-fringe', 'm-i', 'm-noise', 'm-snr'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('h', function (v) {
      S.hExp = v; update();
    }, function (v) {
      var h = Math.pow(10, v);
      return 'h = ' + U.sci(h, 2);
    });
    K.bindSlider('noise', function (v) {
      S.noiseExp = v; update();
    }, function (v) {
      return 'noise = ' + U.sci(Math.pow(10, v), 2);
    });
    if (G['arm']) G['arm'].addEventListener('change', function () {
      S.arm = G['arm'].value;
      var av = document.getElementById('arm-val');
      if (av) av.textContent = armL() >= 1000 ? (armL() / 1000) + ' km' : armL() + ' m';
      update();
    });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        S.t += dt;
        var h0 = Math.pow(10, S.hExp);
        var noise = Math.pow(10, S.noiseExp);
        var h = h0 * Math.sin(2 * Math.PI * F_VIS * S.t);
        var n = noise * ((Math.random() + Math.random()) - 1);
        S.buf.push({ t: S.t, s: h + n, sig: h });
        while (S.buf.length && S.buf[0].t < S.t - WIN) S.buf.shift();
        return true;
      },
      draw: draw
    });
    btns = K.runButtons({
      onRun: function () { S.running = true; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else { S.running = true; loop.start(); }
        btns.set(S.running ? 'running' : 'paused'); draw();
      },
      onReset: function () { loop.stop(); S.running = false; S.t = 0; S.buf = []; btns.set('idle'); draw(); }
    });

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var h = Math.pow(10, S.hExp);
        return {
          actual: P.armDisplacement(h, armL()) / 1e-18, unit: '× 10⁻¹⁸ m', digits: 2,
          note: 'ΔL = hL/2 = (' + U.sci(h, 1) + ' × ' + U.fmt(armL(), 0) + ' m)/2 — with h = 1 × 10⁻²¹ and LIGO’s 4 km arms, 2 × 10⁻¹⁸ m: about 1/420 of a proton radius. The other arm squeezes by the same amount.'
        };
      }
    });
    quiz();
    window.addEventListener('pagehide', function () { if (loop) loop.stop(); });
    window.addEventListener('resize', draw);
    update();
  });

  function armL() {
    var a = ARMS.filter(function (x) { return x.id === S.arm; })[0];
    return a ? a.L : 4000;
  }
  function hNow() {
    return Math.pow(10, S.hExp) * Math.sin(2 * Math.PI * F_VIS * S.t);
  }

  function update() {
    var h = Math.pow(10, S.hExp);
    var L = armL();
    var dL = P.armDisplacement(h, L);
    var noise = Math.pow(10, S.noiseExp);
    var snr = P.snr(h, noise);
    var det = P.isDetectable(h, noise);
    if (G['m-h']) {
      G['m-h'].innerHTML = U.sci(h, 2);
      G['m-l'].innerHTML = U.fmt(L, 0) + ' <span class="unit">m</span>';
      G['m-dl'].innerHTML = U.sci(dL, 2) + ' <span class="unit">m</span>';
      G['m-proton'].innerHTML = U.fmt(P.protonRadii(dL), 0) + ' <span class="unit">proton radii</span>';
      G['m-pd'].innerHTML = U.sci(P.opticalPathDifference(dL), 2) + ' <span class="unit">m</span>';
      G['m-fringe'].innerHTML = U.sci(P.fringeShift(dL, LAM), 2);
      G['m-i'].innerHTML = U.fmt(P.detectorIntensity(dL * Math.sin(2 * Math.PI * F_VIS * S.t), LAM, 1) * 100, 9) + ' <span class="unit">%</span>';
      G['m-noise'].innerHTML = U.sci(noise, 2);
      G['m-snr'].innerHTML = (snr === Infinity ? '∞' : U.fmt(snr, 1)) + ' <span class="unit">· ' + (det ? 'detectable' : 'buried in noise') + '</span>';
    }
    if (G['m-snr']) G['m-snr'].parentElement.className = 'kv ' + (det ? 'hl' : 'warn');
    draw();
  }

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var h0 = Math.pow(10, S.hExp);
    var L = armL();
    var noise = Math.pow(10, S.noiseExp);
    var h = hNow();
    var dL = P.armDisplacement(h0, L);

    /* ---------- Michelson schematic (top view) ---------- */
    var bsx = Math.round(W * 0.44), bsy = Math.round(H * 0.30);
    var armLen = Math.min(W * 0.34, H * 0.26);
    var exagPx = (h / 1e-21) * 3;       // exaggerated mirror wiggle in px (3 px at h = 1e-21)

    // laser
    ctx.fillStyle = C.body;
    ctx.fillRect(24, bsy - 14, 54, 28);
    ctx.fillStyle = '#FFFFFF'; ctx.font = '600 10px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('LASER', 51, bsy);
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = C.soft; ctx.font = '10px ui-monospace, monospace';
    ctx.fillText('1064 nm', 51, bsy + 28);

    // arms (stretched arm coral, squeezed arm blue)
    var dash = S.running ? [9, 6] : [];
    var dashOff = S.running ? -(S.t * 70) % 15 : 0;
    function beam(x1, y1, x2, y2, color, width) {
      ctx.strokeStyle = color; ctx.lineWidth = width;
      ctx.setLineDash(dash); ctx.lineDashOffset = dashOff;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.setLineDash([]); ctx.lineDashOffset = 0;
    }
    // x arm (to the right), mirror pushed out by +exag
    var mx = bsx + armLen + Math.max(-8, Math.min(8, exagPx));
    ctx.strokeStyle = 'rgba(255,107,80,.35)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(bsx, bsy); ctx.lineTo(mx, bsy); ctx.stroke();
    beam(bsx, bsy, mx, bsy, C.ink, 1.8);
    // y arm (upwards), mirror pulled in by -exag
    var my = bsy - armLen + Math.max(-8, Math.min(8, -exagPx));
    ctx.strokeStyle = 'rgba(91,142,239,.35)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(bsx, bsy); ctx.lineTo(bsx, my); ctx.stroke();
    beam(bsx, bsy, bsx, my, C.ink, 1.8);

    // beam splitter (45-degree square)
    ctx.save();
    ctx.translate(bsx, bsy); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = 'rgba(157,217,199,.85)';
    ctx.strokeStyle = C.body; ctx.lineWidth = 1.6;
    ctx.fillRect(-11, -11, 22, 22); ctx.strokeRect(-11, -11, 22, 22);
    ctx.restore();
    ctx.fillStyle = C.soft; ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('beam splitter', bsx + 14, bsy + 26);

    // laser -> BS beam
    beam(78, bsy, bsx - 4, bsy, C.ink, 1.8);

    // mirrors
    function mirror(x, y, label) {
      ctx.fillStyle = C.body;
      ctx.fillRect(x - 4, y - 15, 8, 30);
      ctx.fillStyle = C.soft; ctx.font = '10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, x, y + 30);
    }
    mirror(mx, bsy, 'mirror x');
    mirror(bsx, my - 2, 'mirror y');

    // arm labels with the true numbers
    ctx.fillStyle = C.coralDeep; ctx.font = '10.5px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('arm x: +hL/2 = +' + U.sci(dL, 1) + ' m', (bsx + mx) / 2, bsy + 22);
    ctx.fillStyle = C.blue;
    ctx.fillText('arm y: −hL/2 = −' + U.sci(dL, 1) + ' m', bsx + 46, (bsy + my) / 2 - 8);

    // photodetector below the BS
    var pdy = bsy + Math.min(H * 0.30, armLen * 0.9);
    beam(bsx, bsy + 4, bsx, pdy - 12, C.ink, 1.8);
    ctx.fillStyle = C.body;
    ctx.fillRect(bsx - 26, pdy - 12, 52, 24);
    // exaggerated fringe brightness: responds to the visual mirror offset
    var dLvis = dL * (h / (h0 || 1e-30)) * 1.3e11;
    var Ivis = P.detectorIntensity(dLvis, LAM, 1);
    var r = 9;
    ctx.beginPath(); ctx.arc(bsx, pdy, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgb(' + Math.round(255 - Ivis * 215) + ',' + Math.round(255 - Ivis * 130) + ',' + Math.round(255 - Ivis * 155) + ')';
    ctx.fill();
    ctx.strokeStyle = C.gray; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = C.soft; ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('photodetector', bsx, pdy + 26);
    ctx.fillText('(fringe brightness exaggerated ≈10¹¹×)', bsx, pdy + 39);

    // SNR meter
    var sx = W - 170, sy = H * 0.16;
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('signal vs noise floor', sx, sy - 6);
    var snr = P.snr(h0, noise);
    var det = P.isDetectable(h0, noise);
    var bw = 140;
    ctx.strokeStyle = C.gray; ctx.lineWidth = 1.2;
    ctx.strokeRect(sx, sy, bw, 14);
    // noise portion
    var nn = Math.min(1, noise / (Math.max(h0, noise) * 1.1));
    var hh = Math.min(1, h0 / (Math.max(h0, noise) * 1.1));
    ctx.fillStyle = 'rgba(141,153,173,.55)';
    ctx.fillRect(sx + 1, sy + 1, bw * nn - 2, 12);
    ctx.fillStyle = C.coral;
    ctx.fillRect(sx + 1, sy + 1, bw * hh - 2, 12);
    ctx.fillStyle = det ? C.mint : C.coralDeep; ctx.font = '700 11px ui-monospace, monospace';
    ctx.fillText(det ? 'DETECTABLE · SNR ' + (snr === Infinity ? '∞' : U.fmt(snr, 1)) : 'BURIED · SNR ' + U.fmt(snr, 2), sx, sy + 32);

    // exaggeration notice
    ctx.fillStyle = C.soft; ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('mirror wiggle exaggerated for visibility — true ΔL is in the readouts', 24, H * 0.62 - 26);

    /* ---------- detector output trace ---------- */
    drawTrace();

    if (G['sim-badge']) {
      G['sim-badge'].textContent = 'MODEL — scaled, not a real detector · h = ' + U.sci(h0, 1) +
        ' · ΔL = hL/2 = ' + U.sci(dL, 1) + ' m · fringe shift ' + U.sci(P.fringeShift(dL, LAM), 1) +
        ' · ' + (det ? 'SNR ' + (snr === Infinity ? '∞' : U.fmt(snr, 1)) + ' — detectable' : 'buried in noise');
    }
  }

  function drawTrace() {
    var cv = G['graph-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var pl = 52, pr = 12, pt = 14, pb = 34;
    var yMax = 2.5;   // in units of 1e-21
    var X = function (tt) { return pl + (1 - (S.t - tt) / WIN) * (W - pl - pr); };
    var Y = function (v) { return pt + (1 - (v / yMax + 1) / 2) * (H - pt - pb); };

    ctx.font = '10px ui-monospace, monospace';
    ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
    // horizontal gridlines
    for (var s = -2; s <= 2; s++) {
      ctx.beginPath(); ctx.moveTo(pl, Y(s)); ctx.lineTo(W - pr, Y(s)); ctx.stroke();
    }
    // y tick labels
    ctx.fillStyle = C.soft; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (var s2 = -2; s2 <= 2; s2++) {
      ctx.fillText((s2 > 0 ? '+' : '') + s2, pl - 6, Y(s2));
    }
    ctx.textBaseline = 'alphabetic';
    // axes
    ctx.strokeStyle = C.axis; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(pl, pt); ctx.lineTo(pl, H - pb); ctx.lineTo(W - pr, H - pb); ctx.stroke();
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('detector output — last ' + WIN + ' s (strain × 10⁻²¹, amplified display)', pl + (W - pl - pr) / 2, H - 4);

    var noise = Math.pow(10, S.noiseExp);
    var nY = noise / 1e-21;
    if (nY > 0 && nY < yMax) {
      ctx.strokeStyle = 'rgba(30,158,123,.7)'; ctx.lineWidth = 1.2; ctx.setLineDash([4, 4]);
      [nY, -nY].forEach(function (v) {
        ctx.beginPath(); ctx.moveTo(pl, Y(v)); ctx.lineTo(W - pr, Y(v)); ctx.stroke();
      });
      ctx.setLineDash([]);
      ctx.fillStyle = C.mint; ctx.font = '10px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('noise floor ±' + U.fmt(nY, 2), pl + 6, Y(nY) - 5);
    }

    if (S.buf.length >= 2) {
      // pure signal (dashed blue)
      ctx.strokeStyle = C.blue; ctx.lineWidth = 1.4; ctx.setLineDash([5, 4]);
      ctx.beginPath();
      S.buf.forEach(function (p, i) {
        var px = X(p.t), py = Y(p.sig / 1e-21);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.setLineDash([]);
      // signal + noise (coral)
      ctx.strokeStyle = C.coral; ctx.lineWidth = 1.6;
      ctx.beginPath();
      S.buf.forEach(function (p, i) {
        var px = X(p.t), py = Y(p.s / 1e-21);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
      // legend
      ctx.font = '11px Segoe UI, system-ui, sans-serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = C.blue; ctx.fillRect(pl + 10, pt + 6, 14, 3.5);
      ctx.fillStyle = C.soft; ctx.fillText('injected signal', pl + 30, pt + 8);
      ctx.fillStyle = C.coral; ctx.fillRect(pl + 118, pt + 6, 14, 3.5);
      ctx.fillStyle = C.soft; ctx.fillText('detector output (signal + noise)', pl + 138, pt + 8);
      ctx.textBaseline = 'alphabetic';
    } else {
      ctx.fillStyle = C.gray; ctx.font = '11px Segoe UI, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('press Run to inject a gravitational wave', (pl + W - pr) / 2, (pt + H - pb) / 2);
    }
  }

  function quiz() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Detecting gravitational waves — check your understanding',
      questions: [
        {
          q: 'A strain h = 10⁻²¹ passes a detector with L = 4 km. The change in each arm’s length is about',
          options: ['4 × 10⁻¹⁸ m', '2 × 10⁻¹⁸ m', '2 × 10⁻²¹ m', '1 × 10⁻¹⁵ m'],
          answer: 1,
          explain: 'ΔL = hL/2 = (10⁻²¹ × 4 × 10³ m)/2 = 2 × 10⁻¹⁸ m — about 1/420 of a proton radius. (The differential change between the two arms is twice this, hL.)'
        },
        {
          q: 'Why do LIGO’s arms use Fabry–Pérot cavities?',
          options: ['To make the laser greener', 'To multiply the effective path length so a 10⁻²¹ strain produces a measurable phase change', 'To cool the mirrors', 'To block seismic waves'],
          answer: 1,
          explain: 'A single pass gives about 10⁻¹² of a fringe. Hundreds of reflections stretch the light’s dwell time in each arm, multiplying the phase response by ~300 — one of several tricks that make the impossible measurement routine.'
        },
        {
          q: 'The noise-floor slider in the lab buries the signal. What does that model about real detectors?',
          options: ['That lasers flicker randomly', 'That a signal is only detectable when it rises above the noise floor — the entire meaning of sensitivity', 'That the mirrors melt', 'That gravitational waves stop near noise'],
          answer: 1,
          explain: 'Detector output is always signal + noise. The observation that matters is h comparable to or above the strain noise floor — which is why LIGO’s history is a history of noise reduction.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }
})(window.NERDLYY = window.NERDLYY || {});
