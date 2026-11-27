/* Nerdlyy — unit conversion physics (pure).
   Prefix ladder, category unit tables with factors to SI, and step-by-step
   conversion chains with visible cancellation. No DOM. */
(function (N) {
  'use strict';

  /* ---------- prefix ladder pico -> tera ---------- */
  var PREFIXES = [
    { sym: 'p',  name: 'pico',  exp: -12 },
    { sym: 'n',  name: 'nano',  exp: -9 },
    { sym: '\u00b5', name: 'micro', exp: -6 },
    { sym: 'm',  name: 'milli', exp: -3 },
    { sym: 'c',  name: 'centi', exp: -2 },
    { sym: 'd',  name: 'deci',  exp: -1 },
    { sym: '',   name: '\u2014', exp: 0 },
    { sym: 'da', name: 'deca',  exp: 1 },
    { sym: 'h',  name: 'hecto', exp: 2 },
    { sym: 'k',  name: 'kilo',  exp: 3 },
    { sym: 'M',  name: 'mega',  exp: 6 },
    { sym: 'G',  name: 'giga',  exp: 9 },
    { sym: 'T',  name: 'tera',  exp: 12 }
  ];

  /* ---------- categories: every unit carries f = its factor to the category's SI base ----------
     Compound units (speeds) also carry num/den components for two-step cancellation. */
  var CATEGORIES = {
    length: {
      label: 'Length', base: 'm',
      units: [
        { sym: 'm', name: 'metre', f: 1 },
        { sym: 'km', name: 'kilometre', f: 1000 },
        { sym: 'cm', name: 'centimetre', f: 0.01 },
        { sym: 'mm', name: 'millimetre', f: 0.001 },
        { sym: '\u00b5m', name: 'micrometre', f: 1e-6 },
        { sym: 'nm', name: 'nanometre', f: 1e-9 },
        { sym: 'in', name: 'inch', f: 0.0254 },
        { sym: 'ft', name: 'foot', f: 0.3048 },
        { sym: 'mi', name: 'mile', f: 1609.344 }
      ]
    },
    speed: {
      label: 'Speed', base: 'm/s',
      units: [
        { sym: 'm/s', name: 'metre per second', f: 1, num: 'm', den: 's', numF: 1, denF: 1 },
        { sym: 'km/h', name: 'kilometre per hour', f: 1 / 3.6, num: 'km', den: 'h', numF: 1000, denF: 3600 },
        { sym: 'cm/s', name: 'centimetre per second', f: 0.01, num: 'cm', den: 's', numF: 0.01, denF: 1 },
        { sym: 'mph', name: 'mile per hour', f: 0.44704, num: 'mi', den: 'h', numF: 1609.344, denF: 3600 }
      ]
    },
    area: {
      label: 'Area', base: 'm\u00b2',
      units: [
        { sym: 'm\u00b2', name: 'square metre', f: 1 },
        { sym: 'cm\u00b2', name: 'square centimetre', f: 1e-4 },
        { sym: 'mm\u00b2', name: 'square millimetre', f: 1e-6 },
        { sym: 'km\u00b2', name: 'square kilometre', f: 1e6 },
        { sym: 'ft\u00b2', name: 'square foot', f: 0.09290304 }
      ]
    },
    energy: {
      label: 'Energy', base: 'J',
      units: [
        { sym: 'J', name: 'joule', f: 1 },
        { sym: 'kJ', name: 'kilojoule', f: 1e3 },
        { sym: 'MJ', name: 'megajoule', f: 1e6 },
        { sym: 'cal', name: 'calorie', f: 4.184 },
        { sym: 'kcal', name: 'kilocalorie', f: 4184 },
        { sym: 'kWh', name: 'kilowatt-hour', f: 3.6e6 },
        { sym: 'eV', name: 'electronvolt', f: 1.602e-19 },
        { sym: 'MeV', name: 'megaelectronvolt', f: 1.602e-13 }
      ]
    },
    mass: {
      label: 'Mass', base: 'kg',
      units: [
        { sym: 'kg', name: 'kilogram', f: 1 },
        { sym: 'g', name: 'gram', f: 1e-3 },
        { sym: 'mg', name: 'milligram', f: 1e-6 },
        { sym: 'tonne', name: 'tonne', f: 1000 },
        { sym: 'lb', name: 'pound', f: 0.45359237 }
      ]
    }
  };

  function unitOf(catId, sym) {
    var cat = CATEGORIES[catId];
    if (!cat) return null;
    for (var i = 0; i < cat.units.length; i++) if (cat.units[i].sym === sym) return cat.units[i];
    return null;
  }

  /* pretty factor text: powers of ten as 10^n, others plain */
  var SUP = { '-': '\u207b', 0: '\u2070', 1: '\u00b9', 2: '\u00b2', 3: '\u00b3', 4: '\u2074', 5: '\u2075', 6: '\u2076', 7: '\u2077', 8: '\u2078', 9: '\u2079' };
  function sup(n) {
    var neg = n < 0 ? SUP['-'] : '';
    return neg + String(Math.abs(n)).split('').map(function (c) { return SUP[c]; }).join('');
  }
  function fmtFactor(f) {
    if (f === 1) return '1';
    var lg = Math.log10(f);
    if (Math.abs(lg - Math.round(lg)) < 1e-9 && Math.round(lg) !== 0) {
      var e = Math.round(lg);
      if (Math.abs(e) <= 3) return String(f);            // 1000, 0.01 ... stay plain
      return '10' + sup(e);                               // 10\u207b\u2074, 10\u2076 ...
    }
    if (Math.abs(f) >= 1e5 || Math.abs(f) <= 1e-3) {
      // mantissa \u00d7 10^n style, e.g. 3.6\u00d710\u2076
      var e2 = Math.floor(lg);
      var mant = f / Math.pow(10, e2);
      var ms = String(Math.round(mant * 100) / 100);
      return ms + '\u00d710' + sup(e2);
    }
    return String(f);
  }

  /** Convert within a category. Returns {value, chain:[{text, factor, cancel:['km','h']}], ok, err}. */
  function convert(catId, value, fromSym, toSym) {
    var from = unitOf(catId, fromSym), to = unitOf(catId, toSym);
    if (!from || !to) return { ok: false, err: 'unknown unit' };
    if (!isFinite(value)) return { ok: false, err: 'value must be a finite number' };
    var result = value * from.f / to.f;
    var chain = [];

    if (fromSym === toSym) {
      return { ok: true, value: result, chain: [], trivial: true };
    }
    if (from.num && to.num) {
      // compound -> compound: one fraction per component.
      // num: replace X per from.num with X per to.num  ->  (r to.num / 1 from.num) when r = from.numF/to.numF >= 1
      var rn = from.numF / to.numF;
      chain.push({
        text: rn >= 1
          ? '(' + fmtFactor(rn) + ' ' + to.num + ' / 1 ' + from.num + ')'
          : '(1 ' + to.num + ' / ' + fmtFactor(1 / rn) + ' ' + from.num + ')',
        factor: rn, cancel: [from.num, to.num]
      });
      // den: replace per-from.den by per-to.den  ->  (1 from.den / r to.den) when r = from.denF/to.denF > 1
      var rd = from.denF / to.denF;
      if (rd !== 1) {
        chain.push({
          text: rd > 1
            ? '(1 ' + from.den + ' / ' + fmtFactor(rd) + ' ' + to.den + ')'
            : '(' + fmtFactor(1 / rd) + ' ' + from.den + ' / 1 ' + to.den + ')',
          factor: 1 / rd, cancel: [from.den, to.den]
        });
      }
    } else {
      var f = from.f / to.f;
      chain.push({
        text: f >= 1
          ? '(' + fmtFactor(f) + ' ' + to.sym + ' / 1 ' + from.sym + ')'
          : '(1 ' + to.sym + ' / ' + fmtFactor(1 / f) + ' ' + from.sym + ')',
        factor: f, cancel: [from.sym, to.sym]
      });
    }
    return { ok: true, value: result, chain: chain };
  }

  /** A classic trap setup, for the lab's one-click demos. */
  var TRAPS = [
    { label: 'km/h \u2192 m/s', cat: 'speed', value: 72, from: 'km/h', to: 'm/s', why: 'Multiply by (1000 m / 1 km)(1 h / 3600 s) \u2014 or just divide by 3.6.' },
    { label: 'cm\u00b2 \u2192 m\u00b2', cat: 'area', value: 1, from: 'cm\u00b2', to: 'm\u00b2', why: 'Square the whole factor: (10\u207b\u00b2 m)\u00b2 = 10\u207b\u2074 m\u00b2. Not 10\u207b\u00b2!' },
    { label: 'kWh \u2192 J', cat: 'energy', value: 1, from: 'kWh', to: 'J', why: 'kW hides a division by s: 1000 J/s \u00d7 3600 s = 3.6\u00d710\u2076 J.' },
    { label: 'kcal \u2192 J', cat: 'energy', value: 2.5, from: 'kcal', to: 'J', why: '1 cal = 4.184 J exactly, so 1 kcal = 4184 J.' }
  ];

  N.physics = N.physics || {};
  N.physics.units = {
    PREFIXES: PREFIXES,
    CATEGORIES: CATEGORIES,
    TRAPS: TRAPS,
    convert: convert,
    unitOf: unitOf,
    fmtFactor: fmtFactor
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
