/* Nerdlyy — dimensional analysis physics (pure).
   Dimension algebra over M, L, T: homogeneity checking of candidate
   equations, per-term dimension assignment, and derivation of exponent
   sets (pendulum T ∝ √(L/g), wave speed v ∝ λ/T). No DOM, no canvas. */
(function (N) {
  'use strict';

  /* ---------- dimension algebra (maps like {M:1, L:1, T:-2}) ---------- */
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
    for (var k in d) if (Math.abs(d[k]) > 1e-12) out[k] = d[k];
    return out;
  }
  function equal(a, b) {
    var ka = Object.keys(a), kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    for (var i = 0; i < ka.length; i++) if (Math.abs(a[ka[i]] - (b[ka[i]] || 0)) > 1e-9) return false;
    return true;
  }

  /* ---------- quantity dimension bank ---------- */
  var Q = {
    m: { M: 1 },                    // mass
    L: { L: 1 },                    // length
    S: { L: 1 },                    // displacement
    t: { T: 1 }, T: { T: 1 },       // time / period
    v: { L: 1, T: -1 },
    a: { L: 1, T: -2 },
    g: { L: 1, T: -2 },
    F: { M: 1, L: 1, T: -2 },
    W: { M: 1, L: 2, T: -2 },      // work / energy
    P: { M: 1, L: 2, T: -3 },      // power
    p: { M: 1, L: -1, T: -2 },     // pressure
    rho: { M: 1, L: -3 }
  };
  function dimOf(sym) { return Q[sym] ? JSON.parse(JSON.stringify(Q[sym])) : null; }

  /* ---------- equation bank for homogeneity checking ---------- */
  var EQUATIONS = [
    {
      id: 'v-u-at', label: 'v = v\u2080 + a\u00b7t', expect: true,
      note: 'Uniform acceleration: every term is a velocity, L T\u207b\u00b9. a\u00b7t = (L T\u207b\u00b2)(T) = L T\u207b\u00b9 \u2014 the seconds cancel.',
      terms: [{ label: 'v', dim: Q.v }, { label: 'v\u2080', dim: Q.v }, { label: 'a\u00b7t', dim: mul(Q.a, Q.t) }]
    },
    {
      id: 'v-u-at2', label: 'v = v\u2080 + a\u00b7t\u00b2', expect: false,
      note: 'The term a\u00b7t\u00b2 has dimensions (L T\u207b\u00b2)(T\u00b2) = L \u2014 a length cannot join a sum of speeds. The correct term is a\u00b7t.',
      terms: [{ label: 'v', dim: Q.v }, { label: 'v\u2080', dim: Q.v }, { label: 'a\u00b7t\u00b2', dim: mul(Q.a, pow(Q.t, 2)) }]
    },
    {
      id: 'T-2pi-Lg', label: 'T = 2\u03c0\u00b7\u221a(L/g)', expect: true,
      note: '\u221a(L/g) = \u221a(L / (L T\u207b\u00b2)) = \u221a(T\u00b2) = T. The 2\u03c0 is dimensionless \u2014 exactly what dimensional analysis can never find.',
      terms: [{ label: 'T', dim: Q.T }, { label: '2\u03c0\u00b7\u221a(L/g)', dim: pow(div(Q.L, Q.g), 0.5) }]
    },
    {
      id: 'W-mg', label: 'W = m\u00b7g', expect: false,
      note: 'm\u00b7g is a force (M L T\u207b\u00b2), but W is work: a force needs a distance multiplied in. The correct relation is W = m\u00b7g\u00b7S.',
      terms: [{ label: 'W', dim: Q.W }, { label: 'm\u00b7g', dim: mul(Q.m, Q.g) }]
    },
    {
      id: 'v2-u2-2aS', label: 'v\u00b2 = v\u2080\u00b2 + 2\u00b7a\u00b7S', expect: true,
      note: 'Every term is L\u00b2 T\u207b\u00b2: (L T\u207b\u00b9)\u00b2 and (L T\u207b\u00b2)(L). The 2 is dimensionless. Rearranged, this also gives [a] = [v\u00b2]/[S] = L T\u207b\u00b2.',
      terms: [{ label: 'v\u00b2', dim: pow(Q.v, 2) }, { label: 'v\u2080\u00b2', dim: pow(Q.v, 2) }, { label: '2\u00b7a\u00b7S', dim: mul(Q.a, Q.S) }]
    },
    {
      id: 'F-mv2r', label: 'F = m\u00b7v\u00b2/r', expect: true,
      note: 'M (L T\u207b\u00b9)\u00b2 / L = M L T\u207b\u00b2 \u2014 the centripetal force relation is homogeneous.',
      terms: [{ label: 'F', dim: Q.F }, { label: 'm\u00b7v\u00b2/r', dim: div(mul(Q.m, pow(Q.v, 2)), Q.L) }]
    },
    {
      id: 'P-Fv', label: 'P = F\u00b7v', expect: true,
      note: '(M L T\u207b\u00b2)(L T\u207b\u00b9) = M L\u00b2 T\u207b\u00b3 \u2014 force times speed is power.',
      terms: [{ label: 'P', dim: Q.P }, { label: 'F\u00b7v', dim: mul(Q.F, Q.v) }]
    },
    {
      id: 'S-vt-at2', label: 'S = v\u00b7t + \u00bd\u00b7a\u00b7t\u00b2', expect: true,
      note: 'Both right-hand terms are lengths: (L T\u207b\u00b9)(T) and (L T\u207b\u00b2)(T\u00b2). The \u00bd is dimensionless.',
      terms: [{ label: 'S', dim: Q.S }, { label: 'v\u00b7t', dim: mul(Q.v, Q.t) }, { label: '\u00bd\u00b7a\u00b7t\u00b2', dim: mul(Q.a, pow(Q.t, 2)) }]
    }
  ];
  function equationById(id) {
    for (var i = 0; i < EQUATIONS.length; i++) if (EQUATIONS[i].id === id) return EQUATIONS[i];
    return null;
  }

  /* ---------- checking ---------- */
  /** True when all terms of the equation share one dimension. */
  function homogeneous(eq) {
    var t = eq.terms;
    if (!t || !t.length) return false;
    for (var i = 1; i < t.length; i++) if (!equal(t[0].dim, t[i].dim)) return false;
    return true;
  }

  /** Compare a student's per-term assigned dims with the truth.
      assigned: array of dim maps, one per term. */
  function checkAssigned(eq, assigned) {
    var perTerm = eq.terms.map(function (t, i) {
      var a = assigned && assigned[i] ? clean(assigned[i]) : {};
      return { label: t.label, assigned: a, true: t.dim, match: equal(a, t.dim) };
    });
    var allMatch = perTerm.every(function (p) { return p.match; });
    var homo = homogeneous(eq);
    var assignedHomo = perTerm.length > 0 && perTerm.every(function (p, i) {
      return i === 0 || equal(perTerm[0].assigned, p.assigned);
    });
    return {
      perTerm: perTerm, allMatch: allMatch, homogeneous: homo, assignedHomogeneous: assignedHomo,
      verdict: allMatch && homo ? 'correct'
        : allMatch && !homo ? 'equation-inhomogeneous'
        : !assignedHomo ? 'inhomogeneous-assignment'
        : 'mismatch'
    };
  }

  /* ---------- derivation: solve T = k \u00b7 \u220f var_i^{e_i} ----------
     Equate exponents of M, L, T on both sides \u2192 3 linear equations. */
  function solveExponents(vars, target) {
    var n = vars.length;
    /* 3 rows (M, L, T) x n unknowns, augmented with target exponents */
    var rows = ['M', 'L', 'T'].map(function (k) {
      var row = vars.map(function (v) { return (v.dim[k] || 0); });
      row.push((target && target[k]) || 0);
      return row;
    });
    var m = rows.map(function (r) { return r.slice(); });
    var nr = 3, nc = n;
    var piv = [];
    var r0 = 0;
    for (var c = 0; c < nc && r0 < nr; c++) {
      /* partial pivot */
      var best = -1, bv = 0;
      for (var r = r0; r < nr; r++) if (Math.abs(m[r][c]) > Math.abs(bv) + 1e-12) { bv = m[r][c]; best = r; }
      if (best < 0) continue;
      var tmp = m[r0]; m[r0] = m[best]; m[best] = tmp;
      var pv = m[r0][c];
      for (var j = 0; j <= nc; j++) m[r0][j] /= pv;
      for (var r2 = 0; r2 < nr; r2++) {
        if (r2 === r0) continue;
        var f = m[r2][c];
        if (Math.abs(f) > 1e-12) for (var j2 = 0; j2 <= nc; j2++) m[r2][j2] -= f * m[r0][j2];
      }
      piv.push(c);
      r0++;
    }
    /* consistency: rows 0 = nonzero */
    for (var r3 = 0; r3 < nr; r3++) {
      var allZero = true;
      for (var c3 = 0; c3 < nc; c3++) if (Math.abs(m[r3][c3]) > 1e-9) allZero = false;
      if (allZero && Math.abs(m[r3][nc]) > 1e-9) return { exponents: null, unique: false, inconsistent: true, components: componentStrings(vars, target) };
    }
    if (piv.length < nc) return { exponents: null, unique: false, inconsistent: false, components: componentStrings(vars, target) };
    var out = new Array(n);
    for (var i = 0; i < piv.length; i++) out[piv[i]] = Math.round(m[i][nc] * 1e6) / 1e6;
    for (var i2 = 0; i2 < n; i2++) if (out[i2] === undefined) out[i2] = 0;
    return { exponents: out, unique: true, inconsistent: false, components: componentStrings(vars, target) };
  }

  function componentStrings(vars, target) {
    return ['M', 'L', 'T'].map(function (k) {
      var lhs = vars.map(function (v, i) {
        var e = (v.dim[k] || 0);
        if (!e) return null;
        var coef = (i === 0 ? '' : ' + ') + (e === 1 ? '' : e + '\u00b7') + 'e' + (i + 1);
        return coef;
      }).filter(Boolean).join('') || '0';
      return k + ':  ' + lhs + '  =  ' + ((target && target[k]) || 0);
    });
  }

  /* ---------- built-in derivation problems ---------- */
  var DERIVATIONS = [
    {
      id: 'pendulum',
      label: 'Period of a pendulum from m, L, g',
      setup: 'T = k\u00b7m\u1d43\u00b7L\u1d47\u00b7g\u1d9c',
      target: { T: 1 }, targetLabel: 'T',
      vars: [{ sym: 'm', label: 'mass m', dim: { M: 1 } }, { sym: 'L', label: 'length L', dim: { L: 1 } }, { sym: 'g', label: 'gravity g', dim: { L: 1, T: -2 } }],
      exponents: [0, 0.5, -0.5],
      result: 'T \u221d \u221a(L/g)',
      note: 'Mass drops out entirely (e\u2081 = 0) and T \u221d \u221a(L/g). The constant k is dimensionless \u2014 dimensional analysis cannot tell you it is 2\u03c0.'
    },
    {
      id: 'wave',
      label: 'Wave speed from wavelength and period',
      setup: 'v = k\u00b7\u03bb\u1d43\u00b7T\u1d47',
      target: { L: 1, T: -1 }, targetLabel: 'v',
      vars: [{ sym: 'lam', label: 'wavelength \u03bb', dim: { L: 1 } }, { sym: 'Tp', label: 'period T', dim: { T: 1 } }],
      exponents: [1, -1],
      result: 'v \u221d \u03bb/T',
      note: 'v = \u03bb/T exactly, with k = 1. Frequency form: v = f\u03bb, since f = 1/T.'
    }
  ];
  function derivationById(id) {
    for (var i = 0; i < DERIVATIONS.length; i++) if (DERIVATIONS[i].id === id) return DERIVATIONS[i];
    return null;
  }

  /* ---------- formatting ---------- */
  var SUPC = { '-': '\u207b', 0: '\u2070', 1: '\u00b9', 2: '\u00b2', 3: '\u00b3', 4: '\u2074', 5: '\u2075', 6: '\u2076', 7: '\u2077', 8: '\u2078', 9: '\u2079' };
  function supTxt(n) {
    var neg = n < 0 ? SUPC['-'] : '';
    return neg + String(Math.abs(n)).split('').map(function (c) { return SUPC[c]; }).join('');
  }
  /** 'M L T\u207b\u00b2' style description of a dim map. */
  function describe(dim) {
    var parts = [];
    ['M', 'L', 'T'].forEach(function (k) {
      var e = dim ? (dim[k] || 0) : 0;
      if (!e) return;
      if (e === 1) parts.push(k);
      else parts.push(k + supTxt(Math.round(e * 100) / 100));
    });
    return parts.length ? parts.join(' ') : '(dimensionless)';
  }

  N.physics = N.physics || {};
  N.physics.dimensional = {
    QUANTITIES: Q, EQUATIONS: EQUATIONS, DERIVATIONS: DERIVATIONS,
    mul: mul, pow: pow, div: div, equal: equal, clean: clean, dimOf: dimOf,
    equationById: equationById, derivationById: derivationById,
    homogeneous: homogeneous, checkAssigned: checkAssigned,
    solveExponents: solveExponents, describe: describe
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
