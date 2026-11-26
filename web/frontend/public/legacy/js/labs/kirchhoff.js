/* Nerdlyy — Kirchhoff's Rules Lab (Chapter 9): two-loop network solver.
   Two EMF branches (both + terminals toward node A) share a middle
   resistor R3. Live ammeters on every branch, and a guided panel that
   sets up the junction equation and both loop equations with YOUR
   numbers, substitutes, solves, and checks itself against the meters.
   Physics lives in js/physics/kirchhoff.js (pure); this file is
   rendering + UI only. */
(function (N) {
  'use strict';
  var U = N.utils, K = N.labkit;
  var P = N.physics.kirchhoff;
  var LAB = 'kirchhoff';

  var C = {
    ink: '#172747', soft: '#3E4F6D', gray: '#4A5A75',
    coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#8DB5F4', blueDeep: '#5B8DEF',
    mintDeep: '#1E9E7B', wire: '#2B3B5C'
  };

  var S = {
    E1: 12, E2: 6, E2sign: 1,
    R1: 2, R2: 1, R3: 1,
    t: 0, running: false
  };
  var G = {}, loop;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result',
     'm-i1', 'm-i2', 'm-i3', 'm-va', 'm-p', 'guided-body', 'btn-rev'
    ].forEach(function (id) { G[id] = document.getElementById(id); });
    init();
    K.completeButton(LAB);
    window.addEventListener('pagehide', function () { if (loop) loop.stop(); });
  });

  function init() {
    K.bindSlider('E1', function (v) { S.E1 = v; update(); }, function (v) { return U.fmt(v, 1) + ' V'; });
    K.bindSlider('E2', function (v) { S.E2 = v; update(); }, function (v) { return U.fmt(v, 1) + ' V'; });
    K.bindSlider('R1', function (v) { S.R1 = v; update(); }, function (v) { return U.fmt(v, 1) + ' Ω'; });
    K.bindSlider('R2', function (v) { S.R2 = v; update(); }, function (v) { return U.fmt(v, 1) + ' Ω'; });
    K.bindSlider('R3', function (v) { S.R3 = v; update(); }, function (v) { return U.fmt(v, 1) + ' Ω'; });

    if (G['btn-rev']) G['btn-rev'].addEventListener('click', function () {
      S.E2sign = -S.E2sign;
      G['btn-rev'].textContent = S.E2sign > 0 ? 'Reverse E\u2082' : 'Restore E\u2082 polarity';
      U.toast(S.E2sign > 0 ? 'E\u2082 positive terminal faces node A again.' : 'E\u2082 flipped — its positive terminal now faces node B.', 'info');
      update();
    });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) { S.t += dt; return true; },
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
        loop.stop(); S.running = false; S.t = 0;
        S.E1 = 12; S.E2 = 6; S.E2sign = 1; S.R1 = 2; S.R2 = 1; S.R3 = 1;
        ['E1', 'E2', 'R1', 'R2', 'R3'].forEach(function (id) {
          var s2 = document.getElementById(id);
          if (s2) { s2.value = { E1: 12, E2: 6, R1: 2, R2: 1, R3: 1 }[id]; s2.dispatchEvent(new Event('input')); }
        });
        if (G['btn-rev']) G['btn-rev'].textContent = 'Reverse E\u2082';
        btns.set('idle'); update();
      }
    });
    btns.set('idle');

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var sol = solve();
        return {
          actual: sol ? sol.I3 : 0, unit: 'A', digits: 2,
          note: 'Default network (E\u2081 = 12 V, E\u2082 = 6 V, R\u2081 = 2 Ω, R\u2082 = 1 Ω, R\u2083 = 1 Ω): junction I\u2083 = I\u2081+I\u2082 and the two loop equations give I\u2081 = 3.6 A, I\u2082 = 1.2 A, so I\u2083 = 4.8 A. The check uses your live slider values.'
        };
      }
    });

    quiz();
    window.addEventListener('resize', draw);
    update();
  }

  function solve() { return P.solve(S.E1, S.E2sign * S.E2, S.R1, S.R2, S.R3); }

  /* ------------------------------ update ------------------------------ */

  function update() {
    var sol = solve();
    if (!sol) return;
    if (G['m-i1']) {
      G['m-i1'].innerHTML = U.fmt(sol.I1, 2) + ' <span class="unit">A</span>';
      G['m-i2'].innerHTML = U.fmt(sol.I2, 2) + ' <span class="unit">A</span>';
      G['m-i3'].innerHTML = U.fmt(sol.I3, 2) + ' <span class="unit">A</span>';
      G['m-va'].innerHTML = U.fmt(sol.VA, 2) + ' <span class="unit">V</span>';
      G['m-p'].innerHTML = U.fmt(sol.Pdelivered, 1) + ' <span class="unit">W = </span>' + U.fmt(sol.Pdissipated, 1) + ' <span class="unit">W</span>';
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = 'E\u2081 = ' + U.fmt(S.E1, 1) + ' V · E\u2082 = ' + U.fmt(S.E2sign * S.E2, 1) + ' V · R = ' +
        U.fmt(S.R1, 1) + '/' + U.fmt(S.R2, 1) + '/' + U.fmt(S.R3, 1) + ' Ω · I\u2081 = ' + U.fmt(sol.I1, 2) +
        ' A · I\u2082 = ' + U.fmt(sol.I2, 2) + ' A · I\u2083 = ' + U.fmt(sol.I3, 2) + ' A';
    }
    updateGuided(sol);
    draw();
  }

  /* guided derivation, live with the slider values */
  function updateGuided(sol) {
    var el = G['guided-body'];
    if (!el) return;
    var e2 = S.E2sign * S.E2;
    var s3 = sol.I3, s1 = sol.I1, s2 = sol.I2;
    var c11 = S.R1 + S.R3, c12 = S.R3, c21 = S.R3, c22 = S.R2 + S.R3;
    function row(num, what, body) {
      return '<div style="display:flex;gap:10px;padding:7px 0;border-bottom:1px solid #EEF1F7">' +
        '<span class="muted small" style="flex:none;width:22px;font-family:var(--mono)">' + num + '</span>' +
        '<div><div class="small" style="font-weight:600">' + what + '</div>' +
        '<div style="font-family:var(--mono);font-size:.82rem;color:var(--text);margin-top:3px">' + body + '</div></div></div>';
    }
    el.innerHTML =
      row('1', 'Junction rule at node A — charge conservation',
        'I\u2083 = I\u2081 + I\u2082 &nbsp;→&nbsp; ' + U.fmt(s3, 2) + ' = ' + U.fmt(s1, 2) + ' + ' + U.fmt(s2, 2) + ' A ✓') +
      row('2', 'Loop 1 (E\u2081 → R\u2081 → R\u2083) — energy conservation',
        'E\u2081 = I\u2081R\u2081 + I\u2083R\u2083 &nbsp;→&nbsp; ' + U.fmt(S.E1, 1) + ' = ' + U.fmt(S.R1, 1) + '×' + U.fmt(s1, 2) + ' + ' + U.fmt(S.R3, 1) + '×' + U.fmt(s3, 2) + ' V ✓') +
      row('3', 'Loop 2 (E\u2082 → R\u2082 → R\u2083)',
        'E\u2082 = I\u2082R\u2082 + I\u2083R\u2083 &nbsp;→&nbsp; ' + U.fmt(e2, 1) + ' = ' + U.fmt(S.R2, 1) + '×' + U.fmt(s2, 2) + ' + ' + U.fmt(S.R3, 1) + '×' + U.fmt(s3, 2) + ' V ✓') +
      row('4', 'Substitute I\u2083 = I\u2081 + I\u2082 into both loops',
        U.fmt(S.E1, 1) + ' = ' + U.fmt(c11, 1) + '·I\u2081 + ' + U.fmt(c12, 1) + '·I\u2082<br>' +
        U.fmt(e2, 1) + ' = ' + U.fmt(c21, 1) + '·I\u2081 + ' + U.fmt(c22, 1) + '·I\u2082') +
      row('5', 'Solve the pair simultaneously',
        'I\u2081 = ' + U.fmt(s1, 2) + ' A · I\u2082 = ' + U.fmt(s2, 2) + ' A · I\u2083 = ' + U.fmt(s3, 2) + ' A' +
        (s2 < 0 ? ' &nbsp;<span style="color:var(--warn)">I\u2082 came out negative — it actually flows A→B (E\u2082 is being charged)</span>' : '')) +
      row('6', 'Check against the live ammeters',
        'sources deliver ' + U.fmt(sol.Pdelivered, 1) + ' W · resistors dissipate ' + U.fmt(sol.Pdissipated, 1) + ' W ✓');
  }

  /* ------------------------------ drawing ------------------------------ */

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var sol = solve();
    if (!sol) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var TA = 92, TB = H - 88;
    var LX = W * 0.20, MX = W * 0.5, RX = W * 0.80;

    /* node rails */
    ctx.strokeStyle = C.wire; ctx.lineWidth = 2.6;
    line(ctx, LX, TA, RX, TA);
    line(ctx, LX, TB, RX, TB);
    node(ctx, LX, TA, 'A');
    node(ctx, RX, TA, 'A');
    node(ctx, LX, TB, 'B');
    node(ctx, RX, TB, 'B');

    /* three branches */
    branch(ctx, LX, TA, TB, S.E1, sol.I1, 'I\u2081', 'R\u2081 = ' + U.fmt(S.R1, 1) + ' Ω', 0.24, 0.62);
    branch(ctx, RX, TA, TB, S.E2sign * S.E2, sol.I2, 'I\u2082', 'R\u2082 = ' + U.fmt(S.R2, 1) + ' Ω', 0.24, 0.62);
    branch(ctx, MX, TA, TB, null, sol.I3, 'I\u2083', 'R\u2083 = ' + U.fmt(S.R3, 1) + ' Ω', 0.42, 0.78);

    /* middle-branch voltage note */
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('V_AB = ' + U.fmt(sol.VA, 2) + ' V', MX + 62, (TA + TB) / 2 - 6);

    /* legend for assumed directions */
    ctx.fillStyle = C.gray; ctx.font = '10.5px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('assumed: I\u2081, I\u2082 flow B → A; I\u2083 flows A → B', 14, 18);
    ctx.fillText('junction at A: I\u2083 = I\u2081 + I\u2082', 14, 34);
  }

  /** One vertical branch: optional battery (E = null for a plain resistor
      branch), resistor, ammeter, animated dots. */
  function branch(ctx, x, TA, TB, E, I, label, rLabel, resF, ammF) {
    var up = I >= 0;                    // current direction along the branch (B → A is +)
    /* wires between components */
    ctx.strokeStyle = C.wire; ctx.lineWidth = 2.4;
    var by = TA + (TB - TA) * 0.24;      // battery centre (source branches only)
    var ry = TA + (TB - TA) * resF;      // resistor centre
    var ay = TA + (TB - TA) * ammF;      // ammeter centre
    if (E !== null) {
      line(ctx, x, TA, x, by - 20);
      line(ctx, x, by + 20, x, ry - 14);
    } else {
      line(ctx, x, TA, x, ry - 14);
    }
    line(ctx, x, ry + 14, x, ay - 15);
    line(ctx, x, ay + 15, x, TB);

    if (E !== null) { drawVBattery(ctx, x, by, E); }

    /* resistor */
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = C.coral; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.rect(x - 24, ry - 12, 48, 24); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '700 10px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(rLabel, x, ry + 1);

    /* ammeter */
    ctx.fillStyle = '#fff'; ctx.strokeStyle = C.coralDeep; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(x, ay, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.coralDeep; ctx.font = '700 11px ui-monospace, monospace';
    ctx.fillText('A', x, ay + 1);
    ctx.font = '700 11px ui-monospace, monospace';
    ctx.textBaseline = 'top';
    ctx.fillText(label + ' = ' + U.fmt(I, 2) + ' A', x, ay + 18);

    /* current dots */
    if (Math.abs(I) > 1e-6) {
      var speed = 26 + 62 * Math.min(Math.abs(I), 5);
      var spacing = 40;
      var period = spacing / speed;
      var phase = (S.t % period) / period;
      ctx.fillStyle = 'rgba(255,107,80,.85)';
      var y1 = up ? TB : TA, y2 = up ? TA : TB;
      var len = Math.abs(y2 - y1);
      var n = Math.max(2, Math.floor(len / spacing));
      for (var i = 0; i < n; i++) {
        var f = (i + phase) / n;
        var yy = y1 + (y2 - y1) * f;
        if (E !== null && Math.abs(yy - by) < 22) continue;
        if (Math.abs(yy - ry) < 16 || Math.abs(yy - ay) < 17) continue;
        ctx.beginPath(); ctx.arc(x, yy, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  function drawVBattery(ctx, x, y, E) {
    var reversed = E < 0;
    var topPlateLong = !reversed;         // + plate (long) toward A unless reversed
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - 15, y - 9); ctx.lineTo(x + 15, y - 9); ctx.stroke();
    ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(x - 8, y + 9); ctx.lineTo(x + 8, y + 9); ctx.stroke();
    if (!topPlateLong) {                  // swap plate sizes when reversed
      ctx.lineWidth = 5.5;
      ctx.beginPath(); ctx.moveTo(x - 8, y - 9); ctx.lineTo(x + 8, y - 9); ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x - 15, y + 9); ctx.lineTo(x + 15, y + 9); ctx.stroke();
    }
    ctx.fillStyle = C.soft; ctx.font = '700 10px Segoe UI, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('+', x + 20, y - 9);
    ctx.fillText('\u2212', x + 20, y + 9);
    if (!topPlateLong) {
      ctx.fillStyle = C.coralDeep;
      ctx.fillText('(reversed)', x + 20, y + 24);
    }
    ctx.fillStyle = C.coralDeep; ctx.font = '700 11px ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.fillText('E = ' + U.fmt(Math.abs(E), 1) + ' V', x - 22, y);
  }

  function node(ctx, x, y, name) {
    ctx.fillStyle = C.ink;
    ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.soft; ctx.font = '700 12px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(name, x, y - 14);
  }

  function line(ctx, x1, y1, x2, y2) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }

  /* ------------------------------ quiz ------------------------------ */

  function quiz() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Kirchhoff\u2019s rules — check your understanding',
      questions: [
        {
          q: 'The junction rule ΣI_in = ΣI_out is a statement of',
          options: ['energy conservation', 'charge conservation', 'momentum conservation', 'Ohm\u2019s law'],
          answer: 1,
          explain: 'Charge cannot pile up or vanish at a node, so whatever flows in must flow out — charge conservation. Watch node A: I\u2081 and I\u2082 arrive, I\u2083 leaves, always summing correctly.'
        },
        {
          q: 'The loop rule ΣΔV = 0 around any closed loop follows from',
          options: ['charge conservation', 'energy conservation', 'Newton\u2019s third law', 'the quantization of charge'],
          answer: 1,
          explain: 'A charge taken around a full loop and back to its start must return with the same potential energy: gains from EMFs exactly equal losses across resistors.'
        },
        {
          q: 'In the default network (E\u2081 = 12 V, E\u2082 = 6 V, R = 2/1/1 Ω) the middle-branch current is',
          options: ['2.4 A', '4.8 A', '6.0 A', '18 A'],
          answer: 1,
          explain: 'Both sources push into node A, so I\u2083 = I\u2081 + I\u2082 = 3.6 + 1.2 = 4.8 A. The guided panel walks the full substitution and the ammeter confirms it.'
        },
        {
          q: 'Solving your equations gives I\u2082 = −1.2 A. This means',
          options: ['you made an arithmetic error', 'the current is imaginary', 'I\u2082 actually flows opposite to your assumed direction, with magnitude 1.2 A', 'the battery is broken'],
          answer: 2,
          explain: 'The sign only encodes direction relative to your assumption. Flip the assumption (or the battery) and the same magnitude flows the other way — try reversing E\u2082 in the lab.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }
})(window.NERDLYY = window.NERDLYY || {});
