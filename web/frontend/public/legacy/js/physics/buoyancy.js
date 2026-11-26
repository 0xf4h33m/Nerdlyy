/* Nerdlyy — Buoyancy physics module (pure, Node-testable).
   Archimedes' principle: upthrust equals the weight of displaced fluid,
   F_b = ρ_fluid · V_displaced · g. Used by the Buoyancy lab (block hung
   from a spring scale, dipped into a fluid) and loaded as a dependency by
   the Floating Bodies lab. Idealizations: incompressible fluid of uniform
   density, g constant, no surface-tension effects. */
(function (N) {
  'use strict';

  var FLUIDS = {
    water: { id: 'water', name: 'Water', rho: 1000, tint: '#8DB5F4' },
    oil: { id: 'oil', name: 'Oil', rho: 850, tint: '#E4C46A' },
    mercury: { id: 'mercury', name: 'Mercury', rho: 13600, tint: '#9AA3B2' },
    seawater: { id: 'seawater', name: 'Sea water', rho: 1025, tint: '#7FA8E8' }
  };

  function clamp01(v) { return Math.min(1, Math.max(0, v)); }

  /** Upthrust F_b = ρ_f V_disp g (N). */
  function upthrust(rhoF, Vdisp, g) { return rhoF * Vdisp * g; }

  /** Volume actually below the surface for a dip fraction (0..1). */
  function displacedVolume(V, fraction) { return V * clamp01(fraction); }

  /** True weight of a body: W = ρ_body V g (N). */
  function weight(rhoB, V, g) { return rhoB * V * g; }

  /** Spring-scale reading with the body dipped to `fraction` of its volume.
      Returns Fb, reading (>= 0), whether the body would float free, and the
      apparent weight loss (which always equals Fb while submerged). */
  function immersion(rhoB, V, g, rhoF, fraction) {
    var Vd = displacedVolume(V, fraction);
    var Fb = upthrust(rhoF, Vd, g);
    var W = weight(rhoB, V, g);
    return {
      Vdisp: Vd, Fb: Fb, W: W,
      reading: Math.max(0, W - Fb),
      loss: Math.min(Fb, W),
      wouldFloat: Fb >= W
    };
  }

  /** Density determination by double weighing (fully submerged):
      ρ_body = W_air / (W_air − W_fluid) × ρ_fluid. */
  function densityFromWeighing(Wair, Wfl, rhoF) {
    var d = Wair - Wfl;
    return d > 0 ? Wair / d * rhoF : Infinity;
  }

  N.physics = N.physics || {};
  N.physics.buoyancy = {
    FLUIDS: FLUIDS,
    upthrust: upthrust, displacedVolume: displacedVolume, weight: weight,
    immersion: immersion, densityFromWeighing: densityFromWeighing
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
