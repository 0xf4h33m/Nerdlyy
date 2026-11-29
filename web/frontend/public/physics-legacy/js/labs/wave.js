(function (N) {
  'use strict';
  var U = N.utils, K = N.labkit;
  var MODE = (window.LAB_CONFIG && window.LAB_CONFIG.mode) || 'string';
  var LAB = { string: 'wave-on-string', longitudinal: 'longitudinal-waves', params: 'wave-parameters' }[MODE];
  var P = N.physics.wave;

  var C = {
    ink: '#172747', body: '#2B3B5C', coral: '#FF6B50', blue: '#5B8DEF',
    mint: '#1E9E7B', gray: '#4A5A75', soft: '#3E4F6D',
    grid: 'rgba(23,39,71,.10)', axis: '#B9C4D6'
  };

  var STR_OX = 86, STR_XMAX = 8;        // string view: metres of string
  var LON_L = 10, LON_N = 120;          // longitudinal chain: metres, particles

  var S = {
    str: { A: 0.05, f: 50, tension: 100, mu: 0.01, t: 0, running: false, r1: 1, r2: 3 },
    lon: { tempC: 20, f: 100, A: 0.001, t: 0, running: false },
    wpa: { A: 0.05, lambda: 0.4, f: 25, t: 0, running: false, x0: 0.5 }
  };
  var G = {}, loop, btns;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result'].forEach(function (id) { G[id] = document.getElementById(id); });
    if (MODE === 'string') initString();
    else if (MODE === 'longitudinal') initLon();
    else initParams();
    K.completeButton(LAB);
    window.addEventListener('pagehide', function () { if (loop) loop.stop(); });
  });

  /* ============================== mode: string ============================== */

  function initString() {
    ['run', 'pause', 'reset', 'm-v', 'm-lam', 'm-T', 'm-ruler', 'm-vfl', 'm-match'].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('A', function (v) { S.str.A = v; drawString(); }, function (v) { return U.fmt(v, 3) + ' m'; });
    K.bindSlider('f', function (v) { S.str.f = v; drawString(); }, function (v) { return U.fmt(v, 0) + ' Hz'; });
    K.bindSlider('tension', function (v) { S.str.tension = v; drawString(); }, function (v) { return U.fmt(v, 0) + ' N'; });
    K.bindSlider('mu', function (v) { S.str.mu = v; drawString(); }, function (v) { return U.fmt(v * 1000, 0) + ' g/m'; });

    loop = K.makeLoop({
      subDt: 1 / 120,
      step: function (dt) { S.str.t += dt; return true; },
      draw: drawString
    });
    btns = K.runButtons({
      onRun: function () { S.str.running = true; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.str.running) { S.str.running = false; loop.stop(); }
        else { S.str.running = true; loop.start(); }
        btns.set(S.str.running ? 'running' : 'paused'); drawString();
      },
      onReset: function () { loop.stop(); S.str.running = false; S.str.t = 0; btns.set('idle'); drawString(); }
    });
    btns.set('idle');

    bindRulerDrag();

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var s = S.str;
        return {
          actual: P.stringSpeed(s.tension, s.mu), unit: 'm/s', digits: 1,
          note: 'v = \u221a(T/\u03bc) = \u221a(' + U.fmt(s.tension, 0) + ' N \u00f7 ' + U.fmt(s.mu, 3) +
            ' kg/m) \u2014 the speed the string allows. Then \u03bb = v/f = ' + U.fmt(P.lambdaFromVF(P.stringSpeed(s.tension, s.mu), s.f), 2) +
            ' m, which the ruler should confirm crest to crest.'
        };
      }
    });
    quizString();
    window.addEventListener('resize', drawString);
    drawString();
  }

  function strXScale(w) { return (w - STR_OX - 46) / STR_XMAX; }

  function drawString() {
    var s = S.str;
    var v = P.stringSpeed(s.tension, s.mu);
    var lam = P.lambdaFromVF(v, s.f);
    var T = P.periodFromF(s.f);
    var k = P.waveNumber(lam), w = P.angularFrequency(s.f);
    var measured = Math.abs(s.r2 - s.r1);
    var vFromRuler = measured * s.f;
    var match = Math.abs(measured - lam) <= Math.max(0.06, 0.04 * lam);

    if (G['m-v']) {
      G['m-v'].innerHTML = U.fmt(v, 1) + ' <span class="unit">m/s</span>';
      G['m-lam'].innerHTML = U.fmt(lam, 2) + ' <span class="unit">m</span>';
      G['m-T'].innerHTML = U.fmt(T, 4) + ' <span class="unit">s</span>';
      G['m-ruler'].innerHTML = U.fmt(measured, 2) + ' <span class="unit">m</span>';
      G['m-vfl'].innerHTML = U.fmt(vFromRuler, 1) + ' <span class="unit">m/s</span>';
      G['m-match'].innerHTML = match ? 'matches \u03bb' : 'off by ' + U.fmt(Math.abs(measured - lam) / Math.max(lam, 1e-9) * 100, 0) + '%';
      G['m-match'].parentElement.className = 'kv' + (match ? ' ok' : ' warn');
    }

    var cv = G['sim-canvas'];
    if (cv) {
      var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
      ctx.clearRect(0, 0, W, H);
      var xScale = strXScale(W);
      var midY = H * 0.40;
      var yScale = (H * 0.30) / 0.12;                 // slider A \u2264 0.12 m

      // metre grid + labels
      ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'center';
      for (var xm = 0; xm <= STR_XMAX; xm++) {
        var gx = STR_OX + xm * xScale;
        ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(gx, midY - H * 0.32); ctx.lineTo(gx, midY + H * 0.32); ctx.stroke();
        ctx.fillStyle = C.gray;
        ctx.fillText(xm + ' m', gx, midY + H * 0.32 + 14);
      }
      // equilibrium line
      ctx.strokeStyle = 'rgba(91,107,132,.4)'; ctx.setLineDash([4, 5]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(STR_OX, midY); ctx.lineTo(STR_OX + STR_XMAX * xScale, midY); ctx.stroke();
      ctx.setLineDash([]);

      // driver (left end) oscillates with y(0, t)
      var drvY = midY + P.y(s.A, k, w, 0, s.t) * yScale;
      ctx.fillStyle = C.body; ctx.strokeStyle = C.coral; ctx.lineWidth = 2;
      ctx.fillRect(STR_OX - 48, midY - 46, 26, 92);
      ctx.strokeRect(STR_OX - 48, midY - 46, 26, 92);
      ctx.strokeStyle = C.gray; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(STR_OX - 22, midY - 42); ctx.lineTo(STR_OX - 22, midY + 42); ctx.stroke();
      ctx.fillStyle = C.coral;
      ctx.beginPath(); ctx.arc(STR_OX - 22, drvY, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.soft; ctx.font = '600 10.5px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText('driver', STR_OX - 35, midY + 64);
      ctx.fillText(U.fmt(s.f, 0) + ' Hz', STR_OX - 35, midY + 77);

      // absorbing end (right) — keeps the wave purely traveling
      var endX = STR_OX + STR_XMAX * xScale;
      ctx.fillStyle = '#E7E1D5'; ctx.strokeStyle = C.gray; ctx.lineWidth = 1.6;
      ctx.fillRect(endX, midY - 30, 16, 60);
      ctx.strokeRect(endX, midY - 30, 16, 60);
      ctx.fillStyle = C.soft; ctx.font = '10px ui-monospace, monospace';
      ctx.fillText('absorber', endX + 8, midY + 46);

      // the string
      ctx.strokeStyle = C.ink; ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (var i = 0; i <= 240; i++) {
        var x = STR_XMAX * i / 240;
        var yv = midY + P.y(s.A, k, w, x, s.t) * yScale;
        if (i === 0) ctx.moveTo(STR_OX + x * xScale, yv); else ctx.lineTo(STR_OX + x * xScale, yv);
      }
      ctx.stroke();

      // crest markers — neighbouring crests are exactly \u03bb apart
      if (k > 0) {
        var phase0 = Math.PI / 2 + w * s.t;
        var nMin = Math.ceil((0.05 * k - phase0) / (2 * Math.PI));
        for (var n2 = nMin; n2 < nMin + 80; n2++) {
          var xc = (phase0 + 2 * Math.PI * n2) / k;
          if (xc > STR_XMAX - 0.05) break;
          if (xc < 0.05) continue;
          ctx.fillStyle = C.coral;
          ctx.beginPath(); ctx.arc(STR_OX + xc * xScale, midY + s.A * yScale, 3.4, 0, Math.PI * 2); ctx.fill();
        }
      }

      // wavelength ruler (draggable grips)
      var ry = H - 44;
      ctx.strokeStyle = '#D5DCE8'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(STR_OX, ry); ctx.lineTo(endX, ry); ctx.stroke();
      var r1px = STR_OX + s.r1 * xScale, r2px = STR_OX + s.r2 * xScale;
      ctx.strokeStyle = C.coral; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(r1px, ry); ctx.lineTo(r2px, ry); ctx.stroke();
      [r1px, r2px].forEach(function (px) {
        ctx.beginPath(); ctx.moveTo(px, ry - 6); ctx.lineTo(px, ry + 6); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(px, ry, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(px - 3.5, ry); ctx.lineTo(px + 3.5, ry); ctx.moveTo(px, ry - 3.5); ctx.lineTo(px, ry + 3.5); ctx.stroke();
      });
      ctx.fillStyle = C.ink; ctx.font = '600 11px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText('\u03bb ruler: ' + U.fmt(measured, 2) + ' m', (r1px + r2px) / 2, ry - 14);
      ctx.fillStyle = C.gray; ctx.font = '10px ui-monospace, monospace';
      ctx.fillText('drag the two grips onto neighbouring crests', (r1px + r2px) / 2, ry + 26);
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = 'v = \u221a(T/\u03bc) = ' + U.fmt(v, 1) + ' m/s \u00b7 \u03bb = v/f = ' +
        U.fmt(lam, 2) + ' m \u00b7 f = ' + U.fmt(s.f, 0) + ' Hz' + (s.running ? ' \u00b7 running' : ' \u00b7 paused');
    }
  }

  function bindRulerDrag() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    cv.style.touchAction = 'none';
    var which = 0;
    cv.addEventListener('pointerdown', function (e) {
      var rect = cv.getBoundingClientRect();
      var px = e.clientX - rect.left, py = e.clientY - rect.top;
      var xScale = strXScale(rect.width || 800);
      var ry = rect.height - 44;
      var r1px = STR_OX + S.str.r1 * xScale, r2px = STR_OX + S.str.r2 * xScale;
      if (Math.hypot(px - r1px, py - ry) < 20) which = 1;
      else if (Math.hypot(px - r2px, py - ry) < 20) which = 2;
      if (which) { cv.setPointerCapture(e.pointerId); e.preventDefault(); }
    });
    cv.addEventListener('pointermove', function (e) {
      if (!which) return;
      var rect = cv.getBoundingClientRect();
      var xScale = strXScale(rect.width || 800);
      var wx = U.clamp((e.clientX - rect.left - STR_OX) / xScale, 0, STR_XMAX);
      if (which === 1) S.str.r1 = wx; else S.str.r2 = wx;
      drawString();
    });
    function up() { which = 0; }
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
  }

  function quizString() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Wave on a string \u2014 check your understanding',
      questions: [
        {
          q: 'A string with T = 100 N and \u03bc = 0.01 kg/m carries a 50 Hz wave. The wavelength is',
          options: ['0.5 m', '2 m', '5 m', '100 m'],
          answer: 1,
          explain: 'v = \u221a(100/0.01) = 100 m/s, then \u03bb = v/f = 100/50 = 2 m \u2014 the default settings of this lab.'
        },
        {
          q: 'Quadrupling the tension (same string, same frequency) changes the wave speed by a factor of',
          options: ['2', '4', '\u00bd', '16'],
          answer: 0,
          explain: 'v = \u221a(T/\u03bc) grows as the square root of tension: four times the tension doubles the speed (and so doubles \u03bb at fixed f).'
        },
        {
          q: 'The frequency of the traveling wave is set by',
          options: ['the string tension', 'the linear density \u03bc', 'the source driving the string', 'the amplitude'],
          answer: 2,
          explain: 'The medium (tension and density) fixes the SPEED; the driver fixes the FREQUENCY; the wavelength then follows from \u03bb = v/f.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }

  /* =========================== mode: longitudinal =========================== */

  function initLon() {
    ['run', 'pause', 'reset', 'graph-p', 'm-v', 'm-lam', 'm-T', 'm-dp', 'm-count'].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('temp', function (v) { S.lon.tempC = v; drawLon(); }, function (v) { return U.fmt(v, 0) + ' \u00b0C'; });
    K.bindSlider('f', function (v) { S.lon.f = v; drawLon(); }, function (v) { return U.fmt(v, 0) + ' Hz'; });
    K.bindSlider('A', function (v) { S.lon.A = v / 1000; drawLon(); }, function (v) { return U.fmt(v, 1) + ' mm'; });

    loop = K.makeLoop({
      subDt: 1 / 120,
      step: function (dt) { S.lon.t += dt; return true; },
      draw: drawLon
    });
    btns = K.runButtons({
      onRun: function () { S.lon.running = true; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.lon.running) { S.lon.running = false; loop.stop(); }
        else { S.lon.running = true; loop.start(); }
        btns.set(S.lon.running ? 'running' : 'paused'); drawLon();
      },
      onReset: function () { loop.stop(); S.lon.running = false; S.lon.t = 0; btns.set('idle'); drawLon(); }
    });
    btns.set('idle');

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var s = S.lon;
        var v = P.soundSpeed(s.tempC);
        return {
          actual: P.lambdaFromVF(v, s.f), unit: 'm', digits: 2,
          note: '\u03bb = v/f with v = 331 + 0.6 \u00d7 ' + U.fmt(s.tempC, 0) + ' \u00b0C = ' + U.fmt(v, 0) +
            ' m/s and f = ' + U.fmt(s.f, 0) + ' Hz \u2014 count the compressions along the chain to check it.'
        };
      }
    });
    quizLon();
    window.addEventListener('resize', drawLon);
    drawLon();
  }

  function drawLon() {
    var s = S.lon;
    var v = P.soundSpeed(s.tempC);
    var lam = P.lambdaFromVF(v, s.f);
    var T = P.periodFromF(s.f);
    var k = P.waveNumber(lam), w = P.angularFrequency(s.f);
    var dpMax = P.pressureAmplitude(s.A, k);

    if (G['m-v']) {
      G['m-v'].innerHTML = U.fmt(v, 0) + ' <span class="unit">m/s</span>';
      G['m-lam'].innerHTML = U.fmt(lam, 2) + ' <span class="unit">m</span>';
      G['m-T'].innerHTML = U.fmt(T, 4) + ' <span class="unit">s</span>';
      G['m-dp'].innerHTML = U.fmt(dpMax, 0) + ' <span class="unit">Pa</span>';
      G['m-count'].innerHTML = LON_N + ' <span class="unit">particles</span>';
    }

    var cv = G['sim-canvas'];
    if (cv) {
      var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
      ctx.clearRect(0, 0, W, H);
      var ox = 74, xScale = (W - ox - 30) / LON_L;
      var midY = H * 0.52;
      // drawn displacement exaggeration: at A = 4 mm the swing is 12% of \u03bb
      var dispScale = 0.12 * lam * xScale / 0.004;

      // metre gridlines
      ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'center';
      for (var xm = 0; xm <= LON_L; xm++) {
        var gx = ox + xm * xScale;
        ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(gx, midY - 56); ctx.lineTo(gx, midY + 56); ctx.stroke();
        ctx.fillStyle = C.gray;
        ctx.fillText(xm + ' m', gx, midY + 74);
      }

      // speaker cone follows the first particle
      var cone = s.A * Math.sin(-w * s.t) * dispScale;
      ctx.fillStyle = C.body; ctx.strokeStyle = C.coral; ctx.lineWidth = 2;
      ctx.fillRect(ox - 52, midY - 24, 22, 48);
      ctx.strokeRect(ox - 52, midY - 24, 22, 48);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(ox - 30, midY - 15); ctx.lineTo(ox - 30, midY + 15);
      ctx.lineTo(ox - 8 + cone, midY + 6); ctx.lineTo(ox - 8 + cone, midY - 6);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = C.soft; ctx.font = '600 10px ui-monospace, monospace';
      ctx.fillText('speaker', ox - 41, midY + 42);
      ctx.fillText(U.fmt(s.f, 0) + ' Hz', ox - 41, midY + 55);

      // particle chain: displacement ALONG the propagation direction
      var pts = P.chain(LON_N, LON_L / (LON_N - 1), s.A, k, w, s.t);
      pts.forEach(function (p) {
        var px = ox + p.x0 * xScale + (p.x - p.x0) * dispScale;
        var grad = Math.cos(k * p.x0 - w * s.t);     // sign of \u2202s/\u2202x
        ctx.fillStyle = grad < -0.55 ? C.coral : grad > 0.55 ? C.blue : C.body;
        ctx.beginPath(); ctx.arc(px, midY, 2.3, 0, Math.PI * 2); ctx.fill();
      });

      // C / R labels along the chain (compression / rarefaction centres)
      if (k > 0) {
        var nMin = Math.floor((-w * s.t) / (2 * Math.PI)) - 1;
        for (var n2 = nMin; n2 < nMin + 60; n2++) {
          var xR = (w * s.t + 2 * Math.PI * n2) / k;             // \u0394p minimum
          var xC = (Math.PI + w * s.t + 2 * Math.PI * n2) / k;   // \u0394p maximum
          if (xR > 0.2 && xR < LON_L - 0.2) {
            ctx.fillStyle = C.blue; ctx.font = '700 12px ui-monospace, monospace'; ctx.textAlign = 'center';
            ctx.fillText('R', ox + xR * xScale, midY - 64);
          }
          if (xC > 0.2 && xC < LON_L - 0.2) {
            ctx.fillStyle = C.coral; ctx.font = '700 12px ui-monospace, monospace'; ctx.textAlign = 'center';
            ctx.fillText('C', ox + xC * xScale, midY - 64);
          }
        }
        ctx.fillStyle = C.gray; ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'left';
        ctx.fillText('C = compression (coral) \u00b7 R = rarefaction (blue) \u00b7 displacement exaggerated \u00d7' + U.fmt(dispScale / xScale, 0), ox, H - 12);
      }
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = 'v = ' + U.fmt(v, 0) + ' m/s \u00b7 \u03bb = ' + U.fmt(lam, 2) +
        ' m \u00b7 f = ' + U.fmt(s.f, 0) + ' Hz' + (s.running ? ' \u00b7 running' : ' \u00b7 paused');
    }

    // pressure \u2013 distance graph
    if (G['graph-p'] && k > 0) {
      var pp = [];
      for (var i = 0; i <= 200; i++) {
        var x = LON_L * i / 200;
        pp.push({ x: x, y: P.pressureExcess(s.A, k, w, x, s.t) });
      }
      var marks = [];
      var nMin2 = Math.floor((-w * s.t) / (2 * Math.PI)) - 1;
      for (var n3 = nMin2; n3 < nMin2 + 60; n3++) {
        var xR2 = (w * s.t + 2 * Math.PI * n3) / k;
        var xC2 = (Math.PI + w * s.t + 2 * Math.PI * n3) / k;
        if (xR2 > 0.15 && xR2 < LON_L - 0.15) marks.push({ x: xR2, y: -dpMax * 0.9, color: C.blue, label: 'R' });
        if (xC2 > 0.15 && xC2 < LON_L - 0.15) marks.push({ x: xC2, y: dpMax * 0.9, color: C.coral, label: 'C' });
      }
      bp(G['graph-p']).draw({
        xMin: 0, xMax: LON_L, yMin: -dpMax * 1.25, yMax: dpMax * 1.25,
        xTick: 1, yTick: dpMax / 2,
        xLabel: 'distance x (m)', yLabel: 'excess pressure \u0394p (Pa)',
        series: [{ pts: pp, color: C.coral, width: 2, label: '\u0394p(x) at t = ' + U.fmt(s.t, 2) + ' s' }],
        markers: marks
      });
    }
  }

  function quizLon() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Longitudinal waves & sound \u2014 check your understanding',
      questions: [
        {
          q: 'The speed of sound in air at 20 \u00b0C is about',
          options: ['313 m/s', '331 m/s', '343 m/s', '400 m/s'],
          answer: 2,
          explain: 'v \u2248 331 + 0.6 \u00d7 20 = 331 + 12 = 343 m/s. Warmer air carries sound faster because the molecules move faster.'
        },
        {
          q: 'In a compression, the air pressure is',
          options: ['above the equilibrium value', 'below the equilibrium value', 'exactly unchanged', 'zero'],
          answer: 0,
          explain: 'Particles crowd together (\u2202s/\u2202x < 0), so \u0394p = \u2212B\u2202s/\u2202x is positive \u2014 the peaks of the pressure graph sit exactly over the coral C zones.'
        },
        {
          q: 'Sound in air is a',
          options: ['transverse wave', 'longitudinal wave', 'standing wave only', 'electromagnetic wave'],
          answer: 1,
          explain: 'Air molecules oscillate ALONG the propagation direction (the chain in this lab), unlike the string wave whose displacement is perpendicular.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }

  /* =============================== mode: params =============================== */

  function initParams() {
    ['run', 'pause', 'reset', 'graph-snap', 'graph-hist', 'm-v', 'm-T', 'm-k', 'm-w', 'm-x0'].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('A', function (v) { S.wpa.A = v; drawParams(); }, function (v) { return U.fmt(v, 3) + ' m'; });
    K.bindSlider('lambda', function (v) { S.wpa.lambda = v; drawParams(); }, function (v) { return U.fmt(v, 2) + ' m'; });
    K.bindSlider('f', function (v) { S.wpa.f = v; drawParams(); }, function (v) { return U.fmt(v, 0) + ' Hz'; });

    loop = K.makeLoop({
      subDt: 1 / 120,
      step: function (dt) { S.wpa.t += dt; return true; },
      draw: drawParams
    });
    btns = K.runButtons({
      onRun: function () { S.wpa.running = true; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.wpa.running) { S.wpa.running = false; loop.stop(); }
        else { S.wpa.running = true; loop.start(); }
        btns.set(S.wpa.running ? 'running' : 'paused'); drawParams();
      },
      onReset: function () { loop.stop(); S.wpa.running = false; S.wpa.t = 0; btns.set('idle'); drawParams(); }
    });
    btns.set('idle');

    bindSnapProbe();

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var s = S.wpa;
        return {
          actual: P.speedFromFL(s.f, s.lambda), unit: 'm/s', digits: 1,
          note: 'v = f\u03bb = ' + U.fmt(s.f, 0) + ' Hz \u00d7 ' + U.fmt(s.lambda, 2) +
            ' m \u2014 the same number you get by reading \u03bb off the snapshot and T off the history, then dividing \u03bb/T.'
        };
      }
    });
    quizParams();
    window.addEventListener('resize', drawParams);
    drawParams();
  }

  function drawParams() {
    var s = S.wpa;
    var k = P.waveNumber(s.lambda), w = P.angularFrequency(s.f);
    var v = P.speedFromFL(s.f, s.lambda), T = P.periodFromF(s.f);

    if (G['m-v']) {
      G['m-v'].innerHTML = U.fmt(v, 1) + ' <span class="unit">m/s</span>';
      G['m-T'].innerHTML = U.fmt(T, 4) + ' <span class="unit">s</span>';
      G['m-k'].innerHTML = U.fmt(k, 2) + ' <span class="unit">rad/m</span>';
      G['m-w'].innerHTML = U.fmt(w, 1) + ' <span class="unit">rad/s</span>';
      G['m-x0'].innerHTML = U.fmt(s.x0, 2) + ' <span class="unit">m</span>';
    }

    if (G['graph-snap']) bp(G['graph-snap']).draw({
      xMin: 0, xMax: 2, yMin: -s.A * 1.3, yMax: s.A * 1.3,
      xTick: 0.25, yTick: s.A / 2,
      xLabel: 'distance x (m) \u2014 snapshot at t = ' + U.fmt(s.t, 2) + ' s', yLabel: 'y (m)',
      series: [{ pts: P.snapshot(s.A, k, w, s.t, 0, 2, 160), color: C.coral, width: 2.2, label: 'y(x) snapshot' }],
      vlines: [{ x: s.x0, color: C.blue, label: 'probe' }],
      markers: [{ x: s.x0, y: P.y(s.A, k, w, s.x0, s.t), color: C.blue }]
    });
    if (G['graph-hist']) {
      var hStart = Math.max(0, s.t - 3 * T);
      var span = Math.max(s.t - hStart, 1e-6);
      var hpts = P.history(s.A, k, w, s.x0, s.t, span, 160).map(function (p) { return { x: p.t, y: p.y }; });
      bp(G['graph-hist']).draw({
        xMin: hStart, xMax: Math.max(s.t, hStart + 3 * T),
        yMin: -s.A * 1.3, yMax: s.A * 1.3,
        xTick: T, yTick: s.A / 2,
        xLabel: 'time t (s) \u2014 history at the probe', yLabel: 'y (m)',
        series: [{ pts: hpts, color: C.blue, width: 2.2, label: 'y(t) at x = ' + U.fmt(s.x0, 2) + ' m' }],
        vlines: [{ x: s.t, color: 'rgba(23,39,71,.3)', label: 'now' }]
      });
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = 'v = f\u03bb = ' + U.fmt(v, 1) + ' m/s \u00b7 T = ' + U.fmt(T, 3) +
        ' s \u00b7 probe at x = ' + U.fmt(s.x0, 2) + ' m' + (s.running ? ' \u00b7 running' : ' \u00b7 paused');
    }
  }

  function bindSnapProbe() {
    var cv = G['graph-snap'];
    if (!cv) return;
    cv.style.touchAction = 'none';
    var drag = false;
    var pad = { l: 54, r: 16 };
    cv.addEventListener('pointerdown', function (e) {
      var rect = cv.getBoundingClientRect();
      var px = e.clientX - rect.left;
      var pw = (rect.width || 700) - pad.l - pad.r;
      var probePx = pad.l + (S.wpa.x0 / 2) * pw;
      if (Math.abs(px - probePx) < 18) {
        drag = true;
        cv.setPointerCapture(e.pointerId);
        e.preventDefault();
      }
    });
    cv.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var rect = cv.getBoundingClientRect();
      var pw = (rect.width || 700) - pad.l - pad.r;
      S.wpa.x0 = U.clamp((e.clientX - rect.left - pad.l) / pw * 2, 0, 2);
      drawParams();
    });
    function up() { drag = false; }
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
  }

  function quizParams() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Wave parameters \u2014 check your understanding',
      questions: [
        {
          q: 'A wave has \u03bb = 0.4 m and f = 25 Hz. Its speed is',
          options: ['4 m/s', '10 m/s', '0.016 m/s', '62.5 m/s'],
          answer: 1,
          explain: 'v = f\u03bb = 25 \u00d7 0.4 = 10 m/s \u2014 the default settings of this workbench.'
        },
        {
          q: 'Reading a SNAPSHOT graph y(x) of a wave directly gives you',
          options: ['the period and frequency', 'the wavelength and amplitude', 'the wave speed', 'the angular frequency'],
          answer: 1,
          explain: 'A snapshot freezes time, so it shows the shape in space: crest-to-crest distance is \u03bb and crest height is A. The period lives on the history graph.'
        },
        {
          q: 'For \u03bb = 0.4 m the wave number k = 2\u03c0/\u03bb is',
          options: ['5\u03c0 rad/m \u2248 15.71 rad/m', '2.5\u03c0 rad/m \u2248 7.85 rad/m', '0.4\u03c0 rad/m', '10\u03c0 rad/m'],
          answer: 0,
          explain: 'k = 2\u03c0/0.4 = 5\u03c0 rad/m \u2248 15.71 rad/m \u2014 the phase gain per metre of travel.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }

  /* ============================ shared rendering ============================ */

  /**
   * Bipolar line plot (the shared Graph engine clamps y \u2265 0, so signed
   * data like y(x), y(t) and \u0394p is drawn here with its own zero axis).
   * cfg = {xMin, xMax, yMin, yMax, xTick, yTick, xLabel, yLabel,
   *        series:[{pts, color, width, dashed, label}],
   *        vlines:[{x, color, label}], markers:[{x, y, color, label}]}
   */
  function bp(canvas) {
    var pad = { l: 54, r: 16, t: 18, b: 40 };
    function draw(cfg) {
      if (!canvas) return;
      var F = U.fitCanvas(canvas), ctx = F.ctx, W = F.w, H = F.h;
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
      var pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
      var x0 = cfg.xMin, x1 = cfg.xMax, y0 = cfg.yMin, y1 = cfg.yMax;
      if (!(x1 > x0)) x1 = x0 + 1;
      if (!(y1 > y0)) y1 = y0 + 1;
      function X(x) { return pad.l + (x - x0) / (x1 - x0) * pw; }
      function Y(y) { return pad.t + (y1 - y) / (y1 - y0) * ph; }
      ctx.font = '10px ui-monospace, monospace';
      if (cfg.xTick > 0) {
        ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = C.gray;
        for (var i = Math.ceil(x0 / cfg.xTick - 1e-9); i <= Math.floor(x1 / cfg.xTick + 1e-9); i++) {
          var v = i * cfg.xTick, px = X(v);
          if (px < pad.l - 1 || px > W - pad.r + 1) continue;
          ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(px, pad.t); ctx.lineTo(px, pad.t + ph); ctx.stroke();
          ctx.fillText(tk(v), px, pad.t + ph + 6);
        }
      }
      if (cfg.yTick > 0) {
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        for (var j = Math.ceil(y0 / cfg.yTick - 1e-9); j <= Math.floor(y1 / cfg.yTick + 1e-9); j++) {
          var vy = j * cfg.yTick, py = Y(vy);
          if (py < pad.t - 1 || py > pad.t + ph + 1) continue;
          ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(pad.l, py); ctx.lineTo(pad.l + pw, py); ctx.stroke();
          ctx.fillStyle = C.gray;
          ctx.fillText(tk(vy), pad.l - 6, py);
        }
      }
      ctx.strokeStyle = C.axis; ctx.lineWidth = 1.4;
      if (y0 < 0 && y1 > 0) { ctx.beginPath(); ctx.moveTo(pad.l, Y(0)); ctx.lineTo(pad.l + pw, Y(0)); ctx.stroke(); }
      if (x0 < 0 && x1 > 0) { ctx.beginPath(); ctx.moveTo(X(0), pad.t); ctx.lineTo(X(0), pad.t + ph); ctx.stroke(); }
      ctx.fillStyle = C.soft; ctx.font = '600 11px Segoe UI, system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      if (cfg.xLabel) ctx.fillText(cfg.xLabel, pad.l + pw / 2, H - 3);
      if (cfg.yLabel) {
        ctx.save();
        ctx.translate(12, pad.t + ph / 2); ctx.rotate(-Math.PI / 2);
        ctx.textBaseline = 'top'; ctx.fillText(cfg.yLabel, 0, 0);
        ctx.restore();
      }
      (cfg.vlines || []).forEach(function (v) {
        var px = X(v.x);
        ctx.strokeStyle = v.color || 'rgba(23,39,71,.35)'; ctx.lineWidth = 1.2; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(px, pad.t); ctx.lineTo(px, pad.t + ph); ctx.stroke();
        ctx.setLineDash([]);
        if (v.label) {
          ctx.fillStyle = v.color || C.soft; ctx.font = '10px ui-monospace, monospace';
          ctx.textAlign = 'left'; ctx.textBaseline = 'top';
          ctx.fillText(v.label, Math.min(px + 4, W - 70), pad.t + 2);
        }
      });
      (cfg.series || []).forEach(function (sr) {
        if (!sr.pts || !sr.pts.length) return;
        ctx.strokeStyle = sr.color || C.coral; ctx.lineWidth = sr.width || 2;
        if (sr.dashed) ctx.setLineDash([5, 4]);
        ctx.beginPath();
        sr.pts.forEach(function (p, i2) {
          var px = X(p.x), py = Y(U.clamp(p.y, y0, y1));
          if (i2 === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.setLineDash([]);
      });
      (cfg.markers || []).forEach(function (m) {
        var px = X(m.x), py = Y(U.clamp(m.y, y0, y1));
        if (m.label && !m.color) {
          ctx.fillStyle = C.soft; ctx.font = '700 11px ui-monospace, monospace';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(m.label, px, py);
          return;
        }
        ctx.fillStyle = m.color || C.ink;
        ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke();
        if (m.label) {
          ctx.fillStyle = m.color || C.ink; ctx.font = '700 11px ui-monospace, monospace';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(m.label, px, py - 12);
        }
      });
      var leg = (cfg.series || []).filter(function (sr) { return sr.label; });
      if (leg.length) {
        ctx.font = '10.5px Segoe UI, system-ui, sans-serif';
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        var lx = pad.l + 10, ly = pad.t + 10;
        leg.forEach(function (sr) {
          ctx.strokeStyle = sr.color || C.coral; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(lx, ly - 2); ctx.lineTo(lx + 14, ly - 2); ctx.stroke();
          ctx.fillStyle = C.soft; ctx.fillText(sr.label, lx + 20, ly - 2);
          ly += 15;
        });
      }
    }
    return { draw: draw };
  }

  function tk(v) {
    var a = Math.abs(v);
    var s = a >= 100 ? v.toFixed(0) : a >= 10 ? v.toFixed(1) : a >= 1 ? v.toFixed(2) : v.toFixed(3);
    if (parseFloat(s) === 0) s = '0';
    return s.replace('-', '\u2212');
  }
})(window.NERDLYY = window.NERDLYY || {});
