/* Nerdlyy — Friction Lab: a block on an adjustable incline with an optional
   push along the slope. Static friction holds until its limit, then kinetic
   friction takes over — with a live free-body diagram and the angle-of-repose
   investigation (tan θ = μs). */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.friction, K = N.labkit;
  var LAB = 'friction';

  var S = {
    params: { m: 10, thetaDeg: 0, mus: 0.5, muk: 0.3, push: 40, g: 9.8, rampLen: 10 },
    /* initialised (not null): labkit.bindSlider invokes its callback once at bind
       time and draw() reads S.state.s before resetSim() runs. Same shape as the
       state resetSim() creates. */
    state: { s: 2, v: 0 },
    t: 0,
    samples: [],     // {t, v} for the status line only
    mode: 'idle'
  };
  /* loop starts as a no-op stub: labkit.bindSlider invokes its callback once at
     bind time, and resetSim() → loop.stop() runs before the real loop exists.
     Replaced by K.makeLoop(...) during DOMContentLoaded. */
  var IDLE_LOOP = { start: function () {}, stop: function () {}, isRunning: function () { return false; }, drawOnce: function () {} };
  var G = {}, loop = IDLE_LOOP;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'fbd-canvas', 'sim-badge', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result',
     'm-n', 'm-fsmax', 'm-drive', 'm-f', 'm-a', 'm-v', 'm-s', 'm-status', 'm-repose', 'repose-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    /* friction lab updates params LIVE (no reset) so you can start the block
       with a big push and then relax it — the point of static vs kinetic */
    K.bindSlider('m', setP('m'), function (v) { return U.fmt(v, 1) + ' kg'; });
    K.bindSlider('theta', setP('thetaDeg'), function (v) { return U.fmt(v, 1) + '°'; });
    K.bindSlider('mus', setP('mus'), function (v) { return U.fmt(v, 2); });
    K.bindSlider('muk', setP('muk'), function (v) { return U.fmt(v, 2); });
    K.bindSlider('push', setP('push'), function (v) { return U.fmt(v, 0) + ' N'; });

    loop = K.makeLoop({
      subDt: 1 / 240,
      step: function (dt) {
        P.step(S.state, S.params, dt);
        S.t += dt;
        if (S.samples.length === 0 || S.t - S.samples[S.samples.length - 1].t > 0.05) {
          S.samples.push({ t: S.t, v: S.state.v });
        }
        var atEnd = S.state.s <= 1e-3 || S.state.s >= S.params.rampLen - 1e-3;
        var stuck = Math.abs(S.state.v) < 1e-9;
        if (atEnd && stuck && S.t > 0.2) { S.mode = 'done'; return false; }
        if (stuck && S.t > 3) { S.mode = 'done'; return false; }   // static: nothing will happen
        if (S.t > 25) { S.mode = 'done'; return false; }
        return true;
      },
      draw: draw,
      onDone: function () { btns.set('done'); }   /* re-enable Run after a natural end */
    });

    var btns = K.runButtons({
      onRun: function () {
        if (S.mode === 'done') resetSim();
        S.mode = 'running'; loop.start(); btns.set('running');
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
        var p = S.params;
        var r = P.analyze(0, p);
        return {
          actual: r.mode === 'static' ? 0 : r.a, unit: 'm/s²', digits: 2,
          note: r.mode === 'static'
            ? 'With these settings the driving force (' + U.fmt(r.driving, 1) + ' N) is below the static limit μs·N = ' + U.fmt(r.fsMax, 1) + ' N — the block stays put, a = 0. Raise the push (or the angle) past that limit to start it.'
            : 'Sliding: a = (push − m g sinθ − μk m g cosθ)/m = (' + U.fmt(p.push, 0) + ' − ' + U.fmt(p.m * p.g * Math.sin(p.thetaDeg / 180 * Math.PI), 1) + ' − ' + U.fmt(p.muk * p.m * p.g * Math.cos(p.thetaDeg / 180 * Math.PI), 1) + ')/' + U.fmt(p.m, 1) + ' along the slope.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Friction — check your understanding',
        questions: [
          {
            q: 'A 10 kg block rests on level ground (μs = 0.5, μk = 0.3, g = 9.8 m/s²). You push with 40 N. The block:',
            options: ['accelerates at 1.06 m/s²', 'stays at rest: 40 N < μs m g = 49 N', 'accelerates at 4 m/s²', 'moves at constant speed'],
            answer: 1,
            explain: 'Static friction can supply up to μs N = 0.5 × 98 = 49 N, so a 40 N push is fully balanced and a = 0. The 1.06 m/s² answer is the KINETIC acceleration — valid only once the block is already sliding (needs ≥ 49 N to start, then 40 N to keep it going).'
          },
          {
            q: 'The angle of repose for μs = 0.5 is about:',
            options: ['26.6°', '30°', '45°', '63.4°'],
            answer: 0,
            explain: 'tan θ = μs at the slipping point: θ = tan⁻¹(0.5) = 26.57°. Below it static friction holds a block with no push; above it the block slides — independent of mass, because both gravity’s pull and friction scale with m.'
          },
          {
            q: 'A block slides down an incline and you increase its mass (same μk). Its acceleration:',
            options: ['increases', 'decreases', 'stays the same', 'becomes zero'],
            answer: 2,
            explain: 'Along the slope: a = g(sinθ − μk cosθ) — the mass cancels. Doubling the mass doubles both the driving component of gravity and the kinetic friction, so the acceleration is unchanged.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); });
    window.addEventListener('resize', draw);
    resetSim();
  });

  function setP(key) {
    return function (v) {
      S.params[key] = v;
      /* live update — no reset (see comment at the slider bindings) */
      draw();
    };
  }

  function resetSim() {
    loop.stop();
    S.state = { s: 2, v: 0 };
    S.t = 0; S.samples = []; S.mode = 'idle';
    draw();
  }

  /* ---------------- readouts ---------------- */
  function frictionNow() {
    return P.analyze(S.state.v, S.params);
  }

  function updateReadouts() {
    if (!G['m-n']) return;
    var p = S.params;
    var r = frictionNow();
    G['m-n'].innerHTML = U.fmt(r.N, 1) + ' <span class="unit">N</span>';
    G['m-fsmax'].innerHTML = U.fmt(r.fsMax, 1) + ' <span class="unit">N</span>';
    G['m-drive'].innerHTML = U.fmt(r.driving, 1) + ' <span class="unit">N</span>';
    G['m-f'].innerHTML = U.fmt(r.friction, 1) + ' <span class="unit">N</span>';
    G['m-a'].innerHTML = U.fmt(r.a, 2) + ' <span class="unit">m/s²</span>';
    G['m-v'].innerHTML = U.fmt(S.state.v, 2) + ' <span class="unit">m/s</span>';
    G['m-s'].innerHTML = U.fmt(S.state.s, 2) + ' <span class="unit">m</span>';
    if (G['m-repose']) G['m-repose'].innerHTML = U.fmt(P.reposeDeg(p.mus), 2) + '<span class="unit">°</span>';
    if (G['repose-badge']) {
      var rep = P.reposeDeg(p.mus);
      var holds = p.thetaDeg < rep - 1e-9;
      G['repose-badge'].className = 'badge ' + (holds ? 'badge-ok' : 'badge-plan');
      G['repose-badge'].innerHTML = holds
        ? 'θ = ' + U.fmt(p.thetaDeg, 1) + '° < repose ' + U.fmt(rep, 2) + '° — static friction can hold'
        : 'θ = ' + U.fmt(p.thetaDeg, 1) + '° ≥ repose ' + U.fmt(rep, 2) + '° — it slides';
    }
    if (G['m-status']) {
      if (S.mode === 'done' && (S.state.s <= 1e-3 || S.state.s >= p.rampLen - 1e-3)) {
        G['m-status'].textContent = S.state.s <= 1e-3
          ? 'The block reached the bottom of the ramp (s = 0 m) after ' + U.fmt(S.t, 1) + ' s.'
          : 'The block reached the top of the ramp (s = ' + U.fmt(p.rampLen, 0) + ' m) after ' + U.fmt(S.t, 1) + ' s.';
      } else if (S.mode === 'done') {
        G['m-status'].textContent = 'Static equilibrium: the driving force ' + U.fmt(Math.abs(r.driving), 1) + ' N is matched by static friction (limit ' + U.fmt(r.fsMax, 1) + ' N) — the block never moved.';
      } else if (S.mode === 'idle') {
        G['m-status'].textContent = r.mode === 'static'
          ? 'Static: driving ' + U.fmt(r.driving, 1) + ' N vs limit ' + U.fmt(r.fsMax, 1) + ' N — the block holds.'
          : 'Past the static limit — press Run and it accelerates at ' + U.fmt(r.a, 2) + ' m/s².';
      } else {
        G['m-status'].textContent = S.state.v > 0.01 ? 'Sliding up the slope under kinetic friction.' : S.state.v < -0.01 ? 'Sliding down the slope under kinetic friction.' : 'Momentarily at rest.';
      }
    }
  }

  /* ---------------- drawing ---------------- */
  function draw() {
    drawScene();
    drawFBD();
    updateReadouts();
    if (G['sim-badge']) {
      var r = frictionNow();
      G['sim-badge'].textContent = S.mode === 'running' ? 'Running · ' + (r.mode === 'static' ? 'holding (static)' : 'sliding') + ' · t = ' + U.fmt(S.t, 1) + ' s'
        : S.mode === 'paused' ? 'Paused at t = ' + U.fmt(S.t, 1) + ' s'
        : S.mode === 'done' ? 'Done'
        : 'Ready · θ = ' + U.fmt(S.params.thetaDeg, 1) + '° · μs = ' + U.fmt(S.params.mus, 2) + ' · μk = ' + U.fmt(S.params.muk, 2);
    }
  }

  function drawScene() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var f = U.fitCanvas(cv), ctx = f.ctx, W = f.w, H = f.h;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    var p = S.params;
    var th = p.thetaDeg / 180 * Math.PI;
    var groundY = H - 58;
    var x0 = 60;
    var pxLen = Math.min(W - 110, 520);   // pixels for the full 10 m ramp base
    var L = p.rampLen;
    var ux = Math.cos(th), uy = -Math.sin(th);            // up-slope direction (canvas coords)
    var rampEnd = { x: x0 + pxLen * ux, y: groundY + pxLen * uy };

    /* ground */
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 3;
    line(ctx, 20, groundY, W - 20, groundY);

    /* incline triangle */
    ctx.fillStyle = '#F1EDE3';
    ctx.strokeStyle = '#B9C3D4'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0, groundY);
    ctx.lineTo(rampEnd.x, rampEnd.y);
    ctx.lineTo(rampEnd.x, groundY);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    /* angle arc */
    if (p.thetaDeg > 0.5) {
      ctx.strokeStyle = '#3E4F6D'; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(x0, groundY, 44, Math.PI, Math.PI - th, true);
      ctx.stroke();
      ctx.fillStyle = '#3E4F6D'; ctx.font = '600 11px Segoe UI, sans-serif';
      ctx.fillText('θ = ' + U.fmt(p.thetaDeg, 1) + '°', x0 + 18, groundY - 12);
    } else {
      ctx.fillStyle = '#4A5A75'; ctx.font = '600 11px Segoe UI, sans-serif';
      ctx.fillText('flat track (θ = 0°)', x0 + 10, groundY - 10);
    }

    /* block: rotated square on the slope */
    var sPx = S.state.s / L * pxLen;
    var cxB = x0 + sPx * ux, cyB = groundY + sPx * uy;
    var size = 22 + 16 * Math.cbrt(p.m / 20);
    var r = frictionNow();
    ctx.save();
    ctx.translate(cxB, cyB);
    ctx.rotate(-th);
    ctx.fillStyle = S.mode === 'running' && r.mode !== 'static' ? '#FF6B50' : '#2B3B5C';
    ctx.strokeStyle = '#172747'; ctx.lineWidth = 2;
    roundRect(ctx, -size / 2, -size, size, size, 5);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '600 11px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(U.fmt(p.m, 0) + ' kg', 0, -size / 2 + 4);
    ctx.restore();

    /* force arrows along the slope at the block */
    var sc = 60 / Math.max(40, Math.abs(r.driving) + Math.abs(r.friction), p.m * p.g * Math.sin(th) + 1);
    var ay = cyB - size - 6;
    if (p.push > 0.5) {
      arrow(ctx, cxB, ay, p.push * sc * ux, p.push * sc * uy, '#FF6B50', 'push ' + U.fmt(p.push, 0) + ' N');
    }
    if (Math.abs(r.friction) > 0.5) {
      arrow(ctx, cxB, ay, r.friction * sc * ux, r.friction * sc * uy, '#B07E00', 'f = ' + U.fmt(Math.abs(r.friction), 1) + ' N');
    }

    /* scale note */
    ctx.fillStyle = '#4A5A75'; ctx.font = '10.5px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('ramp length 10 m along the slope · s measured from the bottom', 20, H - 18);
  }

  function drawFBD() {
    var cv = G['fbd-canvas'];
    if (!cv) return;
    var f = U.fitCanvas(cv), ctx = f.ctx, W = f.w, H = f.h;
    ctx.clearRect(0, 0, W, H);
    var p = S.params;
    var r = frictionNow();
    var th = p.thetaDeg / 180 * Math.PI;
    var cx = W / 2, cy = H / 2 + 16;

    /* body */
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    var Wt = p.m * p.g;
    var s = 56 / Math.max(Wt, Math.abs(r.N), Math.abs(r.friction), p.push, 1);
    /* slope directions in canvas coords */
    var ux = Math.cos(th), uy = -Math.sin(th);        // up-slope
    var nx = -Math.sin(th), ny = -Math.cos(th);       // outward normal

    arrow(ctx, cx, cy, 0, Wt * s, '#1E9E7B', 'W = ' + U.fmt(Wt, 0) + ' N');
    arrow(ctx, cx, cy, r.N * s * nx, r.N * s * ny, '#4A7DE0', 'N = ' + U.fmt(r.N, 0) + ' N');
    if (p.push > 0.5) arrow(ctx, cx, cy, p.push * s * ux, p.push * s * uy, '#FF6B50', 'push ' + U.fmt(p.push, 0) + ' N');
    if (Math.abs(r.friction) > 0.5) arrow(ctx, cx, cy, r.friction * s * ux, r.friction * s * uy, '#B07E00', 'f = ' + U.fmt(Math.abs(r.friction), 1) + ' N');

    ctx.fillStyle = '#4A5A75'; ctx.font = '10.5px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('Free-body diagram (not to scale)', 10, 16);
  }

  /* ---------------- canvas helpers ---------------- */
  function line(ctx, x1, y1, x2, y2, color, w) {
    ctx.strokeStyle = color || '#C3CDDD'; ctx.lineWidth = w || 1;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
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
  function arrow(ctx, x, y, dx, dy, color, label) {
    var len = Math.hypot(dx, dy);
    if (len < 3) return;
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
      var mx = x + dx / 2, my = y + dy / 2;
      var off = 12;
      ctx.textAlign = 'center';
      ctx.fillText(label, mx + (Math.abs(dy) < 1 ? 0 : (dx >= 0 ? off : -off)), my + (Math.abs(dy) < 1 ? (dy >= 0 ? -8 : 14) : -6));
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
