/* Nerdlyy — Circular Motion Lab: top-view uniform circular motion with vectors. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.circular, K = N.labkit;
  var LAB = 'circular-motion';

  var S = {
    params: { r: 2, v: 4, m: 1 },
    theta: 0,           // current angle (rad)
    t: 0,
    running: false,
    trail: []           // recent positions for a faint motion trail
  };
  var G = {}, loop, graph;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'run', 'pause', 'reset',
     'm-t', 'm-f', 'm-omega', 'm-ac', 'm-fc',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('r', setP('r'), function (v) { return U.fmt(v, 1) + ' m'; });
    K.bindSlider('v', setP('v'), function (v) { return U.fmt(v, 1) + ' m/s'; });
    K.bindSlider('m', setP('m'), function (v) { return U.fmt(v, 1) + ' kg'; });

    loop = K.makeLoop({
      subDt: 1 / 240,
      step: function (dt) {
        var w = P.omega(S.params.v, S.params.r);
        S.theta += w * dt;
        S.t += dt;
        S.trail.push(S.theta);
        if (S.trail.length > 260) S.trail.shift();
        return true;
      },
      draw: draw
    });

    var btns = K.runButtons({
      onRun: function () { S.running = true; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else { S.running = true; loop.start(); }
        btns.set(S.running ? 'running' : 'paused'); draw();
      },
      onReset: function () {
        loop.stop(); S.running = false; S.theta = 0; S.t = 0; S.trail = [];
        btns.set('idle'); draw();
      }
    });
    btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var p = S.params;
        return { actual: P.fCentripetal(p.m, p.v, p.r), unit: 'N', digits: 2, note: 'F<sub>c</sub> = m v\u00b2/r with m = ' + U.fmt(p.m, 1) + ' kg, v = ' + U.fmt(p.v, 1) + ' m/s, r = ' + U.fmt(p.r, 1) + ' m.' };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Circular motion — check your understanding',
        questions: [
          {
            q: 'Keeping the radius fixed, you double the tangential speed. The centripetal acceleration',
            options: ['halves', 'doubles', 'quadruples', 'is unchanged'],
            answer: 2,
            explain: 'a<sub>c</sub> = v\u00b2/r, so v \u2192 2v gives a<sub>c</sub> \u2192 4a<sub>c</sub>. Watch the graph in the lab re-curve as you drag the speed slider.'
          },
          {
            q: 'At fixed speed, doubling the radius changes the centripetal acceleration to',
            options: ['a<sub>c</sub>/2', '2 a<sub>c</sub>', '4 a<sub>c</sub>', 'a<sub>c</sub>'],
            answer: 0,
            explain: 'a<sub>c</sub> = v\u00b2/r \u221d 1/r at fixed v. Doubling r halves the acceleration — although the period becomes longer too (T = 2\u03c0r/v).'
          },
          {
            q: '“Centripetal force” is best described as',
            options: ['a new fundamental force of nature', 'the role played by any real force pointing toward the centre', 'an outward push felt by the object', 'the net torque on the object'],
            answer: 1,
            explain: 'Centripetal force is a job description, not a new force: tension, friction, gravity or a normal force can supply the m v\u00b2/r that circular motion requires.'
          },
          {
            q: 'A stone (m = 0.2 kg) moves at 6 m/s on a 1.5 m string. The tension is about:',
            options: ['2.4 N', '4.8 N', '9.6 N', '0.8 N'],
            answer: 1,
            explain: 'T = F<sub>c</sub> = m v\u00b2/r = 0.2 \u00d7 36 / 1.5 = 4.8 N — the lesson\u2019s worked example.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    draw();
  });

  function setP(key) {
    return function (v) {
      S.params[key] = v;
      if (key === 'r' || key === 'v') S.trail = [];
      draw();
    };
  }

  function draw() {
    // measurements
    var p = S.params;
    var T = P.period(p.r, p.v), f = P.frequency(p.r, p.v);
    var w = P.omega(p.v, p.r), ac = P.aCentripetal(p.v, p.r), fc = P.fCentripetal(p.m, p.v, p.r);
    if (G['m-t']) {
      G['m-t'].innerHTML = U.fmt(T, 2) + ' <span class="unit">s</span>';
      G['m-f'].innerHTML = U.fmt(f, 2) + ' <span class="unit">Hz</span>';
      G['m-omega'].innerHTML = U.fmt(w, 2) + ' <span class="unit">rad/s</span>';
      G['m-ac'].innerHTML = U.fmt(ac, 1) + ' <span class="unit">m/s\u00b2</span>';
      G['m-fc'].innerHTML = U.fmt(fc, 1) + ' <span class="unit">N</span>';
    }

    // scene
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var cx = W / 2, cy = H / 2;
    var R = Math.min(W, H) * 0.36;          // pixel radius (fixed) — world radius shown by label
    var bx = cx + R * Math.cos(S.theta), by = cy + R * Math.sin(S.theta);

    // orbit path
    ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

    // centre
    ctx.fillStyle = '#4A5A75';
    ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();

    // radius line + label
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(bx, by); ctx.stroke();
    ctx.fillStyle = '#3E4F6D'; ctx.font = '11px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText('r = ' + U.fmt(p.r, 1) + ' m', (cx + bx) / 2 + (by < cy ? 14 : -14), (cy + by) / 2 - 6);

    // bob
    var bobR = 8 + 6 * Math.cbrt(p.m / 10);
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(bx, by, bobR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // velocity arrow: tangent (perpendicular to radius, direction of motion)
    var vScale = 11;
    var tx = -Math.sin(S.theta), ty = Math.cos(S.theta);
    arrow(ctx, bx, by, tx * p.v * vScale, ty * p.v * vScale, '#1E9E7B', 'v = ' + U.fmt(p.v, 1) + ' m/s');

    // centripetal arrow: toward centre
    var aScale = 10;
    var ux = (cx - bx) / R, uy = (cy - by) / R;
    arrow(ctx, bx, by, ux * ac * aScale, uy * ac * aScale, '#B07E00', 'a\u1d84 = ' + U.fmt(ac, 1) + ' m/s\u00b2');

    // legend
    ctx.font = '11.5px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillStyle = '#1E9E7B'; ctx.fillText('velocity (tangent)', 14, 22);
    ctx.fillStyle = '#B07E00'; ctx.fillText('centripetal acceleration', 14, 40);

    if (G['sim-badge']) {
      G['sim-badge'].textContent = S.running ? 'Moving · T = ' + U.fmt(T, 2) + ' s · \u03c9 = ' + U.fmt(w, 2) + ' rad/s'
        : 'Paused · press Run to move';
    }

    // graph: a_c vs v for current r
    if (graph) {
      var pts = [];
      for (var v = 1; v <= 20.001; v += 0.25) pts.push({ x: v, y: P.aCentripetal(v, p.r) });
      graph.setSeries([{ points: pts, color: '#FF6B50', label: 'a\u1d84 = v\u00b2/r (r = ' + U.fmt(p.r, 1) + ' m)' }], { xLabel: 'Speed v (m/s)', yLabel: 'a\u1d84 (m/s\u00b2)' });
      graph.setMarker(p.v, ac, '#172747');
      graph.draw();
    }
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
      ctx.textAlign = 'center';
      ctx.fillText(label, x + dx + Math.cos(ang) * 14, y + dy + Math.sin(ang) * 14 + 3);
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
