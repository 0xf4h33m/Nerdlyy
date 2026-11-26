/* Nerdlyy — charged-particle orbits in a uniform magnetic field
   (pure physics, Chapter 10). v ⊥ B gives a circle of radius
   r = m v / (|q| B) and period T = 2 pi m / (|q| B) — the period does not
   depend on the speed. A parallel velocity component adds a helix with
   pitch p = v_parallel * T. The mass spectrometer compares two isotopes
   with the same speed and charge: their radii are in the ratio of their
   masses, and after half a turn they land 2(r2 - r1) apart. */
(function (N) {
  'use strict';

  var Q_E = 1.602e-19;
  var M_E = 9.11e-31;
  var M_P = 1.6726e-27;
  var M_ALPHA = 6.6447e-27;
  var U_MASS = 1.6605e-27;    // unified atomic mass unit (kg)

  /** Orbit radius r = m v / (|q| B). Infinity when B = 0 (no bending). */
  function radius(m, v, q, B) {
    if (!(B > 0) || !(m > 0)) return Infinity;
    return m * v / (Math.abs(q) * B);
  }

  /** Cyclotron period T = 2 pi m / (|q| B) — independent of v. */
  function period(m, q, B) {
    if (!(B > 0) || !(m > 0)) return Infinity;
    return 2 * Math.PI * m / (Math.abs(q) * B);
  }

  /** Cyclotron frequency f = 1/T. */
  function frequency(m, q, B) {
    var T = period(m, q, B);
    return isFinite(T) && T > 0 ? 1 / T : 0;
  }

  /** Speed from a measured radius (mass-spectrometer inversion): v = |q|Br/m. */
  function speedFromRadius(r, m, q, B) {
    if (!(m > 0)) return 0;
    return Math.abs(q) * B * r / m;
  }

  /** Helical pitch per turn: p = v_parallel * T. */
  function pitch(vPar, m, q, B) {
    return vPar * period(m, q, B);
  }

  /** Advance a state {x, y, vx, vy} in a uniform out-of-page field B by dt.
      Exact velocity rotation -> speed is conserved; the orbit closes. */
  function stepParticle(st, q, m, B, dt) {
    if (!(B > 0) || !(m > 0)) {
      st.x += st.vx * dt; st.y += st.vy * dt;
      return st;
    }
    var w = (q / m) * B;                     // signed angular frequency
    var phi = -w * dt;
    var c = Math.cos(phi), s = Math.sin(phi);
    var vx = st.vx, vy = st.vy;
    var nvx = vx * c - vy * s;
    var nvy = vx * s + vy * c;
    st.x += (vx + nvx) / 2 * dt;
    st.y += (vy + nvy) / 2 * dt;
    st.vx = nvx; st.vy = nvy;
    return st;
  }

  function speed(st) { return Math.hypot(st.vx, st.vy); }

  /** Mass-spectrometer comparison of two isotopes (same v, same q, same B).
      Returns radii, their ratio, the common period and the detector
      separation after half a turn: 2(r2 - r1). */
  function massSpec(m1, m2, v, q, B) {
    var r1 = radius(m1, v, q, B), r2 = radius(m2, v, q, B);
    var T = period(m1, q, B);
    return {
      r1: r1, r2: r2,
      ratio: (m1 > 0 && m2 > 0) ? r2 / r1 : Infinity,   // = m2/m1
      period: T,
      separation: 2 * (r2 - r1)
    };
  }

  N.physics = N.physics || {};
  N.physics.orbits = {
    Q_E: Q_E, M_E: M_E, M_P: M_P, M_ALPHA: M_ALPHA, U_MASS: U_MASS,
    radius: radius,
    period: period,
    frequency: frequency,
    speedFromRadius: speedFromRadius,
    pitch: pitch,
    stepParticle: stepParticle,
    speed: speed,
    massSpec: massSpec
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
