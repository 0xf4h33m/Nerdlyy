/* Nerdlyy — thin lens physics (pure).
   Sign convention: converging f > 0, diverging f < 0.
   Object distance d_o > 0 (real object left of lens).
   d_i > 0 → real image (right of lens); d_i < 0 → virtual (left).
   m = −d_i/d_o: m < 0 inverted, |m| > 1 magnified. */
(function (N) {
  'use strict';
  var INF_TOL = 1e-9;

  /**
   * Thin lens solution. Returns
   * { di, m, hi, infinity, real, upright, magnified, nature }
   * nature is a human-readable summary string.
   */
  function solve(f, do_, ho) {
    var denom = do_ - f;
    if (Math.abs(denom) < 1e-6 || !isFinite(denom)) {
      return {
        di: Infinity, m: Infinity, hi: Infinity, infinity: true,
        real: false, upright: false, magnified: false,
        nature: 'Object at the focal point: refracted rays are parallel — image at infinity.'
      };
    }
    var di = f * do_ / denom;
    var m = -di / do_;
    var hi = m * ho;
    var real = di > 0;
    var upright = m > 0;
    var magnified = Math.abs(m) > 1;
    var nature = (real ? 'Real' : 'Virtual') + ', ' + (upright ? 'upright' : 'inverted') +
      ', ' + (magnified ? 'magnified' : (Math.abs(m) < 0.999 ? 'reduced' : 'same size')) +
      ' (' + (Math.abs(m) < 10 ? Math.abs(m).toFixed(2) : Math.abs(m).toFixed(0)) + '\u00d7)';
    return { di: di, m: m, hi: hi, infinity: false, real: real, upright: upright, magnified: magnified, nature: nature };
  }

  N.physics = N.physics || {};
  N.physics.optics = { solve: solve };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
