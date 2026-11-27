/* Nerdlyy — electric potential engine (pure). ONE engine, TWO lab pages:
   labs/epotential.html (mode 'potential': equipotential map, voltmeter
   probe, W = q dV) and labs/potential-gradient.html (mode 'gradient':
   parallel plates and point charge, step-probe readings, E = -dV/dr).
   V = sum of k q / r (a SCALAR sum), potential difference, work, the
   linear potential between parallel plates (E = V/d) and the gradient
   relation E = -dV/dr computed from finite readings. SI units (V, V/m, J).
   No DOM, no canvas — Node-testable. */
(function (N) {
  'use strict';

  var K = 8.99e9;        // N m^2 / C^2
  var RMIN = 1e-3;       // m, guard radius around a point charge

  /** Potential of one point charge q at (sx, sy), evaluated at (x, y):
      V = k q / r (signed scalar, volts). */
  function potentialOfCharge(q, sx, sy, x, y) {
    var r = Math.hypot(x - sx, y - sy);
    if (r < RMIN) r = RMIN;
    return K * q / r;
  }

  /** Net potential at (x, y): the SCALAR sum of the k q_i / r_i terms. */
  function potentialAt(charges, x, y) {
    var v = 0;
    for (var i = 0; i < charges.length; i++) {
      var c = charges[i];
      v += potentialOfCharge(c.q, c.x, c.y, x, y);
    }
    return v;
  }

  /** Work done by the field on a test charge q moved from point 1 to
      point 2: W = q (V1 - V2). Positive W means the field pushed the
      charge "downhill" (like-charge repulsion spreading out). */
  function workDone(qTest, charges, x1, y1, x2, y2) {
    var v1 = potentialAt(charges, x1, y1);
    var v2 = potentialAt(charges, x2, y2);
    return { w: qTest * (v1 - v2), v1: v1, v2: v2, dv: v2 - v1 };
  }

  /** Potential between parallel plates: left plate at V0, right plate at
      0, separated by d. V(x) falls LINEARLY from V0 to 0 across the gap;
      constant V0 to the left of the gap and 0 to the right. */
  function platesPotential(x, V0, d) {
    if (!(d > 0)) return 0;
    if (x <= 0) return V0;
    if (x >= d) return 0;
    return V0 * (1 - x / d);
  }

  /** Uniform field between parallel plates: E = V / d (V/m). */
  function platesField(V0, d) {
    if (!(d > 0)) return 0;
    return V0 / d;
  }

  /** Field from two consecutive potential readings a distance dr apart
      along the drift direction: E = -dV/dr = -(V2 - V1)/dr.
      Positive E means V falls in the +dr direction. */
  function gradientFromReadings(v1, v2, dr) {
    if (!(dr > 0)) return 0;
    return -(v2 - v1) / dr;
  }

  /** Field vector from the potential by central differences:
      E = -grad V with h the sample spacing. Compare with the direct
      Coulomb field — they must agree. Returns {x, y, mag} in V/m. */
  function fieldFromPotential(charges, x, y, h) {
    var hh = h > 0 ? h : 1e-3;
    var dvdx = (potentialAt(charges, x + hh, y) - potentialAt(charges, x - hh, y)) / (2 * hh);
    var dvdy = (potentialAt(charges, x, y + hh) - potentialAt(charges, x, y - hh)) / (2 * hh);
    return { x: -dvdx, y: -dvdy, mag: Math.hypot(dvdx, dvdy) };
  }

  /** Sample V along a line for the profile graph.
      Returns [{x, v}, ...] with n + 1 points from x0 to x1. */
  function profilePoints(charges, y, x0, x1, n) {
    var pts = [], nx = Math.max(2, n | 0);
    for (var i = 0; i <= nx; i++) {
      var x = x0 + (x1 - x0) * i / nx;
      pts.push({ x: x, v: potentialAt(charges, x, y) });
    }
    return pts;
  }

  N.physics = N.physics || {};
  N.physics.epot = {
    K: K, RMIN: RMIN,
    potentialOfCharge: potentialOfCharge,
    potentialAt: potentialAt,
    workDone: workDone,
    platesPotential: platesPotential,
    platesField: platesField,
    gradientFromReadings: gradientFromReadings,
    fieldFromPotential: fieldFromPotential,
    profilePoints: profilePoints
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
