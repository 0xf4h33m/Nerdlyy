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

  function fnOf(name) {
    var key = String(name || 'sin').toLowerCase();
    if (key === 'sin') return { key: 'sin', f: Math.sin, base: 360, amplitude: true, asymptotes: null };
    if (key === 'cos') return { key: 'cos', f: Math.cos, base: 360, amplitude: true, asymptotes: null };
    if (key === 'tan') return { key: 'tan', f: Math.tan, base: 180, amplitude: false, asymptotes: 'cos' };
    if (key === 'sec') return { key: 'sec', f: function (t) { return 1 / Math.cos(t); }, base: 360, amplitude: false, asymptotes: 'cos' };
    if (key === 'csc') return { key: 'csc', f: function (t) { return 1 / Math.sin(t); }, base: 360, amplitude: false, asymptotes: 'sin' };
    if (key === 'cot') return { key: 'cot', f: function (t) { return Math.cos(t) / Math.sin(t); }, base: 180, amplitude: false, asymptotes: 'sin' };
    throw new Error('Choose sin, cos, tan, sec, csc or cot.');
  }

  function features(fnName, A, B, C, D) {
    if (B === 0) throw new Error('B must not be zero.');
    var meta = fnOf(fnName);
    var period = meta.base / Math.abs(B);
    var phase = -C / B;
    var result = {
      function: meta.key,
      A: A,
      B: B,
      C: C,
      D: D,
      amplitude: meta.amplitude ? Math.abs(A) : null,
      period: round(period),
      phaseShift: round(phase),
      verticalShift: D,
      equation: 'y = ' + A + ' ' + meta.key + '(' + B + 'x + ' + C + ') + ' + D,
    };
    if (meta.amplitude) {
      result.range = [round(D - Math.abs(A)), round(D + Math.abs(A))];
    } else if (meta.key === 'tan' || meta.key === 'cot') {
      result.range = 'all real numbers';
    } else {
      result.range = '(-infinity, ' + round(D - Math.abs(A)) + '] union [' + round(D + Math.abs(A)) + ', infinity)';
    }
    return result;
  }

  function asymptotes(meta, B, C, xMin, xMax) {
    if (!meta.asymptotes) return [];
    var out = [];
    var base = meta.asymptotes === 'cos' ? 90 : 0;
    for (var n = -40; n <= 40; n += 1) {
      var angle = base + 180 * n;
      var x = (angle - C) / B;
      if (x >= xMin && x <= xMax) out.push(round(x, 4));
    }
    return out.sort(function (a, b) { return a - b; });
  }

  function sample(fnName, A, B, C, D, xMin, xMax, samples) {
    if (xMax <= xMin) throw new Error('xMax must be greater than xMin.');
    var meta = fnOf(fnName);
    var info = features(fnName, A, B, C, D);
    var n = Math.max(2, Math.min(4000, Math.floor(samples || 480)));
    var points = [];
    for (var i = 0; i < n; i += 1) {
      var x = xMin + ((xMax - xMin) * i) / (n - 1);
      var angle = rad(B * x + C);
      var y = A * meta.f(angle) + D;
      if (!Number.isFinite(y) || Math.abs(y) > 1e6) continue;
      points.push({ x: round(x, 4), y: round(y, 4) });
    }
    return {
      chart: 'line',
      points: points,
      asymptotes: asymptotes(meta, B, C, xMin, xMax),
      features: info,
    };
  }

  function keyPoints(fnName, A, B, C, D) {
    var meta = fnOf(fnName);
    var info = features(fnName, A, B, C, D);
    var start = info.phaseShift;
    var period = info.period;
    var fractions = meta.key === 'tan' || meta.key === 'cot' ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.25, 0.5, 0.75, 1];
    var points = fractions.map(function (fraction) {
      var x = start + fraction * period;
      var y = A * meta.f(rad(B * x + C)) + D;
      return { x: round(x), y: Number.isFinite(y) && Math.abs(y) < 1e6 ? round(y) : null };
    });
    return { features: info, points: points };
  }

  function reciprocal(fnName, A, B, C, D, xMin, xMax, samples) {
    var key = String(fnName || 'sec').toLowerCase();
    var map = { sin: 'csc', cos: 'sec', tan: 'cot' };
    var target = map[key] || key;
    return sample(target, A, B, C, D, xMin, xMax, samples);
  }

  function unitCircle(thetaDeg) {
    var theta = rad(thetaDeg);
    return { degrees: thetaDeg, x: round(Math.cos(theta)), y: round(Math.sin(theta)) };
  }

  N.maths.trigGraphs = {
    features: features,
    sample: sample,
    keyPoints: keyPoints,
    reciprocal: reciprocal,
    unitCircle: unitCircle,
    __params: {
      features: ['fnName', 'A', 'B', 'C', 'D'],
      sample: ['fnName', 'A', 'B', 'C', 'D', 'xMin', 'xMax', 'samples'],
      keyPoints: ['fnName', 'A', 'B', 'C', 'D'],
      reciprocal: ['fnName', 'A', 'B', 'C', 'D', 'xMin', 'xMax', 'samples'],
      unitCircle: ['thetaDeg'],
    },
  };
})();
