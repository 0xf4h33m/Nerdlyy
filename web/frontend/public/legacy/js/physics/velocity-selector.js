/* Nerdlyy — velocity selector (pure physics, Chapter 10).
   Crossed fields over a slit gate: E points up (+y), B points out of the
   page (+z), the beam travels along +x. A positive charge feels
   F_E = qE (up) and F_B = -qvB (down); the two cancel exactly when
   v = E/B — only that speed sails straight through the slit. Faster
   particles bend toward the magnetic side, slower ones toward the electric
   side. The sign of q flips BOTH forces, so the balance speed is unchanged.
   Beyond the gate, the same B bends the survivors into semicircles of
   radius r = mv/(|q|B) — the working heart of a mass spectrometer. */
(function (N) {
  'use strict';

  var Q_E = 1.602e-19;
  var M_E = 9.11e-31;
  var M_P = 1.6726e-27;

  /** Selected (undeflected) speed: v = E/B. Infinity when B = 0. */
  function selectedSpeed(E, B) {
    if (!(B > 0)) return Infinity;
    return E / B;
  }

  /** Transverse (y) force on a charge in the crossed fields: Fy = q(E - vB). */
  function netForceY(q, v, E, B) {
    return q * (E - v * B);
  }

  /** Electric force magnitude on the charge: |q| E. */
  function electricForce(q, E) {
    return Math.abs(q) * E;
  }

  /** Magnetic force magnitude when v is along the beam: |q| v B. */
  function magneticForce(q, v, B) {
    return Math.abs(q) * v * B;
  }

  /** Which way a charge of sign q bends: 'up' (electric wins, slow),
      'down' (magnetic wins, fast) or 'straight' (v = E/B). */
  function deflectionSide(q, v, E, B) {
    if (!(B > 0)) return 'straight';
    var f = netForceY(q, v, E, B);
    if (Math.abs(f) <= 1e-12 * Math.abs(q * E)) return 'straight';
    return f > 0 ? 'up' : 'down';
  }

  /** Radius of the semicircle a charge traces in the B-only sector after
      the gate: r = m v / (|q| B). Infinity when B = 0. */
  function bendRadius(m, v, q, B) {
    if (!(B > 0) || !(m > 0)) return Infinity;
    return m * v / (Math.abs(q) * B);
  }

  /** Advance a state {x, y, vx, vy} by dt in the crossed fields
      (E along +y, B along +z), Boris-style: half electric kick, exact
      magnetic rotation, half electric kick. With E = 0 the speed is
      conserved exactly; at v = E/B the motion stays perfectly straight. */
  function stepParticle(st, q, m, E, B, dt) {
    if (!(m > 0)) return st;
    var qm = q / m;
    var hy = qm * E * dt / 2;                    // electric half-kick (y)
    var vx = st.vx, vy = st.vy + hy;
    var phi = -qm * B * dt;                      // magnetic rotation about +z
    var c = Math.cos(phi), s = Math.sin(phi);
    var rx = vx * c - vy * s, ry = vx * s + vy * c;
    var nvx = rx, nvy = ry + hy;
    st.x += (vx + nvx) / 2 * dt;
    st.y += (vy + nvy) / 2 * dt;
    st.vx = nvx; st.vy = nvy;
    return st;
  }

  N.physics = N.physics || {};
  N.physics.velsel = {
    Q_E: Q_E, M_E: M_E, M_P: M_P,
    selectedSpeed: selectedSpeed,
    netForceY: netForceY,
    electricForce: electricForce,
    magneticForce: magneticForce,
    deflectionSide: deflectionSide,
    bendRadius: bendRadius,
    stepParticle: stepParticle
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
