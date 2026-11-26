/* Nerdlyy — instrument reading physics (pure).
   Vernier caliper (least count 0.01 cm), micrometer screw gauge (least count
   0.01 mm) and a measuring cylinder (2 mL graduations), with zero-error
   correction. All arithmetic uses integer units of the least count so no
   floating-point drift can move a reading. No DOM, no canvas. */
(function (N) {
  'use strict';

  var VERNIER_LC = 0.01;   // cm  (10 vernier divisions span 9 mm)
  var VERNIER_DIV = 0.09;  // cm  spacing of one vernier division
  var MICRO_LC = 0.01;     // mm  (50 thimble divisions per 0.5 mm revolution)
  var MICRO_TURN = 0.5;    // mm  spindle advance per thimble revolution
  var CYL_LC = 2;          // mL  one graduation of the cylinder

  var TOL = { vernier: 0.005, micro: 0.005, cylinder: 1 };

  /* ---------- deterministic RNG (mulberry32) for reproducible tests ---------- */
  function makeRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- vernier caliper ----------
     raw reading R (cm) = main-scale mark + coinciding division x LC.
     Internal arithmetic in units of 0.01 cm (integers). */
  function vernierParts(rawCm) {
    var r = Math.round(rawCm * 100);            // integer count of 0.01 cm
    var mainU = Math.floor(r / 10) * 10;        // main-scale mark left of vernier zero
    var div = r - mainU;                        // coinciding vernier division, 0..9
    return { main: mainU / 100, div: div, raw: r / 100, lc: VERNIER_LC };
  }
  function vernierFromParts(mainCm, div) {
    return (Math.round(mainCm * 100) + (div | 0)) / 100;
  }

  /* ---------- micrometer screw gauge ----------
     raw reading (mm) = sleeve mark (0.5 mm grid) + thimble division x 0.01 mm.
     Internal arithmetic in units of 0.01 mm. */
  function microParts(rawMm) {
    var r = Math.round(rawMm * 100);            // integer count of 0.01 mm
    var sleeveU = Math.floor(r / 50) * 50;      // sleeve mark (0.5 mm grid)
    var thimble = r - sleeveU;                  // thimble division, 0..49
    return { sleeve: sleeveU / 100, thimble: thimble, raw: r / 100, lc: MICRO_LC };
  }
  function microFromParts(sleeveMm, thimble) {
    return (Math.round(sleeveMm * 100) + (thimble | 0)) / 100;
  }

  /* ---------- zero error ----------
     Zero error is what the instrument displays with its faces closed.
     true value = raw reading - zero error. */
  function applyZeroError(raw, zeroError) {
    return raw - zeroError;
  }

  /* ---------- measuring cylinder ----------
     Read at the bottom of the meniscus; graduations every 2 mL. */
  function cylinderReading(levelMl) {
    var v = Math.round(levelMl / CYL_LC) * CYL_LC;
    return { value: v, lc: CYL_LC };
  }

  /* ---------- answer checking ---------- */
  function checkAnswer(student, truth, tol) {
    var t = tol == null ? 0.005 : tol;
    var d = Math.abs(student - truth);
    return { ok: d <= t + 1e-9, diff: student - truth };
  }

  /* ---------- random problem generation ---------- */
  function randomZeroError(rng, lc, maxSteps) {
    var sign = rng() < 0.5 ? -1 : 1;
    var steps = 1 + Math.floor(rng() * maxSteps);
    return sign * steps * lc;
  }

  /** Vernier: unknown object between 0.8 and 4.2 cm, optional zero error. */
  function randomVernier(opts) {
    opts = opts || {};
    var r = opts.rng || Math.random;
    var min = opts.min != null ? opts.min : 0.8;
    var max = opts.max != null ? opts.max : 4.2;
    var t100 = Math.round((min + r() * (max - min)) * 100);
    var ze = 0;
    if (opts.zeroError != null) ze = Math.round(opts.zeroError * 100) / 100;
    else if (opts.withZeroError && r() < 0.6) ze = randomZeroError(r, VERNIER_LC, 5);
    return {
      tool: 'vernier', unit: 'cm', lc: VERNIER_LC,
      trueValue: t100 / 100, zeroError: ze,
      raw: (t100 + Math.round(ze * 100)) / 100
    };
  }

  /** Micrometer: unknown wire between 1.0 and 9.5 mm, optional zero error. */
  function randomMicrometer(opts) {
    opts = opts || {};
    var r = opts.rng || Math.random;
    var min = opts.min != null ? opts.min : 1.0;
    var max = opts.max != null ? opts.max : 9.5;
    var t100 = Math.round((min + r() * (max - min)) * 100);
    var ze = 0;
    if (opts.zeroError != null) ze = Math.round(opts.zeroError * 100) / 100;
    else if (opts.withZeroError && r() < 0.6) ze = randomZeroError(r, MICRO_LC, 4);
    return {
      tool: 'micro', unit: 'mm', lc: MICRO_LC,
      trueValue: t100 / 100, zeroError: ze,
      raw: (t100 + Math.round(ze * 100)) / 100
    };
  }

  /** Cylinder: random level between 12 and 88 mL, snapped to 2 mL. */
  function randomCylinder(opts) {
    opts = opts || {};
    var r = opts.rng || Math.random;
    var min = opts.min != null ? opts.min : 12;
    var max = opts.max != null ? opts.max : 88;
    var v = Math.round((min + r() * (max - min)) / CYL_LC) * CYL_LC;
    return { tool: 'cylinder', unit: 'mL', lc: CYL_LC, trueValue: v, zeroError: 0, raw: v };
  }

  N.physics = N.physics || {};
  N.physics.instruments = {
    VERNIER_LC: VERNIER_LC, VERNIER_DIV: VERNIER_DIV,
    MICRO_LC: MICRO_LC, MICRO_TURN: MICRO_TURN, CYL_LC: CYL_LC,
    TOL: TOL,
    makeRng: makeRng,
    vernierParts: vernierParts,
    vernierFromParts: vernierFromParts,
    microParts: microParts,
    microFromParts: microFromParts,
    applyZeroError: applyZeroError,
    cylinderReading: cylinderReading,
    checkAnswer: checkAnswer,
    randomVernier: randomVernier,
    randomMicrometer: randomMicrometer,
    randomCylinder: randomCylinder
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
