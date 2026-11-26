/* Nerdlyy — Charged-Particle Orbits Lab (Chapter 10): circular motion in a
   uniform field with r = mv/qB drawn to scale, a radius ruler, period
   readout T = 2πm/qB (no v in it!), a two-isotope mass-spectrometer
   challenge and a helical-motion note when v gains a parallel component. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.orbits, K = N.labkit;
  var LAB = 'particle-orbits';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var C = {
    ink: '#172747', soft: '#3E4F6D', gray: '#4A5A75',
    coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#8DB5F4', blueDeep: '#5B8DEF', mintDeep: '#1E9E7B'
  };

  var PARTICLES = [
    { id: 'electron', name: 'Electron', q: -P.Q_E, m: P.M_E },
    { id: 'proton', name: 'Proton', q: P.Q_E, m: P.M_P },
    { id: 'alpha', name: 'Alpha particle', q: 2 * P.Q_E, m: P.M_ALPHA }
  ];
  var ISOTOPES = [
    { name: '\u00b2\u2070Ne\u207a (20 u)', m: 20 * P.U_MASS },
    { name: '\u00b2\u00b2Ne\u207a (22 u)', m: 22 * P.U_MASS }
  ];

  var T_VIS = 6;              // real seconds per orbit (visual rate)

  var S = {
    pIdx: 1, v: 2e6, B: 0.5,
    massSpec: false, helical: false, vPar: 4e5,
    tSim: 0, running: true,
    st: null, st2: null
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

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'graph-canvas', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result',
     'm-r', 'm-t', 'm-f', 'm-p', 'm-ke', 'm-ratio', 'm-sep', 'm-pitch'
    ].forEach(function (id) { G[id] = document.getElementById(id); });
    ['btn-p-electron', 'btn-p-proton', 'btn-p-alpha', 'btn-massspec', 'btn-helical'].forEach(function (id) { G[id] = document.getElementById(id); });

    G['btn-p-electron'].addEventListener('click', function () { setParticle(0); });
    G['btn-p-proton'].addEventListener('click', function () { setParticle(1); });
    G['btn-p-alpha'].addEventListener('click', function () { setParticle(2); });
    G['btn-massspec'].addEventListener('click', function () {
      S.massSpec = !S.massSpec;
      G['btn-massspec'].className = 'btn ' + (S.massSpec ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
      U.toast(S.massSpec ? 'Mass spectrometer: two neon isotopes fired with the same speed — radii ratio = mass ratio.' : 'Single-particle mode.', 'info');
      fire(); update();
    });
    G['btn-helical'].addEventListener('click', function () {
      S.helical = !S.helical;
      G['btn-helical'].className = 'btn ' + (S.helical ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
      var rowVp = document.getElementById('row-vpar');
      if (rowVp) rowVp.style.display = S.helical ? '' : 'none';
      U.toast(S.helical ? 'Added velocity along B: the circle becomes a helix (edge-on view drawn).' : 'Back to pure circular motion.', 'info');
      fire(); update();
    });

    K.bindSlider('v', function (v) { S.v = v; fire(); update(); }, function (v) { return csci(v, 2) + ' m/s'; });
    K.bindSlider('B', function (v) { S.B = v; fire(); update(); }, function (v) { return U.fmt(v, 2) + ' T'; });
    K.bindSlider('vpar', function (v) { S.vPar = v; fire(); update(); }, function (v) { return csci(v, 2) + ' m/s'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        var q = S.massSpec ? P.Q_E : part().q;
        var mRef = S.massSpec ? ISOTOPES[0].m : part().m;
        var T = P.period(mRef, Math.abs(q), S.B);
        var simDt = dt * (T / T_VIS);
        var n = 8, i;
        for (i = 0; i < n; i++) {
          P.stepParticle(S.st, q, mRef, S.B, simDt / n);
          if (S.st2) P.stepParticle(S.st2, q, ISOTOPES[1].m, S.B, simDt / n);
        }
        S.tSim += simDt;
        update(true);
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
        loop.stop(); S.running = false;
        S.pIdx = 1; S.v = 2e6; S.B = 0.5; S.massSpec = false; S.helical = false; S.vPar = 4e5;
        ['v', 'B', 'vpar'].forEach(function (id) {
          var sl = document.getElementById(id);
          if (sl) sl.dispatchEvent(new Event('input'));
        });
        ['electron', 'proton', 'alpha'].forEach(function (id, j) {
          var b = G['btn-p-' + id];
          if (b) b.className = 'btn ' + (j === 1 ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
        });
        G['btn-massspec'].className = 'btn btn-ghost btn-sm';
        G['btn-helical'].className = 'btn btn-ghost btn-sm';
        var rowVp = document.getElementById('row-vpar');
        if (rowVp) rowVp.style.display = 'none';
        setParticle(1);
        btns.set('idle');
      }
    });

    if (!REDUCED) { S.running = true; loop.start(); btns.set('running'); }
    else btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var r = P.radius(P.M_P, S.v, P.Q_E, S.B);
        return {
          actual: r * 1000, unit: 'mm', digits: 1,
          note: 'r = mv/qB = (1.6726\u00d710\u207b\u00b2\u2077 kg \u00d7 ' + csci(S.v, 2) + ' m/s)/(1.602\u00d710\u207b\u00b9\u2079 C \u00d7 ' +
            U.fmt(S.B, 2) + ' T) = ' + csci(r, 3) + ' m. With the defaults (proton, v = 2\u00d710\u2076 m/s, B = 0.5 T) that is 41.8 mm \u2014 an electron under the same conditions would orbit 1836\u00d7 tighter.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Particle orbits \u2014 check your understanding',
        questions: [
          {
            q: 'An electron circles in a 0.5 T field. Doubling its speed',
            options: ['doubles the orbit radius and doubles the period', 'doubles the radius, leaves the period unchanged', 'leaves the radius unchanged, doubles the period', 'halves the radius'],
            answer: 1,
            explain: 'r = mv/qB grows linearly with v, but T = 2\u03c0m/qB contains no v at all \u2014 fast and slow electrons take exactly the same time to go round (7.15\u00d710\u207b\u00b9\u00b9 s in 0.5 T). That speed-independence is what makes the cyclotron work.'
          },
          {
            q: 'In a mass spectrometer, two singly-charged isotopes enter the same field at the same speed. The heavier one',
            options: ['circles with the larger radius', 'circles with the smaller radius', 'has the shorter period', 'goes straight'],
            answer: 0,
            explain: 'r = mv/qB \u2192 r \u221d m for identical v and q. Neon-22 lands 10% farther out than neon-20, and the detector gap 2(r\u2082 \u2212 r\u2081) is what betrays the mass difference \u2014 try the mass-spec mode.'
          },
          {
            q: 'A proton and an electron move at the same speed in the same field. Compared with the electron, the proton\u2019s orbit is',
            options: ['the same size', '1836 times larger', '1836 times smaller', 'half the size'],
            answer: 1,
            explain: 'r = mv/qB \u221d m, and m\u209a/m\u2091 = 1836. At v = 2\u00d710\u2076 m/s in 0.5 T the electron\u2019s circle is 0.023 mm across while the proton\u2019s is 8.4 cm across.'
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
    update();
  }

  /* ---------------- state ---------------- */

  function fire() {
    var p = part();
    // start on the left edge of the orbit circle, moving up
    S.st = { x: 0, y: -0, vx: 0, vy: S.v };
    if (S.massSpec) S.st2 = { x: 0, y: 0, vx: 0, vy: S.v };
    else S.st2 = null;
    S.tSim = 0;
  }

  function update(skipDraw) {
    var p = part();
    var qRef = S.massSpec ? P.Q_E : Math.abs(p.q);
    var mRef = S.massSpec ? ISOTOPES[1].m : p.m;
    var r = P.radius(mRef, S.v, qRef, S.B);
    var T = P.period(mRef, qRef, S.B);
    if (G['m-r']) {
      G['m-r'].innerHTML = U.sci(r, 3) + ' <span class="unit">m' + (S.massSpec ? ' (heavy isotope)' : '') + '</span>';
      G['m-t'].innerHTML = U.sci(T, 3) + ' <span class="unit">s' + (S.massSpec ? ' (both isotopes)' : '') + '</span>';
      G['m-f'].innerHTML = U.sci(P.frequency(mRef, qRef, S.B), 3) + ' <span class="unit">Hz</span>';
      G['m-p'].innerHTML = S.massSpec ? '+e \u00b7 m = 20 u and 22 u' : csci(Math.abs(p.q), 3) + ' C \u00b7 m = ' + csci(p.m, 3) + ' kg';
      var ke = 0.5 * p.m * S.v * S.v;
      G['m-ke'].innerHTML = U.sci(ke, 3) + ' <span class="unit">J</span>' + (ke > 1e-14 ? ' (' + U.fmt(ke / 1.602e-19, 1) + ' eV)' : '');
      if (S.massSpec) {
        var ms = P.massSpec(ISOTOPES[0].m, ISOTOPES[1].m, S.v, P.Q_E, S.B);
        G['m-ratio'].innerHTML = U.fmt(ms.ratio, 3) + ' <span class="unit">(= 22/20 mass ratio)</span>';
        G['m-sep'].innerHTML = U.sci(ms.separation, 3) + ' <span class="unit">m</span>';
      } else {
        G['m-ratio'].innerHTML = '\u2014';
        G['m-sep'].innerHTML = '\u2014';
      }
      if (S.helical) {
        G['m-pitch'].innerHTML = U.sci(P.pitch(S.vPar, p.m, Math.abs(p.q), S.B), 3) + ' <span class="unit">m per turn</span>';
      } else {
        G['m-pitch'].innerHTML = '\u2014';
      }
    }
    if (G['sim-badge']) {
      var who = S.massSpec ? 'neon isotopes (single charge)' : p.name;
      G['sim-badge'].textContent = (S.running ? 'Orbiting' : 'Paused') + ' \u00b7 ' + who + ' \u00b7 v = ' + csci(S.v, 2) +
        ' m/s \u00b7 B = ' + U.fmt(S.B, 2) + ' T \u00b7 r = ' + csci(r, 2) + ' m \u00b7 T = ' + csci(T, 2) +
        ' s \u00b7 slow-motion \u00d7' + csci(T / T_VIS, 2);
    }
    if (graph) {
      // radius vs speed for the current particle, marker at current v
      var pts = [];
      for (var vv = 2e5; vv <= 5e6; vv += 1e5) pts.push({ x: vv / 1e6, y: P.radius(p.m, vv, Math.abs(p.q), S.B) });
      graph.setSeries([{ points: pts, color: '#FF6B50', label: 'r = mv/qB (B = ' + U.fmt(S.B, 2) + ' T)' }],
        { xLabel: 'Speed v (×10⁶ m/s)', yLabel: 'Radius r (m)' });
      graph.setMarker(S.v / 1e6, r, '#172747');
      graph.draw();
    }
    if (!skipDraw) draw();
  }

  /* ---------------- drawing ---------------- */

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;

    var p = part();
    // orbit geometry: ions are fired upward from a slit; for q > 0 in an out-of-page
    // field the force is +x, so each circle's centre sits r to the +x of the slit.
    var dirX = (S.massSpec ? +1 : (part().q > 0 ? 1 : -1));
    var massR = S.massSpec ? Math.max(P.radius(ISOTOPES[0].m, S.v, P.Q_E, S.B), P.radius(ISOTOPES[1].m, S.v, P.Q_E, S.B)) : 0;
    var r = S.massSpec ? massR : P.radius(p.m, S.v, Math.abs(p.q), S.B);
    if (!isFinite(r) || r <= 0) r = 1;
    var s = (Math.min(W * (S.helical ? 0.55 : 0.9), H) * 0.38) / r;

    var cx, cy, slitX, slitY;
    if (S.helical) { cx = W * 0.30; cy = H / 2; }
    else { cx = W / 2; cy = H / 2; }
    slitY = cy;
    slitX = cx - dirX * r * s;

    ctx.clearRect(0, 0, W, H);

    // faint field glyphs (B out of the page)
    var gs = 76;
    ctx.strokeStyle = 'rgba(141,184,244,.45)'; ctx.fillStyle = 'rgba(141,184,244,.45)'; ctx.lineWidth = 1.4;
    for (var py = gs / 2; py < H; py += gs) {
      for (var px = gs / 2; px < W; px += gs) {
        if (Math.hypot(px - cx, py - cy) < r * s + 26) continue;
        var rr = 4 + 6 * U.clamp(S.B / 1.5, 0.2, 1);
        ctx.beginPath(); ctx.arc(px, py, rr, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(px, py, rr * 0.32, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.fillStyle = C.soft; ctx.font = '10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    ctx.fillText('B = ' + U.fmt(S.B, 2) + ' T out of the page (\u2299)', 12, H - 10);

    // orbits
    if (S.massSpec) {
      var ms = P.massSpec(ISOTOPES[0].m, ISOTOPES[1].m, S.v, P.Q_E, S.B);
      var c1x = slitX + ms.r1 * s, c2x = slitX + ms.r2 * s;
      drawOrbit(ctx, c1x, slitY, ms.r1 * s, 'rgba(141,184,244,.9)');
      drawOrbit(ctx, c2x, slitY, ms.r2 * s, 'rgba(255,107,80,.9)');
      // slit
      ctx.fillStyle = C.ink;
      ctx.fillRect(slitX - 3, slitY - 10, 6, 20);
      ctx.fillStyle = C.soft; ctx.font = '600 10.5px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText('entry slit', slitX, slitY + 14);
      // landing points after half a turn: 2r from the slit
      var l1x = slitX + 2 * ms.r1 * s, l2x = slitX + 2 * ms.r2 * s;
      ctx.fillStyle = C.blueDeep;
      ctx.beginPath(); ctx.arc(l1x, slitY, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.coralDeep;
      ctx.beginPath(); ctx.arc(l2x, slitY, 4, 0, Math.PI * 2); ctx.fill();
      // detector plate beyond the heavy landing point
      ctx.strokeStyle = C.ink; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(l2x + 8, slitY - 26); ctx.lineTo(l2x + 8, slitY + 26); ctx.stroke();
      ctx.fillStyle = C.soft; ctx.font = '600 10.5px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText('detector', l2x + 8, slitY + 30);
      // separation callout between the two landing points
      ctx.strokeStyle = C.coralDeep; ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(l1x, slitY - 34); ctx.lineTo(l2x, slitY - 34); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = C.coralDeep; ctx.font = '600 11px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText('gap = 2(r\u2082 \u2212 r\u2081) = ' + csci(ms.separation, 2) + ' m', (l1x + l2x) / 2, slitY - 38);
      // particles on their way
      drawDot(ctx, slitX + S.st.x * s, slitY - S.st.y * s, C.blueDeep, ISOTOPES[0].name);
      drawDot(ctx, slitX + S.st2.x * s, slitY - S.st2.y * s, C.coralDeep, ISOTOPES[1].name);
      // radius ruler for the heavy orbit
      ruler(ctx, c2x, slitY, c2x + ms.r2 * s, slitY, 'r\u2082 = ' + csci(ms.r2, 2) + ' m');
    } else {
      var ocx = slitX + dirX * r * s;
      drawOrbit(ctx, ocx, cy, r * s, 'rgba(23,39,71,.55)');
      drawDot(ctx, slitX + S.st.x * s, slitY - S.st.y * s, p.q > 0 ? C.coralDeep : C.blueDeep, p.name.toLowerCase());
      ruler(ctx, ocx, cy, ocx + dirX * r * s, cy, 'r = ' + csci(r, 2) + ' m');
      // velocity vector at the particle
      var vmag = P.speed(S.st) || 1;
      var vpx = (S.st.vx / vmag) * 40, vpy = -(S.st.vy / vmag) * 40;
      var pxp = slitX + S.st.x * s, pyp = slitY - S.st.y * s;
      ctx.strokeStyle = C.ink; ctx.fillStyle = C.ink; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(pxp, pyp); ctx.lineTo(pxp + vpx, pyp + vpy); ctx.stroke();
      var ang = Math.atan2(vpy, vpx);
      ctx.beginPath();
      ctx.moveTo(pxp + vpx, pyp + vpy);
      ctx.lineTo(pxp + vpx + Math.cos(ang + 2.7) * 7, pyp + vpy + Math.sin(ang + 2.7) * 7);
      ctx.lineTo(pxp + vpx + Math.cos(ang - 2.7) * 7, pyp + vpy + Math.sin(ang - 2.7) * 7);
      ctx.closePath(); ctx.fill();
    }

    // helical edge-on view
    if (S.helical) {
      var hx = W * 0.68, hy = H / 2;
      var T = P.period(p.m, Math.abs(p.q), S.B);
      var pitchM = P.pitch(S.vPar, p.m, Math.abs(p.q), S.B);
      var amp = Math.min(r * s, H * 0.24);
      var cycles = 2.2;
      var span = W * 0.26;
      ctx.strokeStyle = 'rgba(30,158,123,.85)'; ctx.lineWidth = 2;
      ctx.beginPath();
      var steps = 160;
      for (var i = 0; i <= steps; i++) {
        var t = (i / steps) * cycles * T;
        var xx = hx - span / 2 + (i / steps) * span;
        var yy = hy - Math.sin(2 * Math.PI * t / T) * amp;
        if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
      }
      ctx.stroke();
      // axis (field direction)
      ctx.strokeStyle = 'rgba(91,107,132,.7)'; ctx.lineWidth = 1.4;
      ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.moveTo(hx - span / 2 - 14, hy); ctx.lineTo(hx + span / 2 + 14, hy); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = C.soft; ctx.font = '10.5px Segoe UI, system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText('edge-on: helix around B', hx, hy + amp + 14);
      // pitch ruler: one full turn of the sine
      var waveLen = span / cycles;
      var p1x = hx - span / 2, p2x = p1x + waveLen;
      ctx.strokeStyle = C.coralDeep; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(p1x, hy - amp - 14); ctx.lineTo(p2x, hy - amp - 14); ctx.stroke();
      [p1x, p2x].forEach(function (x) {
        ctx.beginPath(); ctx.moveTo(x, hy - amp - 18); ctx.lineTo(x, hy - amp - 10); ctx.stroke();
      });
      ctx.fillStyle = C.coralDeep; ctx.font = '600 10.5px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText('pitch = v\u2096T = ' + csci(pitchM, 2) + ' m', (p1x + p2x) / 2, hy - amp - 20);
    }
  }

  function drawOrbit(ctx, cx, cy, rp, color) {
    ctx.strokeStyle = color; ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(cx, cy, rp, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(23,39,71,.55)';
    ctx.beginPath(); ctx.arc(cx, cy, 2.6, 0, Math.PI * 2); ctx.fill();
  }

  function drawDot(ctx, x, y, color, label) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(label, x + 10, y - 4);
  }

  function ruler(ctx, x1, y1, x2, y2, label) {
    ctx.strokeStyle = '#D94F38'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    [x1, x2].forEach(function (x) {
      ctx.beginPath(); ctx.moveTo(x, y1 - 6); ctx.lineTo(x, y1 + 6); ctx.stroke();
    });
    ctx.fillStyle = '#D94F38'; ctx.font = '600 11px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText(label, (x1 + x2) / 2, y1 - 10);
  }
})(window.NERDLYY = window.NERDLYY || {});
