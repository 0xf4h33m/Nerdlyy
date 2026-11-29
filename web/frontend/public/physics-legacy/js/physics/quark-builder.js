/* Nerdlyy — Quark combination physics (pure, no DOM).
   Charges are kept in integer thirds of e to avoid floating-point
   embarrassment: u = +2 (i.e. +2/3 e), d = -1, and so on.

   Hadron rules:
   - baryon  = three quarks (q q q)   -> color-neutral as red+green+blue
   - meson   = quark + antiquark (q qbar) -> color + matching anticolor
   Anything else (incomplete, or two like quarks in a meson slot) is not
   a physical hadron; total charge must come out an integer for a
   free-standing particle. */
(function (N) {
  'use strict';

  var FLAVOURS = ['u', 'd', 's', 'c', 'b', 't'];

  /* charge in thirds of e */
  var QUARKS = {
    u: { sym: 'u',  name: 'up',      q: 2 },
    d: { sym: 'd',  name: 'down',    q: -1 },
    s: { sym: 's',  name: 'strange', q: -1 },
    c: { sym: 'c',  name: 'charm',   q: 2 },
    b: { sym: 'b',  name: 'bottom',  q: -1 },
    t: { sym: 't',  name: 'top',     q: 2 }
  };

  /** Antiquark of a flavour: charge negated. */
  function antiquark(f) {
    var q = QUARKS[f];
    if (!q) return null;
    return { sym: q.sym + '\u0304', name: 'anti' + q.name, q: -q.q, anti: true };
  }

  /** The full chip menu: 6 quarks + 6 antiquarks. */
  function chipMenu() {
    var out = [];
    FLAVOURS.forEach(function (f) {
      var q = QUARKS[f];
      out.push({ id: f, sym: q.sym, name: q.name, q: q.q, anti: false });
      var a = antiquark(f);
      out.push({ id: f + '-bar', sym: a.sym, name: a.name, q: a.q, anti: true });
    });
    return out;
  }

  function chip(id) {
    if (!id) return null;
    if (QUARKS[id]) { var q = QUARKS[id]; return { id: id, sym: q.sym, q: q.q, anti: false }; }
    if (id.slice(-4) === '-bar') { var a = antiquark(id.slice(0, 1)); return a ? { id: id, sym: a.sym, q: a.q, anti: true } : null; }
    return null;
  }

  /** Total charge in thirds of e over the filled slots. */
  function chargeThirds(slots) {
    var t = 0;
    (slots || []).forEach(function (id) {
      var c = chip(id);
      if (c) t += c.q;
    });
    return t;
  }

  /** Human label for a charge in thirds: 3 -> "+1 e", 2 -> "+2/3 e". */
  function chargeLabel(thirds) {
    if (thirds % 3 === 0) {
      var v = thirds / 3;
      return (v > 0 ? '+' : '') + v + ' e';
    }
    function gcd(a, b) { return b ? gcd(b, a % b) : a; }
    var g = gcd(Math.abs(thirds), 3) || 1;
    var num = thirds / g, den = 3 / g;
    return (num > 0 ? '+' : '') + num + '/' + den + ' e';
  }

  /** Is the total charge an integer (a free-standing particle)? */
  function isIntegerCharge(thirds) {
    return Math.abs(thirds % 3) === 0;
  }

  /**
   * classify(slots): what does this combination make?
   * slots = array of chip ids (null / '' = empty slot).
   * Returns {complete, type, reason, colorNeutral, chargeThirds, chargeLabel, integerCharge}.
   */
  function classify(slots) {
    var filled = (slots || []).filter(function (id) { return chip(id); });
    var chips = filled.map(function (id) { return chip(id); });
    var nQuark = chips.filter(function (c) { return !c.anti; }).length;
    var nAnti = chips.length - nQuark;
    var thirds = chargeThirds(slots);
    var st = {
      filled: filled.length, capacity: (slots || []).length,
      nQuark: nQuark, nAnti: nAnti,
      chargeThirds: thirds,
      chargeLabel: chargeLabel(thirds),
      integerCharge: isIntegerCharge(thirds),
      complete: false, type: null, colorNeutral: false, reason: ''
    };
    if (st.capacity === 3) {
      if (filled.length < 3) {
        st.reason = filled.length === 0 ? 'empty baryon slots' : 'baryons need three quarks (q q q) \u2014 keep going';
        return st;
      }
      if (nAnti === 3) {
        st.complete = true; st.type = 'antibaryon'; st.colorNeutral = true;
        st.reason = 'three antiquarks, one of each anticolor \u2014 an antibaryon is still color-neutral';
        return st;
      }
      if (nAnti > 0) {
        st.reason = 'a baryon is q q q (or its antiquark mirror q\u0304 q\u0304 q\u0304) \u2014 mixtures are not hadrons';
        return st;
      }
      st.complete = true; st.type = 'baryon'; st.colorNeutral = true;
      st.reason = 'three quarks, one of each color (red + green + blue) \u2014 color-neutral';
      return st;
    }
    if (st.capacity === 2) {
      if (filled.length < 2) {
        st.reason = filled.length === 0 ? 'empty meson slots' : 'mesons need a quark and an antiquark';
        return st;
      }
      if (nQuark === 2) { st.reason = 'two quarks: a meson is q + q\u0304 \u2014 one must be an antiquark'; return st; }
      if (nAnti === 2) { st.reason = 'two antiquarks: an antibaryon needs three \u2014 a meson is q + q\u0304'; return st; }
      st.complete = true; st.type = 'meson'; st.colorNeutral = true;
      st.reason = 'quark + antiquark: color paired with matching anticolor \u2014 color-neutral';
      return st;
    }
    st.reason = 'unknown builder type';
    return st;
  }

  /* Known hadrons, keyed by canonical (sorted) chip-id multisets.
     Written as arrays and normalized below so the order never matters. */
  var HADRON_RAW = [
    { k: ['u', 'u', 'u'], name: '\u0394\u207a\u207a (double-plus delta)', unstable: true,
      note: 'Charge +2 e is allowed by the arithmetic, but no stable baryon carries it: uuu only forms the \u0394\u207a\u207a resonance, which decays in \u224810\u207b\u00b2\u00b3 s into p + \u03c0\u207a.' },
    { k: ['u', 'u', 'd'], name: 'proton', note: 'charge +1 e. The only stable baryon \u2014 nothing lighter carries baryon number.' },
    { k: ['u', 'd', 'd'], name: 'neutron', note: 'charge 0. Heavier than the proton by 1.3 MeV, so it beta-decays when free.' },
    { k: ['d', 'd', 'd'], name: '\u0394\u207b (minus delta)', unstable: true,
      note: 'Charge \u22121 e with all-down content: the \u0394\u207b resonance, decaying in \u224810\u207b\u00b2\u00b3 s into n + \u03c0\u207b.' },
    { k: ['u', 'd', 's'], name: '\u039b\u2070 (lambda-zero)', note: 'charge 0, carrying one strange quark.' },
    { k: ['u', 'u', 's'], name: '\u03a3\u207a (sigma-plus)', note: 'charge +1 with strangeness \u22121.' },
    { k: ['s', 's', 's'], name: '\u03a9\u207b (omega-minus)', note: 'charge \u22121 e. Its 1964 discovery was a triumph of the quark model.' },
    { k: ['u-bar', 'u-bar', 'd-bar'], name: 'antiproton (p\u0304)', note: 'charge \u22121 e \u2014 the proton\u2019s antimatter mirror.' },
    { k: ['u-bar', 'd-bar', 'd-bar'], name: 'antineutron (n\u0304)', note: 'charge 0 \u2014 the neutron\u2019s antimatter mirror.' },
    { k: ['u', 'u-bar'], name: '\u03c0\u2070 (pion zero)', note: 'charge 0 \u2014 a quantum mix of u\u016b and dd\u0304; decays to two photons.' },
    { k: ['d', 'd-bar'], name: '\u03c0\u2070 (pion zero)', note: 'charge 0 \u2014 the same neutral pion seen from its other ingredient.' },
    { k: ['u', 'd-bar'], name: '\u03c0\u207a (pion plus)', note: 'charge +1 e \u2014 the lightest meson.' },
    { k: ['d', 'u-bar'], name: '\u03c0\u207b (pion minus)', note: 'charge \u22121 e \u2014 the pion plus\u2019s antiparticle.' },
    { k: ['u', 's-bar'], name: 'K\u207a (kaon plus)', note: 'charge +1 e, carrying strangeness.' },
    { k: ['s', 'u-bar'], name: 'K\u207b (kaon minus)', note: 'charge \u22121 e \u2014 the antiparticle of the K\u207a.' },
    { k: ['d', 's-bar'], name: 'K\u2070 (kaon zero)', note: 'charge 0 \u2014 neutral but still strange.' },
    { k: ['s', 'd-bar'], name: 'K\u0304\u2070 (anti-kaon zero)', note: 'charge 0 \u2014 the K\u2070\u2019s antiparticle.' },
    { k: ['c', 'c-bar'], name: 'J/\u03c8 (charmonium)', note: 'charge 0 \u2014 the 1974 "November revolution" discovery that confirmed charm.' },
    { k: ['b', 'b-bar'], name: '\u03a5 (upsilon)', note: 'charge 0 \u2014 bottomonium, found 1977.' },
    { k: ['u', 'b-bar'], name: 'B\u207a (B plus)', note: 'charge +1 e \u2014 a bottom-flavoured meson.' },
    { k: ['b', 'u-bar'], name: 'B\u207b (B minus)', note: 'charge \u22121 e \u2014 the B\u207a\u2019s antiparticle.' },
    { k: ['t', 't-bar'], name: 't t\u0304 (unbound)', note: 'the top quark decays in 10\u207b\u00b2\u2075 s \u2014 faster than it can bind. This pair never forms a meson.' }
  ];
  var HADRON_TABLE = {};
  HADRON_RAW.forEach(function (h) { HADRON_TABLE[keyOf(h.k)] = { name: h.name, note: h.note, unstable: !!h.unstable }; });

  /** Multiset key: sorted chip ids. */
  function keyOf(slots) {
    return (slots || []).filter(function (id) { return chip(id); }).sort().join(',');
  }

  /** Identify a complete combination, or null. */
  function identify(slots) {
    var st = classify(slots);
    if (!st.complete) return null;
    return HADRON_TABLE[keyOf(slots)] || null;
  }

  /* Guided challenges. */
  var CHALLENGES = [
    { id: 'proton', label: 'Build the proton', target: ['u', 'u', 'd'], hint: 'charge +1 e, three quarks' },
    { id: 'neutron', label: 'Build the neutron', target: ['u', 'd', 'd'], hint: 'charge 0, three quarks' },
    { id: 'pion', label: 'Build the \u03c0\u207a', target: ['u', 'd-bar'], hint: 'charge +1 e, quark + antiquark' },
    { id: 'pion0', label: 'Build the \u03c0\u2070', target: ['u', 'u-bar'], hint: 'charge 0, quark + its own antiquark' }
  ];

  function challengeDone(challenge, slots) {
    if (!challenge) return false;
    if (challenge.target.length !== (slots || []).filter(function (id) { return chip(id); }).length) return false;
    return keyOf(slots) === keyOf(challenge.target);
  }

  /** Is this a known combination that has no stable bound state? */
  function isUnstable(slots) {
    var h = identify(slots);
    return !!(h && h.unstable);
  }

  /** Full verdict for the assembly table.
   *  status: 'empty' | 'fractional' | 'composition' | 'unstable' | 'named' | 'unnamed'
   *  A free hadron must have integer charge; qqq and qq\u0304 always do. */
  function verdict(slots) {
    var st = classify(slots);
    var h = st.complete ? (HADRON_TABLE[keyOf(slots)] || null) : null;
    if (st.filled === 0) {
      return { status: 'empty', title: 'Assembly table empty',
        text: 'Pick quark chips to fill the slots.' };
    }
    if (!st.integerCharge) {
      return { status: 'fractional', title: 'Charge ' + st.chargeLabel + ' \u2014 cannot exist',
        text: 'A free particle must carry a whole number of e. Fractional charge means this ' +
          'combination is confined: lone quarks are never observed.' };
    }
    if (!st.complete) {
      return { status: 'composition', title: 'Integer charge, wrong assembly', text: st.reason };
    }
    if (h && h.unstable) {
      return { status: 'unstable', title: h.name + ' \u2014 valid charge, but unstable', text: h.note };
    }
    if (h) {
      return { status: 'named', title: h.name, text: h.note };
    }
    return { status: 'unnamed', title: 'Unlisted ' + (st.type === 'meson' ? 'meson' : 'baryon'),
      text: 'Integer charge and a valid ' + st.type + ' structure \u2014 a heavier combination the table does not name.' };
  }

  N.physics = N.physics || {};
  N.physics.quarkBuilder = {
    FLAVOURS: FLAVOURS,
    QUARKS: QUARKS,
    HADRON_TABLE: HADRON_TABLE,
    CHALLENGES: CHALLENGES,
    antiquark: antiquark,
    chipMenu: chipMenu,
    chip: chip,
    chargeThirds: chargeThirds,
    chargeLabel: chargeLabel,
    isIntegerCharge: isIntegerCharge,
    classify: classify,
    identify: identify,
    keyOf: keyOf,
    challengeDone: challengeDone,
    isUnstable: isUnstable,
    verdict: verdict
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
