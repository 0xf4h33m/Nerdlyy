/* Nerdlyy — Binding energy physics (pure, no DOM).
   Mass-defect workbench: dm = Z m_p + N m_n - M_nucleus with the electron
   books handled via atomic masses (M_nucleus = M_atom - Z m_e).
   E_B = dm c^2 with 1 u c^2 = 931.5 MeV; B/A versus A builds the famous
   curve with its iron-56 peak. */
(function (N) {
  'use strict';

  var M_P = 1.00727647;      /* proton (u) */
  var M_N = 1.00866492;      /* neutron (u) */
  var M_E = 0.00054858;      /* electron (u) */
  var U_C2 = 931.5;          /* MeV per u */

  /* Nuclide table: atomic masses (u). */
  var NUCLIDES = [
    { Z: 1, N: 1, sym: 'H', name: 'deuterium', mass: 2.01410178 },
    { Z: 2, N: 1, sym: 'He', name: 'helium-3', mass: 3.01602932 },
    { Z: 2, N: 2, sym: 'He', name: 'helium-4', mass: 4.00260325 },
    { Z: 3, N: 3, sym: 'Li', name: 'lithium-6', mass: 6.01512289 },
    { Z: 3, N: 4, sym: 'Li', name: 'lithium-7', mass: 7.01600344 },
    { Z: 4, N: 5, sym: 'Be', name: 'beryllium-9', mass: 9.01218307 },
    { Z: 5, N: 6, sym: 'B', name: 'boron-11', mass: 11.00930536 },
    { Z: 6, N: 6, sym: 'C', name: 'carbon-12', mass: 12.00000000 },
    { Z: 6, N: 7, sym: 'C', name: 'carbon-13', mass: 13.00335484 },
    { Z: 7, N: 7, sym: 'N', name: 'nitrogen-14', mass: 14.00307400 },
    { Z: 8, N: 8, sym: 'O', name: 'oxygen-16', mass: 15.99491462 },
    { Z: 8, N: 10, sym: 'O', name: 'oxygen-18', mass: 17.99915961 },
    { Z: 10, N: 10, sym: 'Ne', name: 'neon-20', mass: 19.99244018 },
    { Z: 11, N: 12, sym: 'Na', name: 'sodium-23', mass: 22.98976928 },
    { Z: 12, N: 12, sym: 'Mg', name: 'magnesium-24', mass: 23.98504170 },
    { Z: 14, N: 14, sym: 'Si', name: 'silicon-28', mass: 27.97692653 },
    { Z: 18, N: 22, sym: 'Ar', name: 'argon-40', mass: 39.96238312 },
    { Z: 20, N: 20, sym: 'Ca', name: 'calcium-40', mass: 39.96259086 },
    { Z: 26, N: 30, sym: 'Fe', name: 'iron-56', mass: 55.93493633 },
    { Z: 28, N: 34, sym: 'Ni', name: 'nickel-62', mass: 61.92834540 },
    { Z: 36, N: 48, sym: 'Kr', name: 'krypton-84', mass: 83.91149773 },
    { Z: 50, N: 70, sym: 'Sn', name: 'tin-120', mass: 119.90219700 },
    { Z: 56, N: 82, sym: 'Ba', name: 'barium-138', mass: 137.90524700 },
    { Z: 82, N: 126, sym: 'Pb', name: 'lead-208', mass: 207.97665254 },
    { Z: 92, N: 143, sym: 'U', name: 'uranium-235', mass: 235.04392819 },
    { Z: 92, N: 146, sym: 'U', name: 'uranium-238', mass: 238.05078699 }
  ];
  NUCLIDES.forEach(function (n, i) { n.id = i; n.A = n.Z + n.N; });

  /** Find a nuclide by (Z, N); returns the table entry or null. */
  function nuclide(Z, N) {
    for (var i = 0; i < NUCLIDES.length; i++) {
      if (NUCLIDES[i].Z === Z && NUCLIDES[i].N === N) return NUCLIDES[i];
    }
    return null;
  }

  /**
   * Mass-defect analysis for an atomic mass M_atom (u).
   * Nuclear mass = M_atom - Z m_e, then
   *   dm  = Z m_p + N m_n - M_nucleus          (u)
   *   E_B = dm x 931.5                          (MeV)
   *   B/A = E_B / A                             (MeV per nucleon)
   */
  function analyse(Z, N, M_atom) {
    var A = Z + N;
    var M_nuc = M_atom - Z * M_E;
    var dm = Z * M_P + N * M_N - M_nuc;
    var E = dm * U_C2;
    return {
      Z: Z, N: N, A: A, M_atom: M_atom, M_nucleus: M_nuc,
      partsMass: Z * M_P + N * M_N,
      dm: dm, E: E, BA: E / A
    };
  }

  /** Analysis of a table nuclide. */
  function analyseById(id) {
    var n = NUCLIDES[id];
    if (!n) return null;
    var r = analyse(n.Z, n.N, n.mass);
    r.name = n.name; r.sym = n.sym; r.id = id;
    return r;
  }

  /** Full B/A versus A curve from the table (sorted by A). */
  function curve() {
    return NUCLIDES.map(function (n) { return analyseById(n.id); })
      .sort(function (a, b) { return a.A - b.A; });
  }

  /** The peak nuclide of the table by B/A (iron-56). */
  function peak() {
    var best = null;
    curve().forEach(function (r) { if (!best || r.BA > best.BA) best = r; });
    return best;
  }

  /**
   * Extra binding energy (MeV) available if a nuclide were rebuilt at the
   * iron-56 peak: (B/A)_Fe - (B/A)_nuclide, times A. Positive for both very
   * light (fusion climbs up) and very heavy (fission slides down) nuclides.
   */
  function energyToPeak(id) {
    var r = analyseById(id);
    if (!r) return 0;
    var pk = peak();
    return (pk.BA - r.BA) * r.A;
  }

  N.physics = N.physics || {};
  N.physics.bindingEnergy = {
    M_P: M_P, M_N: M_N, M_E: M_E, U_C2: U_C2,
    NUCLIDES: NUCLIDES,
    nuclide: nuclide,
    analyse: analyse,
    analyseById: analyseById,
    curve: curve,
    peak: peak,
    energyToPeak: energyToPeak
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
