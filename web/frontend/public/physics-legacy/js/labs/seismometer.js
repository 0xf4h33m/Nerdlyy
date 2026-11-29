/* Nerdlyy — Seismometer Lab (Chapter 10). Side view of the instrument:
   a case shaking with the ground, a magnet mass on a spring (+ damper)
   inside, a coil on the case feeding a voltmeter — with a rolling chart
   recorder of z(t) and ε(t), and the |z|/A response curve for the
   resonance hunt. Physics from js/physics/seismometer.js (RK4). */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.seismo, K = N.labkit;
  var LAB = 'seismometer';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var C = {
    ink: '#172747', soft: '#3E4F6D', gray: '#4A5A75',
    coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#8DB5F4', blueDeep: '#5B8DEF', mintDeep: '#1E9E7B',
    yellow: '#FFD166'
  };

  var MASS = 1, KSPR = 100;            /* the lab instrument: f0 = 1.59 Hz */
  var CC = P.criticalDamping(MASS, KSPR);  /* 20 N·s/m */
  var TRACE_WIN = 6;                   /* seconds kept on the chart recorder */

  var S = {
    A: 0.010, f: 1.0, zeta: 0.2, Gc: 1.0,
    st: { t: 0, z: 0, v: 0 },
    trace: [],
    scaleMax: 0.01
  };
  var G = {}, loop, btnsRef;

  var SUP = { '-': '\u207b', '0': '\u2070', '1': '\u00b9', '2': '\u00b2', '3': '\u00b3', '4': '\u2074', '5': '\u2075', '6': '\u2076', '7': '\u2077', '8': '\u2078', '9': '\u2079' };
  function csci(v, d) {
    if (!isFinite(v)) return '\u2014';
    if (v === 0) return '0';
    d = d == null ? 2 : d;
    var neg = v < 0; v = Math.abs(v);
    var exp = Math.floor(Math.log10(v));
    var mant = v / Math.pow(10, exp);
    var es = String(exp).split('').map(function (ch) { return SUP[ch] || ''; }).join('');
    return (neg ? '\u2212' : '') + mant.toFixed(d) + '\u00d710' + es;
  }
  function dampening(v) { return Math.abs(v) < 1e-13 ? 0 : v; }
  function cDamp() { return S.zeta * CC; }

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'graph-canvas',
     'm-f0', 'm-r', 'm-Z', 'm-vp', 'm-ph', 'm-damp',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('amp', function (v) { S.A = v / 1000; update(); }, function (v) {
      return U.fmt(v, 1) + ' mm ground amplitude';
    });
    K.bindSlider('freq', function (v) { S.f = v; update(); }, function (v) {
      return U.fmt(v, 2) + ' Hz shaking';
    });
    K.bindSlider('zeta', function (v) { S.zeta = v; update(); }, function (v) {
      return U.fmt(v, 2) + ' damping ratio \u03b6';
    });
    K.bindSlider('gen', function (v) { S.Gc = v; update(); }, function (v) {
      return U.fmt(v, 1) + ' V\u00b7s/m coil constant';
    });

    loop = K.makeLoop({
      subDt: 1 / 240,
      step: function (dt) {
        P.stepSeismo(S.st, MASS, KSPR, cDamp(), S.A, S.f, dt);
        S.trace.push({ t: S.st.t, z: S.st.z, e: P.outputVoltage(S.Gc, S.st.v) });
        while (S.trace.length && S.trace[0].t < S.st.t - TRACE_WIN) S.trace.shift();
        update();
        return true;
      },
      draw: function () { drawSim(); drawGraph(); },
      onDone: function () { /* runs until paused */ }
    });

    btnsRef = K.runButtons({
      onRun: function () {
        loop.start();
        btnsRef.set('running');
        U.toast('Shaking the ground at ' + U.fmt(S.f, 2) + ' Hz \u2014 watch the transient ring settle into the steady swing.', 'info');
      },
      onPause: function () {
        if (loop.isRunning()) loop.stop(); else loop.start();
        btnsRef.set(loop.isRunning() ? 'running' : 'paused');
        drawSim(); drawGraph(); update();
      },
      onReset: function () {
        loop.stop();
        S.st = { t: 0, z: 0, v: 0 };
        S.trace = [];
        S.A = 0.010; S.f = 1.0; S.zeta = 0.2; S.Gc = 1.0;
        setSliders({ amp: 10, freq: 1.0, zeta: 0.2, gen: 1.0 });
        drawSim(); drawGraph(); update();
        btnsRef.set('idle');
      }
    });
    btnsRef.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        /* fixed scenario: A = 10 mm, f = 1.0 Hz, zeta = 0.2, m = 1 kg, k = 100 N/m */
        var c = 0.2 * CC;                 /* 4 N·s/m */
        var Z = P.relativeResponseAmp(0.010, 1.0, MASS, KSPR, c);
        return {
          actual: Z * 1000, unit: 'mm', digits: 2,
          note: 'Z = A\u00b7r\u00b2/\u221a((1\u2212r\u00b2)\u00b2 + (2\u03b6r)\u00b2): r = f/f\u2080 = 1.0/1.5915 = 0.628, so r\u00b2 = 0.395, ' +
            '\u221a(0.605\u00b2 + 0.251\u00b2) = 0.655, giving Z = 10 mm \u00d7 0.395/0.655 \u2248 6.0 mm. Set those values and Run \u2014 ' +
            'after the starting ring dies away the z(t) trace settles onto exactly this amplitude.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'The seismometer \u2014 check your understanding',
        questions: [
          {
            q: 'The ground shakes at a frequency far ABOVE the natural frequency f\u2080 (r \u226b 1). The seismic mass',
            options: ['swings with the same amplitude as the ground',
              'stands almost still while the case moves around it',
              'is thrown off its spring entirely',
              'oscillates at f\u2080 with growing amplitude'],
            answer: 1,
            explain: 'At high frequency the soft spring cannot drag the heavy mass along \u2014 inertia leaves it nearly fixed in space. ' +
              'The relative coordinate then follows z \u2248 \u2212y_g, so the recorded trace IS the ground displacement (the recording regime). ' +
              'Try f = 8\u201310 Hz in the lab and watch the mass refuse to move while the case shakes around it.'
          },
          {
            q: 'The coil\u2019s output voltage reads zero. Which situation produces this?',
            options: ['the mass moves with exactly the same velocity as the case \u2014 or the ground is still',
              'the ground is moving but the case is not',
              'the damping is too large',
              'the magnet is too strong'],
            answer: 0,
            explain: '\u03b5 = \u2212G\u00b7\u017c depends only on the RELATIVE velocity between magnet and coil. At low frequencies (r \u226a 1) the ' +
              'mass rides along with the case, \u017c = 0, and nothing is recorded even though everything is moving \u2014 that is why seismometers ' +
              'are built with low f\u2080. An absolutely still ground is just the special case.'
          },
          {
            q: 'For the flattest, most faithful recording you would choose damping',
            options: ['\u03b6 \u2248 0.05, so the instrument resonates strongly',
              '\u03b6 \u2248 0.7 \u2014 near critical, no ringing',
              '\u03b6 \u2248 1.5, heavily over-damped',
              'damping is irrelevant to the trace'],
            answer: 1,
            explain: 'Too little damping and the trace rings at f\u2080, inventing ground motion that never happened; too much and the mass is ' +
              'dragged along, sluggish and small. \u03b6 \u2248 0.7 gives the widest flat response \u2014 sweep the damping slider and watch the ' +
              'regime label change from "rings" through "faithful" to "sluggish".'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); });
    window.addEventListener('resize', function () { drawSim(); drawGraph(); });
    update();
    drawSim();
    drawGraph();
  });

  function setSliders(vals) {
    Object.keys(vals).forEach(function (id) {
      var sl = document.getElementById(id);
      if (sl) sl.value = vals[id];
    });
    Object.keys(vals).forEach(function (id) {
      var sl = document.getElementById(id);
      if (sl) sl.dispatchEvent(new Event('input'));
    });
  }

  /* ---------------- readouts ---------------- */

  function update() {
    var f0 = P.naturalFreq(MASS, KSPR);
    var r = S.f / f0;
    var c = cDamp();
    var Z = P.relativeResponseAmp(S.A, S.f, MASS, KSPR, c);
    var vp = P.peakVoltage(S.Gc, S.A, S.f, MASS, KSPR, c);
    var ph = P.relativeResponsePhase(S.f, MASS, KSPR, c);

    if (G['m-f0']) G['m-f0'].innerHTML = U.fmt(f0, 2) + ' <span class="unit">Hz \u00b7 \u03c9\u2080 = ' + U.fmt(P.naturalAngFreq(MASS, KSPR), 1) + ' rad/s</span>';
    if (G['m-r']) G['m-r'].innerHTML = U.fmt(r, 2) + ' <span class="unit">' + (r < 0.7 ? 'mass follows the case' : r <= 1.4 ? 'near resonance' : 'recording regime') + '</span>';
    if (G['m-Z']) G['m-Z'].innerHTML = U.fmt(Z * 1000, 2) + ' <span class="unit">mm = ' + U.fmt(Z / Math.max(S.A, 1e-9), 2) + '\u00d7A</span>';
    if (G['m-vp']) G['m-vp'].innerHTML = U.fmt(vp, 3) + ' <span class="unit">V (G\u00b7\u03c9\u00b7Z)</span>';
    if (G['m-ph']) G['m-ph'].innerHTML = U.fmt(ph * 180 / Math.PI, 0) + '\u00b0 <span class="unit">behind y\u1d67</span>';
    if (G['m-damp']) {
      var lab = P.dampingLabel(S.zeta);
      var cls = S.zeta < 0.3 ? 'badge-plan' : S.zeta <= 1.05 ? 'badge-ok' : 'badge-dim';
      G['m-damp'].innerHTML = '<span class="badge ' + cls + '">\u03b6 = ' + U.fmt(S.zeta, 2) + '</span> ' + lab;
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = 'f = ' + U.fmt(S.f, 2) + ' Hz \u00b7 r = ' + U.fmt(r, 2) +
        ' \u00b7 Z = ' + U.fmt(Z * 1000, 1) + ' mm \u00b7 |\u03b5| = ' + U.fmt(vp, 3) + ' V';
    }
  }

  /* ---------------- instrument canvas ---------------- */

  function drawSim() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var yg = P.groundDisplacement(S.st.t, S.A, S.f);
    var z = S.st.z;
    var Zss = P.relativeResponseAmp(S.A, S.f, MASS, KSPR, cDamp());
    S.scaleMax = Math.max(S.scaleMax, Math.abs(yg), Math.abs(z), Zss);
    var need = Math.max(S.A + Zss, S.scaleMax * 1.15, 0.004);
    var pxm = Math.min(W * 0.22, H * 0.30) / need;
    function X(v) { return v * pxm; }

    var groundY = H - 56;
    var caseW = Math.min(W * 0.56, 430);
    var caseY0 = 78, caseY1 = groundY - 8;
    var caseCx = W / 2 + X(yg);
    var massW = Math.min(caseW * 0.30, 104), massH = 52;
    var massCx = caseCx + X(z);
    var massCy = (caseY0 + caseY1) / 2;

    /* inertial reference line (where the mass hangs at rest) */
    ctx.strokeStyle = 'rgba(30,158,123,.65)'; ctx.setLineDash([6, 5]); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(W / 2, 34); ctx.lineTo(W / 2, caseY1 + 6); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = C.mintDeep; ctx.font = '600 10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText('rest position of the mass (inertial frame)', W / 2, 32);

    /* ground with hatching that moves with y_g */
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(14, groundY); ctx.lineTo(W - 14, groundY); ctx.stroke();
    ctx.strokeStyle = 'rgba(23,39,71,.45)'; ctx.lineWidth = 1.4;
    for (var gx = 20 + (X(yg) % 26 + 26) % 26; gx < W - 18; gx += 26) {
      ctx.beginPath(); ctx.moveTo(gx, groundY); ctx.lineTo(gx - 10, groundY + 12); ctx.stroke();
    }
    ctx.fillStyle = C.soft; ctx.font = '600 11px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('ground \u00b7 y\u1d67 = ' + U.fmt(yg * 1000, 1) + ' mm of ' + U.fmt(S.A * 1000, 1) + ' mm at ' + U.fmt(S.f, 2) + ' Hz', 16, groundY + 18);

    /* the case */
    ctx.fillStyle = 'rgba(250,248,243,.9)';
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2.4;
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(caseCx - caseW / 2, caseY0, caseW, caseY1 - caseY0, 10); ctx.fill(); ctx.stroke(); }
    else { ctx.fillRect(caseCx - caseW / 2, caseY0, caseW, caseY1 - caseY0); ctx.strokeRect(caseCx - caseW / 2, caseY0, caseW, caseY1 - caseY0); }
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('case \u2014 shakes with the ground', caseCx, caseY0 + 6);

    /* spring from the case's left wall to the mass */
    var sprX0 = caseCx - caseW / 2 + 12, sprX1 = massCx - massW / 2 - 3;
    drawSpring(ctx, sprX0, massCy, sprX1, 9);
    ctx.fillStyle = C.soft; ctx.font = '600 10px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText('spring k = 100 N/m', (sprX0 + sprX1) / 2, massCy - 26);

    /* damper from the mass to the case's right wall */
    var damX0 = massCx + massW / 2 + 3, damX1 = caseCx + caseW / 2 - 12;
    drawDamper(ctx, damX0, massCy, damX1);
    ctx.fillStyle = C.soft;
    ctx.fillText('damper c = ' + U.fmt(cDamp(), 1) + ' N\u00b7s/m (\u03b6 = ' + U.fmt(S.zeta, 2) + ')', (damX0 + damX1) / 2, massCy - 26);

    /* the magnet mass */
    ctx.fillStyle = 'rgba(141,181,244,.9)';
    ctx.fillRect(massCx - massW / 2, massCy - massH / 2, massW / 2, massH);
    ctx.fillStyle = 'rgba(255,107,80,.9)';
    ctx.fillRect(massCx, massCy - massH / 2, massW / 2, massH);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.8;
    ctx.strokeRect(massCx - massW / 2, massCy - massH / 2, massW, massH);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('S', massCx - massW / 4, massCy);
    ctx.fillText('N', massCx + massW / 4, massCy);
    ctx.fillStyle = C.ink; ctx.font = '700 10.5px ui-monospace, monospace';
    ctx.textBaseline = 'top';
    ctx.fillText('magnet mass m = 1 kg', massCx, massCy + massH / 2 + 5);

    /* coil fixed to the case, wrapped around the mass's rest path */
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2.2;
    [-16, 0, 16].forEach(function (off) {
      ctx.beginPath();
      ctx.ellipse(caseCx + off, massCy, 10, massH * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.fillStyle = C.soft; ctx.font = '600 10px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText('coil on the case', caseCx, massCy - massH * 0.72 - 6);

    /* wires from the coil up to the voltmeter */
    var vmX = Math.min(W - 64, caseCx + caseW / 2 + 44), vmY = 52;
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(caseCx + 16, massCy - massH * 0.72);
    ctx.lineTo(caseCx + 16, caseY0 - 14);
    ctx.lineTo(vmX, vmY + 10);
    ctx.stroke();

    /* voltmeter with a live needle */
    var epsNow = P.outputVoltage(S.Gc, S.st.v);
    var eScale = Math.max(P.peakVoltage(S.Gc, S.A, S.f, MASS, KSPR, cDamp()), 1e-3);
    ctx.beginPath(); ctx.arc(vmX, vmY, 21, 0, Math.PI * 2);
    ctx.fillStyle = '#fff'; ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.stroke();
    var ang = -Math.PI / 2 + U.clamp(epsNow / eScale, -1, 1) * Math.PI / 3;
    ctx.strokeStyle = C.coralDeep; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(vmX, vmY); ctx.lineTo(vmX + Math.cos(ang) * 16, vmY + Math.sin(ang) * 16); ctx.stroke();
    ctx.fillStyle = C.ink; ctx.font = '700 10px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('\u03b5 = ' + (epsNow >= 0 ? '+' : '\u2212') + Math.abs(epsNow).toFixed(3) + ' V', vmX, vmY + 25);
    ctx.fillStyle = C.soft; ctx.font = '600 9.5px Segoe UI, system-ui, sans-serif';
    ctx.fillText('voltmeter', vmX, vmY - 34);

    /* z bracket: relative displacement between case mark and mass */
    if (Math.abs(X(z)) > 6) {
      var by = massCy - massH / 2 - 42;
      ctx.strokeStyle = C.ink; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(caseCx, by); ctx.lineTo(massCx, by); ctx.stroke();
      arrowHead(ctx, caseCx, by, z > 0 ? Math.PI : 0, C.ink);
      arrowHead(ctx, massCx, by, z > 0 ? 0 : Math.PI, C.ink);
      ctx.fillStyle = C.ink; ctx.font = '700 11px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText('z = ' + (z >= 0 ? '+' : '\u2212') + Math.abs(z * 1000).toFixed(1) + ' mm', (caseCx + massCx) / 2, by - 3);
    }

    /* regime caption */
    var f0 = P.naturalFreq(MASS, KSPR), r = S.f / f0;
    ctx.fillStyle = r > 1.4 ? C.mintDeep : r >= 0.7 ? C.coralDeep : C.soft;
    ctx.font = '700 11.5px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(r > 1.4
      ? 'r \u226b 1 \u2014 the mass stands nearly still: the case moves around it (recording regime)'
      : r >= 0.7
        ? 'r \u2248 1 \u2014 near resonance: the swing builds toward Z \u2248 A/(2\u03b6) \u00b7 ' + U.fmt(Zss * 1000, 1) + ' mm'
        : 'r \u226a 1 \u2014 the mass drifts along with the case: little relative motion, weak output',
      W / 2, groundY + 36);
  }

  function drawSpring(ctx, x0, y, x1, coils) {
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
    var len = x1 - x0;
    if (len < 12) len = 12;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    var seg = len / (coils * 2);
    for (var i = 0; i < coils * 2; i++) {
      ctx.lineTo(x0 + seg * (i + 0.5), y + (i % 2 === 0 ? -11 : 11));
    }
    ctx.lineTo(x1, y);
    ctx.stroke();
  }

  function drawDamper(ctx, x0, y, x1) {
    var cylW = 34;
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
    /* piston rod from the mass into the cylinder */
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1 - cylW + 6, y); ctx.stroke();
    /* cylinder attached to the case wall, open toward the mass */
    ctx.strokeRect(x1 - cylW, y - 12, cylW, 24);
    /* piston plate inside */
    ctx.beginPath(); ctx.moveTo(x1 - cylW + 6, y - 10); ctx.lineTo(x1 - cylW + 6, y + 10); ctx.stroke();
  }

  function arrowHead(ctx, x, y, ang, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(ang) * 7, y + Math.sin(ang) * 7);
    ctx.lineTo(x + Math.cos(ang + 2.6) * 6, y + Math.sin(ang + 2.6) * 6);
    ctx.lineTo(x + Math.cos(ang - 2.6) * 6, y + Math.sin(ang - 2.6) * 6);
    ctx.closePath(); ctx.fill();
  }

  /* ---------------- graph canvas ---------------- */

  function drawGraph() {
    var cv = G['graph-canvas'];
    if (!cv) return;
    if (S.trace.length > 1) drawTraces();
    else drawResponse();
  }

  /* rolling chart recorder: z(t) and ε(t) */
  function drawTraces() {
    var cv = G['graph-canvas'];
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var padL = 56, padR = 14, padT = 20, padB = 26;
    var stripGap = 14;
    var stripH = (H - padT - padB - stripGap) / 2;
    var tNow = S.st.t, t0 = Math.max(0, tNow - TRACE_WIN);
    var xw = W - padL - padR;

    var Zss = P.relativeResponseAmp(S.A, S.f, MASS, KSPR, cDamp());
    var vp = P.peakVoltage(S.Gc, S.A, S.f, MASS, KSPR, cDamp());

    var zMax = 1e-4, eMax = 1e-3;
    S.trace.forEach(function (p) {
      zMax = Math.max(zMax, Math.abs(p.z));
      eMax = Math.max(eMax, Math.abs(p.e));
    });
    zMax *= 1.15; eMax *= 1.15;
    zMax = Math.max(zMax, Zss * 1.15); eMax = Math.max(eMax, vp * 1.15);

    function strip(top, label, color, maxV, guide, valueFn, unitLabel) {
      var y0 = top, y1 = top + stripH;
      var mid = (y0 + y1) / 2;
      ctx.fillStyle = 'rgba(250,248,243,.65)';
      ctx.fillRect(padL, y0, xw, stripH);
      ctx.strokeStyle = 'rgba(23,39,71,.25)'; ctx.lineWidth = 1;
      ctx.strokeRect(padL, y0, xw, stripH);
      var half = stripH / 2 - 6;
      function Yv(v) { return mid - U.clamp(v / maxV, -1, 1) * half; }

      /* zero axis */
      ctx.strokeStyle = 'rgba(23,39,71,.45)'; ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(padL, mid); ctx.lineTo(padL + xw, mid); ctx.stroke();
      ctx.setLineDash([]);

      /* steady-state guides */
      if (guide > 1e-9) {
        ctx.strokeStyle = 'rgba(30,158,123,.55)'; ctx.setLineDash([2, 4]); ctx.lineWidth = 1.2;
        [guide, -guide].forEach(function (g) {
          ctx.beginPath(); ctx.moveTo(padL, Yv(g)); ctx.lineTo(padL + xw, Yv(g)); ctx.stroke();
        });
        ctx.setLineDash([]);
      }

      /* the trace */
      ctx.strokeStyle = color; ctx.lineWidth = 2;
      ctx.beginPath();
      S.trace.forEach(function (p, i) {
        var x = padL + (p.t - t0) / TRACE_WIN * xw;
        if (i === 0) ctx.moveTo(x, Yv(valueFn(p))); else ctx.lineTo(x, Yv(valueFn(p)));
      });
      ctx.stroke();
      var last = S.trace[S.trace.length - 1];
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(padL + (last.t - t0) / TRACE_WIN * xw, Yv(valueFn(last)), 3.2, 0, Math.PI * 2);
      ctx.fill();

      /* labels + scale */
      ctx.fillStyle = C.soft; ctx.font = '700 10.5px ui-monospace, monospace';
      ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      ctx.fillText(label, padL + 8, y0 - 3);
      ctx.font = '10px ui-monospace, monospace';
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(unitLabel(maxV), padL - 5, Yv(maxV));
      ctx.fillText('\u2212' + unitLabel(-maxV).replace('+', ''), padL - 5, Yv(-maxV));
    }

    strip(padT, 'relative displacement z (mm) \u2014 dotted: \u00b1Z steady-state', C.blueDeep, zMax, Zss,
      function (p) { return p.z; }, function (v) { return (v * 1000).toFixed(1); });
    strip(padT + stripH + stripGap, 'output voltage \u03b5 = \u2212G\u00b7\u017c (V) \u2014 dotted: \u00b1peak', C.coral, eMax, vp,
      function (p) { return p.e; }, function (v) { return v.toFixed(2); });

    /* time ticks */
    var tAxisY = padT + 2 * stripH + stripGap;
    ctx.fillStyle = C.gray; ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (var tt = Math.ceil(t0); tt <= tNow + 1e-9; tt += 1) {
      var xT = padL + (tt - t0) / TRACE_WIN * xw;
      ctx.fillRect(xT - 0.5, tAxisY - 4, 1, 4);
      if (tt % 1 === 0) ctx.fillText(U.fmt(tt, 0) + ' s', xT, tAxisY);
    }
    ctx.textAlign = 'left';
    ctx.fillText('t \u2192', padL + xw - 34, tAxisY);
  }

  /* idle: displacement response |z|/A versus frequency */
  function drawResponse() {
    var cv = G['graph-canvas'];
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var padL = 56, padR = 16, padT = 18, padB = 42;
    var pw = W - padL - padR, ph = H - padT - padB;
    var fMin = 0.1, fMax = 10;
    var c = cDamp();
    var f0 = P.naturalFreq(MASS, KSPR);

    var series = P.responseSeries(MASS, KSPR, c, fMin, fMax, 140);
    var yMax = 0;
    series.forEach(function (p) { yMax = Math.max(yMax, p.ratio); });
    yMax *= 1.1;
    if (yMax < 1.2) yMax = 1.2;

    function X(f) { return padL + (f - fMin) / (fMax - fMin) * pw; }
    function Y(v) { return padT + ph - v / yMax * ph; }

    /* grid + ticks */
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillStyle = C.gray;
    ctx.strokeStyle = 'rgba(23,39,71,.09)'; ctx.lineWidth = 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (var ft = 1; ft <= 10; ft += 1) {
      ctx.beginPath(); ctx.moveTo(X(ft), padT); ctx.lineTo(X(ft), padT + ph); ctx.stroke();
      ctx.fillText(String(ft), X(ft), padT + ph + 6);
    }
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    var yStep = yMax > 6 ? 2 : yMax > 3 ? 1 : 0.5;
    for (var yt = 0; yt <= yMax + 1e-9; yt += yStep) {
      ctx.beginPath(); ctx.moveTo(padL, Y(yt)); ctx.lineTo(padL + pw, Y(yt)); ctx.stroke();
      ctx.fillText(yt.toFixed(yStep < 1 ? 1 : 0), padL - 6, Y(yt));
    }
    ctx.strokeStyle = C.gray; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + ph); ctx.lineTo(padL + pw, padT + ph); ctx.stroke();

    /* f0 marker */
    ctx.strokeStyle = 'rgba(30,158,123,.7)'; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(X(f0), padT); ctx.lineTo(X(f0), padT + ph); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = C.mintDeep; ctx.font = '700 10px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('f\u2080 = ' + U.fmt(f0, 2) + ' Hz (r = 1)', X(f0), padT + 2);

    /* the response curve */
    ctx.strokeStyle = C.coral; ctx.lineWidth = 2.4;
    ctx.beginPath();
    series.forEach(function (p, i) {
      if (i === 0) ctx.moveTo(X(p.f), Y(p.ratio)); else ctx.lineTo(X(p.f), Y(p.ratio));
    });
    ctx.stroke();

    /* current frequency marker */
    var ratioNow = P.relativeResponseAmp(1, S.f, MASS, KSPR, c);
    ctx.strokeStyle = 'rgba(23,39,71,.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(X(S.f), padT); ctx.lineTo(X(S.f), padT + ph); ctx.stroke();
    ctx.fillStyle = C.ink;
    ctx.beginPath(); ctx.arc(X(S.f), Y(ratioNow), 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = C.ink; ctx.font = '700 10.5px ui-monospace, monospace';
    ctx.textAlign = S.f > 7 ? 'right' : 'left'; ctx.textBaseline = 'bottom';
    ctx.fillText('your f = ' + U.fmt(S.f, 2) + ' Hz \u00b7 |z|/A = ' + U.fmt(ratioNow, 2), X(S.f) + (S.f > 7 ? -8 : 8), Y(ratioNow) - 6);

    /* axis labels */
    ctx.fillStyle = C.soft; ctx.font = '600 11px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText('shaking frequency f (Hz)', padL + pw / 2, H - 4);
    ctx.save(); ctx.translate(13, padT + ph / 2); ctx.rotate(-Math.PI / 2);
    ctx.textBaseline = 'top'; ctx.textAlign = 'center';
    ctx.fillText('|z|/A response', 0, 0); ctx.restore();
  }
})(window.NERDLYY = window.NERDLYY || {});
