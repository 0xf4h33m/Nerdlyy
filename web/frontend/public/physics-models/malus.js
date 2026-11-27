/* Nerdlyy — Malus's law (pure physics): I = I0 cos^2(theta).
   Measurement-table generation, cos^2 fit verdict, and the inverse problem
   (deduce an unknown polarization angle from a transmission reading). */
(function (N) {
  'use strict';
  var D2R = Math.PI / 180;

  /** Transmitted fraction of already-polarized light: cos^2(theta). */
  function transmittedFraction(thetaDeg) {
    var c = Math.cos(thetaDeg * D2R);
    return c * c;
  }

  /** Transmitted intensity: I = I0 cos^2(theta). */
  function intensity(I0, thetaDeg) {
    return I0 * transmittedFraction(thetaDeg);
  }

  /** Measurement table 0..180 deg in step-degree steps: [{theta, frac}]. */
  function measurementTable(stepDeg) {
    var step = Math.max(1, Math.round(stepDeg || 5));
    var out = [], th;
    for (th = 0; th <= 180 + 1e-9; th += step) {
      out.push({ theta: Math.round(th), frac: transmittedFraction(th) });
    }
    return out;
  }

  /** Fit measured points [{theta, frac}] against cos^2(theta).
      Returns { n, rms, maxDev, verdict } with verdict 'consistent' | 'inconsistent'
      (threshold: rms <= 0.05 means data within 5% RMS of the cos^2 curve). */
  function fitResult(points) {
    if (!points || !points.length) return { n: 0, rms: 0, maxDev: 0, verdict: 'no data' };
    var sumSq = 0, maxDev = 0, i;
    for (i = 0; i < points.length; i++) {
      var p = points[i];
      var pred = transmittedFraction(p.theta);
      var dev = Math.abs((p.frac != null ? p.frac : 0) - pred);
      sumSq += dev * dev;
      if (dev > maxDev) maxDev = dev;
    }
    var rms = Math.sqrt(sumSq / points.length);
    return {
      n: points.length,
      rms: rms,
      maxDev: maxDev,
      verdict: rms <= 0.05 ? 'consistent' : 'inconsistent'
    };
  }

  /** Inverse problem: given transmitted fraction f, the analyzer-to-axis angle is
      acos(sqrt(f)). Returns degrees in [0, 90], or null for invalid f. */
  function deduceAngle(frac) {
    if (typeof frac !== 'number' || !isFinite(frac) || frac < 0 || frac > 1) return null;
    if (frac <= 0) return 90;
    if (frac >= 1) return 0;
    return Math.acos(Math.sqrt(frac)) / D2R;
  }

  N.physics = N.physics || {};
  N.physics.malus = {
    transmittedFraction: transmittedFraction,
    intensity: intensity,
    measurementTable: measurementTable,
    fitResult: fitResult,
    deduceAngle: deduceAngle
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
