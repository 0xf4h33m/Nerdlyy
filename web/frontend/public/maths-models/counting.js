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
    if (n > 170) throw new Error('170! is the largest factorial this engine will compute.');
    var out = 1;
    for (var i = 2; i <= n; i += 1) out *= i;
    return out;
  }

  function permutations(n, r) {
    whole(n, 'n', 0);
    whole(r, 'r', 0);
    if (r > n) throw new Error('r cannot exceed n.');
    var out = 1;
    for (var i = 0; i < r; i += 1) out *= n - i;
    return out;
  }

  function combinations(n, r) {
    whole(n, 'n', 0);
    whole(r, 'r', 0);
    if (r > n) throw new Error('r cannot exceed n.');
    var k = Math.min(r, n - r);
    var out = 1;
    for (var i = 1; i <= k; i += 1) out = (out * (n - k + i)) / i;
    return Math.round(out);
  }

  function circular(n) {
    whole(n, 'n', 1);
    return factorial(n - 1);
  }

  function withRepetition(n, r) {
    whole(n, 'n', 0);
    whole(r, 'r', 0);
    return Math.pow(n, r);
  }

  function arrangements(word) {
    var text = String(word == null ? '' : word).replace(/\s+/g, '').toUpperCase();
    if (!text) throw new Error('Enter a word to arrange.');
    var counts = {};
    for (var i = 0; i < text.length; i += 1) counts[text[i]] = (counts[text[i]] || 0) + 1;
    var total = factorial(text.length);
    Object.keys(counts).forEach(function (letter) { total /= factorial(counts[letter]); });
    return {
      word: text,
      letters: text.length,
      repeated: Object.keys(counts).filter(function (letter) { return counts[letter] > 1; }).map(function (letter) {
        return { letter: letter, count: counts[letter] };
      }),
      arrangements: Math.round(total),
    };
  }

  function probability(favourable, total) {
    if (!(total > 0)) throw new Error('The total number of outcomes must be positive.');
    if (favourable < 0 || favourable > total) throw new Error('Favourable outcomes must lie between 0 and the total.');
    return {
      favourable: favourable,
      total: total,
      probability: round(favourable / total),
      percent: round((favourable / total) * 100, 4),
      complement: round(1 - favourable / total),
    };
  }

  function probabilityUnion(pA, pB, pBoth) {
    [pA, pB, pBoth].forEach(function (p) {
      if (p < 0 || p > 1) throw new Error('Probabilities must lie between 0 and 1.');
    });
    return {
      union: round(pA + pB - pBoth),
      intersection: pBoth,
      onlyA: round(pA - pBoth),
      onlyB: round(pB - pBoth),
      neither: round(1 - (pA + pB - pBoth)),
    };
  }

  function probabilityComplement(p) {
    if (p < 0 || p > 1) throw new Error('The probability must lie between 0 and 1.');
    return { p: p, complement: round(1 - p) };
  }

  function diceDistribution(dice, sides) {
    whole(dice, 'dice', 1);
    whole(sides, 'sides', 2);
    if (dice > 6) throw new Error('Keep the number of dice to 6 or fewer.');
    var counts = {};
    var total = Math.pow(sides, dice);
    function walk(remaining, sum) {
      if (remaining === 0) {
        counts[sum] = (counts[sum] || 0) + 1;
        return;
      }
      for (var face = 1; face <= sides; face += 1) walk(remaining - 1, sum + face);
    }
    walk(dice, 0);
    var bars = Object.keys(counts).map(Number).sort(function (a, b) { return a - b; }).map(function (sum) {
      return { label: String(sum), value: counts[sum], probability: round(counts[sum] / total) };
    });
    return {
      dice: dice,
      sides: sides,
      total: total,
      chart: 'bars',
      bars: bars,
      points: bars.map(function (bar) { return { x: Number(bar.label), y: bar.value }; }),
    };
  }

  function binomialProbability(n, k, p) {
    if (p < 0 || p > 1) throw new Error('p must lie between 0 and 1.');
    var c = combinations(n, k);
    return {
      combinations: c,
      probability: round(c * Math.pow(p, k) * Math.pow(1 - p, n - k)),
    };
  }

  N.maths.counting = {
    factorial: factorial,
    permutations: permutations,
    combinations: combinations,
    circular: circular,
    withRepetition: withRepetition,
    arrangements: arrangements,
    probability: probability,
    probabilityUnion: probabilityUnion,
    probabilityComplement: probabilityComplement,
    diceDistribution: diceDistribution,
    binomialProbability: binomialProbability,
    __params: {
      factorial: ['n'],
      permutations: ['n', 'r'],
      combinations: ['n', 'r'],
      circular: ['n'],
      withRepetition: ['n', 'r'],
      arrangements: ['word'],
      probability: ['favourable', 'total'],
      probabilityUnion: ['pA', 'pB', 'pBoth'],
      probabilityComplement: ['p'],
      diceDistribution: ['dice', 'sides'],
      binomialProbability: ['n', 'k', 'p'],
    },
  };
})();
