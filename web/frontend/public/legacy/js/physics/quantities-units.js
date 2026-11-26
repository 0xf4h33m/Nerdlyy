/* Nerdlyy — quantities & units physics (pure).
   Base/derived classification, derived-unit decomposition into SI base units,
   and unit-homogeneity checking of defining equations. No DOM. */
(function (N) {
  'use strict';

  /* ---------- dimension helpers (maps like {M:1, L:1, T:-2}) ---------- */
  function mul() {
    var out = {};
    for (var i = 0; i < arguments.length; i++) {
      var d = arguments[i];
      if (!d) continue;
      for (var k in d) out[k] = (out[k] || 0) + d[k];
    }
    return clean(out);
  }
  function pow(d, n) {
    var out = {};
    for (var k in d) out[k] = d[k] * n;
    return clean(out);
  }
  function div(a, b) { return mul(a, pow(b, -1)); }
  function clean(d) {
    var out = {};
    for (var k in d) if (d[k] !== 0) out[k] = d[k];
    return out;
  }
  function equal(a, b) {
    var ka = Object.keys(a), kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    for (var i = 0; i < ka.length; i++) if (a[ka[i]] !== (b[ka[i]] || 0)) return false;
    return true;
  }

  /* ---------- base units and dimensions ---------- */
  var BASE_UNITS = [
    { sym: 'kg', name: 'kilogram', quantity: 'Mass' },
    { sym: 'm', name: 'metre', quantity: 'Length' },
    { sym: 's', name: 'second', quantity: 'Time' },
    { sym: 'A', name: 'ampere', quantity: 'Electric current' },
    { sym: 'K', name: 'kelvin', quantity: 'Temperature' },
    { sym: 'mol', name: 'mole', quantity: 'Amount of substance' },
    { sym: 'cd', name: 'candela', quantity: 'Luminous intensity' }
  ];

  /* derived units: symbol -> {name, dim, defining statement} */
  var DERIVED = {
    N:  { name: 'newton',  dim: { M: 1, L: 1, T: -2 },  def: 'F = ma: 1 N accelerates 1 kg at 1 m/s\u00b2' },
    J:  { name: 'joule',   dim: { M: 1, L: 2, T: -2 },  def: 'W = F\u00b7S: 1 J is the work of 1 N over 1 m' },
    W:  { name: 'watt',    dim: { M: 1, L: 2, T: -3 },  def: 'P = W/t: 1 W is 1 J per second' },
    Pa: { name: 'pascal',  dim: { M: 1, L: -1, T: -2 }, def: 'p = F/A: 1 Pa is 1 N per m\u00b2' },
    C:  { name: 'coulomb', dim: { I: 1, T: 1 },          def: 'Q = I\u00b7t: 1 C is 1 A for 1 s' },
    Hz: { name: 'hertz',   dim: { T: -1 },               def: 'f = 1/T: 1 Hz is one cycle per second' }
  };

  /* quantity bank for the sorter: base? derived? scalar/vector */
  var QUANTITIES = [
    { name: 'Length', unit: 'm', base: true, def: 'a base quantity' },
    { name: 'Mass', unit: 'kg', base: true, def: 'a base quantity' },
    { name: 'Time', unit: 's', base: true, def: 'a base quantity' },
    { name: 'Electric current', unit: 'A', base: true, def: 'a base quantity' },
    { name: 'Temperature', unit: 'K', base: true, def: 'a base quantity' },
    { name: 'Amount of substance', unit: 'mol', base: true, def: 'a base quantity' },
    { name: 'Luminous intensity', unit: 'cd', base: true, def: 'a base quantity' },
    { name: 'Velocity', unit: 'm/s', base: false, dim: { L: 1, T: -1 }, vec: true, def: 'displacement / time' },
    { name: 'Acceleration', unit: 'm/s\u00b2', base: false, dim: { L: 1, T: -2 }, vec: true, def: 'velocity / time' },
    { name: 'Force', unit: 'N', base: false, dim: { M: 1, L: 1, T: -2 }, vec: true, def: 'F = ma' },
    { name: 'Energy', unit: 'J', base: false, dim: { M: 1, L: 2, T: -2 }, vec: false, def: 'work = force \u00d7 distance' },
    { name: 'Power', unit: 'W', base: false, dim: { M: 1, L: 2, T: -3 }, vec: false, def: 'work / time' },
    { name: 'Pressure', unit: 'Pa', base: false, dim: { M: 1, L: -1, T: -2 }, vec: false, def: 'force / area' },
    { name: 'Charge', unit: 'C', base: false, dim: { I: 1, T: 1 }, vec: false, def: 'current \u00d7 time' },
    { name: 'Momentum', unit: 'kg\u00b7m/s', base: false, dim: { M: 1, L: 1, T: -1 }, vec: true, def: 'mass \u00d7 velocity' },
    { name: 'Density', unit: 'kg/m\u00b3', base: false, dim: { M: 1, L: -3 }, vec: false, def: 'mass / volume' },
    { name: 'Area', unit: 'm\u00b2', base: false, dim: { L: 2 }, vec: false, def: 'length \u00d7 length' },
    { name: 'Volume', unit: 'm\u00b3', base: false, dim: { L: 3 }, vec: false, def: 'length \u00d7 length \u00d7 length' },
    { name: 'Frequency', unit: 'Hz', base: false, dim: { T: -1 }, vec: false, def: 'cycles / time' }
  ];

  /* ---------- equation bank for the homogeneity checker ----------
     Each term is {label, dim}; the equation is homogeneous when all dims match. */
  var D = {
    length: { L: 1 }, time: { T: 1 }, mass: { M: 1 },
    v: { L: 1, T: -1 }, a: { L: 1, T: -2 },
    F: { M: 1, L: 1, T: -2 }, W: { M: 1, L: 2, T: -2 }, P: { M: 1, L: 2, T: -3 },
    p: { M: 1, L: -1, T: -2 }, rho: { M: 1, L: -3 }, Q: { I: 1, T: 1 }, I: { I: 1 }
  };

  var EQUATIONS = [
    {
      id: 'v-u-at', label: 'v = v\u2080 + a\u00b7t', expect: true, note: 'Uniform acceleration: every term is a speed, L\u00b7T\u207b\u00b9.',
      terms: [ { label: 'v', dim: D.v }, { label: 'v\u2080', dim: D.v }, { label: 'a\u00b7t', dim: mul(D.a, D.time) } ]
    },
    {
      id: 'v-u-at2', label: 'v = v\u2080 + a\u00b7t\u00b2', expect: false, note: 'The term a\u00b7t\u00b2 is a length (L), which cannot be added to speeds.',
      terms: [ { label: 'v', dim: D.v }, { label: 'v\u2080', dim: D.v }, { label: 'a\u00b7t\u00b2', dim: mul(D.a, pow(D.time, 2)) } ]
    },
    {
      id: 'F-ma', label: 'F = m\u00b7a', expect: true, note: 'Definition of force: M \u00d7 L\u00b7T\u207b\u00b2 = M\u00b7L\u00b7T\u207b\u00b2.',
      terms: [ { label: 'F', dim: D.F }, { label: 'm\u00b7a', dim: mul(D.mass, D.a) } ]
    },
    {
      id: 'W-mg', label: 'W = m\u00b7g', expect: false, note: 'Classic trap: m\u00b7g is a force (M\u00b7L\u00b7T\u207b\u00b2), but work needs a distance as well \u2014 the correct relation is W = m\u00b7g\u00b7S.',
      terms: [ { label: 'W', dim: D.W }, { label: 'm\u00b7g', dim: mul(D.mass, D.a) } ]
    },
    {
      id: 'W-FS', label: 'W = F\u00b7S', expect: true, note: 'Work = force \u00d7 distance: M\u00b7L\u00b7T\u207b\u00b2 \u00d7 L = M\u00b7L\u00b2\u00b7T\u207b\u00b2.',
      terms: [ { label: 'W', dim: D.W }, { label: 'F\u00b7S', dim: mul(D.F, D.length) } ]
    },
    {
      id: 'P-Wt', label: 'P = W / t', expect: true, note: 'Power = work per time: M\u00b7L\u00b2\u00b7T\u207b\u00b2 / T = M\u00b7L\u00b2\u00b7T\u207b\u00b3.',
      terms: [ { label: 'P', dim: D.P }, { label: 'W/t', dim: div(D.W, D.time) } ]
    },
    {
      id: 'p-F-A', label: 'p = F / A', expect: true, note: 'Pressure = force / area: M\u00b7L\u00b7T\u207b\u00b2 / L\u00b2 = M\u00b7L\u207b\u00b9\u00b7T\u207b\u00b2.',
      terms: [ { label: 'p', dim: D.p }, { label: 'F/A', dim: div(D.F, pow(D.length, 2)) } ]
    },
    {
      id: 'E-mv2', label: 'E = \u00bd\u00b7m\u00b7v\u00b2', expect: true, note: 'Kinetic energy: M \u00d7 (L\u00b7T\u207b\u00b9)\u00b2 = M\u00b7L\u00b2\u00b7T\u207b\u00b2. The \u00bd is dimensionless.',
      terms: [ { label: 'E', dim: D.W }, { label: 'm\u00b7v\u00b2', dim: mul(D.mass, pow(D.v, 2)) } ]
    },
    {
      id: 'rho-mV', label: '\u03c1 = m / V', expect: true, note: 'Density = mass / volume: M / L\u00b3 = M\u00b7L\u207b\u00b3.',
      terms: [ { label: '\u03c1', dim: D.rho }, { label: 'm/V', dim: div(D.mass, pow(D.length, 3)) } ]
    },
    {
      id: 'T-Lg', label: 'T = 2\u03c0\u00b7\u221a(L/g)', expect: true, note: 'Pendulum: \u221a(L / (L\u00b7T\u207b\u00b2)) = \u221a(T\u00b2) = T. The 2\u03c0 is dimensionless.',
      terms: [ { label: 'T', dim: D.time }, { label: '\u221a(L/g)', dim: pow(div(D.length, D.a), 0.5) } ]
    },
    {
      id: 'Q-It', label: 'Q = I\u00b7t', expect: true, note: 'Charge = current \u00d7 time: I\u00b7T.',
      terms: [ { label: 'Q', dim: D.Q }, { label: 'I\u00b7t', dim: mul(D.I, D.time) } ]
    },
    {
      id: 'S-vt', label: 'S = v\u00b7t + \u00bd\u00b7a\u00b7t\u00b2', expect: true, note: 'Both terms are lengths: L\u00b7T\u207b\u00b9\u00d7T and L\u00b7T\u207b\u00b2\u00d7T\u00b2.',
      terms: [ { label: 'S', dim: D.length }, { label: 'v\u00b7t', dim: mul(D.v, D.time) }, { label: 'a\u00b7t\u00b2', dim: mul(D.a, pow(D.time, 2)) } ]
    }
  ];

  /* ---------- API ---------- */

  /** Decompose a derived unit symbol ('N', 'J', 'W', 'Pa', 'C', 'Hz') to its base-unit dimension map. */
  function decompose(sym) {
    var u = DERIVED[sym];
    return u ? JSON.parse(JSON.stringify(u.dim)) : null;
  }

  /** Build a dimension map from chosen base-unit exponents {kg, m, s, A}. */
  function buildFrom(exp) {
    exp = exp || {};
    return clean({
      M: exp.kg || 0, L: exp.m || 0, T: exp.s || 0, I: exp.A || 0
    });
  }

  /** Check an equation's term list for homogeneity. Returns {ok, terms:[{label,dim}]}. */
  function checkHomogeneity(equation) {
    var terms = equation.terms;
    var ok = terms.length > 0;
    for (var i = 1; i < terms.length; i++) if (!equal(terms[0].dim, terms[i].dim)) ok = false;
    return { ok: ok, eq: equation };
  }

  /** Pretty base-unit string from a dimension map, e.g. {M:1,L:1,T:-2} -> 'kg\u00b7m\u00b7s\u207b\u00b2'. */
  var SUP = { '-': '\u207b', 0: '\u2070', 1: '\u00b9', 2: '\u00b2', 3: '\u00b3', 4: '\u2074', 5: '\u2075', 6: '\u2076', 7: '\u2077', 8: '\u2078', 9: '\u2079' };
  var SYM = { M: 'kg', L: 'm', T: 's', I: 'A' };
  function describe(dim) {
    var parts = [];
    ['M', 'L', 'I', 'T'].forEach(function (k) {
      var e = dim[k] || 0;
      if (!e) return;
      if (e === 1) parts.push(SYM[k]);
      else {
        var s = String(Math.abs(e)).split('').map(function (c) { return SUP[c]; }).join('');
        parts.push(SYM[k] + (e < 0 ? SUP['-'] : '') + s);
      }
    });
    return parts.length ? parts.join('\u00b7') : '(dimensionless)';
  }

  /** Format a dim map as M, L, T exponents, e.g. 'M L T\u207b\u00b2'. */
  function describeDims(dim) {
    var parts = [];
    ['M', 'L', 'I', 'T'].forEach(function (k) {
      var e = dim[k] || 0;
      if (!e) return;
      if (e === 1) parts.push(k);
      else {
        var s = String(Math.abs(e)).split('').map(function (c) { return SUP[c]; }).join('');
        parts.push(k + (e < 0 ? SUP['-'] : '') + s);
      }
    });
    return parts.length ? parts.join(' ') : '(dimensionless)';
  }

  function equationById(id) {
    for (var i = 0; i < EQUATIONS.length; i++) if (EQUATIONS[i].id === id) return EQUATIONS[i];
    return null;
  }

  N.physics = N.physics || {};
  N.physics.quantities = {
    BASE_UNITS: BASE_UNITS,
    DERIVED: DERIVED,
    QUANTITIES: QUANTITIES,
    EQUATIONS: EQUATIONS,
    mul: mul, pow: pow, div: div, equal: equal,
    decompose: decompose,
    buildFrom: buildFrom,
    checkHomogeneity: checkHomogeneity,
    describe: describe,
    describeDims: describeDims,
    equationById: equationById
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
