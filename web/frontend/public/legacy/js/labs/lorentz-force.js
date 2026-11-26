/* Nerdlyy — Lorentz Force Lab (Chapter 10): fire a charged particle
   through a uniform magnetic field you aim. F = qvB sin(theta) is drawn
   live at the particle, the speed readout never moves (magnetic force does
   no work), and flipping the sign of the charge flips the force. The
   trajectory is a true 3D helix projected onto the page. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.lorentz, K = N.labkit;
  var LAB = 'lorentz-force';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var C = {
    ink: '#172747', soft: '#3E4F6D', gray: '#4A5A75',
    coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#8DB5F4', blueDeep: '#5B8DEF', mintDeep: '#1E9E7B'
  };

  var PARTICLES = [
    { id: 'electron', name: 'Electron', q: -P.Q_E, m: P.M_E },
    { id: 'proton', name: 'Proton', q: P.Q_E, m: P.M_P },
    { id: 'alpha', name: 'Alpha (\u2074He\u00b2\u207a)', q: 2 * P.Q_E, m: P.M_ALPHA }
  ];

  var T_VIS = 7;             // real seconds per gyration (visual rate)

  var S = {
    pIdx: 0, v: 2e6, B: 0.5, theta: 90, bSign: 1,
    st: null, trail: [], running: false, simRate: 0, tSim: 0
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

  function part() { return PARTICLES[S.pIdx]; }
  function Bvec() {
    var t = S.theta * Math.PI / 180;
    // v starts along +x; theta = angle between v and B.
    // B = B(cos theta) along x (in the page) + B(sin theta) out of the page.
    return { x: S.B * Math.cos(t) * 1, y: 0, z: S.B * Math.sin(t) * S.bSign };
  }

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'graph-canvas', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result',
     'm-f', 'm-theta', 'm-v', 'm-vperp', 'm-vpar', 'm-r', 'm-t', 'm-work'
    ].forEach(function (id) { G[id] = document.getElementById(id); });
    ['btn-p-electron', 'btn-p-proton', 'btn-p-alpha', 'btn-bsign', 'btn-fire'].forEach(function (id) { G[id] = document.getElementById(id); });

    G['btn-p-electron'].addEventListener('click', function () { setParticle(0); });
    G['btn-p-proton'].addEventListener('click', function () { setParticle(1); });
    G['btn-p-alpha'].addEventListener('click', function () { setParticle(2); });
    G['btn-bsign'].addEventListener('click', function () {
      S.bSign *= -1;
      G['btn-bsign'].textContent = S.bSign > 0 ? 'B out of page (\u2299)' : 'B into page (\u2297)';
      fire();
    });
    if (G['btn-fire']) G['btn-fire'].addEventListener('click', function () { fire(); });

    K.bindSlider('v', function (v) { S.v = v; fire(); }, function (v) { return csci(v, 2) + ' m/s'; });
    K.bindSlider('B', function (v) { S.B = v; fire(); }, function (v) { return U.fmt(v, 2) + ' T'; });
    K.bindSlider('theta', function (v) { S.theta = v; fire(); }, function (v) { return U.fmt(v, 0) + '\u00b0 between v and B'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        if (!S.st) return true;
        var p = part();
        var simDt = dt * S.simRate;
        // substep so each rotation step is small
        var T = P.period(p.m, p.q, S.B);
        var nSub = 8, i;
        for (i = 0; i < nSub; i++) P.stepParticle(S.st, p.q, p.m, Bvec(), simDt / nSub);
        S.tSim += simDt;
        S.trail.push({ x: S.st.x, y: S.st.y });
        if (S.trail.length > 420) S.trail.shift();
        if (offView()) fire();
        update();
        return true;
      },
      draw: draw
    });

    var btns = K.runButtons({
      onRun: function () {
        if (!S.st) fire();
        S.running = true; loop.start(); btns.set('running');
      },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else { S.running = true; loop.start(); }
        btns.set(S.running ? 'running' : 'paused'); draw();
      },
      onReset: function () {
        loop.stop(); S.running = false;
        S.pIdx = 0; S.v = 2e6; S.B = 0.5; S.theta = 90; S.bSign = 1;
        ['v', 'B', 'theta'].forEach(function (id) {
          var sl = document.getElementById(id);
          if (sl) sl.dispatchEvent(new Event('input'));
        });
        G['btn-bsign'].textContent = 'B out of page (\u2299)';
        setParticle(0);
        btns.set('idle');
      }
    });

    bindCanvasDrag();

    if (!REDUCED) { S.running = true; loop.start(); btns.set('running'); }
    else btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var p = part();
        var F = P.forceMag(p.q, S.v, S.B, S.theta);
        return {
          actual: F / 1e-13, unit: '\u00d710\u207b\u00b9\u00b3 N', digits: 2,
          note: 'F = |q|vB sin\u03b8 = ' + csci(Math.abs(p.q), 3) + ' C \u00d7 ' + csci(S.v, 2) + ' m/s \u00d7 ' +
            U.fmt(S.B, 2) + ' T \u00d7 sin ' + U.fmt(S.theta, 0) + '\u00b0 = ' + csci(F, 3) + ' N. With the defaults (electron or proton, v = 2\u00d710\u2076 m/s, B = 0.5 T, \u03b8 = 90\u00b0) that is 1.602\u00d710\u207b\u00b9\u00b3 N.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'The Lorentz force \u2014 check your understanding',
        questions: [
          {
            q: 'A charge moves at 2×10⁶ m/s perpendicular to a 0.5 T field. The force on it is F. If the angle between v and B drops to 30°, the force becomes',
            options: ['2F', 'F', 'F/2', 'F/4'],
            answer: 2,
            explain: 'F = qvB sin\u03b8 and sin 30\u00b0 = \u00b9\u2044\u2082, so the force halves. At \u03b8 = 0\u00b0 (v parallel to B) it vanishes entirely \u2014 try the angle slider and watch both the force arrow and the readout.'
          },
          {
            q: 'After ten seconds of circling in the magnetic field, the particle\u2019s speed is',
            options: ['much less than at the start', 'exactly what it started with', 'steadily increasing', 'zero'],
            answer: 1,
            explain: 'The magnetic force is always perpendicular to the velocity, so it does no work: W = F\u00b7v = 0. It changes the direction of v but never its magnitude \u2014 the speed readout in this lab is frozen by physics, not by the code (the integrator rotates v exactly).'
          },
          {
            q: 'A negative charge enters the field moving east; the force on it points north. Under identical conditions a positive charge would feel a force',
            options: ['also north', 'south', 'west', 'zero'],
            answer: 1,
            explain: 'F = qv\u00d7B reverses sign when q does. Swap the electron for a proton in the lab: same speed, same field \u2014 the curve and the force arrow both flip to the mirror image.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    window.addEventListener('resize', draw);
    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    fire();
    update();
  });

  function setParticle(i) {
    S.pIdx = i;
    ['electron', 'proton', 'alpha'].forEach(function (id, j) {
      var b = G['btn-p-' + id];
      if (b) b.className = 'btn ' + (j === i ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
    });
    fire();
  }

  /* ---------------- view + firing ---------------- */

  function viewScale(cv) {
    var p = part();
    var rFull = P.orbitRadius(p.m, S.v, p.q, S.B, 90);   // radius if all of v were perpendicular
    if (!isFinite(rFull) || rFull <= 0) rFull = 1;
    return { rFull: rFull, pxPerM: (cv.h * 0.42) / rFull };
  }

  function fire() {
    var p = part();
    var cvSize = { w: Math.max(320, G['sim-canvas'] ? G['sim-canvas'].getBoundingClientRect().width : 640),
                   h: Math.max(240, G['sim-canvas'] ? G['sim-canvas'].getBoundingClientRect().height : 430) };
    var vs = viewScale(cvSize);
    var wHalf = (cvSize.w / 2) / vs.pxPerM;
    S.st = { x: -wHalf * 0.9, y: 0, z: 0, vx: S.v, vy: 0, vz: 0 };
    S.trail = [{ x: S.st.x, y: 0 }];
    S.tSim = 0;
    var T = P.period(p.m, p.q, S.B);
    S.simRate = T / T_VIS;      // simulated seconds per real second
    update();
    draw();
  }

  function offView() {
    var cv = G['sim-canvas'];
    if (!cv) return false;
    var r = cv.getBoundingClientRect();
    var vs = viewScale({ h: Math.max(240, r.height) });
    var wHalf = (Math.max(320, r.width) / 2) / vs.pxPerM;
    var hHalf = (Math.max(240, r.height) / 2) / vs.pxPerM;
    return Math.abs(S.st.x) > wHalf * 1.08 || Math.abs(S.st.y) > hHalf * 1.15;
  }

  function bindCanvasDrag() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    cv.addEventListener('click', function () { fire(); });
  }

  /* ---------------- readouts ---------------- */

  function update() {
    var p = part();
    var t = S.theta * Math.PI / 180;
    var F = P.forceMag(p.q, S.v, S.B, S.theta);
    var r = P.orbitRadius(p.m, S.v, p.q, S.B, S.theta);
    var T = P.period(p.m, p.q, S.B);
    if (G['m-f']) {
      G['m-f'].innerHTML = U.sci(F, 3) + ' <span class="unit">N</span>';
      G['m-theta'].innerHTML = U.fmt(S.theta, 0) + '\u00b0 <span class="unit">(sin\u03b8 = ' + U.fmt(Math.sin(t), 3) + ')</span>';
      G['m-v'].innerHTML = (S.st ? csci(P.speed(S.st), 4) : csci(S.v, 4)) + ' <span class="unit">m/s</span>';
      G['m-vperp'].innerHTML = csci(S.v * Math.sin(t), 3) + ' <span class="unit">m/s</span>';
      G['m-vpar'].innerHTML = csci(S.v * Math.cos(t), 3) + ' <span class="unit">m/s</span>';
      G['m-r'].innerHTML = isFinite(r) ? U.sci(r, 3) + ' <span class="unit">m</span>' : '\u221e (no bending)';
      G['m-t'].innerHTML = csci(T, 3) + ' <span class="unit">s</span>';
      G['m-work'].innerHTML = '0 <span class="unit">J \u2014 always</span>';
    }
    if (G['sim-badge']) {
      var slow = (T / T_VIS);
      G['sim-badge'].textContent = (S.running ? 'Firing' : 'Paused') + ' \u00b7 ' + p.name + ' \u00b7 v = ' + csci(S.v, 2) +
        ' m/s \u00b7 B = ' + U.fmt(S.B, 2) + ' T \u00b7 \u03b8 = ' + U.fmt(S.theta, 0) + '\u00b0 \u00b7 F = ' + csci(F, 2) +
        ' N \u00b7 slow-motion \u00d7' + csci(slow, 2);
    }
    if (graph) {
      var pts = [];
      for (var th = 0; th <= 90.01; th += 3) {
        pts.push({ x: th, y: P.forceMag(p.q, S.v, S.B, th) });
      }
      graph.setSeries([{ points: pts, color: '#FF6B50', label: 'F(\u03b8) = |q|vB sin\u03b8' }],
        { xLabel: '\u03b8 (degrees)', yLabel: 'F (N)' });
      graph.setMarker(S.theta, F, '#172747');
      graph.draw();
    }
  }

  /* ---------------- drawing ---------------- */

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    var vs = viewScale({ w: W, h: H });
    var s = vs.pxPerM;
    function X(x) { return W / 2 + x * s; }
    function Y(y) { return H / 2 - y * s; }

    ctx.clearRect(0, 0, W, H);

    // field glyphs: out-of-page part as circled dots/crosses, in-page part as horizontal arrows
    var t = S.theta * Math.PI / 180;
    var perpFrac = Math.abs(Math.sin(t)), parFrac = Math.abs(Math.cos(t));
    var gs = 74;
    ctx.lineWidth = 1.5;
    for (var py = gs / 2; py < H; py += gs) {
      for (var px = gs / 2; px < W; px += gs) {
        if (S.st && Math.hypot(px - X(S.st.x), py - Y(S.st.y)) < 34) continue;
        var rr = 3 + 8 * perpFrac * U.clamp(S.B / 1.2, 0.25, 1);
        var col = 'rgba(141,184,244,' + (0.35 + 0.4 * perpFrac) + ')';
        if (perpFrac > 0.04) {
          if (S.bSign > 0) {
            ctx.strokeStyle = col;
            ctx.beginPath(); ctx.arc(px, py, rr, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = col;
            ctx.beginPath(); ctx.arc(px, py, rr * 0.32, 0, Math.PI * 2); ctx.fill();
          } else {
            ctx.strokeStyle = col;
            ctx.beginPath(); ctx.arc(px, py, rr, 0, Math.PI * 2); ctx.stroke();
            var d = rr * 0.5;
            ctx.beginPath();
            ctx.moveTo(px - d, py - d); ctx.lineTo(px + d, py + d);
            ctx.moveTo(px + d, py - d); ctx.lineTo(px - d, py + d);
            ctx.stroke();
          }
        }
        if (parFrac > 0.06) {
          var alen = 8 + 26 * parFrac * U.clamp(S.B / 1.2, 0.25, 1);
          ctx.strokeStyle = 'rgba(141,184,244,.55)'; ctx.fillStyle = 'rgba(141,184,244,.55)';
          ctx.beginPath(); ctx.moveTo(px - alen, py + rr + 6); ctx.lineTo(px + alen, py + rr + 6); ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(px + alen, py + rr + 6);
          ctx.lineTo(px + alen - 5, py + rr + 3);
          ctx.lineTo(px + alen - 5, py + rr + 9);
          ctx.closePath(); ctx.fill();
        }
      }
    }
    // legend for the field representation
    ctx.fillStyle = C.soft; ctx.font = '10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    ctx.fillText('B\u208a (out of page) = ' + U.fmt(S.B * Math.sin(t), 2) + ' T \u00b7 B\u2096 (in page, along v) = ' + U.fmt(S.B * Math.cos(t), 2) + ' T \u00b7 3D motion projected onto the page', 12, H - 10);

    if (!S.st) return;

    // trail
    if (S.trail.length > 1) {
      ctx.strokeStyle = 'rgba(30,158,123,.7)'; ctx.lineWidth = 2;
      ctx.beginPath();
      S.trail.forEach(function (p, i) {
        if (i === 0) ctx.moveTo(X(p.x), Y(p.y)); else ctx.lineTo(X(p.x), Y(p.y));
      });
      ctx.stroke();
    }

    // predicted full orbit (dashed) when there is a perpendicular component
    var p = part();
    var r = P.orbitRadius(p.m, S.v, p.q, S.B, S.theta);
    if (isFinite(r) && perpFrac > 0.02) {
      // circle centre: displaced from the particle perpendicular to v by r, sign from q and B
      var f = P.forceOnCharge(p.q, { x: S.st.vx, y: S.st.vy, z: S.st.vz }, Bvec());
      var fm = Math.hypot(f.x, f.y);
      if (fm > 0) {
        var cx = S.st.x + r * (f.x / Math.hypot(f.x, f.y || 1e-30));
        var cy = S.st.y + r * (f.y / Math.hypot(f.x, f.y || 1e-30));
        ctx.strokeStyle = 'rgba(23,39,71,.28)'; ctx.lineWidth = 1.2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath(); ctx.arc(X(cx), Y(cy), r * s, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(23,39,71,.5)'; ctx.font = '10.5px ui-monospace, monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.fillText('r = ' + csci(r, 2) + ' m', X(cx), Y(cy) - r * s - 4);
      }
    }

    // particle
    var pxp = X(S.st.x), pyp = Y(S.st.y);
    var isPos = p.q > 0;
    ctx.fillStyle = isPos ? C.coralDeep : C.blueDeep;
    ctx.beginPath(); ctx.arc(pxp, pyp, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(p.name.toLowerCase() + ' ' + (isPos ? '+q' : '\u2212q'), pxp + 10, pyp - 4);

    // velocity vector (ink)
    var vmag = P.speed(S.st) || 1;
    var vpx = (S.st.vx / vmag) * 46, vpy = -(S.st.vy / vmag) * 46;
    drawVec(ctx, pxp, pyp, vpx, vpy, C.ink, 'v');

    // force vector (coral)
    var f = P.forceOnCharge(p.q, { x: S.st.vx, y: S.st.vy, z: S.st.vz }, Bvec());
    var fmag = Math.hypot(f.x, f.y);
    if (fmag > 0) {
      var scaleF = 60;
      var fn = Math.hypot(f.x, f.y);
      drawVec(ctx, pxp, pyp, (f.x / fn) * scaleF, -(f.y / fn) * scaleF, C.coralDeep, 'F = qv\u00d7B');
    } else {
      ctx.fillStyle = C.coralDeep; ctx.font = '600 11px ui-monospace, monospace';
      ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      ctx.fillText('F = 0 (v \u2225 B)', pxp + 12, pyp - 14);
    }
  }

  function drawVec(ctx, x, y, dx, dy, color, label) {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke();
    var ang = Math.atan2(dy, dx);
    ctx.beginPath();
    ctx.moveTo(x + dx, y + dy);
    ctx.lineTo(x + dx + Math.cos(ang + 2.7) * 8, y + dy + Math.sin(ang + 2.7) * 8);
    ctx.lineTo(x + dx + Math.cos(ang - 2.7) * 8, y + dy + Math.sin(ang - 2.7) * 8);
    ctx.closePath(); ctx.fill();
    ctx.font = '600 11px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    ctx.fillText(label, x + dx + 4, y + dy - 3);
  }
})(window.NERDLYY = window.NERDLYY || {});
