/* Nerdlyy Physics Playground — scientific command terminal.
   Deliberately restricted DSL: tokenizer → recursive-descent parser →
   tree-walking evaluator. NO eval(), NO new Function(), NO arbitrary JS.
   Numbers may carry SI unit suffixes (4.7k, 2.2V, 10ms) and dimensions are
   checked through arithmetic (adding volts to amps is an error).
   Equations are algebraic ASTs evaluated over declared variables; running
   simulations is separate (experiment.run → real numerical solver). */
(function (N) {
  'use strict';

  var P = N.playground = N.playground || {};

  /* ---------- units & dimensions ---------- */
  var DIM_KEYS = ['m', 'kg', 's', 'A', 'K', 'mol', 'cd'];
  function dim() { var d = {}; for (var i = 0; i < DIM_KEYS.length; i++) d[DIM_KEYS[i]] = 0; return d; }
  function dimKey(d) { return DIM_KEYS.map(function (k) { return d[k] || 0; }).join(','); }
  function dimMul(a, b) { var o = dim(); DIM_KEYS.forEach(function (k) { o[k] = a[k] + b[k]; }); return o; }
  function dimDiv(a, b) { var o = dim(); DIM_KEYS.forEach(function (k) { o[k] = a[k] - b[k]; }); return o; }
  function dimPow(a, p) { var o = dim(); DIM_KEYS.forEach(function (k) { o[k] = a[k] * p; }); return o; }
  function dimStr(d) {
    var parts = [];
    DIM_KEYS.forEach(function (k) { if (d[k]) parts.push(k + (d[k] !== 1 ? '^' + d[k] : '')); });
    return parts.length ? parts.join('·') : 'dimensionless';
  }

  /* prefix+unit table (longest match first) */
  var PREFIX = { p: -12, n: -9, u: -6, 'µ': -6, m: -3, k: 3, M: 6, G: 9 };
  var UNITS = {
    V: { dim: { m: 2, kg: 1, s: -3, A: -1 }, name: 'volt' },
    A: { dim: { A: 1 }, name: 'ampere' },
    s: { dim: { s: 1 }, name: 'second' },
    Hz: { dim: { s: -1 }, name: 'hertz' },
    ohm: { dim: { m: 2, kg: 1, s: -3, A: -2 }, name: 'ohm' },
    'Ω': { dim: { m: 2, kg: 1, s: -3, A: -2 }, name: 'ohm' },
    F: { dim: { m: -2, kg: -1, s: 4, A: 2 }, name: 'farad' },
    H: { dim: { m: 2, kg: 1, s: -2, A: -2 }, name: 'henry' },
    W: { dim: { m: 2, kg: 1, s: -3 }, name: 'watt' },
    N: { dim: { m: 1, kg: 1, s: -2 }, name: 'newton' },
    K: { dim: { K: 1 }, name: 'kelvin' },
    J: { dim: { m: 2, kg: 1, s: -2 }, name: 'joule' },
    C: { dim: { s: 1, A: 1 }, name: 'coulomb' },
    m: { dim: { m: 1 }, name: 'meter' },
    mol: { dim: { mol: 1 }, name: 'mole' },
    g: { dim: { kg: 1 }, name: 'gram' },
    deg: { dim: {}, name: 'degree' },
    '°': { dim: {}, name: 'degree' }
  };
  var UNIT_LOOKUP = (function () {
    var list = [];
    Object.keys(UNITS).forEach(function (u) {
      list.push({ s: u, factor: 1, unit: UNITS[u] });
      Object.keys(PREFIX).forEach(function (p) {
        if (u === 'm' || u === 'mol' || u === 'g') return; // avoid m-prefix collisions
        list.push({ s: p + u, factor: Math.pow(10, PREFIX[p]), unit: UNITS[u] });
      });
    });
    list.push({ s: 'mm', factor: 1e-3, unit: UNITS.m });
    list.push({ s: 'cm', factor: 1e-2, unit: UNITS.m });
    list.push({ s: 'km', factor: 1e3, unit: UNITS.m });
    list.push({ s: 'ms', factor: 1e-3, unit: UNITS.s });
    list.push({ s: 'us', factor: 1e-6, unit: UNITS.s });
    list.push({ s: 'ns', factor: 1e-9, unit: UNITS.s });
    list.push({ s: 'mg', factor: 1e-3, unit: UNITS.g });
    list.push({ s: 'kg', factor: 1e3, unit: UNITS.g });
    // bare SI prefixes (dimensionless scale): 4.7k === 4700
    [['p', -12], ['n', -9], ['u', -6], ['µ', -6], ['k', 3], ['M', 6], ['G', 9]].forEach(function (pk) {
      list.push({ s: pk[0], factor: Math.pow(10, pk[1]), unit: { dim: dim(), name: 'scale-' + pk[0] } });
    });
    list.sort(function (a, b) { return b.s.length - a.s.length; });
    return list;
  })();
  function normalizeDim(partial) {
    var d = dim();
    for (var k in partial) d[k] = partial[k] || 0;
    return d;
  }
  function parseUnit(s) {
    for (var i = 0; i < UNIT_LOOKUP.length; i++) {
      if (UNIT_LOOKUP[i].s === s) {
        var e = UNIT_LOOKUP[i];
        return { s: e.s, factor: e.factor, unit: { dim: normalizeDim(e.unit.dim), name: e.unit.name } };
      }
    }
    return null;
  }

  /* ---------- tokenizer ---------- */
  function tokenize(src) {
    var toks = [];
    var i = 0, line = 1, col = 1;
    function push(t) { t.line = line; t.col = col; toks.push(t); }
    while (i < src.length) {
      var ch = src[i];
      if (ch === '\n') { push({ type: 'nl' }); i++; line++; col = 1; continue; }
      if (/\s/.test(ch)) { i++; col++; continue; }
      if (ch === '#' || (ch === '/' && src[i + 1] === '/')) { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (ch === '"' || ch === "'") {
        var quote = ch, j = i + 1, s = '';
        while (j < src.length && src[j] !== quote) {
          if (src[j] === '\\') { j++; s += src[j]; } else s += src[j];
          j++;
        }
        if (j >= src.length) throw err('Unterminated string', line, col);
        push({ type: 'str', value: s });
        col += j - i; i = j + 1; continue;
      }
      if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(src[i + 1] || ''))) {
        var m = /^[0-9]*\.?[0-9]+(?:[eE][+-]?[0-9]+)?/.exec(src.slice(i));
        var numStr = m[0];
        i += numStr.length;
        col += numStr.length;
        // optional unit suffix
        var um = /^[A-Za-zµΩ°]+/.exec(src.slice(i));
        var unit = null;
        if (um) {
          var u = parseUnit(um[0]);
          if (u) { unit = um[0]; i += um[0].length; col += um[0].length; }
          else if (um[0] !== 'pi' && um[0] !== 'e' && !/^[a-zA-Z_]/.test('')) {
            // not a unit and not a constant → error mentioning it
            throw err('Unknown unit "' + um[0] + '". Use SI units like 4.7k, 2.2V, 10ms, 100ohm, 1uF.', line, col);
          }
        }
        push({ type: 'num', value: parseFloat(numStr), unit: unit });
        continue;
      }
      if (/[A-Za-z_µΩ]/.test(ch)) {
        var im = /^[A-Za-z_µΩ][A-Za-z0-9_.µΩ]*/.exec(src.slice(i));
        push({ type: 'ident', value: im[0] });
        i += im[0].length; col += im[0].length; continue;
      }
      var two = src.slice(i, i + 2);
      if (['==', '!=', '<=', '>=', '&&', '||'].indexOf(two) !== -1) {
        push({ type: 'op', value: two }); i += 2; col += 2; continue;
      }
      if ('+-*/%^()<>=!,;'.indexOf(ch) !== -1) {
        push({ type: 'op', value: ch }); i++; col++; continue;
      }
      throw err('Unexpected character "' + ch + '"', line, col);
    }
    return toks;
  }
  function err(msg, line, col) {
    var e = new Error(msg + ' (line ' + line + ', col ' + col + ')');
    e.terminal = true;
    return e;
  }

  /* ---------- parser (statements + expressions) ---------- */
  function parseProgram(src) {
    var toks = tokenize(src);
    var pos = 0;
    function peek() { return toks[pos]; }
    function at(type, value) { var t = toks[pos]; return t && t.type === type && (value == null || t.value === value); }
    function eat(type, value) { if (at(type, value)) { return toks[pos++]; } return null; }
    function expect(type, value) {
      var t = eat(type, value);
      if (!t) throw err('Expected ' + (value || type) + ' but found ' + (toks[pos] ? '"' + toks[pos].value + '"' : 'end of input'), toks[pos] ? toks[pos].line : line0, toks[pos] ? toks[pos].col : 0);
      return t;
    }
    var line0 = 1;
    function parseStatement() {
      if (eat('nl')) return null;
      // assignment: IDENT = expr
      if (at('ident') && toks[pos + 1] && toks[pos + 1].type === 'op' && toks[pos + 1].value === '=' &&
          !(toks[pos + 2] && toks[pos + 2].value === '=')) {
        var name = eat('ident').value;
        eat('op', '=');
        return { type: 'assign', name: name, expr: parseExpr() };
      }
      return { type: 'expr', expr: parseExpr() };
    }
    function parseExpr() { return parseComparison(); }
    function parseComparison() {
      var left = parseAdditive();
      while (at('op') && ['==', '!=', '<', '>', '<=', '>='].indexOf(peek().value) !== -1) {
        var op = eat('op').value;
        left = { type: 'cmp', op: op, left: left, right: parseAdditive() };
      }
      return left;
    }
    function parseAdditive() {
      var left = parseMultiplicative();
      while (at('op', '+') || at('op', '-')) {
        var op = eat('op').value;
        left = { type: 'arith', op: op, left: left, right: parseMultiplicative() };
      }
      return left;
    }
    function parseMultiplicative() {
      var left = parseUnary();
      while (at('op', '*') || at('op', '/') || at('op', '%')) {
        var op = eat('op').value;
        left = { type: 'arith', op: op, left: left, right: parseUnary() };
      }
      return left;
    }
    function parseUnary() {
      if (at('op', '-')) { eat('op'); return { type: 'neg', expr: parseUnary() }; }
      if (at('op', '!')) { eat('op'); return { type: 'not', expr: parseUnary() }; }
      return parsePower();
    }
    function parsePower() {
      var base = parsePrimary();
      if (at('op', '^')) { eat('op'); return { type: 'arith', op: '^', left: base, right: parseUnary() }; }
      return base;
    }
    function parsePrimary() {
      if (at('num')) {
        var t = eat('num');
        return { type: 'num', value: t.value, unit: t.unit, line: t.line };
      }
      if (at('str')) return { type: 'str', value: eat('str').value };
      if (at('op', '(')) {
        eat('op', '(');
        var e = parseExpr();
        expect('op', ')');
        return e;
      }
      if (at('ident')) {
        var name = eat('ident').value;
        if (at('op', '(')) {
          // namespaced (object.create) or bare (demo, sin) call — resolved
          // against math functions in expressions and the command registry
          // in statement position.
          eat('op', '(');
          var args = [];
          if (!at('op', ')')) {
            args.push(parseArg());
            while (eat('op', ',')) args.push(parseArg());
          }
          expect('op', ')');
          return { type: 'call', name: name, args: args };
        }
        return { type: 'var', name: name };
      }
      throw err('Unexpected ' + (toks[pos] ? '"' + toks[pos].value + '"' : 'end of input'), toks[pos] ? toks[pos].line : 0, 0);
    }
    function parseArg() {
      // allow named args: IDENT = expr
      if (at('ident') && toks[pos + 1] && toks[pos + 1].value === '=' && toks[pos + 2] && toks[pos + 2].value !== '=') {
        var name = eat('ident').value;
        eat('op', '=');
        return { type: 'namedarg', name: name, expr: parseExpr() };
      }
      return parseExpr();
    }
    var statements = [];
    while (pos < toks.length) {
      var st = parseStatement();
      if (st) statements.push(st);
      // statements separated by newlines or semicolons
      while (at('nl') || at('op', ';')) { pos++; }
    }
    return statements;
  }

  /* ---------- evaluator ---------- */
  var MATH_FUNCS = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos,
    atan: Math.atan, atan2: Math.atan2, sqrt: Math.sqrt, abs: Math.abs, exp: Math.exp,
    log: Math.log, pow: Math.pow, sign: Math.sign, floor: Math.floor, ceil: Math.ceil,
    round: function (x, d) { return d != null ? Math.round(x * Math.pow(10, d)) / Math.pow(10, d) : Math.round(x); },
    min: Math.min, max: Math.max, hypot: Math.hypot, random: Math.random
  };
  var FUNCS_WITH_DIMS = { abs: 1, min: 1, max: 1, floor: 1, ceil: 1, round: 1, sign: 1 };

  function val(v) { return v && typeof v === 'object' && 'v' in v ? v : { v: Number(v), dim: dim() }; }
  function num(v) { return val(v).v; }

  function evalNode(node, env) {
    env = env || {};
    switch (node.type) {
      case 'num': {
        var v = node.value;
        var d = dim();
        if (node.unit) {
          var u = parseUnit(node.unit);
          v *= u.factor;
          d = u.unit.dim;
        }
        return { v: v, dim: d };
      }
      case 'str': return { v: node.value, str: true };
      case 'var': {
        if (node.name === 'pi') return { v: Math.PI, dim: dim() };
        if (node.name === 'e') return { v: Math.E, dim: dim() };
        if (node.name === 'true') return { v: true };
        if (node.name === 'false') return { v: false };
        if (node.name === 'null') return { v: null };
        if (node.name in env) return env[node.name];
        throw err('Unknown variable "' + node.name + '". Define it first (x = 5) or check the spelling.', 0, 0);
      }
      case 'neg': {
        var x = val(evalNode(node.expr, env));
        return { v: -x.v, dim: x.dim };
      }
      case 'not': return { v: !num(evalNode(node.expr, env)) };
      case 'cmp': {
        var L = evalNode(node.left, env), R = evalNode(node.right, env);
        if (!L.str && !R.str) {
          var dl = val(L).dim, dr = val(R).dim;
          if (dimKey(dl) !== dimKey(dr)) throw err('Cannot compare ' + dimStr(dl) + ' with ' + dimStr(dr) + '.', 0, 0);
        }
        var a = num(L), b = num(R);
        switch (node.op) {
          case '==': return { v: a === b }; case '!=': return { v: a !== b };
          case '<': return { v: a < b }; case '>': return { v: a > b };
          case '<=': return { v: a <= b }; case '>=': return { v: a >= b };
        }
        break;
      }
      case 'arith': {
        var A = val(evalNode(node.left, env));
        var B = val(evalNode(node.right, env));
        switch (node.op) {
          case '+': case '-': {
            if (dimKey(A.dim) !== dimKey(B.dim)) {
              throw err('Dimension mismatch: ' + dimStr(A.dim) + ' ' + node.op + ' ' + dimStr(B.dim) + '.', 0, 0);
            }
            return { v: node.op === '+' ? A.v + B.v : A.v - B.v, dim: A.dim };
          }
          case '*': return { v: A.v * B.v, dim: dimMul(A.dim, B.dim) };
          case '/': {
            if (B.v === 0) throw err('Division by zero.', 0, 0);
            return { v: A.v / B.v, dim: dimDiv(A.dim, B.dim) };
          }
          case '%': return { v: A.v % B.v, dim: A.dim };
          case '^': {
            if (dimKey(B.dim) !== dimKey({})) throw err('Exponent must be dimensionless.', 0, 0);
            return { v: Math.pow(A.v, B.v), dim: dimPow(A.dim, B.v) };
          }
        }
        break;
      }
      case 'func': {
        var fn = MATH_FUNCS[node.name];
        if (!fn) throw err('Unknown function "' + node.name + '". Available: ' + Object.keys(MATH_FUNCS).join(', '), 0, 0);
        var args = node.args.map(function (a) { return evalNode(a, env); });
        var vals = args.map(num);
        if (FUNCS_WITH_DIMS[node.name]) {
          var r = fn.apply(null, vals);
          return { v: r, dim: args.length ? val(args[0]).dim : dim() };
        }
        if (node.name === 'sqrt') {
          var inner = val(args[0]).dim;
          for (var dk in inner) if (inner[dk] % 2 !== 0) throw err('sqrt() needs even dimension exponents; got ' + dimStr(inner) + '. (sqrt(4m^2) = 2m works; sqrt(4V) does not.)', 0, 0);
          return { v: Math.sqrt(vals[0]), dim: dimPow(inner, 0.5) };
        }
        if (['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'exp', 'log', 'hypot'].indexOf(node.name) !== -1) {
          for (var ai = 0; ai < args.length; ai++) {
            if (dimKey(val(args[ai]).dim) !== dimKey({})) {
              throw err(node.name + '() needs a dimensionless number; got ' + dimStr(val(args[ai]).dim) + '.', 0, 0);
            }
          }
        }
        return { v: fn.apply(null, vals), dim: dim() };
      }
      case 'call': {
        // inside an expression, only real math functions may be called
        if (!MATH_FUNCS[node.name]) {
          throw err('"' + node.name + '" is not a function here. Commands like demo()/help() are statements, not expressions.', 0, 0);
        }
        return evalNode({ type: 'func', name: node.name, args: node.args }, env);
      }
      case 'namedarg': return evalNode(node.expr, env);
      default:
        throw err('Cannot evaluate node of type ' + node.type, 0, 0);
    }
  }

  /* ---------- terminal ---------- */

  function Terminal(engine, out) {
    this.engine = engine;
    this.out = out || function () {};
    this.env = {};
    this.equations = {};       // name -> {lhs, rhs (AST), src}
    this.bindings = [];        // {paramRef, exprAST, src}
    this.history = [];
    this.historyIndex = -1;
    this.mode = 'dc';
    this.tranDt = 1e-4;
    this.tranStop = 0.05;
    this.acProbe = null;
    this.plots = [];
    this._buildCommands();
  }

  Terminal.prototype._buildCommands = function () {
    var self = this;
    var E = this.engine;
    function needEngine() {
      if (!E) throw err('This command needs the scene engine (not available here).', 0, 0);
    }
    function oid(ref) {
      var obj = E.getObject(String(ref));
      if (!obj) {
        var avail = E.listObjects().map(function (o) { return o.id; });
        var near = closest(String(ref), avail);
        throw err('No object "' + ref + '".' + (near ? ' Did you mean "' + near + '"?' : ' Objects: ' + (avail.join(', ') || 'none')), 0, 0);
      }
      return obj;
    }
    function argVal(node, env) {
      var v = evalNode(node, env);
      return v;
    }
    function toNumber(node, env, what) {
      var v = val(argVal(node, env));
      if (typeof v.v !== 'number' || !isFinite(v.v)) throw err(what + ' must be a number.', 0, 0);
      return v;
    }
    function toStr(node, env, what) {
      var v = argVal(node, env);
      if (v == null || typeof v.v !== 'string') throw err(what + ' must be a quoted string.', 0, 0);
      return v.v;
    }

    var docs = {};
    function cmd(path, help, fn) { docs[path] = { help: help, fn: fn }; }

    /* ----- scene ----- */
    cmd('scene.clear', 'Remove every object and wire.', function () {
      needEngine(); E.clearScene(); return 'Scene cleared.';
    });
    cmd('scene.info', 'Summary of the current scene.', function () {
      needEngine();
      var objs = E.listObjects();
      var byCat = {};
      objs.forEach(function (o) { byCat[o.category] = (byCat[o.category] || 0) + 1; });
      var lines = ['Objects: ' + objs.length, 'Wires: ' + E.wires.length];
      Object.keys(byCat).forEach(function (c) { lines.push('  ' + c + ': ' + byCat[c]); });
      return lines.join('\n');
    });
    cmd('scene.save', 'Save the scene to browser storage.', function () {
      needEngine(); var r = E.save(); if (r.error) throw err(r.error, 0, 0); return 'Scene saved.';
    });
    cmd('scene.load', 'Reload the saved scene.', function () {
      needEngine(); var r = E.load(); if (r.error) throw err(r.error, 0, 0); return 'Scene loaded.';
    });

    /* ----- object ----- */
    cmd('object.create', 'object.create("modelId", "name?") — place a model by its registry id (see object.models).', function (args, env) {
      needEngine();
      var modelId = toStr(args[0], env, 'model id');
      var name = args[1] ? toStr(args[1], env, 'name') : undefined;
      var r = E.addObject(modelId, { name: name });
      if (r.error) throw err(r.error, 0, 0);
      return 'Created ' + r.id + ' (' + modelId + ').';
    });
    cmd('object.models', 'List matching model ids. object.models("resistor")', function (args, env) {
      var filter = args[0] ? toStr(args[0], env, 'filter').toLowerCase() : null;
      var all = P.registry.all().filter(function (d) {
        return !filter || d.id.indexOf(filter) !== -1 || d.name.toLowerCase().indexOf(filter) !== -1;
      });
      return all.map(function (d) { return d.id + ' — ' + d.name; }).join('\n');
    });
    cmd('object.move', 'object.move("id", x, y, z) — X/Z are positioned on the bench; Y is snapped to the bench or an object support.', function (args, env) {
      needEngine();
      var id = toStr(args[0], env, 'object id');
      oid(id);
      var pos = [];
      for (var i = 1; i <= 3; i++) {
        var v = toNumber(args[i], env, 'coordinate ' + i);
        if (dimKey(v.dim) !== dimKey({ m: 1 })) {
          if (dimKey(v.dim) === dimKey({})) pos.push(v.v); // allow unitless as meters with note
          else throw err('Coordinate ' + i + ' must be a length (m, cm, mm...), got ' + dimStr(v.dim) + '.', 0, 0);
        } else pos.push(v.v);
      }
      var r = E.moveObject(id, pos[0], pos[1], pos[2]);
      if (r.error) throw err(r.error, 0, 0);
      var placed = E.getObject(id);
      var actual = placed && placed.position ? [placed.position.x, placed.position.y, placed.position.z] : pos;
      return id + ' placed at (' + actual.map(function (x) { return (+x).toFixed(3); }).join(', ') + ') m. Height was snapped to a physical support.';
    });
    cmd('object.rotate', 'object.rotate("id", rx, ry, rz) — degrees.', function (args, env) {
      needEngine();
      var id = toStr(args[0], env, 'object id');
      oid(id);
      var rot = [];
      for (var i = 1; i <= 3; i++) {
        var v = toNumber(args[i], env, 'angle ' + i);
        rot.push(v.v);
      }
      var r = E.rotateObject(id, rot[0], rot[1], rot[2]);
      if (r.error) throw err(r.error, 0, 0);
      return id + ' rotated.';
    });
    cmd('object.scale', 'object.scale("id", s | sx, sy, sz).', function (args, env) {
      needEngine();
      var id = toStr(args[0], env, 'object id');
      oid(id);
      var vals = [];
      for (var i = 1; i < args.length && i <= 3; i++) vals.push(toNumber(args[i], env, 'scale').v);
      var r = E.scaleObject.apply(E, [id].concat(vals));
      if (r.error) throw err(r.error, 0, 0);
      return id + ' scaled.';
    });
    cmd('object.delete', 'object.delete("id").', function (args, env) {
      needEngine();
      var id = toStr(args[0], env, 'object id');
      var r = E.deleteObject(id);
      if (r.error) throw err(r.error, 0, 0);
      return id + ' deleted.';
    });
    cmd('object.duplicate', 'object.duplicate("id").', function (args, env) {
      needEngine();
      var id = toStr(args[0], env, 'object id');
      var r = E.duplicateObject(id);
      if (r.error) throw err(r.error, 0, 0);
      return 'Created ' + r.id + '.';
    });
    cmd('object.rename', 'object.rename("id", "newName").', function (args, env) {
      needEngine();
      var r = E.renameObject(toStr(args[0], env, 'object id'), toStr(args[1], env, 'new name'));
      if (r.error) throw err(r.error, 0, 0);
      return 'Renamed.';
    });
    cmd('object.list', 'List placed objects (optional category filter).', function (args, env) {
      needEngine();
      var filter = args[0] ? toStr(args[0], env, 'filter').toLowerCase() : null;
      var rows = E.listObjects().filter(function (o) { return !filter || o.category === filter || o.model.indexOf(filter) !== -1; })
        .map(function (o) { return o.id + '  (' + o.model + ')' + (o.sim ? '  [sim: ' + o.sim.type + ']' : ''); });
      return rows.length ? rows.join('\n') : 'Scene is empty. Try: object.create("resistor-axial")';
    });
    cmd('object.info', 'Details about one object (transform, params, terminals).', function (args, env) {
      needEngine();
      var id = toStr(args[0], env, 'object id');
      var obj = oid(id);
      var ud = obj.userData;
      var lines = [
        id + ' — ' + ud.name + ' [' + ud.modelId + ']',
        'position: (' + [obj.position.x, obj.position.y, obj.position.z].map(function (x) { return x.toFixed(3); }).join(', ') + ') m',
        'rotation: (' + [obj.rotation.x, obj.rotation.y, obj.rotation.z].map(function (x) { return (x * 180 / Math.PI).toFixed(1); }).join(', ') + ')°',
        'params: ' + JSON.stringify(ud.params),
        'terminals: ' + (ud.terminals || []).map(function (t) { return t.id; }).join(', '),
        'simulation: ' + (ud.sim ? ud.sim.type : 'none (visual model only)')
      ];
      return lines.join('\n');
    });
    cmd('object.set', 'object.set("id", "param", value) — set a component parameter.', function (args, env) {
      needEngine();
      var id = toStr(args[0], env, 'object id');
      var obj = oid(id);
      var key = toStr(args[1], env, 'parameter name');
      var def = obj.userData.def;
      var pm = null;
      for (var i = 0; i < def.params.length; i++) if (def.params[i].key === key) pm = def.params[i];
      if (!pm) throw err('No parameter "' + key + '" on ' + id + '. Available: ' + def.params.map(function (p) { return p.key; }).join(', '), 0, 0);
      var v = argVal(args[2], env);
      if (pm.type === 'number') {
        var vv = val(v);
        // dimensional conversion to the parameter unit
        var want = pm.unit;
        var conv = convertForParam(vv, want, pm);
        if (conv.error) throw err(conv.error, 0, 0);
        var r = E.setParam(id, key, conv.value);
        if (r.error) throw err(r.error, 0, 0);
        return id + '.' + key + ' = ' + conv.value + (pm.unit ? ' ' + pm.unit : '');
      }
      var rv = E.setParam(id, key, v.str ? v.v : (typeof v.v === 'boolean' ? v.v : num(v)));
      if (rv.error) throw err(rv.error, 0, 0);
      return id + '.' + key + ' set.';
    });
    function convertForParam(v, unit, pm) {
      if (pm.type === 'number') {
        if (dimKey(v.dim) === dimKey({})) return { value: v.v }; // dimensionless allowed (bare numbers)
        var u = unit ? (UNITS[unit] ? { factor: 1, dim: UNITS[unit].dim } : null) : null;
        var target;
        if (unit === 'degC') target = { dim: { K: 1 }, offset: 273.15, label: '°C' };
        else if (unit === 'ohm') target = { dim: UNITS.ohm.dim };
        else if (unit && UNITS[unit]) target = { dim: UNITS[unit].dim };
        else target = null;
        if (target) {
          if (dimKey(v.dim) !== dimKey(target.dim)) {
            return { error: 'Parameter ' + pm.key + ' expects ' + (unit || 'a number') + ' — got ' + dimStr(v.dim) + '.' };
          }
          return { value: v.v };
        }
        return { value: v.v };
      }
      return { value: v.str ? v.v : v.v };
    }

    /* ----- wire ----- */
    cmd('wire.connect', 'wire.connect("obj.termA", "obj.termB", "color?").', function (args, env) {
      needEngine();
      var a = toStr(args[0], env, 'terminal A');
      var b = toStr(args[1], env, 'terminal B');
      var color = args[2] ? toStr(args[2], env, 'color') : undefined;
      var r = E.connect(a, b, color);
      if (r.error) throw err(r.error, 0, 0);
      return 'Wired ' + a + ' → ' + b + '.';
    });
    cmd('wire.list', 'List wires.', function () {
      needEngine();
      var rows = E.listWires().map(function (w) { return w.id + ':  ' + w.a + ' → ' + w.b; });
      return rows.length ? rows.join('\n') : 'No wires yet. Use wire.connect("psu_1.plus", "r_1.a").';
    });
    cmd('wire.delete', 'wire.delete("wireId").', function (args, env) {
      needEngine();
      var r = E.disconnect(toStr(args[0], env, 'wire id'));
      if (r.error) throw err(r.error, 0, 0);
      return 'Wire removed.';
    });

    /* ----- equation ----- */
    cmd('equation.define', 'equation.define("name", "V = I * R") — store an algebraic equation.', function (args, env) {
      var name = toStr(args[0], env, 'equation name');
      var src = toStr(args[1], env, 'equation');
      var eq = parseEquation(src);
      self.equations[name] = { lhs: eq.lhs, rhs: eq.rhs, src: src };
      return 'Equation "' + name + '": ' + eq.lhs + ' = ' + src.slice(src.indexOf('=') + 1).trim() + '.';
    });
    cmd('equation.list', 'List stored equations.', function () {
      var names = Object.keys(self.equations);
      if (!names.length) return 'No equations. Try: equation.define("ohm", "V = I * R")';
      return names.map(function (nm) { return nm + ': ' + self.equations[nm].src; }).join('\n');
    });
    cmd('equation.eval', 'equation.eval("name", var=value, ...) — evaluate with given variables.', function (args, env) {
      var name = toStr(args[0], env, 'equation name');
      var eq = self.equations[name];
      if (!eq) throw err('Unknown equation "' + name + '".' + closestHint(name, Object.keys(self.equations)), 0, 0);
      var env2 = Object.assign({}, self.env);
      for (var i = 1; i < args.length; i++) {
        if (args[i].type === 'namedarg') env2[args[i].name] = val(evalNode(args[i].expr, env));
        else throw err('equation.eval takes named variables: equation.eval("ohm", I=2, R=10).', 0, 0);
      }
      var res = evalNode(eq.rhs, env2);
      var out = val(res);
      self.env[eq.lhs] = out;
      return eq.lhs + ' = ' + fmtVal(out);
    });
    cmd('equation.bind', 'equation.bind("objId.param", expr, varName=...) — bind an experiment parameter to an expression, evaluated before each run.', function (args, env) {
      needEngine();
      var ref = toStr(args[0], env, 'parameter reference');
      var parts = ref.split('.');
      if (parts.length !== 2) throw err('Parameter reference looks like "psu_1.voltage".', 0, 0);
      var obj = oid(parts[0]);
      var pm = null;
      obj.userData.def.params.forEach(function (p) { if (p.key === parts[1]) pm = p; });
      if (!pm) throw err('No parameter "' + parts[1] + '" on ' + parts[0] + '.', 0, 0);
      // expression: either a quoted string ("10 * k") or a direct named expr
      var exprNode;
      var consts = {};
      if (args[1].type === 'str') {
        exprNode = parseExpressionString(args[1].value);
      } else if (args[1].type === 'namedarg') {
        exprNode = args[1].expr;
      } else {
        throw err('Give the driving expression as a quoted string or a named arg: equation.bind("l_1.inductance", "1 / (4 * pi^2 * f^2 * C)", f=1000, C=100nF).', 0, 0);
      }
      // collect remaining named args as fixed constants
      for (var i = 2; i < args.length; i++) {
        if (args[i].type === 'namedarg') consts[args[i].name] = val(evalNode(args[i].expr, env));
        else throw err('equation.bind takes named constants after the expression.', 0, 0);
      }
      self.bindings.push({ ref: ref, objId: parts[0], param: parts[1], expr: exprNode, consts: consts });
      return 'Bound ' + ref + ' — the expression is evaluated before every experiment.run().';
    });
    cmd('equation.unbind', 'Remove all bindings.', function () { self.bindings = []; return 'Bindings cleared.'; });

    /* ----- experiment ----- */
    cmd('experiment.run', 'experiment.run() or experiment.run("tran", 0.05) — solve the wired circuit (dc / tran / ac).', function (args, env) {
      needEngine();
      self.applyBindings();
      var type = args[0] ? toStr(args[0], env, 'analysis type') : self.mode;
      if (['dc', 'tran', 'ac'].indexOf(type) === -1) throw err('Analysis type must be dc, tran or ac.', 0, 0);
      var opts = { type: type };
      if (type === 'tran') {
        if (args[1] != null) {
          var tv = toNumber(args[1], env, 'duration');
          if (dimKey(tv.dim) === dimKey({ s: 1 })) self.tranStop = tv.v;
          else if (dimKey(tv.dim) === dimKey({})) self.tranStop = tv.v;
          else throw err('Duration must be a time (s, ms...), got ' + dimStr(tv.dim) + '.', 0, 0);
        }
        opts.dt = self.tranDt; opts.tStop = self.tranStop;
      }
      if (type === 'ac' && self.acProbe) opts.probe = self.acProbe;
      var r = E.runExperiment(opts);
      if (!r.ok) {
        var msg = 'Experiment failed: ' + r.error.message;
        if (r.error.hint) msg += '\nHint: ' + r.error.hint;
        throw err(msg, 0, 0);
      }
      return self._summarizeResults(r, type);
    });
    cmd('experiment.mode', 'experiment.mode("dc" | "tran" | "ac").', function (args, env) {
      var m = toStr(args[0], env, 'mode');
      if (['dc', 'tran', 'ac'].indexOf(m) === -1) throw err('Mode must be dc, tran or ac.', 0, 0);
      self.mode = m;
      return 'Analysis mode set to ' + m + '.';
    });
    cmd('experiment.dt', 'experiment.dt(1ms) — transient timestep.', function (args, env) {
      var v = toNumber(args[0], env, 'timestep');
      self.tranDt = dimKey(v.dim) === dimKey({ s: 1 }) ? v.v : v.v;
      return 'Transient timestep = ' + P.circuit.formatValue(self.tranDt, 's') + '.';
    });
    cmd('experiment.probe', 'experiment.probe("v(out)") — choose the AC sweep probe.', function (args, env) {
      self.acProbe = toStr(args[0], env, 'probe');
      return 'AC probe: ' + self.acProbe + '.';
    });

    /* ----- measure ----- */
    cmd('measure.voltage', 'measure.voltage("nodeOrTerminal", ["ref?"]) — DC result voltages.', function (args, env) {
      needEngine();
      var a = toStr(args[0], env, 'node');
      var b = args[1] ? toStr(args[1], env, 'reference node') : null;
      var r = E.measure('voltage', a, b);
      if (r.error) throw err(r.error, 0, 0);
      return 'V(' + a + (b ? ' − ' + b : ' → gnd') + ') = ' + P.circuit.formatValue(r.value, 'V');
    });
    cmd('measure.current', 'measure.current("componentId").', function (args, env) {
      needEngine();
      var r = E.measure('current', toStr(args[0], env, 'component id'));
      if (r.error) throw err(r.error, 0, 0);
      return 'I(' + args[0].value + ') = ' + P.circuit.formatValue(r.value, 'A');
    });
    cmd('measure.power', 'measure.power("componentId").', function (args, env) {
      needEngine();
      var r = E.measure('power', toStr(args[0], env, 'component id'));
      if (r.error) throw err(r.error, 0, 0);
      return 'P(' + args[0].value + ') = ' + P.circuit.formatValue(r.value, 'W');
    });

    /* ----- plot ----- */
    cmd('plot.add', 'plot.add("i(r_1)") or plot.add("v(out)", "tran") — send a channel to the plot panel.', function (args, env) {
      needEngine();
      var expr = toStr(args[0], env, 'channel');
      var r = self._plotChannel(expr);
      if (r.error) throw err(r.error, 0, 0);
      return 'Plotted ' + expr + '.';
    });
    cmd('plot.clear', 'Clear the plot panel.', function () {
      needEngine();
      E._emit('plot', { clear: true });
      return 'Plot cleared.';
    });

    /* ----- help / about ----- */
    cmd('help', 'Show commands (help "object." for a namespace).', function (args, env) {
      var filter = args[0] ? toStr(args[0], env, 'topic') : null;
      var lines = [];
      Object.keys(docs).sort().forEach(function (k) {
        if (!filter || k.indexOf(filter) !== -1) lines.push(k + ' — ' + docs[k].help);
      });
      if (!lines.length) return 'No commands matching "' + filter + '".';
      return lines.join('\n');
    });
    cmd('clear', 'Clear the terminal output.', function () {
      if (self.onClear) self.onClear();
      return '';
    });
    cmd('about', 'About this terminal.', function () {
      return 'Nerdlyy Physics Playground terminal.\n' +
        'Algebraic equations, SI units with dimensional checking, real circuit\n' +
        'solves (MNA: dc / transient / ac). Input is parsed by a restricted\n' +
        'grammar — arbitrary JavaScript is NOT executed.';
    });
    cmd('demo', 'demo("divider" | "led" | "rc") — build a working sample circuit.', function (args, env) {
      needEngine();
      var which = args[0] ? toStr(args[0], env, 'demo name') : 'divider';
      return self._demo(which);
    });

    this.commands = docs;
  };

  Terminal.prototype.applyBindings = function () {
    for (var i = 0; i < this.bindings.length; i++) {
      var b = this.bindings[i];
      var env = Object.assign({}, this.env, b.consts);
      // expose every placed object's params as objId_param
      this.engine.listObjects().forEach(function (o) {
        for (var k in o.params) env[o.id + '_' + k] = { v: o.params[k], dim: dim() };
      });
      var v = val(evalNode(b.expr, env));
      var r = this.engine.setParam(b.objId, b.param, v.v);
      if (r && r.error) throw err('Binding ' + b.ref + ': ' + r.error, 0, 0);
    }
  };

  Terminal.prototype._summarizeResults = function (r, type) {
    var C = P.circuit;
    var lines = [];
    if (type === 'tran') {
      lines.push('Transient: ' + r.times.length + ' steps × ' + C.formatValue(r.dt, 's') + ' → ' + C.formatValue(r.tStop, 's'));
      if (r.final && r.final.nodeVoltages) {
        var keys = Object.keys(r.final.nodeVoltages).slice(0, 8);
        lines.push('Final node voltages:');
        keys.forEach(function (k) { lines.push('  ' + k + ' = ' + C.formatValue(r.final.nodeVoltages[k], 'V')); });
      }
      lines.push('Use plot.add("v(node)") or plot.add("i(comp)") to graph channels.');
    } else if (type === 'ac') {
      lines.push('AC sweep: ' + r.freqs.length + ' points, ' + C.formatValue(r.freqs[0], 'Hz') + ' → ' + C.formatValue(r.freqs[r.freqs.length - 1], 'Hz'));
      if (r.probe) {
        var iMax = 0;
        for (var i = 0; i < r.magnitudes.length; i++) if (r.magnitudes[i] > r.magnitudes[iMax]) iMax = i;
        lines.push('Probe ' + r.probe + ': peak ' + C.formatValue(r.magnitudes[iMax], 'V') + ' at ' + C.formatValue(r.freqs[iMax], 'Hz'));
      } else {
        lines.push('Set a probe with experiment.probe("v(node)") to get response data.');
      }
    } else {
      var nvKeys = Object.keys(r.nodeVoltages);
      lines.push('DC operating point converged in ' + r.iterations + ' iterations.');
      lines.push('Node voltages (relative to ground):');
      nvKeys.slice(0, 10).forEach(function (k) {
        lines.push('  ' + k + ' = ' + C.formatValue(r.nodeVoltages[k], 'V'));
      });
      if (nvKeys.length > 10) lines.push('  … and ' + (nvKeys.length - 10) + ' more');
      if (r.warnings && r.warnings.length) r.warnings.forEach(function (w) { lines.push('WARNING: ' + w); });
      lines.push('measure.voltage / measure.current / measure.power for details.');
    }
    return lines.join('\n');
  };

  Terminal.prototype._plotChannel = function (expr) {
    var r = this.engine.lastResults;
    if (!r || !r.ok) return { error: 'Run an experiment first.' };
    if (this.engine.lastMode !== 'tran') return { error: 'Plots come from transient runs — run experiment.run("tran").' };
    var m = /^(v|i|p)\((.+)\)$/.exec(expr);
    if (!m) return { error: 'Channel looks like "v(node)" or "i(comp)". Got "' + expr + '".' };
    var key = m[1] + '(' + m[2] + ')';
    if (!r.channels || !r.channels[key]) return { error: 'Channel ' + key + ' was not probed. Available: ' + Object.keys(r.channels || {}).slice(0, 12).join(', ') };
    this.engine._emit('plot', { label: key, x: r.times, y: r.channels[key], xLabel: 't (s)' });
    return { ok: true };
  };

  /* ---------- demo scenes ---------- */
  Terminal.prototype._demo = function (which) {
    var E = this.engine;
    E.clearScene(true);
    var lines = [];
    if (which === 'led') {
      E.addObject('psu-bench', { id: 'psu_1', position: [-0.22, 0, 0] });
      E.addObject('resistor-axial', { id: 'r_1', position: [0, 0, -0.12], params: { resistance: 150 } });
      E.addObject('led-red-5mm', { id: 'led_1', position: [0.15, 0, 0] });
      E.connect('psu_1.plus', 'r_1.a', '#c0392b');
      E.connect('r_1.b', 'led_1.anode', '#d8b23a');
      E.connect('led_1.cathode', 'psu_1.minus', '#17181c');
      lines.push('Demo: 5 V supply → 150 Ω → red LED (Vf 1.9 V).');
    } else if (which === 'rc') {
      E.addObject('psu-bench', { id: 'psu_1', position: [-0.24, 0, 0] });
      E.addObject('switch-rocker', { id: 'sw_1', position: [-0.08, 0, -0.12] });
      E.addObject('resistor-axial', { id: 'r_1', position: [0.02, 0, -0.12], params: { resistance: 1000 } });
      E.addObject('capacitor-electrolytic', { id: 'c_1', position: [0.14, 0, 0], params: { capacitance: 1e-4 } });
      E.connect('psu_1.plus', 'sw_1.a', '#c0392b');
      E.connect('sw_1.b', 'r_1.a', '#c0392b');
      E.connect('r_1.b', 'c_1.plus', '#d8b23a');
      E.connect('c_1.minus', 'psu_1.minus', '#17181c');
      this.mode = 'tran'; this.tranDt = 2e-5; this.tranStop = 0.05;
      lines.push('Demo: RC charge (R = 1 kΩ, C = 100 µF, τ = 0.1 s).');
      lines.push('Run: experiment.run("tran", 0.5) then plot.add("v(c_1.plus)").');
    } else {
      E.addObject('psu-bench', { id: 'psu_1', position: [-0.22, 0, 0] });
      E.addObject('resistor-axial', { id: 'r_1', position: [0, 0, -0.12], params: { resistance: 10000 } });
      E.addObject('resistor-axial', { id: 'r_2', position: [0.14, 0, -0.12], params: { resistance: 20000 } });
      E.connect('psu_1.plus', 'r_1.a', '#c0392b');
      E.connect('r_1.b', 'r_2.a', '#d8b23a');
      E.connect('r_2.b', 'psu_1.minus', '#17181c');
      lines.push('Demo: voltage divider (10 kΩ / 20 kΩ from 12 V → 8 V at midpoint).');
    }
    lines.push('Run: experiment.run() — or measure.voltage("r_1.b").');
    this._pushUndo();
    return lines.join('\n');
  };

  Terminal.prototype._pushUndo = function () { if (this.engine && this.engine._pushUndo) this.engine._pushUndo('terminal'); };

  /* ---------- helpers ---------- */
  function parseEquation(src) {
    var idx = src.indexOf('=');
    if (idx === -1) throw err('Equation needs the form "lhs = rhs", e.g. "V = I * R".', 0, 0);
    var lhs = src.slice(0, idx).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(lhs)) throw err('Left side must be a single name, got "' + lhs + '".', 0, 0);
    var rhs = parseExpressionString(src.slice(idx + 1));
    return { lhs: lhs, rhs: rhs };
  }
  function parseExpressionString(src) {
    var statements = parseProgram(src);
    if (statements.length !== 1 || statements[0].type !== 'expr') throw err('Expected a single expression, got "' + src + '".', 0, 0);
    return statements[0].expr;
  }
  function fmtVal(v) {
    if (typeof v.v !== 'number') return String(v.v);
    if (dimKey(v.dim) === dimKey({})) return String(+v.v.toPrecision(6));
    return P.circuit.formatValue(v.v, '') + ' [' + dimStr(v.dim) + ']';
  }
  function closest(word, candidates) {
    var best = null, bd = Infinity;
    candidates.forEach(function (c) {
      var d = lev(word, c);
      if (d < bd) { bd = d; best = c; }
    });
    return bd <= Math.max(2, word.length / 3) ? best : null;
  }
  function closestHint(word, candidates) {
    if (!candidates.length) return '';
    var c = closest(word, candidates);
    return c ? ' Did you mean "' + c + '"?' : ' Available: ' + candidates.join(', ');
  }
  function lev(a, b) {
    var m = a.length, n = b.length;
    var d = [];
    for (var i = 0; i <= m; i++) { d[i] = [i]; }
    for (var j = 0; j <= n; j++) { d[0][j] = j; }
    for (i = 1; i <= m; i++) {
      for (j = 1; j <= n; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
    }
    return d[m][n];
  }

  /* execute a statement list against the command registry */
  Terminal.prototype.execute = function (src) {
    var self = this;
    this.history.push(src);
    if (this.history.length > 200) this.history.shift();
    this.historyIndex = this.history.length;
    try {
      var statements = parseProgram(src);
      var outputs = [];
      for (var i = 0; i < statements.length; i++) {
        var st = statements[i];
        var result;
        if (st.type === 'assign') {
          var v = val(evalNode(st.expr, this.env));
          this.env[st.name] = v;
          result = st.name + ' = ' + fmtVal(v);
        } else {
          var node = st.expr;
          if (node.type === 'call' && !MATH_FUNCS[node.name]) {
            var c = this.commands[node.name];
            if (!c) {
              var names = Object.keys(this.commands);
              throw err('Unknown command "' + node.name + '".' + closestHint(node.name, names), 0, 0);
            }
            var out = c.fn(node.args, this.env);
            result = out && String(out).length ? out : null;
          } else {
            var v2 = evalNode(node, this.env);
            result = fmtVal(v2);
          }
        }
        if (result != null && result !== '') outputs.push(result);
      }
      return { ok: true, output: outputs.join('\n') };
    } catch (e) {
      return { ok: false, error: e.terminal ? e.message : 'Internal error: ' + e.message };
    }
  };

  /* autocomplete candidates for the current input prefix */
  Terminal.prototype.completions = function (src) {
    var cands = Object.keys(this.commands);
    // object ids + model ids as string suggestions
    if (this.engine) {
      this.engine.listObjects().forEach(function (o) {
        cands.push(o.id);
        (o.terminals || []).forEach(function (t) { cands.push(o.id + '.' + t); });
      });
      if (P.registry) P.registry.ids().forEach(function (id) { cands.push(id); });
    }
    var m = /([A-Za-z_][A-Za-z0-9_.]*)$/.exec(src);
    var prefix = m ? m[1] : '';
    if (!prefix) return { prefix: '', options: [] };
    var opts = cands.filter(function (c) { return c.indexOf(prefix) === 0 && c !== prefix; }).slice(0, 8);
    return { prefix: prefix, options: opts };
  };

  P.Terminal = Terminal;
  P.Terminal._internals = { tokenize: tokenize, parseProgram: parseProgram, evalNode: evalNode, parseUnit: parseUnit, dimKey: dimKey, dim: dim, parseEquation: parseEquation, val: val, mathFuncs: MATH_FUNCS };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
