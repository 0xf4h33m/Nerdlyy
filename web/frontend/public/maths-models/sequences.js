(function () {
  'use strict';

  var N = (window.NERDLYY = window.NERDLYY || {});
  N.maths = N.maths || {};

  function round(value, dp) {
    var f = Math.pow(10, dp == null ? 6 : dp);
    return Math.round(value * f) / f;
  }

  function count(n) {
    if (!Number.isInteger(n) || n < 1) throw new Error('The number of terms must be a positive integer.');
    return n;
  }

  function nthAP(a, d, n) {
    return round(a + (count(n) - 1) * d);
  }

  function apSum(a, d, n) {
    return round((n / 2) * (2 * a + (n - 1) * d));
  }

  function apTerms(a, d, n) {
    var terms = [];
    for (var i = 0; i < count(n); i += 1) terms.push(round(a + i * d));
    return { terms: terms, nth: nthAP(a, d, n), sum: apSum(a, d, n), commonDifference: d };
  }

  function nthGP(a, r, n) {
    return round(a * Math.pow(r, n - 1));
  }

  function gpSum(a, r, n) {
    if (Math.abs(r - 1) < 1e-12) return round(a * n);
    return round((a * (1 - Math.pow(r, n))) / (1 - r));
  }

  function gpTerms(a, r, n) {
    var terms = [];
    for (var i = 0; i < count(n); i += 1) terms.push(round(a * Math.pow(r, i)));
    return { terms: terms, nth: nthGP(a, r, n), sum: gpSum(a, r, n), commonRatio: r };
  }

  function infiniteSum(a, r) {
    var converges = Math.abs(r) < 1;
    return {
      converges: converges,
      sum: converges ? round(a / (1 - r)) : null,
      commonRatio: r,
      reason: converges ? 'The common ratio has absolute value below 1.' : 'The terms do not approach zero, so the series diverges.',
    };
  }

  function insertMeans(a, b, countMeans) {
    var m = Math.floor(countMeans);
    if (m < 1) throw new Error('The number of means must be at least 1.');
    var d = (b - a) / (m + 1);
    var means = [];
    for (var i = 1; i <= m; i += 1) means.push(round(a + i * d));
    return { commonDifference: round(d), means: means, sequence: [a].concat(means, [b]) };
  }

  function harmonicTerms(a, d, n) {
    var terms = [];
    for (var i = 0; i < count(n); i += 1) {
      var denominator = a + i * d;
      terms.push(Math.abs(denominator) < 1e-12 ? null : round(1 / denominator));
    }
    return { terms: terms, nth: Math.abs(a + (n - 1) * d) < 1e-12 ? null : round(1 / (a + (n - 1) * d)) };
  }

  function plotAP(a, d, n) {
    var data = apTerms(a, d, n);
    return {
      chart: 'line',
      points: data.terms.map(function (value, index) { return { x: index + 1, y: value }; }),
      sum: data.sum,
    };
  }

  function plotGP(a, r, n) {
    var data = gpTerms(a, r, n);
    return {
      chart: 'line',
      points: data.terms.map(function (value, index) { return { x: index + 1, y: value }; }),
      sum: data.sum,
    };
  }

  N.maths.sequences = {
    nthAP: nthAP,
    apSum: apSum,
    apTerms: apTerms,
    nthGP: nthGP,
    gpSum: gpSum,
    gpTerms: gpTerms,
    infiniteSum: infiniteSum,
    insertMeans: insertMeans,
    harmonicTerms: harmonicTerms,
    plotAP: plotAP,
    plotGP: plotGP,
    __params: {
      nthAP: ['a', 'd', 'n'],
      apSum: ['a', 'd', 'n'],
      apTerms: ['a', 'd', 'n'],
      nthGP: ['a', 'r', 'n'],
      gpSum: ['a', 'r', 'n'],
      gpTerms: ['a', 'r', 'n'],
      infiniteSum: ['a', 'r'],
      insertMeans: ['a', 'b', 'countMeans'],
      harmonicTerms: ['a', 'd', 'n'],
      plotAP: ['a', 'd', 'n'],
      plotGP: ['a', 'r', 'n'],
    },
  };
})();
