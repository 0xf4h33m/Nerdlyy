(function () {
  'use strict';

  var N = (window.NERDLYY = window.NERDLYY || {});
  N.maths = N.maths || {};

  var TAU = Math.PI * 2;

  function round(value, dp) {
    var f = Math.pow(10, dp == null ? 6 : dp);
    return Math.round(value * f) / f;
  }

  function rect(re, im) {
    return { re: round(re), im: round(im) };
  }

  function add(a, b, c, d) {
    return rect(a + c, b + d);
  }

  function subtract(a, b, c, d) {
    return rect(a - c, b - d);
  }

  function multiply(a, b, c, d) {
    return rect(a * c - b * d, a * d + b * c);
  }

  function divide(a, b, c, d) {
    var den = c * c + d * d;
    if (den === 0) throw new Error('Cannot divide by zero.');
    return rect((a * c + b * d) / den, (b * c - a * d) / den);
  }

  function modulus(a, b) {
    return round(Math.hypot(a, b));
  }

  function argument(a, b) {
    return round(Math.atan2(b, a));
  }

  function conjugate(a, b) {
    return rect(a, -b);
  }

  function polar(a, b) {
    var r = Math.hypot(a, b);
    var theta = Math.atan2(b, a);
    return {
      r: round(r),
      theta: round(theta),
      thetaDeg: round((theta * 180) / Math.PI),
      rectangular: rect(a, b),
    };
  }

  function rectangular(r, thetaDeg) {
    var theta = (thetaDeg * Math.PI) / 180;
    return rect(r * Math.cos(theta), r * Math.sin(theta));
  }

  function power(a, b, n) {
    if (!Number.isInteger(n)) throw new Error('The power must be an integer.');
    var r = Math.hypot(a, b);
    var theta = Math.atan2(b, a);
    var rn = Math.pow(r, n);
    return {
      result: rect(rn * Math.cos(n * theta), rn * Math.sin(n * theta)),
      modulus: round(rn),
      argument: round(n * theta),
      argumentDeg: round((n * theta * 180) / Math.PI),
      polar: { r: round(rn), theta: round(n * theta) },
    };
  }

  function roots(a, b, n) {
    if (!Number.isInteger(n) || n < 1) throw new Error('The root order must be a positive integer.');
    var r = Math.hypot(a, b);
    var theta = Math.atan2(b, a);
    var rn = Math.pow(r, 1 / n);
    var out = [];
    for (var k = 0; k < n; k += 1) {
      var angle = (theta + k * TAU) / n;
      out.push({
        k: k,
        re: round(rn * Math.cos(angle)),
        im: round(rn * Math.sin(angle)),
        r: round(rn),
        theta: round(angle),
        thetaDeg: round((angle * 180) / Math.PI),
      });
    }
    return {
      roots: out,
      modulus: round(rn),
      chart: 'scatter',
      points: out.map(function (root) { return { x: root.re, y: root.im, label: 'z' + root.k }; }),
    };
  }

  function reciprocal(a, b) {
    return divide(1, 0, a, b);
  }

  function format(a, b) {
    var sign = b < 0 ? ' - ' : ' + ';
    return round(a) + sign + Math.abs(round(b)) + 'i';
  }

  N.maths.complex = {
    add: add,
    subtract: subtract,
    multiply: multiply,
    divide: divide,
    modulus: modulus,
    argument: argument,
    conjugate: conjugate,
    polar: polar,
    rectangular: rectangular,
    power: power,
    roots: roots,
    reciprocal: reciprocal,
    format: format,
    __params: {
      add: ['a', 'b', 'c', 'd'],
      subtract: ['a', 'b', 'c', 'd'],
      multiply: ['a', 'b', 'c', 'd'],
      divide: ['a', 'b', 'c', 'd'],
      modulus: ['a', 'b'],
      argument: ['a', 'b'],
      conjugate: ['a', 'b'],
      polar: ['a', 'b'],
      rectangular: ['r', 'thetaDeg'],
      power: ['a', 'b', 'n'],
      roots: ['a', 'b', 'n'],
      reciprocal: ['a', 'b'],
      format: ['a', 'b'],
    },
  };
})();
