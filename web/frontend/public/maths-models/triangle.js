(function () {
  'use strict';

  var N = (window.NERDLYY = window.NERDLYY || {});
  N.maths = N.maths || {};

  function round(value, dp) {
    var f = Math.pow(10, dp == null ? 6 : dp);
    return Math.round(value * f) / f;
  }

  function rad(deg) { return (deg * Math.PI) / 180; }
  function deg(value) { return (value * 180) / Math.PI; }

  function positive(value, name) {
    if (!(value > 0)) throw new Error((name || 'The length') + ' must be positive.');
    return value;
  }

  function triangleCheck(a, b, c) {
    if (a + b <= c || a + c <= b || b + c <= a) throw new Error('Those sides do not satisfy the triangle inequality.');
  }

  function heron(a, b, c) {
    positive(a, 'a');
    positive(b, 'b');
    positive(c, 'c');
    triangleCheck(a, b, c);
    var s = (a + b + c) / 2;
    return {
      semiPerimeter: round(s),
      area: round(Math.sqrt(s * (s - a) * (s - b) * (s - c))),
      sides: [a, b, c],
    };
  }

  function areaSAS(a, b, Cdeg) {
    positive(a, 'a');
    positive(b, 'b');
    return {
      area: round(0.5 * a * b * Math.sin(rad(Cdeg))),
      sides: [a, b],
      includedAngle: Cdeg,
    };
  }

  function solveSAS(a, b, Cdeg) {
    positive(a, 'a');
    positive(b, 'b');
    if (Cdeg <= 0 || Cdeg >= 180) throw new Error('The included angle must lie between 0 and 180 degrees.');
    var c = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(rad(Cdeg)));
    var A = deg(Math.asin((a * Math.sin(rad(Cdeg))) / c));
    var B = 180 - Cdeg - A;
    return {
      sides: { a: a, b: b, c: round(c) },
      angles: { A: round(A), B: round(B), C: Cdeg },
      area: round(0.5 * a * b * Math.sin(rad(Cdeg))),
      rule: 'cosine rule then sine rule',
    };
  }

  function solveSSS(a, b, c) {
    positive(a, 'a');
    positive(b, 'b');
    positive(c, 'c');
    triangleCheck(a, b, c);
    var A = deg(Math.acos((b * b + c * c - a * a) / (2 * b * c)));
    var B = deg(Math.acos((a * a + c * c - b * b) / (2 * a * c)));
    var C = 180 - A - B;
    return {
      sides: { a: a, b: b, c: c },
      angles: { A: round(A), B: round(B), C: round(C) },
      area: heron(a, b, c).area,
      rule: 'cosine rule',
    };
  }

  function solveASA(Adeg, Bdeg, a) {
    positive(a, 'a');
    if (Adeg <= 0 || Bdeg <= 0 || Adeg + Bdeg >= 180) throw new Error('The two angles must be positive and add to less than 180 degrees.');
    var C = 180 - Adeg - Bdeg;
    var b = (a * Math.sin(rad(Bdeg))) / Math.sin(rad(Adeg));
    var c = (a * Math.sin(rad(C))) / Math.sin(rad(Adeg));
    return {
      angles: { A: Adeg, B: Bdeg, C: C },
      sides: { a: a, b: round(b), c: round(c) },
      area: round(0.5 * a * b * Math.sin(rad(C))),
      rule: 'sine rule',
    };
  }

  function solveSSA(Adeg, a, b) {
    positive(a, 'a');
    positive(b, 'b');
    if (Adeg <= 0 || Adeg >= 180) throw new Error('The angle must lie between 0 and 180 degrees.');
    var h = b * Math.sin(rad(Adeg));
    var sinB = (b * Math.sin(rad(Adeg))) / a;
    var result = { given: { A: Adeg, a: a, b: b }, altitude: round(h), cases: [] };
    if (sinB > 1 + 1e-12) {
      result.note = 'No triangle exists because sin B would exceed 1.';
      return result;
    }
    if (Math.abs(sinB - 1) <= 1e-12) {
      var BRight = 90;
      result.cases.push(finishSSA(Adeg, a, b, BRight));
      result.note = 'Exactly one right triangle.';
      return result;
    }
    var B1 = deg(Math.asin(sinB));
    result.cases.push(finishSSA(Adeg, a, b, B1));
    var B2 = 180 - B1;
    if (Math.abs(B1 - B2) > 1e-9) result.cases.push(finishSSA(Adeg, a, b, B2));
    result.cases = result.cases.filter(function (item) { return item.angles.C > 0; });
    result.note = result.cases.length + ' triangle(s) satisfy the data.';
    return result;
  }

  function finishSSA(Adeg, a, b, Bdeg) {
    var C = 180 - Adeg - Bdeg;
    var c = (a * Math.sin(rad(C))) / Math.sin(rad(Adeg));
    return {
      angles: { A: Adeg, B: round(Bdeg), C: round(C) },
      sides: { a: a, b: b, c: round(c) },
      area: C > 0 ? round(0.5 * a * b * Math.sin(rad(C))) : 0,
    };
  }

  function normalizeBearing(value) {
    var out = value % 360;
    if (out < 0) out += 360;
    return round(out);
  }

  function compass(value) {
    var names = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    var index = Math.round(normalizeBearing(value) / 22.5) % 16;
    return names[index];
  }

  function bearing(value) {
    var forward = normalizeBearing(value);
    return {
      forward: forward,
      forwardLabel: ('00' + forward).slice(-3) + ' degrees',
      back: normalizeBearing(forward + 180),
      compass: compass(forward),
    };
  }

  function elevation(height, distance) {
    positive(distance, 'The horizontal distance');
    return {
      height: height,
      distance: distance,
      angleDeg: round(deg(Math.atan2(height, distance))),
    };
  }

  function heightFromAngle(distance, angleDeg) {
    positive(distance, 'The horizontal distance');
    return {
      distance: distance,
      angleDeg: angleDeg,
      height: round(distance * Math.tan(rad(angleDeg))),
    };
  }

  function distanceFromHeight(height, angleDeg) {
    if (angleDeg <= 0 || angleDeg >= 90) throw new Error('The elevation angle must lie between 0 and 90 degrees.');
    return {
      height: height,
      angleDeg: angleDeg,
      distance: round(height / Math.tan(rad(angleDeg))),
    };
  }

  function trianglePoints(a, b, c) {
    positive(a, 'a');
    positive(b, 'b');
    positive(c, 'c');
    triangleCheck(a, b, c);
    var x = (b * b + c * c - a * a) / (2 * c);
    var y = Math.sqrt(Math.max(0, b * b - x * x));
    return {
      chart: 'polygon',
      points: [
        { x: 0, y: 0, label: 'A' },
        { x: c, y: 0, label: 'B' },
        { x: round(x, 4), y: round(y, 4), label: 'C' },
      ],
      sides: { a: a, b: b, c: c },
    };
  }

  N.maths.triangle = {
    heron: heron,
    areaSAS: areaSAS,
    solveSAS: solveSAS,
    solveSSS: solveSSS,
    solveASA: solveASA,
    solveSSA: solveSSA,
    bearing: bearing,
    elevation: elevation,
    heightFromAngle: heightFromAngle,
    distanceFromHeight: distanceFromHeight,
    trianglePoints: trianglePoints,
    __params: {
      heron: ['a', 'b', 'c'],
      areaSAS: ['a', 'b', 'Cdeg'],
      solveSAS: ['a', 'b', 'Cdeg'],
      solveSSS: ['a', 'b', 'c'],
      solveASA: ['Adeg', 'Bdeg', 'a'],
      solveSSA: ['Adeg', 'a', 'b'],
      bearing: ['value'],
      elevation: ['height', 'distance'],
      heightFromAngle: ['distance', 'angleDeg'],
      distanceFromHeight: ['height', 'angleDeg'],
      trianglePoints: ['a', 'b', 'c'],
    },
  };
})();
