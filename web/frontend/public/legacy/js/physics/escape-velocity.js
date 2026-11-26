/* Nerdlyy — escape velocity physics (pure): v_esc = √(2GM/R), specific
   energy, apogee of a radial launch, and a velocity-Verlet integrator for
   upward flight under inverse-square gravity. No DOM/canvas. */
(function (N) {
  'use strict';

  var PLANETS = {
    earth: { name: 'Earth', GM: 3.986e14, R: 6.371e6 },
    moon: { name: 'Moon', GM: 4.90e12, R: 1.737e6 },
    jupiter: { name: 'Jupiter', GM: 1.26687e17, R: 7.1492e7 }
  };

  /** Escape speed from the surface: v_esc = √(2GM/R) = √(2gR). */
  function escapeSpeed(GM, R) {
    return Math.sqrt((2 * GM) / R);
  }

  /** Circular-orbit speed at distance r: v_circ = √(GM/r). */
  function circularSpeed(GM, r) {
    return Math.sqrt(GM / r);
  }

  /** Specific (per-kg) mechanical energy: ε = v²/2 − GM/r.
      ε < 0 bound (falls back), ε = 0 escape threshold, ε > 0 escapes. */
  function specificEnergy(v, GM, r) {
    return (v * v) / 2 - GM / r;
  }

  /** Total mechanical energy of a mass m: E = ½mv² − GMm/r. */
  function totalEnergy(m, v, GM, r) {
    return m * specificEnergy(v, GM, r);
  }

  /** Kinetic and potential parts (J) for the energy bars. */
  function energies(m, v, GM, r) {
    return { ke: 0.5 * m * v * v, pe: -(GM * m) / r };
  }

  /** Highest point reached by a radial launch from r0 at v0.
      For ε < 0 the radial ellipse has apogee r_max = −GM/ε;
      for ε ≥ 0 there is no turning point: Infinity. */
  function apogee(r0, v0, GM) {
    var eps = specificEnergy(v0, GM, r0);
    if (eps >= 0) return Infinity;
    return -GM / eps;
  }

  /** One velocity-Verlet step (symplectic, conserves energy well).
      state = {r, v}; returns the state; sets state.landed = true when the
      body returns to the surface (r <= R) moving inward. */
  function step(state, GM, R, dt) {
    var a1 = -GM / (state.r * state.r);
    var rNew = state.r + state.v * dt + 0.5 * a1 * dt * dt;
    if (rNew <= R && state.v < 0) {
      state.r = R; state.v = 0; state.landed = true;
      return state;
    }
    var a2 = -GM / (rNew * rNew);
    state.v = state.v + 0.5 * (a1 + a2) * dt;
    state.r = rNew;
    return state;
  }

  N.physics = N.physics || {};
  N.physics.escape = {
    PLANETS: PLANETS,
    escapeSpeed: escapeSpeed,
    circularSpeed: circularSpeed,
    specificEnergy: specificEnergy,
    totalEnergy: totalEnergy,
    energies: energies,
    apogee: apogee,
    step: step
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
