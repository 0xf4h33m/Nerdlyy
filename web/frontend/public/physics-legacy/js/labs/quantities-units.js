/* Nerdlyy — Quantity & Unit Analyzer lab UI: sorter, assembler, homogeneity checker. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.quantities, K = N.labkit;
  var LAB = 'quantities-units';

  var S = {
    mode: 'sort',
    // sorter
    deck: shuffle(P.QUANTITIES.slice()), idx: 0, score: 0, asked: 0, answered: null,
    // assembler
    target: 'N', exp: { kg: 0, m: 0, s: 0, A: 0 }, buildState: null, built: 0, tried: 0,
    // checker
    eqId: 'v-u-at', checked: false
  };
  var G = {};

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'sort-next', 'pick-base', 'pick-derived',
     'm-score', 'm-streak', 'm-build', 'm-tried',
     'build-new', 'build-check', 'eq-select', 'eq-check', 'eq-note',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    // mode buttons
    ['sort', 'build', 'check'].forEach(function (m) {
      var b = document.getElementById('mode-' + m);
      if (b) b.addEventListener('click', function () { setMode(m); });
    });

    // ---- sorter ----
    if (G['pick-base']) G['pick-base'].addEventListener('click', function () { answerSort(true); });
    if (G['pick-derived']) G['pick-derived'].addEventListener('click', function () { answerSort(false); });
    if (G['sort-next']) G['sort-next'].addEventListener('click', nextSort);

    // ---- assembler steppers ----
    ['kg', 'm', 's', 'A'].forEach(function (u) {
      var minus = document.getElementById('exp-' + u + '-minus');
      var plus = document.getElementById('exp-' + u + '-plus');
      var lab = document.getElementById('exp-' + u + '-val');
      if (plus) plus.addEventListener('click', function () { setExp(u, S.exp[u] + 1); });
      if (minus) minus.addEventListener('click', function () { setExp(u, S.exp[u] - 1); });
      function setExp(u2, v) {
        S.exp[u2] = U.clamp(v, -3, 3);
        if (lab) lab.textContent = fmtExp(S.exp[u2]);
        S.buildState = null;
        update();
      }
    });
    if (G['build-check']) G['build-check'].addEventListener('click', checkBuild);
    if (G['build-new']) G['build-new'].addEventListener('click', newTarget);

    // ---- checker ----
    if (G['eq-select']) {
      P.EQUATIONS.forEach(function (e) {
        var o = document.createElement('option');
        o.value = e.id; o.textContent = e.label;
        G['eq-select'].appendChild(o);
      });
      G['eq-select'].addEventListener('change', function () {
        S.eqId = G['eq-select'].value; S.checked = false; update();
      });
    }
    if (G['eq-check']) G['eq-check'].addEventListener('click', function () { S.checked = true; update(); });

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return { actual: -2, unit: '', digits: 0, note: '1 J = 1 N\u00b7m and 1 N = kg\u00b7m\u00b7s\u207b\u00b2, so 1 J = kg\u00b7m\u00b2\u00b7s\u207b\u00b2 \u2014 the exponent of the second is \u22122.' };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Quantities & units \u2014 check your understanding',
        questions: [
          {
            q: 'The newton expressed in SI base units is',
            options: ['kg\u00b7m\u00b7s\u207b\u00b2', 'kg\u00b7m\u00b2\u00b7s\u207b\u00b2', 'kg\u00b7m\u207b\u00b9\u00b7s\u207b\u00b2', 'kg\u00b7m\u00b7s\u207b\u00b3'],
            answer: 0,
            explain: 'From F = ma: 1 N accelerates 1 kg at 1 m/s\u00b2, so the unit is kg \u00d7 m/s\u00b2. Option B is the joule and option C is the pascal.'
          },
          {
            q: 'Which quantity is NOT one of the seven SI base quantities?',
            options: ['Electric current', 'Luminous intensity', 'Force', 'Amount of substance'],
            answer: 2,
            explain: 'Force is derived: F = ma makes the newton from kg\u00b7m\u00b7s\u207b\u00b2. Current, luminous intensity and amount of substance are all base quantities.'
          },
          {
            q: 'A student writes W = m\u00b7g for the work done lifting a mass. The equation fails because',
            options: ['g should be squared', 'm\u00b7g has dimensions of force (M\u00b7L\u00b7T\u207b\u00b2) but W is energy (M\u00b7L\u00b2\u00b7T\u207b\u00b2)', 'work cannot involve mass', 'the equation is actually dimensionally correct'],
            answer: 1,
            explain: 'Work = force \u00d7 distance, so it needs an extra factor of length: W = m\u00b7g\u00b7S. The unit check exposes the missing metre instantly.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('resize', draw);
    update();
  });

  /* ---------------- mode handling ---------------- */
  function setMode(m) {
    S.mode = m;
    ['sort', 'build', 'check'].forEach(function (x) {
      var panel = document.getElementById('panel-' + x);
      var btn = document.getElementById('mode-' + x);
      if (panel) panel.style.display = (x === m) ? '' : 'none';
      if (btn) btn.className = 'btn ' + (x === m ? 'btn-primary' : 'btn-ghost');
    });
    update();
  }

  /* ---------------- sorter ---------------- */
  function answerSort(saidBase) {
    if (S.answered) return;
    var q = S.deck[S.idx];
    S.asked++;
    var right = saidBase === q.base;
    if (right) S.score++;
    S.answered = { right: right, saidBase: saidBase };
    U.toast(right ? 'Correct \u2014 ' + q.name + ' is ' + (q.base ? 'a base' : 'a derived') + ' quantity.'
                  : 'Not quite \u2014 ' + q.name + ' is ' + (q.base ? 'a base' : 'a derived') + ' quantity.',
            right ? 'ok' : 'warn');
    update();
  }
  function nextSort() {
    if (!S.answered) return;
    S.answered = null;
    S.idx++;
    if (S.idx >= S.deck.length) { S.idx = 0; S.deck = shuffle(P.QUANTITIES.slice()); U.toast('Deck reshuffled.', 'info'); }
    update();
  }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ---------------- assembler ---------------- */
  function newTarget() {
    var keys = Object.keys(P.DERIVED);
    S.target = keys[Math.floor(Math.random() * keys.length)];
    S.buildState = null;
    S.exp = { kg: 0, m: 0, s: 0, A: 0 };
    ['kg', 'm', 's', 'A'].forEach(function (u) {
      var lab = document.getElementById('exp-' + u + '-val');
      if (lab) lab.textContent = fmtExp(0);
    });
    update();
  }
  function checkBuild() {
    var target = P.DERIVED[S.target];
    var built = P.buildFrom(S.exp);
    var okBuild = P.equal(built, target.dim);
    S.buildState = { ok: okBuild };
    S.tried++;
    if (okBuild) S.built++;
    U.toast(okBuild ? 'Match \u2014 that is exactly 1 ' + target.name + '.'
                    : 'Not yet \u2014 your expression is ' + P.describe(built) + '.',
            okBuild ? 'ok' : 'warn');
    update();
  }
  function fmtExp(v) { return v > 0 ? '+' + v : String(v); }

  /* ---------------- update + readouts ---------------- */
  function update() {
    if (G['m-score']) G['m-score'].innerHTML = S.score + ' / ' + S.asked;
    if (G['m-streak']) G['m-streak'].innerHTML = S.score + ' / ' + S.asked + ' cards';
    if (G['m-tried']) G['m-tried'].innerHTML = S.built + ' / ' + S.tried + ' targets';
    var t = P.DERIVED[S.target];
    var tgt = document.getElementById('build-target');
    if (tgt) tgt.innerHTML = 'Build <strong>1 ' + t.name + ' (' + S.target + ')</strong> from base units \u2014 ' + t.def;
    if (G['m-build']) G['m-build'].textContent = S.built + ' / ' + S.tried;
    var eq = P.equationById(S.eqId);
    if (G['eq-note']) {
      var res = P.checkHomogeneity(eq);
      G['eq-note'].style.display = S.checked ? '' : 'none';
      if (S.checked) {
        G['eq-note'].className = 'note ' + (res.ok ? 'note-info' : 'note-warn');
        G['eq-note'].innerHTML = '<p><strong>' + (res.ok ? 'Homogeneous.' : 'Not homogeneous.') + '</strong> ' + eq.note + '</p>';
      }
    }
    if (G['sim-badge']) {
      if (S.mode === 'sort') G['sim-badge'].textContent = 'Sorter \u00b7 card ' + (S.idx + 1) + ' of ' + S.deck.length;
      else if (S.mode === 'build') G['sim-badge'].textContent = 'Assembler \u00b7 target: 1 ' + t.name + ' (' + S.target + ')';
      else G['sim-badge'].textContent = 'Equation check \u00b7 ' + (S.checked ? 'verdict shown' : 'dims hidden \u2014 predict first');
    }
    draw();
  }

  /* ---------------- canvas ---------------- */
  var INK = '#172747', CORAL = '#FF6B50', BLUE = '#8DB5F4', MINT = '#9DD9C7', MUT = '#3E4F6D', LINE = '#E7E1D5';

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, 8, 8, W - 16, H - 16, 14); ctx.fill();
    ctx.strokeStyle = LINE; ctx.lineWidth = 1.5; roundRect(ctx, 8, 8, W - 16, H - 16, 14); ctx.stroke();
    if (S.mode === 'sort') drawSort(ctx, W, H);
    else if (S.mode === 'build') drawBuild(ctx, W, H);
    else drawCheck(ctx, W, H);
  }

  function drawSort(ctx, W, H) {
    var q = S.deck[S.idx];
    ctx.textAlign = 'center';
    ctx.fillStyle = MUT; ctx.font = '600 12px Segoe UI, system-ui, sans-serif';
    ctx.fillText('CLASSIFY THIS QUANTITY', W / 2, 44);
    ctx.fillStyle = INK; ctx.font = '700 34px Segoe UI, system-ui, sans-serif';
    ctx.fillText(q.name, W / 2, 92);
    ctx.fillStyle = CORAL; ctx.font = '600 20px ui-monospace, Consolas, monospace';
    ctx.fillText('unit: ' + q.unit, W / 2, 124);

    if (S.answered) {
      var good = S.answered.right;
      ctx.fillStyle = good ? '#1E9E7B' : '#D63A3A';
      ctx.font = '700 18px Segoe UI, system-ui, sans-serif';
      ctx.fillText(good ? 'Correct' : 'Not quite', W / 2, 168);
      ctx.fillStyle = INK; ctx.font = '14px Segoe UI, system-ui, sans-serif';
      var kind = q.base ? 'BASE quantity \u2014 one of the seven SI pillars' : 'DERIVED \u2014 built from base units';
      ctx.fillText(q.name + ' is a ' + kind + (q.def ? ' (' + q.def + ')' : ''), W / 2, 194);
      if (q.dim) {
        ctx.fillStyle = MUT; ctx.font = '600 15px ui-monospace, Consolas, monospace';
        ctx.fillText('[' + q.name + '] = ' + P.describeDims(q.dim) + '   \u2192   1 ' + q.unit + ' = ' + P.describe(q.dim), W / 2, 222);
      } else {
        ctx.fillStyle = MUT; ctx.font = '600 15px ui-monospace, Consolas, monospace';
        ctx.fillText('measured directly in its own base unit: ' + q.unit, W / 2, 222);
      }
      if (G['sort-next']) G['sort-next'].style.display = '';
    } else {
      ctx.fillStyle = MUT; ctx.font = '13px Segoe UI, system-ui, sans-serif';
      ctx.fillText('Does this quantity need other quantities to define it?', W / 2, 180);
      if (G['sort-next']) G['sort-next'].style.display = 'none';
    }
    // progress dots
    ctx.textAlign = 'left';
    ctx.fillStyle = MUT; ctx.font = '600 12px ui-monospace, Consolas, monospace';
    ctx.fillText('score ' + S.score + '/' + S.asked, 26, H - 24);
  }

  function drawBuild(ctx, W, H) {
    var t = P.DERIVED[S.target];
    ctx.textAlign = 'center';
    ctx.fillStyle = MUT; ctx.font = '600 12px Segoe UI, system-ui, sans-serif';
    ctx.fillText('ASSEMBLER', W / 2, 40);
    ctx.fillStyle = INK; ctx.font = '700 24px Segoe UI, system-ui, sans-serif';
    ctx.fillText('1 ' + t.name + ' (' + S.target + ')', W / 2, 72);
    ctx.fillStyle = MUT; ctx.font = '13px Segoe UI, system-ui, sans-serif';
    ctx.fillText(t.def, W / 2, 96);

    // the built expression as chips
    var built = P.buildFrom(S.exp);
    var expr = P.describe(built);
    ctx.fillStyle = '#F2F5FA';
    roundRect(ctx, W / 2 - 190, 116, 380, 54, 10); ctx.fill();
    ctx.strokeStyle = S.buildState ? (S.buildState.ok ? MINT : CORAL) : LINE;
    ctx.lineWidth = 2; roundRect(ctx, W / 2 - 190, 116, 380, 54, 10); ctx.stroke();
    ctx.fillStyle = INK; ctx.font = '600 20px ui-monospace, Consolas, monospace';
    ctx.fillText(expr, W / 2, 150);

    // equals sign vs target
    ctx.font = '700 22px Segoe UI, system-ui, sans-serif';
    if (S.buildState) {
      ctx.fillStyle = S.buildState.ok ? '#1E9E7B' : '#D63A3A';
      ctx.fillText(S.buildState.ok ? 'MATCHES 1 ' + S.target : 'DOES NOT MATCH 1 ' + S.target, W / 2, 206);
    } else {
      ctx.fillStyle = MUT;
      ctx.fillText('press Check to compare with 1 ' + S.target, W / 2, 206);
    }
    // base-unit palette hint
    ctx.fillStyle = MUT; ctx.font = '12px Segoe UI, system-ui, sans-serif';
    ctx.fillText('steppers: kg, m, s, A \u2014 exponents from \u22123 to +3', W / 2, H - 42);
    ctx.fillStyle = CORAL; ctx.font = '600 13px ui-monospace, Consolas, monospace';
    ctx.fillText('1 ' + S.target + ' = ' + P.describe(t.dim), W / 2, H - 22);
  }

  function drawCheck(ctx, W, H) {
    var eq = P.equationById(S.eqId);
    var res = P.checkHomogeneity(eq);
    ctx.textAlign = 'center';
    ctx.fillStyle = MUT; ctx.font = '600 12px Segoe UI, system-ui, sans-serif';
    ctx.fillText('HOMOGENEITY CHECK', W / 2, 40);
    ctx.fillStyle = INK; ctx.font = '700 26px ui-monospace, Consolas, monospace';
    ctx.fillText(eq.label, W / 2, 76);

    // terms table: label + dim
    var n = eq.terms.length;
    var colW = Math.min(190, (W - 80) / n);
    var startX = W / 2 - (n - 1) * colW / 2;
    eq.terms.forEach(function (t, i) {
      var x = startX + i * colW;
      ctx.textAlign = 'center';
      ctx.fillStyle = INK; ctx.font = '600 17px ui-monospace, Consolas, monospace';
      ctx.fillText(t.label, x, 124);
      if (S.checked) {
        var match = P.equal(t.dim, eq.terms[0].dim);
        ctx.fillStyle = match ? '#1E9E7B' : '#D63A3A';
        ctx.font = '600 14px ui-monospace, Consolas, monospace';
        ctx.fillText(P.describeDims(t.dim), x, 152);
        ctx.font = '700 16px Segoe UI, system-ui, sans-serif';
        ctx.fillText(match ? '\u2713' : '\u2717', x, 178);
      } else {
        ctx.fillStyle = '#C6CEDC';
        ctx.font = '600 14px ui-monospace, Consolas, monospace';
        ctx.fillText('? ? ?', x, 152);
      }
      if (i < n - 1) {
        ctx.fillStyle = MUT; ctx.font = '16px Segoe UI, system-ui, sans-serif';
        ctx.fillText('+', x + colW / 2, 130);
      }
    });
    if (S.checked) {
      ctx.textAlign = 'center';
      ctx.fillStyle = res.ok ? '#1E9E7B' : '#D63A3A';
      ctx.font = '700 20px Segoe UI, system-ui, sans-serif';
      ctx.fillText(res.ok ? 'Dimensionally homogeneous' : 'NOT homogeneous', W / 2, H - 52);
      ctx.fillStyle = MUT; ctx.font = '12.5px Segoe UI, system-ui, sans-serif';
      wrapText(ctx, eq.note, W / 2, H - 30, W - 90, 16);
    } else {
      ctx.fillStyle = MUT; ctx.font = '13px Segoe UI, system-ui, sans-serif';
      ctx.fillText('Predict each term\u2019s dimensions, then press Check to reveal them.', W / 2, H - 36);
    }
  }

  function wrapText(ctx, text, cx, y, maxW, lh) {
    var words = text.split(' ');
    var line = '', lines = [];
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = words[i]; }
      else line = test;
    }
    if (line) lines.push(line);
    lines.forEach(function (l, i2) { ctx.fillText(l, cx, y + i2 * lh); });
    return lines.length;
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
