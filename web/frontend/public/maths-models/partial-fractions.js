(function () {
  'use strict';

  var N = (window.NERDLYY = window.NERDLYY || {});
  N.maths = N.maths || {};

  function round(value, dp) {
    var f = Math.pow(10, dp == null ? 6 : dp);
    return Math.round(value * f) / f;
  }

  function coeffs(value, name) {
    var parsed = typeof value === 'string' ? JSON.parse(value) : value;
    if (!Array.isArray(parsed) || !parsed.length) throw new Error((name || 'Coefficients') + ' must be a non-empty array.');
    return parsed.map(Number);
  }

  function trim(values) {
    var out = values.slice();
    while (out.length > 1 && Math.abs(out[0]) < 1e-12) out.shift();
    return out;
  }

  function evaluate(values, x) {
    var out = 0;
    for (var i = 0; i < values.length; i += 1) out = out * x + values[i];
    return out;
  }

  function subtractPoly(a, b) {
    var length = Math.max(a.length, b.length);
    var pa = new Array(length - a.length).fill(0).concat(a);
    var pb = new Array(length - b.length).fill(0).concat(b);
    return trim(pa.map(function (value, i) { return value - pb[i]; }));
  }

  function multiplyPoly(a, b) {
    var out = new Array(a.length + b.length - 1).fill(0);
    for (var i = 0; i < a.length; i += 1) {
      for (var j = 0; j < b.length; j += 1) out[i + j] += a[i] * b[j];
    }
    return out;
  }

  function divideByLinear(values, root) {
    var c = trim(values);
    if (c.length < 2) throw new Error('The dividend must have degree at least 1.');
    var quotient = [];
    var carry = 0;
    for (var i = 0; i < c.length - 1; i += 1) {
      carry = c[i] + carry * root;
      quotient.push(carry);
    }
    var remainder = c[c.length - 1] + carry * root;
    return { quotient: trim(quotient.map(function (v) { return round(v); })), remainder: round(remainder) };
  }

  function divide(num, den) {
    var n = trim(coeffs(num, 'Numerator'));
    var d = trim(coeffs(den, 'Denominator'));
    if (d.length === 1 && Math.abs(d[0]) < 1e-12) throw new Error('The denominator cannot be zero.');
    if (n.length < d.length) {
      return { quotient: [0], remainder: n, proper: true };
    }
    var remainder = n.slice();
    var quotient = [];
    while (remainder.length >= d.length) {
      var factor = remainder[0] / d[0];
      var shift = remainder.length - d.length;
      quotient[shift] = round(factor);
      for (var i = 0; i < d.length; i += 1) {
        remainder[i] -= factor * d[i];
      }
      remainder = trim(remainder.slice(1).map(function (v) { return round(v, 10); }));
      if (remainder.length === 1 && Math.abs(remainder[0]) < 1e-10) remainder = [0];
    }
    var q = [];
    for (var k = 0; k < quotient.length; k += 1) q.push(quotient[k] == null ? 0 : quotient[k]);
    return { quotient: trim(q), remainder: remainder, proper: false };
  }

  function taylor(values, root) {
    var work = trim(values);
    var ascending = [];
    while (work.length) {
      ascending.push(round(evaluate(work, root)));
      if (work.length === 1) break;
      work = divideByLinear(work, root).quotient;
    }
    return ascending;
  }

  function distinctLinear(num, roots) {
    var n = trim(coeffs(num, 'Numerator'));
    var r = typeof roots === 'string' ? JSON.parse(roots) : roots;
    if (!Array.isArray(r) || !r.length) throw new Error('Roots must be a non-empty array.');
    r = r.map(Number);
    if (n.length > r.length) throw new Error('The numerator degree must be lower than the number of factors.');
    var terms = r.map(function (root, i) {
      var denominator = 1;
      for (var j = 0; j < r.length; j += 1) {
        if (j !== i) denominator *= root - r[j];
      }
      if (Math.abs(denominator) < 1e-12) throw new Error('The linear factors must be distinct.');
      return { root: root, A: round(evaluate(n, root) / denominator) };
    });
    return {
      terms: terms,
      expression: terms.map(function (term) { return term.A + '/(x - ' + term.root + ')'; }).join(' + '),
    };
  }

  function repeatedLinear(num, root, multiplicity) {
    var n = trim(coeffs(num, 'Numerator'));
    var m = Math.floor(multiplicity);
    if (m < 1) throw new Error('The multiplicity must be at least 1.');
    if (n.length > m) throw new Error('The numerator degree must be lower than the multiplicity.');
    var t = taylor(n, root);
    var terms = [];
    for (var k = 1; k <= m; k += 1) {
      var index = m - k;
      terms.push({ power: k, A: round(index < t.length ? t[index] : 0) });
    }
    return {
      root: root,
      multiplicity: m,
      terms: terms,
      expression: terms.map(function (term) {
        return term.A + '/(x - ' + root + ')^' + term.power;
      }).join(' + '),
    };
  }

  function irreducibleMixed(num, linearRoot, p, q) {
    var n = trim(coeffs(num, 'Numerator'));
    if (n.length > 3) throw new Error('The numerator degree must be at most 2.');
    var r = Number(linearRoot);
    var d2AtR = r * r + p * r + q;
    if (Math.abs(d2AtR) < 1e-12) throw new Error('The linear factor must not also be a factor of the quadratic.');
    var A = evaluate(n, r) / d2AtR;
    var d2 = [1, p, q];
    var scaled = d2.map(function (value) { return value * A; });
    var difference = subtractPoly(n, scaled);
    var linear = divideByLinear(difference, r);
    var B = linear.quotient.length === 2 ? linear.quotient[0] : 0;
    var C = linear.quotient.length === 2 ? linear.quotient[1] : linear.quotient[0];
    return {
      A: round(A),
      B: round(B),
      C: round(C),
      expression: round(A) + '/(x - ' + r + ') + (' + round(B) + 'x + ' + round(C) + ')/(x^2 + ' + p + 'x + ' + q + ')',
      remainderCheck: linear.remainder,
    };
  }

  function evaluateFraction(num, den, x) {
    var n = coeffs(num, 'Numerator');
    var d = coeffs(den, 'Denominator');
    var denominator = evaluate(d, x);
    if (Math.abs(denominator) < 1e-12) throw new Error('The denominator is zero at x = ' + x + '.');
    return { x: x, value: round(evaluate(n, x) / denominator) };
  }

  N.maths.partialFractions = {
    divide: divide,
    distinctLinear: distinctLinear,
    repeatedLinear: repeatedLinear,
    irreducibleMixed: irreducibleMixed,
    evaluateFraction: evaluateFraction,
    __params: {
      divide: ['num', 'den'],
      distinctLinear: ['num', 'roots'],
      repeatedLinear: ['num', 'root', 'multiplicity'],
      irreducibleMixed: ['num', 'linearRoot', 'p', 'q'],
      evaluateFraction: ['num', 'den', 'x'],
    },
  };
})();
