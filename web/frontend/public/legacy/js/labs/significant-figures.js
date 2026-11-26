/* Nerdlyy — Significant Figures Trainer UI: count s.f. in generated values,
   round to a stated number of s.f., and apply both arithmetic rules — with
   every digit colour-coded by its role once you answer. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.sigfigs, K = N.labkit;
  var LAB = 'significant-figures';

  var INK = '#172747', MUT = '#3E4F6D', CORAL = '#FF6B50', BLUE = '#5B8DEF', LINE = '#E7E1D5', MINT = '#9DD9C7';
  var UNITS = ['m', 's', 'kg', 'cm', 'mL'];

  var S = { mode: 'count', unit: 'm', value: '0.00450', target: 2, prob: null, answered: false, correct: 0, attempts: 0 };
  var G = {};

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'answer-input', 'check-btn', 'new-btn', 'm-score', 'm-hint',
     'q-text', 'breakdown', 'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    ['count', 'round', 'arith'].forEach(function (m) {
      var b = document.getElementById('mode-' + m);
      if (b) b.addEventListener('click', function () {
        S.mode = m;
        ['count', 'round', 'arith'].forEach(function (m2) {
          var bb = document.getElementById('mode-' + m2);
          if (bb) bb.className = 'btn ' + (m2 === m ? 'btn-primary' : 'btn-ghost');
        });
        newProblem(false);
      });
    });

    if (G['new-btn']) G['new-btn'].addEventListener('click', function () { newProblem(true); });
    if (G['check-btn']) G['check-btn'].addEventListener('click', checkAnswer);
    if (G['answer-input']) G['answer-input'].addEventListener('keydown', function (e) { if (e.key === 'Enter') checkAnswer(); });

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: 3, unit: 's.f.', digits: 0,
          note: 'The three leading zeros (0.00…) only locate the decimal point — never significant. The 4, the 5 and the trailing zero after the point are all significant: 3 s.f.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Significant figures — check your understanding',
        questions: [
          {
            q: 'How many significant figures are in 0.00450 m?',
            options: ['2', '3', '5', '6'],
            answer: 1,
            explain: 'Leading zeros (0.00…) are place-holders, not measurements. The 4 and 5 count, and so does the trailing zero because it sits after the decimal point: 3 s.f.'
          },
          {
            q: 'Compute 2.0 m × 3.45 m and report the area honestly.',
            options: ['6.9 m²', '6.90 m²', '6.900 m²', '7 m²'],
            answer: 0,
            explain: 'The calculator shows 6.90, but multiplication keeps the fewest s.f. of the inputs: 2.0 has 2 s.f., so 6.9 m² (2 s.f.) is the honest result.'
          },
          {
            q: 'A jogger runs 12.3 s for the first lap and 0.045 s is added electronically for a late start. The honest total is',
            options: ['12.345 s', '12.35 s', '12.3 s', '12 s'],
            answer: 2,
            explain: 'Addition keeps the fewest decimal places: 12.3 s is quoted to tenths, 0.045 s to thousandths — so the total is quoted to tenths: 12.3 s. The correction is real but smaller than the reading\u2019s resolution.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('resize', draw);
    newProblem(false);
  });

  /* ---------------- problems ---------------- */
  function newProblem(toast) {
    S.unit = UNITS[Math.floor(Math.random() * UNITS.length)];
    S.answered = false;
    if (G['answer-input']) { G['answer-input'].value = ''; G['answer-input'].disabled = false; }
    if (G['breakdown']) G['breakdown'].innerHTML = '';
    if (S.mode === 'count') {
      S.value = P.genValue(Math.random);
      if (G['q-text']) G['q-text'].innerHTML = 'How many <strong>significant figures</strong> are in <strong>' + S.value + ' ' + S.unit + '</strong>?';
      if (G['answer-input']) { G['answer-input'].type = 'number'; G['answer-input'].step = '1'; G['answer-input'].placeholder = 'e.g. 3'; }
    } else if (S.mode === 'round') {
      var pr = P.genRoundProblem(Math.random);
      S.value = trimNum(pr.value);
      S.target = pr.sf;
      S.prob = pr;
      if (G['q-text']) G['q-text'].innerHTML = 'Round <strong>' + S.value + ' ' + S.unit + '</strong> to <strong>' + S.target + ' significant figures</strong>. Type the rounded value.';
      if (G['answer-input']) { G['answer-input'].type = 'text'; G['answer-input'].step = 'any'; G['answer-input'].placeholder = 'e.g. 6.9'; }
    } else {
      S.prob = P.genArithProblem(Math.random);
      var p = S.prob;
      var sym = p.op === 'mul' ? '\u00d7' : p.op === 'div' ? '\u00f7' : (p.b && p.b[0] === '-' ? '+' : '+'); // subtraction shown as + (−x)
      if (G['q-text']) G['q-text'].innerHTML = 'Compute <strong>' + p.a + ' ' + (p.op === 'div' ? '\u00f7' : (p.b && p.b[0] === '-' ? '\u2212 ' + p.b.slice(1) : (p.op === 'mul' ? '\u00d7' : '+') + ' ' + p.b)) + '</strong> and report the honest result.';
      if (G['answer-input']) { G['answer-input'].type = 'text'; G['answer-input'].step = 'any'; G['answer-input'].placeholder = 'type the properly rounded result'; }
    }
    if (G['m-hint']) {
      G['m-hint'].textContent = S.mode === 'count'
        ? 'leading zeros never count · captive zeros always count · trailing zeros count only after a decimal point'
        : S.mode === 'round' ? 'keep a guard digit, then round at the last kept digit'
        : '\u00d7 and \u00f7: fewest significant figures · + and \u2212: fewest decimal places';
    }
    refreshButtons();
    draw();
    if (toast) U.toast('New value loaded.', 'info');
  }

  function trimNum(v) {
    var s = String(Math.round(v * 1e8) / 1e8);
    return s;
  }

  function refreshButtons() {
    if (G['check-btn']) G['check-btn'].disabled = S.answered;
  }

  /* ---------------- answering ---------------- */
  function checkAnswer() {
    if (S.answered) { U.toast('Already checked — load a new value.', 'info'); return; }
    var raw = (G['answer-input'] && G['answer-input'].value || '').trim();
    if (!raw) { U.toast('Type an answer first.', 'warn'); return; }
    var okAns = false, truth = '', explain = '';
    if (S.mode === 'count') {
      var n = parseInt(raw, 10);
      okAns = (n === P.countSF(S.value));
      truth = String(P.countSF(S.value));
      explain = 'Counting ' + S.value + ' ' + S.unit + ': ' + describeZeros(S.value);
    } else if (S.mode === 'round') {
      truth = S.prob.answer;
      okAns = normalizedEq(raw, truth);
      explain = P.roundSFStr(S.prob.value, S.target) + ' ' + S.unit + ' — the digits past the ' + S.target +
        ' significant figure decide the rounding; trailing zeros are kept when the point demands them.';
    } else {
      var p = S.prob;
      truth = p.result;
      okAns = normalizedEq(raw, truth);
      explain = p.rule + ' ' + p.steps.join(' · ');
    }
    S.attempts++; if (okAns) S.correct++;
    S.answered = true;
    if (G['answer-input']) G['answer-input'].disabled = true;
    refreshButtons();
    if (G['breakdown']) {
      G['breakdown'].innerHTML =
        '<span class="badge ' + (okAns ? 'badge-ok' : 'badge-plan') + '">' + (okAns ? 'Correct' : 'Not quite') + '</span> ' +
        'your answer: <strong>' + U.esc(raw) + '</strong> · expected: <strong>' + U.esc(truth) + '</strong>' +
        '<br><span class="muted small">' + U.esc(explain) + '</span>';
    }
    if (G['m-score']) G['m-score'].textContent = S.correct + ' / ' + S.attempts;
    U.toast(okAns ? 'Correct.' : 'Not quite — read the explanation.', okAns ? 'ok' : 'warn');
    draw();
  }

  /** Compare a typed answer with the expected string, ignoring spacing,
      unicode minus vs hyphen, and \u00d7 symbols. */
  function normalizedEq(a, b) {
    function norm(s) {
      return String(s).replace(/\s+/g, '').replace(/\u2212/g, '-').replace(/\u00d7/g, 'x').toLowerCase();
    }
    return norm(a) === norm(b);
  }

  function describeZeros(str) {
    var cls = P.classifyZeros(str);
    var parts = [];
    for (var i = 0; i < cls.length; i++) {
      var c = cls[i];
      if (c.ch === '0') parts.push((c.sig ? 'significant ' : 'not significant ') + c.role + ' zero');
    }
    var nz = 0; cls.forEach(function (c) { if (c.ch !== '0') nz++; });
    return (parts.length ? parts.join(', ') + '; ' : 'no zeros; ') + nz + ' nonzero digit' + (nz === 1 ? '' : 's') + '.';
  }

  /* ---------------- canvas ---------------- */
  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#FFFFFF';
    rr(ctx, 8, 8, W - 16, H - 16, 14); ctx.fill();
    ctx.strokeStyle = LINE; ctx.lineWidth = 1.5; rr(ctx, 8, 8, W - 16, H - 16, 14); ctx.stroke();

    ctx.fillStyle = INK; ctx.font = '700 13px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(S.mode === 'count' ? 'Count the significant figures' : S.mode === 'round' ? 'Round to ' + S.target + ' s.f.' : 'Arithmetic under the rules', 26, 36);

    if (S.mode === 'arith') { drawArith(ctx, W, H); return; }

    /* big value with per-digit colouring after answering */
    var str = S.mode === 'count' ? S.value : trimNum(S.prob ? S.prob.value : S.value);
    var cls = P.classifyZeros(str);
    var hasPoint = str.indexOf('.') >= 0;
    var size = Math.min(76, Math.max(30, (W - 120) / (str.length + 1)));
    ctx.font = '700 ' + size + 'px ui-monospace, Consolas, monospace';
    var totalW = ctx.measureText(str.replace('.', '')).width + (hasPoint ? ctx.measureText('.').width : 0);
    var x = Math.max(26, (W - totalW) / 2), y = H * 0.42;

    var di = 0;
    for (var i = 0; i < str.length; i++) {
      var c = str[i];
      if (c === '.') {
        ctx.fillStyle = MUT;
        ctx.fillText('.', x, y);
        x += ctx.measureText('.').width;
        continue;
      }
      var info = cls[di] || { sig: true, role: 'plain' };
      di++;
      var reveal = S.answered;
      if (reveal) {
        if (!info.sig) { ctx.fillStyle = 'rgba(91,107,132,.38)'; }
        else if (info.role === 'captive' || info.role === 'trailing') { ctx.fillStyle = BLUE; }
        else { ctx.fillStyle = INK; }
      } else {
        ctx.fillStyle = INK;
      }
      var w0 = ctx.measureText(c).width;
      ctx.fillText(c, x, y);
      if (reveal && !info.sig) {
        ctx.strokeStyle = 'rgba(91,107,132,.55)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(x + 2, y + 10); ctx.lineTo(x + w0 - 2, y + 16); ctx.stroke();
      }
      x += w0;
    }

    /* role labels after answering */
    if (S.answered) {
      ctx.font = '600 12.5px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'center';
      var lx = Math.max(26, (W - totalW) / 2);
      var di2 = 0;
      var lastLabel = '';
      for (var i2 = 0; i2 < str.length; i2++) {
        var c2 = str[i2];
        if (c2 === '.') continue;
        var info2 = cls[di2] || { role: 'plain', sig: true };
        di2++;
        var w2 = ctx.measureText(c2).width;
        if (info2.role !== 'plain') {
          var lbl = (info2.sig ? info2.role + ' zero — counts' : info2.role + ' zero — ignored');
          if (lbl !== lastLabel) {
            ctx.fillStyle = info2.sig ? BLUE : MUT;
            ctx.fillText(lbl, lx + w2 / 2, y + 44);
          }
          lastLabel = lbl;
        } else lastLabel = '';
        lx += w2;
      }
      ctx.fillStyle = INK; ctx.font = '700 15px ui-monospace, Consolas, monospace';
      ctx.fillText(P.countSF(S.mode === 'count' ? S.value : trimNum(S.prob.value)) + ' significant figures', W / 2, y + 96);
      if (S.mode === 'count') {
        ctx.fillStyle = MUT; ctx.font = '600 12px Segoe UI, system-ui, sans-serif';
        ctx.fillText('ink = significant · blue = zero that counts · grey struck-through = ignored', W / 2, y + 122);
      }
    } else {
      ctx.fillStyle = MUT; ctx.font = '600 12px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('decide, type your answer, then Check — the digits will explain themselves', W / 2, y + 80);
    }
    /* unit chip */
    ctx.fillStyle = MINT; ctx.font = '600 14px Segoe UI, system-ui, sans-serif';
    ctx.fillText(S.unit, Math.min(W - 40, x + 26), y);
  }

  function drawArith(ctx, W, H) {
    var p = S.prob;
    if (!p) return;
    var opSym = p.op === 'mul' ? '\u00d7' : p.op === 'div' ? '\u00f7' : (p.b && p.b[0] === '-' ? '\u2212' : '+');
    var bShow = (p.b && p.b[0] === '-') ? p.b.slice(1) : p.b;
    var y = H * 0.30;
    ctx.textAlign = 'center';
    ctx.font = '700 44px ui-monospace, Consolas, monospace';
    ctx.fillStyle = INK;
    var mid = W / 2;
    ctx.fillText(p.a + ' ' + opSym + ' ' + bShow, mid, y);
    ctx.font = '600 13px ui-monospace, Consolas, monospace';
    ctx.fillStyle = MUT;
    ctx.fillText(P.countSF(p.a) + ' s.f.   ·   ' + P.countSF(p.b) + ' s.f.   ·   ' +
      P.decimalsOf(p.a) + ' d.p.   ·   ' + P.decimalsOf(p.b) + ' d.p.', mid, y + 34);

    if (S.answered) {
      ctx.font = '700 22px ui-monospace, Consolas, monospace';
      ctx.fillStyle = CORAL;
      ctx.fillText('calculator:  ' + trimNum(p.raw), mid, y + 92);
      ctx.fillStyle = INK;
      ctx.font = '700 30px ui-monospace, Consolas, monospace';
      var unit2 = ' ' + S.unit + (p.op === 'mul' ? '\u00b2' : '');
      ctx.fillText('honest answer:  ' + p.result + unit2, mid, y + 136);
      ctx.font = '600 12.5px Segoe UI, system-ui, sans-serif';
      ctx.fillStyle = MUT;
      ctx.fillText(p.op === 'add' ? 'fewest decimal places wins' : 'fewest significant figures win', mid, y + 164);
    } else {
      ctx.font = '600 13px Segoe UI, system-ui, sans-serif';
      ctx.fillStyle = MUT;
      ctx.fillText('multiply or divide? fewest s.f. · add or subtract? fewest d.p. — type the honest result', mid, y + 92);
    }
  }

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
})(window.NERDLYY = window.NERDLYY || {});
