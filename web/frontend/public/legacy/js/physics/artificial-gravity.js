/* Nerdlyy — artificial gravity physics (pure): g_art = ω²r = 4π²r/T²,
   design period T = 2π√(r/g), rim speed, Coriolis and head-foot gradient,
   plus the analytic "drop test" for a ball released from an inner platform.
   Honest model: this is centripetal reaction, not gravity. No DOM/canvas. */
(function (N) {
  'use strict';
  var TWO_PI = 2 * Math.PI;

  /* the simulated gravity of a rotating habitat */
  function gArtFromOmega(w, r) { return w * w * r; }
  function gArtFromPeriod(T, r) { return T > 0 ? 4 * Math.PI * Math.PI * r / (T * T) : Infinity; }
  function omegaFromPeriod(T) { return T > 0 ? TWO_PI / T : Infinity; }
  function periodFromOmega(w) { return w > 0 ? TWO_PI / w : Infinity; }
  function rimSpeed(w, r) { return w * r; }

  /* design: period (and ω) needed for a target apparent gravity */
  function periodForG(r, g) { return g > 0 ? TWO_PI * Math.sqrt(r / g) : Infinity; }
  function omegaForG(r, g) { return g > 0 ? Math.sqrt(g / r) : Infinity; }

  /* rotating-frame side effects */
  function coriolisAccel(w, u) { return 2 * w * u; }        /* for motion at speed u */
  function headFootGradient(w, height) { return w * w * height; } /* Δg across a person */

  /* drop test: ball released at radius r0 (inner platform) with the platform's
     tangential speed travels straight; the rim keeps rotating. Analytic. */
  function dropTest(omega, r0, R) {
    if (omega <= 0 || r0 <= 0 || R <= r0) return null;
    var h = Math.sqrt(R * R - r0 * r0);        /* straight-line distance to rim */
    var t = h / (omega * r0);                  /* flight time */
    var phiImpact = Math.atan2(h, r0);         /* world angle of impact point */
    var deflection = phiImpact - omega * t;    /* station-frame angle (negative = antispinward) */
    return {
      t: t,
      phiImpact: phiImpact,
      deflection: deflection,
      deflectionDeg: deflection * 180 / Math.PI
    };
  }

  N.physics = N.physics || {};
  N.physics.artificialGravity = {
    gArtFromOmega: gArtFromOmega,
    gArtFromPeriod: gArtFromPeriod,
    omegaFromPeriod: omegaFromPeriod,
    periodFromOmega: periodFromOmega,
    rimSpeed: rimSpeed,
    periodForG: periodForG,
    omegaForG: omegaForG,
    coriolisAccel: coriolisAccel,
    headFootGradient: headFootGradient,
    dropTest: dropTest
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
