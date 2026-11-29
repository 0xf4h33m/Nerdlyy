/* Nerdlyy — Standard Model data + accessors (pure, no DOM), Chapter 12.
   The whole Standard Model as data: 6 quarks (3 generations × 2 rows),
   6 leptons (3 generations × 2 rows), 4 gauge bosons and 1 Higgs boson —
   17 particles in all. Charges live in integer thirds of e (u = +2 = +⅔ e).
   Masses are rest masses; quark masses are model-dependent estimates from
   lattice/QCD sums (hence “≈”). The Higgs boson is 125.25 GeV/c², found in
   2012 at CERN. The gaps panel states plainly what the model does NOT
   explain; string theory appears ONLY as a speculative, unproven idea. */
(function (N) {
  'use strict';

  /* charge in thirds of e · mass in GeV/c² (numeric) + display label. */
  var PARTICLES = [
    /* ---- quarks (matter, spin 1/2) ---- */
    { id: 'u', name: 'up quark', sym: 'u', cls: 'quark', gen: 1, row: 0, q3: 2,
      massGeV: 2.2e-3, massLabel: '≈ 2.2 MeV/c²', spin: '1/2',
      discovered: '1968 · SLAC deep-inelastic scattering',
      role: 'Constituent of protons and neutrons; the lightest quark, and the final state of nearly every heavier quark’s decay.' },
    { id: 'c', name: 'charm quark', sym: 'c', cls: 'quark', gen: 2, row: 0, q3: 2,
      massGeV: 1.27, massLabel: '≈ 1.27 GeV/c²', spin: '1/2',
      discovered: '1974 · J/ψ particle, Brookhaven & SLAC',
      role: 'Second-generation up-type quark; its J/ψ discovery (“November revolution”) convinced physics that quarks were real.' },
    { id: 't', name: 'top quark', sym: 't', cls: 'quark', gen: 3, row: 0, q3: 2,
      massGeV: 172.6, massLabel: '≈ 172.6 GeV/c²', spin: '1/2',
      discovered: '1995 · Tevatron, Fermilab',
      role: 'The heaviest known elementary particle — about 184 proton masses. Decays before it can even form a meson.' },
    { id: 'd', name: 'down quark', sym: 'd', cls: 'quark', gen: 1, row: 1, q3: -1,
      massGeV: 4.7e-3, massLabel: '≈ 4.7 MeV/c²', spin: '1/2',
      discovered: '1968 · SLAC deep-inelastic scattering',
      role: 'The proton’s other ingredient; swapping a d for a u turns a proton into a neutron (beta decay).' },
    { id: 's', name: 'strange quark', sym: 's', cls: 'quark', gen: 2, row: 1, q3: -1,
      massGeV: 0.095, massLabel: '≈ 95 MeV/c²', spin: '1/2',
      discovered: '1968 · SLAC (strange particles seen since 1947)',
      role: 'Carries “strangeness”; the long lives of strange particles revealed the weak interaction at work.' },
    { id: 'b', name: 'bottom quark', sym: 'b', cls: 'quark', gen: 3, row: 1, q3: -1,
      massGeV: 4.18, massLabel: '≈ 4.18 GeV/c²', spin: '1/2',
      discovered: '1977 · Υ (upsilon), Fermilab',
      role: 'Third-generation down-type quark; B-meson decays are a sensitive laboratory for matter–antimatter asymmetry.' },
    /* ---- leptons (matter, spin 1/2) ---- */
    { id: 'e', name: 'electron', sym: 'e', cls: 'lepton', gen: 1, row: 0, q3: -3,
      massGeV: 0.000511, massLabel: '0.511 MeV/c²', spin: '1/2',
      discovered: '1897 · J. J. Thomson (cathode rays)',
      role: 'The first elementary particle found; chemistry and electricity are its domain.' },
    { id: 'mu', name: 'muon', sym: 'μ', cls: 'lepton', gen: 2, row: 0, q3: -3,
      massGeV: 0.10566, massLabel: '105.7 MeV/c²', spin: '1/2',
      discovered: '1936 · Anderson & Neddermeyer (cosmic rays)',
      role: 'A heavy electron — 207× the electron mass — that decays in 2.2 μs; “who ordered that?” (Rabi).' },
    { id: 'tau', name: 'tau lepton', sym: 'τ', cls: 'lepton', gen: 3, row: 0, q3: -3,
      massGeV: 1.7769, massLabel: '1.777 GeV/c²', spin: '1/2',
      discovered: '1975 · SLAC–LBL',
      role: 'The heaviest charged lepton; decays in 2.9×10⁻¹³ s.' },
    { id: 'nu-e', name: 'electron neutrino', sym: 'νₑ', cls: 'lepton', gen: 1, row: 1, q3: 0,
      massGeV: 1e-9, massLabel: '< 1 eV/c² — tiny, but not exactly zero', spin: '1/2',
      discovered: '1956 · Reines & Cowan (reactor experiment)',
      role: 'Nearly massless partner of the electron; produced in beta decay. Its oscillations prove neutrinos have mass.' },
    { id: 'nu-mu', name: 'muon neutrino', sym: 'ν_μ', cls: 'lepton', gen: 2, row: 1, q3: 0,
      massGeV: 1e-9, massLabel: '< 1.9×10⁻⁴ MeV/c² (upper limit)', spin: '1/2',
      discovered: '1962 · Brookhaven (two-neutrino experiment)',
      role: 'Partner of the muon; its discovery showed each charged lepton has its own neutrino.' },
    { id: 'nu-tau', name: 'tau neutrino', sym: 'ν_τ', cls: 'lepton', gen: 3, row: 1, q3: 0,
      massGeV: 1e-9, massLabel: '< 18.2 MeV/c² (upper limit)', spin: '1/2',
      discovered: '2000 · DONUT experiment, Fermilab',
      role: 'The last Standard Model fermion to be seen directly.' },
    /* ---- gauge bosons (force carriers, spin 1) ---- */
    { id: 'photon', name: 'photon', sym: 'γ', cls: 'gauge', gen: 0, row: 0, q3: 0,
      massGeV: 0, massLabel: '0 (massless)', spin: '1', massless: true,
      discovered: 'Quantum of light — Einstein’s photoelectric analysis, 1905',
      role: 'Carrier of electromagnetism; infinite range because it is massless.' },
    { id: 'gluon', name: 'gluon', sym: 'g', cls: 'gauge', gen: 0, row: 1, q3: 0,
      massGeV: 0, massLabel: '0 (massless)', spin: '1', massless: true,
      discovered: '1979 · three-jet events at PETRA, DESY',
      role: 'Carrier of the strong force, in 8 colour states; it carries colour charge itself, which is why QCD confines quarks.' },
    { id: 'Z', name: 'Z boson', sym: 'Z', cls: 'gauge', gen: 0, row: 2, q3: 0,
      massGeV: 91.1876, massLabel: '91.19 GeV/c²', spin: '1',
      discovered: '1983 · UA1/UA2, SPS at CERN',
      role: 'Neutral carrier of the weak force (neutral currents); its mass comes from the Higgs field.' },
    { id: 'W', name: 'W boson', sym: 'W', cls: 'gauge', gen: 0, row: 3, q3: 3,
      massGeV: 80.4, massLabel: '80.4 GeV/c²', spin: '1',
      discovered: '1983 · UA1/UA2, SPS at CERN',
      role: 'Charged carrier (+1 e here; its antiparticle W⁻ is −1 e) of the weak force — beta decay is its signature.' },
    /* ---- Higgs (spin 0) ---- */
    { id: 'higgs', name: 'Higgs boson', sym: 'H', cls: 'higgs', gen: 0, row: 1, q3: 0,
      massGeV: 125.25, massLabel: '125.25 GeV/c²', spin: '0',
      discovered: '2012 · ATLAS & CMS, LHC at CERN',
      role: 'The quantum ripple of the Higgs field, whose interaction with particles gives them mass.' }
  ];

  var BY_ID = {};
  PARTICLES.forEach(function (p) { BY_ID[p.id] = p; });

  /** Chart structure: 6 quarks + 6 leptons + 4 gauge bosons + 1 Higgs. */
  function counts() {
    var c = { quark: 0, lepton: 0, gauge: 0, higgs: 0 };
    PARTICLES.forEach(function (p) { c[p.cls] += 1; });
    c.total = PARTICLES.length;
    return c;
  }

  function byId(id) { return BY_ID[id] || null; }

  function byClass(cls) {
    return PARTICLES.filter(function (p) { return p.cls === cls; });
  }

  /** Charge in units of e (as a float): u → +2/3, d → −1/3, e → −1 … */
  function chargeInE(p) { return p.q3 / 3; }

  /** Fractional-aware charge label: '+⅔ e', '−⅓ e', '+1 e', '0'. */
  function chargeLabel(p) {
    var t = p.q3;
    if (t === 0) return '0';
    if (t % 3 === 0) return (t > 0 ? '+' : '−') + Math.abs(t / 3) + ' e';
    return (t > 0 ? '+' : '−') + (Math.abs(t) === 2 ? '⅔' : '⅓') + ' e';
  }

  /** Grid layout for the chart canvas:
      quark columns 0–2, lepton columns 3–5 (generations left→right,
      up-type/charged row 0, down-type/neutrino row 1),
      gauge column 6 rows 0–3, Higgs column 7 row 1. */
  function chartLayout() {
    var quarkCols = { u: 0, c: 1, t: 2, d: 0, s: 1, b: 2 };
    var leptonCols = { e: 0, mu: 1, tau: 2, 'nu-e': 0, 'nu-mu': 1, 'nu-tau': 2 };
    return PARTICLES.map(function (p) {
      var col, row;
      if (p.cls === 'quark') { col = quarkCols[p.id]; row = p.row; }
      else if (p.cls === 'lepton') { col = 3 + leptonCols[p.id]; row = p.row; }
      else if (p.cls === 'gauge') { col = 6; row = p.row; }
      else { col = 7; row = 1; }
      return { id: p.id, cls: p.cls, gen: p.gen, col: col, row: row };
    });
  }

  /** Higgs facts, kept explicit for the panel and the tests. */
  function higgsFacts() {
    return {
      massGeV: 125.25,
      massLabel: '≈ 125 GeV/c²',
      spin: '0',
      discovered: '2012 · CERN (ATLAS & CMS, LHC)',
      field: 'Particles gain mass by interacting with the ever-present Higgs field: '
        + 'stronger coupling, heavier particle. The photon does not couple and stays massless; '
        + 'the W and Z couple and are consequently massive — which is why the weak force is short-ranged.',
      boson: 'The Higgs boson is a quantum excitation of that field. Its mass of about '
        + '125 GeV/c² was measured after the 2012 discovery; the prediction was pinned down '
        + 'decades earlier by precision electroweak fits.'
    };
  }

  /** What the Standard Model does NOT explain (stated honestly). */
  function gaps() {
    return [
      { id: 'gravity', title: 'Gravity',
        text: 'The model has no graviton and no place for general relativity. The fourth force simply is not in the table.' },
      { id: 'dark-matter', title: 'Dark matter',
        text: 'Galaxy rotation curves and gravitational lensing demand about five times more matter than we can see — none of the 17 particles fits the job.' },
      { id: 'dark-energy', title: 'Dark energy',
        text: 'The accelerating expansion of the universe needs something like a cosmological constant — the Standard Model says nothing about it.' },
      { id: 'antimatter', title: 'Why matter won',
        text: 'The Big Bang should have made matter and antimatter equally; they should have annihilated. We exist, so a tiny imbalance favoured matter — the model’s known CP violation is far too small to explain it.' },
      { id: 'neutrino-mass', title: 'Neutrino masses',
        text: 'Oscillations prove neutrinos have mass, but the minimal Standard Model starts them at exactly zero; how their tiny masses arise is an open question.' },
      { id: 'parameters', title: 'Unexplained numbers',
        text: 'Nineteen-odd input numbers — masses, mixing angles, couplings — are measured, not predicted. A deeper theory should explain them.' }
    ];
  }

  /** String theory note — explicitly labelled speculative and unproven. */
  var STRING_NOTE = 'String theory is sometimes offered as a way beyond the Standard Model. '
    + 'It is a speculative, unproven mathematical programme with no experimental confirmation — '
    + 'it belongs to hypothesis, not to established physics.';

  N.physics = N.physics || {};
  N.physics.standardModel = {
    PARTICLES: PARTICLES,
    counts: counts,
    byId: byId,
    byClass: byClass,
    chargeInE: chargeInE,
    chargeLabel: chargeLabel,
    chartLayout: chartLayout,
    higgsFacts: higgsFacts,
    gaps: gaps,
    STRING_NOTE: STRING_NOTE
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
