/* Nerdlyy — diffraction (pure physics): single slit and diffraction grating.
   Single slit of width a: I = I0 [sin(beta)/beta]^2 with beta = pi a sin(theta)/lambda,
   minima at a sin(theta) = m*lambda (m = 1, 2, ...), central maximum width 2*lambda/a.
   Grating of spacing d, N illuminated slits: principal maxima at d sin(theta) = m*lambda,
   normalized I = I0 [sin(N x)/(N sin x)]^2 with x = pi d sin(theta)/lambda. */
(function (N) {
  'use strict';

  /** Single-slit normalized intensity at sin(theta); 1 at the centre (guarded limit). */
  function singleSlitIntensity(sinT, lambda, a, I0) {
    if (!(lambda > 0) || !(a > 0)) return 0;
    var beta = Math.PI * a * sinT / lambda;
    if (Math.abs(beta) < 1e-9) return I0;
    var s = Math.sin(beta) / beta;
    return I0 * s * s;
  }

  /** Angle (radians) of the m-th single-slit minimum: a sin(theta) = m*lambda, or null. */
  function minimaAngle(m, lambda, a) {
    if (!(lambda > 0) || !(a > 0) || m < 1) return null;
    var sinT = m * lambda / a;
    if (sinT >= 1) return null;
    return Math.asin(sinT);
  }

  /** Full angular width of the central maximum, small-angle form 2*lambda/a (radians). */
  function centralWidthRad(lambda, a) {
    if (!(a > 0) || !(lambda > 0)) return 0;
    return 2 * lambda / a;
  }

  /** Linear width of the central maximum on a screen at distance L: 2*lambda*L/a. */
  function centralWidthOnScreen(lambda, a, L) {
    return centralWidthRad(lambda, a) * L;
  }

  /** Grating normalized intensity: principal maxima reach I0.
      x = pi d sinT/lambda; I = I0 [sin(N x)/(N sin x)]^2 with the x->0 limit guarded. */
  function gratingIntensity(sinT, lambda, d, Nslits, I0) {
    if (!(lambda > 0) || !(d > 0)) return 0;
    var Nn = Math.max(1, Math.round(Nslits));
    var x = Math.PI * d * sinT / lambda;
    var sx = Math.sin(x);
    if (Math.abs(sx) < 1e-9) {
      // x near a multiple of pi: principal maximum (limit sin(Nx)/sin(x) -> +-N)
      return I0;
    }
    var s = Math.sin(Nn * x) / (Nn * sx);
    return I0 * s * s;
  }

  /** Angle (radians) of grating order m: sin(theta) = m*lambda/d, or null when invisible. */
  function gratingOrderAngle(m, lambda, d) {
    if (!(lambda > 0) || !(d > 0)) return null;
    var sinT = m * lambda / d;
    if (sinT > 1 || sinT < -1) return null;
    return Math.asin(sinT);
  }

  /** Number of visible grating orders on each side: floor(d/lambda). */
  function gratingOrdersVisible(lambda, d) {
    if (!(lambda > 0) || !(d > 0)) return 0;
    return Math.floor(d / lambda + 1e-9);
  }

  /** Angular intensity profile 0..maxDeg (one side), n samples, mode 'single' or 'grating'. */
  function angularProfile(lambda, size, mode, Nslits, maxDeg, n, I0) {
    var out = [], i;
    n = Math.max(2, Math.round(n || 240));
    var maxRad = (maxDeg || 90) * Math.PI / 180;
    for (i = 0; i < n; i++) {
      var th = maxRad * i / (n - 1);
      var sinT = Math.sin(th);
      var I = (mode === 'grating')
        ? gratingIntensity(sinT, lambda, size, Nslits, I0)
        : singleSlitIntensity(sinT, lambda, size, I0);
      out.push({ theta: th, deg: th * 180 / Math.PI, I: I });
    }
    return out;
  }

  N.physics = N.physics || {};
  N.physics.diffraction = {
    singleSlitIntensity: singleSlitIntensity,
    minimaAngle: minimaAngle,
    centralWidthRad: centralWidthRad,
    centralWidthOnScreen: centralWidthOnScreen,
    gratingIntensity: gratingIntensity,
    gratingOrderAngle: gratingOrderAngle,
    gratingOrdersVisible: gratingOrdersVisible,
    angularProfile: angularProfile
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
