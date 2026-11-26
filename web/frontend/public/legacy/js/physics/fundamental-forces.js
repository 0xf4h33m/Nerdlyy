/* Nerdlyy — Fundamental forces physics (pure, no DOM).
   The four interactions with their textbook relative strengths, ranges,
   mediators and the phenomena each one governs, plus the "which force
   rules this?" question bank.

   Relative strengths (between two protons at ~1 fm, the standard textbook
   comparison): strong : EM : weak : gravity = 1 : 10^-2 : 10^-6 : 10^-38.
   These are order-of-magnitude numbers; quoting them to one significant
   figure is already generous. */
(function (N) {
  'use strict';

  var FORCES = {
    strong: {
      id: 'strong', name: 'Strong nuclear', order: 0,
      strength: 1,            /* relative to itself */
      range: 1e-15,           /* m, about 1 fm */
      rangeLabel: '\u2248 10\u207b\u00b9\u2075 m',
      mediator: 'gluon (g)',
      mediatorNote: 'eight gluons, carriers of color charge',
      actsOn: 'quarks and gluons \u2014 and, residually, the nucleons inside a nucleus',
      color: '#1E9E7B',
      story: 'Glues quarks into protons and neutrons and (as a leftover, "residual" force) glues nucleons into nuclei. Its grip grows with distance \u2014 pulling quarks apart just makes the glue string stronger \u2014 which is why free quarks are never seen.',
      phenomena: ['nuclear binding', 'fusion energy in stars', 'alpha decay (tunnelling out of the strong well)', 'confinement of quarks']
    },
    em: {
      id: 'em', name: 'Electromagnetic', order: 1,
      strength: 1e-2,
      range: Infinity,
      rangeLabel: 'unlimited (falls as 1/r\u00b2)',
      mediator: 'photon (\u03b3)',
      mediatorNote: 'the quantum of light, massless',
      actsOn: 'electric charge (and magnetic moments)',
      color: '#FF6B50',
      story: 'Binds electrons to nuclei, atoms into molecules, molecules into materials. Friction, tension, normal forces, chemistry, light, motors \u2014 every force you have ever felt directly, except weight, is electromagnetic at root.',
      phenomena: ['friction and normal forces', 'chemistry and molecular bonds', 'light and radio waves', 'electric circuits and motors', 'holding matter together against gravity']
    },
    weak: {
      id: 'weak', name: 'Weak nuclear', order: 2,
      strength: 1e-6,
      range: 1e-18,           /* m, about 0.1% of a proton */
      rangeLabel: '\u2248 10\u207b\u00b9\u2078 m',
      mediator: 'W\u00b1 and Z\u2070 bosons',
      mediatorNote: 'heavy mediators (~80\u201391 GeV/c\u00b2) \u2014 hence the tiny range',
      actsOn: 'all fermions: quarks and leptons',
      color: '#5B8DEF',
      story: 'The only force that can change a quark\u2019s flavour \u2014 turning a down quark into an up quark \u2014 and therefore the only one that can turn a neutron into a proton. It runs beta decay, neutrino interactions and the slow first step of the Sun\u2019s fusion chain.',
      phenomena: ['beta decay', 'neutrino interactions', 'the slow p+p step in solar fusion', 'electron capture']
    },
    gravity: {
      id: 'gravity', name: 'Gravity', order: 3,
      strength: 1e-38,
      range: Infinity,
      rangeLabel: 'unlimited (falls as 1/r\u00b2)',
      mediator: 'graviton (hypothesised \u2014 not yet detected)',
      mediatorNote: 'predicted by quantum-gravity programs; no experimental evidence yet',
      actsOn: 'mass and energy',
      color: '#B07E00',
      story: 'The weakest force by 36 orders of magnitude, yet the only one that never cancels: mass comes in one sign, so gravity always adds up. Run the universe long enough and it wins at the largest scales \u2014 planets, stars, galaxies.',
      phenomena: ['planetary orbits', 'weight and tides', 'star and galaxy formation', 'black holes']
    }
  };

  /* "Which force rules this?" bank: everyday and nuclear phenomena. */
  var PHENOMENA = [
    {
      id: 'friction', q: 'Friction stopping a sliding box',
      force: 'em',
      why: 'Friction is electromagnetic: the outer electrons of the two surfaces repel and snag on each other. No charged particle exchange at the nucleus ever happens \u2014 the strong and weak forces never leave the nucleus, and gravity is far too weak to matter.'
    },
    {
      id: 'alpha', q: 'Alpha decay \u2014 an \u03b1 particle escaping a nucleus',
      force: 'strong',
      why: 'The alpha is bound inside the strong-force well and must quantum-tunnel through the electromagnetic Coulomb barrier. What holds the nucleus (and the alpha) together \u2014 and what the alpha must tunnel out of \u2014 is the strong force; the escape rate is set by the tunnelling through the electric barrier that the proton-proton repulsion builds.'
    },
    {
      id: 'beta', q: 'Beta decay \u2014 n \u2192 p + e\u207b + \u03bd\u0304',
      force: 'weak',
      why: 'Only the weak interaction can change a quark\u2019s flavour (d \u2192 u + W\u207b \u2192 e\u207b + \u03bd\u0304). Neither the strong force nor electromagnetism can turn a neutron into a proton.'
    },
    {
      id: 'orbits', q: 'Planets orbiting the Sun',
      force: 'gravity',
      why: 'Gravity is pitifully weak between two protons (10\u207b\u00b3\u2078 of the strong force), but mass has one sign: it never cancels. Between planets and stars only gravity survives as a player.'
    },
    {
      id: 'chemistry', q: 'Chemistry \u2014 atoms bonding into molecules',
      force: 'em',
      why: 'Chemical bonds trade and share electrons; energies are electron-volts, a million times below nuclear energies. All of it is electromagnetic attraction between charges.'
    },
    {
      id: 'sunshine', q: 'Sunshine \u2014 the Sun\u2019s energy source',
      force: 'strong',
      why: 'The Sun pays its bills by fusing light nuclei into heavier ones, climbing the binding-energy curve \u2014 the payoff comes from the strong force. (The bottleneck first step, p + p \u2192 deuterium, is a rare weak-interaction conversion, which is why the Sun burns for billions of years instead of exploding.)'
    },
    {
      id: 'carbon-dating', q: 'Carbon-14 dating \u2014 the clock itself',
      force: 'weak',
      why: 'Carbon-14 decays by beta emission: a neutron converts to a proton via the weak interaction. The 5730-year half-life you date with is set by weak-process physics.'
    },
    {
      id: 'lightning', q: 'A lightning bolt',
      force: 'em',
      why: 'Charge separation in storm clouds, dielectric breakdown of air, a current of electrons finding a path \u2014 pure electromagnetism from cloud to ground.'
    }
  ];

  /** Ranked ids, strongest to weakest. */
  function ranking() {
    return Object.keys(FORCES).sort(function (a, b) { return FORCES[a].order - FORCES[b].order; });
  }

  /** Orders of magnitude by which force a is stronger than force b. */
  function ordersOfMagnitude(a, b) {
    var fa = FORCES[a], fb = FORCES[b];
    if (!fa || !fb) return NaN;
    return Math.log10(fa.strength / fb.strength);
  }

  function isLongRange(id) {
    return FORCES[id] ? FORCES[id].range === Infinity : false;
  }

  /** The force that governs a phenomenon id: {force, name, why}. */
  function governs(phenId) {
    var p = PHENOMENA.find(function (x) { return x.id === phenId; });
    if (!p) return null;
    return { id: p.id, q: p.q, force: p.force, name: FORCES[p.force].name, why: p.why };
  }

  /** Quiz-mode deck (ids only, so the UI can shuffle). */
  function phenomenonDeck() {
    return PHENOMENA.map(function (p) { return p.id; });
  }

  N.physics = N.physics || {};
  N.physics.fundamentalForces = {
    FORCES: FORCES,
    PHENOMENA: PHENOMENA,
    ranking: ranking,
    ordersOfMagnitude: ordersOfMagnitude,
    isLongRange: isLongRange,
    governs: governs,
    phenomenonDeck: phenomenonDeck
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
