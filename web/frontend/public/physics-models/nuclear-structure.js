/* Nerdlyy — Nuclear structure physics (pure, no DOM).
   Nuclide sandbox: notation, isotopes, radius R = 1.2 A^(1/3) fm, constant
   nuclear density, and a stability verdict (stable / beta-minus / beta-plus /
   alpha emitter) based on the N/Z stability band.

   Verdict engine (honest, layered):
     1. famous hard-coded exceptions (Be-8 -> 2 alpha, Ca-48 doubly magic);
     2. heavy nuclides (Z >= 84 or A >= 210) -> alpha emitter;
     3. beta direction from tabulated ATOMIC masses where both isobars are
        known (Q = dM c^2 in u x 931.5 MeV/u);
     4. otherwise the liquid-drop (semi-empirical mass formula) parabola
        aV A - aS A^(2/3) - aC Z(Z-1)/A^(1/3) - aA (A-2Z)^2/A + pairing.
   The model is disclosed in the lab UI; near band edges nature can disagree. */
(function (N) {
  'use strict';

  /* ---------- constants ---------- */
  var R0 = 1.2;                    // fm, nuclear radius constant
  var M_P = 1.00727647;            // proton mass (u)
  var M_N = 1.00866492;            // neutron mass (u)
  var M_E = 0.00054858;            // electron mass (u)
  var M_H = 1.00782503;            // hydrogen atom mass (u)
  var U_C2 = 931.5;                // MeV per u
  var U_KG = 1.66053906660e-27;    // kg per u
  var FM3_TO_M3 = 1e-45;           // m^3 per fm^3

  /* liquid-drop coefficients (MeV) */
  var aV = 15.75, aS = 17.8, aC = 0.711, aA = 23.7, aP = 11.18;

  /* element symbols, index = Z (0 = neutron) */
  var ELEMENTS = ('n H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni ' +
    'Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr ' +
    'Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th ' +
    'Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og').split(' ');

  /* Curated atomic masses (u) for verdicts and the isotope strip.
     Values are the standard AME tabulations, rounded. */
  var MASSES = {
    '0-1': 1.00866492,
    '1-0': 1.00782503, '1-1': 2.01410178, '1-2': 3.01604928,
    '2-1': 3.01602932, '2-2': 4.00260325, '2-4': 6.01888914,
    '3-3': 6.01512289, '3-4': 7.01600344, '3-5': 8.02248736,
    '4-3': 7.01692883, '4-4': 8.00530510, '4-5': 9.01218307, '4-6': 10.01353383,
    '5-5': 10.01293700, '5-6': 11.00930536, '5-7': 12.01435265,
    '6-5': 11.01143360, '6-6': 12.00000000, '6-7': 13.00335484, '6-8': 14.00324199, '6-9': 15.01059926,
    '7-6': 13.00573861, '7-7': 14.00307400, '7-8': 15.00010890, '7-9': 16.00610190,
    '8-7': 15.00306566, '8-8': 15.99491462, '8-9': 16.99913170, '8-10': 17.99915961, '8-11': 19.00357879,
    '9-9': 18.00093773, '9-10': 18.99840322, '9-11': 19.99998132,
    '10-10': 19.99244018, '10-11': 20.99384668, '10-12': 21.99138511, '10-13': 22.99446691, '10-14': 23.99361513,
    '11-11': 21.99443641, '11-12': 22.98976928,
    '12-12': 23.98504170,
    '13-14': 26.98153853,
    '14-14': 27.97692653,
    '18-22': 39.96238312,
    '19-20': 38.96370649, '19-21': 39.96399817,
    '20-20': 39.96259086,
    '26-30': 55.93493633,
    '27-33': 59.93381630,
    '28-32': 59.93078588, '28-34': 61.92834540,
    '38-52': 89.90772790,
    '39-50': 88.90584030, '39-51': 89.90714370,
    '43-56': 98.90625460,
    '44-55': 98.90593850,
    '52-75': 126.90521730, '52-76': 127.90446128,
    '53-74': 126.90447190, '53-78': 130.90612460,
    '54-73': 126.90518130, '54-77': 130.90508172, '54-78': 131.90415350,
    '55-82': 136.90708951, '55-83': 137.91101470,
    '56-81': 136.90582139, '56-82': 137.90524700,
    '57-81': 137.90710530,
    '82-126': 207.97665254,
    '83-126': 208.98039874,
    '84-126': 209.98287370,
    '92-143': 235.04392819, '92-146': 238.05078699
  };

  /* famous exceptions the mass parabola alone misses */
  var OVERRIDES = {
    '4-4': 'alpha',    /* Be-8: falls apart into two alpha particles in ~1e-16 s */
    '20-28': 'stable'  /* Ca-48: doubly magic, effectively stable (2-beta > 1e19 y) */
  };

  /* ---------- radius and density ---------- */

  /** Nuclear radius R = R0 * A^(1/3) in fm. */
  function radius(A) {
    A = Math.round(A);
    if (A < 1) return 0;
    return R0 * Math.cbrt(A);
  }

  /** Nucleon number density A / (4/3 pi R^3): constant = 0.138 nucleons/fm^3. */
  function nucleonDensity() {
    return 1 / (4 / 3 * Math.PI * Math.pow(R0, 3));   // A cancels: A / (4/3 pi R0^3 A)
  }

  /** Mass density of nuclear matter in kg/m^3 (~2.3e17). */
  function massDensity() {
    return nucleonDensity() * U_KG / FM3_TO_M3;
  }

  /* ---------- liquid-drop model ---------- */

  /** Semi-empirical mass formula binding energy (MeV), pairing included. */
  function semfBinding(A, Z) {
    if (A < 1 || Z < 0 || Z > A) return 0;
    var N = A - Z;
    var pair = 0;
    if (Z % 2 === 0 && N % 2 === 0) pair = aP / Math.sqrt(A);
    else if (Z % 2 === 1 && N % 2 === 1) pair = -aP / Math.sqrt(A);
    return aV * A - aS * Math.pow(A, 2 / 3) - aC * Z * (Z - 1) / Math.cbrt(A)
      - aA * (A - 2 * Z) * (A - 2 * Z) / A + pair;
  }

  /** Liquid-drop atomic-mass estimate (u): Z m_H + N m_n - B/c^2. */
  function semfMass(Z, N) {
    return Z * M_H + N * M_N - semfBinding(Z + N, Z) / U_C2;
  }

  /** Best atomic mass (u): tabulated if known, else liquid-drop estimate. */
  function atomicMass(Z, N) {
    var m = MASSES[Z + '-' + N];
    return m != null ? m : semfMass(Z, N);
  }

  /** Classic beta-stability line Z_beta(A) = A / (1.98 + 0.0155 A^(2/3)). */
  function zBeta(A) {
    if (A < 1) return 0;
    return A / (1.98 + 0.0155 * Math.pow(A, 2 / 3));
  }

  /**
   * Beta energetics for a nuclide: Q(beta-) and Q(EC) in MeV.
   * Atomic masses make the electron books cancel for beta-; EC uses the
   * same dM (threshold ~0); positron emission would need another 1.022 MeV.
   * Comparisons use tabulated masses only when BOTH isobars are tabulated,
   * otherwise the liquid-drop estimate for both (never a mixture).
   */
  function betaEnergetics(Z, N) {
    var key = Z + '-' + N;
    var Qm = -Infinity, Qec = -Infinity;
    function both(a, b) {   /* consistent mass pair for isobars a and b */
      var ma = MASSES[a], mb = MASSES[b];
      if ((ma != null) === (mb != null)) {                 /* both or neither */
        if (ma == null) { ma = semfMass.apply(null, a.split('-').map(Number)); mb = semfMass.apply(null, b.split('-').map(Number)); }
      } else { ma = semfMass.apply(null, a.split('-').map(Number)); mb = semfMass.apply(null, b.split('-').map(Number)); }
      return (ma - mb) * U_C2;
    }
    if (N >= 1) Qm = both(key, (Z + 1) + '-' + (N - 1));       /* daughter has Z+1, N-1 */
    if (Z >= 1) Qec = both(key, (Z - 1) + '-' + (N + 1));      /* daughter has Z-1, N+1 */
    return { Qminus: Qm, Qec: Qec };
  }

  /**
   * Full stability verdict for a nuclide (Z, N).
   * Returns { verdict: 'stable'|'beta-minus'|'beta-plus'|'alpha',
   *           r = N/Z, Qminus, Qec, source: 'override'|'rule'|'table'|'semf', note }.
   */
  function verdict(Z, N) {
    Z = Math.round(Z); N = Math.round(N);
    if (Z < 0 || N < 0 || (Z === 0 && N === 0)) return null;
    var A = Z + N;
    var r = Z > 0 ? N / Z : Infinity;
    var base = { r: r, A: A, Z: Z, N: N };
    var key = Z + '-' + N;

    if (OVERRIDES[key]) {
      return extend(base, { verdict: OVERRIDES[key], source: 'override',
        note: OVERRIDES[key] === 'alpha'
          ? 'Be-8 is unbound: it falls apart into two alpha particles in about 10\u207b\u00b9\u2076 s.'
          : 'Ca-48 is doubly magic and effectively stable (double-beta half-life > 10\u00b9\u2079 y).' });
    }
    if (Z >= 84 || A >= 210) {
      return extend(base, { verdict: 'alpha', source: 'rule',
        note: 'Beyond bismuth every nuclide is radioactive; heavy nuclei shed alpha particles (2p + 2n).' });
    }
    var e = betaEnergetics(Z, N);
    base.Qminus = e.Qminus; base.Qec = e.Qec;
    var usedTable = MASSES[key] != null &&
      ((N >= 1 && MASSES[(Z + 1) + '-' + (N - 1)] != null) || (Z >= 1 && MASSES[(Z - 1) + '-' + (N + 1)] != null));
    base.source = usedTable ? 'table' : 'semf';
    if (e.Qminus > 0) {
      return extend(base, { verdict: 'beta-minus',
        note: 'Neutron-rich side of the band: n \u2192 p + e\u207b + \u1d48\u03bd. Q = ' + e.Qminus.toFixed(2) + ' MeV' +
          (e.Qec > 0 ? ' (this odd-odd nuclide can also capture an electron: Q(EC) = ' + e.Qec.toFixed(2) + ' MeV)' : '') + '.' });
    }
    if (e.Qec > 0) {
      return extend(base, { verdict: 'beta-plus',
        note: 'Proton-rich side of the band: p \u2192 n + e\u207a + \u03bd (or electron capture). Q = ' + e.Qec.toFixed(2) + ' MeV.' });
    }
    return extend(base, { verdict: 'stable',
      note: 'Inside the N/Z stability band: no beta decay is energetically allowed.' });
  }

  /* ---------- notation and isotopes ---------- */

  function symbol(Z) { return ELEMENTS[Z] || '?'; }

  /** Standard notation object: {A, Z, sym, label: "A sym"}. */
  function notation(Z, N) {
    var A = Z + N;
    return { A: A, Z: Z, N: N, sym: symbol(Z), label: A + symbol(Z) };
  }

  /** Isotopes of element Z present in the mass table, sorted by N. */
  function isotopes(Z) {
    var out = [];
    for (var N = 0; N <= 160; N++) {
      var m = MASSES[Z + '-' + N];
      if (m != null) {
        var v = verdict(Z, N);
        out.push({ Z: Z, N: N, A: Z + N, mass: m, verdict: v ? v.verdict : 'stable', label: (Z + N) + symbol(Z) });
      }
    }
    return out;
  }

  /** Model stability band: array of [Z, N] points judged stable, for the chart. */
  function stableBand(zMax, nMax) {
    zMax = zMax || 92; nMax = nMax || 150;
    var pts = [];
    for (var Z = 1; Z <= zMax; Z++) {
      for (var Nn = 0; Nn <= nMax; Nn++) {
        var v = verdict(Z, Nn);
        if (v && v.verdict === 'stable') pts.push([Z, Nn]);
      }
    }
    return pts;
  }

  function extend(a, b) { for (var k in b) a[k] = b[k]; return a; }

  N.physics = N.physics || {};
  N.physics.nuclearStructure = {
    R0: R0, M_P: M_P, M_N: M_N, M_E: M_E, M_H: M_H, U_C2: U_C2,
    ELEMENTS: ELEMENTS, MASSES: MASSES,
    radius: radius,
    nucleonDensity: nucleonDensity,
    massDensity: massDensity,
    semfBinding: semfBinding,
    semfMass: semfMass,
    atomicMass: atomicMass,
    zBeta: zBeta,
    betaEnergetics: betaEnergetics,
    verdict: verdict,
    symbol: symbol,
    notation: notation,
    isotopes: isotopes,
    stableBand: stableBand
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
