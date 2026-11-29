/* Nerdlyy — Continuity physics module (pure, Node-testable).
   Conservation of mass for incompressible pipe flow: the volume flow rate
   Q = A v is the same at every cross-section, so A1 v1 = A2 v2.
   Idealizations: incompressible fluid, no leaks, steady flow, flat
   velocity profile (the lab draws a slight profile for realism but the
   readouts use the mean speed). */
(function (N) {
  'use strict';

  /** Speed in a section of area A2 given (A1, v1) upstream. */
  function velocityOut(A1, v1, A2) { return A2 > 0 ? A1 * v1 / A2 : 0; }

  /** Mean speed in a section of area A carrying flow rate Q. */
  function speedInSection(A, Q) { return A > 0 ? Q / A : 0; }

  /** Volume flow rate Q = A v (m³/s). */
  function flowRate(A, v) { return A * v; }

  /** Mass flow rate ṁ = ρ A v (kg/s) — what is truly conserved. */
  function massFlowRate(rho, A, v) { return rho * A * v; }

  /** Pipe diameter giving cross-sectional area A (m). */
  function diameterForArea(A) { return Math.sqrt(4 * Math.max(0, A) / Math.PI); }

  N.physics = N.physics || {};
  N.physics.continuity = {
    velocityOut: velocityOut, speedInSection: speedInSection,
    flowRate: flowRate, massFlowRate: massFlowRate, diameterForArea: diameterForArea
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
