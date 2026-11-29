/* Nerdlyy — Faraday Induction Lab (Chapter 10). Two experiments in one:
   MAGNET mode — drag or auto-run a bar magnet through a coil and watch the
   flux linkage and the EMF eps = -N dPhi/dt trace the famous two-lobed
   spike on the chart recorder; ROD mode — slide a rod along rails across
   a field and read the steady motional EMF eps = BLv driving a lamp. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.faraday, K = N.labkit;
  var LAB = 'faraday';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var C = {
    ink: '#172747', soft: '#3E4F6D', gray: '#4A5A75',
    coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#8DB5F4', blueDeep: '#5B8DEF', mintDeep: '#1E9E7B'
  };

  var A_CHAR = 0.07;          // coil characteristic radius (m)
  var R_COIL = 5;             // coil resistance (ohm)
  var R_ROD = 4;              // rod circuit resistance (ohm)
  var TRACE_WIN = 8;          // seconds kept on the chart recorder
  var MAG_X0 = -0.36, MAG_X1 = 0.36, MAG_END = 0.30;
  var ROD_X0 = 0.06, ROD_X1 = 1.04;

  var S = {
    mode: 'magnet',
    peak: 2.0e-3, speed: 0.20, turns: 100,          // magnet mode
    magX: MAG_X0, phiPrev: 0, epsNow: 0, epsPeak: 0,
    B: 0.4, L: 0.5, v: 3.0, rodX: ROD_X0,           // rod mode
    trace: [], t: 0, running: false, dragging: false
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
  function sign(v, d) {
    if (!isFinite(v)) return '\u2014';
    return (v < 0 ? '\u2212' : '') + Math.abs(v).toFixed(d == null ? 3 : d);
  }

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'graph-canvas', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result',
     'm-emf', 'm-link', 'm-rate', 'm-peak', 'm-aux'
    ].forEach(function (id) { G[id] = document.getElementById(id); });
    ['btn-mode-magnet', 'btn-mode-rod'].forEach(function (id) { G[id] = document.getElementById(id); });

    G['btn-mode-magnet'].addEventListener('click', function () { setMode('magnet'); });
    G['btn-mode-rod'].addEventListener('click', function () { setMode('rod'); });

    K.bindSlider('peak', function (v) { S.peak = v * 1e-3; refreshPhi(); }, function (v) { return U.fmt(v, 1) + ' mWb per turn at centre'; });
    K.bindSlider('speed', function (v) { S.speed = v; }, function (v) { return U.fmt(v, 2) + ' m/s'; });
    K.bindSlider('turns', function (v) { S.turns = Math.round(v); }, function (v) { return U.fmt(v, 0) + ' turns'; });
    K.bindSlider('B', function (v) { S.B = v; }, function (v) { return U.fmt(v, 2) + ' T (into page \u2297)'; });
    K.bindSlider('L', function (v) { S.L = v; }, function (v) { return U.fmt(v, 2) + ' m'; });
    K.bindSlider('v', function (v) { S.v = v; }, function (v) { return U.fmt(v, 1) + ' m/s'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        S.t += dt;
        if (S.mode === 'magnet') {
          if (S.running) S.magX = Math.min(MAG_X1, S.magX + S.speed * dt);
          var phi = P.magnetFlux(S.peak, A_CHAR, S.magX);
          S.epsNow = P.emf(S.turns, phi - S.phiPrev, dt);
          S.phiPrev = phi;
          S.epsPeak = Math.max(S.epsPeak, Math.abs(S.epsNow));
          S.trace.push({ t: S.t, v: S.epsNow });
          if (S.magX >= MAG_X1) return false;          // pass complete
        } else {
          if (S.running) S.rodX = Math.min(ROD_X1, S.rodX + S.v * dt);
          var eps = P.motionalEmf(S.B, S.L, S.running ? S.v : 0);
          S.epsNow = eps;
          S.epsPeak = Math.max(S.epsPeak, eps);
          S.trace.push({ t: S.t, v: eps });
          if (S.rodX >= ROD_X1) return false;
        }
        while (S.trace.length && S.trace[0].t < S.t - TRACE_WIN) S.trace.shift();
        update();
        return true;
      },
      draw: draw,
      onDone: function () {
        S.running = false;
        btnsRef && btnsRef.set('idle');
        U.toast(S.mode === 'magnet'
          ? 'Pass complete \u2014 two opposite lobes traced on the recorder.'
          : 'Rod reached the end \u2014 the EMF died with the motion.', 'ok');
      }
    });
    var btnsRef;

    var btns = K.runButtons({
      onRun: function () {
        if (S.mode === 'magnet' && S.magX >= MAG_END) rearmMagnet();
        if (S.mode === 'rod' && S.rodX >= ROD_X1 - 0.02) { S.rodX = ROD_X0; S.epsPeak = 0; }
        S.running = true;
        S.phiPrev = P.magnetFlux(S.peak, A_CHAR, S.magX);
        loop.start(); btns.set('running');
      },
      onPause: function () {
        if (loop.isRunning()) { loop.stop(); S.running = false; S.epsNow = 0; S.trace.push({ t: S.t, v: S.mode === 'rod' ? 0 : 0 }); }
        else { S.running = true; S.phiPrev = P.magnetFlux(S.peak, A_CHAR, S.magX); loop.start(); }
        btns.set(loop.isRunning() ? 'running' : 'paused'); draw(); update();
      },
      onReset: function () {
        loop.stop(); S.running = false; btns.set('idle');
        if (S.mode === 'magnet') {
          S.peak = 2.0e-3; S.speed = 0.20; S.turns = 100;
          rearmMagnet();
        } else {
          S.B = 0.4; S.L = 0.5; S.v = 3.0; S.rodX = ROD_X0;
        }
        S.trace = []; S.epsNow = 0; S.epsPeak = 0;
        ['peak', 'speed', 'turns', 'B', 'L', 'v'].forEach(function (id) {
          var sl = document.getElementById(id);
          if (sl) sl.dispatchEvent(new Event('input'));
        });
        update();
      }
    });
    btnsRef = btns;

    if (!REDUCED) btns.set('idle');
    bindDrag();

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: 0.5, unit: 'V', digits: 2,
          note: '|ε| = NΔΦ/Δt = 100 × 1.0×10⁻³ Wb / 0.20 s = 0.5 V. Same law in the rod mode: ε = BLv = 0.4 × 0.5 × 3 = 0.6 V.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Electromagnetic induction \u2014 check your understanding',
        questions: [
          {
            q: 'A magnet passes through a 100-turn coil so that the flux linkage changes by 1.0×10⁻³ Wb in 0.20 s. The average EMF is',
            options: ['0.5 V', '0.05 V', '5 V', '20 V'],
            answer: 0,
            explain: '|ε| = NΔΦ/Δt = 100 × 1.0×10⁻³ / 0.20 = 0.5 V. Halve the time and it doubles \u2014 speed is the whole game in induction.'
          },
          {
            q: 'The EMF\u2013time trace of one magnet pass shows two lobes of OPPOSITE sign because',
            options: ['the flux first rises, then falls \u2014 dΦ/dt changes sign at the centre', 'the magnet flips over mid-pass', 'the coil resistance changes', 'the field reverses direction'],
            answer: 0,
            explain: 'Flux is maximal exactly when the magnet is inside the coil. Approaching, Φ grows (one sign of dΦ/dt); leaving, Φ decays (the opposite sign). At the peak of Φ the EMF is momentarily zero \u2014 watch the trace cross the axis as the magnet crosses the centre.'
          },
          {
            q: 'A 0.50 m rod moves at 3.0 m/s perpendicular to a 0.40 T field. The motional EMF is',
            options: ['0.60 V', '0.06 V', '6.0 V', '0.15 V'],
            answer: 0,
            explain: 'ε = BLv = 0.40 × 0.50 × 3.0 = 0.60 V \u2014 the rod sweeps out flux at rate BLv. Lenz adds the punchline: the induced current brakes the rod with F = BIL.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    window.addEventListener('resize', function () { draw(); update(); });
    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    S.phiPrev = P.magnetFlux(S.peak, A_CHAR, S.magX);
    update();
  });

  /* ---------------- mode + helpers ---------------- */

  function rearmMagnet() {
    S.magX = MAG_X0; S.epsPeak = 0;
    S.phiPrev = P.magnetFlux(S.peak, A_CHAR, S.magX);
  }
  function refreshPhi() { S.phiPrev = P.magnetFlux(S.peak, A_CHAR, S.magX); }

  function setMode(mode) {
    loop.stop(); S.running = false;
    S.mode = mode;
    ['magnet', 'rod'].forEach(function (m) {
      var b = G['btn-mode-' + m];
      if (b) b.className = 'btn ' + (m === mode ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
    });
    var show = mode === 'magnet';
    ['row-peak', 'row-speed', 'row-turns'].forEach(function (id) {
      var el = document.getElementById(id); if (el) el.style.display = show ? '' : 'none';
    });
    ['row-B', 'row-L', 'row-v'].forEach(function (id) {
      var el = document.getElementById(id); if (el) el.style.display = show ? 'none' : '';
    });
    S.trace = []; S.epsNow = 0; S.epsPeak = 0;
    if (show) rearmMagnet(); else { S.rodX = ROD_X0; }
    var runBtn = document.getElementById('run'); if (runBtn) runBtn.disabled = false;
    var pauseBtn = document.getElementById('pause'); if (pauseBtn) { pauseBtn.disabled = true; pauseBtn.innerHTML = 'Pause ' + U.icon('pause'); }
    var resetBtn = document.getElementById('reset'); if (resetBtn) resetBtn.disabled = false;
    update();
  }

  /* ---------------- drag the magnet ---------------- */

  function bindDrag() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    function toWorldX(e) {
      var r = cv.getBoundingClientRect();
      var px = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
      var appL = 30, appR = r.width - 30;
      return U.clamp(MAG_X0 + (px - appL) / (appR - appL) * (MAG_X1 - MAG_X0), MAG_X0, MAG_X1);
    }
    function down(e) {
      if (S.mode !== 'magnet') return;
      var r = cv.getBoundingClientRect();
      var py = (e.touches ? e.touches[0].clientY : e.clientY) - r.top;
      if (py > r.height * 0.60) return;                    // strip area: no drag
      S.dragging = true;
      S.magX = toWorldX(e);
      refreshPhi();
      if (e.cancelable) e.preventDefault();
    }
    function move(e) {
      if (!S.dragging) return;
      S.magX = toWorldX(e);
      if (e.cancelable) e.preventDefault();
    }
    function up() { if (S.dragging) { S.dragging = false; refreshPhi(); } }
    cv.addEventListener('mousedown', down); cv.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
    cv.addEventListener('touchstart', down, { passive: false });
    cv.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('touchend', up);
  }

  /* ---------------- readouts + graph ---------------- */

  function update() {
    if (G['m-emf']) {
      if (S.mode === 'magnet') {
        var phi = P.magnetFlux(S.peak, A_CHAR, S.magX);
        var link = S.turns * phi;
        G['m-emf'].innerHTML = sign(S.epsNow) + ' <span class="unit">V</span>';
        G['m-link'].innerHTML = csci(link, 2) + ' <span class="unit">Wb-turns</span>';
        G['m-rate'].innerHTML = csci(-S.epsNow / Math.max(1, S.turns), 2) + ' <span class="unit">Wb/s (dΦ/dt)</span>';
        G['m-peak'].innerHTML = sign(S.epsPeak) + ' <span class="unit">V peak this pass</span>';
        G['m-aux'].innerHTML = sign(P.inducedCurrent(S.epsNow, R_COIL)) + ' <span class="unit">A through ' + R_COIL + ' Ω coil</span>';
      } else {
        var eps = P.motionalEmf(S.B, S.L, S.running ? S.v : 0);
        var I = P.inducedCurrent(eps, R_ROD);
        G['m-emf'].innerHTML = sign(eps) + ' <span class="unit">V</span>';
        G['m-link'].innerHTML = csci(S.B * S.L * S.rodX, 2) + ' <span class="unit">Wb swept (BLx)</span>';
        G['m-rate'].innerHTML = csci(S.B * S.L, 2) + ' <span class="unit">Wb per metre of travel</span>';
        G['m-peak'].innerHTML = sign(eps) + ' <span class="unit">V steady</span>';
        G['m-aux'].innerHTML = sign(I) + ' <span class="unit">A · ' + sign(P.dissipatedPower(eps, R_ROD)) +
          ' W in lamp · brake ' + sign(P.rodBrakingForce(S.B, I, S.L)) + ' N</span>';
      }
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = (S.mode === 'magnet' ? 'magnet through coil' : 'rod on rails') +
        ' · ε = ' + sign(S.epsNow) + ' V' + (S.dragging ? ' · dragging' : '');
    }
    if (graph) {
      if (S.mode === 'magnet') {
        var pts = [];
        for (var x = MAG_X0; x <= MAG_X1 + 1e-9; x += 0.012) {
          pts.push({ x: x, y: S.turns * P.magnetFlux(S.peak, A_CHAR, x) });
        }
        graph.setSeries([{ points: pts, color: '#FF6B50', label: 'Flux linkage NΦ(x)' }],
          { xLabel: 'Magnet position x (m)', yLabel: 'NΦ (Wb)' });
        graph.setMarker(S.magX, S.turns * P.magnetFlux(S.peak, A_CHAR, S.magX), '#172747');
      } else {
        var vpts = [];
        for (var v = 0; v <= 5.001; v += 0.25) vpts.push({ x: v, y: P.motionalEmf(S.B, S.L, v) });
        graph.setSeries([{ points: vpts, color: '#5B8DEF', label: 'ε = BLv (line)' }],
          { xLabel: 'Rod speed v (m/s)', yLabel: 'ε (V)' });
        graph.setMarker(S.running ? S.v : 0, P.motionalEmf(S.B, S.L, S.running ? S.v : 0), '#172747');
      }
      graph.draw();
    }
  }

  /* ---------------- drawing ---------------- */

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var stripTop = Math.round(H * 0.62);
    if (S.mode === 'magnet') drawMagnet(ctx, W, stripTop);
    else drawRod(ctx, W, stripTop);
    drawStrip(ctx, W, H, stripTop);
  }

  function drawMagnet(ctx, W, stripTop) {
    var appL = 30, appR = W - 30, cy = stripTop * 0.48;
    function X(x) { return appL + (x - MAG_X0) / (MAG_X1 - MAG_X0) * (appR - appL); }

    /* coil: N turns drawn as stacked vertical ellipses */
    var turns = Math.max(4, Math.min(14, Math.round(S.turns / 40) + 4));
    var ry = Math.min(78, stripTop * 0.34), rx = 11, span = 74;
    var i;
    for (i = 0; i < turns; i++) {
      var ex = W / 2 - span / 2 + span * i / (turns - 1);
      ctx.strokeStyle = 'rgba(23,39,71,.75)'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(ex, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = C.soft; ctx.font = '600 11px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('coil \u00b7 N = ' + S.turns + ' turns \u00b7 R = ' + R_COIL + ' \u03a9', W / 2, cy + ry + 8);

    /* flux arrow through the coil */
    var phi = P.magnetFlux(S.peak, A_CHAR, S.magX);
    var fw = 18 + 52 * U.clamp(Math.abs(phi) / Math.max(1e-9, S.peak), 0, 1);
    ctx.strokeStyle = C.mintDeep; ctx.lineWidth = 2 + 3 * (fw / 70);
    ctx.beginPath(); ctx.moveTo(W / 2 - fw / 2, cy); ctx.lineTo(W / 2 + fw / 2, cy); ctx.stroke();
    arrowHead(ctx, W / 2 + fw / 2, cy, 0, C.mintDeep);

    /* magnet field arcs */
    var mx = X(S.magX), mHalf = 42, mH = 17;
    ctx.strokeStyle = 'rgba(23,39,71,.30)'; ctx.lineWidth = 1.2;
    [[-1, 46], [-1, 74], [1, 46], [1, 74]].forEach(function (arc) {
      var y0 = cy + arc[0] * (mH + 2);
      ctx.beginPath();
      ctx.moveTo(mx + mHalf, y0);
      ctx.bezierCurveTo(mx + mHalf + arc[1] * 0.9, y0 + arc[0] * arc[1] * 0.55,
        mx - mHalf - arc[1] * 0.9, y0 + arc[0] * arc[1] * 0.55, mx - mHalf, y0);
      ctx.stroke();
    });

    /* the bar magnet */
    ctx.fillStyle = 'rgba(141,181,244,.85)';
    ctx.fillRect(mx - mHalf, cy - mH, mHalf, 2 * mH);
    ctx.fillStyle = 'rgba(255,107,80,.85)';
    ctx.fillRect(mx, cy - mH, mHalf, 2 * mH);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.6;
    ctx.strokeRect(mx - mHalf, cy - mH, 2 * mHalf, 2 * mH);
    ctx.fillStyle = '#fff'; ctx.font = '700 14px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('S', mx - mHalf / 2, cy);
    ctx.fillText('N', mx + mHalf / 2, cy);
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('drag me through the coil', mx, cy + mH + 8);

    /* indicator lamp glowing with |eps| */
    var glow = U.clamp(Math.abs(S.epsNow) / Math.max(0.05, S.epsPeak || 0.05), 0, 1);
    ctx.beginPath(); ctx.arc(appL + 16, 24, 9, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,107,80,' + (0.12 + 0.75 * glow).toFixed(3) + ')'; ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('indicator', appL + 32, 24);
  }

  function drawRod(ctx, W, stripTop) {
    var appL = 30, appR = W - 30;
    var worldW = 1.15;
    function X(x) { return appL + x / worldW * (appR - appL); }
    var cy = stripTop * 0.44;
    var s = Math.min(stripTop * 0.62, 150) / Math.max(0.25, S.L);   // px per metre (vertical)
    var ry = S.L / 2 * s;

    /* rails */
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(X(ROD_X0) - 6, cy - ry); ctx.lineTo(X(ROD_X1) + 16, cy - ry); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X(ROD_X0) - 6, cy + ry); ctx.lineTo(X(ROD_X1) + 16, cy + ry); ctx.stroke();

    /* left connecting wire with the lamp */
    var lx = X(ROD_X0) - 6;
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(lx, cy - ry); ctx.lineTo(lx, cy + ry); ctx.stroke();
    var eps = P.motionalEmf(S.B, S.L, S.running ? S.v : 0);
    var Pw = P.dissipatedPower(eps, R_ROD);
    var glow = U.clamp(Pw / 0.25, 0, 1);
    ctx.beginPath(); ctx.arc(lx, cy, 13, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,214,102,' + (0.10 + 0.85 * glow).toFixed(3) + ')'; ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.6; ctx.stroke();
    if (glow > 0.05) {
      ctx.strokeStyle = 'rgba(217,79,56,' + (0.5 * glow).toFixed(3) + ')';
      for (var r2 = 15; r2 < 15 + 10 * glow; r2 += 4) {
        ctx.beginPath(); ctx.arc(lx, cy, r2, 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('lamp (R = ' + R_ROD + ' \u03a9)', lx - 22, cy + 20);

    /* B into the page */
    ctx.strokeStyle = 'rgba(23,39,71,.5)'; ctx.fillStyle = 'rgba(23,39,71,.5)'; ctx.lineWidth = 1.6;
    for (var i = 0; i < 7; i++) {
      var bx = X(ROD_X0 + 0.12 + i * 0.13), by = cy + ((i % 2) ? -1 : 1) * ry * 0.45;
      ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI * 2); ctx.stroke();
      var d = 3.6;
      ctx.beginPath();
      ctx.moveTo(bx - d, by - d); ctx.lineTo(bx + d, by + d);
      ctx.moveTo(bx + d, by - d); ctx.lineTo(bx - d, by + d);
      ctx.stroke();
    }
    ctx.fillStyle = C.soft; ctx.font = '600 11px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText('B \u2297 into page \u00b7 ' + U.fmt(S.B, 2) + ' T', X(0.55), cy - ry - 10);

    /* the rod */
    var rx = X(S.rodX);
    ctx.fillStyle = 'rgba(255,107,80,.9)';
    ctx.fillRect(rx - 5, cy - ry - 8, 10, 2 * ry + 16);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.4;
    ctx.strokeRect(rx - 5, cy - ry - 8, 10, 2 * ry + 16);
    ctx.fillStyle = C.coralDeep; ctx.font = '700 11px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('rod', rx, cy + ry + 12);

    /* current arrows (counter-clockwise: up the rod, left along the top) */
    ctx.strokeStyle = C.mintDeep; ctx.fillStyle = C.mintDeep; ctx.lineWidth = 2;
    arrowHead(ctx, rx, cy - ry - 16, -Math.PI / 2, C.mintDeep);
    ctx.beginPath(); ctx.moveTo(rx, cy - ry - 4); ctx.lineTo(rx, cy - ry - 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X(ROD_X0) + 26, cy - ry); ctx.lineTo(X(ROD_X0) + 78, cy - ry); ctx.stroke();
    arrowHead(ctx, X(ROD_X0) + 22, cy - ry, Math.PI, C.mintDeep);
    ctx.beginPath(); ctx.moveTo(X(ROD_X0) + 78, cy + ry); ctx.lineTo(X(ROD_X0) + 26, cy + ry); ctx.stroke();
    arrowHead(ctx, X(ROD_X0) + 82, cy + ry, 0, C.mintDeep);
    ctx.fillStyle = C.mintDeep; ctx.font = '600 10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    ctx.fillText('induced I', X(ROD_X0) + 30, cy - ry - 6);

    /* braking force on the rod (Lenz) */
    var I = P.inducedCurrent(eps, R_ROD);
    var Fbrake = P.rodBrakingForce(S.B, I, S.L);
    if (Fbrake > 1e-4) {
      var fl = 14 + 40 * U.clamp(Fbrake / 0.1, 0, 1);
      ctx.strokeStyle = C.coralDeep; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(rx - 12, cy - ry - 26); ctx.lineTo(rx - 12 - fl, cy - ry - 26); ctx.stroke();
      arrowHead(ctx, rx - 12 - fl, cy - ry - 26, Math.PI, C.coralDeep);
      ctx.fillStyle = C.coralDeep; ctx.font = '600 10.5px Segoe UI, system-ui, sans-serif';
      ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
      ctx.fillText('Lenz brake ' + sign(Fbrake) + ' N', rx - 16, cy - ry - 30);
    }

    /* speed arrow */
    if (S.running) {
      ctx.strokeStyle = C.ink; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(rx + 14, cy); ctx.lineTo(rx + 14 + 34, cy); ctx.stroke();
      arrowHead(ctx, rx + 48, cy, 0, C.ink);
      ctx.fillStyle = C.ink; ctx.font = '600 11px ui-monospace, monospace';
      ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      ctx.fillText('v = ' + U.fmt(S.v, 1) + ' m/s', rx + 14, cy - 6);
    }
  }

  /* chart-recorder strip: eps(t), signed, rolling window */
  function drawStrip(ctx, W, H, stripTop) {
    var padL = 30, padR = 30, padT = 8;
    var stripH = H - stripTop - 16;
    var zero = stripTop + stripH / 2;
    var i;

    /* frame + grid */
    ctx.fillStyle = 'rgba(250,248,243,.65)';
    ctx.fillRect(padL, stripTop + padT, W - padL - padR, stripH - padT);
    ctx.strokeStyle = 'rgba(23,39,71,.25)'; ctx.lineWidth = 1;
    ctx.strokeRect(padL, stripTop + padT, W - padL - padR, stripH - padT);
    var epsScale = 0.05;
    for (i = 0; i < S.trace.length; i++) epsScale = Math.max(epsScale, Math.abs(S.trace[i].v));
    epsScale *= 1.12;
    var halfPix = (stripH - padT) / 2 - 6;
    function Yv(v) { return zero - U.clamp(v / epsScale, -1, 1) * halfPix; }

    ctx.strokeStyle = 'rgba(23,39,71,.10)';
    [0.5, -0.5, 1, -1].forEach(function (f) {
      ctx.beginPath();
      ctx.moveTo(padL, Yv(f * epsScale / 1.12));
      ctx.lineTo(W - padR, Yv(f * epsScale / 1.12));
      ctx.stroke();
    });
    ctx.strokeStyle = 'rgba(23,39,71,.45)'; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(padL, zero); ctx.lineTo(W - padR, zero); ctx.stroke();
    ctx.setLineDash([]);

    /* time ticks every 2 s */
    var tNow = S.t, t0 = Math.max(0, tNow - TRACE_WIN);
    ctx.fillStyle = C.gray; ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (var tt = Math.ceil(t0 / 2) * 2; tt <= tNow; tt += 2) {
      var xT = padL + (tt - t0) / TRACE_WIN * (W - padL - padR);
      ctx.fillRect(xT - 0.5, stripTop + padT, 1, 4);
      ctx.fillText(tt + ' s', xT, stripTop + padT + 5);
    }

    /* the trace */
    if (S.trace.length > 1) {
      ctx.strokeStyle = C.coral; ctx.lineWidth = 2;
      ctx.beginPath();
      S.trace.forEach(function (p, i2) {
        var x = padL + (p.t - t0) / TRACE_WIN * (W - padL - padR);
        if (i2 === 0) ctx.moveTo(x, Yv(p.v)); else ctx.lineTo(x, Yv(p.v));
      });
      ctx.stroke();
      var last = S.trace[S.trace.length - 1];
      ctx.fillStyle = C.coralDeep;
      ctx.beginPath();
      ctx.arc(padL + (last.t - t0) / TRACE_WIN * (W - padL - padR), Yv(last.v), 3.4, 0, Math.PI * 2);
      ctx.fill();
    }

    /* labels */
    ctx.fillStyle = C.soft; ctx.font = '700 11px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    ctx.fillText('EMF \u03b5 = \u2212N\u0394\u03a6/\u0394t (chart recorder)', padL + 6, stripTop + padT - 1);
    ctx.font = '10px ui-monospace, monospace'; ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    ctx.fillText('+' + epsScale.toFixed(2) + ' V', padL - 4, Yv(epsScale / 1.12));
    ctx.fillText('\u2212' + epsScale.toFixed(2) + ' V', padL - 4, Yv(-epsScale / 1.12));
    ctx.fillText('0', padL - 4, zero);
  }

  function arrowHead(ctx, x, y, ang, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(ang) * 7, y + Math.sin(ang) * 7);
    ctx.lineTo(x + Math.cos(ang + 2.6) * 6, y + Math.sin(ang + 2.6) * 6);
    ctx.lineTo(x + Math.cos(ang - 2.6) * 6, y + Math.sin(ang - 2.6) * 6);
    ctx.closePath(); ctx.fill();
  }
})(window.NERDLYY = window.NERDLYY || {});
