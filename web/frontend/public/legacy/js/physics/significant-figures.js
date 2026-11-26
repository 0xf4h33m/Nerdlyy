/* Nerdlyy — significant figures physics (pure).
   Counting significant figures in decimal strings (leading / captive /
   trailing zeros), rounding to a stated number of s.f., and the two
   arithmetic rules (fewest s.f. after ×/÷; fewest decimal places after +/−).
   String-based so trailing zeros survive. No DOM, no canvas. */
(function (N) {
  'use strict';

  /* ---------- parsing ---------- */
  function splitNum(str) {
    var s = String(str).trim().replace(/^\+/, '');
    var m = s.match(/^(-?)(\d*\.?\d*)(?:[eE]([+-]?\d+))?$/);
    if (!m || m[2] === '' || m[2] === '.') return null;
    return { sign: m[1], mant: m[2], exp: m[3] ? parseInt(m[3], 10) : 0 };
  }

  /** Count significant figures of a numeric string.
      Leading zeros never count; captive zeros always count; trailing zeros
      count only when the mantissa carries a decimal point. */
  function countSF(str) {
    var p = splitNum(str);
    if (!p) return 0;
    var hasPoint = p.mant.indexOf('.') >= 0;
    var mant = p.mant.replace('.', '');
    var firstNon = -1, lastNon = -1;
    for (var i = 0; i < mant.length; i++) if (mant[i] !== '0') {
      if (firstNon < 0) firstNon = i;
      lastNon = i;
    }
    var count = 0;
    for (var j = 0; j < mant.length; j++) {
      var c = mant[j];
      if (c !== '0') count++;
      else if (firstNon < 0 || j < firstNon) { /* leading zero (no nonzero digit anywhere yet): skip */ }
      else if (j < lastNon) count++;                    // captive zero
      else if (hasPoint) count++;                      // trailing zero with a point
    }
    if (count === 0) count = 1;           // a bare 0 counts as one s.f.
    return count;
  }

  /** Decimal places quoted in a numeric string. */
  function decimalsOf(str) {
    var p = splitNum(str);
    if (!p) return 0;
    var i = p.mant.indexOf('.');
    return i < 0 ? 0 : p.mant.length - i - 1;
  }

  /* ---------- decimal-safe rounding ---------- */
  function roundTo(v, dp) {
    if (!isFinite(v)) return v;
    var m = Math.pow(10, dp);
    var scaled = Number((v * m).toFixed(6));
    return Math.round(scaled) / m;
  }

  /** Round v to n significant figures, returned as a string that keeps
      trailing zeros ('2.0', '6.90 -> 6.9' style). */
  function roundSFStr(v, n) {
    if (!isFinite(v)) return '—';
    if (v === 0) return '0';
    var neg = v < 0; var a = Math.abs(v);
    var e = Math.floor(Math.log10(a));
    var dp = n - 1 - e;
    var r = roundTo(a, dp);
    var e2 = Math.floor(Math.log10(r));
    if (e2 > e) {                         // decade roll (9.99 -> 10): use scientific
      var mant = r / Math.pow(10, e2);
      return (neg ? '\u2212' : '') + mant.toFixed(n - 1) + ' \u00d7 10' + sup(e2);
    }
    var body = dp >= 0 ? r.toFixed(dp) : String(r);
    return (neg ? '\u2212' : '') + body;
  }

  /* ---------- zero classification (for explanations) ---------- */
  /** Per-character significance map of the mantissa digits.
      Roles: 'leading' (not significant), 'captive', 'trailing', 'plain'. */
  function classifyZeros(str) {
    var p = splitNum(str);
    if (!p) return [];
    var hasPoint = p.mant.indexOf('.') >= 0;
    var mant = p.mant.replace('.', '');
    var lastNon = -1;
    for (var i = 0; i < mant.length; i++) if (mant[i] !== '0') lastNon = i;
    var seenNon = false, out = [];
    for (var j = 0; j < mant.length; j++) {
      var c = mant[j];
      if (c !== '0') { seenNon = true; out.push({ ch: c, sig: true, role: 'plain' }); continue; }
      if (!seenNon) out.push({ ch: c, sig: false, role: 'leading' });
      else if (j < lastNon) out.push({ ch: c, sig: true, role: 'captive' });
      else out.push({ ch: c, sig: hasPoint, role: 'trailing' });
    }
    return out;
  }

  /* ---------- arithmetic rules ---------- */
  /** Multiplication/division: result keeps the fewest s.f. of the inputs. */
  function mulRule(aStr, bStr) {
    var a = parseFloat(aStr), b = parseFloat(bStr);
    var sf = Math.min(countSF(aStr), countSF(bStr));
    var raw = a * b;
    return {
      op: 'mul', raw: raw, sf: sf, result: roundSFStr(raw, sf),
      rule: 'Multiplication and division: keep the fewest significant figures among the inputs.',
      steps: [
        countSF(aStr) + ' s.f. in ' + aStr,
        countSF(bStr) + ' s.f. in ' + bStr,
        'calculator gives ' + trimNum(raw),
        'fewest is ' + sf + ' s.f. \u2192 ' + roundSFStr(raw, sf)
      ]
    };
  }
  function divRule(aStr, bStr) {
    var a = parseFloat(aStr), b = parseFloat(bStr);
    if (b === 0) return { op: 'div', raw: NaN, sf: 0, result: '—', rule: 'Division by zero.', steps: [] };
    var sf = Math.min(countSF(aStr), countSF(bStr));
    var raw = a / b;
    return {
      op: 'div', raw: raw, sf: sf, result: roundSFStr(raw, sf),
      rule: 'Multiplication and division: keep the fewest significant figures among the inputs.',
      steps: [
        countSF(aStr) + ' s.f. in ' + aStr,
        countSF(bStr) + ' s.f. in ' + bStr,
        'calculator gives ' + trimNum(raw),
        'fewest is ' + sf + ' s.f. \u2192 ' + roundSFStr(raw, sf)
      ]
    };
  }
  /** Addition/subtraction: result keeps the fewest decimal places. */
  function addRule(aStr, bStr) {
    var a = parseFloat(aStr), b = parseFloat(bStr);
    var dp = Math.min(decimalsOf(aStr), decimalsOf(bStr));
    var raw = a + b;
    return {
      op: 'add', raw: raw, dp: dp, result: roundTo(raw, dp).toFixed(dp),
      rule: 'Addition and subtraction: keep the fewest decimal places among the inputs.',
      steps: [
        decimalsOf(aStr) + ' d.p. in ' + aStr,
        decimalsOf(bStr) + ' d.p. in ' + bStr,
        'calculator gives ' + trimNum(raw),
        'fewest is ' + dp + ' d.p. \u2192 ' + roundTo(raw, dp).toFixed(dp)
      ]
    };
  }

  /* ---------- problem generation ---------- */
  function makeRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var DIG = '123456789';
  function d(rng) { return DIG[Math.floor(rng() * 9)]; }

  /** A value exercising one of the zero patterns. */
  function genValue(rng) {
    var kind = Math.floor(rng() * 5);
    switch (kind) {
      case 0: return '0.00' + d(rng) + d(rng) + '0';          // leading + trailing: 3 s.f.
      case 1: return d(rng) + '0' + d(rng) + '.' + d(rng);    // captive: 4 s.f.
      case 2: return d(rng) + d(rng) + '.' + d(rng) + '0';    // trailing after point: 4 s.f.
      case 3: return d(rng) + d(rng) + '00';                  // no point: 2 s.f.
      default: return d(rng) + '.' + d(rng) + d(rng);         // plain: 3 s.f.
    }
  }

  /** Rounding drill: value and target s.f. that never rolls a decade. */
  function genRoundProblem(rng) {
    var n = 2 + Math.floor(rng() * 2);                        // 2 or 3 s.f.
    var e = Math.floor(rng() * 9) - 4;                        // 10^-4 .. 10^4
    var first = 1 + Math.floor(rng() * 8);                    // 1..8 (no decade roll)
    var rest = '';
    for (var i = 0; i < 3; i++) rest += d(rng);
    var v = parseFloat(first + '.' + rest) * Math.pow(10, e);
    return { value: v, sf: n, answer: roundSFStr(v, n) };
  }

  /** Arithmetic drill across both rules. */
  function genArithProblem(rng) {
    var kind = Math.floor(rng() * 4);                         // mul, div, add, sub
    var a, b, r;
    if (kind === 0) {
      a = d(rng) + '.' + d(rng) + '0';                        // e.g. 4.70 -> 3 s.f.
      b = d(rng) + '.' + d(rng) + d(rng);
      r = mulRule(a, b);
    } else if (kind === 1) {
      a = d(rng) + d(rng) + '.' + d(rng);
      b = d(rng) + '.' + d(rng);
      r = divRule(a, b);
    } else if (kind === 2) {
      a = d(rng) + d(rng) + '.' + d(rng);                     // 1 d.p.
      b = '0.0' + d(rng) + d(rng);                            // 3 d.p.
      r = addRule(a, b);
    } else {
      a = d(rng) + d(rng) + '.' + d(rng) + d(rng);            // 2 d.p.
      b = d(rng) + '.' + d(rng);                              // 1 d.p.
      r = addRule(a, '-' + b);
    }
    r.a = a; r.b = b;
    return r;
  }

  /* ---------- helpers ---------- */
  function trimNum(v) {
    if (!isFinite(v)) return '—';
    var s = String(Math.round(v * 1e8) / 1e8);
    return s;
  }
  var SUPC = { '-': '\u207b', 0: '\u2070', 1: '\u00b9', 2: '\u00b2', 3: '\u00b3', 4: '\u2074', 5: '\u2075', 6: '\u2076', 7: '\u2077', 8: '\u2078', 9: '\u2079' };
  function sup(n) {
    var neg = n < 0 ? SUPC['-'] : '';
    return neg + String(Math.abs(n)).split('').map(function (c) { return SUPC[c]; }).join('');
  }

  N.physics = N.physics || {};
  N.physics.sigfigs = {
    countSF: countSF, decimalsOf: decimalsOf, roundTo: roundTo, roundSFStr: roundSFStr,
    classifyZeros: classifyZeros,
    mulRule: mulRule, divRule: divRule, addRule: addRule,
    makeRng: makeRng, genValue: genValue, genRoundProblem: genRoundProblem, genArithProblem: genArithProblem
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
