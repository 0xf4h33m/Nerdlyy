/* Nerdlyy — Length Contraction Lab app: an object slides past two light-beam
   gates. Ground frame view. Gate A (upstream) fires when the object's REAR
   edge clears it; gate B (downstream) fires when the FRONT edge arrives.
   With the nose at gate A at t = 0 the gates fire simultaneously exactly
   when d = L = L0/gamma — that separation IS the contracted length. The
   drawn object is always the exact contracted L; the transverse height is
   drawn unchanged at 12 m (contraction acts only along the motion). All
   numbers come from js/physics/length-contraction.js (pure). */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.lengthContraction, K = N.labkit;
  var LAB = 'length-contraction';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var C = P.C;
  var DUR = 5.2;      /* display seconds for one complete pass */
  var OBJ_H = 12;     /* transverse height of the object, metres (never contracts) */

  var CLR = {
    ink: '#172747', soft: '#3E4F6D', gray: '#4A5A75', track: '#E7E1D5',
    coral: '#FF6B50', coralDeep: '#D94F38', blue: '#8DB5F4', blueDeep: '#5B8DEF',
    mint: '#3FA98B'
  };

  var S = { beta: 0.8, L0: 100, d: 100, t: 0, running: false, done: false };
  var G = {}, loop, btns, graph;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'beta', 'beta-val', 'L0', 'L0-val', 'd', 'd-val',
     'run', 'pause', 'reset', 'm-gamma', 'm-L', 'm-d', 'm-ta', 'm-tb', 'm-dt',
     'verdict', 'predict-input', 'predict-btn', 'predict-result', 'quiz-box',
     'complete-btn', 'graph-canvas'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('beta', function (v) { S.beta = v; resetSim(); update(); },
      function (v) { return U.fmt(v, 2) + ' c'; });
    K.bindSlider('L0', function (v) { S.L0 = v; resetSim(); update(); },
      function (v) { return U.fmt(v, 0) + ' m'; });
    K.bindSlider('d', function (v) { S.d = v; resetSim(); update(); },
      function (v) { return U.fmt(v, 0) + ' m'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        S.t += dt * (tPre() + tEnd()) / DUR;
        if (S.t >= tEnd()) { S.t = tEnd(); S.done = true; return false; }
        return true;
      },
      draw: draw,
      onDone: function () { S.running = false; btns.set('done'); draw(); }
    });

    btns = K.runButtons({
      onRun: function () {
        if (S.done || S.t >= tEnd()) resetSim();
        S.running = true; loop.start(); btns.set('running');
      },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else { S.running = true; loop.start(); }
        btns.set(S.running ? 'running' : 'paused'); draw();
      },
      onReset: function () { resetSim(); loop.stop(); S.running = false; btns.set('idle'); draw(); }
    });

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var L = P.contracted(100, 0.8);
        return {
          actual: L, unit: 'm', digits: 1,
          note: '\u03b3 = 1/\u221a(1 \u2212 0.64) = 1.667, so L = L\u2080/\u03b3 = 100/1.667 = 60 m. Set v = 0.80 c and adjust the gate separation until \u0394t = 0 \u2014 the gates should flash together exactly at d = 60 m.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Length contraction — check your understanding',
        questions: [
          {
            q: 'A 100 m spacecraft slides past your laboratory at 0.8c. Using simultaneous gate triggers, you measure its length as',
            options: ['60 m', '80 m', '100 m', '167 m'],
            answer: 0,
            explain: '\u03b3 = 1/\u221a(1 \u2212 0.64) = 1.667, so L = L\u2080/\u03b3 = 100/1.667 = 60 m. The crew still measures the full proper length 100 m \u2014 neither ruler is wrong; they slice spacetime at different angles.'
          },
          {
            q: 'Why must the two gate triggers be simultaneous in the lab frame for the measurement to count as a length?',
            options: [
              'Because both edges must be marked at one single instant of lab time \u2014 otherwise the flashes sample the object at different moments and the distance between them is not any frame\u2019s length',
              'Because light gates are more accurate than cameras',
              'Because the object\u2019s crew insists on it',
              'Because non-simultaneous triggers would overheat the detectors'
            ],
            answer: 0,
            explain: 'Length is the distance between the two ends at the same time \u2014 and \u201c at the same time\u201d belongs to a frame. If gate B fires late, the object has advanced between the flashes and d overestimates L. The simultaneity condition d = L is what makes the gate pair a ruler.'
          },
          {
            q: 'The same spacecraft is 12 m tall in its own frame. As it passes at 0.8c, its height measured in your frame is',
            options: ['7.2 m', '12 m', '20 m', '12 m to a camera but 7.2 m to the gates'],
            answer: 1,
            explain: 'Contraction acts only along the direction of travel; transverse dimensions are untouched, so the height is 12 m in both frames. (A camera would actually show a Terrell-rotated silhouette \u2014 rotated, not shortened \u2014 which is a statement about light travel times, not about measured height.)'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    window.addEventListener('resize', draw);
    resetSim();
    if (!REDUCED) { S.running = true; loop.start(); btns.set('running'); }
    update();
  });

  /* ---------- derived timeline (all from the pure physics) ---------- */
  function Lc() { return P.contracted(S.L0, S.beta); }
  function vel() { return S.beta * C; }
  function tA() { return P.triggerTimes(S.L0, S.d, S.beta).tA; }
  function tB() { return P.triggerTimes(S.L0, S.d, S.beta).tB; }
  function tPre() { return (Lc() + 40) / vel(); }                     /* start fully off-screen left */
  function tEnd() { return (Math.max(Lc(), S.d) * 1.15 + 20) / vel(); }
  function resetSim() { S.t = -tPre(); S.done = false; }

  function update() {
    var g = P.gamma(S.beta);
    var trig = P.triggerTimes(S.L0, S.d, S.beta);
    if (G['m-gamma']) {
      G['m-gamma'].innerHTML = U.fmt(g, 4);
      G['m-L'].innerHTML = U.fmt(trig.L, 1) + ' <span class="unit">m</span>';
      G['m-d'].innerHTML = U.fmt(S.d, 0) + ' <span class="unit">m</span>';
      G['m-ta'].innerHTML = fmtTime(trig.tA);
      G['m-tb'].innerHTML = fmtTime(trig.tB);
      G['m-dt'].innerHTML = fmtTime(trig.dt);
    }
    if (G['verdict']) {
      var L = trig.L;
      if (Math.abs(trig.dt) < 1e-15) {
        G['verdict'].innerHTML = '<strong>Simultaneous.</strong> Both gates flash together at t = ' +
          U.fmt(trig.tA * 1e9, 1) + ' ns \u2014 the separation d = ' + U.fmt(S.d, 0) +
          ' m equals the contracted length L = L\u2080/\u03b3 = ' + U.fmt(L, 1) +
          ' m. The two flashes mark where both ends sit at one lab instant: that is your measurement.';
      } else if (trig.dt > 0) {
        G['verdict'].innerHTML = '<strong>Gate B fires late</strong> by ' + U.fmt(trig.dt * 1e9, 1) +
          ' ns \u2014 d = ' + U.fmt(S.d, 0) + ' m is larger than the contracted L = ' + U.fmt(L, 1) +
          ' m, so the flashes mark the ends at different times and overestimate the length. Shrink d toward ' +
          U.fmt(L, 0) + ' m.';
      } else {
        G['verdict'].innerHTML = '<strong>Gate B fires early</strong> by ' + U.fmt(-trig.dt * 1e9, 1) +
          ' ns \u2014 d = ' + U.fmt(S.d, 0) + ' m is smaller than the contracted L = ' + U.fmt(L, 1) +
          ' m. Widen d toward ' + U.fmt(L, 0) + ' m to make the flashes simultaneous.';
      }
    }
    if (graph) {
      var pts = [];
      for (var b = 0.1; b <= 0.99001; b += 0.01) pts.push({ x: b, y: P.contracted(S.L0, b) });
      graph.setSeries([
        { points: pts, color: '#FF6B50', label: 'L = L\u2080/\u03b3' },
        { points: [{ x: 0.1, y: S.d }, { x: 0.99, y: S.d }], color: '#5B8DEF', dashed: true, label: 'your gate separation d' }
      ], { xLabel: 'Speed v/c', yLabel: 'Length (m)' });
      graph.setMarker(S.beta, Lc(), '#172747');
      graph.draw();
    }
    draw();
  }

  function fmtTime(s) {
    if (!isFinite(s)) return '\u2014';
    var ns = s * 1e9;
    if (Math.abs(ns) < 1e-6) return '0 <span class="unit">ns</span>';
    if (Math.abs(ns) >= 2000) return U.fmt(ns / 1e3, 2) + ' <span class="unit">\u00b5s</span>';
    return U.fmt(ns, 1) + ' <span class="unit">ns</span>';
  }

  /* ---------- drawing (ground frame) ---------- */
  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);

    var g = P.gamma(S.beta), L = Lc(), v = vel();
    var trig = P.triggerTimes(S.L0, S.d, S.beta);
    var cy = Math.round(H * 0.58);                       /* track level */

    /* world -> screen mapping (origin = gate A position) */
    var wL = -L - 32, wR = Math.max(L, S.d) * 1.15 + 32;
    var pxm = (W - 70) / (wR - wL);
    var xA = 35 + (0 - wL) * pxm;
    var xw = function (m) { return xA + m * pxm; };

    /* rail */
    ctx.strokeStyle = CLR.gray; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(W, cy); ctx.stroke();
    ctx.strokeStyle = 'rgba(141,153,173,.5)'; ctx.lineWidth = 1;
    for (var x = 10; x < W; x += 24) { ctx.beginPath(); ctx.moveTo(x, cy); ctx.lineTo(x, cy + 8); ctx.stroke(); }

    /* gate separation annotation (below the track) */
    var ay = cy + 34;
    ctx.strokeStyle = 'rgba(91,107,132,.75)'; ctx.lineWidth = 1.2; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(xA, ay); ctx.lineTo(xA + S.d * pxm, ay); ctx.stroke();
    ctx.setLineDash([]);
    [xA, xA + S.d * pxm].forEach(function (sx) {
      ctx.beginPath(); ctx.moveTo(sx, ay - 5); ctx.lineTo(sx, ay + 5); ctx.stroke();
    });
    ctx.fillStyle = CLR.soft; ctx.font = '600 11px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center';
    ctx.fillText('gate separation d = ' + U.fmt(S.d, 0) + ' m', xA + (S.d * pxm) / 2, ay + 20);
    ctx.textAlign = 'left';

    /* the two light-beam gates */
    drawGate(ctx, xA, cy, 'gate A', S.t >= trig.tA, trig.tA);
    drawGate(ctx, xw(S.d), cy, 'gate B', S.t >= trig.tB, trig.tB);

    /* object (drawn at the exact contracted L; transverse height never contracts) */
    var noseM = v * S.t, rearM = noseM - L;
    var nosePx = xw(noseM), rearPx = xw(rearM);
    var objLen = Math.max(nosePx - rearPx, 4);
    var hPx = Math.max(10, OBJ_H * pxm);

    /* ghost of the proper length (what the crew measures) */
    var ghostRear = xw(noseM - S.L0);
    ctx.strokeStyle = 'rgba(141,153,173,.55)'; ctx.lineWidth = 1.3; ctx.setLineDash([5, 4]);
    roundRect(ctx, ghostRear, cy - 8 - hPx, Math.max(nosePx - ghostRear, 4), hPx, 5); ctx.stroke();
    ctx.setLineDash([]);
    if (nosePx - ghostRear > 70) {
      ctx.fillStyle = 'rgba(91,107,132,.85)'; ctx.font = '600 10.5px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center';
      ctx.fillText('crew measures L\u2080 = ' + U.fmt(S.L0, 0) + ' m', ghostRear + (nosePx - ghostRear) / 2, cy - 14 - hPx);
      ctx.textAlign = 'left';
    }

    /* body */
    ctx.fillStyle = CLR.blue; ctx.strokeStyle = CLR.blueDeep; ctx.lineWidth = 1.6;
    roundRect(ctx, rearPx, cy - 8 - hPx, objLen, hPx, 5); ctx.fill(); ctx.stroke();
    /* nose cone */
    ctx.fillStyle = CLR.blueDeep;
    ctx.beginPath();
    ctx.moveTo(nosePx, cy - 8 - hPx + hPx * 0.18);
    ctx.lineTo(nosePx + Math.min(16, objLen * 0.25), cy - 8 - hPx / 2);
    ctx.lineTo(nosePx, cy - 8 - hPx * 0.82);
    ctx.closePath(); ctx.fill();
    /* windows */
    if (objLen > 60) {
      ctx.fillStyle = '#fff';
      var nw = Math.max(2, Math.floor(objLen / 34));
      for (var i = 0; i < nw; i++) {
        var wx = rearPx + 10 + (i * (objLen - 24)) / nw;
        ctx.fillRect(wx, cy - 8 - hPx * 0.72, Math.min(11, objLen / 8), hPx * 0.3);
      }
    }
    /* wheels */
    if (objLen > 36) {
      ctx.fillStyle = CLR.ink;
      [rearPx + objLen * 0.22, rearPx + objLen * 0.78].forEach(function (wx) {
        ctx.beginPath(); ctx.arc(wx, cy - 4, 4.5, 0, Math.PI * 2); ctx.fill();
      });
    }

    /* contracted-length measure line above the object */
    var my = cy - 16 - hPx;
    ctx.strokeStyle = CLR.coralDeep; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(rearPx, my); ctx.lineTo(nosePx, my); ctx.stroke();
    [rearPx, nosePx].forEach(function (sx) {
      ctx.beginPath(); ctx.moveTo(sx, my - 4); ctx.lineTo(sx, my + 4); ctx.stroke();
    });
    ctx.fillStyle = CLR.coralDeep; ctx.font = '600 10.5px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center';
    ctx.fillText('drawn at L = L\u2080/\u03b3 = ' + U.fmt(L, 1) + ' m', rearPx + objLen / 2, my - 8);
    ctx.textAlign = 'left';

    /* speed label */
    ctx.fillStyle = CLR.soft; ctx.font = '600 10.5px ui-monospace, Consolas, monospace';
    ctx.fillText('v = ' + U.fmt(S.beta, 2) + ' c (constant)', 12, 20);

    if (G['sim-badge']) {
      G['sim-badge'].textContent = (S.done ? 'Complete' : S.running ? 'Running' : 'Paused') +
        ' \u00b7 v = ' + U.fmt(S.beta, 2) + 'c \u00b7 \u03b3 = ' + U.fmt(g, 3) +
        ' \u00b7 L = ' + U.fmt(L, 1) + ' m \u00b7 d = ' + U.fmt(S.d, 0) + ' m' +
        ' \u00b7 slow-motion \u00d7' + U.sci(DUR / (tPre() + tEnd()), 1);
    }
  }

  function drawGate(ctx, x, cy, label, fired, tFire) {
    var top = cy - 86, bot = cy + 12;
    /* posts */
    ctx.strokeStyle = CLR.ink; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bot); ctx.stroke();
    /* emitter / receiver boxes */
    ctx.fillStyle = CLR.ink;
    ctx.fillRect(x - 7, top - 8, 14, 10);
    ctx.fillRect(x - 7, bot - 2, 14, 10);
    /* the light beam */
    if (fired) {
      ctx.strokeStyle = CLR.coral; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, top + 3); ctx.lineTo(x, bot - 3); ctx.stroke();
      burst(ctx, x, cy - 34);
      ctx.fillStyle = CLR.coralDeep; ctx.font = '600 10.5px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center';
      ctx.fillText('FIRED t = ' + (isFinite(tFire) ? U.fmt(tFire * 1e9, 1) + ' ns' : '\u2014'), x, bot + 22);
      ctx.textAlign = 'left';
    } else {
      ctx.strokeStyle = 'rgba(255,107,80,.38)'; ctx.lineWidth = 2; ctx.setLineDash([3, 5]);
      ctx.beginPath(); ctx.moveTo(x, top + 3); ctx.lineTo(x, bot - 3); ctx.stroke();
      ctx.setLineDash([]);
    }
    /* label */
    ctx.fillStyle = CLR.ink; ctx.font = '600 10.5px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center';
    ctx.fillText(label, x, top - 16);
    ctx.textAlign = 'left';
  }

  function burst(ctx, x, y) {
    ctx.strokeStyle = CLR.coral; ctx.lineWidth = 2.4;
    for (var a = 0; a < 8; a++) {
      var ang = a * Math.PI / 4 + 0.39;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(ang) * 5, y + Math.sin(ang) * 5);
      ctx.lineTo(x + Math.cos(ang) * 12, y + Math.sin(ang) * 12);
      ctx.stroke();
    }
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
