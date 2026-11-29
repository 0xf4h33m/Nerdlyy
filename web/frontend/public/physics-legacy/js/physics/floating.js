/* Nerdlyy — Floating bodies physics module (pure, Node-testable).
   Law of floatation: a body floats when its average density is below the
   fluid's, settling so that the submerged fraction equals ρ_body/ρ_fluid.
   Also models the loaded-boat problem (critical cargo before swamping) and
   the damped vertical settle of a floating prism (for the lab animation).
   Idealizations: uniform-density prism, incompressible fluid, linear
   damping (real wave-making drag is speed-dependent). */
(function (N) {
  'use strict';

  function clamp01(v) { return Math.min(1, Math.max(0, v)); }

  /** Submerged volume fraction of a floating body: ρ_body / ρ_fluid.
      Clamped to [0,1]: 1 means fully submerged (neutral or sinking). */
  function submergedFraction(rhoB, rhoF) { return rhoF > 0 ? clamp01(rhoB / rhoF) : 1; }

  function floats(rhoB, rhoF) { return rhoB < rhoF; }

  /** Draft (depth below the surface) of a uniform block of height h. */
  function draftDepth(rhoB, rhoF, h) { return submergedFraction(rhoB, rhoF) * h; }

  /** Maximum cargo mass a boat of hull volume V and dry mass mBoat can
      carry before the hull is exactly fully submerged (kg). */
  function criticalCargo(mBoat, V, rhoF) { return Math.max(0, rhoF * V - mBoat); }

  /** Submerged fraction of the hull when carrying total mass mTotal. */
  function loadedFraction(mTotal, V, rhoF) {
    return (V > 0 && rhoF > 0) ? clamp01(mTotal / (rhoF * V)) : 1;
  }

  /** One step of the damped vertical settle of a uniform prism.
      state: { y = draft (m), v (m/s, +down) }.
      p: { rhoF, g, area (cross-section, m²), height (m), m (kg), c (damping, kg/s) }.
      Fully submerged bodies keep F_b = ρ_f V g and keep sinking. */
  function settleStep(state, p, dt) {
    var h = p.height, As = p.area, m = p.m;
    var submerged = Math.min(state.y, h);
    var Vdisp = As * Math.max(0, submerged);
    var Fb = p.rhoF * Vdisp * p.g;
    var Fnet = m * p.g - Fb - p.c * state.v;
    var a = Fnet / m;
    var vNew = state.v + a * dt;
    /* no bouncing out through y < 0 with downward gravity only: clamp at surface */
    if (state.y < 0 && vNew < 0) { state.y = 0; state.v = 0; return a; }
    state.v = vNew;
    state.y += state.v * dt;
    if (state.y < 0) { state.y = 0; state.v = 0; }
    return a;
  }

  N.physics = N.physics || {};
  N.physics.floating = {
    submergedFraction: submergedFraction, floats: floats,
    draftDepth: draftDepth, criticalCargo: criticalCargo,
    loadedFraction: loadedFraction, settleStep: settleStep
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
