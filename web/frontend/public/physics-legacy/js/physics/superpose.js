/* Nerdlyy — superposition and two-source interference physics (pure).
   The superposition principle y = y₁ + y₂ evaluated point by point, the
   resultant amplitude A_r = √(A₁² + A₂² + 2A₁A₂ cos Δφ), and the
   two-source path difference |r₁ − r₂| with the constructive (mλ) and
   destructive ((m + ½)λ) verdicts. No DOM, no canvas — Node-testable. */
(function (N) {
  'use strict';

  /** A wave spec is {A, k, w, phi}: y = A sin(kx − ωt + φ). */
  function yOf(wv, x, t) { return wv.A * Math.sin(wv.k * x - wv.w * t + (wv.phi || 0)); }

  /** The superposition principle: y_result = y₁ + y₂ at one point and time. */
  function ySum(w1, w2, x, t) { return yOf(w1, x, t) + yOf(w2, x, t); }

  /** Sampled resultant from x0 to x1 at time t → [{x, y}], n + 1 points. */
  function sumPoints(w1, w2, t, x0, x1, n) {
    var pts = [], nx = Math.max(2, n | 0);
    for (var i = 0; i <= nx; i++) {
      var x = x0 + (x1 - x0) * i / nx;
      pts.push({ x: x, y: ySum(w1, w2, x, t) });
    }
    return pts;
  }

  /** Resultant amplitude of two equal-frequency sinusoids separated by a
      phase difference Δφ: A_r = √(A₁² + A₂² + 2A₁A₂ cos Δφ).
      Δφ = 0 → A₁ + A₂ (constructive); Δφ = π → |A₁ − A₂| (destructive). */
  function resultantAmplitude(A1, A2, dphi) {
    return Math.sqrt(A1 * A1 + A2 * A2 + 2 * A1 * A2 * Math.cos(dphi));
  }

  /** Distances r₁, r₂ and path difference |r₁ − r₂| from two sources to a
      probe point (all positions in m). */
  function pathDifference(s1x, s1y, s2x, s2y, px, py) {
    var r1 = Math.hypot(px - s1x, py - s1y);
    var r2 = Math.hypot(px - s2x, py - s2y);
    return { r1: r1, r2: r2, delta: Math.abs(r1 - r2) };
  }

  /** Classify a path difference Δ against wavelength λ (tol in wavelengths):
      constructive when Δ ≈ m λ, destructive when Δ ≈ (m + ½) λ. */
  function verdict(delta, lambda, tol) {
    var t = tol == null ? 0.06 : tol;
    if (!(lambda > 0) || !isFinite(delta)) return { type: 'none', m: null, ratio: 0 };
    var ratio = delta / lambda;
    var mC = Math.round(ratio);            // nearest whole number of wavelengths
    var mH = Math.round(ratio - 0.5);      // nearest half-integer order
    if (Math.abs(ratio - mC) <= t) return { type: 'constructive', m: mC, ratio: ratio };
    if (Math.abs(ratio - (mH + 0.5)) <= t) return { type: 'destructive', m: mH, ratio: ratio };
    return { type: 'intermediate', m: null, ratio: ratio };
  }

  N.physics = N.physics || {};
  N.physics.superpose = {
    yOf: yOf,
    ySum: ySum,
    sumPoints: sumPoints,
    resultantAmplitude: resultantAmplitude,
    pathDifference: pathDifference,
    verdict: verdict
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
