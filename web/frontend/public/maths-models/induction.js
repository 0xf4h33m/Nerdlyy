(function () {
  'use strict';

  var N = (window.NERDLYY = window.NERDLYY || {});
  N.maths = N.maths || {};

  function round(value, dp) {
    var f = Math.pow(10, dp == null ? 6 : dp);
    return Math.round(value * f) / f;
  }

  function count(n) {
    if (!Number.isInteger(n) || n < 1) throw new Error('n must be a positive integer.');
    return n;
  }

  function kindOf(kind) {
    var key = String(kind || 'linear').toLowerCase();
    if (key === 'squares' || key === 'square' || key === 'sumsquares') return 'squares';
    if (key === 'cubes' || key === 'cube' || key === 'sumcubes') return 'cubes';
    if (key === 'odd' || key === 'odds' || key === 'sumodd') return 'odd';
    if (key === 'linear' || key === 'natural' || key === 'sumfirst') return 'linear';
    throw new Error('Choose linear, squares, cubes or odd.');
  }

  function sumFirst(n) {
    return round((count(n) * (n + 1)) / 2);
  }

  function sumSquares(n) {
    return round((n * (n + 1) * (2 * n + 1)) / 6);
  }

  function sumCubes(n) {
    var s = sumFirst(n);
    return round(s * s);
  }

  function sumOdd(n) {
    return count(n) * count(n);
  }

  function lhs(kind, k) {
    var key = kindOf(kind);
    var total = 0;
    for (var i = 1; i <= k; i += 1) {
      if (key === 'linear') total += i;
      else if (key === 'squares') total += i * i;
      else if (key === 'cubes') total += i * i * i;
      else total += 2 * i - 1;
    }
    return round(total);
  }

  function rhs(kind, k) {
    var key = kindOf(kind);
    if (key === 'linear') return sumFirst(k);
    if (key === 'squares') return sumSquares(k);
    if (key === 'cubes') return sumCubes(k);
    return sumOdd(k);
  }

  function formula(kind) {
    var key = kindOf(kind);
    if (key === 'linear') return '1 + 2 + ... + n = n(n + 1)/2';
    if (key === 'squares') return '1^2 + 2^2 + ... + n^2 = n(n + 1)(2n + 1)/6';
    if (key === 'cubes') return '1^3 + 2^3 + ... + n^3 = [n(n + 1)/2]^2';
    return '1 + 3 + 5 + ... + (2n - 1) = n^2';
  }

  function step(kind, k) {
    var key = kindOf(kind);
    var nextLhs = lhs(key, k + 1) - lhs(key, k);
    var nextRhs = rhs(key, k + 1) - rhs(key, k);
    return {
      k: k,
      addedTerm: key === 'linear' ? k + 1 : key === 'squares' ? (k + 1) * (k + 1) : key === 'cubes' ? Math.pow(k + 1, 3) : 2 * (k + 1) - 1,
      lhsIncrease: round(nextLhs),
      rhsIncrease: round(nextRhs),
      stepValid: Math.abs(nextLhs - nextRhs) < 1e-9,
    };
  }

  function verify(kind, n) {
    var key = kindOf(kind);
    var rows = [];
    var valid = true;
    for (var k = 1; k <= count(n); k += 1) {
      var left = lhs(key, k);
      var right = rhs(key, k);
      var ok = Math.abs(left - right) < 1e-9;
      if (!ok) valid = false;
      rows.push({ n: k, lhs: left, rhs: right, ok: ok });
    }
    return { kind: key, formula: formula(key), rows: rows, valid: valid };
  }

  N.maths.induction = {
    sumFirst: sumFirst,
    sumSquares: sumSquares,
    sumCubes: sumCubes,
    sumOdd: sumOdd,
    formula: formula,
    step: step,
    verify: verify,
    __params: {
      sumFirst: ['n'],
      sumSquares: ['n'],
      sumCubes: ['n'],
      sumOdd: ['n'],
      formula: ['kind'],
      step: ['kind', 'k'],
      verify: ['kind', 'n'],
    },
  };
})();
