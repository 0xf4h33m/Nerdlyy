/* Nerdlyy — Reference Frames Lab app: two-frame simulator.
   Top panel = GROUND frame, bottom panel = TRAIN frame, both drawn from the
   same events. Ball mode shows Galilean addition u = u'+v agreeing between
   panels; light mode shows the SAME c in both frames, where Galilean
   addition would demand c+v. Physics is pure in js/physics/reference-frames.js. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.referenceFrames, K = N.labkit;
  var LAB = 'reference-frames';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var C = P.C;
  var CLR = {
    ink: '#172747', soft: '#3E4F6D', gray: '#4A5A75', track: '#E7E1D5',
    coral: '#FF6B50', coralDeep: '#D94F38', blue: '#8DB5F4', blueDeep: '#5B8DEF',
    mint: '#3FA98B', panelLine: 'rgba(23,39,71,.14)'
  };

  var S = { mode: 'ball', v: 20, u: 5, t: 0, running: false };
  var G = {}, loop, btns, modeBtns = [];

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'mode-row', 'mode-val', 'v', 'v-val', 'v-name', 'u', 'u-val', 'u-name',
     'run', 'pause', 'reset', 'm-train', 'm-gal', 'm-ein', 'm-err',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (G['mode-row']) {
      modeBtns = Array.prototype.slice.call(G['mode-row'].querySelectorAll('button'));
      modeBtns.forEach(function (b) {
        b.addEventListener('click', function () {
          S.mode = b.getAttribute('data-mode') === 'light' ? 'light' : 'ball';
          setModeButtons();
          applyModeToSliders();
          resetSim();
          update();
        });
      });
    }

    bindSliderSafe('v');
    bindSliderSafe('u');

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        S.t += dt;
        /* auto-restart once the projectile/pulse leaves the stage */
        if (spanDone()) S.t = 0;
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
      onReset: function () { resetSim(); btns.set('idle'); draw(); }
    });

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var actual = (S.mode === 'ball')
          ? P.galileanToGround(S.u, S.v)
          : P.einsteinToGround(C, S.v * C);
        var note = (S.mode === 'ball')
          ? 'Galileo: u = u\u2032 + v = ' + U.fmt(S.u, 0) + ' + ' + U.fmt(S.v, 0) + ' = ' + U.fmt(actual, 1) +
            ' m/s. Einstein\u2019s rule gives the same to 15 significant figures at these speeds \u2014 check the error readout.'
          : 'Light never adds: u = (c + v)/(1 + v/c) = c exactly, whatever v is. Switch to ball mode for a speed that Galileo can handle.';
        return { actual: actual, unit: S.mode === 'ball' ? 'm/s' : 'm/s', digits: S.mode === 'ball' ? 1 : 0, note: note };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Reference frames — check your understanding',
        questions: [
          {
            q: 'A train rolls at 20 m/s. A rider throws a ball forward at 5 m/s relative to the train. The ground observer measures the ball at',
            options: ['5 m/s', '20 m/s', '25 m/s', '15 m/s'],
            answer: 2,
            explain: 'Galilean addition: u = u\u2032 + v = 5 + 20 = 25 m/s. Einstein\u2019s rule agrees to one part in 10\u00b9\u2076 at these speeds, so the ground truly measures 25 m/s (to any measurable precision).'
          },
          {
            q: 'The same train now travels at 0.5c and switches on its headlight. The speed of the light beam as measured from the ground is',
            options: ['0.5c', 'exactly c', '1.5c', 'between 0.5c and c'],
            answer: 1,
            explain: 'Postulate 2: light travels at c in every inertial frame. The Galilean answer 1.5c is precisely the prediction the lab marks as wrong \u2014 it is what has to be sacrificed, not the postulate.'
          },
          {
            q: 'In the train panel of the light-pulse mode, the pulse also moves at exactly the displayed speed c. Why is this not a contradiction with the ground panel?',
            options: [
              'The animation is fake and simply draws the same speed twice',
              'Each panel is an equally valid inertial frame measuring the same light, and light measures c in every inertial frame',
              'The train panel secretly uses a different slowed-light factor',
              'Light only moves at c in the frame of its source'
            ],
            answer: 1,
            explain: 'Both panels draw the one physical beam using the coordinates of a different inertial frame. Postulate 2 says every inertial frame measures c for light in vacuum \u2014 so drawing c in both panels is the honest depiction, not a trick.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); });
    window.addEventListener('resize', draw);
    applyModeToSliders();
    if (!REDUCED) { S.running = true; loop.start(); btns.set('running'); }
    update();
  });

  /* ---------- slider plumbing (ranges depend on mode) ---------- */
  function bindSliderSafe(id) {
    var sl = G[id];
    if (!sl) return;
    var lab = G[id + '-val'];
    function h() {
      var v = parseFloat(sl.value);
      if (id === 'v') S.v = v; else S.u = v;
      if (lab) lab.innerHTML = labelFor(id, v);
      resetSim();
      update();
    }
    sl.addEventListener('input', h);
    h();
  }
  function labelFor(id, v) {
    if (S.mode === 'light' && id === 'v') return U.fmt(v, 2) + ' c';
    if (id === 'v') return U.fmt(v, 0) + ' m/s';
    return U.fmt(v, 0) + ' m/s';
  }
  function applyModeToSliders() {
    var sl = G['v'];
    if (!sl) return;
    if (S.mode === 'light') {
      sl.min = '0'; sl.max = '0.9'; sl.step = '0.05';
      sl.value = '0.5';
      S.v = 0.5;
    } else {
      sl.min = '0'; sl.max = '30'; sl.step = '1';
      sl.value = '20';
      S.v = 20;
    }
    if (G['v-name']) G['v-name'].textContent = S.mode === 'light' ? 'Train speed v (fraction of c)' : 'Train speed v';
    if (G['v-val']) G['v-val'].innerHTML = labelFor('v', S.v);
    var ul = G['u'];
    if (ul) {
      var on = S.mode !== 'ball';
      ul.disabled = on;
      if (G['u-name']) G['u-name'].innerHTML = on ? 'Ball speed u\u2032 (ball mode only)' : 'Ball speed (train frame) u\u2032';
    }
    if (G['mode-val']) G['mode-val'].textContent = S.mode === 'ball' ? 'Ball on the train' : 'Light pulse from the train';
  }
  function setModeButtons() {
    modeBtns.forEach(function (b) {
      var on = ((b.getAttribute('data-mode') === 'light') === (S.mode === 'light'));
      b.className = 'btn ' + (on ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
    });
  }
  function resetSim() { S.t = 0; }
  function isLight() { return S.mode === 'light'; }
  function beta() { return isLight() ? S.v : S.v / C; }
  function trainVpx() { /* train speed in px/s */
    return isLight() ? beta() * CDISP : S.v * PXM;
  }
  function spanDone() {
    var cv = G['sim-canvas'];
    if (!cv) return false;
    var w = cv.getBoundingClientRect().width || 900;
    if (isLight()) return S.t * CDISP > Math.max(w, 500) * 1.15;
    return S.t * ((S.u + S.v) * PXM) > w + 160;
  }

  /* ---------- readouts ---------- */
  function update() {
    var uTrain, uGal, uEin, err;
    if (isLight()) {
      uTrain = C;
      uGal = P.galileanToGround(C, S.v * C);
      uEin = P.einsteinToGround(C, S.v * C);
      err = P.galileanError(C, S.v * C);
    } else {
      uTrain = S.u;
      uGal = P.galileanToGround(S.u, S.v);
      uEin = P.einsteinToGround(S.u, S.v);
      err = P.galileanError(S.u, S.v);
    }
    if (G['m-train']) {
      G['m-train'].innerHTML = (isLight() ? U.sci(uTrain, 3) : U.fmt(uTrain, 1) + ' <span class="unit">m/s</span>');
      G['m-gal'].innerHTML = isLight()
        ? U.sci(uGal, 4) + ' <span class="unit">m/s (' + U.fmt(uGal / C, 2) + 'c — impossible)</span>'
        : U.fmt(uGal, 1) + ' <span class="unit">m/s</span>';
      G['m-ein'].innerHTML = isLight()
        ? U.sci(uEin, 4) + ' <span class="unit">m/s (' + U.fmt(uEin / C, 3) + 'c — measured)</span>'
        : U.fmt(uEin, 1) + ' <span class="unit">m/s</span>';
      G['m-err'].innerHTML = isLight()
        ? U.fmt(err * 100, 1) + ' <span class="unit">% too fast</span>'
        : (err * Math.abs(uEin) < 1e-6 ? '< 10<sup>\u22126</sup> <span class="unit">m/s</span>' : U.sci(err * Math.abs(uEin), 1) + ' <span class="unit">m/s</span>');
    }
    if (G['m-gal']) G['m-gal'].parentElement.className = 'kv' + (isLight() && S.v > 0 ? ' warn' : '');
    if (G['m-ein']) G['m-ein'].parentElement.className = 'kv hl';
    draw();
  }

  /* ---------- drawing ---------- */
  var PXM = 7.6;      /* px per metre, ball mode */
  var CDISP = 150;    /* px/s displayed light speed, light mode (true c is 2.998e8 m/s) */

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, H);

    var gap = 12;
    var ph = (H - gap - 26) / 2;
    drawScene(ctx, { x: 0, y: 0, w: W, h: ph, frame: 'ground', label: 'GROUND FRAME — you on the embankment' });
    drawScene(ctx, { x: 0, y: ph + gap + 26, w: W, h: ph, frame: 'train', label: 'TRAIN FRAME — you riding on the train' });
    /* divider */
    ctx.strokeStyle = CLR.panelLine; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, ph + 13); ctx.lineTo(W, ph + 13); ctx.stroke();
  }

  function drawScene(ctx, r) {
    var ctx0 = ctx; /* keep style local */
    /* band background */
    ctx.fillStyle = '#FAF8F3';
    ctx.fillRect(r.x, r.y, r.w, r.h);

    var groundY = r.y + r.h - 26;             /* rail level */
    var labelY = r.y + 16;

    /* label */
    ctx0.fillStyle = CLR.soft;
    ctx0.font = '600 11px ui-monospace, Consolas, monospace';
    ctx0.textAlign = 'left'; ctx0.textBaseline = 'alphabetic';
    ctx0.fillText(r.label, r.x + 12, labelY);

    /* rail + ties */
    ctx0.strokeStyle = CLR.gray; ctx0.lineWidth = 1.6;
    ctx0.beginPath(); ctx0.moveTo(r.x, groundY); ctx0.lineTo(r.x + r.w, groundY); ctx0.stroke();
    ctx0.strokeStyle = 'rgba(141,153,173,.5)'; ctx0.lineWidth = 1;
    for (var tx = 8; tx < r.w; tx += 26) {
      ctx0.beginPath(); ctx0.moveTo(r.x + tx, groundY); ctx0.lineTo(r.x + tx, groundY + 8); ctx0.stroke();
    }

    var t = S.t;
    var vPx = trainVpx();
    var trainW = Math.min(190, r.w * 0.22), trainH = 34;

    if (r.frame === 'ground') {
      /* fixed ground markers: observer + posts */
      drawObserver(ctx0, r.x + 34, groundY, CLR.ink, 'ground observer');
      for (var px = 0; px < 5; px++) {
        var pxx = r.x + 90 + px * (r.w - 130) / 4;
        drawPost(ctx0, pxx, groundY, CLR.track);
      }
      /* train position */
      var trainX = r.x + r.w * 0.24 + vPx * t;
      drawTrain(ctx0, trainX, groundY, trainW, trainH, isLight());
      if (isLight()) {
        /* light pulse emitted where the lantern was at t=0 (a fixed ground event) */
        var emitX = r.x + r.w * 0.24 + trainW / 2;
        drawPulse(ctx0, emitX, groundY - trainH - 12, CDISP * t, r);
      } else {
        var ballX = r.x + r.w * 0.24 + trainW / 2 + (S.u + S.v) * PXM * t;
        drawBall(ctx0, ballX, groundY, CLR.ink, 'ball: ' + U.fmt(P.galileanToGround(S.u, S.v), 0) + ' m/s');
      }
    } else {
      /* TRAIN frame: train at rest in the middle */
      var trainXc = r.x + r.w * 0.30;
      drawTrain(ctx0, trainXc, groundY, trainW, trainH, isLight());
      /* scenery (posts + ground observer) slides LEFT at v */
      var shift = vPx * t;
      drawObserver(ctx0, r.x + r.w * 0.80 - shift, groundY, CLR.soft, 'ground observer (moving at \u2212v)');
      for (var p2 = 0; p2 < 6; p2++) {
        var p2x = r.x + r.w * 0.55 - shift + p2 * 90;
        if (p2x > r.x + 8 && p2x < r.x + r.w - 8) drawPost(ctx0, p2x, groundY, CLR.track);
      }
      if (isLight()) {
        /* pulse expands from the train centre at the SAME displayed c */
        drawPulse(ctx0, trainXc + trainW / 2, groundY - trainH - 12, CDISP * t, r);
      } else {
        var ballX2 = trainXc + trainW / 2 + S.u * PXM * t;
        drawBall(ctx0, ballX2, groundY, CLR.coralDeep, 'ball: ' + U.fmt(S.u, 0) + ' m/s');
      }
    }

    /* badge update happens once, outside */
    if (G['sim-badge']) {
      if (isLight()) {
        G['sim-badge'].textContent = (S.running ? 'Running' : 'Paused') +
          ' \u00b7 light mode \u00b7 v = ' + U.fmt(S.v, 2) + 'c \u00b7 pulse speed: c = 2.998 \u00d7 10\u2078 m/s in BOTH frames' +
          ' \u00b7 animation slowed \u00d7' + U.sci(C / CDISP, 1);
      } else {
        G['sim-badge'].textContent = (S.running ? 'Running' : 'Paused') +
          ' \u00b7 ball mode \u00b7 v = ' + U.fmt(S.v, 0) + ' m/s \u00b7 u\u2032 = ' + U.fmt(S.u, 0) +
          ' m/s \u00b7 ground sees u = u\u2032 + v = ' + U.fmt(P.galileanToGround(S.u, S.v), 0) + ' m/s';
      }
    }
  }

  function drawTrain(ctx, x, groundY, w, h, lightMode) {
    var y = groundY - h - 10;
    ctx.fillStyle = CLR.blue;
    ctx.strokeStyle = CLR.blueDeep; ctx.lineWidth = 1.6;
    roundRect(ctx, x, y, w, h, 7); ctx.fill(); ctx.stroke();
    /* windows */
    ctx.fillStyle = '#fff';
    var n = 4, pad = 9;
    for (var i = 0; i < n; i++) {
      ctx.fillRect(x + pad + i * (w - 2 * pad - (n - 1) * 6) / n + i * 6, y + 7, (w - 2 * pad - (n - 1) * 6) / n, 11);
    }
    /* wheels */
    ctx.fillStyle = CLR.ink;
    [x + w * 0.25, x + w * 0.75].forEach(function (wx) {
      ctx.beginPath(); ctx.arc(wx, groundY - 5, 5, 0, Math.PI * 2); ctx.fill();
    });
    /* lantern / emitter at centre front-top */
    ctx.fillStyle = lightMode ? CLR.coral : CLR.ink;
    ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2 + 2, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = CLR.soft;
    ctx.font = '600 10.5px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(lightMode ? 'lantern' : 'thrower', x + w / 2, y - 6);
    ctx.textAlign = 'left';
    ctx.fillText('train', x, groundY + 20);
  }

  function drawObserver(ctx, x, groundY, color, label) {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, groundY - 34, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, groundY - 29); ctx.lineTo(x, groundY - 14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, groundY - 14); ctx.lineTo(x - 5, groundY); ctx.moveTo(x, groundY - 14); ctx.lineTo(x + 5, groundY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, groundY - 25); ctx.lineTo(x + 8, groundY - 20); ctx.moveTo(x, groundY - 25); ctx.lineTo(x - 8, groundY - 20); ctx.stroke();
    ctx.font = '600 10.5px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, groundY + 20);
    ctx.textAlign = 'left';
  }

  function drawPost(ctx, x, groundY, color) {
    ctx.strokeStyle = color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, groundY); ctx.lineTo(x, groundY - 22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 6, groundY - 22); ctx.lineTo(x + 6, groundY - 22); ctx.stroke();
  }

  function drawBall(ctx, x, groundY, color, label) {
    var y = groundY - 46;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, 5.5, 0, Math.PI * 2); ctx.fill();
    /* motion streak */
    ctx.strokeStyle = 'rgba(217,79,56,.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 26, y); ctx.lineTo(x - 8, y); ctx.stroke();
    ctx.fillStyle = CLR.soft;
    ctx.font = '600 10.5px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y - 12);
    ctx.textAlign = 'left';
  }

  function drawPulse(ctx, x, y, radius, r) {
    radius = Math.max(1, radius);
    /* leading wavefront ring (coral) + trailing dot at emission point */
    ctx.strokeStyle = CLR.coral; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.stroke();
    if (radius > 9) {
      ctx.strokeStyle = 'rgba(255,107,80,.4)';
      ctx.beginPath(); ctx.arc(x, y, radius * 0.62, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = CLR.coralDeep;
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = CLR.coralDeep;
    ctx.font = '600 10.5px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('light pulse \u00b7 speed c', Math.min(x + radius + 40, r.x + r.w - 70), y - 8);
    ctx.textAlign = 'left';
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
