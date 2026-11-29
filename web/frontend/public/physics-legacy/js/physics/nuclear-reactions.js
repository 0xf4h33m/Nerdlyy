/* Nerdlyy — Nuclear reactions physics (pure, no DOM).
   Reaction bookkeeping: balance A and Z, compute the Q value from rest
   masses (1 u c^2 = 931.5 MeV) and share the available kinetic energy
   among the products with the equal-momentum rule (exact for two-body
   final states, a model for three or more).

   Masses are atomic masses in u. For any balanced reaction the electron
   counts cancel exactly (Z is conserved), so atomic masses give the same
   Q as nuclear masses — the standard textbook trick. */
(function (N) {
  'use strict';

  var U_MEV = 931.5;              /* 1 u c^2 = 931.5 MeV */

  /* Selected species: key -> {sym, name, Z, A, m (u, atomic)} */
  var SPECIES = {
    n:     { sym: 'n',      name: 'neutron',            Z: 0,  A: 1,   m: 1.008665 },
    h1:    { sym: '\u00b9H',  name: 'hydrogen-1 (proton)', Z: 1,  A: 1,   m: 1.007825 },
    h2:    { sym: '\u00b2H',  name: 'deuterium',          Z: 1,  A: 2,   m: 2.014102 },
    h3:    { sym: '\u00b3H',  name: 'tritium',            Z: 1,  A: 3,   m: 3.016049 },
    he3:   { sym: '\u00b3He', name: 'helium-3',           Z: 2,  A: 3,   m: 3.016029 },
    he4:   { sym: '\u2074He', name: 'helium-4 (alpha)',   Z: 2,  A: 4,   m: 4.002603 },
    c12:   { sym: '\u00b9\u00b2C', name: 'carbon-12',     Z: 6,  A: 12,  m: 12.000000 },
    n14:   { sym: '\u00b9\u2074N', name: 'nitrogen-14',   Z: 7,  A: 14,  m: 14.003074 },
    o16:   { sym: '\u00b9\u2076O', name: 'oxygen-16',     Z: 8,  A: 16,  m: 15.994915 },
    o17:   { sym: '\u00b9\u2077O', name: 'oxygen-17',     Z: 8,  A: 17,  m: 16.999132 },
    ba144: { sym: '\u00b9\u2074\u2074Ba', name: 'barium-144', Z: 56, A: 144, m: 143.922953 },
    kr89:  { sym: '\u2078\u2079Kr',  name: 'krypton-89',  Z: 36, A: 89,  m: 88.917640 },
    xe140: { sym: '\u00b9\u2074\u2070Xe', name: 'xenon-140', Z: 54, A: 140, m: 139.921646 },
    sr94:  { sym: '\u2079\u2074Sr',  name: 'strontium-94', Z: 38, A: 94, m: 93.915361 },
    u235:  { sym: '\u00b2\u00b3\u2075U',  name: 'uranium-235', Z: 92, A: 235, m: 235.043930 },
    u238:  { sym: '\u00b2\u00b3\u2078U',  name: 'uranium-238', Z: 92, A: 238, m: 238.050788 }
  };

  /* Reaction presets: {id, label, proj, target, products[], ke (MeV), note} */
  var PRESETS = [
    {
      id: 'fission', label: 'Fission \u2014 n + \u00b2\u00b3\u2075U',
      proj: 'n', target: 'u235', products: ['ba144', 'kr89', 'n', 'n', 'n'], ke: 0.1,
      note: 'Thermal neutron splits uranium-235: \u00b9\u2074\u2074Ba + \u2078\u2079Kr + 3 neutrons. The prompt Q of this fragment split is about 173 MeV; beta decays of the fragments add roughly 25 MeV more on the way to the quoted ~200 MeV per fission.'
    },
    {
      id: 'fusion', label: 'Fusion \u2014 \u00b2H + \u00b3H',
      proj: 'h2', target: 'h3', products: ['he4', 'n'], ke: 0.05,
      note: 'Deuterium-tritium fusion, the easiest fusion reaction: \u2074He + neutron with Q \u2248 17.6 MeV. Per nucleon that is about 3.5 MeV \u2014 four times fission\u2019s yield.'
    },
    {
      id: 'rutherford', label: 'Rutherford \u2014 \u03b1 + \u00b9\u2074N',
      proj: 'he4', target: 'n14', products: ['o17', 'h1'], ke: 5.0,
      note: 'The 1919 transmutation of nitrogen into oxygen: \u03b1 + \u00b9\u2074N \u2192 \u00b9\u2077O + proton. Q is negative (\u22121.19 MeV), so the alpha must arrive with at least that much kinetic energy \u2014 Rutherford\u2019s radium alphas carried about 5 MeV.'
    },
    {
      id: 'custom', label: 'Custom reaction', proj: 'n', target: 'h1', products: ['h2'], ke: 1.0,
      note: 'Build any reaction from the species table \u2014 the balancer checks A and Z live and settles the energy books the moment both sides balance.'
    }
  ];

  /** Sum mass number, charge and rest mass over a list of species keys. */
  function sums(keys) {
    var A = 0, Z = 0, m = 0;
    (keys || []).forEach(function (k) {
      var s = SPECIES[k];
      if (!s) return;
      A += s.A; Z += s.Z; m += s.m;
    });
    return { A: A, Z: Z, m: m };
  }

  /** Conservation check: {dA, dZ, balanced}. */
  function checkBalance(initKeys, finalKeys) {
    var a = sums(initKeys), b = sums(finalKeys);
    return { dA: a.A - b.A, dZ: a.Z - b.Z, balanced: a.A === b.A && a.Z === b.Z };
  }

  /** Q value in MeV: (m_initial - m_final) c^2. Sign convention:
      Q > 0 exothermic (mass lost, energy released), Q < 0 endothermic. */
  function qValue(initKeys, finalKeys) {
    var a = sums(initKeys), b = sums(finalKeys);
    return (a.m - b.m) * U_MEV;
  }

  /** Mass difference in u (positive = released). */
  function massDifference(initKeys, finalKeys) {
    return sums(initKeys).m - sums(finalKeys).m;
  }

  /** Minimum projectile kinetic energy for an endothermic reaction. */
  function thresholdKE(Q) {
    return Q < 0 ? -Q : 0;
  }

  /** Equal-momentum kinetic-energy shares for the products.
      Exact for two products; a fair model for three or more (real many-body
      splits have a range of partitions \u2014 the lab states this assumption).
      Returns null when no energy is available (Q + ke <= 0). */
  function energyShares(finalKeys, Q, projKE) {
    var avail = Q + Math.max(0, projKE || 0);
    if (!(avail > 0) || !finalKeys || !finalKeys.length) return null;
    var invSum = 0, i;
    for (i = 0; i < finalKeys.length; i++) invSum += 1 / SPECIES[finalKeys[i]].m;
    if (!(invSum > 0)) return null;
    var out = [];
    for (i = 0; i < finalKeys.length; i++) {
      var s = SPECIES[finalKeys[i]];
      var E = avail * (1 / s.m) / invSum;          /* MeV */
      var vOverC = Math.sqrt(2 * E / (s.m * U_MEV)); /* non-relativistic v/c */
      out.push({ key: finalKeys[i], sym: s.sym, E: E, vOverC: vOverC });
    }
    out.available = avail;
    return out;
  }

  /** Full reaction state used by the UI (and by the tests). */
  function reactionState(cfg) {
    var init = [cfg.proj, cfg.target];
    var bal = checkBalance(init, cfg.products);
    var Q = qValue(init, cfg.products);
    var ke = Math.max(0, cfg.ke || 0);
    var st = {
      proj: cfg.proj, target: cfg.target, products: (cfg.products || []).slice(),
      ke: ke,
      initA: sums(init).A, finalA: sums(cfg.products).A,
      initZ: sums(init).Z, finalZ: sums(cfg.products).Z,
      dA: bal.dA, dZ: bal.dZ, balanced: bal.balanced,
      dm: massDifference(init, cfg.products),
      Q: Q,
      exothermic: Q > 0,
      threshold: thresholdKE(Q),
      available: bal.balanced ? Q + ke : NaN,
      canRun: bal.balanced && (Q + ke > 0)
    };
    st.shares = st.canRun ? energyShares(cfg.products, Q, ke) : null;
    return st;
  }

  N.physics = N.physics || {};
  N.physics.nuclearReactions = {
    U_MEV: U_MEV,
    SPECIES: SPECIES,
    PRESETS: PRESETS,
    sums: sums,
    checkBalance: checkBalance,
    qValue: qValue,
    massDifference: massDifference,
    thresholdKE: thresholdKE,
    energyShares: energyShares,
    reactionState: reactionState
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
