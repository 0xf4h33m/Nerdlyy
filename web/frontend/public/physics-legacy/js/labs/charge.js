/* Nerdlyy — Electric Charge Lab (Chapter 9): a charging bench with an
   acrylic rod, a wool cloth, two conducting spheres on insulating stands
   and an electroscope. Friction (rub), conduction (touch) and induction
   (rod near + ground) move charge between bodies; the ledger proves
   conservation — rod + cloth + spheres + electroscope + earth = 0.
   All physics lives in js/physics/charge.js (pure); this file is
   rendering + UI only. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.charge, K = N.labkit;
  var LAB = 'electric-charge';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var R_WORLD = 0.05;          // sphere radius, m
  var SCALE = 300;             // px per metre (for the rod-distance dimension)
  var Q_REF = 5e-9;            // electroscope full-scale charge, C

  var S = {
    rod: 0, cloth: 0, sphA: 0, sphB: 0, scope: 0, earth: 0,   // coulombs
    grounded: false, rodNear: false, rodD: 0.20,               // induction setup
    running: false, t: 0
  };
  var G = {}, loop;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'run', 'pause', 'reset',
     'btn-rub', 'btn-touch-a', 'btn-touch-b', 'btn-touch-scope', 'btn-scope-dis',
     'btn-near', 'btn-ground',
     'm-rod', 'm-cloth', 'm-a', 'm-b', 'm-scope', 'm-earth', 'm-total', 'm-leaf',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (G['btn-rub']) G['btn-rub'].addEventListener('click', function () {
      var r = P.rub(S.rod, S.cloth);
      S.rod = r.qFrom; S.cloth = r.qTo;
      U.toast('Friction: about 6.24 billion electrons left the rod for the cloth \u2014 rod +, cloth \u2212.', 'info');
      afterAction();
    });
    if (G['btn-touch-a']) G['btn-touch-a'].addEventListener('click', function () {
      var sh = P.shareEqually(S.rod, S.sphA);
      S.rod = sh.qa; S.sphA = sh.qb;
      U.toast('Conduction: rod and sphere A shared their total charge equally.', 'info');
      afterAction();
    });
    if (G['btn-touch-b']) G['btn-touch-b'].addEventListener('click', function () {
      var sh = P.shareEqually(S.sphA, S.sphB);
      S.sphA = sh.qa; S.sphB = sh.qb;
      U.toast('Conduction: the identical spheres split their total equally.', 'info');
      afterAction();
    });
    if (G['btn-touch-scope']) G['btn-touch-scope'].addEventListener('click', function () {
      var sh = P.shareEqually(S.rod, S.scope);
      S.rod = sh.qa; S.scope = sh.qb;
      U.toast('Conduction: the electroscope cap shared the rod\u2019s charge.', 'info');
      afterAction();
    });
    if (G['btn-scope-dis']) G['btn-scope-dis'].addEventListener('click', function () {
      S.earth += S.scope; S.scope = 0;
      U.toast('Electroscope discharged to earth \u2014 leaves collapse.', 'info');
      afterAction();
    });

    if (G['btn-near']) G['btn-near'].addEventListener('click', function () {
      S.rodNear = !S.rodNear;
      U.toast(S.rodNear ? 'Rod brought near sphere A (never touching).' : 'Rod withdrawn.', 'info');
      afterAction();
    });
    if (G['btn-ground']) G['btn-ground'].addEventListener('click', function () {
      S.grounded = !S.grounded;
      U.toast(S.grounded ? 'Sphere A grounded: charge can flow through the wire.' : 'Ground wire removed.', 'info');
      afterAction();
    });

    K.bindSlider('rodD', function (v) { S.rodD = v; afterAction(); }, function (v) { return U.fmt(v * 100, 0) + ' cm'; });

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
        S.rod = S.cloth = S.sphA = S.sphB = S.scope = S.earth = 0;
        S.grounded = false; S.rodNear = false;
        var sl = document.getElementById('rodD');
        if (sl) { sl.value = 0.20; sl.dispatchEvent(new Event('input')); }
        btns.set('idle');
        U.toast('Bench discharged \u2014 every body back to 0 nC.', 'info');
        draw();
      }
    });

    if (!REDUCED) { S.running = true; loop.start(); btns.set('running'); }

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var actual = (3 * P.RUB_QUANTUM) / 2;   // 3 rubs -> +3 nC on rod, shared equally
        return {
          actual: actual * 1e9, unit: 'nC', digits: 2,
          note: 'Three rubs leave the rod at +3.0 nC (each rub moves 1 nC of electrons to the cloth). Touching the neutral sphere shares the total equally: +3.0/2 = +1.5 nC each. Try it, then check the ledger \u2014 the sum stays 0.0 nC.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Electric charge \u2014 check your understanding',
        questions: [
          {
            q: 'A body carries +1 nC. How many electrons is that, compared with a neutral body?',
            options: ['6.24 \u00d7 10\u2079 too few', '6.24 \u00d7 10\u2079 too many', '1.60 \u00d7 10\u2079 too few', 'exactly 10\u2079 too few'],
            answer: 0,
            explain: 'q = ne with e = 1.602\u00d710\u207b\u00b9\u2079 C, so n = q/e = 10\u207b\u2079/1.602\u00d710\u207b\u00b9\u2079 = 6.24\u00d710\u2079. Positive charge is a DEFICIT of electrons \u2014 the body is missing about 6.24 billion of them.'
          },
          {
            q: 'You charge a sphere by induction: rod held near, sphere grounded, ground removed, rod withdrawn. The sphere ends up',
            options: ['neutral again', 'with the same sign as the rod', 'with the opposite sign to the rod', 'with half the rod\u2019s charge'],
            answer: 2,
            explain: 'Earthing lets charge flow while the rod polarizes the sphere; whatever leaves (or arrives) through the wire leaves the sphere with the opposite sign once the rod is taken away. In this bench the earth ledger shows exactly what flowed.'
          },
          {
            q: 'During every process on this bench \u2014 rubbing, touching, grounding \u2014 the quantity that never changes is',
            options: ['the charge of each individual body', 'the charge of the rod', 'the total charge of all bodies (including the earth)', 'the number of protons on the rod'],
            answer: 2,
            explain: 'Conservation of charge: charge is only ever moved, never created or destroyed. The ledger at the bottom of the readouts keeps the running sum at 0.000 nC through every operation, the earth column absorbing whatever the visible bodies lose.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); });
    window.addEventListener('resize', draw);
    afterAction();
  });

  /* apply grounding rules after any state change */
  function afterAction() {
    if (S.grounded) {
      var target = S.rodNear ? P.inducedCharge(S.rod, R_WORLD, S.rodD) : 0;
      S.earth += S.sphA - target;   // earth absorbs what the sphere loses
      S.sphA = target;
    }
    updateReadouts();
    draw();
  }

  function updateReadouts() {
    var tot = P.totalCharge([{ q: S.rod }, { q: S.cloth }, { q: S.sphA }, { q: S.sphB }, { q: S.scope }, { q: S.earth }]);
    if (G['m-rod']) {
      G['m-rod'].innerHTML = sciQ(S.rod);
      G['m-cloth'].innerHTML = sciQ(S.cloth);
      G['m-a'].innerHTML = sciQ(S.sphA);
      G['m-b'].innerHTML = sciQ(S.sphB);
      G['m-scope'].innerHTML = sciQ(S.scope);
      G['m-earth'].innerHTML = sciQ(S.earth);
      G['m-total'].innerHTML = (Math.abs(tot) < 1e-18 ? '0.000' : U.sci(tot * 1e9, 2)) + ' <span class="unit">nC</span>';
      var leaf = P.electroscopeAngle(S.scope, Q_REF);
      G['m-leaf'].innerHTML = U.fmt(leaf, 0) + '\u00b0 <span class="unit">(full scale ' + U.fmt(Q_REF * 1e9, 0) + ' nC)</span>';
    }
    if (G['btn-near']) G['btn-near'].className = 'btn ' + (S.rodNear ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
    if (G['btn-ground']) G['btn-ground'].className = 'btn ' + (S.grounded ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
    if (G['sim-badge']) {
      G['sim-badge'].textContent = (S.grounded ? 'sphere A grounded' : 'sphere A isolated') +
        ' \u00b7 ' + (S.rodNear ? 'rod near, d = ' + U.fmt(S.rodD * 100, 0) + ' cm' : 'rod parked on cloth') +
        ' \u00b7 \u03a3q = ' + U.fmt(tot * 1e9, 3) + ' nC (conserved)';
    }
  }

  function sciQ(q) {
    return U.fmt(q * 1e9, 2) + ' <span class="unit">nC</span> \u00b7 n = ' + U.sci(P.chargeToElectrons(q), 2);
  }

  /* ------------------------------ rendering ------------------------------ */

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var benchY = H - 86;
    var jig = S.running ? 1 : 0;

    // bench
    ctx.fillStyle = '#F2EDDF';
    ctx.fillRect(20, benchY, W - 40, 12);
    ctx.strokeStyle = '#B9C4D6'; ctx.lineWidth = 1.4;
    for (var hx = 24; hx < W - 40; hx += 14) {
      ctx.beginPath(); ctx.moveTo(hx, benchY + 12); ctx.lineTo(hx - 8, benchY + 24); ctx.stroke();
    }

    // cloth
    drawCloth(ctx, 70, benchY - 18, 150, 20);

    // rod (parked above the cloth, or near sphere A)
    var ax = W * 0.47, ay = benchY - 90;
    if (S.rodNear) {
      var tip = ax - 34 - S.rodD * SCALE;
      var rodX = Math.max(4, tip - 92);
      drawRod(ctx, rodX, ay, Math.max(40, tip - rodX), 13, true);
      dimLine(ctx, tip, ay + 7, ax - 34, ay + 7, 'd = ' + U.fmt(S.rodD * 100, 0) + ' cm');
    } else {
      drawRod(ctx, 88, ay - 34, 92, 13, false);
    }

    // spheres on stands
    drawStand(ctx, ax, benchY, ay + 26);
    var bx = W * 0.68;
    drawStand(ctx, bx, benchY, ay + 26);
    drawSphere(ctx, ax, ay, 26, S.sphA, 'A', jig);
    drawSphere(ctx, bx, ay, 26, S.sphB, 'B', jig);

    // ground wire + earth symbol
    if (S.grounded) {
      ctx.strokeStyle = '#4A5A75'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ax, ay + 26); ctx.lineTo(ax, benchY + 40);
      ctx.lineTo(ax, H - 34);
      ctx.stroke();
      drawEarth(ctx, ax, H - 34);
      var flow = S.earth;
      ctx.fillStyle = '#3E4F6D'; ctx.font = '600 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('earth ledger ' + (flow >= 0 ? '+' : '') + U.fmt(flow * 1e9, 2) + ' nC', ax, H - 14);
    }

    // electroscope
    drawElectroscope(ctx, W - 92, benchY, S.scope, jig);
  }

  function drawCloth(ctx, x, y, w, h) {
    ctx.fillStyle = '#E7E1D5';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, 6);
    else ctx.rect(x, y, w, h);
    ctx.fill();
    ctx.strokeStyle = '#C9BFA9'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.strokeStyle = 'rgba(122,110,84,.35)';
    for (var i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(x + 6, y + h * i / 4); ctx.lineTo(x + w - 6, y + h * i / 4); ctx.stroke();
    }
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 11px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('wool cloth', x + w / 2, y + h + 6);
    chargeSymbols(ctx, x + w / 2, y + h / 2, S.cloth, 4);
  }

  function drawRod(ctx, x, y, w, h, near) {
    ctx.fillStyle = '#DCE6F5';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, h / 2);
    else ctx.rect(x, y, w, h);
    ctx.fill();
    ctx.strokeStyle = '#8DB5F4'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 11px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText(near ? 'acrylic rod (near A)' : 'acrylic rod', x + w / 2, y - 5);
    chargeSymbols(ctx, x + w / 2, y + h / 2 + (near ? 26 : 18), S.rod, 4);
  }

  function drawStand(ctx, x, baseY, topY) {
    ctx.strokeStyle = '#4A5A75'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, topY); ctx.lineTo(x, baseY); ctx.stroke();
    ctx.fillStyle = '#B9C4D6';
    ctx.beginPath(); ctx.ellipse(x, baseY, 22, 5, 0, 0, Math.PI * 2); ctx.fill();
  }

  function drawSphere(ctx, x, y, r, q, label, jig) {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2B3B5C'; ctx.lineWidth = 2.2; ctx.stroke();
    chargeSymbols(ctx, x, y, q, 5, jig);
    ctx.fillStyle = '#172747'; ctx.font = '700 12px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(label, x - r - 12, y - 6);
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 10.5px ui-monospace, monospace';
    ctx.fillText((q >= 0 ? '+' : '\u2212') + U.fmt(Math.abs(q) * 1e9, 1) + ' nC', x, y + r + 8);
  }

  function drawElectroscope(ctx, cx, baseY, q, jig) {
    var topY = baseY - 150;
    // jar
    ctx.fillStyle = 'rgba(242,245,250,.85)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(cx - 46, baseY - 108, 92, 108, 10);
    else ctx.rect(cx - 46, baseY - 108, 92, 108);
    ctx.fill();
    ctx.strokeStyle = '#CBD5E3'; ctx.lineWidth = 1.6; ctx.stroke();
    // cap + stem
    ctx.fillStyle = '#D94F38';
    ctx.beginPath(); ctx.arc(cx, topY, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2B3B5C'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, topY + 13); ctx.lineTo(cx, baseY - 78); ctx.stroke();
    // leaves: one fixed, one rotating by the deflection angle
    var angle = P.electroscopeAngle(q, Q_REF) * Math.PI / 180;
    var pivotY = baseY - 46, len = 40;
    ctx.strokeStyle = '#FFD166'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, pivotY); ctx.lineTo(cx, pivotY + len); ctx.stroke();
    var sway = S.running ? Math.sin(S.t * 2.2) * 0.04 : 0;
    var a2 = angle + sway * (angle > 0.02 ? 1 : 0);
    ctx.beginPath(); ctx.moveTo(cx, pivotY);
    ctx.lineTo(cx - len * Math.sin(a2), pivotY + len * Math.cos(a2)); ctx.stroke();
    ctx.lineCap = 'butt';
    chargeSymbols(ctx, cx, topY - 26, q, 4, jig);
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 10.5px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('electroscope', cx, baseY - 96 + 116);
    ctx.fillText((q >= 0 ? '+' : '\u2212') + U.fmt(Math.abs(q) * 1e9, 1) + ' nC', cx, baseY + 10);
    // angle arc
    if (angle > 0.02) {
      ctx.strokeStyle = 'rgba(255,107,80,.8)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(cx, pivotY, 24, Math.PI / 2, Math.PI / 2 - a2, true); ctx.stroke();
      ctx.fillStyle = '#D94F38'; ctx.font = '600 10.5px ui-monospace, monospace'; ctx.textBaseline = 'bottom';
      ctx.fillText(U.fmt(angle * 180 / Math.PI, 0) + '\u00b0', cx - 34, pivotY + 12);
    }
  }

  function drawEarth(ctx, x, y) {
    ctx.strokeStyle = '#3E4F6D'; ctx.lineWidth = 2;
    [[16], [10], [5]].forEach(function (w, i) {
      ctx.beginPath(); ctx.moveTo(x - w[0], y + i * 5); ctx.lineTo(x + w[0], y + i * 5); ctx.stroke();
    });
  }

  function dimLine(ctx, xa, ya, xb, yb, label) {
    ctx.strokeStyle = '#D94F38'; ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(xa, ya); ctx.lineTo(xb, yb); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#D94F38'; ctx.font = '600 11px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText(label, (xa + xb) / 2, ya - 3);
  }

  /** + / - symbols spread on a body, count = |q| in nC (capped). */
  function chargeSymbols(ctx, x, y, q, cap, jig) {
    var n = Math.min(cap, Math.round(Math.abs(q) / 1e-9));
    if (n === 0) return;
    var pos = q > 0;
    ctx.font = '700 13px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (var i = 0; i < n; i++) {
      var col = i % 3, row = Math.floor(i / 3);
      var ox = (col - (Math.min(n, 3) - 1) / 2) * 13;
      var oy = (row - 0.5) * 14;
      if (jig && S.running) { ox += Math.sin(S.t * 5 + i * 2.1) * 1.2; oy += Math.cos(S.t * 4.3 + i * 1.7) * 1.2; }
      ctx.fillStyle = pos ? '#FF6B50' : '#5B8DEF';
      ctx.fillText(pos ? '+' : '\u2212', x + ox, y + oy);
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
