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

  function inverse(name, x) {
    var key = String(name || 'asin').toLowerCase().replace('arc', '');
    var value;
    if (key === 'asin' || key === 'sin') {
      if (x < -1 || x > 1) throw new Error('Inverse sine needs an input between -1 and 1.');
      value = Math.asin(x);
    } else if (key === 'acos' || key === 'cos') {
      if (x < -1 || x > 1) throw new Error('Inverse cosine needs an input between -1 and 1.');
      value = Math.acos(x);
    } else if (key === 'atan' || key === 'tan') {
      value = Math.atan(x);
    } else {
      throw new Error('Choose asin, acos or atan.');
    }
    return { function: key, input: x, radians: round(value), degrees: round(deg(value)) };
  }

  function asin(x) { return inverse('asin', x); }
  function acos(x) { return inverse('acos', x); }
  function atan(x) { return inverse('atan', x); }

  function principal(fnName, x) {
    return inverse(fnName, x);
  }

  function composite(outer, inner, x) {
    var innerKey = String(inner || 'asin').toLowerCase().replace('arc', '');
    var angle = inverse(innerKey, x).radians;
    var outerKey = String(outer || 'sin').toLowerCase();
    var value;
    if (outerKey === 'sin') value = Math.sin(angle);
    else if (outerKey === 'cos') value = Math.cos(angle);
    else if (outerKey === 'tan') {
      if (Math.abs(Math.cos(angle)) < 1e-12) throw new Error('The tangent is undefined at this angle.');
      value = Math.tan(angle);
    } else throw new Error('Choose sin, cos or tan for the outer function.');
    return {
      expression: outerKey + '(' + innerKey + '(' + x + '))',
      innerAngleRad: round(angle),
      innerAngleDeg: round(deg(angle)),
      value: round(value),
    };
  }

  function identity(x) {
    var asinValue = inverse('asin', x).radians;
    var acosValue = inverse('acos', x).radians;
    var atanValue = Math.atan(x);
    return {
      input: x,
      asinPlusAcos: round(asinValue + acosValue),
      asinPlusAcosDeg: round(deg(asinValue + acosValue)),
      atanXPlusAtanReciprocal: x === 0 ? null : round(atanValue + Math.atan(1 / x)),
      tanOfAtan: round(Math.tan(atanValue)),
      sinOfAsin: round(Math.sin(asinValue)),
    };
  }

  function domainRange(fnName) {
    var key = String(fnName || 'asin').toLowerCase().replace('arc', '');
    if (key === 'asin' || key === 'sin') return { function: 'asin', domain: '[-1, 1]', range: '[-pi/2, pi/2]' };
    if (key === 'acos' || key === 'cos') return { function: 'acos', domain: '[-1, 1]', range: '[0, pi]' };
    if (key === 'atan' || key === 'tan') return { function: 'atan', domain: 'all real numbers', range: '(-pi/2, pi/2)' };
    throw new Error('Choose asin, acos or atan.');
  }

  function plot(fnName, xMin, xMax, samples) {
    var key = String(fnName || 'asin').toLowerCase().replace('arc', '');
    var n = Math.max(2, Math.min(2000, Math.floor(samples || 300)));
    var points = [];
    for (var i = 0; i < n; i += 1) {
      var x = xMin + ((xMax - xMin) * i) / (n - 1);
      if (key === 'asin' || key === 'sin') {
        if (x < -1 || x > 1) continue;
        points.push({ x: round(x, 4), y: round(deg(Math.asin(x)), 4) });
      } else if (key === 'acos' || key === 'cos') {
        if (x < -1 || x > 1) continue;
        points.push({ x: round(x, 4), y: round(deg(Math.acos(x)), 4) });
      } else if (key === 'atan' || key === 'tan') {
        points.push({ x: round(x, 4), y: round(deg(Math.atan(x)), 4) });
      } else throw new Error('Choose asin, acos or atan.');
    }
    return { chart: 'line', points: points, degrees: true, domainRange: domainRange(key) };
  }

  N.maths.inverseTrig = {
    asin: asin,
    acos: acos,
    atan: atan,
    principal: principal,
    composite: composite,
    identity: identity,
    domainRange: domainRange,
    plot: plot,
    __params: {
      asin: ['x'],
      acos: ['x'],
      atan: ['x'],
      principal: ['fnName', 'x'],
      composite: ['outer', 'inner', 'x'],
      identity: ['x'],
      domainRange: ['fnName'],
      plot: ['fnName', 'xMin', 'xMax', 'samples'],
    },
  };
})();
