/* Nerdlyy — Spacetime Diagram Lab app: a Minkowski workbench.
   ct vertical, x horizontal, both in metres of light travel. The lab frame
   owns the rectangular grid; the moving frame owns the tilted ct'/x' axes
   (tan theta = beta), its simultaneity slices and (optionally) its grid.
   Three draggable events report their coordinates in both frames plus the
   invariant s^2 = (ct)^2 - x^2. All geometry comes from
   js/physics/spacetime-diagram.js (pure). */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.spacetimeDiagram, K = N.labkit;
  var LAB = 'spacetime-diagram';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var CLR = {
    ink: '#172747', soft: '#3E4F6D', gray: '#4A5A75', grid: 'rgba(23,39,71,.09)',
    coral: '#FF6B50', coralDeep: '#D94F38', blue: '#8DB5F4', blueDeep: '#5B8DEF',
    mint: '#3FA98B'
  };

  var R = 6.2;          /* diagram half-range, metres */
  var L0 = 2;           /* rod proper length, metres */
  var PHOTON_V = 1.15;  /* light-line units per display second */

  var DEF_EVENTS = [
    { id: 'E1', ct: 3, x: 1 },
    { id: 'E2', ct: 1.5, x: 3 },
    { id: 'E3', ct: 2.5, x: 2.5 }
  ];

  var S = {
    beta: 0.5, events: DEF_EVENTS.map(function (e) { return { id: e.id, ct: e.ct, x: e.x }; }),
    active: 0, anim: 0, running: false, drag: -1,
    show: { cone: true, prime: true, slices: true, rod: false, hyp: false }
  };
  var G = {}, loop, btns, slBeta, map = {};

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'beta', 'beta-val', 'run', 'pause', 'reset',
     'tog-cone', 'tog-prime', 'tog-slices', 'tog-rod', 'tog-hyp',
     'events-body', 'm-gamma', 'm-tilt', 'm-ct', 'm-x', 'm-ctp', 'm-xp', 'm-s2', 'm-type',
     'm-dil', 'm-con', 'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    slBeta = K.bindSlider('beta', function (v) { S.beta = v; update(); },
      function (v) { return U.fmt(v, 2) + ' c'; });

    [['tog-cone', 'cone'], ['tog-prime', 'prime'], ['tog-slices', 'slices'], ['tog-rod', 'rod'], ['tog-hyp', 'hyp']]
      .forEach(function (pair) {
        var btn = G[pair[0]], key = pair[1];
        if (!btn) return;
        btn.addEventListener('click', function () {
          S.show[key] = !S.show[key];
          btn.className = 'btn btn-sm ' + (S.show[key] ? 'btn-primary' : 'btn-ghost');
          draw();
        });
      });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        S.anim += dt * PHOTON_V;
        if (S.anim > R) S.anim = 0;   /* re-fire the photon pair */
        return true;
      },
      draw: draw
    });

    btns = K.runButtons({
      onRun: function () { S.running = true; S.anim = 0; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else { S.running = true; loop.start(); }
        btns.set(S.running ? 'running' : 'paused'); draw();
      },
      onReset: function () {
        loop.stop(); S.running = false; S.anim = 0;
        S.beta = 0.5; if (G['beta']) G['beta'].value = '0.5'; if (slBeta) slBeta.refresh();
        S.events = DEF_EVENTS.map(function (e) { return { id: e.id, ct: e.ct, x: e.x }; });
        S.active = 0;
        btns.set('idle'); update();
      }
    });

    bindDrag();

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var s2 = P.interval2({ ct: 5, x: 3 });
        return {
          actual: s2, unit: 'm\u00b2', digits: 1,
          note: 's\u00b2 = (ct)\u00b2 \u2212 x\u00b2 = 25 \u2212 9 = 16 m\u00b2. Drag E1 to ct = 5 m, x = 3 m and boost to any speed: ct\u2032 and x\u2032 change with every tilt, s\u00b2 stays 16 m\u00b2 \u2014 the interval every observer agrees on.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Minkowski diagrams — check your understanding',
        questions: [
          {
            q: 'Why is light\u2019s worldline locked at 45\u00b0 on every ct\u2013x diagram, whatever the frame?',
            options: [
              'Because the axes are always drawn with equal scales, and light covers exactly 1 m of x per 1 m of ct in every inertial frame',
              'Because photons are lighter than other particles',
              'Because the diagram is rotated until it looks that way',
              'Because time stops for light'
            ],
            answer: 0,
            explain: 'Light-speed invariance (postulate 2) says x = ct in every frame. The boost tilts the ct\u2032 and x\u2032 axes symmetrically about the 45\u00b0 line, so x = ct transforms into x\u2032 = ct\u2032 \u2014 the light line never moves.'
          },
          {
            q: 'The ct\u2032 axis of a frame moving at +0.5c, drawn on your diagram, is',
            options: [
              'vertical, like yours',
              'tilted 26.6\u00b0 from your vertical toward the future light line, with the x\u2032 axis tilted up by the same angle',
              'tilted 45\u00b0 from your vertical',
              'horizontal, swapping time and space'
            ],
            answer: 1,
            explain: 'The moving frame\u2019s time axis is the worldline of its origin, x = \u03b2\u00b7ct, so it leans by \u03b8 = atan(\u03b2) = atan(0.5) = 26.6\u00b0. The x\u2032 axis (ct = \u03b2\u00b7x) tilts up by the same \u03b8 \u2014 the pair stays symmetric about the light line, which is why light keeps slope 1 for both frames.'
          },
          {
            q: 'Two events have s\u00b2 = (ct)\u00b2 \u2212 x\u00b2 = \u22129 m\u00b2. What does every observer agree on?',
            options: [
              'That the second event happened after the first',
              'That a signal can travel between them',
              'That s\u00b2 = \u22129 m\u00b2 \u2014 and that they are spacelike separated, so not even light can connect them (their order can flip between frames)',
              'Nothing at all'
            ],
            answer: 2,
            explain: 'The interval is the invariant: every boost leaves s\u00b2 = \u22129 m\u00b2. Negative means spacelike \u2014 the events lie outside each other\u2019s light cones, no causal signal can join them, and different frames can even disagree on which happened first.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); });
    window.addEventListener('resize', draw);
    if (!REDUCED) { S.running = true; loop.start(); btns.set('running'); }
    update();
  });

  /* ---------- readouts + table ---------- */
  function update() {
    var g = P.gamma(S.beta), tilt = P.axisTiltDeg(S.beta);
    var ev = S.events[S.active] || S.events[0];
    var pr = P.boost(ev, S.beta);
    var s2 = P.interval2(ev);
    if (G['m-gamma']) {
      G['m-gamma'].innerHTML = U.fmt(g, 4);
      G['m-tilt'].innerHTML = U.fmt(tilt, 1) + ' <span class="unit">\u00b0</span>';
      G['m-ct'].innerHTML = U.fmt(ev.ct, 2) + ' <span class="unit">m</span>';
      G['m-x'].innerHTML = U.fmt(ev.x, 2) + ' <span class="unit">m</span>';
      G['m-ctp'].innerHTML = U.fmt(pr.ct, 2) + ' <span class="unit">m</span>';
      G['m-xp'].innerHTML = U.fmt(pr.x, 2) + ' <span class="unit">m</span>';
      G['m-s2'].innerHTML = U.fmt(s2, 2) + ' <span class="unit">m\u00b2</span>';
      G['m-type'].innerHTML = P.classify(ev);
      G['m-dil'].innerHTML = U.fmt(P.dilationCT(2, S.beta), 2) + ' <span class="unit">m of lab ct</span>';
      G['m-con'].innerHTML = U.fmt(P.contractionL(L0, S.beta), 2) + ' <span class="unit">m of lab x</span>';
    }
    if (G['events-body']) {
      var html = '';
      S.events.forEach(function (e, i) {
        var p = P.boost(e, S.beta);
        html += '<tr' + (i === S.active ? ' style="font-weight:700"' : '') + '><td class="txt">' +
          e.id + (i === S.active ? ' (selected)' : '') + '</td><td>' + U.fmt(e.ct, 2) + '</td><td>' + U.fmt(e.x, 2) +
          '</td><td>' + U.fmt(p.ct, 2) + '</td><td>' + U.fmt(p.x, 2) + '</td><td>' + U.fmt(P.interval2(e), 2) +
          '</td><td class="txt">' + P.classify(e) + '</td></tr>';
      });
      G['events-body'].innerHTML = html;
    }
    draw();
  }

  /* ---------- drawing ---------- */
  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);

    var pad = { l: 46, r: 18, t: 18, b: 36 };
    var pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
    var ox = pad.l + pw / 2, oy = pad.t + ph / 2;
    var sc = Math.min(pw, ph) / (2 * R);
    function X(x) { return ox + x * sc; }
    function Y(ct) { return oy - ct * sc; }
    map = { X: X, Y: Y, sc: sc, ox: ox, oy: oy, pad: pad, W: W, H: H };

    var beta = S.beta, g = P.gamma(beta);

    /* grid */
    ctx.strokeStyle = CLR.grid; ctx.lineWidth = 1;
    for (var i = -6; i <= 6; i++) {
      ctx.beginPath(); ctx.moveTo(X(i), pad.t); ctx.lineTo(X(i), pad.t + ph); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(pad.l, Y(i)); ctx.lineTo(pad.l + pw, Y(i)); ctx.stroke();
    }

    /* clipped region for curves */
    ctx.save();
    ctx.beginPath(); ctx.rect(pad.l, pad.t, pw, ph); ctx.clip();

    /* light cone */
    if (S.show.cone) {
      ctx.fillStyle = 'rgba(255,107,80,.06)';
      ctx.beginPath();
      ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(R), Y(R)); ctx.lineTo(X(0), Y(R)); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(-R), Y(R)); ctx.lineTo(X(0), Y(R)); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = CLR.coral; ctx.lineWidth = 2;
      [[1, 1], [-1, 1]].forEach(function (d) {
        ctx.beginPath(); ctx.moveTo(X(-R * d[0]), Y(-R * d[1])); ctx.lineTo(X(R * d[0]), Y(R * d[1])); ctx.stroke();
      });
    }

    /* unit calibration hyperbolae */
    if (S.show.hyp) {
      ctx.strokeStyle = 'rgba(91,107,132,.6)'; ctx.lineWidth = 1.2; ctx.setLineDash([4, 4]);
      [[1, 1], [1, -1]].forEach(function (s) {
        ctx.beginPath();
        for (var x = -5.5; x <= 5.51; x += 0.05) {
          var ct = s[1] * P.hyperbolaTimelikeCT(x);
          if (x === -5.5) ctx.moveTo(X(x), Y(ct)); else ctx.lineTo(X(x), Y(ct));
        }
        ctx.stroke();
      });
      [[1, 1], [-1, 1]].forEach(function (s) {
        ctx.beginPath();
        for (var ct2 = -5.5; ct2 <= 5.51; ct2 += 0.05) {
          var x2 = s[0] * Math.sqrt(1 + ct2 * ct2);
          if (ct2 === -5.5) ctx.moveTo(X(x2), Y(ct2)); else ctx.lineTo(X(x2), Y(ct2));
        }
        ctx.stroke();
      });
      ctx.setLineDash([]);
    }

    /* prime grid */
    if (S.show.prime && beta > 0.02) {
      ctx.strokeStyle = 'rgba(91,141,239,.16)'; ctx.lineWidth = 1;
      for (var k = -6; k <= 6; k++) {
        ctx.beginPath(); ctx.moveTo(X(-R), Y(P.sliceCT(-R, k, beta))); ctx.lineTo(X(R), Y(P.sliceCT(R, k, beta))); ctx.stroke();
        var xa = P.worldlineX(-R, k / g, beta), xb = P.worldlineX(R, k / g, beta);
        ctx.beginPath(); ctx.moveTo(X(xa), Y(-R)); ctx.lineTo(X(xb), Y(R)); ctx.stroke();
      }
    }

    /* simultaneity slices ct' = ±2 */
    if (S.show.slices && beta > 0.02) {
      ctx.strokeStyle = CLR.mint; ctx.lineWidth = 1.6; ctx.setLineDash([7, 5]);
      [2, -2].forEach(function (ctp) {
        ctx.beginPath(); ctx.moveTo(X(-R), Y(P.sliceCT(-R, ctp, beta))); ctx.lineTo(X(R), Y(P.sliceCT(R, ctp, beta))); ctx.stroke();
      });
      ctx.setLineDash([]);
    }

    /* rod: front worldline x = beta*ct + L0/gamma plus the lab measurement at ct = 3 */
    if (S.show.rod) {
      var Lc = P.contractionL(L0, beta);
      ctx.strokeStyle = CLR.blueDeep; ctx.lineWidth = 1.6; ctx.setLineDash([2, 4]);
      ctx.beginPath(); ctx.moveTo(X(P.rodFrontX(-R, L0, beta)), Y(-R)); ctx.lineTo(X(P.rodFrontX(R, L0, beta)), Y(R)); ctx.stroke();
      ctx.setLineDash([]);
      var ctM = 3, xr = P.worldlineX(ctM, 0, beta), xf = P.rodFrontX(ctM, L0, beta);
      ctx.strokeStyle = CLR.coralDeep; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(X(xr), Y(ctM)); ctx.lineTo(X(xf), Y(ctM)); ctx.stroke();
      [xr, xf].forEach(function (xx) {
        ctx.beginPath(); ctx.moveTo(X(xx), Y(ctM) - 5); ctx.lineTo(X(xx), Y(ctM) + 5); ctx.stroke();
      });
    }

    /* prime axes */
    if (S.show.prime) {
      ctx.strokeStyle = CLR.blueDeep; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(X(P.ctPrimeX(-R, beta)), Y(-R)); ctx.lineTo(X(P.ctPrimeX(R, beta)), Y(R)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(X(-R), Y(P.xPrimeCT(-R, beta))); ctx.lineTo(X(R), Y(P.xPrimeCT(R, beta))); ctx.stroke();
    }

    /* projections of the active event (read ct', x' off the tilted axes) */
    var ev = S.events[S.active];
    if (ev) {
      var denom = 1 - beta * beta;
      var t = (beta * ev.ct - ev.x) / denom;      /* along (1, beta) to the ct' axis */
      var u = (beta * ev.x - ev.ct) / denom;      /* along (beta, 1) to the x' axis */
      var f1 = { x: ev.x + t, ct: ev.ct + t * beta };
      var f2 = { x: ev.x + u * beta, ct: ev.ct + u };
      ctx.strokeStyle = CLR.mint; ctx.lineWidth = 1.4; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(X(ev.x), Y(ev.ct)); ctx.lineTo(X(f1.x), Y(f1.ct)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(X(ev.x), Y(ev.ct)); ctx.lineTo(X(f2.x), Y(f2.ct)); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = CLR.mint;
      [f1, f2].forEach(function (f) { ctx.beginPath(); ctx.arc(X(f.x), Y(f.ct), 3, 0, Math.PI * 2); ctx.fill(); });
    }

    ctx.restore();  /* end clip */

    /* lab axes + labels */
    ctx.strokeStyle = CLR.ink; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(X(0), pad.t + ph); ctx.lineTo(X(0), pad.t - 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(pad.l, Y(0)); ctx.lineTo(pad.l + pw + 2, Y(0)); ctx.stroke();
    arrow(ctx, X(0), pad.t - 2, 0, -1, CLR.ink);
    arrow(ctx, pad.l + pw + 2, Y(0), 1, 0, CLR.ink);
    ctx.fillStyle = CLR.ink; ctx.font = '600 12px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('ct (m)', X(0), pad.t - 5);
    ctx.textAlign = 'left';
    ctx.fillText('x (m)', pad.l + pw - 26, Y(0) + 16);
    ctx.fillStyle = CLR.soft; ctx.font = '10px ui-monospace, Consolas, monospace'; ctx.textAlign = 'right';
    for (var n = -6; n <= 6; n += 2) {
      if (n === 0) continue;
      ctx.fillText(String(n), X(0) - 6, Y(n) + 3);
    }
    ctx.textAlign = 'center';
    for (var m = -6; m <= 6; m += 2) {
      if (m === 0) continue;
      ctx.fillText(String(m), X(m), Y(0) + 15);
    }
    ctx.textAlign = 'left';

    /* axis-name labels for the prime frame */
    if (S.show.prime) {
      ctx.fillStyle = CLR.blueDeep; ctx.font = '600 11.5px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center';
      var ctEnd = { x: P.ctPrimeX(R, beta), ct: R };
      var xEnd = { x: R, ct: P.xPrimeCT(R, beta) };
      ctx.fillText('ct\u2032', X(ctEnd.x) - 14, Y(ctEnd.ct) + 14);
      ctx.fillText('x\u2032', X(xEnd.x) - 12, Y(xEnd.ct) + 18);
      ctx.textAlign = 'left';
      /* tilt arc */
      if (beta > 0.05) {
        var a0 = -Math.PI / 2, a1 = Math.atan2(-1, beta);
        ctx.strokeStyle = CLR.soft; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(X(0), Y(0), 58, a0, a1); ctx.stroke();
        ctx.fillStyle = CLR.soft; ctx.font = '600 10.5px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center';
        var am = (a0 + a1) / 2;
        ctx.fillText('\u03b8 = ' + U.fmt(P.axisTiltDeg(beta), 1) + '\u00b0', X(0) + Math.cos(am) * 74, Y(0) + Math.sin(am) * 74);
        ctx.textAlign = 'left';
      }
    }

    /* slice labels */
    if (S.show.slices && beta > 0.02) {
      ctx.fillStyle = CLR.mint; ctx.font = '600 10.5px ui-monospace, Consolas, monospace'; ctx.textAlign = 'right';
      ctx.fillText('ct\u2032 = +2 m (moving \u201cnow\u201d)', pad.l + pw - 6, Y(P.sliceCT(R, 2, beta)) - 6);
      ctx.fillText('ct\u2032 = \u22122 m', pad.l + pw - 6, Y(P.sliceCT(R, -2, beta)) - 6);
      ctx.textAlign = 'left';
    }

    /* rod label */
    if (S.show.rod) {
      var ctM2 = 3, xr2 = P.worldlineX(ctM2, 0, beta), xf2 = P.rodFrontX(ctM2, L0, beta);
      ctx.fillStyle = CLR.coralDeep; ctx.font = '600 10.5px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center';
      ctx.fillText('rod L\u2080 = 2 m measures L = ' + U.fmt(P.contractionL(L0, beta), 2) + ' m here', X((xr2 + xf2) / 2), Y(ctM2) + 18);
      ctx.fillStyle = CLR.blueDeep;
      ctx.fillText('rod front worldline (x\u2032 = ' + U.fmt(L0, 0) + ' m)', X(P.rodFrontX(2.2, L0, beta)) + 8, Y(2.2) - 8);
      ctx.textAlign = 'left';
    }

    /* light-cone label */
    if (S.show.cone) {
      ctx.fillStyle = CLR.coralDeep; ctx.font = '600 10.5px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center';
      ctx.fillText('light \u00b7 x = ct \u00b7 45\u00b0 in every frame', X(2.9), Y(3.15));
      ctx.textAlign = 'left';
    }

    /* events */
    S.events.forEach(function (e, i) {
      var type = P.classify(e);
      var color = type === 'timelike' ? CLR.ink : type === 'spacelike' ? CLR.blueDeep : CLR.coralDeep;
      var x = X(e.x), y = Y(e.ct);
      if (i === S.active) {
        ctx.strokeStyle = color; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(x, y, 4.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = color; ctx.font = '700 11px ui-monospace, Consolas, monospace';
      ctx.fillText(e.id + (i === S.active ? ' \u00b7 drag me' : ''), x + 10, y - 9);
    });

    /* photon animation */
    if (S.running) {
      var a = S.anim;
      [[1, 'photon'], [-1, 'photon']].forEach(function (d) {
        var x = a * d[0], ct = a;
        if (Math.abs(x) > R + 0.5 || ct > R + 0.5) return;
        ctx.fillStyle = CLR.coralDeep;
        ctx.beginPath(); ctx.arc(X(x), Y(ct), 5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = CLR.coral; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(X(x), Y(ct), 9, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = CLR.coralDeep; ctx.font = '600 10px ui-monospace, Consolas, monospace';
        ctx.fillText(d[0] > 0 ? 'photon' : 'photon', X(x) + (d[0] > 0 ? 9 : -38), Y(ct) - 8);
      });
      var ox2 = beta * a;
      if (Math.abs(ox2) <= R + 0.5 && a <= R + 0.5) {
        ctx.fillStyle = CLR.blueDeep;
        ctx.beginPath(); ctx.arc(X(ox2), Y(a), 5, 0, Math.PI * 2); ctx.fill();
        ctx.font = '600 10px ui-monospace, Consolas, monospace';
        ctx.fillText('prime observer', X(ox2) + 9, Y(a) + 4);
      }
    }

    if (G['sim-badge']) {
      G['sim-badge'].textContent = (S.running ? 'Running' : 'Paused') +
        ' \u00b7 v = ' + U.fmt(S.beta, 2) + 'c \u00b7 \u03b3 = ' + U.fmt(P.gamma(S.beta), 3) +
        ' \u00b7 tilt \u03b8 = ' + U.fmt(P.axisTiltDeg(S.beta), 1) + '\u00b0' +
        ' \u00b7 drag E1\u2013E3 \u00b7 ct and x in metres of light travel';
    }
  }

  function arrow(ctx, x, y, dx, dy, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - dx * 9 + dy * 4, y - dy * 9 - dx * 4);
    ctx.lineTo(x - dx * 9 - dy * 4, y - dy * 9 + dx * 4);
    ctx.closePath(); ctx.fill();
  }

  /* ---------- event dragging ---------- */
  function bindDrag() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    function pos(e) {
      var r = cv.getBoundingClientRect();
      return { px: e.clientX - r.left, py: e.clientY - r.top };
    }
    function hit(p) {
      var best = -1, bd = 16 * 16;
      S.events.forEach(function (ev, i) {
        var dx = map.X(ev.x) - p.px, dy = map.Y(ev.ct) - p.py;
        var d2 = dx * dx + dy * dy;
        if (d2 < bd) { bd = d2; best = i; }
      });
      return best;
    }
    cv.addEventListener('pointerdown', function (e) {
      var p = pos(e), h = hit(p);
      if (h >= 0) {
        S.active = h; S.drag = h;
        cv.setPointerCapture(e.pointerId);
        update();
      }
    });
    cv.addEventListener('pointermove', function (e) {
      if (S.drag < 0 || !map.X) return;
      var p = pos(e);
      var x = (p.px - map.ox) / map.sc;
      var ct = (map.oy - p.py) / map.sc;
      var lim = R - 0.25;
      S.events[S.drag].x = U.clamp(x, -lim, lim);
      S.events[S.drag].ct = U.clamp(ct, -lim, lim);
      update();
    });
    ['pointerup', 'pointercancel'].forEach(function (ty) {
      cv.addEventListener(ty, function () { S.drag = -1; });
    });
  }
})(window.NERDLYY = window.NERDLYY || {});
