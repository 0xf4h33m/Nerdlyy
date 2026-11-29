/* Nerdlyy — Magnetic Flux Lab (Chapter 10): a wire loop sits in a uniform
   horizontal field. Sliders set B, the loop's side length (hence area), the
   tilt angle theta between the loop's normal and B, and the number of turns.
   The number of field lines threading the shaded loop follows cos(theta),
   the weber meter reads Phi = BA cos(theta) and the linkage meter reads
   N Phi — the quantity Faraday's law will differentiate in the next lab. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.magflux, K = N.labkit;
  var LAB = 'magnetic-flux';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var C = {
    ink: '#172747', soft: '#3E4F6D', gray: '#4A5A75',
    coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#8DB5F4', blueDeep: '#5B8DEF', mintDeep: '#1E9E7B'
  };

  var TOTAL_LINES = 11;         // field lines drawn across the canvas

  var S = {
    B: 0.6, side: 0.10, theta: 0, N: 50,
    sweeping: false, sweepDir: 1
  };
  /* loop starts as a no-op stub: labkit.bindSlider invokes its callback once at
     bind time, and update() below checks loop.isRunning() before the real loop
     exists. Replaced by K.makeLoop(...) during DOMContentLoaded. */
  var IDLE_LOOP = { start: function () {}, stop: function () {}, isRunning: function () { return false; }, drawOnce: function () {} };
  var G = {}, loop = IDLE_LOOP, graph;

  var SUP = { '-': '\u207b', '0': '\u2070', '1': '\u00b9', '2': '\u00b2', '3': '\u00b3', '4': '\u2074', '5': '\u2075', '6': '\u2076', '7': '\u2077', '8': '\u2078', '9': '\u2079' };
  function csci(v, d) {
    if (!isFinite(v)) return '\u2014';
    if (v === 0) return '0';
    d = d == null ? 2 : d;
    var neg = v < 0; v = Math.abs(v);
    var exp = Math.floor(Math.log10(v));
    var mant = v / Math.pow(10, exp);
    var es = String(exp).split('').map(function (c) { return SUP[c] || ''; }).join('');
    return (neg ? '\u2212' : '') + mant.toFixed(d) + '\u00d710' + es;
  }

  function area() { return P.rectArea(S.side, S.side); }

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'graph-canvas', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result',
     'm-phi', 'm-link', 'm-aeff', 'm-lines', 'm-area'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('B', function (v) { S.B = v; update(); }, function (v) { return U.fmt(v, 2) + ' T'; });
    K.bindSlider('side', function (v) { S.side = v; update(); }, function (v) { return U.fmt(v, 1) + ' cm side \u00b7 A = ' + U.fmt(v * v * 1e4, 0) + ' cm\u00b2'; });
    K.bindSlider('theta', function (v) { S.theta = v; update(); }, function (v) { return U.fmt(v, 0) + '\u00b0 between n\u0302 and B'; });
    K.bindSlider('turns', function (v) { S.N = Math.round(v); update(); }, function (v) { return U.fmt(v, 0) + ' turns'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        if (S.sweeping) {
          S.theta += S.sweepDir * dt * 22;                       // deg/s sweep
          if (S.theta >= 90) { S.theta = 90; S.sweepDir = -1; }
          if (S.theta <= 0) { S.theta = 0; S.sweepDir = 1; }
          var sl = document.getElementById('theta');
          if (sl) { sl.value = S.theta; sl.dispatchEvent(new Event('input')); }
        }
        return true;
      },
      draw: draw
    });

    var btns = K.runButtons({
      onRun: function () {
        S.sweeping = true; loop.start(); btns.set('running');
        G['sim-badge'] && (G['sim-badge'].textContent = 'Sweeping tilt \u2014 watch \u03a6 follow cos \u03b8');
      },
      onPause: function () {
        if (loop.isRunning()) { loop.stop(); S.sweeping = false; }
        else { S.sweeping = true; loop.start(); }
        btns.set(loop.isRunning() ? 'running' : 'paused');
      },
      onReset: function () {
        loop.stop(); S.sweeping = false; btns.set('idle');
        S.B = 0.6; S.side = 0.10; S.theta = 0; S.N = 50; S.sweepDir = 1;
        ['B', 'side', 'theta', 'turns'].forEach(function (id) {
          var sl = document.getElementById(id);
          if (sl) sl.dispatchEvent(new Event('input'));
        });
        update();
      }
    });

    if (!REDUCED) btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var phi = P.flux(S.B, area(), S.theta);
        return {
          actual: phi * 1e3, unit: 'mWb', digits: 2,
          note: '\u03a6 = BA cos\u03b8 = ' + U.fmt(S.B, 2) + ' T \u00d7 ' + csci(area(), 2) + ' m\u00b2 \u00d7 cos ' + U.fmt(S.theta, 0) +
            '\u00b0 = ' + csci(phi, 2) + ' Wb. With the defaults (B = 0.6 T, side = 10 cm, \u03b8 = 0\u00b0) that is 6.0 mWb; tilt to 60\u00b0 and it halves.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Magnetic flux \u2014 check your understanding',
        questions: [
          {
            q: 'A loop of area 0.02 m\u00b2 sits in a 0.5 T field with its normal at 60\u00b0 to B. The flux through it is',
            options: ['5\u00d710\u207b\u00b3 Wb', '1\u00d710\u207b\u00b2 Wb', '8.7\u00d710\u207b\u00b3 Wb', 'zero'],
            answer: 0,
            explain: '\u03a6 = BA cos\u03b8 = 0.5 \u00d7 0.02 \u00d7 cos 60\u00b0 = 0.5 \u00d7 0.02 \u00d7 0.5 = 5\u00d710\u207b\u00b3 Wb. Only the component of B along the loop\u2019s normal counts \u2014 tilt to 30\u00b0 and the flux would rise to 8.7\u00d710\u207b\u00b3 Wb.'
          },
          {
            q: 'The flux through a loop is zero when',
            options: ['the loop\u2019s plane is parallel to B (normal at 90\u00b0 to B)', 'the loop is face-on to B', 'the field is at 45\u00b0 to the normal', 'the loop is very small'],
            answer: 0,
            explain: 'cos 90\u00b0 = 0: when the loop\u2019s plane contains the field direction, every field line lies in (or misses) the plane and none threads the opening. Face-on (\u03b8 = 0) is the MAXIMUM flux, BA.'
          },
          {
            q: 'A 200-turn coil encloses a flux of 0.5 mWb per turn. Its flux linkage is',
            options: ['0.1 Wb', '0.5 mWb', '100 Wb', '4 Wb'],
            answer: 0,
            explain: 'Flux linkage = N\u03a6 = 200 \u00d7 0.5\u00d710\u207b\u00b3 Wb = 0.1 Wb. Every turn of a tightly wound coil links the same flux, which is why Faraday\u2019s law carries the factor N.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    window.addEventListener('resize', function () { draw(); update(); });
    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    update();
  });

  /* ---------------- readouts + graph ---------------- */

  function update() {
    var A = area(), phi = P.flux(S.B, A, S.theta);
    if (G['m-phi']) {
      G['m-phi'].innerHTML = csci(phi, 2) + ' <span class="unit">Wb</span>';
      G['m-link'].innerHTML = csci(P.linkage(S.B, A, S.theta, S.N), 2) + ' <span class="unit">Wb-turns</span>';
      G['m-aeff'].innerHTML = csci(P.projectedArea(A, S.theta), 2) + ' <span class="unit">m\u00b2</span>';
      var cand = candidateCount();
      G['m-lines'].innerHTML = P.linesThrough(cand, S.theta) + ' / ' + cand +
        ' <span class="unit">nearby lines threading</span>';
      G['m-area'].innerHTML = csci(A, 2) + ' <span class="unit">m\u00b2 (side ' + U.fmt(S.side * 100, 1) + ' cm)</span>';
    }
    if (G['sim-badge'] && !loop.isRunning()) {
      G['sim-badge'].textContent = '\u03a6 = BA cos\u03b8 = ' + csci(phi, 2) + ' Wb';
    }
    if (graph) {
      var pts = [];
      for (var t = 0; t <= 90.001; t += 2.5) pts.push({ x: t, y: P.flux(S.B, A, t) });
      graph.setSeries([{ points: pts, color: '#FF6B50', label: '\u03a6(\u03b8) = BA cos \u03b8' }],
        { xLabel: 'Tilt angle \u03b8 (deg)', yLabel: '\u03a6 (Wb)' });
      graph.setMarker(S.theta, phi, '#172747');
      graph.draw();
    }
  }

  /* ---------------- drawing ---------------- */

  /* how many drawn lines fall within the loop's opening (candidates) */
  function candidateCount() {
    var F = U.fitCanvas(G['sim-canvas']);
    var cy = F.h / 2, R = loopRadius(F.h);
    var spread = R + 44;                     // lines span this half-height
    var n = 0;
    for (var i = 0; i < TOTAL_LINES; i++) {
      var y = cy - spread + (2 * spread) * i / (TOTAL_LINES - 1);
      if (Math.abs(y - cy) <= R * 0.95) n++;
    }
    return Math.max(1, n);
  }

  function loopRadius(h) { return Math.max(46, h * 0.30); }

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var cx = W / 2, cy = H / 2;
    var R = loopRadius(H);
    var thetaRad = S.theta * Math.PI / 180;
    var cosT = Math.cos(thetaRad);
    var rx = Math.max(12, R * Math.abs(Math.sin(thetaRad)) * 0.92 + 14);   // perspective opening
    var spread = R + 44;

    /* --- field lines --- */
    var cand = [];
    for (var i = 0; i < TOTAL_LINES; i++) {
      var y = cy - spread + (2 * spread) * i / (TOTAL_LINES - 1);
      var inside = Math.abs(y - cy) <= R * 0.95;
      cand.push({ y: y, inside: inside, dy: Math.abs(y - cy) });
    }
    var inside = cand.filter(function (l) { return l.inside; }).sort(function (a, b) { return a.dy - b.dy; });
    var threaded = P.linesThrough(inside.length, S.theta);
    inside.forEach(function (l, idx) { l.threaded = idx < threaded; });

    cand.forEach(function (l) {
      if (l.threaded) {
        ctx.strokeStyle = C.coral; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(26, l.y); ctx.lineTo(W - 30, l.y); ctx.stroke();
        arrowHead(ctx, W - 26, l.y, 0, C.coralDeep);
        /* pierce marker where the line threads the ring */
        ctx.strokeStyle = C.coralDeep; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(cx, l.y, 5, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = C.coralDeep;
        ctx.beginPath(); ctx.arc(cx, l.y, 1.7, 0, Math.PI * 2); ctx.fill();
      } else {
        /* non-threading line: solid up to the loop, faint and dashed across
           the opening (it passes by in the loop's plane, not through it) */
        ctx.strokeStyle = 'rgba(93,107,132,.55)'; ctx.lineWidth = 1.4;
        if (l.inside) {
          var gOut = rx + 26;
          ctx.beginPath(); ctx.moveTo(26, l.y); ctx.lineTo(cx - gOut, l.y); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(cx + gOut, l.y); ctx.lineTo(W - 30, l.y); ctx.stroke();
          ctx.strokeStyle = 'rgba(93,107,132,.30)';
          ctx.setLineDash([3, 6]);
          ctx.beginPath(); ctx.moveTo(cx - gOut, l.y); ctx.lineTo(cx + gOut, l.y); ctx.stroke();
          ctx.setLineDash([]);
          arrowHead(ctx, W - 26, l.y, 0, 'rgba(93,107,132,.55)');
        } else {
          ctx.beginPath(); ctx.moveTo(26, l.y); ctx.lineTo(W - 30, l.y); ctx.stroke();
          arrowHead(ctx, W - 26, l.y, 0, 'rgba(93,107,132,.55)');
        }
      }
    });

    /* B label */
    ctx.fillStyle = C.soft; ctx.font = '700 13px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('B = ' + U.fmt(S.B, 2) + ' T \u2192', 30, 16);

    /* --- loop: shaded face + ring (back arc dashed, front arc solid) --- */
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, R, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(157,217,199,' + (0.10 + 0.26 * Math.abs(cosT)).toFixed(3) + ')';
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(23,39,71,.45)'; ctx.lineWidth = 2;      // back (far) half
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, R, 0, Math.PI, 2 * Math.PI); ctx.stroke();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3.2;                   // front (near) half
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, R, 0, 0, Math.PI); ctx.stroke();

    /* wire cross-sections on the ring (current-free lab loop) */
    ctx.fillStyle = C.ink;
    [[cx, cy - R], [cx, cy + R]].forEach(function (p) {
      ctx.beginPath(); ctx.arc(p[0], p[1], 3, 0, Math.PI * 2); ctx.fill();
    });

    /* --- normal arrow n at angle theta above B --- */
    var L = R + 26;
    var nx = cx + L * Math.cos(thetaRad), ny = cy - L * Math.sin(thetaRad);
    ctx.strokeStyle = C.mintDeep; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(nx, ny); ctx.stroke();
    arrowHead(ctx, nx, ny, Math.atan2(-(ny - cy), nx - cx), C.mintDeep);
    ctx.fillStyle = C.mintDeep; ctx.font = '700 13px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    ctx.fillText('n\u0302', nx + 6, ny - 4);

    /* faint +x reference through the centre */
    ctx.strokeStyle = 'rgba(23,39,71,.22)'; ctx.lineWidth = 1;
    ctx.setLineDash([4, 5]);
    ctx.beginPath(); ctx.moveTo(cx - R - 70, cy); ctx.lineTo(cx + R + 70, cy); ctx.stroke();
    ctx.setLineDash([]);

    /* angle arc theta */
    if (S.theta > 2) {
      ctx.strokeStyle = C.coralDeep; ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, -thetaRad, true);
      ctx.stroke();
      ctx.fillStyle = C.coralDeep; ctx.font = '700 12.5px ui-monospace, monospace';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('\u03b8 = ' + U.fmt(S.theta, 0) + '\u00b0', cx + 40, cy - 20);
    }

    /* legend chip */
    ctx.fillStyle = 'rgba(250,248,243,.9)';
    ctx.strokeStyle = 'rgba(23,39,71,.25)'; ctx.lineWidth = 1;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(12, H - 42, 268, 30, 8); else ctx.rect(12, H - 42, 268, 30);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = C.coral; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(22, H - 27); ctx.lineTo(44, H - 27); ctx.stroke();
    ctx.fillStyle = C.soft; ctx.font = '10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('coral = threading the loop \u00b7 gray = passing by in its plane', 52, H - 27);
  }

  function arrowHead(ctx, x, y, ang, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(ang) * 7, y + Math.sin(ang) * 7);
    ctx.lineTo(x + Math.cos(ang + 2.6) * 6, y + Math.sin(ang + 2.6) * 6);
    ctx.lineTo(x + Math.cos(ang - 2.6) * 6, y + Math.sin(ang - 2.6) * 6);
    ctx.closePath(); ctx.fill();
  }
})(window.NERDLYY = window.NERDLYY || {});
