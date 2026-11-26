/* Nerdlyy — Relativistic energy physics (pure, Node-testable).
   A particle of rest mass m at speed v = beta*c has:
     rest energy   E0 = m c^2
     total energy  E  = gamma m c^2
     kinetic       K  = (gamma - 1) m c^2   (classical limit 0.5 m v^2)
     momentum      p  = gamma m v
   plus the mass-energy converter m <-> E = m c^2. Constants follow the
   Chapter 11 convention c = 2.998e8 m/s, so the proton rest energy comes
   out as 938.3 MeV (PDG 938.272 MeV at the exact c). */
(function (N) {
  'use strict';
  var C = 2.998e8;                 /* m/s */
  var C2 = C * C;                  /* m^2/s^2 */
  var MEV_J = 1.602176634e-13;     /* J per MeV */

  var PARTICLES = {
    proton: { id: 'proton', name: 'Proton', mKg: 1.67262192369e-27 },
    electron: { id: 'electron', name: 'Electron', mKg: 9.1093837015e-31 }
  };

  function clampBeta(b) {
    if (!isFinite(b)) return 0;
    return Math.min(0.9999, Math.max(0, b));
  }

  function gamma(beta) {
    var b = clampBeta(beta);
    return 1 / Math.sqrt(Math.max(1e-12, 1 - b * b));
  }

  function particle(id) {
    return PARTICLES[id] || PARTICLES.proton;
  }

  /** Rest energy mc^2 in joules. */
  function restEnergy(mKg) { return mKg * C2; }

  /** Total energy E = gamma m c^2 in joules. */
  function totalEnergy(mKg, beta) { return gamma(beta) * restEnergy(mKg); }

  /** Relativistic kinetic energy K = (gamma - 1) m c^2 in joules. */
  function kinetic(mKg, beta) { return (gamma(beta) - 1) * restEnergy(mKg); }

  /** Classical kinetic energy 0.5 m v^2 in joules (low-speed limit). */
  function classicalKE(mKg, beta) {
    var v = clampBeta(beta) * C;
    return 0.5 * mKg * v * v;
  }

  /** Relativistic momentum p = gamma m v in kg m/s. */
  function momentum(mKg, beta) {
    var b = clampBeta(beta);
    return gamma(b) * mKg * b * C;
  }

  /** Joules -> MeV. */
  function toMeV(J) { return J / MEV_J; }

  /** MeV -> joules. */
  function toJ(MeV) { return MeV * MEV_J; }

  /** Mass-energy converter: kg -> joules (E = m c^2). */
  function massEnergy(mKg) { return mKg * C2; }

  /** Mass-energy converter: joules -> kg (m = E / c^2). */
  function energyMass(EJ) { return EJ / C2; }

  /** How far relativity has pulled ahead: K / (0.5 m v^2).
      Returns 1 in the rest limit, Infinity when classical is zero. */
  function ratioKE(mKg, beta) {
    var b = clampBeta(beta);
    var kc = classicalKE(mKg, b);
    if (kc <= 0) return b > 0 ? Infinity : 1;
    return kinetic(mKg, b) / kc;
  }

  N.physics = N.physics || {};
  N.physics.relativisticEnergy = {
    C: C, C2: C2, MEV_J: MEV_J,
    PARTICLES: PARTICLES,
    clampBeta: clampBeta,
    gamma: gamma,
    particle: particle,
    restEnergy: restEnergy,
    totalEnergy: totalEnergy,
    kinetic: kinetic,
    classicalKE: classicalKE,
    momentum: momentum,
    toMeV: toMeV,
    toJ: toJ,
    massEnergy: massEnergy,
    energyMass: energyMass,
    ratioKE: ratioKE
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
