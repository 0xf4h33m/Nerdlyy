/* Nerdlyy — two-slit interferometry (pure physics), shared by the
   double-slit lab (mode 'youngs') and the fringe-spacing lab (mode 'fringes').
   Monochromatic light of wavelength lambda through two slits separated by d,
   observed on a screen at distance L (L >> d, small angles).
   Intensity I = I0 cos^2(pi d sin(theta)/lambda); fringes at d sin(theta) = m*lambda. */
(function (N) {
  'use strict';

  /** Fringe spacing on the screen: dy = lambda*L/d. All SI (m in, m out). */
  function fringeSpacing(lambda, L, d) {
    if (!(d > 0) || !(L > 0) || !(lambda > 0)) return 0;
    return lambda * L / d;
  }

  /** Screen height of the m-th bright fringe (small angle): y_m = m*lambda*L/d. */
  function yBright(m, lambda, L, d) {
    return m * fringeSpacing(lambda, L, d);
  }

  /** Screen height of the m-th dark fringe: (m + 1/2)*lambda*L/d (m = 0 -> first dark). */
  function yDark(m, lambda, L, d) {
    return (m + 0.5) * fringeSpacing(lambda, L, d);
  }

  /** sin(theta) for a screen point at height y (exact geometry). */
  function sinThetaAtY(y, L) {
    if (!(L > 0)) return 0;
    return y / Math.sqrt(L * L + y * y);
  }

  /** Path difference at screen height y: d*sin(theta). */
  function pathDifferenceAtY(y, L, d) {
    return d * sinThetaAtY(y, L);
  }

  /** Fringe order (path difference in units of lambda) at screen height y. */
  function fringeOrderAtY(y, L, d, lambda) {
    if (!(lambda > 0)) return 0;
    return pathDifferenceAtY(y, L, d) / lambda;
  }

  /** Two-slit intensity at given sin(theta): I = I0 cos^2(pi d sinT / lambda). */
  function intensityAtSinTheta(sinT, lambda, d, I0) {
    if (!(lambda > 0)) return 0;
    var phi = Math.PI * d * sinT / lambda;
    return I0 * Math.cos(phi) * Math.cos(phi);
  }

  /** Two-slit intensity at screen height y (uses exact sin(theta)). */
  function intensityAtY(y, L, d, lambda, I0) {
    return intensityAtSinTheta(sinThetaAtY(y, L), lambda, d, I0);
  }

  /** Angle of the m-th bright fringe: sin(theta) = m*lambda/d.
      Returns { m, sinT, theta } in radians, or null when the order does not exist. */
  function brightOrderAngle(m, lambda, d) {
    if (!(lambda > 0) || !(d > 0)) return null;
    var sinT = m * lambda / d;
    if (sinT > 1 || sinT < -1) return null;
    return { m: m, sinT: sinT, theta: Math.asin(sinT) };
  }

  /** Angle of the m-th dark fringe: sin(theta) = (m + 1/2)*lambda/d, or null. */
  function darkOrderAngle(m, lambda, d) {
    if (!(lambda > 0) || !(d > 0)) return null;
    var sinT = (m + 0.5) * lambda / d;
    if (sinT > 1 || sinT < -1) return null;
    return { m: m, sinT: sinT, theta: Math.asin(sinT) };
  }

  /** Wavelength extraction from a measured spacing: lambda = dy*d/L. */
  function wavelengthFromSpacing(dy, L, d) {
    if (!(L > 0)) return 0;
    return dy * d / L;
  }

  /** Highest visible bright order: floor(d/lambda) (m*lambda/d <= 1). */
  function visibleOrders(lambda, d) {
    if (!(lambda > 0) || !(d > 0)) return 0;
    return Math.floor(d / lambda + 1e-9);
  }

  /** Intensity profile across a screen window [-yMax, +yMax], n samples. */
  function screenProfile(L, d, lambda, yMax, n, I0) {
    var out = [], i;
    n = Math.max(2, Math.round(n || 200));
    for (i = 0; i < n; i++) {
      var y = -yMax + 2 * yMax * i / (n - 1);
      out.push({ y: y, I: intensityAtY(y, L, d, lambda, I0) });
    }
    return out;
  }

  N.physics = N.physics || {};
  N.physics.interferometry = {
    fringeSpacing: fringeSpacing,
    yBright: yBright,
    yDark: yDark,
    sinThetaAtY: sinThetaAtY,
    pathDifferenceAtY: pathDifferenceAtY,
    fringeOrderAtY: fringeOrderAtY,
    intensityAtSinTheta: intensityAtSinTheta,
    intensityAtY: intensityAtY,
    brightOrderAngle: brightOrderAngle,
    darkOrderAngle: darkOrderAngle,
    wavelengthFromSpacing: wavelengthFromSpacing,
    visibleOrders: visibleOrders,
    screenProfile: screenProfile
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
