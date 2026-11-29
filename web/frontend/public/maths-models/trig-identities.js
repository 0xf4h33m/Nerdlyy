(function () {
  'use strict';

  var N = (window.NERDLYY = window.NERDLYY || {});
  N.maths = N.maths || {};

  function round(value, dp) {
    var f = Math.pow(10, dp == null ? 6 : dp);
    return Math.round(value * f) / f;
  }

  function rad(deg) {
    return (deg * Math.PI) / 180;
  }

  function sin(deg) { return Math.sin(rad(deg)); }
  function cos(deg) { return Math.cos(rad(deg)); }
  function tan(deg) { return Math.tan(rad(deg)); }

  function safe(value) {
    return Math.abs(value) < 1e-12 ? 0 : round(value);
  }

  function evaluate(thetaDeg) {
    var s = sin(thetaDeg);
    var c = cos(thetaDeg);
    return {
      degrees: thetaDeg,
      sin: safe(s),
      cos: safe(c),
      tan: Math.abs(c) < 1e-12 ? null : safe(s / c),
      csc: Math.abs(s) < 1e-12 ? null : safe(1 / s),
      sec: Math.abs(c) < 1e-12 ? null : safe(1 / c),
      cot: Math.abs(s) < 1e-12 ? null : safe(c / s),
      pythagorean: safe(s * s + c * c),
    };
  }

  function pythagorean(thetaDeg) {
    var s = sin(thetaDeg);
    var c = cos(thetaDeg);
    var t = Math.abs(c) < 1e-12 ? null : s / c;
    return {
      sinSquaredPlusCosSquared: safe(s * s + c * c),
      onePlusTanSquared: t == null ? null : safe(1 + t * t),
      secSquared: Math.abs(c) < 1e-12 ? null : safe(1 / (c * c)),
      onePlusCotSquared: Math.abs(s) < 1e-12 ? null : safe(1 + (c * c) / (s * s)),
      cscSquared: Math.abs(s) < 1e-12 ? null : safe(1 / (s * s)),
    };
  }

  function sumFormula(aDeg, bDeg) {
    var directSin = sin(aDeg + bDeg);
    var expandedSin = sin(aDeg) * cos(bDeg) + cos(aDeg) * sin(bDeg);
    var directCos = cos(aDeg + bDeg);
    var expandedCos = cos(aDeg) * cos(bDeg) - sin(aDeg) * sin(bDeg);
    var denominator = 1 - tan(aDeg) * tan(bDeg);
    var directTan = tan(aDeg + bDeg);
    var expandedTan = Math.abs(denominator) < 1e-12 ? null : (tan(aDeg) + tan(bDeg)) / denominator;
    return {
      aDeg: aDeg,
      bDeg: bDeg,
      sin: { direct: safe(directSin), expanded: safe(expandedSin), difference: safe(directSin - expandedSin) },
      cos: { direct: safe(directCos), expanded: safe(expandedCos), difference: safe(directCos - expandedCos) },
      tan: {
        direct: Math.abs(cos(aDeg + bDeg)) < 1e-12 ? null : safe(directTan),
        expanded: expandedTan == null ? null : safe(expandedTan),
      },
    };
  }

  function doubleAngle(thetaDeg) {
    var s = sin(thetaDeg);
    var c = cos(thetaDeg);
    var t = Math.abs(c) < 1e-12 ? null : s / c;
    return {
      degrees: thetaDeg,
      sin2x: safe(2 * s * c),
      cos2x: safe(c * c - s * s),
      cos2xAlt: safe(1 - 2 * s * s),
      tan2x: t == null || Math.abs(1 - t * t) < 1e-12 ? null : safe((2 * t) / (1 - t * t)),
    };
  }

  function halfAngle(thetaDeg) {
    var half = thetaDeg / 2;
    return {
      degrees: thetaDeg,
      halfDegrees: half,
      sinHalf: safe(sin(half)),
      cosHalf: safe(cos(half)),
      tanHalf: Math.abs(cos(half)) < 1e-12 ? null : safe(tan(half)),
      signNote: 'The sign of the half-angle value depends on the quadrant of ' + half + ' degrees.',
    };
  }

  function productToSum(aDeg, bDeg) {
    return {
      sinCos: {
        product: safe(sin(aDeg) * cos(bDeg)),
        sum: safe(0.5 * (sin(aDeg + bDeg) + sin(aDeg - bDeg))),
      },
      cosSin: {
        product: safe(cos(aDeg) * sin(bDeg)),
        sum: safe(0.5 * (sin(aDeg + bDeg) - sin(aDeg - bDeg))),
      },
      cosCos: {
        product: safe(cos(aDeg) * cos(bDeg)),
        sum: safe(0.5 * (cos(aDeg + bDeg) + cos(aDeg - bDeg))),
      },
      sinSin: {
        product: safe(sin(aDeg) * sin(bDeg)),
        sum: safe(0.5 * (cos(aDeg - bDeg) - cos(aDeg + bDeg))),
      },
    };
  }

  function sumToProduct(aDeg, bDeg) {
    var halfSum = (aDeg + bDeg) / 2;
    var halfDiff = (aDeg - bDeg) / 2;
    return {
      sinPlusSin: { value: safe(sin(aDeg) + sin(bDeg)), product: safe(2 * sin(halfSum) * cos(halfDiff)) },
      sinMinusSin: { value: safe(sin(aDeg) - sin(bDeg)), product: safe(2 * cos(halfSum) * sin(halfDiff)) },
      cosPlusCos: { value: safe(cos(aDeg) + cos(bDeg)), product: safe(2 * cos(halfSum) * cos(halfDiff)) },
      cosMinusCos: { value: safe(cos(aDeg) - cos(bDeg)), product: safe(-2 * sin(halfSum) * sin(halfDiff)) },
    };
  }

  function verify(thetaDeg) {
    var s = sin(thetaDeg);
    var c = cos(thetaDeg);
    var checks = [
      { name: 'sin^2 x + cos^2 x = 1', residual: safe(s * s + c * c - 1) },
      { name: 'tan x = sin x / cos x', residual: Math.abs(c) < 1e-12 ? null : safe(s / c - tan(thetaDeg)) },
      { name: 'sin(-x) = -sin x', residual: safe(sin(-thetaDeg) + s) },
      { name: 'cos(-x) = cos x', residual: safe(cos(-thetaDeg) - c) },
    ];
    return { degrees: thetaDeg, checks: checks, allPass: checks.every(function (check) { return check.residual == null || Math.abs(check.residual) < 1e-9; }) };
  }

  N.maths.trigIdentities = {
    evaluate: evaluate,
    pythagorean: pythagorean,
    sumFormula: sumFormula,
    doubleAngle: doubleAngle,
    halfAngle: halfAngle,
    productToSum: productToSum,
    sumToProduct: sumToProduct,
    verify: verify,
    __params: {
      evaluate: ['thetaDeg'],
      pythagorean: ['thetaDeg'],
      sumFormula: ['aDeg', 'bDeg'],
      doubleAngle: ['thetaDeg'],
      halfAngle: ['thetaDeg'],
      productToSum: ['aDeg', 'bDeg'],
      sumToProduct: ['aDeg', 'bDeg'],
      verify: ['thetaDeg'],
    },
  };
})();
