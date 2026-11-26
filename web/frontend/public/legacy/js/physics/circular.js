/* Nerdlyy — uniform circular motion physics (pure). */
(function (N) {
  'use strict';

  function period(r, v) { return 2 * Math.PI * r / v; }
  function frequency(r, v) { return v / (2 * Math.PI * r); }
  function omega(v, r) { return v / r; }
  function aCentripetal(v, r) { return v * v / r; }
  function fCentripetal(m, v, r) { return m * v * v / r; }

  N.physics = N.physics || {};
  N.physics.circular = {
    period: period,
    frequency: frequency,
    omega: omega,
    aCentripetal: aCentripetal,
    fCentripetal: fCentripetal
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
