/* Nerdlyy — Heat Engine physics (pure).
   Energy-flow model: hot reservoir → engine → work + cold reservoir.
   W = Qh − Qc, η = W/Qh = 1 − Qc/Qh; Carnot ceiling η_C = 1 − Tc/Th;
   a "quality" fraction f models how much of the ceiling a real engine
   achieves (friction and finite-speed irreversibilities eat the rest). */
(function (N) {
  'use strict';

  /** Flows of a cycle from its two heat streams. Guarded against Qh = 0. */
  function engineFlows(Qh, Qc) {
    var W = Qh - Qc;
    return {
      Qh: Qh, Qc: Qc, W: W,
      eta: Qh > 0 ? W / Qh : NaN,
      valid: Qh > 0 && Qc >= 0 && Qc <= Qh
    };
  }

  /** Carnot (maximum) efficiency between reservoirs, kelvin. */
  function carnotEfficiency(Th, Tc) {
    if (Th <= 0) return NaN;
    return Math.max(0, 1 - Tc / Th);
  }

  /** Sanity of a reservoir pair: hot strictly above cold, both positive K. */
  function validReservoirs(Th, Tc) { return Th > 0 && Tc > 0 && Th > Tc; }

  /**
   * Realistic engine model: eta = quality × (1 − Tc/Th), 0 < quality ≤ 1
   * (quality = 1 is the Carnot ideal). Given the heat bought per cycle Qh,
   * returns the full flow set.
   */
  function engineModel(Th, Tc, quality, Qh) {
    var etaC = carnotEfficiency(Th, Tc);
    var eta = Math.max(0, Math.min(etaC, quality * etaC));
    var W = eta * Qh;
    return {
      etaC: etaC, eta: eta, quality: quality,
      Qh: Qh, W: W, Qc: Qh - W,
      valid: validReservoirs(Th, Tc) && quality > 0 && Qh > 0
    };
  }

  N.physics = N.physics || {};
  N.physics.heatEngine = {
    engineFlows: engineFlows,
    carnotEfficiency: carnotEfficiency,
    validReservoirs: validReservoirs,
    engineModel: engineModel
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
