/* Nerdlyy — resistivity / wire-resistance physics (pure).
   R = ρL/A with circular cross-section A = πd²/4.
   ρ extraction from a measurement: ρ = R A / L. No DOM, no canvas. */
(function (N) {
  'use strict';

  /* Resistivities in Ω·m at room temperature (standard values). */
  var MATERIALS = {
    copper:     { id: 'copper',     name: 'Copper',        rho: 1.7e-8 },
    aluminium:  { id: 'aluminium',  name: 'Aluminium',     rho: 2.8e-8 },
    constantan: { id: 'constantan', name: 'Constantan',    rho: 4.9e-7 },
    nichrome:   { id: 'nichrome',   name: 'Nichrome',      rho: 1.1e-6 },
    unknown:    { id: 'unknown',    name: 'Unknown alloy', rho: 6.9e-7 }
  };

  /** Cross-section area of a round wire, d in metres → A in m². */
  function area(d) {
    return Math.PI * d * d / 4;
  }

  /** Wire resistance: R = ρL/A. Infinity for zero thickness (guarded). */
  function resistance(rho, L, d) {
    var A = area(d);
    if (!(A > 0)) return Infinity;
    return rho * L / A;
  }

  /** Extract resistivity from a measured R with known L and d: ρ = R A / L. */
  function extractRho(R, L, d) {
    if (!(L > 0)) return NaN;
    return R * area(d) / L;
  }

  N.physics = N.physics || {};
  N.physics.resistivity = {
    MATERIALS: MATERIALS,
    area: area,
    resistance: resistance,
    extractRho: extractRho
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
