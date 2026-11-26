/* Nerdlyy — Refrigerator / Heat Pump physics (pure).
   An engine run backwards: work W pumps heat Qc from the cold box and
   dumps Qh = Qc + W into the room. COP = Qc/W; the Carnot limit is
   COP_max = Tc/(Th − Tc) (kelvin); a "quality" fraction models real
   machines. Widening the temperature gap lowers the COP — always. */
(function (N) {
  'use strict';

  /** Coefficient of performance from the flows. Guarded against W = 0. */
  function cop(Qc, W) {
    if (W <= 0) return NaN;
    return Qc / W;
  }

  /** Carnot (maximum) COP for a fridge, kelvin. Infinity if Th ≤ Tc. */
  function carnotCop(Tc, Th) {
    var gap = Th - Tc;
    if (gap <= 0) return Infinity;
    return Tc / gap;
  }

  /** Carnot COP for a heat pump (heating mode): Th/(Th − Tc). */
  function heatPumpCop(Th, Tc) {
    var gap = Th - Tc;
    if (gap <= 0) return Infinity;
    return Th / gap;
  }

  /** Reservoir sanity: cold box positive, room strictly hotter. */
  function validTemps(Tc, Th) { return Tc > 0 && Th > Tc; }

  /**
   * Realistic fridge model: COP = quality × Tc/(Th − Tc), 0 < quality ≤ 1.
   * Given the heat removed per cycle Qc, returns the full flow set with
   * W = Qc/COP and Qh = Qc + W (first-law identity over a cycle).
   */
  function fridgeModel(Tc, Th, quality, Qc) {
    var copMax = carnotCop(Tc, Th);
    /* Clamp to a finite share of the Carnot limit. An unphysical reservoir
       order (Th <= Tc → copMax = Infinity) must NOT look like a free machine:
       cop becomes 0, W becomes Infinity (impossible), and valid = false. */
    var c = isFinite(copMax) ? Math.min(copMax, quality * copMax) : 0;
    var W = c > 0 ? Qc / c : Infinity;
    return {
      copMax: copMax, cop: c, quality: quality,
      Qc: Qc, W: W, Qh: Qc + W,
      heatingCop: heatPumpCop(Th, Tc),
      valid: validTemps(Tc, Th) && quality > 0 && Qc > 0
    };
  }

  N.physics = N.physics || {};
  N.physics.fridge = {
    cop: cop,
    carnotCop: carnotCop,
    heatPumpCop: heatPumpCop,
    validTemps: validTemps,
    fridgeModel: fridgeModel
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
