/* Nerdlyy — 1D collision engine (pure, Node-testable).
   Two carts on a frictionless air track. Collision types via the coefficient
   of restitution e: elastic (e = 1, KE conserved), inelastic (0 < e < 1),
   perfectly inelastic (e = 0, carts stick together).

   Solving  m1 u1 + m2 u2 = m1 v1 + m2 v2   (momentum)
        and v1 - v2 = -e (u1 - u2)          (restitution)
   gives
     v1 = [(m1 - e m2) u1 + (1 + e) m2 u2] / (m1 + m2)
     v2 = [(m2 - e m1) u2 + (1 + e) m1 u1] / (m1 + m2)
*/
(function (N) {
  'use strict';

  /** Final velocities for a 1D collision. */
  function solve(m1, m2, u1, u2, e) {
    var M = m1 + m2;
    return {
      v1: ((m1 - e * m2) * u1 + (1 + e) * m2 * u2) / M,
      v2: ((m2 - e * m1) * u2 + (1 + e) * m1 * u1) / M
    };
  }

  function ke(m, v) { return 0.5 * m * v * v; }

  /**
   * Full bookkeeping for a collision: velocities, momentum and kinetic
   * energy before/after, energy change, and whether the carts stick.
   */
  function ledger(m1, m2, u1, u2, e) {
    var r = solve(m1, m2, u1, u2, e);
    var pB = m1 * u1 + m2 * u2;
    var pA = m1 * r.v1 + m2 * r.v2;
    var kB = ke(m1, u1) + ke(m2, u2);
    var kA = ke(m1, r.v1) + ke(m2, r.v2);
    return {
      v1: r.v1, v2: r.v2,
      pBefore: pB, pAfter: pA,
      keBefore: kB, keAfter: kA,
      dKE: kA - kB,
      stuck: Math.abs(r.v1 - r.v2) < 1e-9
    };
  }

  /**
   * Air-track step: carts = [{x, v, m, hw}] (hw = half-width in metres).
   * Moves both carts, then applies exactly one collision if they touch
   * while approaching. Returns {collided, ...ledger} or {collided:false}.
   */
  function step(carts, dt, e) {
    var c1 = carts[0], c2 = carts[1];
    c1.x += c1.v * dt;
    c2.x += c2.v * dt;

    var touching = Math.abs(c2.x - c1.x) <= (c1.hw + c2.hw) + 1e-9;
    var approaching = c1.v - c2.v > 1e-9;
    if (touching && approaching) {
      // nudge apart to exactly touching, so a stuck pair stays glued
      var mid = (c1.x * c2.hw + c2.x * c1.hw) / (c1.hw + c2.hw);
      c1.x = mid - c1.hw; c2.x = mid + c2.hw;
      var r = ledger(c1.m, c2.m, c1.v, c2.v, e);
      c1.v = r.v1; c2.v = r.v2;
      if (r.stuck) {
        // keep them moving as one body, separation preserved
        var vcm = r.v1;
        c1.v = vcm; c2.v = vcm;
      }
      r.collided = true;
      return r;
    }
    return { collided: false };
  }

  N.physics = N.physics || {};
  N.physics.collisions = {
    solve: solve,
    ke: ke,
    ledger: ledger,
    step: step
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
