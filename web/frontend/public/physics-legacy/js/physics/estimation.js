/* Nerdlyy — Fermi estimation physics (pure).
   Three classic problems with per-factor definitions, live partial products,
   and a verdict against the accepted estimate. No DOM. */
(function (N) {
  'use strict';

  var MIN_PER_YEAR = 60 * 24 * 365.25; // 525 960 minutes

  var PROBLEMS = [
    {
      id: 'classroom-air',
      title: 'Mass of air in a classroom',
      question: 'How much does the air in a typical classroom weigh?',
      unit: 'kg',
      factors: [
        { id: 'L',   label: 'Room length',     unit: 'm',     min: 4,  max: 20,  step: 0.5,  def: 10 },
        { id: 'W',   label: 'Room width',      unit: 'm',     min: 3,  max: 20,  step: 0.5,  def: 8 },
        { id: 'H',   label: 'Ceiling height',  unit: 'm',     min: 2,  max: 6,   step: 0.25, def: 3 },
        { id: 'rho', label: 'Air density',     unit: 'kg/m\u00b3', min: 0.5, max: 2, step: 0.05, def: 1.2 }
      ],
      chain: ['V = L \u00d7 W \u00d7 H', 'm = \u03c1 \u00d7 V'],
      acceptedNote: 'reference classroom 10 m \u00d7 8 m \u00d7 3 m at \u03c1 = 1.2 kg/m\u00b3',
      benchmark: 'roughly the mass of three adults',
      compute: function (v) { return v.L * v.W * v.H * v.rho; }
    },
    {
      id: 'moon-steps',
      title: 'Steps to the Moon',
      question: 'How many ordinary walking steps would reach the Moon?',
      unit: 'steps',
      factors: [
        { id: 'd', label: 'Earth\u2013Moon distance', unit: 'm', min: 3e8, max: 4.5e8, step: 1e7, def: 3.844e8 },
        { id: 's', label: 'Stride length',           unit: 'm', min: 0.3, max: 1.2,  step: 0.05, def: 0.7 }
      ],
      chain: ['N = d / s'],
      acceptedNote: '3.844\u00d710\u2078 m at a 0.7 m stride',
      benchmark: 'about half a billion steps for one round trip to the Moon\u2019s distance',
      compute: function (v) { return v.s > 0 ? v.d / v.s : NaN; }
    },
    {
      id: 'heartbeats',
      title: 'Heartbeats in a lifetime',
      question: 'How many times does a human heart beat in a lifetime?',
      unit: 'beats',
      factors: [
        { id: 'rate',  label: 'Heart rate',  unit: 'beats/min', min: 50, max: 120, step: 1, def: 72 },
        { id: 'years', label: 'Lifespan',    unit: 'years',     min: 40, max: 100, step: 1, def: 70 }
      ],
      fixed: [
        { label: 'minutes per year', value: MIN_PER_YEAR, note: '60 min/h \u00d7 24 h/day \u00d7 365.25 day/yr' }
      ],
      chain: ['beats = rate \u00d7 minutes-per-year \u00d7 years'],
      acceptedNote: '72 beats/min for 70 years',
      benchmark: 'about 2.7 billion beats \u2014 a billion per 26 years of life',
      compute: function (v) { return v.rate * MIN_PER_YEAR * v.years; }
    }
  ];

  function problemById(id) {
    for (var i = 0; i < PROBLEMS.length; i++) if (PROBLEMS[i].id === id) return PROBLEMS[i];
    return null;
  }

  /** default slider values for a problem */
  function defaults(id) {
    var p = problemById(id);
    var out = {};
    if (!p) return out;
    p.factors.forEach(function (f) { out[f.id] = f.def; });
    return out;
  }

  /** accepted (reference) estimate = compute with default factors */
  function accepted(id) {
    var p = problemById(id);
    return p ? p.compute(defaults(id)) : NaN;
  }

  /** partial-product chain for the live readout: [{text, value}] ending at the estimate */
  function partials(id, values) {
    var p = problemById(id);
    if (!p) return [];
    var steps = [];
    var run = 1, seen = [];
    p.factors.forEach(function (f) {
      var v = values[f.id];
      if (!isFinite(v)) return;
      run *= v; seen.push(v);
      steps.push({ text: f.label + ' = ' + fmtNum(v) + ' ' + f.unit, value: run * (p.id === 'heartbeats' ? 1 : 1) });
    });
    (p.fixed || []).forEach(function (fx) {
      run *= fx.value;
      steps.push({ text: fx.label + ' = ' + fmtNum(fx.value), value: run });
    });
    // order matters for division problems: rebuild estimate via compute for truth
    var est = p.compute(values);
    steps.push({ text: 'estimate', value: est });
    return steps;
  }

  /** verdict of an estimate vs the accepted value */
  function verdict(estimate, acceptedValue) {
    if (!isFinite(estimate) || !isFinite(acceptedValue) || acceptedValue === 0) {
      return { ratio: NaN, within: false, tier: 'invalid', message: 'Estimate is not a finite number.' };
    }
    var ratio = estimate / acceptedValue;
    var within = ratio >= 0.1 && ratio <= 10;
    var tier, message;
    if (ratio >= 0.5 && ratio <= 2) {
      tier = 'spot';
      message = 'Spot on \u2014 within a factor of 2 of the accepted estimate.';
    } else if (within) {
      tier = 'good';
      message = ratio > 1
        ? 'A good Fermi estimate \u2014 about ' + fmtNum(ratio) + '\u00d7 the accepted value, well inside the factor-of-10 bracket.'
        : 'A good Fermi estimate \u2014 about ' + fmtNum(1 / ratio) + '\u00d7 too small, still inside the factor-of-10 bracket.';
    } else {
      tier = 'out';
      message = ratio > 1
        ? 'Outside the factor-of-10 bracket (' + fmtNum(ratio) + '\u00d7 too large) \u2014 re-examine which factor is inflated.'
        : 'Outside the factor-of-10 bracket (' + fmtNum(1 / ratio) + '\u00d7 too small) \u2014 some factor is underestimated.';
    }
    return { ratio: ratio, within: within, tier: tier, message: message };
  }

  /** order of magnitude with the 3 x 10^k boundary */
  function order(v) {
    if (!isFinite(v) || v === 0) return null;
    var e = Math.floor(Math.log10(Math.abs(v)));
    var mant = Math.abs(v) / Math.pow(10, e);
    if (mant >= 10) { mant /= 10; e++; }
    return mant >= 3 ? e + 1 : e;
  }

  function fmtNum(v) {
    if (Math.abs(v) >= 1e5 || (Math.abs(v) < 1e-2 && v !== 0)) {
      var e = Math.floor(Math.log10(Math.abs(v)));
      var m = v / Math.pow(10, e);
      return (Math.round(m * 100) / 100) + '\u00d710' + sup(e);
    }
    return String(Math.round(v * 100) / 100);
  }
  var SUPC = { '-': '\u207b', 0: '\u2070', 1: '\u00b9', 2: '\u00b2', 3: '\u00b3', 4: '\u2074', 5: '\u2075', 6: '\u2076', 7: '\u2077', 8: '\u2078', 9: '\u2079' };
  function sup(n) {
    var neg = n < 0 ? SUPC['-'] : '';
    return neg + String(Math.abs(n)).split('').map(function (c) { return SUPC[c]; }).join('');
  }

  N.physics = N.physics || {};
  N.physics.fermi = {
    PROBLEMS: PROBLEMS,
    problemById: problemById,
    defaults: defaults,
    accepted: accepted,
    partials: partials,
    verdict: verdict,
    order: order,
    fmtNum: fmtNum
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
