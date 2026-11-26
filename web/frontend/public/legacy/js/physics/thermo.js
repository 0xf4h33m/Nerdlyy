/* Nerdlyy — shared thermodynamics engine (pure) for three lab pages:
     mode 'work'      — PV Work Lab        (W = ∫P dV, shaded area)
     mode 'firstlaw'  — First Law Tracker  (ΔU = Q − W ledger + cycles)
     mode 'processes' — Process Explorer   (four named paths, per-path Q/W/ΔU)
   Conventions: W is work done BY the gas (physics convention);
   monatomic Cv is NOT assumed here — Cv = R/(γ−1) so both γ = 5/3 and
   γ = 7/5 work consistently. Quasi-static (slow) processes throughout. */
(function (N) {
  'use strict';

  var R = 8.314;
  var GAMMA_MONO = 5 / 3;
  var GAMMA_DIA = 7 / 5;

  function cvMolar(gamma) { return R / (gamma - 1); }

  /* ================= PV work ================= */

  /** Constant-pressure work by the gas: W = P ΔV (J). */
  function workConstantP(P, dV) { return P * dV; }

  /**
   * Numerical work along an arbitrary quasi-static path:
   * points = [{V, P}, ...] in order; trapezoidal ∫P dV.
   */
  function workIntegral(points) {
    var w = 0;
    for (var i = 1; i < points.length; i++) {
      var a = points[i - 1], b = points[i];
      w += 0.5 * (a.P + b.P) * (b.V - a.V);
    }
    return w;
  }

  /** Analytic isothermal work: W = n R T ln(V2/V1) (J). */
  function isothermalWork(n, T, V1, V2) {
    if (V1 <= 0 || V2 <= 0) return NaN;
    return n * R * T * Math.log(V2 / V1);
  }

  /** Sample the isotherm P = nRT/V between V1 and V2 (for plotting). */
  function isothermPoints(n, T, V1, V2, count) {
    var pts = [], c = count || 60;
    for (var i = 0; i <= c; i++) {
      var V = V1 + (V2 - V1) * i / c;
      pts.push({ V: V, P: n * R * T / V });
    }
    return pts;
  }

  /* ================= first law ================= */

  /** ΔU = Q − W (J), physics convention. */
  function firstLaw(Q, W) { return Q - W; }

  /**
   * Ledger step on a gas state {n, T, V} (monatomic, U = 1.5nRT):
   * Q joules added as heat, W joules done by the gas via the piston.
   * dV = W / P (quasi-static at the current pressure), then ΔU = Q − W
   * sets the new T. Returns full step bookkeeping.
   */
  function applyLedgerStep(g, Q, W) {
    var P1 = g.n * R * g.T / g.V;
    var dV = P1 > 0 ? W / P1 : 0;
    var V2 = Math.max(1e-4, g.V + dV);
    var dU = Q - W;
    var T2 = Math.max(1, g.T + dU / (1.5 * g.n * R));
    var res = { Q: Q, W: W, dU: dU, V1: g.V, P1: P1, T1: g.T, dV: dV, V2: V2, T2: T2, P2: 0 };
    g.V = V2; g.T = T2;
    res.P2 = g.n * R * g.T / g.V;
    return res;
  }

  /**
   * Scripted cycle: isothermal expansion at Th (ratio r), adiabatic
   * expansion Th→Tc, isothermal compression at Tc, adiabatic compression
   * back to the start. Monatomic gas. Returns per-step tallies and totals;
   * ΣdU = 0 and Qnet = Wnet exactly (up to float arithmetic).
   */
  function scriptedCycle(n, Th, Tc, ratio) {
    var V1 = n * R * Th / 1e5;              // start at 1e5 Pa
    var V2 = V1 * ratio;
    var W1 = n * R * Th * Math.log(ratio);  // isothermal expansion (hot)
    var dU2 = 1.5 * n * R * (Tc - Th);      // adiabatic expansion
    var W2 = -dU2;
    var W3 = n * R * Tc * Math.log(1 / ratio); // isothermal compression (cold) < 0
    var dU4 = 1.5 * n * R * (Th - Tc);      // adiabatic compression
    var W4 = -dU4;
    var steps = [
      { type: 'isothermal-exp', label: 'Isothermal expansion at T_hot', Q: W1, W: W1, dU: 0 },
      { type: 'adiabatic-exp', label: 'Adiabatic expansion (cools to T_cold)', Q: 0, W: W2, dU: dU2 },
      { type: 'isothermal-comp', label: 'Isothermal compression at T_cold', Q: W3, W: W3, dU: 0 },
      { type: 'adiabatic-comp', label: 'Adiabatic compression (warms to T_hot)', Q: 0, W: W4, dU: dU4 }
    ];
    var Qnet = 0, Wnet = 0, dUnet = 0;
    steps.forEach(function (s) { Qnet += s.Q; Wnet += s.W; dUnet += s.dU; });
    return { V1: V1, V2: V2, steps: steps, Qnet: Qnet, Wnet: Wnet, dUnet: dUnet, Th: Th, Tc: Tc, n: n, ratio: ratio };
  }

  /* ================= four named processes ================= */

  /**
   * Path of a given type from state (P1, V1, T1) with n mol and ratio
   * r = V2/V1 (isochoric heats at fixed V instead: end pressure P1*r).
   * Returns { type, P2, V2, T2, Q, W, dU, points:[{V,P}...] }.
   *   isothermal: PV = const; W = nRT ln r; ΔU = 0; Q = W
   *   adiabatic:  PV^γ = const; Q = 0; W = −ΔU = nCv(T1−T2)
   *   isobaric:   P = P1; W = P1(V2−V1); ΔU = nCvΔT; Q = ΔU + W
   *   isochoric:  V = V1; W = 0; ΔU = nCvΔT; Q = ΔU  (ends at T1*r)
   */
  function processPath(type, P1, V1, T1, n, gamma, r) {
    var Cv = cvMolar(gamma);
    var V2 = V1 * r;
    var pts = [], i, V;
    var out = { type: type, P1: P1, V1: V1, T1: T1, n: n, gamma: gamma };
    if (type === 'isothermal') {
      out.P2 = P1 / r; out.V2 = V2; out.T2 = T1;
      out.W = n * R * T1 * Math.log(r);
      out.dU = 0; out.Q = out.W;
      for (i = 0; i <= 60; i++) { V = V1 + (V2 - V1) * i / 60; pts.push({ V: V, P: P1 * V1 / V }); }
    } else if (type === 'adiabatic') {
      out.P2 = P1 * Math.pow(1 / r, gamma); out.V2 = V2;
      out.T2 = T1 * Math.pow(1 / r, gamma - 1);
      out.dU = n * Cv * (out.T2 - T1);
      out.Q = 0; out.W = -out.dU;
      for (i = 0; i <= 60; i++) { V = V1 + (V2 - V1) * i / 60; pts.push({ V: V, P: P1 * Math.pow(V1 / V, gamma) }); }
    } else if (type === 'isobaric') {
      out.P2 = P1; out.V2 = V2; out.T2 = T1 * r;
      out.W = P1 * (V2 - V1);
      out.dU = n * Cv * (out.T2 - T1);
      out.Q = out.dU + out.W;
      pts = [{ V: V1, P: P1 }, { V: V2, P: P1 }];
    } else if (type === 'isochoric') {
      out.P2 = P1 * r; out.V2 = V1; out.T2 = T1 * r;
      out.W = 0;
      out.dU = n * Cv * (out.T2 - T1);
      out.Q = out.dU;
      pts = [{ V: V1, P: P1 }, { V: V1, P: out.P2 }];
    } else {
      return null;
    }
    out.points = pts;
    return out;
  }

  /** All four paths from one state — for the Process Explorer comparison. */
  function allProcesses(P1, V1, T1, n, gamma, r) {
    return ['isothermal', 'adiabatic', 'isobaric', 'isochoric'].map(function (t) {
      return processPath(t, P1, V1, T1, n, gamma, r);
    });
  }

  N.physics = N.physics || {};
  N.physics.thermo = {
    R: R, GAMMA_MONO: GAMMA_MONO, GAMMA_DIA: GAMMA_DIA,
    cvMolar: cvMolar,
    workConstantP: workConstantP,
    workIntegral: workIntegral,
    isothermalWork: isothermalWork,
    isothermPoints: isothermPoints,
    firstLaw: firstLaw,
    applyLedgerStep: applyLedgerStep,
    scriptedCycle: scriptedCycle,
    processPath: processPath,
    allProcesses: allProcesses
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
