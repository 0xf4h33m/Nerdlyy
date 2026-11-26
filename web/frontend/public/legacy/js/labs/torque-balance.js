/* Nerdlyy — Torque Balance Lab: metre rule on a knife-edge pivot, draggable
   hanging masses, live signed torque ledger, tilt animation, unknown-mass
   challenge (second condition of equilibrium). */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.torqueBalance, K = N.labkit;
  var LAB = 'torque-balance';
  var BEAM_M = 0.10, BEAM_LEN = 1.0;   // uniform metre rule
  var MAX_ANG = 22 * Math.PI / 180;    // end stops

  var S = {
    masses: [                           // slots 0..2 (m = 0 removes)
      { m: 1.0, pos: 25 },
      { m: 0.5, pos: 70 },
      { m: 0.0, pos: 50 }
    ],
    pivot: 50,                          // cm
    tilt: { theta: 0, omega: 0 },
    mode: 'held',                       // held | free | paused
    challenge: null,                    // {slot, trueM}
    drag: null                          // slot being dragged
  };
  var G = {}, loop;

  /* full load about the pivot: slots + the rule's own weight at 50 cm */
  function load() {
    var list = [];
    S.masses.forEach(function (s, i) {
      if (S.challenge && S.challenge.slot === i) list.push({ m: S.challenge.trueM, r: (s.pos - S.pivot) / 100, slot: i });
      else if (s.m > 0) list.push({ m: s.m, r: (s.pos - S.pivot) / 100, slot: i });
    });
    list.push({ m: BEAM_M, r: (50 - S.pivot) / 100, beam: true });
    return list;
  }
  function net() { return P.netTorque(load()); }

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'run', 'pause', 'reset', 'ledger', 'm-net', 'm-ang', 'm-wt', 'm-r', 'm-st',
     'new-challenge', 'ch-input', 'ch-btn', 'ch-result',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('pivot', function (v) { S.pivot = v; draw(); }, function (v) { return U.fmt(v, 0) + ' cm'; });
    for (var i = 0; i < 3; i++) {
      (function (i) {
        K.bindSlider('m' + (i + 1), function (v) { S.masses[i].m = v; draw(); }, function (v) {
          return U.fmt(v, 1) + ' kg' + (v === 0 ? ' (off)' : '');
        });
        K.bindSlider('p' + (i + 1), function (v) { S.masses[i].pos = v; draw(); }, function (v) { return U.fmt(v, 0) + ' cm'; });
      })(i);
    }

    loop = K.makeLoop({
      subDt: 1 / 120,
      step: function (dt) {
        P.stepTilt(S.tilt, net(), P.beamInertia(load(), BEAM_M, BEAM_LEN), dt, MAX_ANG);
        return true;
      },
      draw: draw
    });

    var btns = K.runButtons({
      onRun: function () {
        S.mode = 'free'; loop.start(); btns.set('running');
        if (Math.abs(net()) < 0.01) U.toast('Released and level: the torques balance.', 'ok');
      },
      onPause: function () {
        if (S.mode === 'free') { S.mode = 'paused'; loop.stop(); }
        else if (S.mode === 'paused') { S.mode = 'free'; loop.start(); }
        btns.set(S.mode); draw();
      },
      onReset: function () {
        loop.stop(); S.mode = 'held'; S.tilt = { theta: 0, omega: 0 };
        btns.set('idle'); draw();
      }
    });
    btns.set('idle');

    /* challenge */
    if (G['new-challenge']) G['new-challenge'].addEventListener('click', newChallenge);
    if (G['ch-btn']) G['ch-btn'].addEventListener('click', checkChallenge);
    if (G['ch-input']) G['ch-input'].addEventListener('keydown', function (e) { if (e.key === 'Enter') checkChallenge(); });

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var m = P.balanceMass(load(), 0.30);
        return {
          actual: m, unit: 'kg', digits: 2,
          note: 'Στ = 0 needs \u2212m \u00d7 9.8 \u00d7 0.30 to cancel the present net torque of ' + U.fmt(net(), 2) +
            ' N\u00b7m. A negative answer means the balancing mass belongs 0.30 m on the <em>left</em> instead.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Torque &amp; equilibrium \u2014 check your understanding',
        questions: [
          {
            q: 'A 20 N force acts at the end of a 0.50 m spanner, perpendicular to it. The torque about the bolt is:',
            options: ['10 N\u00b7m', '20 N\u00b7m', '40 N\u00b7m', '0.025 N\u00b7m'],
            answer: 0,
            explain: '\u03c4 = rF sin 90\u00b0 = 0.50 \u00d7 20 = 10 N\u00b7m. At 30\u00b0 to the spanner only 5 N\u00b7m would survive \u2014 the lever arm is the perpendicular distance, never the slant distance.'
          },
          {
            q: 'A 2.0 kg mass hangs 0.50 m left of a pivot and a 1.0 kg mass hangs 1.0 m right. The beam is:',
            options: ['unbalanced \u2014 the 2 kg side drops', 'unbalanced \u2014 the 1 kg side drops', 'balanced', 'balanced only if the beam is massless'],
            answer: 2,
            explain: 'Left torque = 2.0 \u00d7 9.8 \u00d7 0.50 = 9.8 N\u00b7m; right torque = 1.0 \u00d7 9.8 \u00d7 1.0 = 9.8 N\u00b7m. Equal and opposite \u2192 \u03a3\u03c4 = 0 (a uniform beam pivoted at its centre adds nothing).'
          },
          {
            q: 'To eliminate an unknown reaction force from a torque equation, choose the axis:',
            options: ['at the centre of mass', 'through the point where that force acts', 'as far from that force as possible', 'at the heaviest load'],
            answer: 1,
            explain: 'A force has zero torque about any axis through its own line of action (r sin \u03b8 = 0), so pivoting there removes it from the equation \u2014 the standard trick for beam and ladder problems.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    /* canvas dragging of the hanging masses */
    var cv = G['sim-canvas'];
    if (cv) {
      cv.addEventListener('pointerdown', function (e) {
        var pt = toLocal(e);
        if (!pt) return;
        var best = -1, bestD = 26;
        S.masses.forEach(function (s, i) {
          var shown = S.challenge && S.challenge.slot === i ? S.challenge.trueM : s.m;
          if (shown <= 0) return;
          var d = Math.hypot(pt.px - massX(i), pt.py - massY());
          if (d < Math.max(22, blockW(shown) * 0.7)) { bestD = d; best = i; }
        });
        if (best >= 0) {
          S.drag = best;
          cv.setPointerCapture(e.pointerId);
          e.preventDefault();
        }
      });
      cv.addEventListener('pointermove', function (e) {
        if (S.drag == null) return;
        var pt = toLocal(e);
        if (!pt) return;
        var pos = U.clamp(Math.round(S.pivot + pt.local / scalePx() * 100), 5, 95);
        S.masses[S.drag].pos = pos;
        var sl = document.getElementById('p' + (S.drag + 1));
        if (sl) { sl.value = pos; }
        var lab = document.getElementById('p' + (S.drag + 1) + '-val');
        if (lab) lab.textContent = pos + ' cm';
        draw();
      });
      var up = function () { S.drag = null; };
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', up);
    }

    window.addEventListener('pagehide', function () { loop.stop(); });
    draw();
  });

  /* ---------- challenge ---------- */
  function newChallenge() {
    var pivot = 50;
    S.pivot = pivot;
    var ps = document.getElementById('pivot');
    if (ps) { ps.value = pivot; }
    var pl = document.getElementById('pivot-val');
    if (pl) pl.textContent = pivot + ' cm';
    var knownM = Math.round((0.5 + Math.random() * 2.0) * 10) / 10;      // 0.5–2.5 kg
    var knownPos = pivot - (20 + Math.round(Math.random() * 20));        // 10–30 cm left
    var unkPos = pivot + (20 + Math.round(Math.random() * 20));          // 20–40 cm right
    var trueM = Math.round(knownM * (pivot - knownPos) / (unkPos - pivot) * 100) / 100;
    S.masses[0].m = knownM; S.masses[0].pos = knownPos;
    S.masses[1].m = 0.6; S.masses[1].pos = unkPos;                        // placeholder weight, value hidden
    S.masses[2].m = 0;
    [['m1', knownM], ['p1', knownPos], ['p2', unkPos], ['m2', 0.6], ['m3', 0], ['p3', 50]].forEach(function (kv) {
      var sl = document.getElementById(kv[0]);
      if (sl) sl.value = kv[1];
      var lab = document.getElementById(kv[0] + '-val');
      if (lab) lab.textContent = fmtSlider(kv[0], kv[1]);
    });
    S.challenge = { slot: 1, trueM: trueM };
    setDisabled('m2', true);
    if (G['ch-result']) G['ch-result'].innerHTML = 'Unknown: the mass at <strong>' + unkPos + ' cm</strong>. Known: ' +
      U.fmt(knownM, 1) + ' kg at ' + knownPos + ' cm, rule 0.10 kg at 50 cm, pivot at 50 cm. Take moments and solve.';
    if (G['ch-input']) G['ch-input'].value = '';
    S.tilt = { theta: 0, omega: 0 };
    draw();
    U.toast('Challenge set: the beam shows the true physics of the hidden mass — read and calculate.', 'info');
  }

  function fmtSlider(id, v) {
    if (id[0] === 'm') return U.fmt(v, 1) + ' kg' + (v === 0 ? ' (off)' : '');
    return U.fmt(v, 0) + ' cm';
  }

  function checkChallenge() {
    if (!S.challenge) { U.toast('Press “New challenge” first.', 'warn'); return; }
    var v = parseFloat(G['ch-input'] && G['ch-input'].value);
    if (!isFinite(v)) { U.toast('Enter a number first.', 'warn'); return; }
    var t = S.challenge.trueM;
    var pct = Math.abs(v - t) / t * 100;
    if (G['ch-result']) {
      G['ch-result'].innerHTML = '<span class="badge ' + (pct < 2 ? 'badge-ok' : 'badge-plan') + '">' +
        (pct < 2 ? 'Solved' : 'Off by ' + U.fmt(pct, 1) + '%') + '</span> Your answer: <strong>' + U.fmt(v, 2) +
        ' kg</strong> · true value: <strong>' + U.fmt(t, 2) + ' kg</strong>. Check: ' +
        U.fmt(S.masses[0].m, 1) + ' \u00d7 ' + U.fmt((50 - S.masses[0].pos) / 100, 2) + ' = ' + U.fmt(t, 2) +
        ' \u00d7 ' + U.fmt((S.masses[1].pos - 50) / 100, 2) + ' (g cancels).';
    }
    if (pct < 2) {
      U.toast('Correct — the second condition of equilibrium at work.', 'ok');
      N.progress.recordPrediction(LAB, { predicted: v, actual: t });
      S.challenge = null;
      S.masses[1].m = t;
      setDisabled('m2', false);
      var sl = document.getElementById('m2');
      if (sl) sl.value = t;
      var lb = document.getElementById('m2-val');
      if (lb) lb.textContent = fmtSlider('m2', t);
      draw();
    }
  }

  function setDisabled(id, dis) {
    var sl = document.getElementById(id);
    if (sl) sl.disabled = dis;
    var lb = document.getElementById(id + '-val');
    if (lb) lb.style.opacity = dis ? '.45' : '';
  }

  /* ---------- drawing ---------- */
  function scalePx() {
    var cv = G['sim-canvas'];
    if (!cv) return 6;
    return (cv.getBoundingClientRect().width - 90) / 100;
  }
  function pivotPoint() {
    var cv = G['sim-canvas'];
    var r = cv.getBoundingClientRect();
    return { x: 45 + (100 - S.pivot) * scalePx(), y: r.height * 0.42 };
  }
  function beamAngle() { return S.tilt.theta; }
  /* world position (canvas px) of a beam mark at pos cm */
  function markX(pos) {
    var p = pivotPoint(), th = beamAngle();
    var L = (pos - S.pivot) * scalePx();
    return p.x + L * Math.cos(th);
  }
  function markY(pos) {
    var p = pivotPoint(), th = beamAngle();
    var L = (pos - S.pivot) * scalePx();
    return p.y - L * Math.sin(th);
  }
  function massY() { return pivotPoint().y + 74; }
  function massX(slot) { return markX(S.masses[slot].pos); }
  function blockW(m) { return 16 + 16 * Math.sqrt(Math.max(m, 0.05)); }

  function toLocal(e) {
    var cv = G['sim-canvas'];
    if (!cv) return null;
    var r = cv.getBoundingClientRect();
    var px = e.clientX - r.left, py = e.clientY - r.top;
    var p = pivotPoint(), th = beamAngle();
    var dx = px - p.x, dy = py - p.y;
    return { px: px, py: py, local: dx * Math.cos(th) - dy * Math.sin(th) };
  }

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var p = pivotPoint(), th = beamAngle();
    var nt = net();

    /* pivot stand */
    ctx.fillStyle = '#4A5A75';
    ctx.beginPath();
    ctx.moveTo(p.x - 16, H - 42); ctx.lineTo(p.x + 16, H - 42); ctx.lineTo(p.x, p.y + 6);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(28, H - 42); ctx.lineTo(W - 28, H - 42); ctx.stroke();

    /* beam (rotated about the pivot) */
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-th);
    var x0 = (0 - S.pivot) * scalePx(), x1 = (100 - S.pivot) * scalePx();
    ctx.fillStyle = '#2B3B5C';
    ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.rect(x0, -6, x1 - x0, 12); ctx.fill(); ctx.stroke();
    /* cm scale */
    ctx.fillStyle = '#C3CDDD'; ctx.font = '9px ui-monospace, monospace'; ctx.textAlign = 'center';
    for (var c = 0; c <= 100; c += 10) {
      var tx = (c - S.pivot) * scalePx();
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(tx, -6); ctx.lineTo(tx, c % 20 === 0 ? 2 : -1); ctx.stroke();
      if (c % 20 === 0 && c > 0 && c < 100) ctx.fillText(c, tx, 13);
    }
    ctx.fillText('0', x0 + 8, 13); ctx.fillText('100', x1 - 10, 13);
    ctx.restore();

    /* knife edge marker */
    ctx.fillStyle = '#FF6B50';
    ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();

    /* hanging masses */
    S.masses.forEach(function (s, i) {
      var shown = S.challenge && S.challenge.slot === i ? S.challenge.trueM : s.m;
      if (shown <= 0) return;
      var ax = markX(s.pos), ay = markY(s.pos);
      var by = massY();
      ctx.strokeStyle = '#3E4F6D'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax, by - blockW(shown) / 2); ctx.stroke();
      var bw = blockW(shown);
      ctx.fillStyle = S.challenge && S.challenge.slot === i ? '#A87B00' : '#2B3B5C';
      ctx.strokeStyle = S.challenge && S.challenge.slot === i ? '#FFD166' : '#8DB5F4'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.rect(ax - bw / 2, by - bw / 2, bw, bw); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '700 10px Segoe UI, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(S.challenge && S.challenge.slot === i ? '?' : U.fmt(shown, 1), ax, by + 3.5);
      ctx.fillStyle = '#3E4F6D'; ctx.font = '9.5px ui-monospace, monospace';
      ctx.fillText(s.pos + ' cm', ax, by + bw / 2 + 12);
      /* lever arm annotation */
      ctx.strokeStyle = 'rgba(23,39,71,.3)'; ctx.setLineDash([3, 3]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(p.x, p.y + 26); ctx.lineTo(ax, p.y + 26); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#3E4F6D'; ctx.font = '9px ui-monospace, monospace';
      var rr = (s.pos - S.pivot) / 100;
      ctx.fillText((rr < 0 ? '\u2212' : '+') + U.fmt(Math.abs(rr), 2) + ' m', (p.x + ax) / 2, p.y + 38);
    });

    /* status banner */
    var bal = Math.abs(nt) < 0.01;
    var msg = bal ? 'BALANCED \u2014 \u03a3\u03c4 = 0' :
      (nt > 0 ? 'TILTS LEFT (anticlockwise) \u00b7 \u03a3\u03c4 = +' : 'TILTS RIGHT (clockwise) \u00b7 \u03a3\u03c4 = ') + U.fmt(nt, 2) + ' N\u00b7m';
    ctx.font = '700 11.5px Segoe UI, sans-serif';
    var w = ctx.measureText(msg).width + 26;
    ctx.fillStyle = 'rgba(255,255,255,.94)';
    roundRect(ctx, W / 2 - w / 2, 14, w, 24, 12); ctx.fill();
    ctx.strokeStyle = bal ? '#1E9E7B' : nt > 0 ? '#E4573F' : '#5B8DEF'; ctx.lineWidth = 1.5;
    roundRect(ctx, W / 2 - w / 2, 14, w, 24, 12); ctx.stroke();
    ctx.fillStyle = bal ? '#1E9E7B' : nt > 0 ? '#E4573F' : '#5B8DEF';
    ctx.textAlign = 'center'; ctx.fillText(msg, W / 2, 30);

    /* ledger + measurements */
    drawLedger(nt, bal);
    var wt = 0;
    load().forEach(function (l) { wt += l.m * 9.8; });
    if (G['m-net']) {
      G['m-net'].innerHTML = (nt >= 0 ? '+' : '') + U.fmt(nt, 2) + ' <span class="unit">N\u00b7m</span>';
      G['m-ang'].innerHTML = U.fmt(S.tilt.theta * 180 / Math.PI, 1) + '\u00b0';
      G['m-wt'].innerHTML = U.fmt(wt, 1) + ' <span class="unit">N</span>';
      G['m-r'].innerHTML = U.fmt(wt, 1) + ' <span class="unit">N</span>';
      G['m-st'].innerHTML = bal ? 'balanced' : nt > 0 ? 'left down' : 'right down';
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent =
        S.mode === 'held' ? 'Held level \u2014 press Run to release'
        : S.mode === 'free' ? (bal ? 'Released \u00b7 balanced' : 'Released \u00b7 tilting')
        : 'Paused at ' + U.fmt(S.tilt.theta * 180 / Math.PI, 1) + '\u00b0';
    }
  }

  function drawLedger(nt, bal) {
    if (!G['ledger']) return;
    var rows = [];
    var names = ['mass 1', 'mass 2', 'mass 3'];
    load().forEach(function (l) {
      var tau = P.massTorque(l.m, l.r);
      if (l.beam && Math.abs(l.r) < 1e-9) {
        rows.push('<span style="color:var(--text-3)">rule 0.10 kg at 50.0 cm \u00b7 r = 0.00 m \u2192 \u03c4 = 0.00 N\u00b7m (weight acts at the pivot)</span>');
        return;
      }
      var label = l.beam ? 'rule 0.10 kg' :
        (S.challenge && S.challenge.slot === l.slot ? 'unknown mass (?)' : names[l.slot] + ' ' + U.fmt(l.m, 1) + ' kg');
      var side = l.r < 0 ? 'left' : 'right';
      if (S.challenge && S.challenge.slot === l.slot) {
        rows.push('<span style="color:#A87B00">unknown (?) at ' + U.fmt(S.masses[l.slot].pos, 0) + ' cm \u00b7 r = ' +
          (l.r < 0 ? '\u2212' : '+') + U.fmt(Math.abs(l.r), 2) + ' m \u2192 \u03c4 = (?) \u00d7 9.8 \u00d7 ' + U.fmt(Math.abs(l.r), 2) + ' N\u00b7m</span>');
      } else {
        rows.push(label + ' \u00b7 r = ' + (l.r < 0 ? '\u2212' : '+') + U.fmt(Math.abs(l.r), 2) + ' m (' + side + ') \u2192 ' +
          '\u03c4 = ' + (tau >= 0 ? '+' : '\u2212') + U.fmt(Math.abs(tau), 2) + ' N\u00b7m');
      }
    });
    rows.push('<strong style="color:' + (bal ? 'var(--ok)' : nt > 0 ? '#E4573F' : '#5B8DEF') + '"> \u03a3\u03c4 = ' +
      (nt >= 0 ? '+' : '\u2212') + U.fmt(Math.abs(nt), 2) + ' N\u00b7m \u2014 ' +
      (bal ? 'equilibrium (\u03a3\u03c4 = 0)' : nt > 0 ? 'anticlockwise' : 'clockwise') + '</strong>');
    G['ledger'].innerHTML = rows.join('<br>');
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
