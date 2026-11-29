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

  function ratioName(value) {
    var key = String(value || 'sin').toLowerCase();
    if (key === 'sin' || key === 'cos' || key === 'tan') return key;
    throw new Error('Choose sin, cos or tan.');
  }

  function principal(fnName, c) {
    var key = ratioName(fnName);
    var alpha;
    if (key === 'sin') {
      if (c < -1 || c > 1) throw new Error('Sine values must lie between -1 and 1.');
      alpha = Math.asin(c);
    } else if (key === 'cos') {
      if (c < -1 || c > 1) throw new Error('Cosine values must lie between -1 and 1.');
      alpha = Math.acos(c);
    } else {
      alpha = Math.atan(c);
    }
    return {
      function: key,
      value: c,
      principalRad: round(alpha),
      principalDeg: round(deg(alpha)),
    };
  }

  function sampleSolutions(key, alphaDeg) {
    var out = [];
    for (var n = -2; n <= 2; n += 1) {
      if (key === 'sin') out.push(round(180 * n + Math.pow(-1, n) * alphaDeg));
      else if (key === 'cos') out.push(round(360 * n + alphaDeg), round(360 * n - alphaDeg));
      else out.push(round(180 * n + alphaDeg));
    }
    return Array.from(new Set(out)).sort(function (a, b) { return a - b; });
  }

  function general(fnName, c) {
    var key = ratioName(fnName);
    var p = principal(key, c);
    var formula;
    if (key === 'sin') formula = 'x = 180n + (-1)^n (' + p.principalDeg + ') degrees';
    else if (key === 'cos') formula = 'x = 360n +/- (' + p.principalDeg + ') degrees';
    else formula = 'x = 180n + (' + p.principalDeg + ') degrees';
    return {
      function: key,
      principal: p,
      formula: formula,
      sample: sampleSolutions(key, p.principalDeg),
    };
  }

  function solveInterval(fnName, c, minDeg, maxDeg) {
    if (maxDeg <= minDeg) throw new Error('The upper bound must be greater than the lower bound.');
    var key = ratioName(fnName);
    var p = principal(key, c);
    var alpha = p.principalDeg;
    var out = [];
    var start = Math.floor((minDeg - 360) / 180) - 2;
    var end = Math.ceil((maxDeg + 360) / 180) + 2;
    for (var n = start; n <= end; n += 1) {
      if (key === 'sin') out.push(180 * n + Math.pow(-1, n) * alpha);
      else if (key === 'cos') {
        out.push(360 * n + alpha);
        out.push(360 * n - alpha);
      } else out.push(180 * n + alpha);
    }
    var unique = Array.from(new Set(out.map(function (value) { return round(value); })))
      .filter(function (value) { return value >= minDeg - 1e-9 && value <= maxDeg + 1e-9; })
      .sort(function (a, b) { return a - b; });
    return {
      function: key,
      value: c,
      interval: [minDeg, maxDeg],
      principal: p,
      solutions: unique,
      count: unique.length,
      formula: general(key, c).formula,
    };
  }

  function quadratic(ratio, a, b, c, minDeg, maxDeg) {
    var key = ratioName(ratio);
    if (maxDeg <= minDeg) throw new Error('The upper bound must be greater than the lower bound.');
    var roots = [];
    if (Math.abs(a) < 1e-12) {
      if (Math.abs(b) < 1e-12) throw new Error('The equation is not quadratic in the ratio.');
      roots.push(-c / b);
    } else {
      var d = b * b - 4 * a * c;
      if (d < -1e-12) return { function: key, discriminant: round(d), roots: [], solutions: [], note: 'No real roots for the ratio.' };
      if (Math.abs(d) <= 1e-12) roots.push(-b / (2 * a));
      else {
        roots.push((-b + Math.sqrt(d)) / (2 * a));
        roots.push((-b - Math.sqrt(d)) / (2 * a));
      }
    }
    var solutions = [];
    var detail = roots.map(function (root) {
      var valid = key === 'tan' ? true : root >= -1 - 1e-9 && root <= 1 + 1e-9;
      var values = [];
      if (valid) {
        values = solveInterval(key, root, minDeg, maxDeg).solutions;
        solutions = solutions.concat(values);
      }
      return { root: round(root), valid: valid, solutions: values };
    });
    solutions = Array.from(new Set(solutions.map(function (value) { return round(value); }))).sort(function (x, y) { return x - y; });
    return {
      function: key,
      discriminant: round(b * b - 4 * a * c),
      roots: detail,
      solutions: solutions,
      count: solutions.length,
    };
  }

  function multiple(k, c, minDeg, maxDeg) {
    if (!(k > 0)) throw new Error('The multiplier must be positive.');
    if (c < -1 || c > 1) throw new Error('Sine values must lie between -1 and 1.');
    var inner = solveInterval('sin', c, k * minDeg, k * maxDeg);
    var solutions = Array.from(new Set(inner.solutions.map(function (value) { return round(value / k); })))
      .filter(function (value) { return value >= minDeg - 1e-9 && value <= maxDeg + 1e-9; })
      .sort(function (a, b) { return a - b; });
    return {
      equation: 'sin(' + k + 'x) = ' + c,
      argumentInterval: [k * minDeg, k * maxDeg],
      argumentSolutions: inner.solutions,
      solutions: solutions,
      count: solutions.length,
    };
  }

  function phase(phiDeg, c, minDeg, maxDeg) {
    if (c < -1 || c > 1) throw new Error('Sine values must lie between -1 and 1.');
    var inner = solveInterval('sin', c, minDeg + phiDeg, maxDeg + phiDeg);
    var solutions = Array.from(new Set(inner.solutions.map(function (value) { return round(value - phiDeg); })))
      .filter(function (value) { return value >= minDeg - 1e-9 && value <= maxDeg + 1e-9; })
      .sort(function (a, b) { return a - b; });
    return {
      equation: 'sin(x + ' + phiDeg + ') = ' + c,
      phaseDeg: phiDeg,
      solutions: solutions,
      count: solutions.length,
    };
  }

  function unitCircleSolutions(fnName, c) {
    var key = ratioName(fnName);
    var p = principal(key, c);
    var angles;
    if (key === 'sin') angles = [p.principalDeg, 180 - p.principalDeg];
    else if (key === 'cos') angles = [p.principalDeg, 360 - p.principalDeg];
    else angles = [p.principalDeg, p.principalDeg + 180];
    angles = Array.from(new Set(angles.map(function (value) { return round(value); })));
    var points = angles.map(function (angle) {
      return {
        x: round(Math.cos(rad(angle)), 4),
        y: round(Math.sin(rad(angle)), 4),
        label: angle + ' deg',
      };
    });
    return {
      function: key,
      value: c,
      angles: angles,
      points: points,
      chart: 'scatter',
      unitCircle: true,
    };
  }

  N.maths.trigEquations = {
    principal: principal,
    general: general,
    solveInterval: solveInterval,
    quadratic: quadratic,
    multiple: multiple,
    phase: phase,
    unitCircleSolutions: unitCircleSolutions,
    __params: {
      principal: ['fnName', 'c'],
      general: ['fnName', 'c'],
      solveInterval: ['fnName', 'c', 'minDeg', 'maxDeg'],
      quadratic: ['ratio', 'a', 'b', 'c', 'minDeg', 'maxDeg'],
      multiple: ['k', 'c', 'minDeg', 'maxDeg'],
      phase: ['phiDeg', 'c', 'minDeg', 'maxDeg'],
      unitCircleSolutions: ['fnName', 'c'],
    },
  };
})();
