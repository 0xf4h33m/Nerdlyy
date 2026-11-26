/* Nerdlyy — Force on a Current-Carrying Wire Lab (Chapter 10):
   a wire between magnet poles jumps with F = BIL sin(theta); motor-loop
   mode spins a current loop with torque NIBA sin(phi) and a split-ring
   commutator that keeps the torque turning one way. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.forceCurrent, K = N.labkit;
  var LAB = 'force-current';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var C = {
    ink: '#172747', soft: '#3E4F6D', gray: '#4A5A75',
    coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#8DB5F4', blueDeep: '#5B8DEF', mintDeep: '#1E9E7B'
  };

  var S = {
    mode: 'wire',                    // 'wire' | 'motor'
    I: 4, L: 0.2, B: 0.5, theta: 90, curSign: 1, bSign: 1,
    wy: 0, wv: 0,                    // wire spring state (px units, visual)
    motor: { phi: Math.PI / 6, omega: 0, dir: 1 },
    turns: 20, coilA: 0.02, runT: 0
  };
  var G = {}, loop, graph;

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

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'graph-canvas', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result',
     'm-f', 'm-sense', 'm-flux', 'm-torque', 'm-omega', 'm-revs'
    ].forEach(function (id) { G[id] = document.getElementById(id); });
    ['btn-mode-wire', 'btn-mode-motor', 'btn-flip-i', 'btn-flip-b'].forEach(function (id) { G[id] = document.getElementById(id); });

    G['btn-mode-wire'].addEventListener('click', function () { setMode('wire'); });
    G['btn-mode-motor'].addEventListener('click', function () { setMode('motor'); });
    G['btn-flip-i'].addEventListener('click', function () {
      S.curSign *= -1;
      G['btn-flip-i'].textContent = S.curSign > 0 ? 'Current: out of page (\u2299)' : 'Current: into page (\u2297)';
      update();
    });
    G['btn-flip-b'].addEventListener('click', function () {
      S.bSign *= -1;
      U.toast(S.bSign > 0 ? 'Field restored: N (coral) left \u2192 S (blue) right.' : 'Poles swapped: S (blue) left \u2192 N (coral) right.', 'info');
      update();
    });

    K.bindSlider('I', function (v) { S.I = v; update(); }, function (v) { return U.fmt(v, 1) + ' A'; });
    K.bindSlider('L', function (v) { S.L = v; update(); }, function (v) { return U.fmt(v, 2) + ' m'; });
    K.bindSlider('B', function (v) { S.B = v; update(); }, function (v) { return U.fmt(v, 2) + ' T'; });
    K.bindSlider('theta', function (v) { S.theta = v; update(); }, function (v) { return U.fmt(v, 0) + '\u00b0 between wire and B'; });
    K.bindSlider('turns', function (v) { S.turns = Math.round(v); update(); }, function (v) { return U.fmt(v, 0) + ' turns'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        S.runT += dt;
        if (S.mode === 'wire') {
          // spring-damper jump toward a target set by the force sense
          var sense = P.wireForceSense(S.curSign, S.bSign, S.theta);
          var F = P.wireForce(S.B, S.I, S.L, S.theta);
          var target = sense * U.clamp(F / 0.8, 0, 1) * 46;   // px, capped
          var k = 90, cD = 11;
          S.wv += (k * (target - S.wy) - cD * S.wv) * dt;
          S.wy += S.wv * dt;
        } else {
          var n = 6, i;
          for (i = 0; i < n; i++) P.stepMotor(S.motor, S.turns, S.I * S.curSign, S.B * S.bSign, S.coilA, 2e-4, 4e-4, dt / n);
        }
        update(true);
        return true;
      },
      draw: draw
    });

    var btns = K.runButtons({
      onRun: function () { loop.start(); btns.set('running'); },
      onPause: function () {
        if (loop.isRunning()) loop.stop(); else loop.start();
        btns.set(loop.isRunning() ? 'running' : 'paused'); draw();
      },
      onReset: function () {
        loop.stop(); btns.set('idle');
        S.I = 4; S.L = 0.2; S.B = 0.5; S.theta = 90; S.curSign = 1; S.bSign = 1; S.turns = 20;
        S.wy = 0; S.wv = 0; S.motor = { phi: Math.PI / 6, omega: 0, dir: 1 }; S.runT = 0;
        G['btn-flip-i'].textContent = 'Current: out of page (\u2299)';
        ['I', 'L', 'B', 'theta', 'turns'].forEach(function (id) {
          var sl = document.getElementById(id);
          if (sl) sl.dispatchEvent(new Event('input'));
        });
        update();
      }
    });

    if (!REDUCED) { loop.start(); btns.set('running'); }
    else btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var F = P.wireForce(S.B, S.I, S.L, S.theta);
        return {
          actual: F, unit: 'N', digits: 2,
          note: 'F = BIL sin\u03b8 = ' + U.fmt(S.B, 2) + ' T \u00d7 ' + U.fmt(S.I, 1) + ' A \u00d7 ' + U.fmt(S.L, 2) +
            ' m \u00d7 sin ' + U.fmt(S.theta, 0) + '\u00b0 = ' + U.fmt(F, 3) + ' N. With the defaults (B = 0.5 T, I = 4 A, L = 0.20 m, \u03b8 = 90\u00b0) that is 0.40 N.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Force on a conductor \u2014 check your understanding',
        questions: [
          {
            q: 'A 20 cm wire carries 4 A at 90° to a 0.5 T field. The force on it is',
            options: ['0.4 N', '0.04 N', '4 N', '0.8 N'],
            answer: 0,
            explain: 'F = BIL sin\u03b8 = 0.5 \u00d7 4 \u00d7 0.2 \u00d7 1 = 0.4 N \u2014 enough to make a light wire jump visibly. Halve the current and the jump halves with it.'
          },
          {
            q: 'The wire hangs between the N pole (left, coral) and S pole (right, blue), carrying current out of the page. The force on it points',
            options: ['left, toward N', 'right, toward S', 'up', 'down'],
            answer: 2,
            explain: 'F = IL \u00d7 B: with current out of the page and B left-to-right, the cross product points up (right-hand rule; Fleming\u2019s left-hand rule gives the same). Reverse the current and the wire jumps down instead.'
          },
          {
            q: 'A split-ring commutator in a DC motor exists to',
            options: ['increase the torque', 'reverse the current every half turn so the torque keeps spinning the coil one way', 'reduce friction at the brushes', 'convert AC to DC'],
            answer: 1,
            explain: 'Without it the coil would oscillate and stall as the torque reversed every half turn. The split ring swaps the current direction just as the coil passes equilibrium, so torque and rotation always agree \u2014 switch on motor-loop mode to watch it.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    window.addEventListener('resize', draw);
    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    setMode('wire');
    update();
  });

  function setMode(m) {
    S.mode = m;
    G['btn-mode-wire'].className = 'btn ' + (m === 'wire' ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
    G['btn-mode-motor'].className = 'btn ' + (m === 'motor' ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
    ['row-L', 'row-theta', 'btn-flip-i', 'btn-flip-b'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.style.display = m === 'wire' ? '' : 'none';
    });
    var rowT = document.getElementById('row-turns');
    if (rowT) rowT.style.display = m === 'motor' ? '' : 'none';
    update();
  }

  /* ---------------- readouts ---------------- */

  function update(skipDraw) {
    if (S.mode === 'wire') {
      var F = P.wireForce(S.B, S.I, S.L, S.theta);
      var sense = P.wireForceSense(S.curSign, S.bSign, S.theta);
      if (G['m-f']) {
        G['m-f'].innerHTML = U.fmt(F, 3) + ' <span class="unit">N</span>';
        G['m-sense'].innerHTML = sense === 0 ? '\u2014' : (sense > 0 ? 'up \u2191' : 'down \u2193');
        G['m-flux'].innerHTML = '\u2014';
        G['m-torque'].innerHTML = '\u2014';
        G['m-omega'].innerHTML = '\u2014';
        G['m-revs'].innerHTML = '\u2014';
      }
      if (G['sim-badge']) {
        G['sim-badge'].textContent = 'Wire between poles \u00b7 F = BIL sin\u03b8 = ' + U.fmt(F, 3) + ' N \u00b7 sense: ' +
          (sense === 0 ? 'none' : (sense > 0 ? 'up' : 'down'));
      }
      if (graph) {
        var pts = [];
        for (var th = 0; th <= 90.01; th += 3) pts.push({ x: th, y: P.wireForce(S.B, S.I, S.L, th) });
        graph.setSeries([{ points: pts, color: '#FF6B50', label: 'F(\u03b8) = BIL sin\u03b8' }],
          { xLabel: '\u03b8 (degrees)', yLabel: 'F (N)' });
        graph.setMarker(S.theta, F, '#172747');
        graph.draw();
      }
    } else {
      var tau = P.commutatedTorque(S.turns, S.I * S.curSign, S.B * S.bSign, S.coilA, S.motor.phi, S.motor.dir);
      var flux = P.coilFlux(S.B * S.bSign, S.coilA, S.motor.phi);
      if (G['m-f']) {
        G['m-f'].innerHTML = '\u2014';
        G['m-sense'].innerHTML = S.motor.dir > 0 ? 'clockwise (top view)' : 'anticlockwise';
        G['m-flux'].innerHTML = U.sci(flux, 3) + ' <span class="unit">Wb per turn</span>';
        G['m-torque'].innerHTML = U.fmt(Math.abs(tau), 4) + ' <span class="unit">N\u00b7m</span>';
        G['m-omega'].innerHTML = U.fmt(Math.abs(S.motor.omega), 2) + ' <span class="unit">rad/s</span>';
        G['m-revs'].innerHTML = U.fmt(Math.abs(S.motor.phi) / (2 * Math.PI), 1) + ' <span class="unit">turns</span>';
      }
      if (G['sim-badge']) {
        G['sim-badge'].textContent = 'Motor loop \u00b7 ' + S.turns + ' turns \u00b7 \u03c4 = N B I A sin\u03c6 peaks at ' +
          U.fmt(S.turns * S.B * S.I * S.coilA, 4) + ' N\u00b7m \u00b7 \u03c9 = ' + U.fmt(Math.abs(S.motor.omega), 2) + ' rad/s \u00b7 split-ring commutator active';
      }
      if (graph) {
        var pts2 = [];
        for (var ph = 0; ph <= Math.PI * 2.01; ph += Math.PI / 24) {
          pts2.push({ x: ph * 180 / Math.PI, y: P.commutatedTorque(S.turns, S.I * S.curSign, S.B * S.bSign, S.coilA, ph, 1) });
        }
        graph.setSeries([
          { points: pts2, color: '#FF6B50', label: '|commutated torque| vs \u03c6' }
        ], { xLabel: 'Coil angle \u03c6 (degrees)', yLabel: 'Torque (N\u00b7m)' });
        var curTau = P.commutatedTorque(S.turns, S.I * S.curSign, S.B * S.bSign, S.coilA, S.motor.phi, S.motor.dir);
        graph.setMarker(((S.motor.phi % Math.PI) + Math.PI) % Math.PI * 180 / Math.PI, Math.abs(curTau), '#172747');
        graph.draw();
      }
    }
    if (!skipDraw) draw();
  }

  /* ---------------- drawing ---------------- */

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    if (S.mode === 'wire') drawWireMode(ctx, W, H);
    else drawMotorMode(ctx, W, H);
  }

  function poleGap(ctx, W, H, gap) {
    // N pole (coral) on the left, S pole (blue) on the right; B points +x
    var pw = Math.min(74, W * 0.16);
    var ph = H * 0.5;
    var y0 = H / 2 - ph / 2;
    var nLeft = S.bSign > 0;
    ctx.fillStyle = nLeft ? 'rgba(255,107,80,.8)' : 'rgba(141,181,244,.8)';
    ctx.fillRect(W / 2 - gap / 2 - pw, y0, pw, ph);
    ctx.fillStyle = nLeft ? 'rgba(141,181,244,.8)' : 'rgba(255,107,80,.8)';
    ctx.fillRect(W / 2 + gap / 2, y0, pw, ph);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5;
    ctx.strokeRect(W / 2 - gap / 2 - pw, y0, pw, ph);
    ctx.strokeRect(W / 2 + gap / 2, y0, pw, ph);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(nLeft ? 'N' : 'S', W / 2 - gap / 2 - pw / 2, H / 2);
    ctx.fillText(nLeft ? 'S' : 'N', W / 2 + gap / 2 + pw / 2, H / 2);
    return y0;
  }

  function fieldArrows(ctx, W, H, gap, yTop, yBot) {
    // horizontal in-page component (B sin theta) + out-of-page glyphs (B cos theta)
    var t = S.theta * Math.PI / 180;
    var perp = Math.abs(Math.sin(t)), par = Math.abs(Math.cos(t));
    var x0 = W / 2 - gap / 2 + 10, x1 = W / 2 + gap / 2 - 10;
    var ys = [];
    for (var y = yTop + 26; y < yBot - 10; y += 44) ys.push(y);
    ctx.lineWidth = 1.6;
    ys.forEach(function (y, i) {
      if (perp > 0.03) {
        var len = (x1 - x0) * 0.72 * perp;
        var xm = (x0 + x1) / 2;
        ctx.strokeStyle = 'rgba(91,107,132,.75)'; ctx.fillStyle = 'rgba(91,107,132,.75)';
        var sgn = S.bSign;
        ctx.beginPath(); ctx.moveTo(xm - sgn * len / 2, y); ctx.lineTo(xm + sgn * len / 2, y); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(xm + sgn * len / 2, y);
        ctx.lineTo(xm + sgn * len / 2 - sgn * 6, y - 4);
        ctx.lineTo(xm + sgn * len / 2 - sgn * 6, y + 4);
        ctx.closePath(); ctx.fill();
      }
      if (par > 0.03) {
        var gx = x0 + 12 + (i % 2) * 14, gy = y + 22;
        var rr = 4 + 6 * par;
        ctx.strokeStyle = 'rgba(141,184,244,.6)'; ctx.fillStyle = 'rgba(141,184,244,.6)';
        ctx.beginPath(); ctx.arc(gx, gy, rr, 0, Math.PI * 2); ctx.stroke();
        if (S.curSign * S.bSign > 0) { ctx.beginPath(); ctx.arc(gx, gy, rr * 0.32, 0, Math.PI * 2); ctx.fill(); }
        else {
          var d = rr * 0.5;
          ctx.beginPath();
          ctx.moveTo(gx - d, gy - d); ctx.lineTo(gx + d, gy + d);
          ctx.moveTo(gx + d, gy - d); ctx.lineTo(gx - d, gy + d);
          ctx.stroke();
        }
      }
    });
    // theta label
    ctx.fillStyle = C.soft; ctx.font = '10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText('B\u208a (in page) = ' + U.fmt(S.B * perp, 2) + ' T \u00b7 B\u2089 (out of page) = ' + U.fmt(S.B * par, 2) + ' T', W / 2, yTop + 18);
  }

  function drawWireMode(ctx, W, H) {
    var gap = Math.min(230, W * 0.4);
    var y0 = poleGap(ctx, W, H, gap);
    fieldArrows(ctx, W, H, gap, y0, y0 + H * 0.5);

    var cx = W / 2, cy = H / 2;
    // rest position guide
    ctx.strokeStyle = 'rgba(23,39,71,.22)'; ctx.lineWidth = 1;
    ctx.setLineDash([4, 5]);
    ctx.beginPath(); ctx.moveTo(cx - 26, cy); ctx.lineTo(cx + 26, cy); ctx.stroke();
    ctx.setLineDash([]);

    // the wire cross-section, displaced by the spring
    var wy = cy - S.wy;
    ctx.strokeStyle = 'rgba(91,107,132,.5)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, wy); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(cx, wy, 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.stroke();
    if (S.curSign > 0) {
      ctx.fillStyle = C.coralDeep;
      ctx.beginPath(); ctx.arc(cx, wy, 5.5, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.strokeStyle = C.coralDeep; ctx.lineWidth = 2.4;
      var d = 6;
      ctx.beginPath();
      ctx.moveTo(cx - d, wy - d); ctx.lineTo(cx + d, wy + d);
      ctx.moveTo(cx + d, wy - d); ctx.lineTo(cx - d, wy + d);
      ctx.stroke();
    }
    ctx.fillStyle = C.soft; ctx.font = '600 11px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('wire \u22a5 page \u00b7 I = ' + U.fmt(S.I * S.curSign, 1) + ' A \u00b7 L = ' + U.fmt(S.L, 2) + ' m', cx + 22, wy - 6);

    // force arrow
    var F = P.wireForce(S.B, S.I, S.L, S.theta);
    var sense = P.wireForceSense(S.curSign, S.bSign, S.theta);
    if (sense !== 0 && F > 0) {
      var len = 18 + 60 * U.clamp(F / 0.8, 0, 1);
      ctx.strokeStyle = C.coralDeep; ctx.fillStyle = C.coralDeep; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx, wy + (sense > 0 ? -20 : 20)); ctx.lineTo(cx, wy + (sense > 0 ? -20 - len : 20 + len)); ctx.stroke();
      var ay = wy + (sense > 0 ? -20 - len : 20 + len);
      ctx.beginPath();
      ctx.moveTo(cx, ay);
      ctx.lineTo(cx - 6, ay + (sense > 0 ? 9 : -9));
      ctx.lineTo(cx + 6, ay + (sense > 0 ? 9 : -9));
      ctx.closePath(); ctx.fill();
      ctx.font = '600 11.5px ui-monospace, monospace';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('F = BIL sin\u03b8 = ' + U.fmt(F, 2) + ' N', cx + 12, ay + (sense > 0 ? 8 : -8));
    }

    // displacement scale
    ctx.strokeStyle = 'rgba(217,79,56,.5)'; ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.moveTo(cx - 60, cy - 46); ctx.lineTo(cx - 60, cy + 46); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = C.soft; ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText('wire travel', cx - 66, cy);
  }

  function drawMotorMode(ctx, W, H) {
    var gap = Math.min(230, W * 0.4);
    var y0 = poleGap(ctx, W, H, gap);
    var cy = H / 2;
    // field arrows across the gap
    var t = Math.PI / 2;   // motor mode: B in-page
    ctx.strokeStyle = 'rgba(91,107,132,.7)'; ctx.fillStyle = 'rgba(91,107,132,.7)'; ctx.lineWidth = 1.6;
    for (var y = y0 + 22; y < y0 + H * 0.5 - 8; y += 40) {
      var sgn = S.bSign;
      ctx.beginPath(); ctx.moveTo(W / 2 - gap / 2 + 12, y); ctx.lineTo(W / 2 + gap / 2 - 12, y); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(W / 2 + sgn * (gap / 2 - 12), y);
      ctx.lineTo(W / 2 + sgn * (gap / 2 - 12) - sgn * 6, y - 4);
      ctx.lineTo(W / 2 + sgn * (gap / 2 - 12) - sgn * 6, y + 4);
      ctx.closePath(); ctx.fill();
    }

    // rotating coil (top view along the rotation axis)
    var R = Math.min(gap * 0.34, H * 0.3);
    ctx.strokeStyle = 'rgba(23,39,71,.25)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(W / 2, cy, R, 0, Math.PI * 2); ctx.stroke();

    ctx.save();
    ctx.translate(W / 2, cy);
    ctx.rotate(S.motor.phi);
    var wHalf = R, hHalf = Math.min(46, H * 0.11);
    ctx.fillStyle = 'rgba(255,107,80,.16)';
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.rect(-wHalf, -hHalf, 2 * wHalf, 2 * hHalf);
    ctx.fill(); ctx.stroke();
    // current dots on the two long sides (coral, moving)
    var sideSign = S.curSign;
    for (var s = -1; s <= 1; s += 2) {
      for (var d2 = 0; d2 < 4; d2++) {
        var ph = (S.runT * 1.4 + d2 * 0.25 + (s > 0 ? 0 : 0.5)) % 1;
        var yy = -hHalf + ph * 2 * hHalf;
        ctx.fillStyle = sideSign * s > 0 ? C.coralDeep : C.blueDeep;
        ctx.beginPath(); ctx.arc(s * wHalf, yy, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();

    // split-ring commutator at the centre + brushes
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(W / 2, cy, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.strokeStyle = C.coralDeep; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(W / 2, cy, 9, S.motor.phi, S.motor.phi + Math.PI - 0.5); ctx.stroke();
    ctx.strokeStyle = C.blueDeep;
    ctx.beginPath(); ctx.arc(W / 2, cy, 9, S.motor.phi + Math.PI, S.motor.phi + 2 * Math.PI - 0.5); ctx.stroke();
    ctx.fillStyle = C.ink;
    ctx.fillRect(W / 2 - 2, cy - 24, 4, 8);
    ctx.fillRect(W / 2 - 2, cy + 16, 4, 8);
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('split-ring commutator', W / 2, cy + 28);

    // torque arc
    var tau = P.commutatedTorque(S.turns, S.I * S.curSign, S.B * S.bSign, S.coilA, S.motor.phi, S.motor.dir);
    if (Math.abs(tau) > 1e-6) {
      ctx.strokeStyle = C.mintDeep; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(W / 2, cy, R + 16, -0.5, 0.9); ctx.stroke();
      ctx.fillStyle = C.mintDeep;
      ctx.beginPath();
      ctx.moveTo(W / 2 + (R + 16) * Math.cos(0.9), cy + (R + 16) * Math.sin(0.9));
      ctx.lineTo(W / 2 + (R + 16) * Math.cos(0.9) - 8, cy + (R + 16) * Math.sin(0.9) - 2);
      ctx.lineTo(W / 2 + (R + 16) * Math.cos(0.9) - 1, cy + (R + 16) * Math.sin(0.9) - 10);
      ctx.closePath(); ctx.fill();
      ctx.font = '600 11px ui-monospace, monospace';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('\u03c4 = ' + U.fmt(Math.abs(tau), 4) + ' N\u00b7m', W / 2 + R + 26, cy + 10);
    }
    ctx.fillStyle = C.soft; ctx.font = '10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText('top view \u00b7 A = ' + U.fmt(S.coilA * 1e4, 0) + ' cm\u00b2 \u00d7 ' + S.turns + ' turns \u00b7 flux through coil = BA cos\u03c6 (watch it oscillate)', W / 2, y0 + 16);
  }
})(window.NERDLYY = window.NERDLYY || {});
