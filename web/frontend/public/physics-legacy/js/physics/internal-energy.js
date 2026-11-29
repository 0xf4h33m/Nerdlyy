/* Nerdlyy — Internal Energy lab physics (pure).
   Monatomic ideal gas: U = (3/2) n R T. Energy enters through two channels,
   heat Q and work W (work done BY the gas), and the ledger must agree with
   the state formula at every step: dU = Q - W = (3/2) n R dT. */
(function (N) {
  'use strict';

  var R = 8.314;

  /** Internal energy of a monatomic ideal gas (J). */
  function internalEnergy(n, T) { return 1.5 * n * R * T; }

  /** Change in U for a temperature change dT (J). */
  function deltaU(n, dT) { return 1.5 * n * R * dT; }

  /** Temperature from U: T = U / ((3/2) n R). */
  function temperatureFromU(n, U) {
    var denom = 1.5 * n * R;
    return denom > 0 ? U / denom : NaN;
  }

  /**
   * createGas(cfg): cfg = { n (mol), T (K), V (m^3) }.
   * State variables only — U is derived, never stored separately, so the
   * ledger and the state formula cannot drift apart.
   */
  function createGas(cfg) {
    return { n: cfg.n, T: cfg.T, V: cfg.V };
  }

  function pressure(g) { return g.n * R * g.T / g.V; }
  function energy(g) { return internalEnergy(g.n, g.T); }

  /**
   * Apply one ledger step: Q joules of heat added, W joules of work done by
   * the gas. The volume change is dV = W/P (quasi-static at the current
   * pressure), then dU = Q - W sets the new temperature. Returns the
   * bookkeeping for the step. V is guarded against going non-positive.
   */
  function applyStep(g, Q, W) {
    var P0 = pressure(g);
    var dV = P0 > 0 ? W / P0 : 0;
    var V2 = g.V + dV;
    if (V2 <= 1e-6) V2 = 1e-6;          // physical clamp: cannot crush to zero
    var dU = Q - W;
    var T2 = g.T + dU / (1.5 * g.n * R);
    if (T2 < 1) T2 = 1;                  // model floor, keeps display sane
    var res = { Q: Q, W: W, dU: dU, dV: dV, V1: g.V, P1: P0, T1: g.T, V2: V2, P2: 0, T2: T2 };
    g.V = V2; g.T = T2;
    res.P2 = pressure(g);
    return res;
  }

  /**
   * Path audit: path = [{Q, W}, ...]. Returns { Qnet, Wnet, dU } where
   * dU = Qnet - Wnet. Compare with stateDeltaU to demonstrate path
   * independence: any path between the same two temperatures gives the
   * same dU, but Qnet and Wnet individually differ.
   */
  function pathDeltaU(path) {
    var Q = 0, W = 0;
    (path || []).forEach(function (s) { Q += s.Q; W += s.W; });
    return { Qnet: Q, Wnet: W, dU: Q - W };
  }

  /** State-function change between two temperatures. */
  function stateDeltaU(n, T1, T2) { return internalEnergy(n, T2) - internalEnergy(n, T1); }

  N.physics = N.physics || {};
  N.physics.internalEnergy = {
    R: R,
    internalEnergy: internalEnergy,
    deltaU: deltaU,
    temperatureFromU: temperatureFromU,
    createGas: createGas,
    pressure: pressure,
    energy: energy,
    applyStep: applyStep,
    pathDeltaU: pathDeltaU,
    stateDeltaU: stateDeltaU
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
