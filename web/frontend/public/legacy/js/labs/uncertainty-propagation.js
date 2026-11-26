/* Nerdlyy — Uncertainty Propagation Workbench UI: two measured quantities
   (value ± Δ) fed through +, −, ×, ÷ and powers, with the rule used shown
   at every step and interval bars drawn to scale. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.uncertainty, K = N.labkit;
  var LAB = 'uncertainty-propagation';

  var INK = '#172747', MUT = '#3E4F6D', CORAL = '#FF6B50', BLUE = '#5B8DEF', LINE = '#E7E1D5';

  var S = { av: 4.5, ad: 0.1, bv: 6.3, bd: 0.1, op: 'mul', k: 2, unit: 'cm' };
  var G = {};

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'av', 'ad', 'bv', 'bd', 'unit', 'op', 'k',
     'm-value', 'm-delta', 'm-pct', 'm-report', 'steps-box', 'rule-line',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    function num(id, key) {
      var el = document.getElementById(id);
      if (!el) return;
      function h() {
        var v = parseFloat(el.value);
        if (isFinite(v)) { S[key] = v; el.classList.remove('err'); } else el.classList.add('err');
        update();
      }
      el.addEventListener('input', h);
    }
    num('av', 'av'); num('ad', 'ad'); num('bv', 'bv'); num('bd', 'bd');
    if (G['unit']) G['unit'].addEventListener('input', function () { S.unit = G['unit'].value || 'u'; update(); });
    if (G['op']) G['op'].addEventListener('change', function () { S.op = G['op'].value; update(); });
    K.bindSlider('k', function (v) { S.k = v; update(); }, function (v) { return v.toFixed(0); });

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: 1.1, unit: 'cm²', digits: 1,
          note: 'A = 4.5 × 6.3 = 28.35 cm². %U(A) = 2.22%, %U(W) = 1.59%, so %U = 3.81% and ΔA = 28.35 × 0.0381 = 1.08 cm², reported as 1.1 cm² — leaving A = 28.4 ± 1.1 cm².'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Uncertainty propagation — check your understanding',
        questions: [
          {
            q: 'Two resistors R₁ = 100 ± 1 Ω and R₂ = 50 ± 1 Ω are connected in series. The total resistance is',
            options: ['150 ± 2 Ω', '150 ± 1 Ω', '150 ± 0.5 Ω', '150 ± 1.41 Ω'],
            answer: 0,
            explain: 'Series is a sum, so the absolute uncertainties add: ΔR = 1 + 1 = 2 Ω. Averaging or root-sum-squaring is for independent random errors in statistics, not for propagated reading uncertainties.'
          },
          {
            q: 'A time is measured as T = 2.0 ± 0.1 s. The percentage uncertainty of T² is',
            options: ['5%', '10%', '2.5%', '0.25%'],
            answer: 1,
            explain: '%U(T) = 0.1/2.0 × 100 = 5%. The power rule multiplies it by the exponent: %U(T²) = 2 × 5% = 10%.'
          },
          {
            q: 'Which chain correctly propagates the uncertainty of P = V²/R?',
            options: ['%U(P) = %U(V) + %U(R)', '%U(P) = 2 %U(V) + %U(R)', '%U(P) = 2 %U(V) × %U(R)', '%U(P) = %U(V)² + %U(R)'],
            answer: 1,
            explain: 'Squaring doubles V\u2019s percentage uncertainty, and dividing by R adds R\u2019s: %U(P) = 2%U(V) + %U(R). Powers multiply, products and quotients add.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('resize', draw);
    update();
  });

  /* ---------------- compute + readouts ---------------- */
  function unitFor(op, u) {
    if (op === 'mul') return u + '\u00b2';
    if (op === 'pow') return u + (S.k === 1 ? '' : '^' + S.k);
    return u;
  }

  function update() {
    var A = { v: S.av, d: Math.abs(S.ad) }, B = { v: S.bv, d: Math.abs(S.bd) };
    var r = P.propagate(S.op, A, B, S.k);
    var un = unitFor(S.op, S.unit);

    if (G['m-value']) G['m-value'].innerHTML = r.valid ? r.value.toFixed(3).replace(/\.?0+$/, '') + ' <span class="unit">' + un + '</span>' : '—';
    if (G['m-delta']) G['m-delta'].innerHTML = r.valid ? '\u03b4 = ' + r.delta.toFixed(4).replace(/\.?0+$/, '') + ' <span class="unit">' + un + '</span>' : '—';
    if (G['m-pct']) G['m-pct'].innerHTML = r.valid && isFinite(r.pct) ? r.pct.toFixed(2) + ' <span class="unit">%</span>' : 'undefined';

    if (G['rule-line']) {
      G['rule-line'].innerHTML = r.valid
        ? '<span class="badge badge-info">Rule</span> <span class="small">' + r.rule + '</span>'
        : '<span class="badge badge-plan">Invalid</span> <span class="small">' + (r.note || 'check inputs') + '</span>';
    }

    if (G['m-report']) {
      if (!r.valid) G['m-report'].textContent = '—';
      else {
        var rep = P.report(r.value, r.delta);
        G['m-report'].innerHTML = '<strong>' + rep.value.toFixed(rep.decimals) + ' \u00b1 ' + rep.delta.toFixed(rep.decimals) + ' ' + un + '</strong>';
      }
    }

    if (G['steps-box']) {
      if (!r.valid) {
        G['steps-box'].innerHTML = '<p class="small muted" style="margin:0">' + (r.note || 'invalid input') + '</p>';
      } else {
        var rep = P.report(r.value, r.delta);
        var lines = r.steps.map(function (s) { return '<div class="kv"><div class="v" style="font-size:13px">' + s + '</div></div>'; });
        lines.push('<div class="kv hl"><div class="v" style="font-size:13px">report as <strong>' +
          rep.value.toFixed(rep.decimals) + ' \u00b1 ' + rep.delta.toFixed(rep.decimals) + ' ' + un + '</strong>' +
          ' (\u03b4 to 1 significant figure — 2 when it starts with 1 — then the value to the same decimal place)</div></div>');
        G['steps-box'].innerHTML = lines.join('');
      }
    }

    if (G['sim-badge']) {
      var rep2 = r.valid ? P.report(r.value, r.delta) : null;
      G['sim-badge'].innerHTML = r.valid
        ? 'result ' + rep2.value.toFixed(rep2.decimals) + ' \u00b1 ' + rep2.delta.toFixed(rep2.decimals) + ' ' + un +
          (isFinite(r.pct) ? ' \u00b7 ' + r.pct.toFixed(2) + '%' : '')
        : 'invalid operation';
    }
    draw(r);
  }

  /* ---------------- canvas: interval bars ---------------- */
  function draw(r) {
    var cv = G['sim-canvas'];
    if (!cv) return;
    if (!r) r = P.propagate(S.op, { v: S.av, d: Math.abs(S.ad) }, { v: S.bv, d: Math.abs(S.bd) }, S.k);
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#FFFFFF';
    rr(ctx, 8, 8, W - 16, H - 16, 14); ctx.fill();
    ctx.strokeStyle = LINE; ctx.lineWidth = 1.5; rr(ctx, 8, 8, W - 16, H - 16, 14); ctx.stroke();

    ctx.fillStyle = INK; ctx.font = '700 13px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('Measured intervals — inputs and result on one axis', 26, 36);

    if (!r.valid) {
      ctx.fillStyle = CORAL; ctx.font = '600 13px Segoe UI, system-ui, sans-serif';
      ctx.fillText(r.note || 'invalid input', 26, H / 2);
      return;
    }

    var rows = [
      { label: 'A = ' + S.av + ' \u00b1 ' + Math.abs(S.ad) + ' ' + S.unit, v: S.av, d: Math.abs(S.ad), color: BLUE, pct: P.pctU(S.av, Math.abs(S.ad)) },
      { label: 'B = ' + S.bv + ' \u00b1 ' + Math.abs(S.bd) + ' ' + S.unit, v: S.bv, d: Math.abs(S.bd), color: INK, pct: P.pctU(S.bv, Math.abs(S.bd)) }
    ];
    rows.push({
      label: 'result = ' + r.value.toFixed(3).replace(/\.?0+$/, '') + ' \u00b1 ' + r.delta.toFixed(3).replace(/\.?0+$/, '') + ' ' + unitFor(S.op, S.unit),
      v: r.value, d: r.delta, color: CORAL, pct: r.pct, hl: true
    });

    var lo = Infinity, hi = -Infinity;
    rows.forEach(function (row) {
      if (!isFinite(row.v)) return;
      lo = Math.min(lo, row.v - row.d); hi = Math.max(hi, row.v + row.d);
    });
    if (!isFinite(lo)) { lo = 0; hi = 1; }
    if (hi - lo < 1e-9) { hi = lo + 1; }
    var pad = (hi - lo) * 0.12;
    lo -= pad; hi += pad;
    var L = 150, R = W - 130;
    function X(v) { return L + (v - lo) / (hi - lo) * (R - L); }

    var ys = [96, 176, 262];
    rows.forEach(function (row, i) {
      if (!isFinite(row.v)) return;
      var y = ys[i];
      var x1 = X(row.v - row.d), x2 = X(row.v + row.d), xv = X(row.v);
      /* band */
      ctx.fillStyle = row.hl ? 'rgba(255, 107, 80, .14)' : 'rgba(23, 39, 71, .07)';
      ctx.fillRect(x1, y - 9, x2 - x1, 18);
      /* bar */
      ctx.strokeStyle = row.color; ctx.lineWidth = row.hl ? 3.4 : 2.6;
      ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(x1, y - 8); ctx.lineTo(x1, y + 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x2, y - 8); ctx.lineTo(x2, y + 8); ctx.stroke();
      /* centre */
      ctx.fillStyle = row.color;
      ctx.beginPath(); ctx.arc(xv, y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.6; ctx.stroke();
      /* labels */
      ctx.fillStyle = INK; ctx.font = '600 12px ui-monospace, Consolas, monospace'; ctx.textAlign = 'right';
      ctx.fillText(row.label, L - 14, y + 4);
      ctx.fillStyle = MUT; ctx.font = '10.5px ui-monospace, Consolas, monospace'; ctx.textAlign = 'left';
      ctx.fillText(isFinite(row.pct) ? '%U = ' + row.pct.toFixed(2) + '%' : '%U undefined', R + 12, y + 4);
    });

    /* axis */
    var ay = 336;
    ctx.strokeStyle = '#C6CEDC'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(L, ay); ctx.lineTo(R, ay); ctx.stroke();
    ctx.fillStyle = MUT; ctx.font = '10px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center';
    var step = niceStep((hi - lo) / 5);
    for (var t = Math.ceil(lo / step) * step; t <= hi; t += step) {
      var x = X(t);
      ctx.strokeStyle = 'rgba(23,39,71,.25)';
      ctx.beginPath(); ctx.moveTo(x, ay - 4); ctx.lineTo(x, ay + 4); ctx.stroke();
      var lbl = Math.abs(step) < 1 ? t.toFixed(2) : t.toFixed(step < 10 ? 1 : 0);
      ctx.fillText(lbl, x, ay + 18);
    }
    ctx.fillStyle = MUT; ctx.font = '600 11px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(S.unit + ' (same axis for inputs and result)', L, ay + 38);
  }

  function niceStep(raw) {
    var mag = Math.pow(10, Math.floor(Math.log10(raw)));
    var n = raw / mag;
    return (n >= 5 ? 5 : n >= 2 ? 2 : 1) * mag;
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
