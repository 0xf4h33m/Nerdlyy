(function () {
  'use strict';

  var N = (window.NERDLYY = window.NERDLYY || {});
  N.maths = N.maths || {};

  function round(value, dp) {
    var f = Math.pow(10, dp == null ? 6 : dp);
    return Math.round(value * f) / f;
  }

  function linear(m, c, x) {
    return { x: x, y: round(m * x + c), slope: m, intercept: c };
  }

  function quadratic(a, b, c, x) {
    return { x: x, y: round(a * x * x + b * x + c), a: a, b: b, c: c };
  }

  function discriminant(a, b, c) {
    return round(b * b - 4 * a * c);
  }

  function vertex(a, b, c) {
    if (a === 0) throw new Error('a must not be zero for a quadratic.');
    var h = -b / (2 * a);
    var k = a * h * h + b * h + c;
    return { h: round(h), k: round(k), axis: 'x = ' + round(h) };
  }

  function inverseLinear(m, c, y) {
    if (m === 0) throw new Error('A constant function has no inverse.');
    return { y: y, x: round((y - c) / m) };
  }

  function composeLinear(m1, c1, m2, c2, x) {
    var inner = m2 * x + c2;
    return {
      x: x,
      inner: round(inner),
      outer: round(m1 * inner + c1),
      composedSlope: round(m1 * m2),
      composedIntercept: round(m1 * c2 + c1),
    };
  }

  function table(a, b, c, xMin, xMax, step) {
    if (step <= 0) throw new Error('The step must be positive.');
    if ((xMax - xMin) / step > 500) throw new Error('That table would have more than 500 rows.');
    var rows = [];
    for (var x = xMin; x <= xMax + 1e-9; x += step) {
      rows.push({ x: round(x), y: round(a * x * x + b * x + c) });
    }
    return rows;
  }

  function plot(a, b, c, xMin, xMax, samples) {
    var n = Math.max(2, Math.min(2000, Math.floor(samples || 240)));
    var points = [];
    for (var i = 0; i < n; i += 1) {
      var x = xMin + ((xMax - xMin) * i) / (n - 1);
      points.push({ x: round(x, 4), y: round(a * x * x + b * x + c, 4) });
    }
    var v = a === 0 ? null : vertex(a, b, c);
    return {
      chart: 'line',
      points: points,
      vertex: v,
      domain: 'all real numbers',
      range: a > 0 ? '[k, infinity)' : a < 0 ? '(-infinity, k]' : 'all real numbers',
    };
  }

  function domainRange(a, b, c) {
    if (a === 0) return { domain: 'all real numbers', range: 'all real numbers' };
    var v = vertex(a, b, c);
    return {
      domain: 'all real numbers',
      range: a > 0 ? '[' + v.k + ', infinity)' : '(-infinity, ' + v.k + ']',
      vertex: v,
    };
  }

  N.maths.functions = {
    linear: linear,
    quadratic: quadratic,
    discriminant: discriminant,
    vertex: vertex,
    inverseLinear: inverseLinear,
    composeLinear: composeLinear,
    table: table,
    plot: plot,
    domainRange: domainRange,
    __params: {
      linear: ['m', 'c', 'x'],
      quadratic: ['a', 'b', 'c', 'x'],
      discriminant: ['a', 'b', 'c'],
      vertex: ['a', 'b', 'c'],
      inverseLinear: ['m', 'c', 'y'],
      composeLinear: ['m1', 'c1', 'm2', 'c2', 'x'],
      table: ['a', 'b', 'c', 'xMin', 'xMax', 'step'],
      plot: ['a', 'b', 'c', 'xMin', 'xMax', 'samples'],
      domainRange: ['a', 'b', 'c'],
    },
  };
})();
