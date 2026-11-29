(function () {
  'use strict';

  var N = (window.NERDLYY = window.NERDLYY || {});
  N.maths = N.maths || {};

  function round(value, dp) {
    var f = Math.pow(10, dp == null ? 6 : dp);
    return Math.round(value * f) / f;
  }

  function coeffs(value) {
    var parsed = typeof value === 'string' ? JSON.parse(value) : value;
    if (!Array.isArray(parsed) || !parsed.length) throw new Error('Coefficients must be a non-empty array.');
    return parsed.map(Number);
  }

  function discriminant(a, b, c) {
    return round(b * b - 4 * a * c);
  }

  function solve(a, b, c) {
    if (a === 0) throw new Error('a must not be zero for a quadratic equation.');
    var d = b * b - 4 * a * c;
    var vertexPoint = { h: round(-b / (2 * a)), k: round(c - (b * b) / (4 * a)) };
    if (d > 1e-12) {
      var root = Math.sqrt(d);
      return {
        discriminant: round(d),
        nature: 'two distinct real roots',
        roots: [round((-b + root) / (2 * a)), round((-b - root) / (2 * a))],
        vertex: vertexPoint,
      };
    }
    if (Math.abs(d) <= 1e-12) {
      return {
        discriminant: 0,
        nature: 'one repeated real root',
        roots: [round(-b / (2 * a))],
        vertex: vertexPoint,
      };
    }
    var re = -b / (2 * a);
    var im = Math.sqrt(-d) / (2 * a);
    return {
      discriminant: round(d),
      nature: 'two complex conjugate roots',
      roots: [{ re: round(re), im: round(im) }, { re: round(re), im: round(-im) }],
      vertex: vertexPoint,
    };
  }

  function vertex(a, b, c) {
    if (a === 0) throw new Error('a must not be zero.');
    var h = -b / (2 * a);
    return { h: round(h), k: round(a * h * h + b * h + c), axis: 'x = ' + round(h) };
  }

  function sumProduct(a, b, c) {
    if (a === 0) throw new Error('a must not be zero.');
    return {
      sum: round(-b / a),
      product: round(c / a),
      equation: round(a) + 'x^2 + ' + round(b) + 'x + ' + round(c) + ' = 0',
    };
  }

  function evaluatePoly(coefficients, x) {
    var c = coeffs(coefficients);
    var value = 0;
    for (var i = 0; i < c.length; i += 1) value = value * x + c[i];
    return round(value);
  }

  function syntheticDivide(coefficients, r) {
    var c = coeffs(coefficients);
    var quotient = [];
    var carry = 0;
    for (var i = 0; i < c.length - 1; i += 1) {
      carry = c[i] + carry * r;
      quotient.push(carry);
    }
    var remainder = c[c.length - 1] + carry * r;
    return {
      quotient: quotient.map(function (value) { return round(value); }),
      remainder: round(remainder),
      degree: quotient.length - 1,
      check: evaluatePoly(c, r),
    };
  }

  function factor(a, b, c) {
    var solution = solve(a, b, c);
    if (solution.nature === 'two complex conjugate roots') {
      return { factored: 'irreducible over the reals', roots: solution.roots };
    }
    if (solution.roots.length === 1) {
      return { factored: round(a) + '(x - ' + solution.roots[0] + ')^2', roots: solution.roots };
    }
    return {
      factored: round(a) + '(x - ' + solution.roots[0] + ')(x - ' + solution.roots[1] + ')',
      roots: solution.roots,
    };
  }

  function plot(a, b, c, xMin, xMax, samples) {
    var n = Math.max(2, Math.min(2000, Math.floor(samples || 240)));
    var points = [];
    for (var i = 0; i < n; i += 1) {
      var x = xMin + ((xMax - xMin) * i) / (n - 1);
      points.push({ x: round(x, 4), y: round(a * x * x + b * x + c, 4) });
    }
    return {
      chart: 'line',
      points: points,
      vertex: vertex(a, b, c),
      discriminant: discriminant(a, b, c),
      roots: solve(a, b, c).roots,
    };
  }

  N.maths.quadratic = {
    solve: solve,
    discriminant: discriminant,
    vertex: vertex,
    sumProduct: sumProduct,
    evaluatePoly: evaluatePoly,
    syntheticDivide: syntheticDivide,
    factor: factor,
    plot: plot,
    __params: {
      solve: ['a', 'b', 'c'],
      discriminant: ['a', 'b', 'c'],
      vertex: ['a', 'b', 'c'],
      sumProduct: ['a', 'b', 'c'],
      evaluatePoly: ['coefficients', 'x'],
      syntheticDivide: ['coefficients', 'r'],
      factor: ['a', 'b', 'c'],
      plot: ['a', 'b', 'c', 'xMin', 'xMax', 'samples'],
    },
  };
})();
