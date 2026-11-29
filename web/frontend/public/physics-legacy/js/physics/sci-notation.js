/* Nerdlyy — scientific notation physics (pure).
   Normalization, product/quotient/sum rules, order of magnitude, and a
   deterministic random problem generator for the trainer. No DOM. */
(function (N) {
  'use strict';

  /** Normalize any non-zero number to {mant, exp} with 1 <= |mant| < 10. Zero -> {0, 0}. */
  function toSci(v) {
    if (!isFinite(v)) return null;
    if (v === 0) return { mant: 0, exp: 0 };
    var neg = v < 0;
    var a = Math.abs(v);
    var exp = Math.floor(Math.log10(a));
    var mant = a / Math.pow(10, exp);
    // fix floating-point drift (e.g. mant = 10.000000000000002 or 0.9999999999)
    var guard = 0;
    while (mant >= 10 && guard++ < 4) { mant /= 10; exp++; }
    guard = 0;
    while (mant < 1 && guard++ < 4) { mant *= 10; exp--; }
    if (mant >= 10) { mant = 9.999999; } // paranoia
    return { mant: (neg ? -mant : mant), exp: exp };
  }

  function fromSci(mant, exp) {
    return mant * Math.pow(10, exp);
  }

  /** Product of two sci numbers, renormalized. */
  function mulSci(a, b) {
    return toSci(a.mant * b.mant * Math.pow(10, a.exp + b.exp));
  }

  /** Quotient of two sci numbers; returns null on division by zero. */
  function divSci(a, b) {
    if (b.mant === 0) return null;
    return toSci((a.mant / b.mant) * Math.pow(10, a.exp - b.exp));
  }

  /** Sum with exponent alignment (result renormalized). */
  function addSci(a, b) {
    var hi = a.exp >= b.exp ? a : b;
    var lo = a.exp >= b.exp ? b : a;
    var shift = hi.exp - lo.exp;
    var loMant = lo.mant / Math.pow(10, shift);
    return toSci((hi.mant + loMant) * Math.pow(10, hi.exp));
  }

  /** Order of magnitude with the 3 x 10^k boundary:
      if 3 x 10^k <= |v| < 3 x 10^(k+1)  then order = k+1, else k. */
  function orderOfMagnitude(v) {
    if (!isFinite(v) || v === 0) return null;
    var s = toSci(Math.abs(v));
    return s.mant >= 3 ? s.exp + 1 : s.exp;
  }

  /** How many orders of magnitude a is above b (can be negative), rounded. */
  function ordersApart(a, b) {
    if (a === 0 || b === 0) return null;
    return Math.round(Math.log10(Math.abs(a) / Math.abs(b)));
  }

  /* ---------- problem generator (deterministic with injected rng) ---------- */
  function defaultRng() { return Math.random(); }

  function randInt(rng, lo, hi) { return lo + Math.floor(rng() * (hi - lo + 1)); }

  /** A value like 4.5 x 10^-4 shown as the plain decimal string '0.00045'. */
  function plainString(mant, exp) {
    var v = fromSci(mant, exp);
    if (exp >= 0) {
      return v.toFixed(0);
    }
    var dec = String(mant).indexOf('.') < 0 ? 0 : String(mant).split('.')[1].replace(/0+$/, '').length;
    var dp = Math.min(14, -exp + dec);
    return v.toFixed(dp);
  }

  /** 'Convert to a x 10^n' problem: {kind, prompt, display, unit, answer:{mant,exp}} */
  function convertProblem(rng, unit) {
    rng = rng || defaultRng;
    var mant = Math.round((1 + rng() * 8.9) * 100) / 100; // 1.00 .. 9.99
    if (mant >= 10) mant = 9.99;
    var exp = randInt(rng, -8, 8);
    return {
      kind: 'convert',
      prompt: 'Express in the form a \u00d7 10\u207f (1 \u2264 a < 10)',
      display: plainString(mant, exp),
      unit: unit || 'm',
      a: { mant: mant, exp: exp },
      answer: { mant: mant, exp: exp },
      why: mant + ' \u00d7 10' + sup(exp) + ' ' + (unit || 'm') + ' \u2014 move the point ' + Math.abs(exp) + ' place' + (Math.abs(exp) === 1 ? '' : 's') + ' to the ' + (exp > 0 ? 'left' : 'right') + '.'
    };
  }

  function productProblem(rng) {
    rng = rng || defaultRng;
    var a = { mant: randInt(rng, 11, 99) / 10, exp: randInt(rng, -6, 7) };
    var b = { mant: randInt(rng, 11, 99) / 10, exp: randInt(rng, -6, 7) };
    var ans = mulSci(a, b);
    return {
      kind: 'product',
      prompt: 'Multiply, then renormalize',
      a: a, b: b,
      display: fmt(a) + ' \u00d7 ' + fmt(b),
      unit: '',
      answer: ans,
      why: 'mantissas ' + a.mant + ' \u00d7 ' + b.mant + ' = ' + (Math.round(a.mant * b.mant * 100) / 100) +
        ', exponents ' + a.exp + ' + ' + b.exp + ' = ' + (a.exp + b.exp) + ', then renormalize.'
    };
  }

  function quotientProblem(rng) {
    rng = rng || defaultRng;
    var a = { mant: randInt(rng, 11, 99) / 10, exp: randInt(rng, -4, 8) };
    var b = { mant: randInt(rng, 11, 99) / 10, exp: randInt(rng, -7, 4) };
    var ans = divSci(a, b);
    return {
      kind: 'quotient',
      prompt: 'Divide, then renormalize',
      a: a, b: b,
      display: fmt(a) + ' \u00f7 ' + fmt(b),
      unit: '',
      answer: ans,
      why: 'mantissas ' + a.mant + ' / ' + b.mant + ' = ' + (Math.round((a.mant / b.mant) * 100) / 100) +
        ', exponents ' + a.exp + ' \u2212 (' + b.exp + ') = ' + (a.exp - b.exp) + ', then renormalize.'
    };
  }

  function compareProblem(rng) {
    rng = rng || defaultRng;
    var a = { mant: randInt(rng, 11, 99) / 10, exp: randInt(rng, -9, 9) };
    var b = { mant: randInt(rng, 11, 99) / 10, exp: Math.max(-12, Math.min(12, a.exp + randInt(rng, -3, 3))) };
    var va = fromSci(a.mant, a.exp), vb = fromSci(b.mant, b.exp);
    return {
      kind: 'compare',
      prompt: 'How many orders of magnitude apart? (round)',
      a: a, b: b,
      display: fmt(a) + '   vs   ' + fmt(b),
      unit: ' orders',
      answer: { value: ordersApart(va, vb) },
      bigIs: va > vb ? 'first' : 'second',
      why: 'divide: ' + fmt(a) + ' / ' + fmt(b) + ' \u2248 ' + (Math.round((va / vb) * 100) / 100) +
        ', and log\u2081\u2080 of that is about ' + ordersApart(va, vb) + '.'
    };
  }

  /* ---------- formatting helpers ---------- */
  var SUPC = { '-': '\u207b', 0: '\u2070', 1: '\u00b9', 2: '\u00b2', 3: '\u00b3', 4: '\u2074', 5: '\u2075', 6: '\u2076', 7: '\u2077', 8: '\u2078', 9: '\u2079' };
  function sup(n) {
    var neg = n < 0 ? SUPC['-'] : '';
    return neg + String(Math.abs(n)).split('').map(function (c) { return SUPC[c]; }).join('');
  }
  function fmt(s) {
    var m = Math.round(s.mant * 100) / 100;
    return m + '\u00d710' + sup(s.exp);
  }

  N.physics = N.physics || {};
  N.physics.sci = {
    toSci: toSci, fromSci: fromSci,
    mulSci: mulSci, divSci: divSci, addSci: addSci,
    orderOfMagnitude: orderOfMagnitude, ordersApart: ordersApart,
    convertProblem: convertProblem, productProblem: productProblem,
    quotientProblem: quotientProblem, compareProblem: compareProblem,
    plainString: plainString, sup: sup
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
