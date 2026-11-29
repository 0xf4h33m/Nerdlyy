/* Nerdlyy — Escape Velocity Lab: upward launch under inverse-square gravity,
   velocity-Verlet integration, KE+U energy bar with the escape threshold,
   planet presets, speed-time graph. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.escape, K = N.labkit;
  var LAB = 'escape-velocity';
  var PHYS_DT = 2;                        // integration step, s
  var R_OFF = 12;                         // display cut-off in planet radii

  var S = {
    planet: 'earth',
    vf: 100,                              // launch speed as % of v_esc
    m: 1000,
    ts: 3000,                             // time acceleration
    st: null,                             // integrator state {r, v, landed}
    t: 0,
    mode: 'idle',                         // idle | flying | paused | escaped | crashed
    maxR: 0,
    history: []
  };
  var G = {}, loop, graph;

  function planet() { return P.PLANETS[S.planet]; }
  function launchSpeed() { return (S.vf / 100) * P.escapeSpeed(planet().GM, planet().R); }

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'run', 'pause', 'reset', 'planet',
     'm-vesc', 'm-v0', 'm-v', 'm-h', 'm-apo', 'm-ke', 'm-u', 'm-e', 'm-t',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (G['planet']) G['planet'].addEventListener('change', function () {
      S.planet = G['planet'].value;
      resetSim();
    });
    K.bindSlider('vf', function (v) { S.vf = v; resetSim(); }, function (v) {
      var vs = P.escapeSpeed(planet().GM, planet().R);
      return v + '% = ' + U.fmt(v / 100 * vs / 1000, 2) + ' km/s';
    });
    K.bindSlider('mk', function (v) { S.m = v; draw(); }, function (v) { return U.fmt(v, 0) + ' kg'; });
    K.bindSlider('ts', function (v) { S.ts = v; draw(); }, function (v) { return U.fmt(v, 0) + '\u00d7'; });

    loop = K.makeLoop({
      subDt: 1 / 120,
      step: function (dt) {
        var p = planet();
        var phys = dt * S.ts;
        while (phys > 0) {
          var d = Math.min(PHYS_DT, phys);
          P.step(S.st, p.GM, p.R, d);
          S.t += d;
          phys -= d;
          if (S.st.r > S.maxR) S.maxR = S.st.r;
          if (S.st.landed) break;
        }
        if (S.history.length === 0 || S.t - S.history[S.history.length - 1].t > PHYS_DT * 8) {
          S.history.push({ t: S.t, v: S.st.v });
        }
        if (S.st.landed) {
          S.mode = 'crashed';
          U.toast('Fell back and landed. Maximum altitude: ' + U.fmt((S.maxR - p.R) / p.R, 2) +
            ' R — total energy was negative.', 'info');
          return false;
        }
        if (S.st.r >= R_OFF * p.R) {
          S.mode = 'escaped';
          U.toast('Escaped — crossed ' + R_OFF + ' R still climbing. It never comes back (E \u2265 0).', 'ok');
          return false;
        }
        return true;
      },
      draw: draw,
      onDone: function () { settle(); }
    });

    var btns = K.runButtons({
      onRun: function () {
        if (S.mode === 'escaped' || S.mode === 'crashed') resetSim();
        if (S.mode === 'paused') { S.mode = 'flying'; }
        else if (S.mode === 'idle') {
          var p = planet();
          S.st = { r: p.R, v: launchSpeed(), landed: false };
          S.t = 0; S.maxR = p.R; S.history = [];
          S.mode = 'flying';
        }
        loop.start();
        btns.set('running');
      },
      onPause: function () {
        if (S.mode === 'flying') { S.mode = 'paused'; loop.stop(); }
        else if (S.mode === 'paused') { S.mode = 'flying'; loop.start(); }
        btns.set(S.mode); draw();
      },
      onReset: function () { resetSim(); btns.set('idle'); }
    });
    btns.set('idle');

    function settle() {
      loop.stop();
      btns.set('idle');
      if (G['run']) G['run'].innerHTML = 'Launch again ' + U.icon('reset');
      draw();
    }
    S._settle = settle;

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: P.escapeSpeed(4.90e12, 1.737e6), unit: 'm/s', digits: 0,
          note: 'v<sub>esc</sub> = \u221a(2GM/R) = \u221a(2 \u00d7 4.90 \u00d7 10\u00b9\u00b2 / 1.737 \u00d7 10\u2076) = \u221a(5.64 \u00d7 10\u2076) \u2248 2375 m/s \u2014 small world, small threshold, which is why the Moon kept no atmosphere.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Escape velocity \u2014 check your understanding',
        questions: [
          {
            q: 'Earth’s escape speed is closest to:',
            options: ['7.91 km/s', '11.19 km/s', '9.81 km/s', '16.7 km/s'],
            answer: 1,
            explain: 'v<sub>esc</sub> = \u221a(2GM/R) = \u221a(2 \u00d7 3.986 \u00d7 10\u00b9\u2074 / 6.371 \u00d7 10\u2076) \u2248 11 186 m/s \u2248 11.19 km/s. The 7.91 km/s option is the surface circular-orbit speed.'
          },
          {
            q: 'If a planet’s circular-orbit speed at its surface is v, its escape speed is:',
            options: ['v', '√2 × v', '2 × v', 'v²'],
            answer: 1,
            explain: 'v<sub>esc</sub> = \u221a(2GM/R) = \u221a2 \u00b7 \u221a(GM/R) = \u221a2 \u00b7 v. Escape needs twice the energy per kilogram of orbiting, which is only a 41% speed increase because energy goes as v\u00b2.'
          },
          {
            q: 'Doubling the mass of the escaping projectile changes the required escape speed by:',
            options: ['it doubles', 'it halves', 'nothing at all — the mass cancels', 'it quadruples'],
            answer: 2,
            explain: 'The mass m cancels in \u00bdmv\u00b2 = GMm/R. A coin and a space station need the same launch speed from the same planet \u2014 only the energy bill differs (try the mass slider).'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    resetSim();
  });

  function resetSim() {
    if (loop) loop.stop();
    var p = planet();
    S.st = { r: p.R, v: launchSpeed(), landed: false };
    S.t = 0; S.maxR = p.R; S.history = []; S.mode = 'idle';
    if (G['run']) G['run'].innerHTML = 'Launch ' + U.icon('play');
    draw();
  }

  function draw() {
    var p = planet();
    var vesc = P.escapeSpeed(p.GM, p.R);
    var v0 = launchSpeed();
    var st = S.st || { r: p.R, v: 0 };
    var en = P.energies(S.m, st.v, p.GM, st.r);
    var eTot = en.ke + en.pe;
    var apo = P.apogee(p.R, v0, p.GM);

    if (G['m-vesc']) {
      G['m-vesc'].innerHTML = U.fmt(vesc, 0) + ' <span class="unit">m/s</span>';
      G['m-v0'].innerHTML = U.fmt(v0, 0) + ' <span class="unit">m/s</span> (' + S.vf + '%)';
      G['m-v'].innerHTML = U.fmt(st.v, 0) + ' <span class="unit">m/s</span>';
      G['m-h'].innerHTML = U.fmt((st.r - p.R) / p.R, 2) + ' <span class="unit">R</span>';
      G['m-apo'].innerHTML = isFinite(apo) ? U.fmt((apo - p.R) / p.R, 2) + ' <span class="unit">R</span>' : 'escapes';
      G['m-ke'].innerHTML = U.sci(en.ke, 3) + ' <span class="unit">J</span>';
      G['m-u'].innerHTML = U.sci(en.pe, 3) + ' <span class="unit">J</span>';
      G['m-e'].innerHTML = (eTot >= 0 ? '+' : '') + U.sci(eTot, 3) + ' <span class="unit">J</span>';
      G['m-t'].innerHTML = fmtTime(S.t);
    }

    drawScene(p, vesc, st, en, eTot);
    drawGraph();

    if (G['sim-badge']) {
      G['sim-badge'].textContent =
        S.mode === 'flying' ? 'Flying \u00b7 h = ' + U.fmt((st.r - p.R) / p.R, 2) + ' R \u00b7 v = ' + U.fmt(st.v, 0) + ' m/s \u00b7 t = ' + fmtTime(S.t)
        : S.mode === 'paused' ? 'Paused at h = ' + U.fmt((st.r - p.R) / p.R, 2) + ' R'
        : S.mode === 'escaped' ? 'Escaped \u00b7 never returns (E \u2265 0)'
        : S.mode === 'crashed' ? 'Fell back \u00b7 max altitude ' + U.fmt((S.maxR - p.R) / p.R, 2) + ' R'
        : 'Armed \u00b7 v\u2080 = ' + U.fmt(v0, 0) + ' m/s = ' + S.vf + '% of v_esc';
    }
  }

  function fmtTime(t) {
    if (t < 600) return U.fmt(t, 0) + ' s';
    if (t < 5400) return U.fmt(t / 60, 1) + ' min';
    return U.fmt(t / 3600, 1) + ' h';
  }

  function drawScene(p, vesc, st, en, eTot) {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx;
    ctx.clearRect(0, 0, F.w, F.h);
    var Wp = F.w, Hp = F.h;

    var cx = Wp * 0.40;
    var planetR = 58;
    var surfaceY = Hp - planetR - 26;
    var topY = 34;

    /* planet */
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = '#8DB5F4'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, surfaceY + planetR, planetR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '700 11px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(p.name, cx, surfaceY + planetR - 4);

    /* altitude ruler */
    ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 1;
    ctx.fillStyle = '#4A5A75'; ctx.font = '9.5px ui-monospace, monospace'; ctx.textAlign = 'right';
    for (var k = 0; k <= R_OFF; k += 2) {
      var yy = surfaceY - (k / R_OFF) * (surfaceY - topY);
      ctx.beginPath(); ctx.moveTo(cx - 84, yy); ctx.lineTo(cx - 76, yy); ctx.stroke();
      ctx.fillText(k + 'R', cx - 88, yy + 3);
    }
    /* dotted flight path */
    ctx.strokeStyle = 'rgba(23,39,71,.15)'; ctx.setLineDash([3, 5]);
    ctx.beginPath(); ctx.moveTo(cx, surfaceY); ctx.lineTo(cx, topY); ctx.stroke();
    ctx.setLineDash([]);

    /* escape threshold band on the ruler (apogee for sub-escape) */
    var v0 = launchSpeed();
    var apo = P.apogee(p.R, v0, p.GM);
    if (isFinite(apo) && apo < R_OFF * p.R) {
      var ay = surfaceY - ((apo - p.R) / p.R / R_OFF) * (surfaceY - topY);
      ctx.strokeStyle = '#A87B00'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(cx - 76, ay); ctx.lineTo(cx + 76, ay); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#A87B00'; ctx.font = '600 10px Segoe UI, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('predicted apogee ' + U.fmt((apo - p.R) / p.R, 2) + ' R', cx + 82, ay + 3);
    }

    /* the projectile */
    var py = surfaceY - ((st.r - p.R) / p.R / R_OFF) * (surfaceY - topY);
    var alive = S.mode !== 'crashed';
    if (alive) {
      ctx.fillStyle = '#FF6B50'; ctx.strokeStyle = '#172747'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, py, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      /* velocity arrow */
      var vs = 26 / vesc;
      arrow(ctx, cx, py, 0, -st.v * vs, '#1E9E7B', 2.2);
      ctx.fillStyle = '#1E9E7B'; ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'left';
      ctx.fillText(U.fmt(st.v, 0) + ' m/s', cx + 12, py - 8);
    } else {
      ctx.fillStyle = '#A87B00'; ctx.font = '600 11px Segoe UI, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('landed', cx, surfaceY + planetR + 16);
    }

    /* energy bar: KE up from zero, U below, E marker */
    var bx = Wp - 66, bw = 30, bTop = 44, bBot = Hp - 60;
    var scale = (0.5 * S.m * vesc * vesc * 1.3) / ((bBot - bTop) / 2);   // J per px
    var y0 = (bTop + bBot) / 2;
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(bx - 8, y0); ctx.lineTo(bx + bw + 8, y0); ctx.stroke();
    ctx.fillStyle = '#4A5A75'; ctx.font = '9px ui-monospace, monospace'; ctx.textAlign = 'right';
    ctx.fillText('E = 0 (escape)', bx - 12, y0 + 3);
    /* KE (above zero) */
    var kh = Math.min(en.ke / scale, (bBot - bTop) / 2 - 4);
    ctx.fillStyle = '#1E9E7B';
    ctx.fillRect(bx, y0 - kh, bw, kh);
    /* U (below zero) */
    var uh = Math.min(-en.pe / scale, (bBot - bTop) / 2 - 4);
    ctx.fillStyle = '#B07E00';
    ctx.fillRect(bx, y0, bw, uh);
    /* total E marker */
    var ey = U.clamp(y0 - eTot / scale, bTop - 2, bBot + 2);
    ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(bx - 7, ey); ctx.lineTo(bx + bw + 7, ey); ctx.stroke();
    ctx.fillStyle = '#E4573F'; ctx.font = '600 9.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('E', bx + bw / 2, ey - 6);
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 10px Segoe UI, sans-serif';
    ctx.fillText('KE \u2191 | U \u2193', bx + bw / 2 - 8, bBot + 16);

    /* v_esc card */
    var cw = 168, chh = 44, ox = 14, oy = 14;
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#E3E8F0'; ctx.lineWidth = 1.5;
    roundRect(ctx, ox, oy, cw, chh, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4A5A75'; ctx.font = '700 9px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('ESCAPE SPEED', ox + 10, oy + 15);
    ctx.fillStyle = '#E4573F'; ctx.font = '700 15px ui-monospace, monospace';
    ctx.fillText(U.fmt(vesc / 1000, 2) + ' km/s', ox + 10, oy + 34);
  }

  function drawGraph() {
    if (!graph) return;
    var pts = S.history;
    if (pts.length < 2) {
      graph.setSeries([{ points: [{ x: 0, y: launchSpeed() }, { x: 1, y: launchSpeed() }], color: '#FF6B50', label: 'v (m/s)' }],
        { xLabel: 'Time', yLabel: 'Speed v (m/s)' });
      graph.draw();
      return;
    }
    graph.setSeries([
      { points: pts.map(function (s) { return { x: s.t, y: s.v }; }), color: '#FF6B50', label: 'v (m/s)' }
    ], { xLabel: 'Time (s)', yLabel: 'Speed v (m/s)' });
    graph.setMarker(S.t, S.st.v, '#172747');
    graph.draw();
  }

  function arrow(ctx, x, y, dx, dy, color, width) {
    var len = Math.hypot(dx, dy);
    if (len < 3) return;
    var ang = Math.atan2(dy, dx), hs = Math.min(9, 3 + width * 1.8);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + dx, y + dy);
    ctx.lineTo(x + dx - hs * Math.cos(ang - 0.42), y + dy - hs * Math.sin(ang - 0.42));
    ctx.lineTo(x + dx - hs * Math.cos(ang + 0.42), y + dy - hs * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fill();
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
