/* Nerdlyy — PV Work physics module (pure, Node-testable).
   Work done BY a gas in a quasi-static volume change at a controlled
   pressure: W = ∫ P dV — exactly P·ΔV at constant pressure, and the area
   under the path on a PV diagram for any path.
   Sign convention (physics, disclosed in the lab): W > 0 when the gas
   expands (work delivered by the gas); W < 0 under compression (work done
   on the gas by the surroundings).
   The piston state machine builds staircase paths — horizontal moves at
   the current controlled pressure plus vertical pressure resets that carry
   no volume change — for which the trapezoid rule is EXACT. For smooth
   curves (e.g. an isotherm) it is the standard approximation. */
(function (N) {
  'use strict';

  /** Work at constant pressure (J). Positive when the gas expands. */
  function workConstantP(P, dV) { return P * dV; }

  /** Trapezoid rule over a piecewise-linear PV path:
      W = Σ ½ (Pᵢ + Pᵢ₊₁) (Vᵢ₊₁ − Vᵢ).
      points: [{V (m³), P (Pa)}, ...] in traversal order. */
  function trapezoidWork(points) {
    if (!points || points.length < 2) return 0;
    var W = 0;
    for (var i = 0; i + 1 < points.length; i++) {
      W += 0.5 * (points[i].P + points[i + 1].P) * (points[i + 1].V - points[i].V);
    }
    return W;
  }

  /** Exact isothermal work for an ideal gas: W = nRT ln(V2/V1) (J). */
  function isothermalWork(nRT, V1, V2) {
    if (V1 <= 0 || V2 <= 0) return NaN;
    return nRT * Math.log(V2 / V1);
  }

  /** Sample the isotherm PV = nRT from V1 to V2 into n+1 vertices. */
  function isothermPoints(nRT, V1, V2, n) {
    var pts = [];
    var seg = Math.max(1, n | 0);
    for (var i = 0; i <= seg; i++) {
      var V = V1 + (V2 - V1) * i / seg;
      pts.push({ V: V, P: nRT / V });
    }
    return pts;
  }

  /**
   * createPiston(cfg): cfg = { V (m³), P (Pa) }.
   * State: V and P are the live controlled state; W accumulates the work
   * done by the gas; path records every PV vertex visited.
   */
  function createPiston(cfg) {
    return {
      V: cfg.V, P: cfg.P, V0: cfg.V,
      W: 0,
      path: [{ V: cfg.V, P: cfg.P }]
    };
  }

  /**
   * Change the controlled pressure. No volume changes, so no work is done;
   * the PV path gains a vertical segment that encloses zero area.
   * Returns the work of the step (always 0 here).
   */
  function setPressure(s, Pnew) {
    if (!(Pnew > 0) || !isFinite(Pnew) || Pnew === s.P) return 0;
    s.P = Pnew;
    s.path.push({ V: s.V, P: Pnew });
    return 0;
  }

  /**
   * Quasi-static move to a new volume at the current controlled pressure:
   * dW = P·dV, positive on expansion, negative on compression. The volume
   * is guarded to stay strictly positive (a gas cannot be crushed to zero).
   */
  function moveTo(s, Vnew) {
    if (!(Vnew > 0) || !isFinite(Vnew)) return 0;
    var dV = Vnew - s.V;
    if (Math.abs(dV) < 1e-15) return 0;
    var dW = s.P * dV;
    s.V = Vnew;
    s.W += dW;
    s.path.push({ V: Vnew, P: s.P });
    return dW;
  }

  /** Net volume change since the start (m³). */
  function netDV(s) { return s.V - s.V0; }

  /**
   * Human-readable sign verdict for display: which side did the work.
   * Physics convention: W = work done BY the gas.
   */
  function describe(W, eps) {
    var e = eps == null ? 1e-9 : eps;
    if (W > e) return { sign: 'positive', by: 'the gas (expansion)' };
    if (W < -e) return { sign: 'negative', by: 'the surroundings (compression — work done ON the gas)' };
    return { sign: 'zero', by: 'no net transfer so far' };
  }

  N.physics = N.physics || {};
  N.physics.pvWork = {
    workConstantP: workConstantP,
    trapezoidWork: trapezoidWork,
    isothermalWork: isothermalWork,
    isothermPoints: isothermPoints,
    createPiston: createPiston,
    setPressure: setPressure,
    moveTo: moveTo,
    netDV: netDV,
    describe: describe
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
