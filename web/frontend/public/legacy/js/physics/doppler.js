/* Nerdlyy — Doppler effect (pure physics). Point source, uniform still medium,
   no wind. Sound speed v; source speed vs (toward observer = approaching);
   observer speed vo (toward source = approaching).
   Moving source:   f' = f v / (v - vs) approaching,  f v / (v + vs) receding.
   Moving observer: f' = f (v + vo) / v approaching,  f (v - vo) / v receding.
   vs >= v (approaching) is the shock-wave regime: no steady frequency. */
(function (N) {
  'use strict';

  var RAD2DEG = 180 / Math.PI;

  /** Apparent frequency for a MOVING source and stationary observer. */
  function sourceFrequency(f, v, vs, approaching) {
    if (!(v > 0)) return 0;
    var denom = approaching ? v - vs : v + vs;
    if (denom <= 1e-9) return Infinity;   // source at/above sound speed: shock regime
    return f * v / denom;
  }

  /** Apparent frequency for a STATIONARY source and moving observer. */
  function observerFrequency(f, v, vo, toward) {
    if (!(v > 0)) return 0;
    return toward ? f * (v + vo) / v : f * (v - vo) / v;
  }

  /** Wavelength ahead of / behind a moving source: lambda' = (v -/+ vs)/f. 0 in shock regime. */
  function wavelengthAhead(f, v, vs) {
    return (v - vs) > 1e-9 ? (v - vs) / f : 0;
  }
  function wavelengthBehind(f, v, vs) {
    return (v + vs) / f;
  }

  /** Mach (shock-cone) half-angle in degrees: mu = asin(v/vs), only when vs > v. */
  function machAngleDeg(vs, v) {
    if (!(vs > v) || !(v > 0)) return null;
    return Math.asin(v / vs) * RAD2DEG;
  }

  /** Convenience: the "formula breakdown" numbers used by the lab meter. */
  function breakdown(f, v, vs, approaching) {
    var denom = approaching ? v - vs : v + vs;
    return {
      f: f, v: v, vs: vs, denom: denom,
      approaching: approaching,
      supersonic: denom <= 1e-9,
      fPrime: sourceFrequency(f, v, vs, approaching)
    };
  }

  N.physics = N.physics || {};
  N.physics.doppler = {
    sourceFrequency: sourceFrequency,
    observerFrequency: observerFrequency,
    wavelengthAhead: wavelengthAhead,
    wavelengthBehind: wavelengthBehind,
    machAngleDeg: machAngleDeg,
    breakdown: breakdown
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
