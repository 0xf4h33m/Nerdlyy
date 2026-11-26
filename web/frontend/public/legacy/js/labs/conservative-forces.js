/* Nerdlyy — Conservative Forces Lab: a puck loops a two-ramp "roof" track.
   Frictionless, gravity returns every joule (round-trip W_g = 0); with
   friction, the loss is f × (distance slid) — the energy audit trail. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics['conservative-forces'], K = N.labkit;
  var LAB = 'conservative-forces';

  var S = {
    params: { m: 2, g: 9.8, h: 3, b1: 4, b2: 9, mu: 0, v0: 2 },
    st: { leg: 0, s: 0, v: 2, wG: 0, wF: 0 },
    legs: [],
    t: 0,
    mode: 'idle',
    history: []
  };
  var G = {}, loop, graph;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'run', 'pause', 'reset',
     'm-v', 'm-y', 'm-wg', 'm-wf', 'm-k', 'm-u', 'm-e', 'm-ediss', 'm-eq', 'm-status',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('m', setP('m'), function (v) { return U.fmt(v, 1) + ' kg'; });
    K.bindSlider('h', setP('h'), function (v) { return U.fmt(v, 1) + ' m'; });
    K.bindSlider('b1', setP('b1'), function (v) { return U.fmt(v, 1) + ' m'; });
    K.bindSlider('b2', setP('b2'), function (v) { return U.fmt(v, 1) + ' m'; });
    K.bindSlider('mu', setP('mu'), function (v) { return U.fmt(v, 3); });
    K.bindSlider('v0', setP('v0'), function (v) { return U.fmt(v, 1) + ' m/s'; });

    loop = K.makeLoop({
      subDt: 1 / 240,
      step: function (dt) {
        S.t += dt;
        return P.step(S.st, S.legs, S.params, dt);
      },
      draw: draw,
      onDone: function () {
        S.mode = 'done';
        var st = S.st, p = S.params;
        if (st.leg >= S.legs.length) {
          U.toast('Round trip complete: W_gravity = ' + U.fmt(st.wG, 1) + ' J (exactly zero-ish: gravity gave it all back)' +
            (Math.abs(st.wF) > 0.001 ? ', W_friction = ' + U.fmt(st.wF, 1) + ' J kept.' : ', no friction at all.'), 'ok');
        } else {
          var y = P.heightAt(st, S.legs, p);
          U.toast('The puck stopped on the ' + S.legs[st.leg].name + ' at height ' + U.fmt(y, 2) + ' m. Friction kept ' + U.fmt(Math.abs(st.wF), 1) + ' J.', 'warn');
        }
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
        var a = P.analyze(S.params);
        return {
          actual: a.makesItBack ? a.vReturn : 0, unit: 'm/s', digits: 2,
          note: a.makesItBack
            ? 'Round-trip loss = \u03bc m g \u00d7 2(b\u2081+b\u2082) = ' + U.fmt(a.lossFullLoop, 2) + ' J, so v\u00b2 = v\u2080\u00b2 \u2212 2\u03bcg\u00b7(2(b\u2081+b\u2082)).'
            : 'The friction loss (' + U.fmt(a.lossFullLoop, 1) + ' J) exceeds the available energy, so the puck never makes it back \u2014 the answer is 0.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Conservative vs non-conservative \u2014 check your understanding',
        questions: [
          {
            q: 'The puck slides the whole loop frictionlessly and returns to A. The total work gravity did over the round trip is:',
            options: ['+mgh', '\u2212mgh', '0 J', 'it depends on which ramps it used'],
            answer: 2,
            explain: 'Descending gives +mgh, climbing back takes \u2212mgh: the sum is zero on every closed loop, whatever the ramps. That is the round-trip test for a conservative force.'
          },
          {
            q: 'With friction on, the same loop costs W_f = \u2212f \u00d7 L where L is:',
            options: ['the straight-line distance A to B', 'the net displacement (zero)', 'the total path length actually slid', 'the height h'],
            answer: 2,
            explain: 'Friction charges by the metre: every metre of ramp and floor slid removes f\u00b7(1 m) of energy. Path length \u2014 not displacement \u2014 sets the bill, which is exactly why friction is non-conservative.'
          },
          {
            q: 'Why can we define a potential energy for gravity but not for friction?',
            options: ['Gravity is stronger', 'Gravity\u2019s work between two points is path-independent, so a single stored value per configuration makes sense', 'Friction acts only on moving bodies', 'Potential energy is only a convention'],
            answer: 1,
            explain: 'A store must have one balance per configuration. If the work depended on the route taken (as friction\u2019s does), \u201cthe energy stored at height h\u201d would have no unique answer \u2014 so no potential energy can be defined.'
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
    return function (v) { S.params[key] = v; resetSim(); };
  }

  function resetSim() {
    if (loop) loop.stop();
    S.legs = P.loopLegs(S.params);
    S.st = { leg: 0, s: 0, v: S.params.v0, wG: 0, wF: 0 };
    S.t = 0; S.mode = 'idle'; S.history = [];
    draw();
  }

  function puckWorldPos() {
    var p = S.params, st = S.st;
    if (st.leg === 0) {
      var f = st.s / S.legs[0].len;
      return { x: f * p.b1, y: p.h * (1 - f), tx: p.b1, ty: -p.h };
    }
    if (st.leg === 1) {
      return { x: p.b1 - st.s, y: 0, tx: -1, ty: 0 };
    }
    var f2 = st.leg >= 2 ? st.s / S.legs[2].len : 1;
    return { x: -p.b2 * (1 - f2), y: p.h * f2, tx: p.b2, ty: p.h };
  }

  function draw() {
    var p = S.params, st = S.st;
    var y = P.heightAt(st, S.legs, p);
    var k = 0.5 * p.m * st.v * st.v;
    var u = p.m * p.g * y;
    var e = k + u;
    var e0 = 0.5 * p.m * p.v0 * p.v0 + p.m * p.g * p.h;
    var ediss = -st.wF;
    var dK = k - 0.5 * p.m * p.v0 * p.v0;

    if (S.mode === 'running' && (S.history.length === 0 || S.t - S.history[S.history.length - 1].t > 0.03)) {
      S.history.push({ t: S.t, k: k, u: u, e: e });
    }

    if (G['m-v']) {
      G['m-v'].innerHTML = U.fmt(st.v, 2) + ' <span class="unit">m/s</span>';
      G['m-y'].innerHTML = U.fmt(y, 2) + ' <span class="unit">m</span>';
      G['m-wg'].innerHTML = U.fmt(st.wG, 1) + ' <span class="unit">J</span>';
      G['m-wf'].innerHTML = U.fmt(st.wF, 1) + ' <span class="unit">J</span>';
      G['m-k'].innerHTML = U.fmt(k, 1) + ' <span class="unit">J</span>';
      G['m-u'].innerHTML = U.fmt(u, 1) + ' <span class="unit">J</span>';
      G['m-e'].innerHTML = U.fmt(e, 1) + ' <span class="unit">J</span>';
      G['m-ediss'].innerHTML = U.fmt(ediss, 1) + ' <span class="unit">J</span>';
      var d = st.wG + st.wF - dK;
      G['m-eq'].innerHTML = Math.abs(d) < 0.05
        ? '<span style="color:var(--ok)">Audit closes: W_g + W_f = \u0394K \u2713 (diff ' + U.fmt(Math.abs(d), 2) + ' J) \u00b7 E + E_diss = E\u2080 \u2713</span>'
        : 'diff ' + U.fmt(d, 2) + ' J';
      var legName = st.leg >= S.legs.length ? 'returned to A' : S.legs[st.leg].name;
      G['m-status'].textContent = (st.v <= 0.001 ? 'stopped on: ' : 'on: ') + legName;
    }

    drawScene();
    if (graph) {
      var tShow = Math.max(S.t, 0.5);
      var series = [];
      var kPts = S.history.map(function (h) { return { x: h.t, y: h.k }; });
      var uPts = S.history.map(function (h) { return { x: h.t, y: h.u }; });
      var ePts = S.history.map(function (h) { return { x: h.t, y: h.e }; });
      if (kPts.length > 1) series.push({ points: kPts, color: '#1E9E7B', label: 'KE' });
      if (uPts.length > 1) series.push({ points: uPts, color: '#B07E00', label: 'PE' });
      if (ePts.length > 1) series.push({ points: ePts, color: '#FF6B50', label: 'KE+PE (mechanical)', dashed: true });
      series.push({ points: [{ x: 0, y: e0 }, { x: tShow, y: e0 }], color: '#4A5A75', label: 'start energy' });
      graph.setSeries(series, { xLabel: 'Time (s)', yLabel: 'Energy (J)' });
      graph.setMarker(S.t, e, '#172747');
      graph.draw();
    }

    if (G['sim-badge']) {
      G['sim-badge'].textContent =
        S.mode === 'running' ? 't = ' + U.fmt(S.t, 2) + ' s \u00b7 v = ' + U.fmt(st.v, 2) + ' m/s \u00b7 W_f = ' + U.fmt(st.wF, 1) + ' J'
        : S.mode === 'paused' ? 'Paused at t = ' + U.fmt(S.t, 2) + ' s'
        : S.mode === 'done' ? (st.leg >= S.legs.length ? 'Back at A \u00b7 v = ' + U.fmt(st.v, 2) + ' m/s' : 'Stopped on the ' + (S.legs[st.leg] ? S.legs[st.leg].name : 'track'))
        : 'Ready \u00b7 release from A at ' + U.fmt(p.v0, 1) + ' m/s';
    }
  }

  function drawScene() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var p = S.params;
    var worldW = p.b1 + p.b2;
    var padL = 54, padR = 24, padT = 34, groundY = H - 46;
    function wx(x) { return padL + ((x + p.b2) / worldW) * (W - padL - padR); }
    function wy(y) { return groundY - (y / p.h) * (groundY - padT); }

    var ax = wx(0), ay = wy(p.h);
    var bx = wx(p.b1), by = wy(0);
    var bpx = wx(-p.b2), bpy = wy(0);

    /* track */
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(bpx, bpy); ctx.lineTo(ax, ay); ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(bpx, bpy); ctx.lineTo(bx, by); ctx.stroke();

    /* friction tint on the whole track when mu > 0 */
    if (p.mu > 0.0005) {
      ctx.strokeStyle = 'rgba(255,209,102,.55)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bpx, bpy); ctx.lineTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      ctx.lineCap = 'butt';
    }

    /* ground ruler */
    ctx.fillStyle = '#4A5A75'; ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'center';
    for (var m = -Math.floor(p.b2); m <= Math.ceil(p.b1); m++) {
      if (m === 0) continue;
      ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(wx(m), groundY + 4); ctx.lineTo(wx(m), groundY + 9); ctx.stroke();
      if (Math.abs(m) % 3 === 0) ctx.fillText(m + ' m', wx(m), groundY + 21);
    }

    /* labels A, B, B' */
    ctx.font = '700 12px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#172747';
    ctx.fillText('A', ax, ay - 12);
    ctx.fillStyle = '#3E4F6D';
    ctx.fillText('B', bx + 12, by + 16);
    ctx.fillText('B\u2032', bpx - 12, bpy + 16);
    /* height marker at A */
    ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bpx, ay); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#3E4F6D'; ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'right';
    ctx.fillText('h = ' + U.fmt(p.h, 1) + ' m', bpx - 6, ay + 3);

    /* ramp annotations */
    ctx.font = '600 10px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#E4573F';
    ctx.fillText('steep ramp (' + U.fmt(S.legs[0].len, 1) + ' m)', (ax + bx) / 2 + 14, (ay + by) / 2 + 14);
    ctx.fillStyle = '#5B8DEF';
    ctx.fillText('shallow ramp (' + U.fmt(S.legs[2].len, 1) + ' m)', (ax + bpx) / 2 - 14, (ay + bpy) / 2 + 16);
    ctx.fillStyle = '#4A5A75';
    ctx.fillText('flat floor', (bx + bpx) / 2, groundY + 34);

    /* puck */
    var pos = puckWorldPos();
    var px = wx(pos.x), py = wy(pos.y);
    var tl = Math.sqrt(pos.tx * pos.tx + pos.ty * pos.ty) || 1;
    var ux = pos.tx / tl, uyv = -pos.ty / tl;   // screen-space tangent (unit)
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px, py, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '600 8.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('puck', px, py + 3);

    /* velocity arrow along the track */
    if (S.st.v > 0.05) {
      var vs = Math.min(85, 12 + S.st.v * 18);
      drawArrow(ctx, px + ux * 12, py + uyv * 12, px + ux * (12 + vs), py + uyv * (12 + vs), '#1E9E7B', 2.6);
    }
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, width) {
    var dx = x2 - x1, dy = y2 - y1, len = Math.sqrt(dx * dx + dy * dy);
    if (len < 2) return;
    var ang = Math.atan2(dy, dx), hs = Math.min(9, 3 + width * 1.6);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - dx / len * hs, y2 - dy / len * hs); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hs * Math.cos(ang - 0.42), y2 - hs * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - hs * Math.cos(ang + 0.42), y2 - hs * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fill();
  }
})(window.NERDLYY = window.NERDLYY || {});
