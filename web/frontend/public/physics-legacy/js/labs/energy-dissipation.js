/* Nerdlyy — Energy Dissipation Lab: hill + rough flat track with live
   KE/PE/thermal bars and the E_diss = μmg·d ledger; plus a quadratic-drag
   terminal-velocity fall mode. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.dissipation, K = N.labkit;
  var LAB = 'energy-dissipation';

  var S = {
    mode: 'track',                        // 'track' | 'drag'
    track: { m: 2, h: 5, thetaDeg: 30, mu: 0.4, g: 9.8 },
    drag: { m: 70, k: 0.35, H: 500, g: 9.8 },
    s: 0, t: 0,
    mode_run: 'idle',                     // idle | running | paused | done
    history: []
  };
  var G = {}, loop, graph;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'run', 'pause', 'reset', 'mode-track', 'mode-drag',
     'track-controls', 'drag-controls', 'track-readouts', 'drag-readouts',
     'm-v', 'm-y', 'm-ke', 'm-pe', 'm-th', 'm-d', 'm-e', 'm-stop',
     'd-y', 'd-v', 'd-vt', 'd-ke', 'd-pe', 'd-th', 'd-f',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('m', setTP('m', 1, ' kg'), function (v) { return U.fmt(v, 1) + ' kg'; });
    K.bindSlider('h', setTP('h', 1, ' m'), function (v) { return U.fmt(v, 1) + ' m'; });
    K.bindSlider('th', setTP('thetaDeg', 0, '°'), function (v) { return U.fmt(v, 0) + '\u00b0'; });
    K.bindSlider('mu', setTP('mu', 2, ''), function (v) { return U.fmt(v, 2); });
    K.bindSlider('dm', function (v) { S.drag.m = v; resetSim(); }, function (v) { return U.fmt(v, 0) + ' kg'; });
    K.bindSlider('dk', function (v) { S.drag.k = v; resetSim(); }, function (v) { return U.fmt(v, 2) + ' kg/m'; });
    K.bindSlider('dh', function (v) { S.drag.H = v; resetSim(); }, function (v) { return U.fmt(v, 0) + ' m'; });

    if (G['mode-track']) G['mode-track'].addEventListener('click', function () { setMode('track'); });
    if (G['mode-drag']) G['mode-drag'].addEventListener('click', function () { setMode('drag'); });

    loop = K.makeLoop({
      subDt: 1 / 240,
      step: function (dt) {
        S.t += dt;
        if (S.mode === 'track') {
          var st = P.trackState(S.track, S.s);
          S.s += st.v * dt;
          if (st.phase === 'stopped') {
            S.mode_run = 'done';
            U.toast('Stopped: all ' + U.fmt(S.track.m * 9.8 * S.track.h, 0) + ' J of mechanical energy is now thermal \u2014 the audit balances.', 'ok');
            return false;
          }
          if (S.s > worldW() + 2) {
            S.mode_run = 'done';
            U.toast('Frictionless flat: with \u03bc = 0 the ledger never grows \u2014 the ball slides forever.', 'info');
            return false;
          }
        } else {
          var y = P.yAt(S.drag.m, S.drag.k, S.drag.g, S.t);
          if (y >= S.drag.H) {
            S.mode_run = 'done';
            U.toast('Landed at v = ' + U.fmt(P.vAt(S.drag.m, S.drag.k, S.drag.g, S.t), 1) +
              ' m/s after falling ' + U.fmt(S.drag.H, 0) + ' m.', 'ok');
            return false;
          }
        }
        var en = energiesNow();
        if (S.history.length === 0 || S.t - S.history[S.history.length - 1].t > 0.04) {
          S.history.push({ t: S.t, ke: en.ke, pe: en.pe, th: en.thermal });
        }
        return true;
      },
      draw: draw,
      onDone: function () { settle(); }
    });

    var btns = K.runButtons({
      onRun: function () {
        if (S.mode_run === 'done') resetSim();
        S.mode_run = 'running';
        loop.start();
        btns.set('running');
      },
      onPause: function () {
        if (S.mode_run === 'running') { S.mode_run = 'paused'; loop.stop(); }
        else if (S.mode_run === 'paused') { S.mode_run = 'running'; loop.start(); }
        btns.set(S.mode_run); draw();
      },
      onReset: function () { resetSim(); btns.set('idle'); }
    });
    btns.set('idle');

    function settle() {
      loop.stop();
      btns.set('idle');
      if (G['run']) G['run'].innerHTML = 'Run again ' + U.icon('reset');
      draw();
    }

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: P.bottomSpeed(5, 9.8), unit: 'm/s', digits: 2,
          note: 'v = \u221a(2gh) = \u221a(2 \u00d7 9.8 \u00d7 5) = \u221a98 = 9.90 m/s \u2014 mass does not appear. On a \u03bc = 0.4 flat, those 98 J (for 2 kg) become heat over exactly 12.5 m.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Energy dissipation \u2014 check your understanding',
        questions: [
          {
            q: 'A 2 kg block slides from rest down a frictionless 5.0 m ramp onto a rough floor where it stops (g = 9.8 m/s²). The total energy dissipated is:',
            options: ['10 J', '98 J', 'it depends on μ', 'zero — energy is conserved'],
            answer: 1,
            explain: 'Every joule of the initial PE = mgh = 2 \u00d7 9.8 \u00d7 5 = 98 J ends up dissipated once the block stops. Total energy is conserved \u2014 98 J of it is now heat; \u03bc only decides how far the block slides.'
          },
          {
            q: 'The block arrives at the bottom of the frictionless 5.0 m ramp with a speed of about:',
            options: ['5.0 m/s', '9.9 m/s', '22 m/s', 'it depends on the mass'],
            answer: 1,
            explain: 'v = \u221a(2gh) = \u221a(2 \u00d7 9.8 \u00d7 5) = \u221a98 \u2248 9.9 m/s \u2014 mass-independent, like every ideal drop.'
          },
          {
            q: 'A skydiver falls at constant terminal velocity. The rate at which gravity supplies energy compares with the rate drag removes it as:',
            options: ['gravity supplies more', 'drag removes more', 'exactly equal', 'both are zero'],
            answer: 2,
            explain: 'Constant speed means no energy is accumulating in the body, so the flows must match: P_gravity = mg\u00b7v_term equals P_drag exactly. Terminal velocity is an energy steady state \u2014 watch the thermal column grow at a constant rate in the lab.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    resetSim();
  });

  function setTP(key, digits, unit) {
    return function (v) {
      S.track[key] = v;
      resetSim();
    };
  }

  function setMode(m) {
    S.mode = m;
    if (G['track-controls']) G['track-controls'].style.display = m === 'track' ? '' : 'none';
    if (G['drag-controls']) G['drag-controls'].style.display = m === 'drag' ? '' : 'none';
    if (G['track-readouts']) G['track-readouts'].style.display = m === 'track' ? '' : 'none';
    if (G['drag-readouts']) G['drag-readouts'].style.display = m === 'drag' ? '' : 'none';
    if (G['mode-track']) G['mode-track'].className = 'btn btn-sm ' + (m === 'track' ? 'btn-primary' : 'btn-ghost');
    if (G['mode-drag']) G['mode-drag'].className = 'btn btn-sm ' + (m === 'drag' ? 'btn-primary' : 'btn-ghost');
    resetSim();
  }

  function resetSim() {
    if (loop) loop.stop();
    S.t = 0; S.s = 0; S.mode_run = 'idle'; S.history = [];
    if (G['run']) G['run'].innerHTML = 'Run ' + U.icon('play');
    draw();
  }

  function settle() {
    loop.stop();
    if (G['run']) { G['run'].innerHTML = 'Run again ' + U.icon('reset'); G['run'].disabled = false; }
    if (G['pause']) G['pause'].disabled = true;
    draw();
  }

  function worldW() {
    var t = S.track;
    var base = t.h / Math.tan(t.thetaDeg * Math.PI / 180);
    var dStop = t.mu > 0 ? P.flatDistance(t.h, t.mu) : 25;
    return base + Math.min(dStop, 60) + (t.mu > 0 && dStop <= 60 ? 3 : 0);
  }

  function energiesNow() {
    if (S.mode === 'track') {
      var st = P.trackState(S.track, S.s);
      return { ke: st.ke, pe: st.pe, thermal: st.thermal, v: st.v, y: st.y, flat: st.flat, phase: st.phase };
    }
    var en = P.fallEnergies(S.drag.m, S.drag.k, S.drag.g, S.t);
    return {
      ke: en.ke, pe: S.drag.m * S.drag.g * (S.drag.H - en.y), thermal: en.thermal,
      v: en.v, y: en.y, phase: en.y >= S.drag.H ? 'stopped' : 'falling'
    };
  }

  function draw() {
    var en = energiesNow();
    var eTot = en.ke + en.pe + en.thermal;

    if (S.mode === 'track') drawTrack(en, eTot); else drawDrag(en, eTot);
    drawGraph(en);

    if (G['sim-badge']) {
      G['sim-badge'].textContent =
        S.mode_run === 'running' ? (S.mode === 'track'
          ? 'Sliding \u00b7 v = ' + U.fmt(en.v, 1) + ' m/s \u00b7 E_diss = ' + U.fmt(en.thermal, 1) + ' J'
          : 'Falling \u00b7 v = ' + U.fmt(en.v, 1) + ' m/s \u00b7 v_t = ' + U.fmt(P.vTerm(S.drag.m, S.drag.k, S.drag.g), 1) + ' m/s')
        : S.mode_run === 'paused' ? 'Paused at t = ' + U.fmt(S.t, 2) + ' s'
        : S.mode_run === 'done' ? (S.mode === 'track'
          ? (en.phase === 'stopped' ? 'Stopped \u00b7 all mechanical energy is thermal' : 'Off-screen \u00b7 frictionless: slides forever')
          : 'Landed')
        : 'Ready \u00b7 press Run';
    }
  }

  function drawTrack(en, eTot) {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var t = S.track;
    var x0 = 30, groundY = H - 78;
    var base = t.h / Math.tan(t.thetaDeg * Math.PI / 180);
    var wW = worldW();
    var scale = (W * 0.68 - x0) / wW;
    var topY = groundY - Math.max(40, t.h * scale);

    /* hill (frictionless) */
    ctx.fillStyle = '#E7ECF4';
    ctx.beginPath();
    ctx.moveTo(x0, topY); ctx.lineTo(x0 + base * scale, groundY); ctx.lineTo(x0, groundY);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#1E9E7B'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x0, topY); ctx.lineTo(x0 + base * scale, groundY); ctx.stroke();
    ctx.fillStyle = '#1E9E7B'; ctx.font = '600 10px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('hill \u00b7 frictionless \u00b7 h = ' + U.fmt(t.h, 1) + ' m', x0 + 8, topY + 16);

    /* flat with friction */
    ctx.strokeStyle = '#A87B00'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x0 + base * scale, groundY); ctx.lineTo(W - 24, groundY); ctx.stroke();
    /* heat ticks: one per metre already travelled */
    var st = P.trackState(t, S.s);
    var startX = x0 + base * scale;
    ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2;
    for (var mIdx = 1; mIdx <= Math.floor(st.flat); mIdx++) {
      var hx = startX + mIdx * scale;
      if (hx > W - 30) break;
      ctx.globalAlpha = 0.25 + 0.5 * Math.min(1, st.flat - mIdx);
      ctx.beginPath(); ctx.moveTo(hx, groundY + 5); ctx.lineTo(hx, groundY + 13); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#A87B00'; ctx.font = '600 10px Segoe UI, sans-serif';
    ctx.fillText('flat \u00b7 \u03bc = ' + U.fmt(t.mu, 2) + ' \u00b7 f = \u03bcmg = ' + U.fmt(P.frictionForce(t.mu, t.m, 9.8), 1) + ' N', startX + 8, groundY + 30);

    /* distance ruler on the flat */
    ctx.fillStyle = '#4A5A75'; ctx.font = '9px ui-monospace, monospace'; ctx.textAlign = 'center';
    var dStop = t.mu > 0 ? P.flatDistance(t.h, t.mu) : Infinity;
    var step = dStop <= 16 ? 2 : dStop <= 40 ? 5 : 10;
    for (var d = 0; d <= Math.min(wW - base, 62); d += step) {
      var rx = startX + d * scale;
      if (rx > W - 26) break;
      ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(rx, groundY); ctx.lineTo(rx, groundY + 6); ctx.stroke();
      ctx.fillText(d + ' m', rx, groundY + 42);
    }
    /* stopping-point flag */
    if (isFinite(dStop) && startX + dStop * scale < W - 26) {
      var fx = startX + dStop * scale;
      ctx.strokeStyle = '#9DD9C7'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(fx, groundY); ctx.lineTo(fx, groundY - 24); ctx.stroke();
      ctx.fillStyle = '#9DD9C7';
      ctx.beginPath(); ctx.moveTo(fx, groundY - 24); ctx.lineTo(fx + 12, groundY - 20); ctx.lineTo(fx, groundY - 16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3E4F6D'; ctx.font = '9.5px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText('d = h/\u03bc = ' + U.fmt(dStop, 1) + ' m', fx, groundY - 30);
    }

    /* the ball */
    var slopeLen = t.h / Math.sin(t.thetaDeg * Math.PI / 180);
    var bx, by;
    if (S.s <= slopeLen) {
      var f = S.s / slopeLen;
      bx = x0 + (base * scale) * f;
      by = topY + (groundY - topY) * f;
    } else {
      bx = startX + st.flat * scale;
      by = groundY;
    }
    var br = 8 + 5 * Math.cbrt(t.m / 5);
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(bx, by - br, br, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    /* ledger text */
    ctx.fillStyle = '#3E4F6D'; ctx.font = '10.5px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('Ledger: E_diss = \u03bcmg\u00b7d = ' + U.fmt(t.mu, 2) + ' \u00d7 ' + U.fmt(t.m * 9.8, 1) +
      ' N \u00d7 ' + U.fmt(st.flat, 1) + ' m = ' + U.fmt(en.thermal, 1) + ' J', x0, H - 14);

    /* energy bars */
    drawBars(ctx, W, H, en, eTot, t.m * 9.8 * t.h);

    /* readouts */
    if (G['m-v']) {
      G['m-v'].innerHTML = U.fmt(en.v, 2) + ' <span class="unit">m/s</span>';
      G['m-y'].innerHTML = U.fmt(en.y, 2) + ' <span class="unit">m</span>';
      G['m-ke'].innerHTML = U.fmt(en.ke, 1) + ' <span class="unit">J</span>';
      G['m-pe'].innerHTML = U.fmt(en.pe, 1) + ' <span class="unit">J</span>';
      G['m-th'].innerHTML = U.fmt(en.thermal, 1) + ' <span class="unit">J</span>';
      G['m-d'].innerHTML = U.fmt(st.flat, 2) + ' <span class="unit">m</span>';
      G['m-e'].innerHTML = U.fmt(eTot, 1) + ' <span class="unit">J</span>';
      G['m-stop'].innerHTML = isFinite(dStop) ? U.fmt(dStop, 1) + ' <span class="unit">m</span>' : 'never';
    }
  }

  function drawDrag(en, eTot) {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var d = S.drag;
    var vt = P.vTerm(d.m, d.k, d.g);

    var groundY = H - 60;
    var topY = 40;
    var cx = W * 0.34;
    function ay(y) { return groundY - (y / d.H) * (groundY - topY); }

    /* altitude ruler */
    ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 1;
    ctx.fillStyle = '#4A5A75'; ctx.font = '9.5px ui-monospace, monospace'; ctx.textAlign = 'right';
    var step = d.H > 600 ? 200 : 100;
    for (var a = 0; a <= d.H; a += step) {
      var yy = ay(a);
      ctx.beginPath(); ctx.moveTo(cx - 62, yy); ctx.lineTo(cx - 54, yy); ctx.stroke();
      ctx.fillText(a + ' m', cx - 66, yy + 3);
    }
    /* ground */
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 80, groundY); ctx.lineTo(cx + 80, groundY); ctx.stroke();

    /* terminal-velocity marker line */
    var vty = ay(vt * vt / d.g * 1.6);           // altitude where v ~ v_t reached
    ctx.strokeStyle = '#A87B00'; ctx.setLineDash([6, 4]); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(cx - 54, vty); ctx.lineTo(cx + 54, vty); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#A87B00'; ctx.font = '600 10px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('v \u2248 v_t = ' + U.fmt(vt, 1) + ' m/s below here', cx - 50, vty - 6);

    /* skydiver */
    var py = ay(Math.min(en.y, d.H));
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, py, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    /* weight arrow down */
    arrow(ctx, cx + 22, py, 0, Math.min(52, d.m * d.g / 24), '#B07E00', 2.2);
    ctx.fillStyle = '#B07E00'; ctx.font = '9.5px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('mg = ' + U.fmt(d.m * d.g, 0) + ' N', cx + 30, py + 20);
    /* drag arrow up, grows with v */
    var fDrag = d.k * en.v * en.v;
    arrow(ctx, cx - 22, py, 0, -Math.min(52, fDrag / 24), '#5B8DEF', 2.2);
    ctx.fillStyle = '#5B8DEF';
    ctx.fillText('kv\u00b2 = ' + U.fmt(fDrag, 0) + ' N', cx - 100, py - 12);

    /* energy bars */
    drawBars(ctx, W, H, en, eTot, d.m * d.g * d.H);

    /* readouts */
    if (G['d-y']) {
      G['d-y'].innerHTML = U.fmt(en.y, 1) + ' <span class="unit">m</span>';
      G['d-v'].innerHTML = U.fmt(en.v, 2) + ' <span class="unit">m/s</span>';
      G['d-vt'].innerHTML = U.fmt(vt, 2) + ' <span class="unit">m/s</span>';
      G['d-ke'].innerHTML = U.fmt(en.ke, 0) + ' <span class="unit">J</span>';
      G['d-pe'].innerHTML = U.fmt(en.pe, 0) + ' <span class="unit">J</span>';
      G['d-th'].innerHTML = U.fmt(en.thermal, 0) + ' <span class="unit">J</span>';
      G['d-f'].innerHTML = U.fmt(fDrag, 0) + ' <span class="unit">N</span>';
    }
  }

  function drawBars(ctx, W, H, en, eTot, eMax) {
    var barX = W * 0.72, barW = Math.min(34, W * 0.06), gap = Math.min(22, W * 0.04);
    var barTop = 54, barBottom = H - 96;
    var mx = Math.max(eTot, eMax, 1);
    ctx.fillStyle = '#4A5A75'; ctx.font = '700 9.5px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('ENERGY AUDIT (total ' + U.fmt(eTot, 0) + ' J)', barX, 40);
    var bars = [
      { label: 'KE', val: en.ke, color: '#1E9E7B' },
      { label: 'PE', val: en.pe, color: '#B07E00' },
      { label: 'Thermal', val: en.thermal, color: '#FF6B50' }
    ];
    bars.forEach(function (b, i) {
      var x = barX + i * (barW + gap);
      var hh = (b.val / mx) * (barBottom - barTop);
      ctx.fillStyle = 'rgba(23,39,71,.05)';
      ctx.fillRect(x, barTop, barW, barBottom - barTop);
      ctx.fillStyle = b.color;
      ctx.fillRect(x, barBottom - hh, barW, hh);
      ctx.fillStyle = '#3E4F6D'; ctx.font = '600 10px Segoe UI, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(b.label, x + barW / 2, barBottom + 14);
      ctx.font = '9px ui-monospace, monospace';
      ctx.fillText(U.fmt(b.val, 0) + ' J', x + barW / 2, barBottom + 27);
    });
    /* total line */
    ctx.strokeStyle = '#172747'; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(barX - 4, barTop - 6); ctx.lineTo(barX + 2 * (barW + gap) + barW + 4, barTop - 6); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#172747'; ctx.font = '600 9px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('KE + PE + E_diss = constant', barX + barW + gap, barTop - 12);
  }

  function drawGraph(en) {
    if (!graph) return;
    if (S.history.length < 2) {
      graph.setSeries([{ points: [{ x: 0, y: 0 }, { x: 1, y: 0 }], color: '#FF6B50', label: '' }], { xLabel: '', yLabel: '' });
      graph.draw();
      return;
    }
    var series = [
      { points: S.history.map(function (s) { return { x: s.t, y: s.ke }; }), color: '#1E9E7B', label: 'KE' },
      { points: S.history.map(function (s) { return { x: s.t, y: s.pe }; }), color: '#B07E00', label: 'PE' },
      { points: S.history.map(function (s) { return { x: s.t, y: s.th }; }), color: '#FF6B50', label: 'Thermal E_diss' }
    ];
    graph.setSeries(series, { xLabel: 'Time (s)', yLabel: 'Energy (J)' });
    graph.setMarker(S.t, en.thermal, '#172747');
    graph.draw();
  }

  function arrow(ctx, x, y, dx, dy, color, width) {
    var len = Math.hypot(dx, dy);
    if (len < 2) return;
    var ang = Math.atan2(dy, dx), hs = Math.min(9, 3 + width * 1.8);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + dx, y + dy);
    ctx.lineTo(x + dx - hs * Math.cos(ang - 0.42), y + dy - hs * Math.sin(ang - 0.42));
    ctx.lineTo(x + dx - hs * Math.cos(ang + 0.42), y + dy - hs * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fill();
  }
})(window.NERDLYY = window.NERDLYY || {});
