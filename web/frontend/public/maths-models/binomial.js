(function () {
  'use strict';

  var N = (window.NERDLYY = window.NERDLYY || {});
  N.maths = N.maths || {};

  function round(value, dp) {
    var f = Math.pow(10, dp == null ? 6 : dp);
    return Math.round(value * f) / f;
  }

  function whole(value, name, min) {
    if (!Number.isInteger(value) || value < (min == null ? 0 : min)) {
      throw new Error((name || 'The value') + ' must be an integer of at least ' + (min == null ? 0 : min) + '.');
    }
    return value;
  }

  function factorial(n) {
    whole(n, 'n', 0);
    var out = 1;
    for (var i = 2; i <= n; i += 1) out *= i;
    return out;
  }

  function coefficient(n, k) {
    whole(n, 'n', 0);
    whole(k, 'k', 0);
    if (k > n) throw new Error('k cannot exceed n.');
    return Math.round(factorial(n) / (factorial(k) * factorial(n - k)));
  }

  function term(n, k) {
    whole(n, 'n', 0);
    whole(k, 'k', 0);
    if (k > n) throw new Error('k cannot exceed n.');
    var powerA = n - k;
    var powerB = k;
    var pieces = [];
    if (powerA > 0) pieces.push('a' + (powerA === 1 ? '' : '^' + powerA));
    if (powerB > 0) pieces.push('b' + (powerB === 1 ? '' : '^' + powerB));
    return {
      k: k,
      coefficient: coefficient(n, k),
      term: coefficient(n, k) + (pieces.length ? ' ' + pieces.join(' ') : ''),
      powers: { a: powerA, b: powerB },
    };
  }

  function expand(n) {
    whole(n, 'n', 0);
    var terms = [];
    for (var k = 0; k <= n; k += 1) terms.push(term(n, k));
    return {
      n: n,
      terms: terms,
      expression: terms.map(function (item) { return item.term; }).join(' + '),
      coefficients: terms.map(function (item) { return item.coefficient; }),
      chart: 'bars',
      bars: terms.map(function (item) { return { label: String(item.k), value: item.coefficient }; }),
    };
  }

  function evaluate(a, b, n) {
    whole(n, 'n', 0);
    var total = 0;
    for (var k = 0; k <= n; k += 1) {
      total += coefficient(n, k) * Math.pow(a, n - k) * Math.pow(b, k);
    }
    return round(total);
  }

  function generalTerm(n, k, a, b) {
    var item = term(n, k);
    var value = item.coefficient * Math.pow(a, n - k) * Math.pow(b, k);
    return {
      k: k,
      coefficient: item.coefficient,
      symbolic: item.term,
      value: round(value),
    };
  }

  function pascal(n) {
    whole(n, 'n', 0);
    if (n > 25) throw new Error('Keep n to 25 or fewer for Pascal\'s triangle.');
    var rows = [];
    for (var i = 0; i <= n; i += 1) {
      var row = [];
      for (var j = 0; j <= i; j += 1) row.push(coefficient(i, j));
      rows.push(row);
    }
    return rows;
  }

  function middleTerm(n) {
    whole(n, 'n', 0);
    if (n % 2 === 0) {
      return { count: 1, terms: [term(n, n / 2)] };
    }
    return { count: 2, terms: [term(n, (n - 1) / 2), term(n, (n + 1) / 2)] };
  }

  function termCount(n) {
    whole(n, 'n', 0);
    return n + 1;
  }

  function binomialProbability(n, k, p) {
    if (p < 0 || p > 1) throw new Error('p must lie between 0 and 1.');
    return {
      combinations: coefficient(n, k),
      probability: round(coefficient(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k)),
    };
  }

  N.maths.binomial = {
    factorial: factorial,
    coefficient: coefficient,
    term: term,
    expand: expand,
    evaluate: evaluate,
    generalTerm: generalTerm,
    pascal: pascal,
    middleTerm: middleTerm,
    termCount: termCount,
    binomialProbability: binomialProbability,
    __params: {
      factorial: ['n'],
      coefficient: ['n', 'k'],
      term: ['n', 'k'],
      expand: ['n'],
      evaluate: ['a', 'b', 'n'],
      generalTerm: ['n', 'k', 'a', 'b'],
      pascal: ['n'],
      middleTerm: ['n'],
      termCount: ['n'],
      binomialProbability: ['n', 'k', 'p'],
    },
  };
})();
