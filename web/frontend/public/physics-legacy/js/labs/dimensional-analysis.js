/* Nerdlyy — Dimensional Analysis Workbench UI: assign M, L, T exponents to
   every term of candidate equations and test homogeneity, or derive the form
   of a relationship (pendulum, wave speed) by solving for exponents. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.dimensional, K = N.labkit;
  var LAB = 'dimensional-analysis';

  var INK = '#172747', MUT = '#3E4F6D', CORAL = '#FF6B50', BLUE = '#5B8DEF', LINE = '#E7E1D5', MINT = '#9DD9C7';

  var S = {
    mode: 'balance', eqId: 'v-u-at', devId: 'pendulum',
    assigned: [],        // per-term {M,L,T}
    exponents: [],       // derivation exponents
    checked: false, correct: 0, attempts: 0
  };
  var G = {};

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'eq-select', 'dev-select', 'terms-box', 'exp-box',
     'check-btn', 'result-box', 'm-score', 'm-attempts',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    ['balance', 'derive'].forEach(function (m) {
      var b = document.getElementById('mode-' + m);
      if (b) b.addEventListener('click', function () {
        S.mode = m;
        ['balance', 'derive'].forEach(function (m2) {
          var bb = document.getElementById('mode-' + m2);
          if (bb) bb.className = 'btn ' + (m2 === m ? 'btn-primary' : 'btn-ghost');
        });
        G['terms-box'].style.display = m === 'balance' ? '' : 'none';
        G['exp-box'].style.display = m === 'derive' ? '' : 'none';
        S.checked = false;
        buildControls();
        update();
      });
    });

    /* populate selects */
    if (G['eq-select']) {
      P.EQUATIONS.forEach(function (e) {
        var o = U.el('option', { value: e.id }, e.label + (e.expect ? '' : '  (suspect)'));
        G['eq-select'].appendChild(o);
      });
      G['eq-select'].addEventListener('change', function () {
        S.eqId = G['eq-select'].value; S.checked = false; buildControls(); update();
      });
    }
    if (G['dev-select']) {
      P.DERIVATIONS.forEach(function (d) {
        G['dev-select'].appendChild(U.el('option', { value: d.id }, d.label));
      });
      G['dev-select'].addEventListener('change', function () {
        S.devId = G['dev-select'].value; S.checked = false; buildControls(); update();
      });
    }

    if (G['check-btn']) G['check-btn'].addEventListener('click', doCheck);

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: 0.5, unit: '(exponent)', digits: 2,
          note: 'Equating exponents in T = k\u00b7m\u1d43\u00b7L\u1d47\u00b7g\u1d9c gives a = 0, b = \u00bd, c = \u2212\u00bd \u2014 so T \u221d \u221a(L/g) and the mass drops out entirely.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Dimensional analysis — check your understanding',
        questions: [
          {
            q: 'Which equation is dimensionally inhomogeneous?',
            options: ['v = v₀ + a·t', 'S = v·t + ½·a·t²', 'v = v₀ + a·t²', 'v² = v₀² + 2·a·S'],
            answer: 2,
            explain: 'a·t² has dimensions (L T⁻²)(T²) = L — a length cannot be added to speeds. The other three are homogeneous: every term matches its side.'
          },
          {
            q: 'The dimensions of the gravitational field g, defined by F = m·g, are',
            options: ['M L T⁻²', 'L T⁻²', 'M L² T⁻²', 'L T⁻¹'],
            answer: 1,
            explain: 'g = F/m, so [g] = (M L T⁻²)/M = L T⁻² — an acceleration. Mass cancels: gravity accelerates all masses equally.'
          },
          {
            q: 'For a pendulum, dimensional analysis gives T ∝ L\u1d43 g\u1d47. The exponents are',
            options: ['a = 1, b = 1', 'a = ½, b = −½', 'a = 2, b = −1', 'a = ½, b = ½'],
            answer: 1,
            explain: 'Lᵃ gᵇ must be a time: L gives a + b = 0, T gives −2b = 1, so b = −½ and a = +½ — hence T ∝ √(L/g). The 2π must come from experiment or calculus.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('resize', draw);
    buildControls();
    update();
  });

  /* ---------------- dynamic stepper controls ---------------- */
  function stepper(getSet, label, stepAllowHalf) {
    var wrap = U.el('div', { 'class': 'dim-step', style: 'text-align:center' });
    wrap.innerHTML = '<div class="tiny muted" style="margin-bottom:3px">' + U.esc(label) + '</div>';
    var row = U.el('div', { 'class': 'btn-row', style: 'justify-content:center;margin:0' });
    var minus = U.el('button', { 'class': 'btn btn-ghost btn-sm', type: 'button', 'aria-label': 'decrease ' + label }, '\u2212');
    var val = U.el('span', { 'class': 'num-input', style: 'width:44px;text-align:center;display:inline-block;padding:6px 0' }, '0');
    var plus = U.el('button', { 'class': 'btn btn-ghost btn-sm', type: 'button', 'aria-label': 'increase ' + label }, '+');
    row.appendChild(minus); row.appendChild(val); row.appendChild(plus);
    wrap.appendChild(row);
    function refresh() { val.textContent = fmtExp(getSet()); }
    function bump(dv) {
      var v = getSet() + dv;
      v = Math.max(-3, Math.min(3, stepAllowHalf ? Math.round(v * 2) / 2 : Math.round(v)));
      getSet(v); refresh(); S.checked = false; update();
    }
    minus.addEventListener('click', function () { bump(-1 * (stepAllowHalf ? 0.5 : 1)); });
    plus.addEventListener('click', function () { bump(1 * (stepAllowHalf ? 0.5 : 1)); });
    refresh();
    return wrap;
  }
  function fmtExp(v) {
    if (v === 0.5) return '\u00bd';
    if (v === -0.5) return '\u2212\u00bd';
    return (v < 0 ? '\u2212' : '') + Math.abs(v);
  }

  function buildControls() {
    if (S.mode === 'balance') {
      var eq = P.equationById(S.eqId);
      S.assigned = eq.terms.map(function (t, i) {
        return S.assigned[i] || { M: 0, L: 0, T: 0 };
      });
      S.assigned = S.assigned.slice(0, eq.terms.length);
      while (S.assigned.length < eq.terms.length) S.assigned.push({ M: 0, L: 0, T: 0 });
      if (G['terms-box']) {
        G['terms-box'].innerHTML = '';
        eq.terms.forEach(function (t, i) {
          var row = U.el('div', { 'class': 'control-group' });
          row.appendChild(U.el('div', { 'class': 'control-group-title' }, 'term: ' + t.label));
          var grid = U.el('div', { style: 'display:grid;grid-template-columns:repeat(3,1fr);gap:6px' });
          ['M', 'L', 'T'].forEach(function (k) {
            grid.appendChild(stepper(function (v) {
              if (v === undefined) return S.assigned[i][k];
              S.assigned[i][k] = v;
            }, k));
          });
          row.appendChild(grid);
          G['terms-box'].appendChild(row);
        });
      }
    } else {
      var d = P.derivationById(S.devId);
      S.exponents = d.vars.map(function (v, i) { return S.exponents[i] != null ? S.exponents[i] : 0; });
      S.exponents = S.exponents.slice(0, d.vars.length);
      while (S.exponents.length < d.vars.length) S.exponents.push(0);
      if (G['exp-box']) {
        G['exp-box'].innerHTML = '';
        var row2 = U.el('div', { 'class': 'control-group' });
        row2.appendChild(U.el('div', { 'class': 'control-group-title' }, 'exponent of each variable in ' + d.setup));
        var grid2 = U.el('div', { style: 'display:grid;grid-template-columns:repeat(' + Math.min(3, d.vars.length) + ',1fr);gap:6px' });
        d.vars.forEach(function (v, i) {
          grid2.appendChild(stepper(function (vv) {
            if (vv === undefined) return S.exponents[i];
            S.exponents[i] = vv;
          }, v.label, true));
        });
        row2.appendChild(grid2);
        G['exp-box'].appendChild(row2);
      }
    }
  }

  /* ---------------- checking ---------------- */
  function doCheck() {
    S.checked = true;
    var right = false;
    if (S.mode === 'balance') {
      var eq = P.equationById(S.eqId);
      var r = P.checkAssigned(eq, S.assigned);
      right = r.verdict === 'correct';
      var lines = r.perTerm.map(function (p) {
        return '<div class="kv"><div class="k">' + U.esc(p.label) + '</div><div class="v">' +
          '<span class="' + (p.match ? 'muted' : '') + '">you: ' + U.esc(P.describe(p.assigned)) + '</span> · ' +
          '<strong>true: ' + U.esc(P.describe(p.true)) + '</strong> ' +
          (p.match ? '<span class="badge badge-ok">match</span>' : '<span class="badge badge-plan">wrong</span>') +
          '</div></div>';
      }).join('');
      var badge = r.verdict === 'correct' ? 'badge-ok' : r.verdict === 'equation-inhomogeneous' ? 'badge-plan' : 'badge-info';
      var headline = r.verdict === 'correct' ? 'Homogeneous — and your dimensions are all correct.'
        : r.verdict === 'equation-inhomogeneous' ? 'Your dimensions are correct — but this equation itself is inhomogeneous.'
        : r.verdict === 'inhomogeneous-assignment' ? 'Your assigned dimensions do not even agree with each other.'
        : 'Your dimensions are internally consistent but not the true ones.';
      if (G['result-box']) {
        G['result-box'].innerHTML =
          '<p class="small" style="margin:0 0 10px"><span class="badge ' + badge + '">' + (r.homogeneous ? 'equation balances' : 'equation fails') + '</span> ' + headline + '</p>' +
          '<div class="kv-grid">' + lines + '</div>' +
          '<p class="small muted" style="margin:10px 0 0">' + U.esc(eq.note) + '</p>';
      }
    } else {
      var d = P.derivationById(S.devId);
      var sol = P.solveExponents(d.vars, d.target);
      right = sol.unique && S.exponents.every(function (e, i) { return Math.abs(e - sol.exponents[i]) < 1e-9; });
      if (G['result-box']) {
        var comp = sol.components.map(function (c) { return '<div class="kv"><div class="v" style="font-size:13px;font-family:ui-monospace,Consolas,monospace">' + U.esc(c) + '</div></div>'; }).join('');
        G['result-box'].innerHTML =
          '<p class="small" style="margin:0 0 10px"><span class="badge ' + (right ? 'badge-ok' : 'badge-plan') + '">' + (right ? 'Derivation correct' : 'Not the solution') + '</span> ' +
          'Solving the three component equations: ' + d.vars.map(function (v, i) { return 'e' + (i + 1) + ' = ' + fmtExp2(sol.unique ? sol.exponents[i] : NaN); }).join(', ') + '</p>' +
          '<div class="kv-grid">' + comp + '</div>' +
          '<p class="small" style="margin:10px 0 0"><strong>' + d.result + '</strong> — <span class="muted">' + U.esc(d.note) + '</span></p>';
      }
    }
    S.attempts++; if (right) S.correct++;
    if (G['m-score']) G['m-score'].textContent = S.correct + ' / ' + S.attempts;
    U.toast(right ? 'Correct.' : 'Study the breakdown and adjust.', right ? 'ok' : 'warn');
    draw();
  }
  function fmtExp2(v) {
    if (!isFinite(v)) return '?';
    if (Math.abs(v - 0.5) < 1e-9) return '\u00bd';
    if (Math.abs(v + 0.5) < 1e-9) return '\u2212\u00bd';
    return (v < 0 ? '\u2212' : '') + Math.abs(v);
  }

  /* ---------------- canvas ---------------- */
  function update() {
    if (G['sim-badge']) {
      G['sim-badge'].textContent = S.mode === 'balance'
        ? P.equationById(S.eqId).label + ' · assign every term'
        : P.derivationById(S.devId).setup;
    }
    draw();
  }

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#FFFFFF';
    rr(ctx, 8, 8, W - 16, H - 16, 14); ctx.fill();
    ctx.strokeStyle = LINE; ctx.lineWidth = 1.5; rr(ctx, 8, 8, W - 16, H - 16, 14); ctx.stroke();
    if (S.mode === 'balance') drawBalance(ctx, W, H);
    else drawDerive(ctx, W, H);
  }

  function drawBalance(ctx, W, H) {
    var eq = P.equationById(S.eqId);
    ctx.fillStyle = INK; ctx.font = '700 13px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('Candidate equation:  ' + eq.label, 26, 36);

    var n = eq.terms.length;
    var bw = Math.min(150, (W - 120) / n - 26), bh = 58;
    var gap = 46;
    var totalW = n * bw + (n - 1) * gap;
    var x0 = (W - totalW) / 2, y = H * 0.30;

    eq.terms.forEach(function (t, i) {
      var x = x0 + i * (bw + gap);
      var asg = S.assigned[i] || { M: 0, L: 0, T: 0 };
      /* box */
      ctx.fillStyle = '#F7FAFF'; ctx.strokeStyle = S.checked && !P.checkAssigned(eq, S.assigned).perTerm[i].match ? CORAL : INK;
      ctx.lineWidth = 1.8;
      rr(ctx, x, y, bw, bh, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; ctx.font = '700 19px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center';
      ctx.fillText(t.label, x + bw / 2, y + 26);
      /* your dimension */
      ctx.fillStyle = BLUE; ctx.font = '600 12.5px ui-monospace, Consolas, monospace';
      ctx.fillText(P.describe(asg), x + bw / 2, y + bh + 24);
      ctx.fillStyle = MUT; ctx.font = '600 10px Segoe UI, system-ui, sans-serif';
      ctx.fillText('your dimensions', x + bw / 2, y + bh + 40);
      /* true dimension after check */
      if (S.checked) {
        var pc = P.checkAssigned(eq, S.assigned).perTerm[i];
        ctx.fillStyle = pc.match ? '#1E9E7B' : CORAL;
        ctx.font = '700 13px ui-monospace, Consolas, monospace';
        ctx.fillText((pc.match ? '\u2713 ' : '\u2717 true: ') + P.describe(pc.true), x + bw / 2, y + bh + 66);
      }
      /* operator */
      if (i < n - 1) {
        ctx.fillStyle = INK; ctx.font = '700 22px ui-monospace, Consolas, monospace';
        ctx.fillText(i === 0 ? '=' : '+', x + bw + gap / 2, y + 36);
      }
    });

    /* verdict strip */
    if (S.checked) {
      var r = P.checkAssigned(eq, S.assigned);
      var msg = r.verdict === 'correct' ? 'HOMOGENEOUS \u2014 every term carries ' + P.describe(eq.terms[0].dim)
        : r.verdict === 'equation-inhomogeneous' ? 'INHOMOGENEOUS \u2014 the terms of this equation do not share one dimension'
        : r.verdict === 'inhomogeneous-assignment' ? 'Your assigned dimensions disagree across terms \u2014 re-derive them'
        : 'Your dimensions are self-consistent but not the true ones';
      ctx.fillStyle = r.verdict === 'correct' ? '#1E9E7B' : CORAL;
      ctx.font = '700 14px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(msg, W / 2, H - 44);
      ctx.fillStyle = MUT; ctx.font = '12px Segoe UI, system-ui, sans-serif';
      wrapText(ctx, eq.note, W / 2, H - 24, W - 80);
    } else {
      ctx.fillStyle = MUT; ctx.font = '600 12px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('set the M, L, T exponents of every term, then Check homogeneity', W / 2, H - 30);
    }
  }

  function drawDerive(ctx, W, H) {
    var d = P.derivationById(S.devId);
    ctx.fillStyle = INK; ctx.font = '700 13px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('Derive:  ' + d.label, 26, 36);

    /* setup with current exponents */
    ctx.textAlign = 'center';
    ctx.font = '700 26px ui-monospace, Consolas, monospace';
    var parts = [d.targetLabel + '  =  k'];
    d.vars.forEach(function (v, i) {
      var e = S.exponents[i] || 0;
      parts.push(v.sym + supText(e));
    });
    ctx.fillStyle = INK;
    ctx.fillText(parts.join(' \u00b7 '), W / 2, H * 0.26);
    ctx.font = '600 12px Segoe UI, system-ui, sans-serif';
    ctx.fillStyle = MUT;
    ctx.fillText('k is a dimensionless constant \u2014 assume T \u221d ' + d.vars.map(function (v) { return v.sym; }).join('\u00b7') + ' and solve', W / 2, H * 0.26 + 26);

    if (S.checked) {
      var sol = P.solveExponents(d.vars, d.target);
      /* component equations */
      ctx.font = '600 14px ui-monospace, Consolas, monospace';
      sol.components.forEach(function (c, i) {
        ctx.fillStyle = INK;
        ctx.fillText(c, W / 2, H * 0.48 + i * 26);
      });
      /* result */
      ctx.fillStyle = '#1E9E7B'; ctx.font = '700 24px ui-monospace, Consolas, monospace';
      ctx.fillText(d.result, W / 2, H * 0.48 + sol.components.length * 26 + 34);
      ctx.fillStyle = MUT; ctx.font = '12px Segoe UI, system-ui, sans-serif';
      wrapText(ctx, d.note, W / 2, H * 0.48 + sol.components.length * 26 + 58, W - 90);
    } else {
      ctx.fillStyle = MUT; ctx.font = '600 12px Segoe UI, system-ui, sans-serif';
      ctx.fillText('set the exponent of each variable, then Check derivation', W / 2, H - 30);
    }
  }

  function supText(n) {
    var SUPC = { '-': '\u207b', 0: '\u2070', 1: '\u00b9', 2: '\u00b2', 3: '\u00b3', 4: '\u2074', 5: '\u2075', 6: '\u2076', 7: '\u2077', 8: '\u2078', 9: '\u2079' };
    var neg = n < 0 ? SUPC['-'] : '';
    var s = String(Math.abs(n)).split('').map(function (c) { return SUPC[c] || c; }).join('');
    return neg + s;
  }
  function wrapText(ctx, text, cx, y, maxW) {
    var words = text.split(' ');
    var line = '', lines = [];
    words.forEach(function (w) {
      var t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; }
      else line = t;
    });
    if (line) lines.push(line);
    lines.forEach(function (l, i) { ctx.fillText(l, cx, y + i * 16); });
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
