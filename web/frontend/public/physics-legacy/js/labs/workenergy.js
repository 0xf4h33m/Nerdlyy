/* Nerdlyy — shared lab app for the Kinetic Energy Lab (mode 'ke') and the
   Work–Energy Theorem Lab (mode 'wet'). Each page sets
   window.LAB_CONFIG = {mode:...} before this script loads. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.workenergy, K = N.labkit;
  var MODE = (window.LAB_CONFIG && window.LAB_CONFIG.mode) === 'wet' ? 'wet' : 'ke';
  var LAB = MODE === 'wet' ? 'work-energy-theorem' : 'kinetic-energy';

  var S = {
    params: MODE === 'wet'
      ? { m: 20, F: 50, d1: 2, mu: 0.25, g: 9.8, d2: 3 }
      : { m: 1200, F: 240, d: 1 },
    st: { x: 0, v: 0, wApp: 0, wF: 0 },
    t: 0,
    mode: 'idle',
    history: []
  };
  var G = {}, loop, graph;

  function phys() {
    if (MODE === 'wet') return S.params;
    return { m: S.params.m, F: S.params.F, d1: S.params.d, mu: 0, g: 9.8, d2: 0 };
  }
  function trackLen() {
    var p = S.params;
    return MODE === 'wet' ? p.d1 + p.d2 + 4 : Math.max(10, p.d + 8);
  }

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'run', 'pause', 'reset',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge',
     'm-v', 'm-w', 'm-k', 'm-k20', 'm-eq', 'm-table',
     'm-wapp', 'm-wf', 'm-wnet', 'm-dk', 'm-stop', 'm-status'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (MODE === 'wet') {
      K.bindSlider('m', setP('m'), function (v) { return U.fmt(v, 0) + ' kg'; });
      K.bindSlider('F', setP('F'), function (v) { return U.fmt(v, 0) + ' N'; });
      K.bindSlider('d1', setP('d1'), function (v) { return U.fmt(v, 1) + ' m'; });
      K.bindSlider('mu', setP('mu'), function (v) { return U.fmt(v, 2); });
      K.bindSlider('d2', setP('d2'), function (v) { return U.fmt(v, 2) + ' m'; });
    } else {
      K.bindSlider('m', setP('m'), function (v) { return U.fmt(v, 0) + ' kg'; });
      K.bindSlider('F', setP('F'), function (v) { return U.fmt(v, 0) + ' N'; });
      K.bindSlider('d', setP('d'), function (v) { return U.fmt(v, 1) + ' m'; });
    }

    loop = K.makeLoop({
      subDt: 1 / 240,
      step: function (dt) {
        S.t += dt;
        var alive = P.step(S.st, phys(), dt);
        var L = trackLen();
        if (S.st.x >= L - 0.35) { S.st.x = L - 0.35; return false; }
        return alive;
      },
      draw: draw,
      onDone: function () {
        S.mode = 'done';
        var st = S.st, p = phys();
        if (st.v <= 0.001 && st.x >= p.d1) {
          U.toast('Cart stopped. Ledger: W_app = ' + U.fmt(st.wApp, 1) + ' J, W_friction = ' + U.fmt(st.wF, 1) + ' J, so \u0394K = ' + U.fmt(st.wApp + st.wF, 1) + ' J \u2014 and K is exactly that.', 'ok');
        } else if (MODE === 'ke') {
          U.toast('Push done: W = ' + U.fmt(st.wApp, 1) + ' J in, K = ' + U.fmt(P.kinetic(S.params.m, st.v), 1) + ' J stored \u2014 v = ' + U.fmt(st.v, 2) + ' m/s.', 'ok');
        } else {
          U.toast('Run complete: net work ' + U.fmt(st.wApp + st.wF, 1) + ' J, final K = ' + U.fmt(P.kinetic(S.params.m, st.v), 1) + ' J.', 'ok');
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
        if (MODE === 'ke') {
          var p = S.params;
          var v = P.speedFromWork(P.workByForce(p.F, p.d), p.m);
          return { actual: v, unit: 'm/s', digits: 2, note: 'W = F d = ' + U.fmt(p.F, 0) + ' \u00d7 ' + U.fmt(p.d, 1) + ' = ' + U.fmt(p.F * p.d, 0) + ' J, then v = \u221a(2W/m) with m = ' + U.fmt(p.m, 0) + ' kg.' };
        }
        var a = P.audit(phys());
        return {
          actual: Math.min(a.dStop, S.params.d2), unit: 'm', digits: 2,
          note: 'v after the push = \u221a(2Fd\u2081/m) = ' + U.fmt(a.v1, 2) + ' m/s, then d_stop = v\u00b2/(2\u03bcg) = ' + U.fmt(a.dStop, 2) + ' m' + (a.stoppedInZone ? '.' : ' \u2014 longer than the zone, so the cart exits it still moving (answer capped at the zone length).')
        };
      }
    });

    if (G['quiz-box']) N.quiz.render(G['quiz-box'], MODE === 'wet' ? wetQuiz() : keQuiz());

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    resetSim();
  });

  function setP(key) {
    return function (v) { S.params[key] = v; resetSim(); };
  }

  function resetSim() {
    if (loop) loop.stop();
    S.st = { x: 0, v: 0, wApp: 0, wF: 0 };
    S.t = 0; S.mode = 'idle'; S.history = [];
    draw();
  }

  function draw() {
    var st = S.st, p = phys();
    var k = P.kinetic(p.m, st.v);

    if (S.mode === 'running' && (S.history.length === 0 || S.t - S.history[S.history.length - 1].t > 0.03)) {
      S.history.push({ t: S.t, k: k, w: MODE === 'ke' ? st.wApp : st.wApp + st.wF });
    }

    if (MODE === 'ke') {
      var win = st.wApp;
      var k20 = P.kinetic(S.params.m, 20);
      if (G['m-v']) {
        G['m-v'].innerHTML = U.fmt(st.v, 2) + ' <span class="unit">m/s</span>';
        G['m-w'].innerHTML = U.fmt(win, 0) + ' <span class="unit">J</span>';
        G['m-k'].innerHTML = U.fmt(k, 0) + ' <span class="unit">J</span>';
        G['m-k20'].innerHTML = U.fmt(k20, 0) + ' <span class="unit">J</span>';
        var d0 = win - k;
        G['m-eq'].innerHTML = Math.abs(d0) < 0.5
          ? '<span style="color:var(--ok)">W = \u0394K \u2713 (diff ' + U.fmt(Math.abs(d0), 2) + ' J)</span>'
          : 'diff ' + U.fmt(d0, 2) + ' J';
      }
      if (G['m-table']) {
        var rows = '';
        [600, 1200, 2400].forEach(function (mm) {
          var v = P.speedFromWork(win, mm);
          rows += '<tr' + (Math.abs(mm - S.params.m) < 1 ? ' class="diff"' : '') + '><td class="txt">' + mm + ' kg</td><td>' + U.fmt(v, 2) + ' m/s</td><td>' + U.fmt(P.kinetic(mm, v), 0) + ' J</td></tr>';
        });
        G['m-table'].innerHTML =
          '<div class="table-wrap"><table class="data"><thead><tr><th class="txt">Same push (W = ' + U.fmt(win, 0) + ' J) on\u2026</th><th>final v</th><th>K</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
          '<p class="tiny muted" style="margin:8px 0 0">Quadruple the mass \u2192 half the speed: v = \u221a(2W/m).</p>';
      }
    } else {
      var a = P.audit(p);
      if (G['m-wapp']) {
        G['m-wapp'].innerHTML = U.fmt(st.wApp, 1) + ' <span class="unit">J</span>';
        G['m-wf'].innerHTML = U.fmt(st.wF, 1) + ' <span class="unit">J</span>';
        G['m-wnet'].innerHTML = U.fmt(st.wApp + st.wF, 1) + ' <span class="unit">J</span>';
        G['m-k'].innerHTML = U.fmt(k, 1) + ' <span class="unit">J</span>';
        G['m-dk'].innerHTML = U.fmt(k, 1) + ' <span class="unit">J</span>';
        G['m-stop'].innerHTML = isFinite(a.dStop) ? U.fmt(a.dStop, 2) + ' <span class="unit">m</span>' : '\u221e';
        var d1 = (st.wApp + st.wF) - k;
        G['m-eq'].innerHTML = Math.abs(d1) < 0.5
          ? '<span style="color:var(--ok)">W_net = \u0394K \u2713 (diff ' + U.fmt(Math.abs(d1), 2) + ' J)</span>'
          : 'diff ' + U.fmt(d1, 2) + ' J';
        var ph = st.x < p.d1 ? 'pushing' : st.v > 0.001 ? (st.x < p.d1 + p.d2 ? 'sliding through friction zone' : 'coasting (free zone)') : 'stopped';
        G['m-status'].textContent = ph + ' \u00b7 x = ' + U.fmt(st.x, 2) + ' m \u00b7 v = ' + U.fmt(st.v, 2) + ' m/s';
      }
    }

    drawScene();
    if (graph) {
      var tShow = Math.max(S.t, 0.5);
      var series = [];
      var kPts = S.history.map(function (h) { return { x: h.t, y: h.k }; });
      var wPts = S.history.map(function (h) { return { x: h.t, y: h.w }; });
      if (wPts.length > 1) series.push({ points: wPts, color: '#FF6B50', label: MODE === 'ke' ? 'Work input W' : 'Net work W_net', dashed: true });
      if (kPts.length > 1) series.push({ points: kPts, color: '#1E9E7B', label: 'Kinetic energy K' });
      if (!series.length) series.push({ points: [{ x: 0, y: 0 }, { x: tShow, y: 0 }], color: '#FFFFFF' });
      graph.setSeries(series, { xLabel: 'Time (s)', yLabel: 'Energy (J)' });
      graph.setMarker(S.t, k, '#172747');
      graph.draw();
    }

    if (G['sim-badge']) {
      G['sim-badge'].textContent =
        S.mode === 'running' ? 't = ' + U.fmt(S.t, 2) + ' s \u00b7 x = ' + U.fmt(st.x, 2) + ' m \u00b7 v = ' + U.fmt(st.v, 2) + ' m/s'
        : S.mode === 'paused' ? 'Paused at t = ' + U.fmt(S.t, 2) + ' s'
        : S.mode === 'done' ? 'Done \u00b7 v = ' + U.fmt(st.v, 2) + ' m/s \u00b7 K = ' + U.fmt(k, 1) + ' J'
        : 'Ready \u00b7 mass ' + U.fmt(p.m, 0) + ' kg';
    }
  }

  function drawScene() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var Fc = U.fitCanvas(cv), ctx = Fc.ctx, Wp = Fc.w, H = Fc.h;
    ctx.clearRect(0, 0, Wp, H);
    var p = phys();
    var L = trackLen();
    var padL = 26, padR = 18;
    var usable = Wp - padL - padR;
    function mx(m) { return padL + (m / L) * usable; }

    var groundY = H - 58;
    /* zones */
    var x0 = mx(0), xPush = mx(p.d1), xFric = mx(p.d1 + p.d2), xEnd = mx(L);
    ctx.fillStyle = 'rgba(255,107,80,.12)';
    ctx.fillRect(x0, groundY - 44, xPush - x0, 44);
    if (MODE === 'wet') {
      ctx.fillStyle = 'rgba(255,209,102,.30)';
      ctx.fillRect(xPush, groundY - 44, xFric - xPush, 44);
    }
    /* ground */
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(14, groundY); ctx.lineTo(Wp - 8, groundY); ctx.stroke();
    /* end wall */
    ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(xEnd, groundY); ctx.lineTo(xEnd, groundY - 40); ctx.stroke();

    /* ruler */
    ctx.fillStyle = '#4A5A75'; ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'center';
    var step = L > 12 ? 2 : 1;
    for (var m = 0; m <= L; m += step) {
      ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(mx(m), groundY); ctx.lineTo(mx(m), groundY + 6); ctx.stroke();
      ctx.fillText(m + ' m', mx(m), groundY + 18);
    }

    /* zone labels */
    ctx.font = '700 10px Segoe UI, sans-serif';
    ctx.fillStyle = '#E4573F'; ctx.textAlign = 'center';
    ctx.fillText('push zone \u00b7 F = ' + U.fmt(p.F, 0) + ' N', (x0 + xPush) / 2, groundY - 50);
    if (MODE === 'wet') {
      ctx.fillStyle = '#A87B00';
      ctx.fillText('friction zone \u00b7 \u03bc = ' + U.fmt(S.params.mu, 2), (xPush + xFric) / 2, groundY - 50);
      ctx.fillStyle = '#4A5A75';
      ctx.fillText('free', (xFric + xEnd) / 2, groundY - 50);
    } else {
      ctx.fillStyle = '#4A5A75';
      ctx.fillText('frictionless coasting', (xPush + xEnd) / 2, groundY - 50);
    }

    /* cart */
    var cx = mx(S.st.x);
    var cw = 44, ch = 24;
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.rect(cx - cw / 2, groundY - ch - 8, cw, ch); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3E4F6D';
    [[-cw / 2 + 8], [cw / 2 - 8]].forEach(function (w) {
      ctx.beginPath(); ctx.arc(cx + w[0], groundY - 6, 5.5, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = '#FFFFFF'; ctx.font = '600 9px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(U.fmt(p.m, 0) + ' kg', cx, groundY - ch + 2);

    /* force arrow while pushing */
    if (S.st.x < p.d1 - 1e-9 && S.st.v >= 0) {
      var fl = Math.max(18, Math.min(110, p.F * (MODE === 'ke' ? 0.28 : 0.7)));
      drawArrow(ctx, cx - cw / 2 - 6, groundY - ch / 2 - 8, cx - cw / 2 - 6 + fl, groundY - ch / 2 - 8, '#FF6B50', 3.4);
      ctx.fillStyle = '#E4573F'; ctx.font = '700 10.5px Segoe UI, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('F', cx - cw / 2 - 6 + fl + 6, groundY - ch / 2 - 6);
    }
    /* velocity arrow */
    if (S.st.v > 0.02) {
      var vs = Math.min(90, 14 + S.st.v * (MODE === 'ke' ? 60 : 16));
      drawArrow(ctx, cx, groundY - ch - 22, cx + vs, groundY - ch - 22, '#1E9E7B', 2.6);
      ctx.fillStyle = '#1E9E7B'; ctx.font = '700 10px Segoe UI, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('v = ' + U.fmt(S.st.v, 2) + ' m/s', cx + 4, groundY - ch - 28);
    }

    /* stopping marker (wet): where the audit says the cart should stop */
    if (MODE === 'wet' && S.params.mu > 0) {
      var a = P.audit(p);
      if (a.stoppedInZone) {
        var sxp = mx(p.d1 + a.dStop);
        ctx.strokeStyle = '#A87B00'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.moveTo(sxp, groundY - 40); ctx.lineTo(sxp, groundY + 6); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#A87B00'; ctx.font = '700 9.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('predicted stop', sxp, groundY - 46);
      }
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

  function keQuiz() {
    return {
      labId: LAB,
      title: 'Kinetic energy \u2014 check your understanding',
      questions: [
        {
          q: 'A net work of 240 J is done on a 1200 kg cart starting from rest. Its final speed is about:',
          options: ['0.20 m/s', '0.40 m/s', '0.63 m/s', '2.0 m/s'],
          answer: 2,
          explain: 'v = \u221a(2W/m) = \u221a(480/1200) = \u221a0.40 \u2248 0.632 m/s. A tonne is hard to get moving with 240 J \u2014 the square root makes energy buy speed slowly.'
        },
        {
          q: 'The same 1200 kg cart rolls at 20 m/s. Its kinetic energy is:',
          options: ['24 kJ', '240 kJ', '12 kJ', '4.8 MJ'],
          answer: 1,
          explain: 'K = \u00bd \u00d7 1200 \u00d7 400 = 240 000 J = 240 kJ. Compare with the 240 J push: a thousand times the energy for about thirty times the speed.'
        },
        {
          q: 'You repeat the identical push on a 300 kg cart instead. Compared with the 1200 kg cart, the final speed is:',
          options: ['the same', 'double', 'half', 'four times'],
          answer: 1,
          explain: 'v = \u221a(2W/m): quarter the mass gives \u221a4 = 2 times the speed. The energy delivered is the same; the mass it has to move is not.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    };
  }
  function wetQuiz() {
    return {
      labId: LAB,
      title: 'Work\u2013energy theorem \u2014 check your understanding',
      questions: [
        {
          q: 'A push does 100 J of work on a crate while friction does −30 J over the same stretch. The change in kinetic energy is:',
          options: ['130 J', '100 J', '70 J', '30 J'],
          answer: 2,
          explain: 'W_net = W_applied + W_friction = 100 \u2212 30 = 70 J, and the theorem forces \u0394K to match it exactly \u2014 watch the two graph lines in the lab coincide.'
        },
        {
          q: 'A cart enters a rough patch at 20 m/s with μ = 0.8 (g = 9.8 m/s²). It stops after about:',
          options: ['12.8 m', '25.5 m', '51 m', 'it depends on its mass'],
          answer: 1,
          explain: 'd = v\u00b2/(2\u03bcg) = 400/15.68 \u2248 25.5 m. The mass cancels: kinetic energy and friction force both scale with m.'
        },
        {
          q: 'Which quantity alone decides how the cart’s speed changes?',
          options: ['The work done by the applied force', 'The work done by friction', 'The net work — the signed sum of all works', 'The cart’s mass'],
          answer: 2,
          explain: 'A crane lifting at constant speed does big positive work while gravity does equal negative work: net zero, \u0394K = 0, no speed change. Only the imbalance moves the speedometer.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    };
  }
})(window.NERDLYY = window.NERDLYY || {});
