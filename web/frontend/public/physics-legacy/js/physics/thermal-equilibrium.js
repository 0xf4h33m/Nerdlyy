/* Nerdlyy — Thermal Mixing / Calorimetry physics (pure).
   Two bodies in an insulated (or leaky) container exchange heat with each
   other and, if insulation is imperfect, with the room. Perfect insulation
   converges to the textbook mixing temperature m1c1(T1-Tf) = m2c2(Tf-T2). */
(function (N) {
  'use strict';

  var SUBSTANCES = {
    water: { name: 'Water', c: 4186 },
    alcohol: { name: 'Ethyl alcohol', c: 2440 },
    oil: { name: 'Olive oil', c: 1970 }
  };

  function specificHeat(id) {
    var s = SUBSTANCES[id];
    return s ? s.c : 4186;
  }

  /** Final temperature of an insulated mixture (°C or K — differences only). */
  function mixTemperature(m1, c1, T1, m2, c2, T2) {
    var denom = m1 * c1 + m2 * c2;
    if (denom <= 0) return NaN;
    return (m1 * c1 * T1 + m2 * c2 * T2) / denom;
  }

  /** Heat to change temperature: Q = m c dT (J). Sign follows dT. */
  function heatToChange(m, c, dT) { return m * c * dT; }

  /**
   * createMix(cfg): cfg = { m1, c1, T1, m2, c2, T2, Troom,
   *   kMix (J/(s·K) conduction between the two), kLeak (J/(s·K) each body
   *   to the room, 0 = perfect insulation) }
   */
  function createMix(cfg) {
    return {
      m1: cfg.m1, c1: cfg.c1, T1: cfg.T1,
      m2: cfg.m2, c2: cfg.c2, T2: cfg.T2,
      Troom: cfg.Troom != null ? cfg.Troom : 25,
      kMix: cfg.kMix != null ? cfg.kMix : 120,   // J/(s·K)
      kLeak: cfg.kLeak || 0,                     // J/(s·K)
      t: 0,
      Qexchanged: 0,   // J passed from body 1 to body 2 (net)
      Qleaked: 0        // J lost to the room (negative = gained)
    };
  }

  /** Advance the relaxation by dt seconds (explicit Euler). */
  function stepMix(s, dt) {
    var q12 = s.kMix * (s.T1 - s.T2) * dt;       // J from 1 to 2 this step
    var leak1 = s.kLeak * (s.Troom - s.T1) * dt; // J from room to 1
    var leak2 = s.kLeak * (s.Troom - s.T2) * dt; // J from room to 2
    s.T1 += (-q12 + leak1) / (s.m1 * s.c1);
    s.T2 += (q12 + leak2) / (s.m2 * s.c2);
    s.Qexchanged += q12;
    s.Qleaked += -(leak1 + leak2);
    s.t += dt;
  }

  /** Heat each body must still exchange to reach the ideal mix temperature. */
  function heatBalance(m1, c1, T1, m2, c2, T2) {
    var Tf = mixTemperature(m1, c1, T1, m2, c2, T2);
    return {
      Tf: Tf,
      lostByHot: m1 * c1 * (T1 - Tf),
      gainedByCold: m2 * c2 * (Tf - T2)
    };
  }

  N.physics = N.physics || {};
  N.physics.thermalMix = {
    SUBSTANCES: SUBSTANCES,
    specificHeat: specificHeat,
    mixTemperature: mixTemperature,
    heatToChange: heatToChange,
    createMix: createMix,
    stepMix: stepMix,
    heatBalance: heatBalance
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
