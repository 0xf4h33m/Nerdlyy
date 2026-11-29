(function () {
  'use strict';

  var N = (window.NERDLYY = window.NERDLYY || {});
  N.maths = N.maths || {};

  function range(n) {
    if (!Number.isInteger(n) || n < 2) throw new Error('The modulus must be an integer of at least 2.');
    var out = [];
    for (var i = 0; i < n; i += 1) out.push(i);
    return out;
  }

  function buildTable(n, op) {
    var table = [];
    for (var i = 0; i < n; i += 1) {
      var row = [];
      for (var j = 0; j < n; j += 1) row.push(op(i, j));
      table.push(row);
    }
    return table;
  }

  function analyse(n, op, identity) {
    var elements = range(n);
    var table = buildTable(n, op);
    var closure = table.every(function (row) {
      return row.every(function (value) { return elements.indexOf(value) !== -1; });
    });
    var identityOk = elements.every(function (x) {
      return op(x, identity) === x && op(identity, x) === x;
    });
    var inverses = elements.map(function (x) {
      var found = null;
      elements.forEach(function (y) {
        if (found === null && op(x, y) === identity && op(y, x) === identity) found = y;
      });
      return { element: x, inverse: found };
    });
    var inversesOk = inverses.every(function (row) { return row.inverse !== null; });
    var commutative = elements.every(function (a) {
      return elements.every(function (b) { return op(a, b) === op(b, a); });
    });
    var associative = elements.every(function (a) {
      return elements.every(function (b) {
        return elements.every(function (c) { return op(op(a, b), c) === op(a, op(b, c)); });
      });
    });
    return {
      elements: elements,
      table: table,
      identity: identity,
      closure: closure,
      identityOk: identityOk,
      inverses: inverses,
      inversesOk: inversesOk,
      commutative: commutative,
      associative: associative,
      group: closure && identityOk && inversesOk && associative,
    };
  }

  function analyseModAdd(n) {
    return analyse(n, function (a, b) { return (a + b) % n; }, 0);
  }

  function analyseModMultiply(n) {
    return analyse(n, function (a, b) { return (a * b) % n; }, 1);
  }

  function gcd(a, b) {
    var x = Math.abs(a);
    var y = Math.abs(b);
    while (y) {
      var t = y;
      y = x % y;
      x = t;
    }
    return x;
  }

  function unitsMod(n) {
    var out = [];
    range(n).forEach(function (x) {
      if (gcd(x, n) === 1) out.push(x);
    });
    return { modulus: n, units: out, count: out.length, phi: out.length };
  }

  function powersMod(a, n) {
    if (gcd(a, n) !== 1) throw new Error('a must be coprime to the modulus.');
    var out = [];
    var value = 1 % n;
    var seen = {};
    while (!seen[value]) {
      seen[value] = true;
      out.push(value);
      value = (value * a) % n;
    }
    return { base: a, modulus: n, cycle: out, order: out.length, returnsTo: value };
  }

  function orderOf(a, n) {
    return powersMod(a, n).order;
  }

  function checkTable(elementsText, tableJson) {
    var elements = String(elementsText).split(/[,;]/).map(function (x) { return Number(x.trim()); }).filter(function (x) { return Number.isFinite(x); });
    var table = typeof tableJson === 'string' ? JSON.parse(tableJson) : tableJson;
    if (!Array.isArray(table) || table.length !== elements.length) throw new Error('The table must match the element list.');
    var closure = table.every(function (row) {
      return row.every(function (value) { return elements.indexOf(value) !== -1; });
    });
    return { elements: elements, table: table, closure: closure };
  }

  N.maths.groups = {
    analyseModAdd: analyseModAdd,
    analyseModMultiply: analyseModMultiply,
    unitsMod: unitsMod,
    powersMod: powersMod,
    orderOf: orderOf,
    gcd: gcd,
    checkTable: checkTable,
    __params: {
      analyseModAdd: ['n'],
      analyseModMultiply: ['n'],
      unitsMod: ['n'],
      powersMod: ['a', 'n'],
      orderOf: ['a', 'n'],
      gcd: ['a', 'b'],
      checkTable: ['elements', 'table'],
    },
  };
})();
