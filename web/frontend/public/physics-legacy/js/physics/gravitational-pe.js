/* Nerdlyy — gravitational potential energy physics (pure): near-Earth mgh,
   the absolute U = −GMm/r with zero at infinity, exact changes, surface g,
   and the reconciliation between the two formulas. No DOM/canvas. */
(function (N) {
  'use strict';

  var PLANETS = {
    earth: { name: 'Earth', GM: 3.986e14, R: 6.371e6, g: 9.8 },
    moon: { name: 'Moon', GM: 4.90e12, R: 1.737e6, g: 1.62 },
    mars: { name: 'Mars', GM: 4.282e13, R: 3.3895e6, g: 3.71 }
  };

  /** Near-Earth change: ΔU = m g h (reference level arbitrary). */
  function nearEarth(m, g, h) { return m * g * h; }

  /** Absolute potential energy: U = −GMm/r, zero at infinite separation. */
  function absoluteU(GM, m, r) {
    if (!(r > 0)) return NaN;
    return -(GM * m) / r;
  }

  /** Exact change lifting from r1 to r2: ΔU = GMm(1/r₁ − 1/r₂). */
  function deltaUExact(GM, m, r1, r2) {
    if (!(r1 > 0) || !(r2 > 0)) return NaN;
    return GM * m * (1 / r1 - 1 / r2);
  }

  /** Gravitational field strength at distance r: g = GM/r². */
  function gAt(GM, r) {
    if (!(r > 0)) return NaN;
    return GM / (r * r);
  }

  /** The near-Earth formula transplanted into the absolute convention:
      U_line(h) = −GMm/R + m g h. With g = GM/R² this line is exactly
      tangent to U(r) at the surface. */
  function mghLineU(GM, m, R, g, h) {
    return absoluteU(GM, m, R) + m * g * h;
  }

  /** Relative error of mgh (using surface g) against the exact lift cost,
      as a fraction: (mgh − exact)/exact. Tiny while h ≪ R. */
  function mghError(GM, m, R, h) {
    var exact = deltaUExact(GM, m, R, R + h);
    var approx = m * gAt(GM, R) * h;
    if (Math.abs(exact) < 1e-30) return 0;
    return (approx - exact) / exact;
  }

  N.physics = N.physics || {};
  N.physics.gravPE = {
    PLANETS: PLANETS,
    nearEarth: nearEarth,
    absoluteU: absoluteU,
    deltaUExact: deltaUExact,
    gAt: gAt,
    mghLineU: mghLineU,
    mghError: mghError
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
