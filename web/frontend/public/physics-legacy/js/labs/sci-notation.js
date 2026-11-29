/* Nerdlyy — Scientific Notation Trainer lab UI: drills + powers-of-ten ladder. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.sci, K = N.labkit;
  var LAB = 'sci-notation';

  var REFS = [
    { v: 1e-15, label: 'nucleus' },
    { v: 1e-10, label: 'atom' },
    { v: 1e-7, label: 'virus' },
    { v: 1e-4, label: 'hair width' },
    { v: 1e-2, label: 'fingernail' },
    { v: 1.7, label: 'human' },
    { v: 1e2, label: 'skyscraper' },
    { v: 1e4, label: 'mountain' },
    { v: 1.27e7, label: 'Earth' },
    { v: 1.39e9, label: 'Sun' },
    { v: 1.5e11, label: 'Earth\u2013Sun' }
  ];

  var S = { mode: 'convert', problem: null, score: 0, asked: 0, lastRight: null };
  var G = {};

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'm-score', 'm-asked', 'mant-in', 'exp-in', 'cmp-in',
     'check-btn', 'new-btn', 'reset-btn', 'problem-line', 'feedback',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    ['convert', 'compare', 'product', 'quotient'].forEach(function (m) {
      var b = document.getElementById('mode-' + m);
      if (b) b.addEventListener('click', function () { setMode(m); });
    });

    if (G['check-btn']) G['check-btn'].addEventListener('click', check);
    if (G['new-btn']) G['new-btn'].addEventListener('click', newProblem);
    if (G['reset-btn']) G['reset-btn'].addEventListener('click', function () {
      S.score = 0; S.asked = 0; update();
      U.toast('Score reset.', 'info');
    });
    [G['mant-in'], G['exp-in'], G['cmp-in']].forEach(function (inp) {
      if (inp) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') check(); });
    });

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return { actual: -3, unit: '', digits: 0, note: '0.0035 = 3.5\u00d710\u207b\u00b3 \u2014 the point moves 3 places right, so the exponent is \u22123.' };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Scientific notation \u2014 check your understanding',
        questions: [
          {
            q: '(3.2\u00d710\u2077) \u00d7 (4\u00d710\u207b\u00b3) equals',
            options: ['12.8\u00d710\u2074', '1.28\u00d710\u2075', '1.28\u00d710\u2074', '12.8\u00d710\u2075'],
            answer: 1,
            explain: 'Mantissas multiply to 12.8 and exponents add to 4; renormalizing shifts one power of ten from mantissa to exponent: 1.28\u00d710\u2075. Only the second option is in standard form.'
          },
          {
            q: '(6\u00d710\u2078) \u00f7 (3\u00d710\u207b\u00b2) equals',
            options: ['2\u00d710\u2076', '2\u00d710\u00b9\u2070', '2\u00d710\u207b\u00b9\u2070', '0.5\u00d710\u00b9\u2070'],
            answer: 1,
            explain: 'Mantissas divide to 2; exponents subtract: 8 \u2212 (\u22122) = 10. Dividing by a negative power of ten multiplies.'
          },
          {
            q: 'The number 0.00045 written in standard form is',
            options: ['4.5\u00d710\u207b\u00b3', '4.5\u00d710\u2074', '45\u00d710\u207b\u2075', '4.5\u00d710\u2074 \u2212 all of the first three are equal'],
            answer: 1,
            explain: 'Standard form requires 1 \u2264 a < 10: 4.5\u00d710\u207b\u2074. The value 45\u00d710\u207b\u2075 is numerically equal but not normalized.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('resize', draw);
    newProblem();
  });

  function setMode(m) {
    S.mode = m;
    ['convert', 'compare', 'product', 'quotient'].forEach(function (x) {
      var btn = document.getElementById('mode-' + x);
      if (btn) btn.className = 'btn ' + (x === m ? 'btn-primary' : 'btn-ghost');
    });
    var sciWrap = document.getElementById('sci-inputs');
    var cmpWrap = document.getElementById('cmp-inputs');
    if (sciWrap) sciWrap.style.display = (m === 'compare') ? 'none' : '';
    if (cmpWrap) cmpWrap.style.display = (m === 'compare') ? '' : 'none';
    newProblem();
  }

  function newProblem() {
    if (S.mode === 'convert') S.problem = P.convertProblem(null, pickUnit());
    else if (S.mode === 'compare') S.problem = P.compareProblem();
    else if (S.mode === 'product') S.problem = P.productProblem();
    else S.problem = P.quotientProblem();
    S.lastRight = null;
    if (G['feedback']) { G['feedback'].innerHTML = ''; G['feedback'].className = 'small'; }
    [G['mant-in'], G['exp-in'], G['cmp-in']].forEach(function (i) { if (i) i.value = ''; });
    update();
  }

  var UNITS = ['m', 'kg', 's', 'J', 'W', 'Hz'];
  function pickUnit() { return UNITS[Math.floor(Math.random() * UNITS.length)]; }

  function check() {
    var p = S.problem;
    if (!p) return;
    S.asked++;
    var right = false;
    if (S.mode === 'compare') {
      var v = parseInt(G['cmp-in'].value, 10);
      right = isFinite(v) && v === p.answer.value;
    } else {
      var m = parseFloat(G['mant-in'] && G['mant-in'].value);
      var e = parseInt(G['exp-in'] && G['exp-in'].value, 10);
      right = isFinite(m) && isFinite(e) && Math.abs(m - p.answer.mant) < 0.005 && e === p.answer.exp;
    }
    if (right) S.score++;
    S.lastRight = right;
    if (G['feedback']) {
      G['feedback'].className = 'small';
      G['feedback'].innerHTML =
        '<span class="badge ' + (right ? 'badge-ok' : 'badge-plan') + '">' + (right ? 'Correct' : 'Not yet') + '</span> ' +
        (S.mode === 'compare'
          ? '<strong>' + p.answer.value + ' orders</strong> \u2014 ' + p.why
          : '<strong>' + fmtAnswer(p.answer) + (p.unit ? ' ' + p.unit : '') + '</strong> \u2014 ' + p.why);
    }
    U.toast(right ? 'Correct.' : 'Answer shown \u2014 try the next one.', right ? 'ok' : 'warn');
    update();
    setTimeout(newProblem, right ? 1400 : 2600);
  }

  function fmtAnswer(a) {
    if (a.value != null) return String(a.value);
    return (Math.round(a.mant * 100) / 100) + '\u00d710' + P.sup(a.exp);
  }

  function update() {
    var p = S.problem;
    if (G['problem-line']) {
      G['problem-line'].innerHTML = '<strong>' + (p.display + (p.unit ? ' ' + p.unit : '')) + '</strong>';
    }
    if (G['m-score']) G['m-score'].textContent = S.score + ' / ' + S.asked;
    if (G['m-asked']) G['m-asked'].textContent = p.prompt;
    if (G['sim-badge']) {
      G['sim-badge'].textContent = 'Mode: ' + S.mode + ' \u00b7 problem ' + (S.asked + 1);
    }
    draw();
  }

  /* ---------------- canvas: powers-of-ten ladder ---------------- */
  var INK = '#172747', CORAL = '#FF6B50', MUT = '#3E4F6D', LINE = '#E7E1D5', MINT = '#9DD9C7', BLUE = '#8DB5F4';

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv || !S.problem) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, 8, 8, W - 16, H - 16, 14); ctx.fill();
    ctx.strokeStyle = LINE; ctx.lineWidth = 1.5; roundRect(ctx, 8, 8, W - 16, H - 16, 14); ctx.stroke();

    var LO = -15, HI = 13;
    var padL = 54, padR = 30;
    var axisY = H * 0.62;
    function X(logv) { return padL + (logv - LO) / (HI - LO) * (W - padL - padR); }

    // axis
    ctx.strokeStyle = '#C6CEDC'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(padL - 10, axisY); ctx.lineTo(W - 18, axisY); ctx.stroke();

    // ticks
    ctx.font = '10.5px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (var e = LO; e <= HI; e++) {
      var x = X(e);
      ctx.strokeStyle = 'rgba(23,39,71,.18)';
      ctx.beginPath(); ctx.moveTo(x, axisY - 4); ctx.lineTo(x, axisY + 4); ctx.stroke();
      if ((e - LO) % 3 === 0) {
        ctx.fillStyle = MUT;
        ctx.fillText('10' + P.sup(e), x, axisY + 8);
      }
    }
    ctx.fillStyle = MUT; ctx.font = '600 11.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('powers of ten (log scale)', padL - 8, axisY - 34);

    // reference markers, staggered
    ctx.font = '11px Segoe UI, system-ui, sans-serif';
    REFS.forEach(function (r, i) {
      var x = X(Math.log10(r.v));
      var up = i % 2 === 0;
      ctx.fillStyle = '#4A5A75';
      ctx.beginPath(); ctx.arc(x, axisY + (up ? -12 : 12), 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.textAlign = 'center';
      ctx.textBaseline = up ? 'bottom' : 'top';
      ctx.fillText(r.label, x, axisY + (up ? -18 : 18));
    });

    // current problem markers
    var p = S.problem;
    var marks = [];
    if (p.kind === 'convert') {
      marks.push({ v: P.fromSci(p.a.mant, p.a.exp), label: 'given', color: BLUE });
    } else {
      marks.push({ v: P.fromSci(p.a.mant, p.a.exp), label: 'a', color: BLUE });
      marks.push({ v: P.fromSci(p.b.mant, p.b.exp), label: 'b', color: BLUE });
    }
    if (S.lastRight !== null && p.answer.mant != null) {
      marks.push({ v: P.fromSci(p.answer.mant, p.answer.exp), label: 'answer', color: CORAL });
    }
    marks.forEach(function (m2) {
      var x = X(U.clamp(Math.log10(Math.abs(m2.v)), LO, HI));
      ctx.fillStyle = m2.color;
      ctx.beginPath();
      ctx.moveTo(x, axisY - 6); ctx.lineTo(x - 5, axisY - 16); ctx.lineTo(x + 5, axisY - 16); ctx.closePath();
      ctx.fill();
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillStyle = m2.color;
      ctx.fillText(m2.label, x, axisY - 44);
    });

    // title strip
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = INK; ctx.font = '700 15px Segoe UI, system-ui, sans-serif';
    ctx.fillText(p.prompt, 28, 40);
    ctx.fillStyle = CORAL; ctx.font = '700 20px ui-monospace, Consolas, monospace';
    ctx.fillText(p.display + (p.unit ? ' ' + p.unit : ''), 28, 66);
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
