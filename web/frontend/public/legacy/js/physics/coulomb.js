/* Nerdlyy — Coulomb's law physics (pure).
   F = k q1 q2 / r^2 with k = 8.99e9 N m^2 / C^2, the force as a vector on
   a chosen charge, superposition over any number of charges, and the
   comparison with Newtonian gravity F = G m1 m2 / r^2. SI units throughout.
   No DOM, no canvas — Node-testable. */
(function (N) {
  'use strict';

  var K = 8.99e9;        // Coulomb constant, N m^2 / C^2
  var G = 6.674e-11;     // gravitational constant, N m^2 / kg^2
  var RMIN = 1e-4;       // m, minimum separation guard (sub-millimetre)

  /** Signed Coulomb magnitude: positive = repulsive (like charges),
      negative = attractive (unlike charges). */
  function forceSigned(q1, q2, r) {
    if (!(r > 0)) return 0;
    return K * q1 * q2 / (r * r);
  }

  /** Coulomb force magnitude |k q1 q2 / r^2| (always positive). */
  function forceMag(q1, q2, r) {
    return Math.abs(forceSigned(q1, q2, r));
  }

  /** Vector force on the charge at (x, y) due to a single source charge at
      (sx, sy): F = k q t s (r_t - r_s) / |r_t - r_s|^3.
      Returns {x, y, mag} in newtons. */
  function forceOnTarget(qTarget, x, y, qSource, sx, sy) {
    var dx = x - sx, dy = y - sy;
    var r2 = dx * dx + dy * dy;
    if (r2 < RMIN * RMIN) return { x: 0, y: 0, mag: 0 };
    var r = Math.sqrt(r2);
    var f = K * qTarget * qSource / (r2 * r);
    return { x: f * dx, y: f * dy, mag: Math.abs(f) * r };
  }

  /** Net force on charges[idx] from all other charges (superposition).
      charges: [{q, x, y}, ...]. Returns {x, y, mag}. */
  function netForce(charges, idx) {
    var t = charges[idx], fx = 0, fy = 0;
    for (var i = 0; i < charges.length; i++) {
      if (i === idx) continue;
      var f = forceOnTarget(t.q, t.x, t.y, charges[i].q, charges[i].x, charges[i].y);
      fx += f.x; fy += f.y;
    }
    return { x: fx, y: fy, mag: Math.hypot(fx, fy) };
  }

  /** Newtonian gravity magnitude between two point masses. */
  function gravityMag(m1, m2, r) {
    if (!(r > 0)) return 0;
    return G * m1 * m2 / (r * r);
  }

  /** Ratio of electrostatic to gravitational force for the same pair at the
      same separation: F_e / F_g = k q1 q2 / (G m1 m2). */
  function forceRatio(q1, m1, q2, m2) {
    var denom = G * m1 * m2;
    if (denom === 0) return Infinity;
    return K * q1 * q2 / denom;
  }

  /** Sample F(r) over [r0, r1] for the log F - log r plot.
      Returns [{x: log10 r, y: log10 F}, ...], n + 1 points. */
  function logSample(q1, q2, r0, r1, n) {
    var pts = [], nx = Math.max(2, n | 0);
    for (var i = 0; i <= nx; i++) {
      var r = r0 * Math.pow(r1 / r0, i / nx);
      var f = forceMag(q1, q2, r);
      pts.push({ x: Math.log10(r), y: f > 0 ? Math.log10(f) : -12 });
    }
    return pts;
  }

  /** Acceleration a = F/m of a body of mass m under force vector F. */
  function acceleration(fx, fy, m) {
    if (!(m > 0)) return { x: 0, y: 0 };
    return { x: fx / m, y: fy / m };
  }

  N.physics = N.physics || {};
  N.physics.coulomb = {
    K: K, G: G, RMIN: RMIN,
    forceSigned: forceSigned,
    forceMag: forceMag,
    forceOnTarget: forceOnTarget,
    netForce: netForce,
    gravityMag: gravityMag,
    forceRatio: forceRatio,
    logSample: logSample,
    acceleration: acceleration
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
