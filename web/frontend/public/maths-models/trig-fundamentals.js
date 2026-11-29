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

  function deg(value) {
    return (value * 180) / Math.PI;
  }

  function degToRad(value) {
    return { degrees: value, radians: round(rad(value)), piForm: round(value / 180) + ' pi' };
  }

  function radToDeg(value) {
    return { radians: value, degrees: round(deg(value)) };
  }

  function normalize(value) {
    var out = value % 360;
    if (out < 0) out += 360;
    return round(out);
  }

  function quadrant(value) {
    var a = normalize(value);
    if (Math.abs(a % 90) < 1e-9) return 'axis';
    if (a < 90) return 1;
    if (a < 180) return 2;
    if (a < 270) return 3;
    return 4;
  }

  function referenceAngle(value) {
    var a = normalize(value);
    if (a <= 90) return round(a);
    if (a <= 180) return round(180 - a);
    if (a <= 270) return round(a - 180);
    return round(360 - a);
  }

  function ratios(value) {
    var a = normalize(value);
    var theta = rad(a);
    var s = Math.sin(theta);
    var c = Math.cos(theta);
    var t = Math.tan(theta);
    var q = quadrant(a);
    return {
      degrees: a,
      radians: round(theta),
      quadrant: q,
      referenceAngle: referenceAngle(a),
      sin: round(s),
      cos: round(c),
      tan: Math.abs(c) < 1e-12 ? null : round(t),
      csc: Math.abs(s) < 1e-12 ? null : round(1 / s),
      sec: Math.abs(c) < 1e-12 ? null : round(1 / c),
      cot: Math.abs(s) < 1e-12 ? null : round(c / s),
    };
  }

  function arcLength(radius, thetaDeg) {
    if (radius < 0) throw new Error('The radius cannot be negative.');
    var theta = rad(thetaDeg);
    return {
      radius: radius,
      thetaDeg: thetaDeg,
      thetaRad: round(theta),
      arcLength: round(radius * theta),
      sectorArea: round(0.5 * radius * radius * theta),
    };
  }

  function sectorArea(radius, thetaDeg) {
    return arcLength(radius, thetaDeg);
  }

  function unitCircle(thetaDeg) {
    var theta = rad(thetaDeg);
    return {
      degrees: normalize(thetaDeg),
      radians: round(theta),
      x: round(Math.cos(theta)),
      y: round(Math.sin(theta)),
    };
  }

  function standardAngle(thetaDeg) {
    var a = normalize(thetaDeg);
    var exact = {
      '0': { sin: '0', cos: '1', tan: '0' },
      '30': { sin: '1/2', cos: 'sqrt(3)/2', tan: '1/sqrt(3)' },
      '45': { sin: 'sqrt(2)/2', cos: 'sqrt(2)/2', tan: '1' },
      '60': { sin: 'sqrt(3)/2', cos: '1/2', tan: 'sqrt(3)' },
      '90': { sin: '1', cos: '0', tan: 'undefined' },
      '120': { sin: 'sqrt(3)/2', cos: '-1/2', tan: '-sqrt(3)' },
      '135': { sin: 'sqrt(2)/2', cos: '-sqrt(2)/2', tan: '-1' },
      '150': { sin: '1/2', cos: '-sqrt(3)/2', tan: '-1/sqrt(3)' },
      '180': { sin: '0', cos: '-1', tan: '0' },
      '210': { sin: '-1/2', cos: '-sqrt(3)/2', tan: '1/sqrt(3)' },
      '225': { sin: '-sqrt(2)/2', cos: '-sqrt(2)/2', tan: '1' },
      '240': { sin: '-sqrt(3)/2', cos: '-1/2', tan: 'sqrt(3)' },
      '270': { sin: '-1', cos: '0', tan: 'undefined' },
      '300': { sin: '-sqrt(3)/2', cos: '1/2', tan: '-sqrt(3)' },
      '315': { sin: '-sqrt(2)/2', cos: 'sqrt(2)/2', tan: '-1' },
      '330': { sin: '-1/2', cos: 'sqrt(3)/2', tan: '-1/sqrt(3)' },
      '360': { sin: '0', cos: '1', tan: '0' },
    };
    var key = String(round(a, 6));
    return {
      degrees: a,
      exact: exact[key] || null,
      decimal: ratios(a),
    };
  }

  function circlePoints(samples) {
    var n = Math.max(8, Math.min(720, Math.floor(samples || 120)));
    var points = [];
    for (var i = 0; i <= n; i += 1) {
      var theta = (i / n) * Math.PI * 2;
      points.push({ x: round(Math.cos(theta), 4), y: round(Math.sin(theta), 4) });
    }
    return { chart: 'line', points: points, unitCircle: true };
  }

  N.maths.trigFundamentals = {
    degToRad: degToRad,
    radToDeg: radToDeg,
    normalize: normalize,
    quadrant: quadrant,
    referenceAngle: referenceAngle,
    ratios: ratios,
    arcLength: arcLength,
    sectorArea: sectorArea,
    unitCircle: unitCircle,
    standardAngle: standardAngle,
    circlePoints: circlePoints,
    __params: {
      degToRad: ['value'],
      radToDeg: ['value'],
      normalize: ['value'],
      quadrant: ['value'],
      referenceAngle: ['value'],
      ratios: ['value'],
      arcLength: ['radius', 'thetaDeg'],
      sectorArea: ['radius', 'thetaDeg'],
      unitCircle: ['thetaDeg'],
      standardAngle: ['thetaDeg'],
      circlePoints: ['samples'],
    },
  };
})();
