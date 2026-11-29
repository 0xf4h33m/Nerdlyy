/* Nerdlyy — variable-force (spring) work physics (pure).
   Hooke region F = kx up to the elastic limit xL; beyond it the
   force–extension curve flattens to a quarter of the stiffness
   (a simple yielding model). Work = area under the F–x curve,
   available analytically and by trapezoid integration. */
(function (N) {
  'use strict';

  /** Force needed to hold the spring at extension x.
      Hooke's law F = k x for x <= xL; softened slope k/4 beyond. */
  function forceAt(k, x, xL) {
    if (x <= xL) return k * x;
    return k * xL + 0.25 * k * (x - xL);
  }

  /** Naive Hooke work ½kx² — what the formula claims for any x. */
  function hookeWork(k, x) {
    return 0.5 * k * x * x;
  }

  /** Exact work to stretch from 0 to x (area under the piecewise curve):
      within the limit: ½kx²;
      beyond: ½k xL² + k xL (x − xL) + (k/8)(x − xL)². */
  function workTo(k, x, xL) {
    if (x <= xL) return 0.5 * k * x * x;
    var e = x - xL;
    return 0.5 * k * xL * xL + k * xL * e + 0.125 * k * e * e;
  }

  /** Numerical trapezoid area under F(x) from 0 to x with n slices.
      Independent cross-check for the analytic result. */
  function workNumerical(k, x, xL, n) {
    n = n || 2000;
    if (x <= 0) return 0;
    var h = x / n, sum = 0;
    for (var i = 0; i < n; i++) {
      var xa = i * h, xb = xa + h;
      sum += 0.5 * (forceAt(k, xa, xL) + forceAt(k, xb, xL)) * h;
    }
    return sum;
  }

  /** Average force over the stretch 0 → x (useful sanity readout). */
  function averageForce(k, x, xL) {
    if (x <= 0) return 0;
    return workTo(k, x, xL) / x;
  }

  N.physics = N.physics || {};
  N.physics['variable-force'] = {
    forceAt: forceAt,
    hookeWork: hookeWork,
    workTo: workTo,
    workNumerical: workNumerical,
    averageForce: averageForce
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
