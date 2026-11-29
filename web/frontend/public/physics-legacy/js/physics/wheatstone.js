/* Nerdlyy — Wheatstone bridge physics (pure).
   Bridge: supply V across the top (T) and bottom (B) rails.
   Left arm: P from T to mid-left L, R from L to B.
   Right arm: Q from T to mid-right M, S from M to B.
   Galvanometer (internal resistance Rg) between L and M.
   Balance condition: P/Q = R/S  (both mid-nodes at the same potential,
   zero galvanometer current) → unknown S = Q R / P.
   Off balance, the galvanometer current follows from Thevenin's theorem:
   V_th = V [R/(P+R) − S/(Q+S)],  R_th = P∥R + Q∥S,  I_g = V_th/(R_th + Rg). */
(function (N) {
  'use strict';

  /** Unknown resistance at balance: S = Q R / P (P must be > 0). */
  function balanceS(P, Q, R) {
    if (!(P > 0)) return NaN;
    return Q * R / P;
  }

  /** True exactly when P·S = Q·R (the balance condition). */
  function isBalanced(P, Q, R, S) {
    var lhs = P * S, rhs = Q * R;
    return Math.abs(lhs - rhs) <= 1e-9 * Math.max(1, Math.abs(lhs), Math.abs(rhs));
  }

  /** Thevenin equivalent seen by the galvanometer. */
  function thevenin(P, Q, R, S, V) {
    var vL = V * R / (P + R);       // mid-left potential above B
    var vM = V * S / (Q + S);       // mid-right potential above B
    return {
      vL: vL, vM: vM,
      vth: vL - vM,
      rth: P * R / (P + R) + Q * S / (Q + S)
    };
  }

  /** Galvanometer current, positive = current flows L → M through the meter. */
  function galvanometerCurrent(P, Q, R, S, V, Rg) {
    var t = thevenin(P, Q, R, S, V);
    return t.vth / (t.rth + Rg);
  }

  N.physics = N.physics || {};
  N.physics.wheatstone = {
    balanceS: balanceS,
    isBalanced: isBalanced,
    thevenin: thevenin,
    galvanometerCurrent: galvanometerCurrent
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
