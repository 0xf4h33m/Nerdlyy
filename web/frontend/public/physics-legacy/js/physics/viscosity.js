/* Nerdlyy — Viscosity & Stokes' law physics module (pure, Node-testable).
   Stokes drag on a small sphere at low speed: F = 6 π η r v.
   Combining with weight and buoyancy gives the terminal velocity
   v_t = 2 r² (ρ_s − ρ_f) g / (9 η), the basis of the falling-sphere
   method for measuring viscosity. step() integrates the fall from rest.
   Disclosed validity limits: Stokes' law holds only for creeping flow
   (sphere Reynolds number Re_p = ρ_f v d / η of order 1 or less) and an
   unbounded fluid; the lab reports Re_p so the regime is always visible. */
(function (N) {
  'use strict';

  var SPHERES = {
    steel: { id: 'steel', name: 'Steel', rho: 7800 },
    glass: { id: 'glass', name: 'Glass', rho: 2500 },
    lead: { id: 'lead', name: 'Lead', rho: 11300 }
  };

  var FLUIDS = {
    oil: { id: 'oil', name: 'Machine oil', rho: 900, eta: 0.5, tint: '#E4C46A' },
    glycerin: { id: 'glycerin', name: 'Glycerin', rho: 1260, eta: 1.5, tint: '#D9E8F2' },
    honey: { id: 'honey', name: 'Honey', rho: 1420, eta: 10, tint: '#D9A441' },
    water: { id: 'water', name: 'Water', rho: 1000, eta: 0.001, tint: '#8DB5F4' }
  };

  /** Stokes drag force (N). */
  function stokesForce(eta, r, v) { return 6 * Math.PI * eta * r * v; }

  /** Sphere mass (kg). */
  function sphereMass(r, rhoS) { return (4 / 3) * Math.PI * r * r * r * rhoS; }

  /** Effective driving force: weight minus buoyancy (N). */
  function effectiveWeight(r, rhoS, rhoF, g) {
    return (4 / 3) * Math.PI * r * r * r * (rhoS - rhoF) * g;
  }

  /** Terminal velocity from Stokes balance: v_t = 2r²(ρs−ρf)g / (9η) (m/s). */
  function terminalVelocity(r, rhoS, rhoF, g, eta) {
    return eta > 0 ? 2 * r * r * (rhoS - rhoF) * g / (9 * eta) : 0;
  }

  /** Inverse problem: η from a measured terminal velocity (Pa·s). */
  function etaFromTerminal(r, rhoS, rhoF, g, vt) {
    return vt > 0 ? 2 * r * r * (rhoS - rhoF) * g / (9 * vt) : 0;
  }

  /** Sphere Reynolds number Re_p = ρ_f v d / η — the Stokes-validity flag. */
  function sphereReynolds(rhoF, v, r, eta) {
    return eta > 0 ? rhoF * Math.abs(v) * (2 * r) / eta : Infinity;
  }

  /** Advance the falling sphere one step (semi-implicit: the drag is
      evaluated at the new speed, so v approaches v_t monotonically for
      any dt). state: { y (m fallen), v (m/s) }; p: { r, rhoS, rhoF, eta, g }. */
  function step(state, p, dt) {
    var m = sphereMass(p.r, p.rhoS);
    var Weff = effectiveWeight(p.r, p.rhoS, p.rhoF, p.g);
    var b = 6 * Math.PI * p.eta * p.r;   // Stokes drag coefficient (N·s/m)
    var vOld = state.v;
    var vNew = (state.v + (Weff / m) * dt) / (1 + (b / m) * dt);
    state.v = vNew;
    state.y += state.v * dt;
    return (vNew - vOld) / dt;           // effective acceleration this step
  }

  N.physics = N.physics || {};
  N.physics.viscosity = {
    SPHERES: SPHERES, FLUIDS: FLUIDS,
    stokesForce: stokesForce, sphereMass: sphereMass, effectiveWeight: effectiveWeight,
    terminalVelocity: terminalVelocity, etaFromTerminal: etaFromTerminal,
    sphereReynolds: sphereReynolds, step: step
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
