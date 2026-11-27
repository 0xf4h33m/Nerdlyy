/* Nerdlyy — Bernoulli physics module (pure, Node-testable).
   Energy conservation per unit volume for ideal flow along a streamline:
   P + ½ρv² + ρgh = constant. Two applications:
     venturi()  — horizontal constriction: continuity gives v2 = A1v1/A2,
                  then Bernoulli gives the pressure drop P1 − P2 = ½ρ(v2²−v1²)
     torricelli() — tank drain: efflux speed v = √(2gh), the same speed a
                  body would gain falling freely from the surface to the hole
   Idealizations (disclosed in the labs): incompressible, non-viscous,
   steady flow; no pump losses. drainStep() integrates the falling tank
   level with the exact dh/dt = −(Ao/At)√(2gh) law (quasi-static). */
(function (N) {
  'use strict';

  /** Dynamic pressure ½ρv² (Pa) — kinetic energy per unit volume. */
  function dynamicPressure(rho, v) { return 0.5 * rho * v * v; }

  /** Continuity helper used by the venturi: throat speed v2 = A1 v1 / A2. */
  function velocityOut(A1, v1, A2) { return A2 > 0 ? A1 * v1 / A2 : 0; }

  /** Continuity helper: volume flow rate Q = A v (m³/s). */
  function flowRate(A, v) { return A * v; }

  /** Full Bernoulli sum along a streamline point (Pa). */
  function bernoulliSum(P, rho, v, h, g) { return P + 0.5 * rho * v * v + rho * g * h; }

  /** Venturi meter solution for a horizontal pipe.
      Returns speeds, flow rate, pressure drop and both dynamic pressures. */
  function venturi(A1, v1, A2, rho, P1) {
    var v2 = A2 > 0 ? A1 * v1 / A2 : 0;
    var dP = 0.5 * rho * (v2 * v2 - v1 * v1);   // P1 − P2 (horizontal, h equal)
    return {
      v1: v1, v2: v2, Q: A1 * v1,
      dP: dP, P2: P1 - dP,
      dyn1: 0.5 * rho * v1 * v1, dyn2: 0.5 * rho * v2 * v2,
      total1: P1 + 0.5 * rho * v1 * v1, total2: (P1 - dP) + 0.5 * rho * v2 * v2
    };
  }

  /** Torricelli efflux speed from a hole h below the surface (m/s). */
  function torricelli(h, g) { return Math.sqrt(2 * (g || 9.8) * Math.max(0, h)); }

  /** Range of the jet when the orifice sits yHole above the ground (m). */
  function jetRange(h, yHole, g) {
    var gEff = g || 9.8;
    var v = torricelli(h, gEff);
    var t = Math.sqrt(2 * Math.max(0, yHole) / gEff);
    return v * t;
  }

  /** Advance a draining tank one step (quasi-static Torricelli).
      state: { h (m), v (m/s) }; p: { At (tank area), Ao (orifice area), g }.
      On return, state.v is the efflux speed at the new level state.h. */
  function drainStep(state, p, dt) {
    if (p.At > 0 && state.h > 0) {
      var vNow = torricelli(state.h, p.g);
      state.h = Math.max(0, state.h - (p.Ao / p.At) * vNow * dt);
    }
    state.v = torricelli(state.h, p.g);
    return state;
  }

  N.physics = N.physics || {};
  N.physics.bernoulli = {
    dynamicPressure: dynamicPressure, velocityOut: velocityOut, flowRate: flowRate,
    bernoulliSum: bernoulliSum,
    venturi: venturi, torricelli: torricelli, jetRange: jetRange, drainStep: drainStep
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
