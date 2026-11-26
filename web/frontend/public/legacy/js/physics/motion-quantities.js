/* Nerdlyy — distance vs displacement engine (pure, Node-testable).
   A walk is an ordered list of legs; each leg is {dx, dy} in metres
   (east/north positive) walked over dur seconds. Distance is the odometer
   (sum of leg lengths); displacement is the straight start->end vector.
   Average speed = distance / total time (scalar);
   average velocity = displacement / total time (vector). */
(function (N) {
  'use strict';

  var DEG = 180 / Math.PI;

  /** Build a leg, guarding duration against zero. */
  function leg(dx, dy, dur) {
    return { dx: dx, dy: dy, dur: Math.max(1e-6, dur == null ? 1 : dur) };
  }

  function legLen(l) { return Math.hypot(l.dx, l.dy); }

  /** Totals of a walk: distance, displacement, time, averages. */
  function totals(legs) {
    var dist = 0, x = 0, y = 0, t = 0;
    (legs || []).forEach(function (l) {
      dist += legLen(l);
      x += l.dx; y += l.dy; t += l.dur;
    });
    var dispMag = Math.hypot(x, y);
    var T = Math.max(t, 1e-9);
    var deg = (Math.atan2(y, x) * DEG + 360) % 360;
    return {
      distance: dist,
      dx: x, dy: y,
      dispMag: dispMag,
      dispDeg: deg,
      time: t,
      avgSpeed: dist / T,
      avgVelMag: dispMag / T,
      avgVelDeg: deg
    };
  }

  /** Position along the walk at time t (clamped to the end). */
  function positionAt(legs, t) {
    var rem = Math.max(0, t), x = 0, y = 0, dist = 0;
    var list = legs || [];
    for (var i = 0; i < list.length; i++) {
      var l = list[i];
      var len = legLen(l);
      if (rem <= l.dur) {
        var f = l.dur > 1e-9 ? rem / l.dur : 1;
        return {
          x: x + l.dx * f, y: y + l.dy * f,
          legIndex: i, legFrac: Math.min(1, f),
          distance: dist + len * f,
          done: false
        };
      }
      x += l.dx; y += l.dy; dist += len; rem -= l.dur;
    }
    return { x: x, y: y, legIndex: list.length - 1, legFrac: 1, distance: dist, done: true };
  }

  N.physics = N.physics || {};
  N.physics.motionQuantities = {
    leg: leg,
    legLen: legLen,
    totals: totals,
    positionAt: positionAt
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
