/* Nerdlyy — Kirchhoff's rules, two-loop network physics (pure).
   Topology: two branches in parallel between top node A and bottom node B.
   Branch 1: EMF E1 in series with R1; branch 2: EMF E2 in series with R2
   (both EMF positive terminals toward node A); branch 3 (middle): R3 alone.
   Unknowns: I1, I2 (up their branches into A), I3 (down through R3).
     Junction at A:  I3 = I1 + I2                (charge conservation)
     Loop 1 (E1-R1-R3): E1 = I1 R1 + I3 R3       (energy conservation)
     Loop 2 (E2-R2-R3): E2 = I2 R2 + I3 R3
   Solved exactly as a 2x2 linear system in (I1, I2). No DOM, no canvas. */
(function (N) {
  'use strict';

  /**
   * solve(E1, E2, R1, R2, R3) → branch currents and check residuals.
   * E2 may be negative (second battery reversed). Returns null if the
   * system is degenerate (all resistances zero).
   */
  function solve(E1, E2, R1, R2, R3) {
    var a11 = R1 + R3, a12 = R3;
    var a21 = R3, a22 = R2 + R3;
    var det = a11 * a22 - a12 * a21;
    if (Math.abs(det) < 1e-12) return null;

    var I1 = (E1 * a22 - E2 * a12) / det;
    var I2 = (E2 * a11 - E1 * a21) / det;
    var I3 = I1 + I2;
    var VA = I3 * R3;                      // potential of node A above B

    return {
      I1: I1, I2: I2, I3: I3, VA: VA,
      V1: I1 * R1, V2: I2 * R2, V3: VA,
      P1: I1 * I1 * R1, P2: I2 * I2 * R2, P3: I3 * I3 * R3,
      PE1: E1 * I1, PE2: E2 * I2,           // positive = delivering power
      Pdelivered: E1 * I1 + E2 * I2,
      Pdissipated: I1 * I1 * R1 + I2 * I2 * R2 + I3 * I3 * R3,
      junctionResidual: I1 + I2 - I3,
      loop1Residual: E1 - I1 * R1 - I3 * R3,
      loop2Residual: E2 - I2 * R2 - I3 * R3,
      system: { a11: a11, a12: a12, a21: a21, a22: a22, b1: E1, b2: E2 }
    };
  }

  N.physics = N.physics || {};
  N.physics.kirchhoff = { solve: solve };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
