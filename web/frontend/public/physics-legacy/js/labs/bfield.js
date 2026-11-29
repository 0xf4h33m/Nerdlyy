/* Nerdlyy — Magnetic Field Lab (Chapter 10): field mapper with four sources
   (bar magnet, straight wire, current loop, solenoid), a compass-needle
   array that swings to the local B direction, traced field lines, a draggable
   probe with magnitude readout and a drawn right-hand-rule hint. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.bfield, K = N.labkit;
  var LAB = 'bfield';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var C = {
    ink: '#172747', soft: '#3E4F6D', gray: '#4A5A75',
    coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#8DB5F4', blueDeep: '#5B8DEF',
    mintDeep: '#1E9E7B'
  };

  /* world window: x in [-0.4, 0.4] m, y in [-0.25, 0.25] m */
  var WX = 0.4, WY = 0.25;
  var SOL = { L: 0.3, R: 0.05 };
  var LOOP_R = 0.05;
  var MAG_LEN = 0.12;

  var S = {
    kind: 'wire', I: 10, n: 1000, p: 0.5, dir: 1,
    probe: { x: 0.05, y: 0 },
    lines: [], compasses: [], needlePhase: 0, running: true
  };
  var G = {}, loop, graph, recomputeTimer = null;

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
     'm-b', 'm-dir', 'm-r', 'm-formula', 'm-center'
    ].forEach(function (id) { G[id] = document.getElementById(id); });
    ['btn-src-wire', 'btn-src-loop', 'btn-src-solenoid', 'btn-src-magnet', 'btn-flip'].forEach(function (id) { G[id] = document.getElementById(id); });

    G['btn-src-wire'].addEventListener('click', function () { setSource('wire'); });
    G['btn-src-loop'].addEventListener('click', function () { setSource('loop'); });
    G['btn-src-solenoid'].addEventListener('click', function () { setSource('solenoid'); });
    G['btn-src-magnet'].addEventListener('click', function () { setSource('magnet'); });
    G['btn-flip'].addEventListener('click', function () {
      S.dir *= -1;
      U.toast(S.dir > 0 ? 'Current reversed: now flowing out of the page (\u2299) at the top.' : 'Current reversed: now flowing into the page (\u2297) at the top.', 'info');
      scheduleRecompute(); update();
    });

    K.bindSlider('I', function (v) { S.I = v; scheduleRecompute(); update(); }, function (v) { return U.fmt(v, 1) + ' A'; });
    K.bindSlider('ndens', function (v) { S.n = v; scheduleRecompute(); update(); }, function (v) { return U.fmt(v, 0) + ' turns/m'; });
    K.bindSlider('pstr', function (v) { S.p = v; scheduleRecompute(); update(); }, function (v) { return U.fmt(v, 2) + ' A\u00b7m'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        S.needlePhase += dt;
        stepNeedles(dt);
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
        S.kind = 'wire'; S.I = 10; S.n = 1000; S.p = 0.5; S.dir = 1;
        S.probe = { x: 0.05, y: 0 };
        syncControls(); setSource('wire'); btns.set('idle'); scheduleRecompute(); update();
      }
    });

    bindProbeDrag();

    if (!REDUCED) { S.running = true; loop.start(); btns.set('running'); }
    else btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var I = (S.kind === 'wire') ? S.I * S.dir : 10;
        return {
          actual: P.wireField(I, 0.05) * 1e6, unit: '\u00b5T', digits: 1,
          note: 'B = \u03bc\u2080I/2\u03c0r = (4\u03c0\u00d710\u207b\u2077 \u00d7 ' + U.fmt(I, 0) + ' A)/(2\u03c0 \u00d7 0.05 m) = 4\u00d710\u207b\u2075 T = ' + U.fmt(P.wireField(I, 0.05) * 1e6, 1) + ' \u00b5T. Select the straight wire with I = 10 A and park the probe 5 cm away to check.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Magnetic fields \u2014 check your understanding',
        questions: [
          {
            q: 'A long straight wire carries 10 A. The field magnitude 5 cm from it is',
            options: ['4\u00d710\u207b\u2075 T', '4\u00d710\u207b\u2073 T', '2\u00d710\u207b\u2075 T', '8\u00d710\u207b\u2075 T'],
            answer: 0,
            explain: 'B = \u03bc\u2080I/2\u03c0r = (4\u03c0\u00d710\u207b\u2077 \u00d7 10 A)/(2\u03c0 \u00d7 0.05 m) = 4\u00d710\u207b\u2075 T \u2014 comparable to Earth\u2019s field near the surface (about 5\u00d710\u207b\u2075 T). Doubling the distance would halve it.'
          },
          {
            q: 'Grasp the wire with your right hand, thumb along the current. Your fingers curl',
            options: ['from N pole to S pole outside a magnet', 'in the direction of the magnetic field circles around the wire', 'along the current itself', 'from the S pole to the N pole inside a magnet'],
            answer: 1,
            explain: 'That IS the right-hand rule for a straight wire: the field lines are concentric circles around the wire, circulating the way your curled fingers point. Flip the current in the lab and watch every compass flip too.'
          },
          {
            q: 'A solenoid has 1000 turns per metre and carries 2 A. The field at its centre is about',
            options: ['2.5\u00d710\u207b\u00b3 T', '2.5\u00d710\u207b\u2076 T', '1.3\u00d710\u207b\u2076 T', '0.5 T'],
            answer: 0,
            explain: 'B = \u03bc\u2080nI = 4\u03c0\u00d710\u207b\u2077 \u00d7 1000 \u00d7 2 = 2.51\u00d710\u207b\u00b3 T \u2014 a thousand times stronger than the wire at 5 cm, because a solenoid stacks hundreds of loops. Inside, the field is also nearly uniform.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    window.addEventListener('resize', function () { layoutCompasses(); scheduleRecompute(); draw(); });
    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    layoutCompasses();
    recompute();
    update();
  });

  /* ---------------- source + control state ---------------- */

  function source() {
    var I = S.I * S.dir;
    if (S.kind === 'wire') return { kind: 'wire', I: I, x: 0, y: 0 };
    if (S.kind === 'loop') return { kind: 'loop', I: I, R: LOOP_R, x: 0, y: 0 };
    if (S.kind === 'solenoid') return { kind: 'solenoid', I: I, n: S.n, L: SOL.L, R: SOL.R, x: 0, y: 0 };
    return { kind: 'magnet', p: S.p * S.dir, x: 0, y: 0, len: MAG_LEN };
  }

  function setSource(kind) {
    S.kind = kind;
    ['wire', 'loop', 'solenoid', 'magnet'].forEach(function (k) {
      var b = G['btn-src-' + k];
      if (b) b.className = 'btn ' + (k === kind ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
    });
    var slI = document.getElementById('I'), slN = document.getElementById('ndens'), slP = document.getElementById('pstr');
    var rowI = document.getElementById('row-I'), rowN = document.getElementById('row-ndens'), rowP = document.getElementById('row-pstr');
    var flip = G['btn-flip'];
    if (rowI) rowI.style.display = kind === 'magnet' ? 'none' : '';
    if (rowN) rowN.style.display = kind === 'solenoid' ? '' : 'none';
    if (rowP) rowP.style.display = kind === 'magnet' ? '' : 'none';
    if (flip) flip.style.display = kind === 'magnet' ? 'none' : '';
    if (slI) slI.value = S.I;
    if (slN) slN.value = S.n;
    if (slP) slP.value = S.p;
    syncControls();
    scheduleRecompute(); update();
  }

  function syncControls() {
    ['I', 'ndens', 'pstr'].forEach(function (id) {
      var sl = document.getElementById(id);
      if (sl) sl.dispatchEvent(new Event('input'));
    });
  }

  /* ---------------- field snapshot (cached per param change) ---------------- */

  function scheduleRecompute() {
    if (recomputeTimer) return;
    recomputeTimer = setTimeout(function () { recomputeTimer = null; recompute(); draw(); }, 90);
  }

  function recompute() {
    var src = source();
    // field lines
    S.lines = [];
    var step = 0.006, maxSteps = 420, i;
    if (src.kind === 'wire') {
      for (i = 0; i < 8; i++) {
        var a = i * Math.PI / 4;
        var seed = { x: 0.045 * Math.cos(a), y: 0.045 * Math.sin(a) };
        S.lines.push(P.traceLine(src, seed.x, seed.y, step, maxSteps, 1));
      }
    } else if (src.kind === 'loop') {
      for (i = -2; i <= 2; i++) {
        S.lines.push(P.traceLine(src, i * 0.014, 0, step, maxSteps, 1));
        S.lines.push(P.traceLine(src, i * 0.014, 0, step, maxSteps, -1));
      }
    } else if (src.kind === 'solenoid') {
      for (i = -2; i <= 2; i++) {
        S.lines.push(P.traceLine(src, i * 0.045, 0, step, maxSteps, 1));
        S.lines.push(P.traceLine(src, i * 0.045, 0, step, maxSteps, -1));
      }
    } else {
      for (i = 0; i < 4; i++) {
        var ang = -0.9 + i * 0.6;
        var sx = src.len / 2 + 0.012 * Math.cos(ang), sy = 0.012 * Math.sin(ang);
        S.lines.push(P.traceLine(src, sx, sy, step, maxSteps, 1));
        S.lines.push(P.traceLine(src, sx, sy, step, maxSteps, -1));
      }
    }
    // compass targets
    S.compasses.forEach(function (cp) {
      var b = P.fieldAt(src, cp.x, cp.y);
      cp.tx = b.x; cp.ty = b.y; cp.mag = b.mag;
    });
  }

  function layoutCompasses() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var rect = cv.getBoundingClientRect();
    var w = Math.max(320, rect.width), h = Math.max(240, rect.height);
    var spacing = 58;
    var cols = Math.floor((w - 40) / spacing), rows = Math.floor((h - 56) / spacing);
    var old = S.compasses;
    S.compasses = [];
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var fx = (c + 0.5) / cols, fy = (r + 0.5) / rows;
        var x = -WX + 2 * WX * fx, y = WY - 2 * WY * fy;
        var prev = null;
        for (var i = 0; i < old.length; i++) if (Math.abs(old[i].x - x) < 0.01 && Math.abs(old[i].y - y) < 0.01) prev = old[i];
        S.compasses.push({ x: x, y: y, angle: prev ? prev.angle : 0, tx: prev ? prev.tx : 0, ty: prev ? prev.ty : 0, mag: prev ? prev.mag : 0 });
      }
    }
  }

  function stepNeedles(dt) {
    var k = Math.min(1, dt * 7);
    S.compasses.forEach(function (cp) {
      if (!(cp.mag > 0)) { cp.angle += Math.sin(S.needlePhase * 2 + cp.x * 40) * dt * 0.15; return; }
      var target = Math.atan2(cp.ty, cp.tx);
      var d = target - cp.angle;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      cp.angle += d * k;
    });
  }

  /* ---------------- probe ---------------- */

  function bindProbeDrag() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var dragging = false;
    function pos(e) {
      var r = cv.getBoundingClientRect();
      var px = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
      var py = (e.touches ? e.touches[0].clientY : e.clientY) - r.top;
      return { px: px, py: py };
    }
    function toWorld(px, py, w, h) {
      var s = Math.min(w / (2 * WX), h / (2 * WY));
      return { x: U.clamp((px - w / 2) / s, -WX + 0.01, WX - 0.01), y: U.clamp((h / 2 - py) / s, -WY + 0.01, WY - 0.01) };
    }
    function down(e) {
      var r = cv.getBoundingClientRect();
      var p = pos(e), w = r.width, h = r.height, s = Math.min(w / (2 * WX), h / (2 * WY));
      var dpx = Math.hypot(p.px - (w / 2 + S.probe.x * s), p.py - (h / 2 - S.probe.y * s));
      if (dpx < 26) dragging = true;
      else { S.probe = toWorld(p.px, p.py, w, h); update(); draw(); }
      if (e.cancelable) e.preventDefault();
    }
    function move(e) {
      if (!dragging) return;
      var r = cv.getBoundingClientRect();
      var p = pos(e);
      S.probe = toWorld(p.px, p.py, r.width, r.height);
      update(); draw();
      if (e.cancelable) e.preventDefault();
    }
    function up() { dragging = false; }
    cv.addEventListener('mousedown', down); cv.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
    cv.addEventListener('touchstart', down, { passive: false });
    cv.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('touchend', up);
  }

  /* ---------------- readouts ---------------- */

  function update() {
    var src = source();
    var b = P.fieldAt(src, S.probe.x, S.probe.y);
    var r = Math.hypot(S.probe.x, S.probe.y);
    if (G['m-b']) {
      G['m-b'].innerHTML = U.sci(b.mag, 3) + ' <span class="unit">T</span>';
      G['m-dir'].innerHTML = b.mag > 1e-12 ? U.fmt(((Math.atan2(b.y, b.x) * 180 / Math.PI) + 360) % 360, 1) + '\u00b0 <span class="unit">from +x axis</span>' : '\u2014';
      G['m-r'].innerHTML = U.fmt(r, 3) + ' <span class="unit">m from centre</span>';
      var f = '', c = '';
      if (src.kind === 'wire') {
        f = 'B = \u03bc\u2080I/2\u03c0r = ' + csci(P.wireField(src.I, r), 2) + ' T';
        c = '\u2014';
      } else if (src.kind === 'loop') {
        f = 'B(probe) from Biot\u2013Savart superposition';
        c = csci(P.loopAxisField(src.I, LOOP_R, 0), 2) + ' T at centre (\u03bc\u2080I/2R)';
      } else if (src.kind === 'solenoid') {
        f = 'B = \u03bc\u2080nI (long-coil centre)';
        c = csci(P.solenoidField(src.I, src.n), 2) + ' T';
      } else {
        f = 'pole model: B = (\u03bc\u2080/4\u03c0) p/r\u00b2 per pole';
        c = 'field leaves N (coral), enters S (blue)';
      }
      G['m-formula'].innerHTML = f;
      G['m-center'].innerHTML = c;
    }
    if (G['sim-badge']) {
      var label = { wire: 'straight wire', loop: 'current loop', solenoid: 'solenoid', magnet: 'bar magnet' }[src.kind];
      var extra = src.kind === 'magnet' ? 'p = ' + U.fmt(src.p, 2) + ' A\u00b7m' :
        'I = ' + U.fmt(src.I, 1) + ' A' + (src.kind === 'solenoid' ? ' \u00b7 n = ' + U.fmt(src.n, 0) + ' /m' : '');
      G['sim-badge'].textContent = label + ' \u00b7 ' + extra + ' \u00b7 B(probe) = ' + csci(b.mag, 2) + ' T';
    }
    // axis-profile graph + probe marker
    if (graph) {
      var pts = [];
      for (var gx = -WX; gx <= WX + 1e-9; gx += (2 * WX) / 48) {
        pts.push({ x: gx, y: P.fieldAt(src, gx, 0).mag });
      }
      graph.setSeries([{ points: pts, color: '#FF6B50', label: '|B| along axis (y = 0)' }],
        { xLabel: 'Position x (m)', yLabel: '|B| (T)' });
      graph.setMarker(S.probe.x, b.mag, '#172747');
      graph.draw();
    }
  }

  /* ---------------- drawing ---------------- */

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    var s = Math.min(W / (2 * WX), H / (2 * WY));
    function X(x) { return W / 2 + x * s; }
    function Y(y) { return H / 2 - y * s; }

    ctx.clearRect(0, 0, W, H);
    var src = source();

    // faint ruler ticks along the x axis (every 5 cm)
    ctx.strokeStyle = 'rgba(23,39,71,.10)'; ctx.fillStyle = C.gray; ctx.lineWidth = 1;
    ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (var xt = -0.4; xt <= 0.4001; xt += 0.05) {
      ctx.beginPath(); ctx.moveTo(X(xt), Y(0) - 3); ctx.lineTo(X(xt), Y(0) + 3); ctx.stroke();
      if (Math.abs(Math.round(xt * 100)) % 10 === 0) ctx.fillText(Math.round(xt * 100) + '', X(xt), Y(0) + 6);
    }

    // field lines
    ctx.strokeStyle = 'rgba(23,39,71,.42)'; ctx.lineWidth = 1.3;
    S.lines.forEach(function (ln) {
      if (ln.length < 2) return;
      ctx.beginPath();
      ln.forEach(function (p, i) {
        if (i === 0) ctx.moveTo(X(p.x), Y(p.y)); else ctx.lineTo(X(p.x), Y(p.y));
      });
      ctx.stroke();
      // arrowhead midway along the line (field direction)
      var mid = ln[Math.floor(ln.length / 2)];
      var nxt = ln[Math.min(ln.length - 1, Math.floor(ln.length / 2) + 1)];
      if (mid && nxt && ln.length > 6) {
        var ang = Math.atan2(Y(nxt.y) - Y(mid.y), X(nxt.x) - X(mid.x));
        arrowHead(ctx, X(mid.x), Y(mid.y), ang, 'rgba(23,39,71,.55)');
      }
    });

    // source drawing
    if (src.kind === 'wire') drawWire(ctx, X, Y, src);
    else if (src.kind === 'loop') drawLoop(ctx, X, Y, src);
    else if (src.kind === 'solenoid') drawSolenoid(ctx, X, Y, src);
    else drawMagnet(ctx, X, Y, src);

    // compasses
    S.compasses.forEach(function (cp) { drawCompass(ctx, X(cp.x), Y(cp.y), cp.angle, cp.mag, s); });

    // probe
    drawProbe(ctx, X, Y, src);

    // right-hand-rule hint
    drawRHR(ctx, W, H, src);
  }

  function arrowHead(ctx, x, y, ang, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(ang) * 7, y + Math.sin(ang) * 7);
    ctx.lineTo(x + Math.cos(ang + 2.6) * 6, y + Math.sin(ang + 2.6) * 6);
    ctx.lineTo(x + Math.cos(ang - 2.6) * 6, y + Math.sin(ang - 2.6) * 6);
    ctx.closePath(); ctx.fill();
  }

  function circledDot(ctx, x, y, r, color) {   // current out of the page
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, r * 0.34, 0, Math.PI * 2); ctx.fill();
  }
  function circledCross(ctx, x, y, r, color) { // current into the page
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    var d = r * 0.55;
    ctx.beginPath();
    ctx.moveTo(x - d, y - d); ctx.lineTo(x + d, y + d);
    ctx.moveTo(x + d, y - d); ctx.lineTo(x - d, y + d);
    ctx.stroke();
  }

  function drawWire(ctx, X, Y, src) {
    var x = X(0), y = Y(0);
    ctx.fillStyle = 'rgba(255,107,80,.10)';
    ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.fill();
    if (src.I >= 0) circledDot(ctx, x, y, 11, C.coralDeep);
    else circledCross(ctx, x, y, 11, C.coralDeep);
    ctx.fillStyle = C.soft; ctx.font = '600 11px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('wire \u22a5 page \u00b7 I = ' + U.fmt(Math.abs(src.I), 1) + ' A ' + (src.I >= 0 ? '(\u2299 out)' : '(\u2297 in)'), x + 16, y - 10);
  }

  function drawLoop(ctx, X, Y, src) {
    var x0 = X(0), rt = LOOP_R * (X(0.05) - X(0));
    ctx.strokeStyle = 'rgba(91,107,132,.7)'; ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.moveTo(x0, Y(LOOP_R)); ctx.lineTo(x0, Y(-LOOP_R)); ctx.stroke();
    ctx.setLineDash([]);
    if (src.I >= 0) { circledDot(ctx, x0, Y(LOOP_R), 9, C.coralDeep); circledCross(ctx, x0, Y(-LOOP_R), 9, C.coralDeep); }
    else { circledCross(ctx, x0, Y(LOOP_R), 9, C.coralDeep); circledDot(ctx, x0, Y(-LOOP_R), 9, C.coralDeep); }
    ctx.fillStyle = C.soft; ctx.font = '600 11px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText('loop, R = 5 cm \u00b7 I = ' + U.fmt(Math.abs(src.I), 1) + ' A', x0, Y(LOOP_R) - 14);
    // B inside marker
    ctx.fillStyle = C.ink; ctx.font = '600 12px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var bx = x0 + (src.I >= 0 ? 46 : -46);
    ctx.fillText('B ' + (src.I >= 0 ? '\u2192' : '\u2190'), bx, Y(0));
  }

  function drawSolenoid(ctx, X, Y, src) {
    var half = SOL.L / 2, rt = SOL.R;
    var xa = X(-half), xb = X(half), yt = Y(rt), yb = Y(-rt);
    // coil body
    ctx.strokeStyle = 'rgba(91,107,132,.65)'; ctx.lineWidth = 1.6;
    ctx.strokeRect(xa, yt, xb - xa, yb - yt);
    var coils = 9, i;
    for (i = 0; i <= coils; i++) {
      var xc = xa + (xb - xa) * i / coils;
      ctx.beginPath(); ctx.moveTo(xc, yt); ctx.lineTo(xc, yb); ctx.stroke();
      if (src.I >= 0) { circledDot(ctx, xc, yt, 5.5, C.coralDeep); circledCross(ctx, xc, yb, 5.5, C.coralDeep); }
      else { circledCross(ctx, xc, yt, 5.5, C.coralDeep); circledDot(ctx, xc, yb, 5.5, C.coralDeep); }
    }
    ctx.fillStyle = C.soft; ctx.font = '600 11px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText('solenoid \u00b7 L = 30 cm \u00b7 n = ' + U.fmt(src.n, 0) + ' turns/m \u00b7 I = ' + U.fmt(Math.abs(src.I), 1) + ' A', (xa + xb) / 2, yt - 26);
    ctx.fillStyle = C.ink; ctx.font = '600 12px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('B ' + (src.I >= 0 ? '\u2192 uniform inside' : '\u2190 uniform inside'), xb + 12, Y(0));
  }

  function drawMagnet(ctx, X, Y, src) {
    var half = src.len / 2;
    var xa = X(-half), xb = X(half), yt = Y(0.028), yb = Y(-0.028);
    // S half (blue) on the left, N half (coral) on the right — N sits at +x in the model
    ctx.fillStyle = 'rgba(141,181,244,.75)';
    ctx.fillRect(xa, yt, (xb - xa) / 2, yb - yt);
    ctx.fillStyle = 'rgba(255,107,80,.75)';
    ctx.fillRect(xa + (xb - xa) / 2, yt, (xb - xa) / 2, yb - yt);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.6;
    ctx.strokeRect(xa, yt, xb - xa, yb - yt);
    ctx.fillStyle = '#fff'; ctx.font = '700 13px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('S', xa + (xb - xa) * 0.25, (yt + yb) / 2);
    ctx.fillText('N', xa + (xb - xa) * 0.75, (yt + yb) / 2);
    ctx.fillStyle = C.soft; ctx.font = '600 11px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('bar magnet \u00b7 pole strength p = ' + U.fmt(Math.abs(src.p), 2) + ' A\u00b7m (pole model)', (xa + xb) / 2, yb + 8);
  }

  function drawCompass(ctx, x, y, angle, mag, s) {
    var r = 13;
    // body
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    ctx.strokeStyle = 'rgba(23,39,71,.35)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    var dim = !(mag > 1e-9);
    // needle: coral (north-seeking) half along the local B
    var ux = Math.cos(angle), uy = Math.sin(angle);
    ctx.strokeStyle = dim ? 'rgba(141,154,173,.6)' : C.coralDeep; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + ux * (r - 3), y - uy * (r - 3)); ctx.stroke();
    ctx.strokeStyle = dim ? 'rgba(141,154,173,.45)' : '#4A5A75';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - ux * (r - 3), y + uy * (r - 3)); ctx.stroke();
    ctx.fillStyle = C.ink;
    ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.fill();
  }

  function drawProbe(ctx, X, Y, src) {
    var x = X(S.probe.x), y = Y(S.probe.y);
    var b = P.fieldAt(src, S.probe.x, S.probe.y);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 13, y); ctx.lineTo(x + 13, y); ctx.moveTo(x, y - 13); ctx.lineTo(x, y + 13); ctx.stroke();
    if (b.mag > 1e-12) {
      var len = 26 + 26 * U.clamp((Math.log10(b.mag) + 7) / 7, 0, 1);
      var ux = b.x / b.mag, uy = -b.y / b.mag;
      ctx.strokeStyle = C.mintDeep; ctx.fillStyle = C.mintDeep; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(x + ux * 10, y + uy * 10); ctx.lineTo(x + ux * len, y + uy * len); ctx.stroke();
      arrowHead(ctx, x + ux * len, y + uy * len, Math.atan2(uy, ux), C.mintDeep);
    }
    ctx.fillStyle = C.ink; ctx.font = '600 11px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    ctx.fillText('B = ' + csci(b.mag, 2) + ' T', x + 12, y - 10);
    ctx.fillStyle = C.soft; ctx.textBaseline = 'top';
    ctx.fillText('probe (drag or click)', x + 12, y + 8);
  }

  function drawRHR(ctx, W, H, src) {
    var x = 12, y = H - 46, w = 178, h = 34;
    ctx.fillStyle = 'rgba(250,248,243,.9)';
    ctx.strokeStyle = 'rgba(23,39,71,.25)'; ctx.lineWidth = 1;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, 8); else ctx.rect(x, y, w, h);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.soft; ctx.font = '10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    var msg = src.kind === 'magnet'
      ? 'field lines leave N (coral), enter S (blue)'
      : 'right-hand rule: thumb along I, fingers curl with B';
    ctx.fillText(msg, x + 10, y + h / 2);
    if (src.kind !== 'magnet') {
      // little circular arrow around a current symbol
      var cx = x + w - 16, cy = y + h / 2;
      ctx.strokeStyle = C.coralDeep; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(cx, cy, 9, -0.6, Math.PI * 1.35); ctx.stroke();
      arrowHead(ctx, cx + 9 * Math.cos(-0.6), cy + 9 * Math.sin(-0.6), -0.6 - 1.9, C.coralDeep);
      ctx.fillStyle = C.coralDeep;
      ctx.beginPath(); ctx.arc(cx, cy, 1.6, 0, Math.PI * 2); ctx.fill();
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
