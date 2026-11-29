/* Nerdlyy — binary inspiral MODEL (pure physics). Clearly a model, not a
   measurement: Newtonian circular two-body orbit (Kepler) + leading-order
   general-relativistic radiation reaction (Peters 1964), which for a circular
   binary has the exact solution
       r(t)   = r0 (1 - t/t_merge)^(1/4)
       f_orb  = (1/2pi) sqrt(G M / r^3)          (rises as the orbit shrinks)
       f_GW   = 2 f_orb                           (dominant quadrupole mode)
       dr/dt  = -(64/5) G^3 m1 m2 (m1+m2) / (c^5 r^3)
       t_merge = (5/256) c^5 r0^4 / (G^3 m1 m2 M)
   Strain amplitude (leading order):
       h = 4 (G Mc)^(5/3) (pi f_GW)^(2/3) / (c^4 D),   Mc = chirp mass.
   The model stops at the merger scale (Schwarzschild radius of the total
   mass); the real final orbits and merger require full numerical relativity.
   Real gravitational waves are detected by LIGO, Virgo and KAGRA. */
(function (N) {
  'use strict';

  var G = 6.674e-11;          // m^3 kg^-1 s^-2
  var C = 2.99792458e8;       // m/s
  var MSUN = 1.989e30;        // kg

  /** Kepler orbital frequency (Hz) for total mass M at separation r. */
  function orbitalFrequency(M, r) {
    if (!(M > 0) || !(r > 0)) return 0;
    return Math.sqrt(G * M / (r * r * r)) / (2 * Math.PI);
  }

  /** Dominant gravitational-wave frequency of a circular binary: 2 x f_orb (Hz). */
  function gwFrequency(M, r) {
    return 2 * orbitalFrequency(M, r);
  }

  /** Chirp mass Mc = (m1 m2)^(3/5) / (m1+m2)^(1/5) (kg). */
  function chirpMass(m1, m2) {
    if (!(m1 > 0) || !(m2 > 0)) return 0;
    return Math.pow(m1 * m2, 0.6) / Math.pow(m1 + m2, 0.2);
  }

  /** Leading-order strain amplitude for chirp mass Mc radiating at f_GW,
      observed at distance D (all SI). */
  function strainAmplitude(Mc, fGw, D) {
    if (!(Mc > 0) || !(fGw > 0) || !(D > 0)) return 0;
    return 4 * Math.pow(G * Mc, 5 / 3) * Math.pow(Math.PI * fGw, 2 / 3) / (Math.pow(C, 4) * D);
  }

  /** Peters radiation reaction: dr/dt (m/s, negative) at separation r. */
  function drdt(m1, m2, r) {
    if (!(m1 > 0) || !(m2 > 0) || !(r > 0)) return 0;
    return -(64 / 5) * Math.pow(G, 3) * m1 * m2 * (m1 + m2) / (Math.pow(C, 5) * Math.pow(r, 3));
  }

  /** Time (s) from separation r0 to coalescence: (5/256) c^5 r0^4 / (G^3 m1 m2 M). */
  function coalescenceTime(m1, m2, r0) {
    if (!(m1 > 0) || !(m2 > 0) || !(r0 > 0)) return 0;
    return (5 / 256) * Math.pow(C, 5) * Math.pow(r0, 4) /
      (Math.pow(G, 3) * m1 * m2 * (m1 + m2));
  }

  /** Separation at time t of the inspiral that started at r0: r0(1 - t/tc)^(1/4).
      Returns { r, merged } with r = 0 once merged. */
  function radiusAt(m1, m2, r0, t) {
    var tc = coalescenceTime(m1, m2, r0);
    if (tc <= 0) return { r: 0, merged: true };
    if (t <= 0) return { r: r0, merged: false };
    if (t >= tc) return { r: 0, merged: true };
    var u = 1 - t / tc;
    return { r: r0 * Math.pow(u, 0.25), merged: false };
  }

  /** Orbital phase (radians, absolute since t = 0) of the inspiral.
      phi(t) = 2 pi f0 tc (8/5) [1 - (1 - t/tc)^(5/8)], closed-form integral of 2 pi f_orb dt. */
  function orbitalPhase(m1, m2, r0, t) {
    var tc = coalescenceTime(m1, m2, r0);
    if (tc <= 0) return 0;
    var f0 = orbitalFrequency(m1 + m2, r0);
    if (t <= 0) return 0;
    if (t >= tc) return 2 * Math.PI * f0 * tc * 1.6;
    var u = Math.pow(1 - t / tc, 5 / 8);
    return 2 * Math.PI * f0 * tc * 1.6 * (1 - u);
  }

  /** Merger scale for total mass M: Schwarzschild radius 2GM/c^2 (m). */
  function mergeRadius(M) {
    if (!(M > 0)) return 0;
    return 2 * G * M / (C * C);
  }

  /** Advance an inspiral state by dt seconds of model time.
      state: { m1, m2, r0, t }. Returns { t, r, fOrb, fGw, phase, merged }. */
  function advance(state, dt) {
    var t = (state.t || 0) + (dt || 0);
    var R = radiusAt(state.m1, state.m2, state.r0, t);
    var M = state.m1 + state.m2;
    var fOrb = R.merged ? 0 : orbitalFrequency(M, R.r);
    return {
      t: t, r: R.r, fOrb: fOrb, fGw: 2 * fOrb,
      phase: orbitalPhase(state.m1, state.m2, state.r0, t),
      merged: R.merged
    };
  }

  /** Waveform sample at model time t: envelope strain h and oscillating value
      h cos(2 phi_orb). Returns { r, fGw, h, value, merged } or null if invalid. */
  function waveform(m1, m2, r0, t, D) {
    var M = m1 + m2;
    var Mc = chirpMass(m1, m2);
    var R = radiusAt(m1, m2, r0, t);
    if (R.merged) return { r: 0, fGw: 0, h: 0, value: 0, merged: true };
    var fGw = gwFrequency(M, R.r);
    var h = strainAmplitude(Mc, fGw, D);
    var phase = orbitalPhase(m1, m2, r0, t);
    return { r: R.r, fGw: fGw, h: h, value: h * Math.cos(2 * phase), merged: false };
  }

  N.physics = N.physics || {};
  N.physics.gwSources = {
    G: G, C: C, MSUN: MSUN,
    orbitalFrequency: orbitalFrequency,
    gwFrequency: gwFrequency,
    chirpMass: chirpMass,
    strainAmplitude: strainAmplitude,
    drdt: drdt,
    coalescenceTime: coalescenceTime,
    radiusAt: radiusAt,
    orbitalPhase: orbitalPhase,
    mergeRadius: mergeRadius,
    advance: advance,
    waveform: waveform
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
