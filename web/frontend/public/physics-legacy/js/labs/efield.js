/* Nerdlyy — Electric Field Labs (Chapter 9). ONE engine, TWO pages:
   labs/efield.html (mode 'field': draggable charges, field-vector grid,
   E = kq/r^2 probe readout, test-charge launcher) and
   labs/field-superposition.html (mode 'superposition': three charges,
   per-charge contribution vectors, vector sum, neutral-point finder).
   Each page sets window.LAB_CONFIG = { mode: '...' } before this script
   loads and carries its own learn section, controls, prediction and quiz.
   All physics lives in js/physics/efield.js (pure); this file is
   rendering + UI only. */
(function (N) {
  'use strict';
  var U = N.utils, K = N.labkit;
  var MODE = (window.LAB_CONFIG && window.LAB_CONFIG.mode) || 'field';
  var LAB = MODE === 'superposition' ? 'field-superposition' : 'efield';
  var P = N.physics.efield;

  var C = {
    ink: '#172747', soft: '#3E4F6D', gray: '#4A5A75',
    coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#8DB5F4', blueDeep: '#5B8DEF',
    mintDeep: '#1E9E7B', grid: 'rgba(23,39,71,.08)', axis: '#C7D0DE'
  };
  var XV = 1.1, YV = 0.68;         // world half-extents shown (m)
  var MAXQ = 6;                    // charges on the bench (field mode)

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

  var S = {
    field: {
      charges: [{ q: 2e-6, x: -0.35, y: 0 }],
      probe: { x: 0.25, y: 0.18 },
      tc: null, tcSign: 1, running: false, t: 0
    },
    sup: {
      charges: [
        { q: 2e-6, x: -0.32, y: -0.16 },
        { q: 2e-6, x: 0.32, y: -0.16 },
        { q: 2e-6, x: 0, y: 0.3 }
      ],
      mags: [2, 2, 2], signs: [1, 1, 1],
      probe: { x: 0, y: 0 },
      show: [true, true, true], showNet: true,
      neutral: null, showNeutral: false
    }
  };
  var G = {}, loop;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result'].forEach(function (id) { G[id] = document.getElementById(id); });
    if (MODE === 'field') initField();
    else initSup();
    K.completeButton(LAB);
    window.addEventListener('pagehide', function () { if (loop) loop.stop(); });
  });

  /* ============================ mode: field ============================ */

  function initField() {
    ['run', 'pause', 'reset', 'btn-add-pos', 'btn-add-neg', 'btn-remove', 'btn-launch',
     'btn-tc-pos', 'btn-tc-neg', 'm-e', 'm-dir', 'm-rnear', 'm-pt', 'm-tcq', 'm-tcv'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (G['btn-add-pos']) G['btn-add-pos'].addEventListener('click', function () {
      if (S.field.charges.length >= MAXQ) { U.toast('Bench full \u2014 remove a charge first (max ' + MAXQ + ').', 'warn'); return; }
      S.field.charges.push({ q: 2e-6, x: 0.25, y: 0.3 });
      updateField();
    });
    if (G['btn-add-neg']) G['btn-add-neg'].addEventListener('click', function () {
      if (S.field.charges.length >= MAXQ) { U.toast('Bench full \u2014 remove a charge first (max ' + MAXQ + ').', 'warn'); return; }
      S.field.charges.push({ q: -2e-6, x: -0.05, y: 0.32 });
      updateField();
    });
    if (G['btn-remove']) G['btn-remove'].addEventListener('click', function () {
      if (!S.field.charges.length) return;
      S.field.charges.pop();
      updateField();
    });
    if (G['btn-tc-pos']) G['btn-tc-pos'].addEventListener('click', function () { setTc(1); });
    if (G['btn-tc-neg']) G['btn-tc-neg'].addEventListener('click', function () { setTc(-1); });
    function setTc(s) {
      S.field.tcSign = s;
      G['btn-tc-pos'].className = 'btn ' + (s > 0 ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
      G['btn-tc-neg'].className = 'btn ' + (s < 0 ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
      U.toast(s > 0 ? 'Test charge: +1.0 \u00b5C, mass 1 g.' : 'Test charge: \u22121.0 \u00b5C, mass 1 g.', 'info');
    }
    setTc(1);

    bindDrag('field');

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        var s = S.field;
        s.t += dt;
        if (s.tc && !s.tc.stopped) {
          var simDt = dt / 64;                    // slow motion x64
          for (var i = 0; i < 4; i++) {
            s.tc.state = P.stepTestCharge(s.tc.state, s.charges, simDt / 4);
          }
          s.tc.trail.push({ x: s.tc.state.x, y: s.tc.state.y });
          if (s.tc.trail.length > 260) s.tc.trail.shift();
          var st = s.tc.state;
          if (Math.abs(st.x) > XV + 0.08 || Math.abs(st.y) > YV + 0.08) {
            s.tc.stopped = true;
            U.toast('Test charge left the field of view.', 'info');
          }
        }
        updateField(true);
        return true;
      },
      draw: function () { drawField(); }
    });

    var btns = K.runButtons({
      onRun: function () {
        if (!S.field.tc || S.field.tc.stopped) launchTc();
        S.field.running = true; loop.start(); btns.set('running');
      },
      onPause: function () {
        if (S.field.running) { S.field.running = false; loop.stop(); }
        else { S.field.running = true; loop.start(); }
        btns.set(S.field.running ? 'running' : 'paused'); drawField();
      },
      onReset: function () {
        loop.stop(); S.field.running = false; S.field.tc = null; S.field.t = 0;
        btns.set('idle'); updateField();
      }
    });
    btns.set('idle');

    function launchTc() {
      var pr = S.field.probe;
      S.field.tc = {
        state: { x: pr.x, y: pr.y, vx: 0, vy: 0, q: S.field.tcSign * 1e-6, m: 1e-3 },
        trail: [{ x: pr.x, y: pr.y }],
        stopped: false
      };
      U.toast('Test charge launched from the probe \u2014 it follows F = qE (slow motion \u00d764).', 'info');
    }
    if (G['btn-launch']) G['btn-launch'].addEventListener('click', function () {
      launchTc();
      if (!S.field.running) { S.field.running = true; loop.start(); btns.set('running'); }
    });

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var s = S.field;
        var e = P.fieldAt(s.charges, s.probe.x, s.probe.y);
        var near = nearestCharge(s.charges, s.probe.x, s.probe.y);
        return {
          actual: e.mag, unit: 'N/C', digits: 2,
          note: 'E at the probe is the vector sum of every charge\u2019s kq/r\u00b2. With exactly one +2.0 \u00b5C charge parked 10 cm from the probe it is E = 8.99\u00d710\u2079 \u00d7 2\u00d710\u207b\u2076 / 0.1\u00b2 = 1.80\u00d710\u2076 N/C (current nearest-charge distance: ' +
            (near ? U.fmt(near.r, 3) + ' m' : 'none') + ').'
        };
      }
    });
    quizField();
    window.addEventListener('resize', drawField);
    updateField();
  }

  function updateField(skipDraw) {
    var s = S.field;
    var e = P.fieldAt(s.charges, s.probe.x, s.probe.y);
    var near = nearestCharge(s.charges, s.probe.x, s.probe.y);
    if (G['m-e']) {
      G['m-e'].innerHTML = U.sci(e.mag, 3) + ' <span class="unit">N/C</span>';
      var dir = e.mag > 1 ? Math.atan2(e.y, e.x) * 180 / Math.PI : 0;
      G['m-dir'].innerHTML = e.mag > 1 ? U.fmt(((dir + 360) % 360), 1) + '\u00b0 <span class="unit">from +x axis</span>' : '\u2014';
      G['m-rnear'].innerHTML = near ? U.fmt(near.r, 3) + ' <span class="unit">m</span>' : '\u2014';
      G['m-pt'].innerHTML = near ? U.sci(P.fieldOfCharge(near.c.q, near.c.x, near.c.y, s.probe.x, s.probe.y).mag, 3) + ' <span class="unit">N/C</span>' : '\u2014';
      if (s.tc) {
        G['m-tcq'].innerHTML = (s.tc.state.q > 0 ? '+' : '\u2212') + '1.0 <span class="unit">\u00b5C</span>';
        G['m-tcv'].innerHTML = U.sci(Math.hypot(s.tc.state.vx, s.tc.state.vy), 3) + ' <span class="unit">m/s</span>';
      } else {
        G['m-tcq'].innerHTML = '\u2014';
        G['m-tcv'].innerHTML = '\u2014';
      }
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = s.charges.length + ' charge' + (s.charges.length === 1 ? '' : 's') +
        ' \u00b7 E(probe) = ' + csci(e.mag, 2) + ' N/C' +
        (s.tc ? (s.tc.stopped ? ' \u00b7 test charge stopped' : ' \u00b7 test charge flying (slow motion \u00d764)') : '');
    }
    if (!skipDraw) drawField();
  }

  function quizField() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'The electric field \u2014 check your understanding',
      questions: [
        {
          q: 'A +2.0 \u00b5C point charge sits at the origin. The field magnitude 10 cm away is',
          options: ['1.80 \u00d7 10\u2075 N/C', '1.80 \u00d7 10\u2076 N/C', '3.60 \u00d7 10\u2076 N/C', '1.80 \u00d7 10\u2076 N'],
          answer: 1,
          explain: 'E = kq/r\u00b2 = 8.99\u00d710\u2079 \u00d7 2\u00d710\u207b\u2076 / (0.1)\u00b2 = 1.798\u00d710\u2076 N/C \u2014 and it points away from the positive charge. Units are newtons per coulomb (equivalently V/m), not newtons.'
        },
        {
          q: 'The direction of the electric field at a point is the direction of the force on',
          options: ['a negative test charge placed there', 'a positive test charge placed there', 'either sign of test charge', 'the nearest source charge'],
          answer: 1,
          explain: 'By definition E = F/q with q a POSITIVE test charge. Launch the \u22121 \u00b5C test charge in this lab and watch it curve opposite to the field arrows.'
        },
        {
          q: 'You double the distance from an isolated point charge. The field there',
          options: ['halves', 'doubles', 'falls to a quarter', 'is unchanged'],
          answer: 2,
          explain: 'Inverse-square again: E = kq/r\u00b2, so doubling r divides E by four. Drag the probe and watch the readout \u2014 the vector grid also thins out with distance.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }

  function drawField() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var s = S.field;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    var g = geom(W, H);
    ctx.clearRect(0, 0, W, H);
    drawRulers(ctx, g, false);

    // field-vector grid
    var step = 46;
    for (var py = step / 2; py < H; py += step) {
      for (var px = step / 2; px < W; px += step) {
        var wx = (px - W / 2) / g.s, wy = (H / 2 - py) / g.s;
        if (nearAnyCharge(s.charges, wx, wy, 0.06)) continue;
        var e = P.fieldAt(s.charges, wx, wy);
        if (!(e.mag > 1)) continue;
        var len = 9 + 24 * U.clamp((Math.log10(e.mag) - 2) / 6, 0, 1);
        var ux = e.x / e.mag, uy = -e.y / e.mag;   // canvas y is flipped
        ctx.strokeStyle = 'rgba(23,39,71,.66)'; ctx.fillStyle = 'rgba(23,39,71,.66)'; ctx.lineWidth = 1.5;
        lineArrow(ctx, px, py, ux * len, uy * len);
      }
    }

    // test-charge trail + dot
    if (s.tc) {
      ctx.strokeStyle = 'rgba(30,158,123,.75)'; ctx.lineWidth = 2;
      ctx.beginPath();
      s.tc.trail.forEach(function (p, i) {
        var X = g.X(p.x), Y = g.Y(p.y);
        if (i === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
      });
      ctx.stroke();
      var st = s.tc.state;
      ctx.fillStyle = s.tc.state.q > 0 ? C.coralDeep : C.blueDeep;
      ctx.beginPath(); ctx.arc(g.X(st.x), g.Y(st.y), 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = C.soft; ctx.font = '600 10.5px ui-monospace, monospace';
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('test charge ' + (st.q > 0 ? '+' : '\u2212') + '1 \u00b5C', g.X(st.x) + 10, g.Y(st.y) - 6);
    }

    // charges
    s.charges.forEach(function (c) { drawCharge(ctx, g, c); });

    // probe
    drawProbe(ctx, g, s.probe, 'probe \u2014 E readout (drag)');
    var e = P.fieldAt(s.charges, s.probe.x, s.probe.y);
    if (e.mag > 1) {
      var plen = 30 + 30 * U.clamp((Math.log10(e.mag) - 2) / 6, 0, 1);
      ctx.strokeStyle = C.coralDeep; ctx.fillStyle = C.coralDeep; ctx.lineWidth = 2.6;
      lineArrow(ctx, g.X(s.probe.x), g.Y(s.probe.y), (e.x / e.mag) * plen, -(e.y / e.mag) * plen);
      ctx.font = '600 11px ui-monospace, monospace';
      ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      ctx.fillText('E = ' + csci(e.mag, 2) + ' N/C', g.X(s.probe.x) + 12, g.Y(s.probe.y) - 10);
    }
  }

  /* ========================= mode: superposition ========================= */

  function initSup() {
    ['run', 'pause', 'reset', 'q1-sign', 'q2-sign', 'q3-sign',
     'show-e1', 'show-e2', 'show-e3', 'show-net', 'btn-neutral',
     'btn-preset-like', 'btn-preset-dipole', 'btn-preset-triangle',
     'm-e1', 'm-e2', 'm-e3', 'm-enet', 'm-npx', 'm-npm'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    function applySliders() {
      S.sup.charges.forEach(function (c, i) { c.q = S.sup.signs[i] * S.sup.mags[i] * 1e-6; });
      refreshNeutral();
      updateSup();
    }
    K.bindSlider('q1m', function (v) { S.sup.mags[0] = v; applySliders(); }, function (v) { return U.fmt(v, 1) + ' \u00b5C'; });
    K.bindSlider('q2m', function (v) { S.sup.mags[1] = v; applySliders(); }, function (v) { return U.fmt(v, 1) + ' \u00b5C'; });
    K.bindSlider('q3m', function (v) { S.sup.mags[2] = v; applySliders(); }, function (v) { return U.fmt(v, 1) + ' \u00b5C'; });

    [1, 2, 3].forEach(function (i) {
      var b = G['q' + i + '-sign'];
      if (b) b.addEventListener('click', function () {
        S.sup.signs[i - 1] *= -1;
        applySliders();
      });
    });

    [['show-e1', 0], ['show-e2', 1], ['show-e3', 2]].forEach(function (pair) {
      var b = G[pair[0]];
      if (b) b.addEventListener('click', function () {
        S.sup.show[pair[1]] = !S.sup.show[pair[1]];
        b.className = 'btn ' + (S.sup.show[pair[1]] ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
        updateSup();
      });
    });
    if (G['show-net']) G['show-net'].addEventListener('click', function () {
      S.sup.showNet = !S.sup.showNet;
      G['show-net'].className = 'btn ' + (S.sup.showNet ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
      updateSup();
    });

    if (G['btn-neutral']) G['btn-neutral'].addEventListener('click', function () {
      S.sup.showNeutral = !S.sup.showNeutral;
      G['btn-neutral'].className = 'btn ' + (S.sup.showNeutral ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
      refreshNeutral();
      updateSup();
    });

    function preset(kind) {
      return function () {
        var s = S.sup;
        if (kind === 'like') {
          s.charges[0].x = -0.15; s.charges[0].y = 0;
          s.charges[1].x = 0.15; s.charges[1].y = 0;
          s.charges[2].x = 0; s.charges[2].y = 0.42;
          s.mags = [3, 3, 0]; s.signs = [1, 1, 1];
          s.probe = { x: 0, y: 0.3 };
          U.toast('Preset: two equal +3.0 \u00b5C charges \u2014 E = 0 at the midpoint.', 'info');
        } else if (kind === 'dipole') {
          s.charges[0].x = -0.05; s.charges[0].y = 0;
          s.charges[1].x = 0.05; s.charges[1].y = 0;
          s.charges[2].x = 0; s.charges[2].y = 0.42;
          s.mags = [2, 2, 0]; s.signs = [1, -1, 1];
          s.probe = { x: 0.25, y: 0 };
          U.toast('Preset: dipole, \u00b12.0 \u00b5C at \u00b15 cm \u2014 probe parked on the axis at x = +25 cm.', 'info');
        } else {
          s.charges[0].x = -0.32; s.charges[0].y = -0.16;
          s.charges[1].x = 0.32; s.charges[1].y = -0.16;
          s.charges[2].x = 0; s.charges[2].y = 0.3;
          s.mags = [2, 2, 2]; s.signs = [1, 1, 1];
          s.probe = { x: 0, y: 0 };
          U.toast('Preset: three +2.0 \u00b5C charges in a triangle.', 'info');
        }
        ['q1m', 'q2m', 'q3m'].forEach(function (id, i) {
          var sl = document.getElementById(id);
          if (sl) { sl.value = s.mags[i]; sl.dispatchEvent(new Event('input')); }
        });
        refreshNeutral();
        updateSup();
      };
    }
    if (G['btn-preset-like']) G['btn-preset-like'].addEventListener('click', preset('like'));
    if (G['btn-preset-dipole']) G['btn-preset-dipole'].addEventListener('click', preset('dipole'));
    if (G['btn-preset-triangle']) G['btn-preset-triangle'].addEventListener('click', preset('triangle'));

    bindDrag('sup');

    loop = K.makeLoop({ subDt: 1 / 60, step: function () { return true; }, draw: function () { drawSup(); } });
    var btns = K.runButtons({
      onRun: function () { loop.start(); btns.set('running'); },
      onPause: function () { loop.stop(); btns.set('paused'); drawSup(); },
      onReset: function () {
        loop.stop(); btns.set('idle');
        preset('triangle')();
      }
    });
    btns.set('idle');

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var s = S.sup;
        var e = P.fieldAt(s.charges, s.probe.x, s.probe.y);
        return {
          actual: e.mag, unit: 'N/C', digits: 2,
          note: 'E_net at the probe is the vector sum of the three contributions. With the dipole preset (\u00b12.0 \u00b5C at \u00b15 cm) and the probe on the axis at x = +25 cm: E = kq[1/(0.20)\u00b2 \u2212 1/(0.30)\u00b2] = 2.50\u00d710\u2075 N/C pointing back toward the dipole.'
        };
      }
    });
    quizSup();
    window.addEventListener('resize', drawSup);
    applySliders();
  }

  function refreshNeutral() {
    var s = S.sup;
    if (s.showNeutral) {
      s.neutral = P.neutralPoint(s.charges, -XV + 0.02, -YV + 0.02, XV - 0.02, YV - 0.02, 40);
    }
  }

  function updateSup() {
    var s = S.sup;
    var e = P.fieldAt(s.charges, s.probe.x, s.probe.y, true);
    if (G['m-e1']) {
      [0, 1, 2].forEach(function (i) {
        var m = e.contributions && e.contributions[i] ? e.contributions[i].mag : 0;
        G['m-e' + (i + 1)].innerHTML = U.sci(m, 3) + ' <span class="unit">N/C</span>';
      });
      G['m-enet'].innerHTML = U.sci(e.mag, 3) + ' <span class="unit">N/C</span>';
      if (s.neutral) {
        G['m-npx'].innerHTML = '(' + U.fmt(s.neutral.x, 3) + ', ' + U.fmt(s.neutral.y, 3) + ') <span class="unit">m</span>';
        G['m-npm'].innerHTML = U.sci(s.neutral.mag, 2) + ' <span class="unit">N/C</span>';
      } else {
        G['m-npx'].innerHTML = '\u2014';
        G['m-npm'].innerHTML = '\u2014';
      }
    }
    [1, 2, 3].forEach(function (i) {
      var b = G['q' + i + '-sign'];
      if (b) b.innerHTML = S.sup.signs[i - 1] > 0 ? 'sign: positive +' : 'sign: negative \u2212';
    });
    if (G['sim-badge']) {
      G['sim-badge'].textContent = 'E\u2081+E\u2082+E\u2083 at probe: ' + csci(e.mag, 2) + ' N/C' +
        (s.showNeutral && s.neutral ? ' \u00b7 neutral point ' + (s.neutral.mag < 1e-2 ? 'found (E \u2248 0)' : 'not in view (weakest E = ' + csci(s.neutral.mag, 1) + ' N/C)') : '');
    }
    drawSup();
  }

  function quizSup() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Field superposition \u2014 check your understanding',
      questions: [
        {
          q: 'Two equal positive charges sit 30 cm apart. Where is the net field exactly zero?',
          options: ['at either charge', 'at the midpoint between them', 'closer to the smaller charge', 'nowhere'],
          answer: 1,
          explain: 'At the midpoint the two equal-magnitude fields point in opposite directions and cancel. Load the \u201ctwo like charges\u201d preset and press Find neutral point \u2014 the marker lands exactly halfway.'
        },
        {
          q: 'Electric fields from several charges combine by',
          options: ['scalar addition of magnitudes', 'vector addition, each pointing away from + charges', 'multiplication of magnitudes', 'the largest charge wins'],
          answer: 1,
          explain: 'Each contribution keeps its own direction (away from positive, toward negative) and the net field is their vector sum \u2014 toggle E\u2081, E\u2082, E\u2083 off and on at the probe to watch the sum rebuild.'
        },
        {
          q: 'For a dipole (\u2212q and +q separated by d), the on-axis field far away (x >> d) falls off as',
          options: ['1/x', '1/x\u00b2', '1/x\u00b3', 'it stays constant'],
          answer: 2,
          explain: 'The two 1/x\u00b2 terms nearly cancel, leaving E \u2248 2kqd/x\u00b3. Far from the dipole the field dies faster than a single charge\u2019s field \u2014 the classic dipole signature.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }

  function drawSup() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var s = S.sup;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    var g = geom(W, H);
    ctx.clearRect(0, 0, W, H);
    drawRulers(ctx, g, true);

    // light vector grid
    var step = 56;
    for (var py = step / 2; py < H; py += step) {
      for (var px = step / 2; px < W; px += step) {
        var wx = (px - W / 2) / g.s, wy = (H / 2 - py) / g.s;
        if (nearAnyCharge(s.charges, wx, wy, 0.06)) continue;
        var e = P.fieldAt(s.charges, wx, wy);
        if (!(e.mag > 1)) continue;
        var len = 8 + 18 * U.clamp((Math.log10(e.mag) - 2) / 6, 0, 1);
        ctx.strokeStyle = 'rgba(23,39,71,.34)'; ctx.fillStyle = 'rgba(23,39,71,.34)'; ctx.lineWidth = 1.2;
        lineArrow(ctx, px, py, (e.x / e.mag) * len, -(e.y / e.mag) * len);
      }
    }

    // neutral point marker
    if (s.showNeutral && s.neutral && s.neutral.mag < 5e4) {
      var nx = g.X(s.neutral.x), ny = g.Y(s.neutral.y);
      ctx.strokeStyle = C.mintDeep; ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(nx - 16, ny); ctx.lineTo(nx + 16, ny); ctx.moveTo(nx, ny - 16); ctx.lineTo(nx, ny + 16); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(nx, ny, 9, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = C.mintDeep; ctx.font = '700 11px ui-monospace, monospace';
      ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      ctx.fillText('neutral point (E \u2248 0)', nx + 12, ny - 4);
    }

    // charges
    s.charges.forEach(function (c) { drawCharge(ctx, g, c); });

    // contribution vectors + resultant at the probe
    var e = P.fieldAt(s.charges, s.probe.x, s.probe.y, true);
    var colors = [C.coralDeep, C.blueDeep, C.mintDeep];
    var px = g.X(s.probe.x), py = g.Y(s.probe.y);
    if (e.contributions) {
      e.contributions.forEach(function (ci, i) {
        if (!s.show[i] || !(ci.mag > 1)) return;
        var len = 14 + 40 * U.clamp(Math.log10(ci.mag) / 7, 0, 1);
        ctx.strokeStyle = colors[i]; ctx.fillStyle = colors[i]; ctx.lineWidth = 2.2;
        lineArrow(ctx, px, py, (ci.x / ci.mag) * len, -(ci.y / ci.mag) * len);
        ctx.font = '700 11px ui-monospace, monospace';
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText('E' + (i + 1), px + (ci.x / ci.mag) * (len + 5) - 4, py - (ci.y / ci.mag) * (len + 5) - 4);
      });
    }
    if (s.showNet && e.mag > 1) {
      var len = 20 + 52 * U.clamp((Math.log10(e.mag) - 2) / 6, 0, 1);
      ctx.strokeStyle = C.ink; ctx.fillStyle = C.ink; ctx.lineWidth = 3.2;
      lineArrow(ctx, px, py, (e.x / e.mag) * len, -(e.y / e.mag) * len);
      ctx.font = '700 11.5px ui-monospace, monospace';
      ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      ctx.fillText('E_net = ' + csci(e.mag, 2) + ' N/C', px + 10, py - 8);
    }

    drawProbe(ctx, g, s.probe, 'probe (drag)');
  }

  /* ============================ shared helpers ============================ */

  function geom(W, H) {
    var s = Math.min(W / (2 * XV), H / (2 * YV));
    return {
      s: s,
      X: function (x) { return W / 2 + x * s; },
      Y: function (y) { return H / 2 - y * s; },
      toWorld: function (px, py) { return { x: (px - W / 2) / s, y: (H / 2 - py) / s }; }
    };
  }

  function nearestCharge(charges, x, y) {
    var best = null;
    charges.forEach(function (c) {
      var r = Math.hypot(x - c.x, y - c.y);
      if (!best || r < best.r) best = { c: c, r: r };
    });
    return best;
  }
  function nearAnyCharge(charges, x, y, d) {
    return charges.some(function (c) { return Math.hypot(x - c.x, y - c.y) < d; });
  }

  function drawRulers(ctx, g, labels) {
    ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
    for (var x = -1; x <= 1.001; x += 0.1) {
      ctx.beginPath(); ctx.moveTo(g.X(x), g.Y(-YV)); ctx.lineTo(g.X(x), g.Y(YV)); ctx.stroke();
    }
    for (var y = -0.6; y <= 0.601; y += 0.1) {
      ctx.beginPath(); ctx.moveTo(g.X(-XV), g.Y(y)); ctx.lineTo(g.X(XV), g.Y(y)); ctx.stroke();
    }
    ctx.strokeStyle = C.axis; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(g.X(-XV), g.Y(0)); ctx.lineTo(g.X(XV), g.Y(0)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(g.X(0), g.Y(-YV)); ctx.lineTo(g.X(0), g.Y(YV)); ctx.stroke();
    if (labels) {
      ctx.fillStyle = C.gray; ctx.font = '10px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      [-0.5, 0.5].forEach(function (x) { ctx.fillText((x > 0 ? '+' : '') + (x * 100) + ' cm', g.X(x), g.Y(0) + 5); });
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      [-0.3, 0.3].forEach(function (y) { ctx.fillText((y > 0 ? '+' : '') + (y * 100) + ' cm', g.X(0) + 5, g.Y(y)); });
    }
  }

  function drawCharge(ctx, g, c) {
    var px = g.X(c.x), py = g.Y(c.y);
    var rad = 11 + 7 * Math.min(Math.abs(c.q) / 5e-6, 1);
    ctx.fillStyle = c.q >= 0 ? C.coral : C.blue;
    ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(23,39,71,.4)'; ctx.lineWidth = 1; ctx.stroke();
    if (Math.abs(c.q) > 1e-9) {
      ctx.fillStyle = '#fff'; ctx.font = '700 ' + Math.round(rad * 0.95) + 'px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(c.q > 0 ? '+' : '\u2212', px, py + 1);
    }
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    var uq = Math.abs(c.q) * 1e6;
    ctx.fillText(uq > 0.05 ? (c.q > 0 ? '+' : '\u2212') + U.fmt(uq, 1) + ' \u00b5C' : 'off', px, py + rad + 4);
  }

  function drawProbe(ctx, g, p, label) {
    var px = g.X(p.x), py = g.Y(p.y);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = C.ink; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.ink;
    ctx.beginPath(); ctx.arc(px, py, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.font = '600 10.5px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    ctx.fillStyle = C.soft;
    ctx.fillText(label, px + 10, py - 6);
  }

  function lineArrow(ctx, x, y, dx, dy) {
    var L = Math.hypot(dx, dy);
    if (L < 3) return;
    var ux = dx / L, uy = dy / L;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + dx, y + dy);
    ctx.lineTo(x + dx - ux * 6 - uy * 3, y + dy - uy * 6 + ux * 3);
    ctx.lineTo(x + dx - ux * 6 + uy * 3, y + dy - uy * 6 - ux * 3);
    ctx.closePath(); ctx.fill();
  }

  /** Pointer drag for charges and probe on the shared canvas. */
  function bindDrag(modeKey) {
    var cv = G['sim-canvas'];
    if (!cv) return;
    cv.style.touchAction = 'none';
    var dragTarget = null;   // {kind:'charge'|'probe', index}
    cv.addEventListener('pointerdown', function (e) {
      var rect = cv.getBoundingClientRect();
      var px = e.clientX - rect.left, py = e.clientY - rect.top;
      var g = geom(rect.width || 800, rect.height || 430);
      var st = modeKey === 'field' ? S.field : S.sup;
      // probe first (on top)
      if (Math.hypot(g.X(st.probe.x) - px, g.Y(st.probe.y) - py) < 20) {
        dragTarget = { kind: 'probe' };
      } else {
        for (var i = st.charges.length - 1; i >= 0; i--) {
          var c = st.charges[i];
          if (Math.hypot(g.X(c.x) - px, g.Y(c.y) - py) < 22) { dragTarget = { kind: 'charge', index: i }; break; }
        }
      }
      if (dragTarget) { cv.setPointerCapture(e.pointerId); e.preventDefault(); }
    });
    cv.addEventListener('pointermove', function (e) {
      if (!dragTarget) return;
      var rect = cv.getBoundingClientRect();
      var g = geom(rect.width || 800, rect.height || 430);
      var w = g.toWorld(e.clientX - rect.left, e.clientY - rect.top);
      w.x = U.clamp(w.x, -XV + 0.04, XV - 0.04);
      w.y = U.clamp(w.y, -YV + 0.04, YV - 0.04);
      var st = modeKey === 'field' ? S.field : S.sup;
      if (dragTarget.kind === 'probe') { st.probe.x = w.x; st.probe.y = w.y; }
      else { st.charges[dragTarget.index].x = w.x; st.charges[dragTarget.index].y = w.y; }
      if (modeKey === 'field') updateField(true);
      else { refreshNeutral(); updateSup(); }
    });
    function up() { dragTarget = null; }
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
  }
})(window.NERDLYY = window.NERDLYY || {});
