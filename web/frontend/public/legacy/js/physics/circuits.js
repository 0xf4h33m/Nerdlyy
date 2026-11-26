/* Nerdlyy — series & parallel resistor network physics (pure).
   Ideal EMF source, ideal wires, ideal resistors (disclosed). */
(function (N) {
  'use strict';

  /** Series: same current everywhere; voltages add. */
  function solveSeries(V, rs) {
    var Rt = rs.reduce(function (a, b) { return a + b; }, 0);
    var I = V / Rt;
    var drops = rs.map(function (r) { return I * r; });
    var powers = rs.map(function (r) { return I * I * r; });
    return {
      mode: 'series', Rt: Rt, I: I, Vtotal: V,
      perResistor: rs.map(function (r, i) { return { R: r, V: drops[i], I: I, P: powers[i] }; }),
      Ptotal: V * I
    };
  }

  /** Parallel: same voltage across all; currents add. */
  function solveParallel(V, rs) {
    var inv = rs.reduce(function (a, r) { return a + 1 / r; }, 0);
    var Rt = 1 / inv;
    var Itotal = V / Rt;
    return {
      mode: 'parallel', Rt: Rt, I: Itotal, Vtotal: V,
      perResistor: rs.map(function (r) { return { R: r, V: V, I: V / r, P: V * V / r }; }),
      Ptotal: V * Itotal
    };
  }

  N.physics = N.physics || {};
  N.physics.circuits = { solveSeries: solveSeries, solveParallel: solveParallel };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
