/* Nerdlyy — uncertainty propagation physics (pure).
   Absolute / fractional / percentage uncertainty and the four propagation
   rules (sum, difference, product, quotient, power) with reporting rounding.
   No DOM, no canvas. */
(function (N) {
  'use strict';

  var EPS = 1e-12;

  /* ---------- conversions ---------- */
  /** Percentage uncertainty of x ± dx. Infinity when x = 0 (undefined %). */
  function pctU(x, dx) {
    if (Math.abs(x) < EPS) return Infinity;
    return Math.abs(dx / x) * 100;
  }
  /** Absolute uncertainty from a percentage. */
  function absU(x, pct) {
    return Math.abs(x) * pct / 100;
  }

  /* ---------- decimal-safe rounding ----------
     toFixed on raw binary floats misrounds (28.35 -> "28.3"); stabilise first. */
  function roundTo(v, dp) {
    if (!isFinite(v)) return v;
    var m = Math.pow(10, dp);
    var scaled = Number((v * m).toFixed(6));
    var r = Math.round(scaled);
    return r / m;
  }

  /** Round an uncertainty for reporting: 1 significant figure, but keep a
      second when the first is 1 (so 1.08 -> 1.1, 0.36 -> 0.4, 2.9 -> 3). */
  function roundDelta(d) {
    if (!isFinite(d) || d <= 0) return d;
    var e = Math.floor(Math.log10(d));
    var first = Math.floor(d / Math.pow(10, e));
    var sf = (first === 1) ? 2 : 1;
    return roundTo(d, sf - 1 - e);
  }

  /** Report value ± delta: delta to reporting s.f., value to the same decimal
      place as the rounded delta. Returns strings that keep trailing zeros. */
  function report(value, delta) {
    var d = roundDelta(delta);
    var dp = decimalsOf(d);
    return { value: roundTo(value, dp), delta: d, decimals: dp };
  }
  function decimalsOf(v) {
    var s = String(Number(v.toFixed(10)));
    var i = s.indexOf('.');
    return i < 0 ? 0 : Math.min(10, s.length - i - 1);
  }

  /* ---------- propagation ----------
     Each op returns { value, delta, pct, rule, valid, note, steps:[strings] } */
  function propagate(op, A, B, k) {
    switch (op) {
      case 'add': return additive(A, B, 1);
      case 'sub': return additive(A, B, -1);
      case 'mul': return multiplicative(A, B);
      case 'div': return quotient(A, B);
      case 'pow': return power(A, k);
      default: return invalid('unknown operation');
    }
  }

  function additive(A, B, sign) {
    var v = A.v + sign * B.v;
    var d = Math.abs(A.d) + Math.abs(B.d);
    return {
      op: sign > 0 ? 'add' : 'sub', value: v, delta: d, pct: pctU(v, d), valid: true,
      rule: sign > 0
        ? 'Sums: absolute uncertainties add — Δ(A + B) = ΔA + ΔB'
        : 'Differences: absolute uncertainties still add — Δ(A − B) = ΔA + ΔB (never subtract)',
      steps: [
        'nominal: ' + fmt(A.v) + (sign > 0 ? ' + ' : ' − ') + fmt(B.v) + ' = ' + fmt(v),
        'absolute: Δ = ' + fmt(Math.abs(A.d)) + ' + ' + fmt(Math.abs(B.d)) + ' = ' + fmt(d),
        'percentage: ' + fmtPct(pctU(v, d))
      ]
    };
  }

  function multiplicative(A, B) {
    var v = A.v * B.v;
    /* Δ(AB) = |B|ΔA + |A|ΔB — identical to |AB|(%A + %B) but zero-safe */
    var d = Math.abs(B.v) * Math.abs(A.d) + Math.abs(A.v) * Math.abs(B.d);
    var pa = pctU(A.v, A.d), pb = pctU(B.v, B.d);
    return {
      op: 'mul', value: v, delta: d, pct: pctU(v, d), valid: true,
      rule: 'Products: percentage uncertainties add — %U(A×B) = %U(A) + %U(B)',
      steps: [
        'nominal: ' + fmt(A.v) + ' × ' + fmt(B.v) + ' = ' + fmt(v),
        '%U(A) = ' + fmt(Math.abs(A.d)) + ' / ' + fmt(Math.abs(A.v)) + ' × 100 = ' + fmtPct(pa),
        '%U(B) = ' + fmt(Math.abs(B.d)) + ' / ' + fmt(Math.abs(B.v)) + ' × 100 = ' + fmtPct(pb),
        '%U(product) = ' + fmtPct(pa) + ' + ' + fmtPct(pb) + ' = ' + fmtPct(pa + pb),
        'absolute: Δ = ' + fmt(Math.abs(v)) + ' × ' + fmtPct(pa + pb) + ' / 100 = ' + fmt(d)
      ].concat(Math.abs(A.v) < EPS || Math.abs(B.v) < EPS ? ['(a nominal value is zero, so its percentage uncertainty is undefined — the absolute rule was used)'] : [])
    };
  }

  function quotient(A, B) {
    if (Math.abs(B.v) < EPS) return invalid('cannot divide by zero — B must be non-zero');
    var v = A.v / B.v;
    var d = Math.abs(A.d) / Math.abs(B.v) + Math.abs(v) * Math.abs(B.d) / Math.abs(B.v);
    var pa = pctU(A.v, A.d), pb = pctU(B.v, B.d);
    return {
      op: 'div', value: v, delta: d, pct: pctU(v, d), valid: true,
      rule: 'Quotients: percentage uncertainties add — %U(A/B) = %U(A) + %U(B)',
      steps: [
        'nominal: ' + fmt(A.v) + ' ÷ ' + fmt(B.v) + ' = ' + fmt(v),
        '%U(A) = ' + fmtPct(pa) + ' , %U(B) = ' + fmtPct(pb),
        '%U(quotient) = ' + fmtPct(pa) + ' + ' + fmtPct(pb) + ' = ' + fmtPct(pa + pb),
        'absolute: Δ = |' + fmt(v) + '| × ' + fmtPct(pa + pb) + ' / 100 = ' + fmt(d)
      ]
    };
  }

  function power(A, k) {
    if (Math.abs(A.v) < EPS) {
      return {
        op: 'pow', value: Math.pow(A.v, k), delta: k === 1 ? Math.abs(A.d) : 0, pct: 0, valid: true,
        rule: 'Powers: %U(Aⁿ) = |n| × %U(A)',
        steps: ['nominal value is zero, so the percentage uncertainty is undefined; the absolute uncertainty is taken as ' + (k === 1 ? 'ΔA' : '0')]
      };
    }
    var v = Math.pow(A.v, k);
    var p = Math.abs(k) * pctU(A.v, A.d);
    var d = Math.abs(v) * p / 100;
    return {
      op: 'pow', value: v, delta: d, pct: p, valid: true,
      rule: 'Powers: %U(Aⁿ) = |n| × %U(A) — so squaring doubles the percentage uncertainty',
      steps: [
        'nominal: ' + fmt(A.v) + '^' + fmt(k) + ' = ' + fmt(v),
        '%U(A) = ' + fmtPct(pctU(A.v, A.d)),
        '%U(A^' + fmt(k) + ') = |' + fmt(k) + '| × ' + fmtPct(pctU(A.v, A.d)) + ' = ' + fmtPct(p),
        'absolute: Δ = |' + fmt(v) + '| × ' + fmtPct(p) + ' / 100 = ' + fmt(d)
      ]
    };
  }

  function invalid(note) {
    return { op: 'invalid', value: NaN, delta: NaN, pct: NaN, valid: false, rule: '—', steps: [], note: note };
  }

  /* ---------- formatting helpers (strings for steps) ---------- */
  function fmt(v) {
    if (!isFinite(v)) return '—';
    var a = Math.abs(v);
    if (a !== 0 && (a < 0.001 || a >= 1e6)) return v.toExponential(3).replace('e', 'e');
    return String(Math.round(v * 1e6) / 1e6);
  }
  function fmtPct(p) {
    return isFinite(p) ? (Math.round(p * 100) / 100) + '%' : 'undefined';
  }

  N.physics = N.physics || {};
  N.physics.uncertainty = {
    pctU: pctU, absU: absU,
    roundTo: roundTo, roundDelta: roundDelta, report: report, decimalsOf: decimalsOf,
    propagate: propagate
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
