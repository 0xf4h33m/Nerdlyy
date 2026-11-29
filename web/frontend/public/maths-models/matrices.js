(function () {
  'use strict';

  var N = (window.NERDLYY = window.NERDLYY || {});
  N.maths = N.maths || {};

  function round(value, dp) {
    var f = Math.pow(10, dp == null ? 6 : dp);
    return Math.round(value * f) / f;
  }

  function matrix(value, name) {
    var parsed = typeof value === 'string' ? JSON.parse(value) : value;
    if (!Array.isArray(parsed) || parsed.length !== 2) throw new Error((name || 'Matrix') + ' must be a 2 by 2 array.');
    parsed.forEach(function (row) {
      if (!Array.isArray(row) || row.length !== 2) throw new Error((name || 'Matrix') + ' must be a 2 by 2 array.');
    });
    return parsed.map(function (row) { return row.map(Number); });
  }

  function vector(value, name) {
    var parsed = typeof value === 'string' ? JSON.parse(value) : value;
    if (!Array.isArray(parsed) || parsed.length !== 2) throw new Error((name || 'Vector') + ' must have two entries.');
    return parsed.map(function (entry) {
      if (Array.isArray(entry)) return Number(entry[0]);
      return Number(entry);
    });
  }

  function add(A, B) {
    var a = matrix(A, 'A');
    var b = matrix(B, 'B');
    return a.map(function (row, i) { return row.map(function (value, j) { return value + b[i][j]; }); });
  }

  function subtract(A, B) {
    var a = matrix(A, 'A');
    var b = matrix(B, 'B');
    return a.map(function (row, i) { return row.map(function (value, j) { return value - b[i][j]; }); });
  }

  function multiply(A, B) {
    var a = matrix(A, 'A');
    var b = matrix(B, 'B');
    return a.map(function (row, i) {
      return [0, 1].map(function (j) {
        return row[0] * b[0][j] + row[1] * b[1][j];
      });
    });
  }

  function transpose(A) {
    var a = matrix(A, 'A');
    return [[a[0][0], a[1][0]], [a[0][1], a[1][1]]];
  }

  function determinant(A) {
    var a = matrix(A, 'A');
    return round(a[0][0] * a[1][1] - a[0][1] * a[1][0]);
  }

  function trace(A) {
    var a = matrix(A, 'A');
    return round(a[0][0] + a[1][1]);
  }

  function cofactors(A) {
    var a = matrix(A, 'A');
    return [[a[1][1], -a[0][1]], [-a[1][0], a[0][0]]];
  }

  function adjugate(A) {
    var c = cofactors(A);
    return [[c[0][0], c[1][0]], [c[0][1], c[1][1]]];
  }

  function inverse(A) {
    var a = matrix(A, 'A');
    var det = determinant(a);
    if (Math.abs(det) < 1e-12) throw new Error('The matrix is singular; its determinant is zero.');
    var adj = adjugate(a);
    return {
      determinant: round(det),
      cofactors: cofactors(a),
      adjugate: adj,
      inverse: adj.map(function (row) { return row.map(function (value) { return round(value / det); }); }),
    };
  }

  function power(A, n) {
    if (!Number.isInteger(n) || n < 0) throw new Error('The power must be a non-negative integer.');
    var result = [[1, 0], [0, 1]];
    for (var i = 0; i < n; i += 1) result = multiply(result, A);
    return result;
  }

  function solveCramer(A, B) {
    var a = matrix(A, 'A');
    var b = vector(B, 'B');
    var det = a[0][0] * a[1][1] - a[0][1] * a[1][0];
    if (Math.abs(det) < 1e-12) throw new Error('Cramer\'s rule needs a non-zero determinant.');
    var detX = b[0] * a[1][1] - a[0][1] * b[1];
    var detY = a[0][0] * b[1] - b[0] * a[1][0];
    return {
      determinant: round(det),
      detX: round(detX),
      detY: round(detY),
      x: round(detX / det),
      y: round(detY / det),
      solution: [round(detX / det), round(detY / det)],
    };
  }

  function solveInverse(A, B) {
    var inv = inverse(A);
    var b = vector(B, 'B');
    var a = inv.inverse;
    return {
      inverse: a,
      x: round(a[0][0] * b[0] + a[0][1] * b[1]),
      y: round(a[1][0] * b[0] + a[1][1] * b[1]),
      solution: [round(a[0][0] * b[0] + a[0][1] * b[1]), round(a[1][0] * b[0] + a[1][1] * b[1])],
    };
  }

  N.maths.matrices = {
    add: add,
    subtract: subtract,
    multiply: multiply,
    transpose: transpose,
    determinant: determinant,
    trace: trace,
    cofactors: cofactors,
    adjugate: adjugate,
    inverse: inverse,
    power: power,
    solveCramer: solveCramer,
    solveInverse: solveInverse,
    __params: {
      add: ['A', 'B'],
      subtract: ['A', 'B'],
      multiply: ['A', 'B'],
      transpose: ['A'],
      determinant: ['A'],
      trace: ['A'],
      cofactors: ['A'],
      adjugate: ['A'],
      inverse: ['A'],
      power: ['A', 'n'],
      solveCramer: ['A', 'B'],
      solveInverse: ['A', 'B'],
    },
  };
})();
