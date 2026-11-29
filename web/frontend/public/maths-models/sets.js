(function () {
  'use strict';

  var N = (window.NERDLYY = window.NERDLYY || {});
  N.maths = N.maths || {};

  function parse(text) {
    var raw = String(text == null ? '' : text).trim();
    if (!raw) return [];
    var parts = raw.replace(/^\{|\}$/g, '').split(/[,;]/);
    var seen = {};
    var out = [];
    parts.forEach(function (part) {
      var item = part.trim();
      if (!item) return;
      var numeric = Number(item);
      var key = Number.isFinite(numeric) && item !== '' ? String(numeric) : item;
      if (seen[key]) return;
      seen[key] = true;
      out.push(Number.isFinite(numeric) && item !== '' ? numeric : item);
    });
    return out.sort(function (a, b) {
      if (typeof a === 'number' && typeof b === 'number') return a - b;
      return String(a).localeCompare(String(b));
    });
  }

  function keyOf(value) {
    return String(value);
  }

  function union(setA, setB) {
    var seen = {};
    var out = [];
    parse(setA).concat(parse(setB)).forEach(function (item) {
      if (seen[keyOf(item)]) return;
      seen[keyOf(item)] = true;
      out.push(item);
    });
    return out.sort(function (a, b) {
      if (typeof a === 'number' && typeof b === 'number') return a - b;
      return String(a).localeCompare(String(b));
    });
  }

  function intersection(setA, setB) {
    var right = {};
    parse(setB).forEach(function (item) { right[keyOf(item)] = true; });
    return parse(setA).filter(function (item) { return right[keyOf(item)]; });
  }

  function difference(setA, setB) {
    var right = {};
    parse(setB).forEach(function (item) { right[keyOf(item)] = true; });
    return parse(setA).filter(function (item) { return !right[keyOf(item)]; });
  }

  function symmetricDifference(setA, setB) {
    return union(difference(setA, setB), difference(setB, setA));
  }

  function complement(setA, universal) {
    return difference(universal, setA);
  }

  function isSubset(setA, setB) {
    var right = {};
    parse(setB).forEach(function (item) { right[keyOf(item)] = true; });
    return parse(setA).every(function (item) { return right[keyOf(item)]; });
  }

  function cardinality(setA) {
    return parse(setA).length;
  }

  function powerSet(setA) {
    var items = parse(setA);
    if (items.length > 8) throw new Error('Keep the set to 8 elements or fewer for a power set.');
    var out = [];
    var total = Math.pow(2, items.length);
    for (var mask = 0; mask < total; mask += 1) {
      var subset = [];
      for (var i = 0; i < items.length; i += 1) {
        if (mask & (1 << i)) subset.push(items[i]);
      }
      out.push(subset);
    }
    return out;
  }

  function venn(setA, setB) {
    var a = parse(setA);
    var b = parse(setB);
    var both = intersection(setA, setB);
    var onlyA = difference(setA, setB);
    var onlyB = difference(setB, setA);
    var unionSet = union(setA, setB);
    return {
      onlyA: onlyA,
      onlyB: onlyB,
      both: both,
      union: unionSet,
      counts: {
        onlyA: onlyA.length,
        onlyB: onlyB.length,
        both: both.length,
        union: unionSet.length,
        total: a.length + b.length - both.length,
      },
    };
  }

  function cartesian(setA, setB) {
    var out = [];
    parse(setA).forEach(function (a) {
      parse(setB).forEach(function (b) {
        out.push([a, b]);
      });
    });
    return out;
  }

  N.maths.sets = {
    parse: parse,
    union: union,
    intersection: intersection,
    difference: difference,
    symmetricDifference: symmetricDifference,
    complement: complement,
    isSubset: isSubset,
    cardinality: cardinality,
    powerSet: powerSet,
    venn: venn,
    cartesian: cartesian,
    __params: {
      parse: ['setA'],
      union: ['setA', 'setB'],
      intersection: ['setA', 'setB'],
      difference: ['setA', 'setB'],
      symmetricDifference: ['setA', 'setB'],
      complement: ['setA', 'universal'],
      isSubset: ['setA', 'setB'],
      cardinality: ['setA'],
      powerSet: ['setA'],
      venn: ['setA', 'setB'],
      cartesian: ['setA', 'setB'],
    },
  };
})();
