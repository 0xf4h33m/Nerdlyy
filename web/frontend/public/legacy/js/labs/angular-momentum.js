/* Nerdlyy — Angular Momentum Lab: skater pulling arms in (L = Iω constant,
   I slider live) and the disc-drop rotating collision
   (I₁ω₁ = (I₁+I₂)ω₂ with the energy audit). */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.angularMomentum, K = N.labkit;
  var LAB = 'angular-momentum';
  var I_MIN = 2.4, I_MAX = 4.8;          // skater's I range, kg·m²

  var S = {
    mode: 'skater',                       // 'skater' | 'drop'
    skater: { w0: 10, arm: 1, locked: null, phi: 0 },
    drop: { I1: 2, w1: 8, I2: 3, phi: 0, phase: 'idle', fallT: 0, heat: 0 },
    t: 0,
    runState: 'idle',                      // idle | running | paused | done
    history: []
  };
  var G = {}, loop, graph;

  function skaterI(arm) { return I_MIN + (I_MAX - I_MIN) * arm; }

  /* current (I, ω, L) for the active mode */
  function state() {
    if (S.mode === 'skater') {
      var I = skaterI(S.skater.arm);
      if (S.skater.locked != null) return { I: I, w: S.skater.locked / I, L: S.skater.locked };
      return { I: I, w: S.skater.w0, L: I * S.skater.w0 };
    }
    var d = S.drop;
    if (d.phase === 'idle') return { I: d.I1, w: d.w1, L: d.I1 * d.w1 };
    var wf = P.coupleOmega(d.I1, d.w1, d.I2);
    return { I: d.I1 + d.I2, w: wf, L: d.I1 * d.w1 };
  }

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'run', 'pause', 'reset', 'mode-skater', 'mode-drop',
     'skater-controls', 'drop-controls', 'm-i', 'm-w', 'm-l', 'm-ke', 'm-t', 'm-dke', 'm-dke-row',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('w0', function (v) { S.skater.w0 = v; if (S.skater.locked == null) draw(); else resetSim(); },
      function (v) { return U.fmt(v, 1) + ' rad/s'; });
    K.bindSlider('arm', function (v) { S.skater.arm = v; draw(); }, function (v) {
      return (v < 0.33 ? 'pulled in' : v < 0.67 ? 'half way' : 'out') + ' — I = ' + U.fmt(skaterI(v), 1) + ' kg\u00b7m\u00b2';
    });
    K.bindSlider('I1', function (v) { S.drop.I1 = v; resetSim(); }, function (v) { return U.fmt(v, 1) + ' kg\u00b7m\u00b2'; });
    K.bindSlider('w1', function (v) { S.drop.w1 = v; resetSim(); }, function (v) { return U.fmt(v, 1) + ' rad/s'; });
    K.bindSlider('I2', function (v) { S.drop.I2 = v; resetSim(); }, function (v) { return U.fmt(v, 1) + ' kg\u00b7m\u00b2'; });

    if (G['mode-skater']) G['mode-skater'].addEventListener('click', function () { setMode('skater'); });
    if (G['mode-drop']) G['mode-drop'].addEventListener('click', function () { setMode('drop'); });

    loop = K.makeLoop({
      subDt: 1 / 120,
      step: function (dt) {
        S.t += dt;
        var st = state();
        if (S.mode === 'skater') {
          S.skater.phi += st.w * dt;
        } else {
          var d = S.drop;
          if (d.phase === 'fall') {
            d.fallT += dt;
            if (d.fallT >= 0.9) {
              d.phase = 'coupled';
              var wf = P.coupleOmega(d.I1, d.w1, d.I2);
              U.toast('Coupled: \u03c9\u2032 = I\u2081\u03c9\u2081/(I\u2081+I\u2082) = ' + U.fmt(wf, 2) +
                ' rad/s \u00b7 ' + U.fmt(P.coupleEnergyLost(d.I1, d.w1, d.I2), 1) + ' J became heat.', 'ok');
            }
          }
          d.phi += (d.phase === 'coupled' ? st.w : d.w1) * dt;
          if (d.phase === 'coupled') d.heat = Math.max(0, d.heat - dt / 2.4);
        }
        if (S.history.length === 0 || S.t - S.history[S.history.length - 1].t > 0.03) {
          S.history.push({ t: S.t, I: st.I, w: st.w });
        }
        return true;
      },
      draw: draw
    });

    var btns = K.runButtons({
      onRun: function () {
        if (S.runState === 'done') resetSim();
        if (S.mode === 'skater') {
          if (S.skater.locked == null) {
            S.skater.locked = skaterI(S.skater.arm) * S.skater.w0;
            U.toast('L locked at ' + U.fmt(S.skater.locked, 1) + ' kg\u00b7m\u00b2/s — now pull the arms in.', 'info');
          }
        } else if (S.drop.phase === 'idle') {
          S.drop.phase = 'fall'; S.drop.fallT = 0; S.drop.heat = 1;
        }
        S.runState = 'running';
        loop.start();
        btns.set('running');
      },
      onPause: function () {
        if (S.runState === 'running') { S.runState = 'paused'; loop.stop(); }
        else if (S.runState === 'paused') { S.runState = 'running'; loop.start(); }
        btns.set(S.runState); draw();
      },
      onReset: function () { resetSim(); btns.set('idle'); }
    });
    btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: P.conserveOmega(4.8, 10, 2.4), unit: 'rad/s', digits: 2,
          note: '\u03c9\u2082 = I\u2081\u03c9\u2081/I\u2082 = (4.8 \u00d7 10)/2.4 \u2014 halving I doubles \u03c9 because L = 48 kg\u00b7m\u00b2/s cannot change (no external torque).'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Angular momentum \u2014 check your understanding',
        questions: [
          {
            q: 'A skater with L = 48 kg·m²/s pulls in, halving her moment of inertia to 2.4 kg·m². Her new angular velocity is:',
            options: ['5 rad/s', '10 rad/s', '20 rad/s', '40 rad/s'],
            answer: 2,
            explain: '\u03c9\u2082 = L/I\u2082 = 48/2.4 = 20 rad/s. With I halved, \u03c9 must double to keep the product constant \u2014 try it with the arms slider.'
          },
          {
            q: 'A disc (I = 0.20 kg·m², ω = 12 rad/s) is dropped on an identical stationary disc and they couple. The final angular velocity is:',
            options: ['12 rad/s', '6 rad/s', '24 rad/s', '3 rad/s'],
            answer: 1,
            explain: '\u03c9\u2032 = I\u2081\u03c9\u2081/(I\u2081 + I\u2082) = 0.20 \u00d7 12 / 0.40 = 6 rad/s. Same total L over doubled inertia; half the kinetic energy became heat at the interface.'
          },
          {
            q: 'During the skater’s pull-in, which quantity definitely stays constant (no external torque)?',
            options: ['rotational kinetic energy', 'angular velocity', 'angular momentum', 'both KE and L'],
            answer: 2,
            explain: 'Zero external torque conserves L = I\u03c9 only. The KE actually increases (muscles do work pulling mass inward), and \u03c9 changes \u2014 that is the point of the demonstration.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    resetSim();
  });

  function setMode(m) {
    S.mode = m;
    if (G['skater-controls']) G['skater-controls'].style.display = m === 'skater' ? '' : 'none';
    if (G['drop-controls']) G['drop-controls'].style.display = m === 'drop' ? '' : 'none';
    if (G['mode-skater']) G['mode-skater'].className = 'btn btn-sm ' + (m === 'skater' ? 'btn-primary' : 'btn-ghost');
    if (G['mode-drop']) G['mode-drop'].className = 'btn btn-sm ' + (m === 'drop' ? 'btn-primary' : 'btn-ghost');
    resetSim();
  }

  function resetSim() {
    if (loop) loop.stop();
    S.t = 0; S.runState = 'idle'; S.history = [];
    S.skater.locked = null; S.skater.phi = 0;
    S.drop.phase = 'idle'; S.drop.fallT = 0; S.drop.phi = 0; S.drop.heat = 0;
    draw();
  }

  function draw() {
    var st = state();
    if (G['m-i']) {
      G['m-i'].innerHTML = U.fmt(st.I, 2) + ' <span class="unit">kg\u00b7m\u00b2</span>';
      G['m-w'].innerHTML = U.fmt(st.w, 2) + ' <span class="unit">rad/s</span>';
      G['m-l'].innerHTML = U.fmt(st.L, 1) + ' <span class="unit">kg\u00b7m\u00b2/s</span>';
      G['m-ke'].innerHTML = U.fmt(P.rotKE(st.I, st.w), 1) + ' <span class="unit">J</span>';
      G['m-t'].innerHTML = (st.w > 0 ? U.fmt(2 * Math.PI / st.w, 2) : '\u2014') + ' <span class="unit">s</span>';
      if (S.mode === 'drop' && (S.drop.phase === 'coupled')) {
        G['m-dke-row'].style.display = '';
        G['m-dke'].innerHTML = '\u2212' + U.fmt(P.coupleEnergyLost(S.drop.I1, S.drop.w1, S.drop.I2), 1) + ' <span class="unit">J</span>';
      } else if (G['m-dke-row']) G['m-dke-row'].style.display = 'none';
    }

    drawScene(st);
    drawGraph(st);

    if (G['sim-badge']) {
      var txt;
      if (S.mode === 'skater') {
        txt = S.skater.locked == null ? 'Ready \u00b7 press Run to lock L, then pull the arms in'
          : 'Spinning \u00b7 L = ' + U.fmt(st.L, 1) + ' kg\u00b7m\u00b2/s (locked) \u00b7 \u03c9 = ' + U.fmt(st.w, 1) + ' rad/s';
        if (S.runState === 'paused') txt = 'Paused \u00b7 \u03c9 = ' + U.fmt(st.w, 1) + ' rad/s';
      } else {
        txt = S.drop.phase === 'idle' ? 'Ready \u00b7 press Run to drop the upper disc'
          : S.drop.phase === 'fall' ? 'Falling \u00b7 coupling in ' + U.fmt(0.9 - S.drop.fallT, 1) + ' s'
          : 'Coupled \u00b7 \u03c9\u2032 = ' + U.fmt(st.w, 2) + ' rad/s \u00b7 L still ' + U.fmt(st.L, 1) + ' kg\u00b7m\u00b2/s';
      }
      G['sim-badge'].textContent = txt;
    }
  }

  function drawScene(st) {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var cx = W * 0.42, cy = H * 0.52;

    if (S.mode === 'skater') {
      var R = Math.min(W, H) * 0.24;
      /* reference spin circle */
      ctx.strokeStyle = 'rgba(23,39,71,.15)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
      /* body (top view) */
      ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      /* arms: two rods with hand masses at radius set by the slider */
      var armLen = R * (0.45 + 0.55 * S.skater.arm);
      [[S.skater.phi, 1], [S.skater.phi + Math.PI, -1]].forEach(function (a) {
        var ang = a[0];
        var hx = cx + armLen * Math.cos(ang), hy = cy + armLen * Math.sin(ang);
        ctx.strokeStyle = '#4A5A75'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(cx + 14 * Math.cos(ang), cy + 14 * Math.sin(ang)); ctx.lineTo(hx, hy); ctx.stroke();
        ctx.fillStyle = '#5B8DEF';
        ctx.beginPath(); ctx.arc(hx, hy, 7, 0, Math.PI * 2); ctx.fill();
      });
      /* spin marker dot on the reference circle */
      ctx.fillStyle = '#9DD9C7';
      ctx.beginPath(); ctx.arc(cx + R * Math.cos(S.skater.phi), cy + R * Math.sin(S.skater.phi), 4, 0, Math.PI * 2); ctx.fill();
      /* I ring showing the arms' reach */
      ctx.strokeStyle = 'rgba(91,141,239,.5)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(cx, cy, armLen + 9, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, cx, cy + R + 26, 'arms ' + (S.skater.arm < 0.33 ? 'in' : S.skater.arm < 0.67 ? 'half way' : 'out') +
        ' \u00b7 I = ' + U.fmt(st.I, 1) + ' kg\u00b7m\u00b2', '#3E4F6D');
    } else {
      var d = S.drop;
      var r1 = Math.cbrt(d.I1) * 34, r2 = Math.cbrt(d.I2) * 34, rC = Math.cbrt(d.I1 + d.I2) * 34;
      if (d.phase === 'coupled') {
        /* heat glow */
        if (d.heat > 0) {
          var grad = ctx.createRadialGradient(cx, cy, rC * 0.2, cx, cy, rC * 1.7);
          grad.addColorStop(0, 'rgba(255,107,80,' + (0.35 * d.heat) + ')');
          grad.addColorStop(1, 'rgba(255,107,80,0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(cx, cy, rC * 1.7, 0, Math.PI * 2); ctx.fill();
        }
        /* merged rotator */
        disc(ctx, cx, cy, rC, st.w !== 0 ? d.phi : 0, '#2B3B5C', '#FF6B50');
        label(ctx, cx, cy + rC + 24, 'coupled \u00b7 I = ' + U.fmt(d.I1 + d.I2, 1) + ' kg\u00b7m\u00b2 \u00b7 \u03c9\u2032 = ' + U.fmt(st.w, 2) + ' rad/s', '#3E4F6D');
        if (d.heat > 0.05) label(ctx, cx, cy - rC - 16,
          U.fmt(P.coupleEnergyLost(d.I1, d.w1, d.I2), 1) + ' J \u2192 heat at the faces', '#E4573F');
      } else {
        /* lower disc spinning at ω1 */
        disc(ctx, cx, cy, r1, d.phi, '#2B3B5C', '#FF6B50');
        label(ctx, cx, cy + r1 + 24, 'I\u2081 = ' + U.fmt(d.I1, 1) + ' kg\u00b7m\u00b2 \u00b7 \u03c9\u2081 = ' + U.fmt(d.w1, 1) + ' rad/s', '#3E4F6D');
        /* upper disc falling */
        var drop = d.phase === 'fall' ? d.fallT / 0.9 : 0;
        var oy = cy - r1 - r2 - 40 + drop * (r1 + r2 + 40 - 6);
        var sc = 0.7 + 0.3 * drop;
        ctx.save();
        ctx.globalAlpha = 0.9;
        ctx.translate(cx, oy); ctx.scale(sc, sc); ctx.translate(-cx, -oy);
        disc(ctx, cx, oy, r2, 0, '#FAF8F3', '#5B8DEF', true);
        ctx.restore();
        label(ctx, cx, oy - r2 - 14, 'I\u2082 = ' + U.fmt(d.I2, 1) + ' kg\u00b7m\u00b2 \u00b7 at rest', '#5B8DEF');
      }
    }

    /* conserved-L card */
    var cw = 210, ch = 58, ox = W - cw - 14, oy2 = 14;
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#E3E8F0'; ctx.lineWidth = 1.5;
    roundRect(ctx, ox, oy2, cw, ch, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4A5A75'; ctx.font = '700 9.5px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('ANGULAR MOMENTUM', ox + 12, oy2 + 17);
    ctx.fillStyle = '#1E9E7B'; ctx.font = '700 19px ui-monospace, monospace';
    ctx.fillText(U.fmt(st.L, 1) + ' kg\u00b7m\u00b2/s', ox + 12, oy2 + 42);
    ctx.fillStyle = '#4A5A75'; ctx.font = '10px ui-monospace, monospace';
    ctx.fillText('L = I\u03c9 = const', ox + cw - 86, oy2 + 42);
  }

  function disc(ctx, x, y, r, phi, fill, stroke, dashed) {
    ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = 2.5;
    if (dashed) ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = stroke; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + r * 0.85 * Math.cos(phi), y + r * 0.85 * Math.sin(phi)); ctx.stroke();
    ctx.fillStyle = stroke;
    ctx.beginPath(); ctx.arc(x + r * 0.85 * Math.cos(phi), y + r * 0.85 * Math.sin(phi), 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
  }

  function drawGraph(st) {
    if (!graph) return;
    var pts = S.history;
    if (pts.length < 2) {
      graph.setSeries([{ points: [{ x: 0, y: st.I }, { x: 1, y: st.I }], color: '#5B8DEF', label: 'I (kg\u00b7m\u00b2)' }], { xLabel: 'Time (s)', yLabel: 'I, \u03c9' });
      graph.draw();
      return;
    }
    graph.setSeries([
      { points: pts.map(function (p) { return { x: p.t, y: p.I }; }), color: '#5B8DEF', label: 'I (kg\u00b7m\u00b2)' },
      { points: pts.map(function (p) { return { x: p.t, y: p.w }; }), color: '#1E9E7B', label: '\u03c9 (rad/s)' }
    ], { xLabel: 'Time (s)', yLabel: 'I, \u03c9' });
    graph.setMarker(S.t, st.w, '#172747');
    graph.draw();
  }

  function label(ctx, x, y, text, color) {
    ctx.fillStyle = color; ctx.font = '600 11px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(text, x, y);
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
