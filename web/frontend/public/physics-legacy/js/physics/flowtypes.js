/* Nerdlyy — Flow regimes physics module (pure, Node-testable).
   Reynolds number Re = ρ v d / η as the turbulence flag for pipe flow,
   with the standard engineering band boundaries (disclosed as empirical,
   not sharp): Re below about 2000 — laminar (streamline); 2000–3000 —
   transitional; above 3000 — turbulent. */
(function (N) {
  'use strict';

  var FLUIDS = {
    water: { id: 'water', name: 'Water (20 °C)', rho: 1000, eta: 0.001, tint: '#8DB5F4' },
    air: { id: 'air', name: 'Air', rho: 1.2, eta: 1.8e-5, tint: '#DCE7F5' },
    blood: { id: 'blood', name: 'Blood (37 °C)', rho: 1060, eta: 0.0035, tint: '#B4524A' },
    oil: { id: 'oil', name: 'Light oil', rho: 900, eta: 0.1, tint: '#E4C46A' }
  };

  /** Reynolds number for pipe flow of characteristic diameter d. */
  function reynolds(rho, v, d, eta) {
    return eta > 0 ? Math.abs(rho * v * d) / eta : Infinity;
  }

  /** Regime verdict. Boundaries are empirical conventions, not sharp walls. */
  function regime(Re) {
    if (!isFinite(Re)) return { id: 'turbulent', label: 'Turbulent', short: 'Turbulent' };
    if (Re < 2000) return {
      id: 'laminar', label: 'Laminar (streamline)', short: 'Laminar',
      hint: 'Layers slide smoothly past each other; dye streaks stay parallel.'
    };
    if (Re <= 3000) return {
      id: 'transitional', label: 'Transitional', short: 'Transitional',
      hint: 'Bursts of disorder appear: the flow is deciding which way to go.'
    };
    return {
      id: 'turbulent', label: 'Turbulent', short: 'Turbulent',
      hint: 'Eddies and mixing: dye streaks shred and diffuse across the pipe.'
    };
  }

  N.physics = N.physics || {};
  N.physics.flowtypes = { FLUIDS: FLUIDS, reynolds: reynolds, regime: regime };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
