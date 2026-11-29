/* Nerdlyy — Antimatter physics (pure, no DOM).
   Annihilation and pair production bookkeeping in units of MeV.

   Facts the module is built on:
   - electron rest energy m_e c^2 = 0.511 MeV (0.510999 MeV, rounded)
   - e- + e+ at rest -> exactly two photons of 0.511 MeV (511 keV) each,
     emitted back-to-back so the total momentum stays zero; total 1.022 MeV
   - pair production gamma -> e- + e+ requires E_gamma >= 2 m_e c^2
     = 1.022 MeV, and a nearby nucleus (or another particle) to absorb
     recoil momentum: a single photon cannot do it alone
   - photon momentum p = E/c */
(function (N) {
  'use strict';

  var ME_C2 = 0.511;            /* electron rest energy, MeV */
  var THRESHOLD = 2 * ME_C2;    /* 1.022 MeV */

  /** Photon momentum p = E/c, returned in MeV/c for E in MeV. */
  function photonMomentum(E) {
    if (!(E > 0)) return 0;
    return E;                   /* with c = 1 units, p = E numerically */
  }

  /**
   * Annihilation of e- and e+ meeting head-on with equal kinetic energy
   * keEach (MeV). Total momentum is zero, so the two photons carry equal
   * energy back-to-back: each gets m_e c^2 + keEach.
   */
  function annihilationPhotons(keEach) {
    var ke = Math.max(0, keEach || 0);
    var each = ME_C2 + ke;
    return {
      each: each,                       /* MeV per photon */
      total: 2 * each,                  /* MeV */
      restShare: 2 * ME_C2,             /* rest energy converted */
      keShare: 2 * ke,                  /* kinetic energy carried along */
      pEach: photonMomentum(each),      /* MeV/c, equal and opposite */
      momentumBefore: 0,                /* equal opposite momenta cancel */
      momentumAfter: 0                  /* two equal opposite photons */
    };
  }

  /**
   * Pair production: gamma of energy E (MeV) near a nucleus.
   * Returns {possible, reason, excess, keEach, keTotal}. Below threshold
   * the photon simply cannot pay the rest-mass bill. Above threshold the
   * excess appears as kinetic energy; the lab splits it equally between
   * e- and e+ (a model: the nucleus takes a small, momentum-required share
   * and the split need not be symmetric).
   */
  function pairProduction(E) {
    if (!(E > 0)) return { possible: false, reason: 'a photon with no energy makes nothing', excess: 0, keTotal: 0, keEach: 0 };
    if (E < THRESHOLD) {
      return {
        possible: false,
        reason: 'E = ' + E.toFixed(3) + ' MeV is below the 2 m_e c\u00b2 = 1.022 MeV threshold \u2014 the photon cannot pay for two electron rest masses',
        excess: 0, keTotal: 0, keEach: 0
      };
    }
    var excess = E - THRESHOLD;
    return {
      possible: true,
      reason: 'threshold met: E \u2265 2 m_e c\u00b2',
      excess: excess,
      keTotal: excess,
      keEach: excess / 2
    };
  }

  /**
   * Why one photon alone cannot produce a pair in empty space:
   * energy and momentum cannot both be conserved. A photon carries
   * p = E/c; the lightest possible pair (both particles at rest) carries
   * zero momentum and energy 2 m_e c^2. No Lorentz frame fixes this, so a
   * third body (a nucleus) must soak up the leftover momentum.
   */
  function singlePhotonPairPossible() {
    return false;               /* never: momentum conservation forbids it */
  }

  /** Speed v/c of an electron with kinetic energy K (MeV):
      gamma = 1 + K/(m_e c^2), beta = sqrt(1 - 1/gamma^2). */
  function betaFromKE(K) {
    var ke = Math.max(0, K || 0);
    var gamma = 1 + ke / ME_C2;
    if (gamma <= 1) return 0;
    return Math.sqrt(1 - 1 / (gamma * gamma));
  }

  /** PET scan facts used by the UI (honest, textbook-level). */
  var PET = {
    isotope: 'fluorine-18',
    halfLifeLabel: 't\u00bd \u2248 110 minutes',
    how: 'A glucose-like molecule carrying F-18 is injected; the patient\u2019s most glucose-hungry tissue (often a tumour) absorbs it. Each F-18 nucleus decays by \u03b2\u207a, emitting a positron that annihilates with a nearby electron within millimetres. Two 511 keV photons fly out back-to-back, and the ring of detectors registers them within nanoseconds of each other. Only events seen by two opposite detectors count \u2014 the annihilation happened on the line joining them. Intersect enough lines and the tracer lights up as an image.'
  };

  /** The open matter-dominance question, stated honestly. */
  var MATTER_DOMINANCE = 'The Big Bang should have produced matter and antimatter in equal amounts \u2014 yet everything we can see is matter. Something must have favoured matter by about one part in a billion. The Standard Model contains a small asymmetry of the right kind (CP violation in weak interactions), but every calculation of it falls far short of the observed imbalance. Where the antimatter went is an open question: candidate answers (leptogenesis, CP violation beyond the Standard Model) are active research, not settled physics. This lab will not pretend otherwise.';

  N.physics = N.physics || {};
  N.physics.antimatter = {
    ME_C2: ME_C2,
    THRESHOLD: THRESHOLD,
    photonMomentum: photonMomentum,
    annihilationPhotons: annihilationPhotons,
    pairProduction: pairProduction,
    singlePhotonPairPossible: singlePhotonPairPossible,
    betaFromKE: betaFromKE,
    PET: PET,
    MATTER_DOMINANCE: MATTER_DOMINANCE
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
