/* Nerdlyy — Particle zoo physics (pure, no DOM).
   The classification bench: 15 sortable cards (5 hadrons: 2 baryons + 3 mesons;
   6 leptons; 4 bosons) plus a decay-rule checker that tests charge,
   baryon number and lepton-number conservation.

   Quantum numbers carried by every particle:
     Q  charge in units of e
     B  baryon number (+1 baryon, -1 antibaryon, 0 everything else)
     Le electron-family lepton number, Lmu muon-family lepton number
     (tau family omitted: no tau-neutrino decays in the bank) */
(function (N) {
  'use strict';

  var PARTICLES = {
    electron:      { sym: 'e\u207b',   name: 'electron',           cls: 'lepton', gen: 1, Q: -1, B: 0, Le: 1, Lmu: 0, mass: '0.511 MeV/c\u00b2',  note: 'The lightest charged particle \u2014 chemistry\u2019s workhorse. Stable because there is nothing lighter to decay into (charge must be conserved).' },
    muon:          { sym: '\u03bc\u207b', name: 'muon',            cls: 'lepton', gen: 2, Q: -1, B: 0, Le: 0, Lmu: 1, mass: '105.7 MeV/c\u00b2',  note: 'A heavy electron: same charge, 207 times the mass. Decays in 2.2 \u00b5s via the weak force.' },
    tau:           { sym: '\u03c4\u207b', name: 'tau',             cls: 'lepton', gen: 3, Q: -1, B: 0, Le: 0, Lmu: 0, mass: '1776.9 MeV/c\u00b2', note: 'Almost twice the proton\u2019s mass, yet still a point-like lepton. Decays in 0.3 ps.' },
    'e-neutrino':  { sym: '\u03bd_e',  name: 'electron neutrino',  cls: 'lepton', gen: 1, Q: 0, B: 0, Le: 1, Lmu: 0, mass: 'tiny, nonzero',          note: 'Produced beside electrons in beta decay. Mass is known to be nonzero (oscillations) but not yet measured.' },
    'mu-neutrino': { sym: '\u03bd_\u03bc', name: 'muon neutrino',  cls: 'lepton', gen: 2, Q: 0, B: 0, Le: 0, Lmu: 1, mass: 'tiny, nonzero',          note: 'Produced beside muons in pion decay. These are the neutrinos that oscillated unexpectedly in atmospheric showers.' },
    'tau-neutrino':{ sym: '\u03bd_\u03c4', name: 'tau neutrino',   cls: 'lepton', gen: 3, Q: 0, B: 0, Le: 0, Lmu: 0, mass: 'tiny, nonzero',          note: 'Directly detected in 2000 at Fermilab \u2014 the last Standard Model fermion to be seen.' },
    proton:        { sym: 'p',     name: 'proton',                cls: 'hadron', sub: 'baryon', comp: 'u u d', Q: 1, B: 1, Le: 0, Lmu: 0, mass: '938.3 MeV/c\u00b2', note: 'Three valence quarks (uud). Baryon number +1 \u2014 which is why the proton cannot decay without violating B.' },
    neutron:       { sym: 'n',     name: 'neutron',               cls: 'hadron', sub: 'baryon', comp: 'u d d', Q: 0, B: 1, Le: 0, Lmu: 0, mass: '939.6 MeV/c\u00b2', note: 'Three valence quarks (udd). Slightly heavier than the proton, so it beta-decays when free (t\u00bd \u2248 15 minutes).' },
    'pion-plus':   { sym: '\u03c0\u207a', name: 'pion plus',      cls: 'hadron', sub: 'meson', comp: 'u d\u0304', Q: 1, B: 0, Le: 0, Lmu: 0, mass: '139.6 MeV/c\u00b2', note: 'Quark + antiquark (u d\u0304) \u2014 the lightest meson. The Yukawa messenger of the residual strong force.' },
    'pion-minus':  { sym: '\u03c0\u207b', name: 'pion minus',     cls: 'hadron', sub: 'meson', comp: 'd \u016b', Q: -1, B: 0, Le: 0, Lmu: 0, mass: '139.6 MeV/c\u00b2', note: 'The pion-plus\u2019s antiparticle (d \u016b). Charge \u22121, baryon number 0.' },
    kaon:          { sym: 'K\u207a', name: 'kaon plus',           cls: 'hadron', sub: 'meson', comp: 'u s\u0304', Q: 1, B: 0, Le: 0, Lmu: 0, mass: '493.7 MeV/c\u00b2', note: 'Carries a strange quark\u2019s worth of strangeness \u2014 its odd decays earned the name "strange" matter.' },
    photon:        { sym: '\u03b3',  name: 'photon',              cls: 'boson', role: 'electromagnetism', Q: 0, B: 0, Le: 0, Lmu: 0, mass: '0 (massless)', note: 'The quantum of light and the mediator of electromagnetism. Spin 1, always travels at c.' },
    W:             { sym: 'W\u207a', name: 'W boson',             cls: 'boson', role: 'weak force', Q: 1, B: 0, Le: 0, Lmu: 0, mass: '80.4 GeV/c\u00b2', note: 'Charged mediator of the weak force \u2014 the particle that changes quark flavours in beta decay.' },
    Z:             { sym: 'Z\u2070', name: 'Z boson',             cls: 'boson', role: 'weak force', Q: 0, B: 0, Le: 0, Lmu: 0, mass: '91.2 GeV/c\u00b2', note: 'The neutral weak mediator. Its 1983 discovery confirmed electroweak unification.' },
    gluon:         { sym: 'g',      name: 'gluon',                cls: 'boson', role: 'strong force', Q: 0, B: 0, Le: 0, Lmu: 0, mass: '0 (massless)', note: 'Carrier of color charge \u2014 glues quarks. Massless, but confined, so the strong force still dies at ~1 fm.' },

    /* decay-bank only (not sorting cards) */
    positron:      { sym: 'e\u207a',   name: 'positron',          cls: 'lepton', hidden: true, Q: 1, B: 0, Le: -1, Lmu: 0, mass: '0.511 MeV/c\u00b2', note: 'The electron\u2019s antiparticle.' },
    antimuon:      { sym: '\u03bc\u207a', name: 'antimuon',       cls: 'lepton', hidden: true, Q: 1, B: 0, Le: 0, Lmu: -1, mass: '105.7 MeV/c\u00b2', note: 'The muon\u2019s antiparticle.' },
    'e-antineutrino': { sym: '\u03bd\u0304_e', name: 'electron antineutrino', cls: 'lepton', hidden: true, Q: 0, B: 0, Le: -1, Lmu: 0, mass: 'tiny, nonzero', note: 'Antiparticle of the electron neutrino (Le = \u22121).' },
    'pion-zero':   { sym: '\u03c0\u2070', name: 'pion zero',      cls: 'hadron', sub: 'meson', hidden: true, comp: 'u \u016b / d d\u0304 mix', Q: 0, B: 0, Le: 0, Lmu: 0, mass: '135.0 MeV/c\u00b2', note: 'A quantum mix of u\u016b and dd\u0304. Decays to two photons.' }
  };

  /* The cage a card belongs to. */
  function cageOf(id) {
    var p = PARTICLES[id];
    if (!p) return null;
    return p.cls;                       /* 'hadron' | 'lepton' | 'boson' */
  }

  function sortableIds() {
    return Object.keys(PARTICLES).filter(function (id) { return !PARTICLES[id].hidden; });
  }

  function counts() {
    var c = { hadron: 0, lepton: 0, boson: 0, baryon: 0, meson: 0 };
    sortableIds().forEach(function (id) {
      var p = PARTICLES[id];
      c[p.cls]++;
      if (p.sub === 'baryon') c.baryon++;
      if (p.sub === 'meson') c.meson++;
    });
    return c;
  }

  function totals(ids) {
    var t = { Q: 0, B: 0, Le: 0, Lmu: 0 };
    (ids || []).forEach(function (id) {
      var p = PARTICLES[id];
      if (!p) return;
      t.Q += p.Q; t.B += p.B; t.Le += p.Le; t.Lmu += p.Lmu;
    });
    return t;
  }

  /**
   * checkDecay(before, after): conservation-law bench.
   * Returns per-law bookkeeping and an overall verdict.
   */
  function checkDecay(before, after) {
    var a = totals(before), b = totals(after);
    var laws = [
      { key: 'Q', label: 'charge', before: a.Q, after: b.Q, ok: a.Q === b.Q },
      { key: 'B', label: 'baryon number', before: a.B, after: b.B, ok: a.B === b.B },
      { key: 'Le', label: 'electron lepton number', before: a.Le, after: b.Le, ok: a.Le === b.Le },
      { key: 'Lmu', label: 'muon lepton number', before: a.Lmu, after: b.Lmu, ok: a.Lmu === b.Lmu }
    ];
    var bad = laws.filter(function (l) { return !l.ok; });
    return {
      laws: laws,
      allowed: bad.length === 0,
      violations: bad.map(function (l) { return l.label + ' not conserved (' + l.before + ' \u2192 ' + l.after + ')'; })
    };
  }

  /* Decay bank: id, equation, before/after particle ids, story. */
  var DECAYS = [
    {
      id: 'beta-minus', eq: 'n \u2192 p + e\u207b + \u03bd\u0304_e',
      before: ['neutron'], after: ['proton', 'electron', 'e-antineutrino'],
      story: 'Classic beta-minus decay. A down quark becomes an up quark via a virtual W\u207b. Charge 0 \u2192 0, baryon number 1 \u2192 1, and the electron (\u22121 to watch) leaves with an antineutrino so the lepton books total zero.'
    },
    {
      id: 'beta-plus', eq: 'p \u2192 n + e\u207a + \u03bd_e',
      before: ['proton'], after: ['neutron', 'positron', 'e-neutrino'],
      story: 'Beta-plus decay (inside proton-rich nuclei): an up quark becomes a down quark. The positron carries the antiparticle\u2019s lepton number \u22121, balanced by the neutrino\u2019s +1.'
    },
    {
      id: 'muon', eq: '\u03bc\u207b \u2192 e\u207b + \u03bd\u0304_e + \u03bd_\u03bc',
      before: ['muon'], after: ['electron', 'e-antineutrino', 'mu-neutrino'],
      story: 'Muon decay. The muon\u2019s muon-number +1 passes to \u03bd_\u03bc; the electron\u2019s +1 is cancelled by the antineutrino\u2019s \u22121. All four ledgers balance.'
    },
    {
      id: 'pion', eq: '\u03c0\u207a \u2192 \u03bc\u207a + \u03bd_\u03bc',
      before: ['pion-plus'], after: ['antimuon', 'mu-neutrino'],
      story: 'The pion\u2019s favourite exit (99.99 % of the time). Charge +1 \u2192 +1 + 0; the muon family starts at 0 and stays there (\u22121 from the antimuon, +1 from the neutrino).'
    },
    {
      id: 'no-neutrino', eq: 'n \u2192 p + e\u207b  (no antineutrino)',
      before: ['neutron'], after: ['proton', 'electron'],
      story: 'This was the puzzle that made Pauli invent the neutrino in 1930: without it, electron lepton number goes 0 \u2192 1 and energy refuses to balance. Nature never writes this reaction.'
    },
    {
      id: 'mu-to-e-gamma', eq: '\u03bc\u207b \u2192 e\u207b + \u03b3',
      before: ['muon'], after: ['electron', 'photon'],
      story: 'Charge balances (\u22121 \u2192 \u22121 + 0), but muon number goes 1 \u2192 0 and electron number 0 \u2192 1. Both flavour books are broken \u2014 this decay has never been observed, and experiments keep looking.'
    },
    {
      id: 'proton-decay', eq: 'p \u2192 e\u207a + \u03c0\u2070',
      before: ['proton'], after: ['positron', 'pion-zero'],
      story: 'Charge survives (+1 \u2192 +1 + 0) but baryon number goes 1 \u2192 0. Proton decay is predicted by several beyond-Standard-Model theories, but after decades of watching (Super-Kamiokande), no proton has ever been caught decaying: lifetime > 10\u00b3\u2074 years.'
    },
    {
      id: 'pion-zero', eq: '\u03c0\u2070 \u2192 \u03b3 + \u03b3',
      before: ['pion-zero'], after: ['photon', 'photon'],
      story: 'The neutral pion\u2019s clean exit: quark meets antiquark, annihilation, two photons. Nothing to conserve except energy, momentum and charge \u2014 all zero on both sides.'
    }
  ];

  N.physics = N.physics || {};
  N.physics.particleZoo = {
    PARTICLES: PARTICLES,
    DECAYS: DECAYS,
    cageOf: cageOf,
    sortableIds: sortableIds,
    counts: counts,
    totals: totals,
    checkDecay: checkDecay
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
