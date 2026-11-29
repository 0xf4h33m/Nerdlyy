/* Nerdlyy — universal gravitation physics (pure).
   F between two masses, and field strength g at a distance —
   deliberately kept as SEPARATE functions because confusing the
   force (N) with the field (m/s²) is the misconception this lab fixes. */
(function (N) {
  'use strict';

  var G = 6.674e-11; // N·m²/kg²

  /** Gravitational FORCE on each body (N) — equal and opposite. */
  function force(m1, m2, r) { return G * m1 * m2 / (r * r); }

  /** Gravitational FIELD STRENGTH at distance r from mass m (m/s²). */
  function field(m, r) { return G * m / (r * r); }

  /** Field strength felt as surface gravity: g = G M / R². */
  function surfaceGravity(M, R) { return field(M, R); }

  N.physics = N.physics || {};
  N.physics.gravitation = {
    G: G,
    force: force,
    field: field,
    surfaceGravity: surfaceGravity
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
