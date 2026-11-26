/* Nerdlyy — traveling wave physics (pure): y(x,t) = A sin(kx − ωt + φ),
   the parameter web v = fλ, k = 2π/λ, ω = 2πf, T = 1/f, the string speed
   v = √(T/μ), the speed of sound in air v ≈ 331 + 0.6·T(°C), and the
   longitudinal particle chain with its pressure wave Δp = −B ∂s/∂x.
   No DOM, no canvas — Node-testable. */
(function (N) {
  'use strict';

  var TWO_PI = 2 * Math.PI;
  var AIR_BULK = 1.42e5;   // bulk modulus of air ≈ γ p₀ = 1.4 × 101325 Pa

  /* ---------------- parameter relations ---------------- */

  /** Wave number k = 2π/λ (rad/m). */
  function waveNumber(lambda) { return lambda > 0 ? TWO_PI / lambda : 0; }

  /** Angular frequency ω = 2πf (rad/s). */
  function angularFrequency(f) { return TWO_PI * f; }

  /** Wave speed v = fλ (m/s). */
  function speedFromFL(f, lambda) { return f * lambda; }

  /** Wavelength λ = v/f (m). */
  function lambdaFromVF(v, f) { return f > 0 ? v / f : 0; }

  /** Period T = 1/f (s). */
  function periodFromF(f) { return f > 0 ? 1 / f : Infinity; }

  /** Speed of a transverse wave on a string: v = √(T/μ) (m/s),
      T = tension (N), μ = linear density (kg/m). */
  function stringSpeed(tension, mu) { return mu > 0 ? Math.sqrt(tension / mu) : 0; }

  /** Speed of sound in air: v ≈ 331 + 0.6·T(°C) (m/s). */
  function soundSpeed(tempC) { return 331 + 0.6 * tempC; }

  /* ---------------- the traveling wave ---------------- */

  /** y(x, t) = A sin(kx − ωt + φ0) — a wave traveling in the +x direction. */
  function y(A, k, w, x, t, phi) { return A * Math.sin(k * x - w * t + (phi || 0)); }

  /** Snapshot y(x) at fixed t → [{x, y}] with n + 1 points from x0 to x1. */
  function snapshot(A, k, w, t, x0, x1, n, phi) {
    var pts = [], nx = Math.max(2, n | 0);
    for (var i = 0; i <= nx; i++) {
      var x = x0 + (x1 - x0) * i / nx;
      pts.push({ x: x, y: y(A, k, w, x, t, phi) });
    }
    return pts;
  }

  /** History y(t) at a fixed point x, over the last `span` seconds ending
      at t → [{t, y}] with n + 1 points. */
  function history(A, k, w, x, t, span, n, phi) {
    var pts = [], nx = Math.max(2, n | 0);
    for (var i = 0; i <= nx; i++) {
      var tt = t - span + span * i / nx;
      pts.push({ t: tt, y: y(A, k, w, x, tt, phi) });
    }
    return pts;
  }

  /* ---------------- longitudinal (sound) chain ---------------- */

  /** Equilibrium and displaced positions of an n-particle chain with
      spacing s (m): x0 = j·s and x = x0 + A sin(k·x0 − ωt) (A in m).
      The displacement is ALONG the propagation direction. */
  function chain(n, spacing, A, k, w, t) {
    var out = [];
    for (var j = 0; j < n; j++) {
      var x0 = j * spacing;
      out.push({ x0: x0, x: x0 + A * Math.sin(k * x0 - w * t) });
    }
    return out;
  }

  /** Pressure excess for displacement s = A sin(kx − ωt):
      Δp = −B ∂s/∂x = −B A k cos(kx − ωt) (Pa).
      Compressions (∂s/∂x < 0) carry positive excess pressure. */
  function pressureExcess(A, k, w, x, t, B) { return -(B || AIR_BULK) * A * k * Math.cos(k * x - w * t); }

  /** Pressure amplitude for a displacement amplitude A: Δp_max = B A k (Pa). */
  function pressureAmplitude(A, k, B) { return (B || AIR_BULK) * A * k; }

  N.physics = N.physics || {};
  N.physics.wave = {
    AIR_BULK: AIR_BULK,
    waveNumber: waveNumber,
    angularFrequency: angularFrequency,
    speedFromFL: speedFromFL,
    lambdaFromVF: lambdaFromVF,
    periodFromF: periodFromF,
    stringSpeed: stringSpeed,
    soundSpeed: soundSpeed,
    y: y,
    snapshot: snapshot,
    history: history,
    chain: chain,
    pressureExcess: pressureExcess,
    pressureAmplitude: pressureAmplitude
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
