/* Nerdlyy — orbital motion physics (pure): circular-orbit formulas, Kepler's
   third law, geostationary radius, orbit shape descriptors, and a symplectic
   leapfrog (kick-drift-kick) integrator for F = GMm/r². No DOM/canvas. */
(function (N) {
  'use strict';

  var GM_EARTH = 3.986e14;          /* m³/s² — standard gravitational parameter */
  var R_EARTH = 6.371e6;            /* m — mean Earth radius */
  var SIDEREAL_DAY = 86164;         /* s — one rotation vs the stars */

  /* circular-orbit kinematics */
  function vCirc(GM, r) { return r > 0 ? Math.sqrt(GM / r) : NaN; }
  function periodCirc(GM, r) { return 2 * Math.PI * Math.sqrt(r * r * r / GM); }
  function gravityAt(GM, r) { return r > 0 ? GM / (r * r) : Infinity; }

  /* Kepler III solved for the radius matching a period (geostationary) */
  function radiusForPeriod(GM, T) { return Math.pow(GM * T * T / (4 * Math.PI * Math.PI), 1 / 3); }
  function geoRadius() { return radiusForPeriod(GM_EARTH, SIDEREAL_DAY); }

  /* gravitational acceleration vector at (x, y) */
  function accel(GM, x, y) {
    var r2 = x * x + y * y, r = Math.sqrt(r2);
    if (r < 1e-6) return { ax: 0, ay: 0 };
    var k = -GM / (r2 * r);
    return { ax: k * x, ay: k * y };
  }

  /* leapfrog kick-drift-kick: symplectic, conserves energy to O(dt²).
     state = {x, y, vx, vy}; returns a NEW state (no mutation). */
  function step(GM, s, dt) {
    var a1 = accel(GM, s.x, s.y);
    var vxh = s.vx + 0.5 * a1.ax * dt, vyh = s.vy + 0.5 * a1.ay * dt;
    var x = s.x + vxh * dt, y = s.y + vyh * dt;
    var a2 = accel(GM, x, y);
    return {
      x: x, y: y,
      vx: vxh + 0.5 * a2.ax * dt,
      vy: vyh + 0.5 * a2.ay * dt
    };
  }

  /* orbit descriptors from a state (specific quantities) */
  function specificEnergy(GM, s) {
    var r = Math.hypot(s.x, s.y), v2 = s.vx * s.vx + s.vy * s.vy;
    return 0.5 * v2 - GM / r;
  }
  function specificAngularMomentum(s) { return s.x * s.vy - s.y * s.vx; }
  function semiMajorAxis(GM, s) {
    var E = specificEnergy(GM, s);
    return E < 0 ? -GM / (2 * E) : Infinity;          /* hyperbolic: unbound */
  }
  function eccentricity(GM, s) {
    var E = specificEnergy(GM, s), h = specificAngularMomentum(s);
    var v = 1 + 2 * E * h * h / (GM * GM);
    return v >= 0 ? Math.sqrt(v) : NaN;
  }
  function periodFromState(GM, s) {
    var a = semiMajorAxis(GM, s);
    return isFinite(a) ? 2 * Math.PI * Math.sqrt(a * a * a / GM) : Infinity;
  }

  N.physics = N.physics || {};
  N.physics.orbitalMotion = {
    GM_EARTH: GM_EARTH,
    R_EARTH: R_EARTH,
    SIDEREAL_DAY: SIDEREAL_DAY,
    vCirc: vCirc,
    periodCirc: periodCirc,
    gravityAt: gravityAt,
    radiusForPeriod: radiusForPeriod,
    geoRadius: geoRadius,
    accel: accel,
    step: step,
    specificEnergy: specificEnergy,
    specificAngularMomentum: specificAngularMomentum,
    semiMajorAxis: semiMajorAxis,
    eccentricity: eccentricity,
    periodFromState: periodFromState
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
