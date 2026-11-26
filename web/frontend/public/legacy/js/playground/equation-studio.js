/* Nerdlyy Physics Playground — Equation Studio (visual maths, not a terminal).
   The surface students meet is a friendly VISUALISER, not a console:
     • a big maths box with a tap-to-insert keypad (sin, cos, tan, x², √, π…)
     • the graph redraws LIVE while you type (no Enter needed)
     • a welcome curve is already on screen when the page opens
     • a glowing 3D copy of the curve drops onto the lab bench
     • one-tap example cards in plain English ("Damped oscillation", …)
   The old Linux-style command console still exists, but demoted to an
   opt-in "Advanced tools" drawer for scene automation with SI units and
   dimensional checking. Anything typed in the maths box that is a
   command/assignment is routed there on Enter.
   The parser/evaluator is shared with the scientific console
   (P.Terminal._internals): tokenizer → recursive-descent parser → evaluator.
   NO eval(), NO new Function(), NO arbitrary JavaScript. */
(function (N) {
  'use strict';

  var P = N.playground = N.playground || {};
  var U = N.utils;
  var I = P.Terminal && P.Terminal._internals;

  var BUILTIN = { pi: 1, e: 1, true: 1, false: 1, null: 1 };
  var MATH = (I && I.mathFuncs) || {};
  var TAU = Math.PI * 2;

  /* example cards — one tap fills the box and plots. [expression, plain-English label]
     Physics-led so the studio doubles as a formula playground. */
  var CHIPS = [
    ['sin(x)', 'Sine wave'],
    ['e^(-x/4) * sin(3*x)', 'Damped oscillation (shock absorber)'],
    ['sin(x) + sin(2.01*x)', 'Beats (two close frequencies)'],
    ['x^2 - 2*x - 3', 'Parabola (projectile path shape)'],
    ['(1/2)*x^2', 'Kinetic energy vs speed (½mv²)'],
    ['1/x', 'Inverse law (Coulomb / gravity)'],
    ['1/x^2', 'Inverse-square law (field strength)'],
    ['sin(x)/x', 'Diffraction envelope (single slit)'],
    ['cos(x)^2', "Malus's law intensity"],
    ['sqrt(2*9.8*x)', 'Speed after falling height x (√2gh)'],
    ['tan(x)', 'Tangent (asymptotes)'],
    ['x^3 - 3*x', 'Cubic'],
    ['abs(x) - 2', 'V-shape']
  ];

  /* tap-to-insert keypad: [inserted text, button label, hint] */
  var KEYS = [
    ['sin(', 'sin', 'Sine — sin(x)'],
    ['cos(', 'cos', 'Cosine — cos(x)'],
    ['tan(', 'tan', 'Tangent — tan(x)'],
    ['x', 'x', 'The variable'],
    ['^2', 'x²', 'Squared'],
    ['^3', 'x³', 'Cubed'],
    ['^', '^', 'Power'],
    ['sqrt(', '√', 'Square root — sqrt(x)'],
    ['pi', 'π', 'Pi (3.14159…)'],
    ['e', 'e', 'Euler number (2.718…)'],
    ['(', '(', 'Open bracket'],
    [')', ')', 'Close bracket'],
    ['/', '÷', 'Divide'],
    ['*', '×', 'Multiply'],
    ['+', '+', 'Plus'],
    ['-', '−', 'Minus'],
    ['%', '%', 'Percent / modulo']
  ];

  /* a call node is a console COMMAND only when its name is not a maths
     function (sin/cos/… are calls too, but they evaluate as maths) */
  function isCommandCall(node) {
    return !!(node && node.type === 'call' && !MATH[node.name]);
  }

  /* ---------- AST helpers ---------- */

  function collectVars(node, out) {
    if (!node || typeof node !== 'object') return;
    switch (node.type) {
      case 'var':
        if (!BUILTIN[node.name]) out[node.name] = true;
        break;
      case 'neg':
      case 'not':
        collectVars(node.expr, out);
        break;
      case 'cmp':
      case 'arith':
        collectVars(node.left, out);
        collectVars(node.right, out);
        break;
      case 'func':
      case 'call':
        (node.args || []).forEach(function (a) { collectVars(a, out); });
        break;
      case 'namedarg':
        collectVars(node.expr, out);
        break;
    }
  }

  /* evaluate ast at x = value; NaN on any failure (non-finite, unit error…) */
  function sample(ast, varName, x) {
    try {
      var env = {};
      if (varName) env[varName] = I.val(x);
      var r = I.evalNode(ast, env);
      var n = (r && typeof r === 'object' && 'v' in r) ? r.v : r;
      return (typeof n === 'number' && isFinite(n)) ? n : NaN;
    } catch (e) { return NaN; }
  }

  function quantile(sorted, p) {
    if (!sorted.length) return NaN;
    var idx = (sorted.length - 1) * p;
    var lo = Math.floor(idx), hi = Math.ceil(idx);
    if (lo === hi) return sorted[lo];
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
  }

  /* pick a domain where the expression actually produces numbers, then trim
     to the finite span and a robust y-window (percentile-clipped so tan(x)
     and 1/x stay readable) */
  function samplePlot(ast, varName) {
    var domains = [[-TAU, TAU], [-10, 10], [-100, 100], [-1, 1]];
    var NPTS = 560;
    for (var d = 0; d < domains.length; d++) {
      var lo = domains[d][0], hi = domains[d][1];
      var pts = [];
      var finite = 0;
      for (var i = 0; i <= NPTS; i++) {
        var x = lo + (hi - lo) * i / NPTS;
        var y = sample(ast, varName, x);
        if (!isNaN(y)) finite++;
        pts.push({ x: x, y: y });
      }
      if (finite < 30) continue;

      /* trim to the finite x-span (+4% margin) */
      var xmin = Infinity, xmax = -Infinity;
      pts.forEach(function (p) {
        if (!isNaN(p.y)) { if (p.x < xmin) xmin = p.x; if (p.x > xmax) xmax = p.x; }
      });
      if (!isFinite(xmin) || xmax - xmin < 1e-9) return null;
      var pad = (xmax - xmin) * 0.04;
      xmin -= pad; xmax += pad;

      pts = [];
      for (var j = 0; j <= NPTS; j++) {
        var x2 = xmin + (xmax - xmin) * j / NPTS;
        pts.push({ x: x2, y: sample(ast, varName, x2) });
      }

      /* robust y-window */
      var ys = pts.filter(function (p) { return !isNaN(p.y); })
        .map(function (p) { return p.y; }).sort(function (a, b) { return a - b; });
      var y0 = quantile(ys, 0.02), y1 = quantile(ys, 0.98);
      if (!isFinite(y0) || !isFinite(y1)) return null;
      if (y1 - y0 < 1e-9) { y0 -= 1; y1 += 1; }
      var ypad = (y1 - y0) * 0.14;
      y0 -= ypad; y1 += ypad;
      return { pts: pts, x0: xmin, x1: xmax, y0: y0, y1: y1 };
    }
    return null;
  }

  /* ---------- studio UI ---------- */

  function EquationStudio(engine, mount, ui) {
    var self = this;
    this.engine = engine;
    this.ui = ui;
    this.mount = mount;
    this.lastPlot = null;      // {src, ast, varName, pts, x0, x1, y0, y1}
    this.curveGroup = null;
    this.hoverX = null;        // sample index under the cursor

    mount.innerHTML =
      '<div class="pg-eq">' +
        '<div class="pg-eq-head">' +
          '<div class="pg-eq-titlewrap">' +
            '<h3 class="pg-eq-title">Equation Studio</h3>' +
            '<p class="pg-eq-sub">Type any maths below — the graph draws <b>while you type</b>, and a glowing copy appears on the 3D bench.</p>' +
          '</div>' +
        '</div>' +
        '<div class="pg-eq-inputrow">' +
          '<span class="pg-eq-y">y&nbsp;=</span>' +
          '<input id="pg-eq-in" type="text" spellcheck="false" autocomplete="off"' +
            ' placeholder="type any maths, e.g.  sin(x)   or   e^(-x/4) * sin(3*x)"' +
            ' aria-label="Equation input — type a maths expression to plot it">' +
          '<button class="pg-eq-go" id="pg-eq-go" type="button" aria-label="Show the graph">Show</button>' +
        '</div>' +
        '<div class="pg-eq-keyrow" id="pg-eq-keys" role="toolbar" aria-label="Maths keypad — tap to insert"></div>' +
        '<div class="pg-eq-chips" id="pg-eq-chips" aria-label="Example equations"></div>' +
        '<div class="pg-eq-status" id="pg-eq-status" aria-live="polite"></div>' +
        '<div class="pg-eq-plotwrap" id="pg-eq-plotwrap">' +
          '<canvas id="pg-eq-plot" aria-label="Graph of the typed equation"></canvas>' +
        '</div>' +
        '<div class="pg-eq-advrow">' +
          '<button class="pg-eq-adv-btn" id="pg-eq-adv-btn" type="button" aria-expanded="false">' +
            '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 4H6a2 2 0 0 0-2 2v4M14 4h4a2 2 0 0 1 2 2v4M10 20H6a2 2 0 0 1-2-2v-4M14 20h4a2 2 0 0 0 2-2v-4"/></svg>' +
            'Advanced tools — commands with SI units (for automation)' +
          '</button>' +
        '</div>' +
        '<section class="pg-eq-adv" id="pg-eq-adv" hidden>' +
          '<p class="pg-eq-adv-note">Restricted command language with SI units, dimensional checking and scene commands.' +
            ' It never runs arbitrary JavaScript.</p>' +
          '<div class="pg-term-out" id="pg-term-out"></div>' +
          '<div class="pg-term-input-row">' +
            '<span class="pg-term-prompt" aria-hidden="true">›</span>' +
            '<input id="pg-term-in" type="text" spellcheck="false" autocomplete="off"' +
              ' placeholder=\'commands: help · demo("divider") · experiment.run()\' aria-label="Advanced command input">' +
            '<span id="pg-term-hint" class="pg-term-hint"></span>' +
          '</div>' +
        '</section>' +
      '</div>';

    /* ---- keypad: tap to insert at the caret ---- */
    var keys = mount.querySelector('#pg-eq-keys');
    KEYS.forEach(function (k) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pg-eq-key';
      b.title = k[2];
      b.textContent = k[1];
      b.addEventListener('click', function () {
        self._insertAtCursor(k[0]);
      });
      keys.appendChild(b);
    });
    var clr = document.createElement('button');
    clr.type = 'button';
    clr.className = 'pg-eq-key pg-eq-key-utility';
    clr.title = 'Clear the equation box';
    clr.textContent = 'C';
    clr.addEventListener('click', function () {
      var inp = self.mount.querySelector('#pg-eq-in');
      inp.value = '';
      inp.focus();
      self._live();
    });
    keys.appendChild(clr);
    var del = document.createElement('button');
    del.type = 'button';
    del.className = 'pg-eq-key pg-eq-key-utility';
    del.title = 'Delete one character';
    del.textContent = '⌫';
    del.addEventListener('click', function () {
      var inp = self.mount.querySelector('#pg-eq-in');
      var s = inp.selectionStart, e = inp.selectionEnd;
      if (s == null || inp.value === '') return;
      if (s === e && s > 0) { inp.value = inp.value.slice(0, s - 1) + inp.value.slice(e); inp.setSelectionRange(s - 1, s - 1); }
      else { inp.value = inp.value.slice(0, s) + inp.value.slice(e); inp.setSelectionRange(s, s); }
      inp.focus();
      self._live();
    });
    keys.appendChild(del);

    /* ---- example cards: expression + plain-English label ---- */
    var chips = mount.querySelector('#pg-eq-chips');
    CHIPS.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pg-eq-chip';
      b.title = c[1];
      b.innerHTML = '<span class="pg-eq-chip-expr">' + esc(c[0]) + '</span><span class="pg-eq-chip-label">' + esc(c[1]) + '</span>';
      b.addEventListener('click', function () {
        mount.querySelector('#pg-eq-in').value = c[0];
        self.submit(c[0]);
      });
      chips.appendChild(b);
    });

    /* ---- advanced tools drawer (the old console, demoted + opt-in) ---- */
    var out = mount.querySelector('#pg-term-out');
    var input = mount.querySelector('#pg-term-in');
    this.terminal = new P.Terminal(engine, function (line, cls) {
      var d = document.createElement('div');
      d.className = 'pg-term-line' + (cls ? ' ' + cls : '');
      d.textContent = line;
      out.appendChild(d);
      out.scrollTop = out.scrollHeight;
    });
    this.terminal.onClear = function () { out.innerHTML = ''; };
    this._greet(out);

    var advBtn = mount.querySelector('#pg-eq-adv-btn');
    var advSec = mount.querySelector('#pg-eq-adv');
    advBtn.addEventListener('click', function () {
      var open = advSec.hidden;
      advSec.hidden = !open;
      advBtn.setAttribute('aria-expanded', String(open));
      advBtn.classList.toggle('open', open);
      if (open) input.focus();
    });
    this._openAdvanced = function () {
      advSec.hidden = false;
      advBtn.setAttribute('aria-expanded', 'true');
      advBtn.classList.add('open');
    };

    function advSubmit() {
      var src = input.value.trim();
      if (!src) return;
      self._echo(src);
      var r = self.terminal.execute(src);
      if (r.output) {
        var d = document.createElement('div');
        d.className = 'pg-term-line' + (r.ok ? '' : ' pg-term-err');
        d.textContent = r.ok ? r.output : r.error;
        out.appendChild(d);
        out.scrollTop = out.scrollHeight;
      }
      input.value = '';
      mount.querySelector('#pg-term-hint').textContent = '';
    }
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { advSubmit(); return; }
      if (ev.key === 'ArrowUp') {
        var t = self.terminal;
        if (t.historyIndex > 0) { t.historyIndex--; input.value = t.history[t.historyIndex] || ''; }
        ev.preventDefault();
      } else if (ev.key === 'ArrowDown') {
        var t2 = self.terminal;
        if (t2.historyIndex < t2.history.length) { t2.historyIndex++; input.value = t2.history[t2.historyIndex] || ''; }
        ev.preventDefault();
      } else if (ev.key === 'Tab') {
        ev.preventDefault();
        var c = self.terminal.completions(input.value);
        if (c.options.length === 1) {
          input.value = input.value.slice(0, input.value.length - c.prefix.length) + c.options[0];
        } else if (c.options.length > 1) {
          mount.querySelector('#pg-term-hint').textContent = c.options.join('   ');
        }
      }
    });

    /* ---- main maths box: LIVE render while typing ---- */
    var eqIn = mount.querySelector('#pg-eq-in');
    mount.querySelector('#pg-eq-go').addEventListener('click', function () { self.submit(eqIn.value); });
    eqIn.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { self.submit(eqIn.value); }
    });
    eqIn.addEventListener('input', function () {
      clearTimeout(self._liveTimer);
      self._liveTimer = setTimeout(function () { self._live(); }, 240);
    });

    /* redraw crisply on container resize */
    if (typeof ResizeObserver !== 'undefined') {
      var plotwrap = mount.querySelector('#pg-eq-plotwrap');
      new ResizeObserver(function () {
        if (!plotwrap.hidden) self._draw();
      }).observe(plotwrap);
    }

    /* the 3D curve follows the bench switch */
    engine.on('bench', function () {
      if (self.lastPlot) self._build3D(self.lastPlot.ast, self.lastPlot.varName, self.lastPlot);
    });

    /* ---- welcome curve: the studio demonstrates itself ---- */
    try { this.submit('sin(x)'); } catch (e) { /* parser absent? leave blank */ }
    this.status('This is y = sin(x). Type your own equation — the graph redraws as you type.', false);
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  EquationStudio.prototype._insertAtCursor = function (text) {
    var inp = this.mount.querySelector('#pg-eq-in');
    var s = inp.selectionStart, e = inp.selectionEnd;
    if (s == null) { inp.value += text; }
    else {
      inp.value = inp.value.slice(0, s) + text + inp.value.slice(e);
      var pos = s + text.length;
      inp.setSelectionRange(pos, pos);
    }
    inp.focus();
    this._live();
  };

  /* live preview: plot if plottable, gentle hints otherwise.
     Never executes commands (Enter does that) and never wipes the last
     good graph on a typing error. */
  EquationStudio.prototype._live = function () {
    clearTimeout(this._liveTimer);
    var src = '';
    try { src = (this.mount.querySelector('#pg-eq-in').value || '').trim(); } catch (e) { return; }
    if (!src) { this.status('Type an equation — e.g. sin(x) — or tap an example below.', false); return; }
    if (!I) { this.status('Terminal module missing — cannot parse equations.', true); return; }

    var sts;
    try { sts = I.parseProgram(src); }
    catch (e) { this.status('Still typing… close the brackets and I will draw it.', true); return; }

    var hasAssign = sts.some(function (s) { return s.type === 'assign'; });
    var hasCmd = sts.some(function (s) { return s.type === 'expr' && isCommandCall(s.expr); });
    if (hasAssign || hasCmd || sts.length !== 1) {
      this.status('This looks like a command — press Enter to run it in the advanced tools.', false);
      return;
    }

    var ast = sts[0].expr;
    var vars = {};
    collectVars(ast, vars);
    var names = Object.keys(vars);

    if (!names.length) {
      /* live value for pure numbers/SI arithmetic */
      try {
        var r2 = I.evalNode(ast, {});
        var n = (r2 && typeof r2 === 'object' && 'v' in r2) ? r2.v : r2;
        if (typeof n === 'number' && !isNaN(n)) {
          this.status('= ' + (U && U.fmt ? U.fmt(n, 4) : String(n)) + '  — press Enter for the full result.', false);
        } else {
          this.status('That does not produce a real number (e.g. log of a negative).', true);
        }
      } catch (e) { this.status('Hmm — check the units. E.g. 2.2V * 4.7k works.', true); }
      return;
    }
    if (names.length > 1) {
      this.status('One variable at a time, please — "' + names.join('", "') + '" are all free. Use x for the input.', true);
      return;
    }
    this.plot(ast, names[0], src);
  };

  /* public: reveal the advanced console (used by guide chips / runCommand) */
  EquationStudio.prototype.openAdvanced = function () {
    if (this._openAdvanced) this._openAdvanced();
  };

  EquationStudio.prototype._greet = function (out) {
    var lines = [
      'Nerdlyy advanced tools — scene commands with SI units.',
      'Arbitrary JavaScript is NOT executed; input is parsed by a restricted grammar.',
      'Try:  help      experiment.run()      demo("divider")      measure.current("led")'
    ];
    lines.forEach(function (l) {
      var d = document.createElement('div');
      d.className = 'pg-term-line pg-dim';
      d.textContent = l;
      out.appendChild(d);
    });
  };

  EquationStudio.prototype._echo = function (src) {
    this._openAdvanced();
    var out = this.mount.querySelector('#pg-term-out');
    var d = document.createElement('div');
    d.className = 'pg-term-line pg-term-echo';
    d.textContent = '› ' + src;
    out.appendChild(d);
    out.scrollTop = out.scrollHeight;
  };

  EquationStudio.prototype.status = function (msg, isErr) {
    var s = this.mount.querySelector('#pg-eq-status');
    s.textContent = msg;
    s.classList.toggle('err', !!isErr);
  };

  /* ---------- routing: plot vs advanced tools ---------- */

  EquationStudio.prototype.submit = function (src) {
    clearTimeout(this._liveTimer);
    src = (src || '').trim();
    if (!src) { this.status('Type an expression first — e.g. sin(x) or x^2 - 3.', true); return; }
    if (!I) { this.status('Terminal module missing — cannot parse equations.', true); return; }

    var sts;
    try { sts = I.parseProgram(src); }
    catch (e) {
      this.status(e && e.terminal ? e.message : 'I could not read that — try something like sin(x) or x^2 - 3.', true);
      return;
    }

    /* assignments & commands → advanced tools (unchanged behaviour).
       The graph mirrors the CURRENT input, so it clears here. */
    var hasAssign = sts.some(function (s) { return s.type === 'assign'; });
    var hasCmd = sts.some(function (s) { return s.type === 'expr' && isCommandCall(s.expr); });
    if (hasAssign || hasCmd || sts.length !== 1) {
      this.lastPlot = null;
      this._remove3D();
      this.mount.querySelector('#pg-eq-plotwrap').hidden = true;
      this._echo(src);
      var r = this.terminal.execute(src);
      if (r.output) {
        var out = this.mount.querySelector('#pg-term-out');
        var d = document.createElement('div');
        d.className = 'pg-term-line' + (r.ok ? '' : ' pg-term-err');
        d.textContent = r.ok ? r.output : r.error;
        out.appendChild(d);
        out.scrollTop = out.scrollHeight;
      }
      this.status(hasAssign || sts.length !== 1
        ? 'Ran in the advanced console below.'
        : 'That is a scene command — see the advanced console below.');
      return;
    }

    var ast = sts[0].expr;
    var vars = {};
    collectVars(ast, vars);
    var names = Object.keys(vars);

    if (!names.length) {
      /* pure number (possibly with SI units) */
      try {
        var r2 = I.evalNode(ast, {});
        var n = (r2 && typeof r2 === 'object' && 'v' in r2) ? r2.v : r2;
        this.lastPlot = null;
        this._remove3D();
        this.mount.querySelector('#pg-eq-plotwrap').hidden = true;
        if (typeof n !== 'number' || isNaN(n)) {
          this.status('That does not produce a real number (e.g. log of a negative). Try something like sin(x) or 2+2.', true);
        } else {
          this.status('= ' + (U && U.fmt ? U.fmt(n, 4) : String(n)), false);
        }
      } catch (e) {
        this.status(e && e.terminal ? e.message : 'Could not evaluate that.', true);
      }
      return;
    }

    if (names.length > 1) {
      this.status('One variable at a time, please — "' + names.join('", "') + '" are all free. Use x for the input.', true);
      return;
    }

    this.plot(ast, names[0], src);
  };

  /* ---------- plotting ---------- */

  EquationStudio.prototype.plot = function (ast, varName, src) {
    var data = samplePlot(ast, varName);
    if (!data) {
      this.status('No visible numbers there — check the spelling, or try a range where the expression is real (e.g. sqrt(x) for x ≥ 0).', true);
      return;
    }
    this.lastPlot = {
      src: src, ast: ast, varName: varName,
      pts: data.pts, x0: data.x0, x1: data.x1, y0: data.y0, y1: data.y1
    };
    this.hoverX = null;
    this.mount.querySelector('#pg-eq-plotwrap').hidden = false;
    this._draw();
    this._build3D(ast, varName, data);
    this.status('Plotted  y = ' + src + '   for  ' + varName + ' ∈ [' + trim(data.x0) + ', ' + trim(data.x1) + ']' +
      ' — the curve is also on the bench in 3D.');
  };

  function trim(v) { return (Math.round(v * 100) / 100).toString(); }

  EquationStudio.prototype._plotBox = function () {
    var canvas = this.mount.querySelector('#pg-eq-plot');
    var wrap = canvas.parentElement;
    var cssW = Math.max(280, wrap.clientWidth || 600);
    var cssH = 250;
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      canvas.style.width = cssW + 'px';
      canvas.style.height = cssH + 'px';
    }
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { canvas: canvas, ctx: ctx, w: cssW, h: cssH };
  };

  EquationStudio.prototype._draw = function () {
    var p = this.lastPlot;
    if (!p) return;
    var box = this._plotBox();
    var ctx = box.ctx, w = box.w, h = box.h;
    var ML = 46, MR = 14, MT = 30, MB = 28;

    var INK = '#172747', CORAL = '#FF6B50', GRID = '#D9E0EC', AXIS = '#8FA0BC', TXT = '#4E5F7A';

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#FAF8F3';
    ctx.fillRect(0, 0, w, h);

    function sx(x) { return ML + (x - p.x0) / (p.x1 - p.x0) * (w - ML - MR); }
    function sy(y) { return h - MB - (y - p.y0) / (p.y1 - p.y0) * (h - MT - MB); }

    /* grid */
    ctx.strokeStyle = GRID;
    ctx.lineWidth = 1;
    var i, gx, gy;
    for (i = 0; i <= 8; i++) {
      gx = ML + i * (w - ML - MR) / 8;
      ctx.beginPath(); ctx.moveTo(gx, MT); ctx.lineTo(gx, h - MB); ctx.stroke();
    }
    for (i = 0; i <= 5; i++) {
      gy = MT + i * (h - MT - MB) / 5;
      ctx.beginPath(); ctx.moveTo(ML, gy); ctx.lineTo(w - MR, gy); ctx.stroke();
    }

    /* axes (if in range) */
    ctx.strokeStyle = AXIS;
    ctx.lineWidth = 1.4;
    if (p.y0 < 0 && p.y1 > 0) { ctx.beginPath(); ctx.moveTo(ML, sy(0)); ctx.lineTo(w - MR, sy(0)); ctx.stroke(); }
    if (p.x0 < 0 && p.x1 > 0) { ctx.beginPath(); ctx.moveTo(sx(0), MT); ctx.lineTo(sx(0), h - MB); ctx.stroke(); }

    /* tick labels */
    ctx.fillStyle = TXT;
    ctx.font = '10.5px "Segoe UI", system-ui, sans-serif';
    for (i = 0; i <= 8; i += 2) {
      var xv = p.x0 + i * (p.x1 - p.x0) / 8;
      ctx.fillText(trim(xv), sx(xv) - 8, h - MB + 15);
    }
    for (i = 0; i <= 5; i += 1) {
      var yv = p.y1 - i * (p.y1 - p.y0) / 5;
      ctx.fillText(trim(yv), 6, sy(yv) + 3);
    }

    /* title */
    ctx.fillStyle = INK;
    ctx.font = '600 12.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('y = ' + p.src, ML + 2, 18);

    /* curve — break on non-finite or far-out excursions (asymptote guard) */
    var span = p.y1 - p.y0;
    ctx.strokeStyle = CORAL;
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    var pen = false;
    for (i = 0; i < p.pts.length; i++) {
      var pt = p.pts[i];
      var ok = !isNaN(pt.y) && pt.y > p.y0 - span * 2 && pt.y < p.y1 + span * 2;
      if (ok) {
        var px = sx(pt.x), py = sy(pt.y);
        if (!pen) { ctx.moveTo(px, py); pen = true; }
        else ctx.lineTo(px, py);
      } else pen = false;
    }
    ctx.stroke();

    /* hover marker */
    if (this.hoverX != null && p.pts[this.hoverX] && !isNaN(p.pts[this.hoverX].y)) {
      var hp = p.pts[this.hoverX];
      var hx = sx(hp.x), hy = sy(hp.y);
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(hx, hy, 4.2, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
      var label = p.varName + ' = ' + trim(hp.x) + '   y = ' + trim(hp.y);
      var tw = ctx.measureText(label).width;
      var lx = Math.min(Math.max(hx - tw / 2 - 6, ML), w - MR - tw - 12);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.strokeStyle = AXIS;
      ctx.lineWidth = 1;
      roundRect(ctx, lx, MT + 2, tw + 12, 18, 6);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.fillText(label, lx + 6, MT + 15);
    }

    /* hover wiring (once) */
    if (!this._hoverWired) {
      this._hoverWired = true;
      var self = this;
      box.canvas.addEventListener('mousemove', function (ev) {
        if (!self.lastPlot) return;
        var rect = this.getBoundingClientRect();
        var mx = ev.clientX - rect.left;
        var t = (mx - ML) / (w - ML - MR);
        var idx = Math.round(t * (self.lastPlot.pts.length - 1));
        if (idx < 0 || idx >= self.lastPlot.pts.length) idx = null;
        if (idx !== self.hoverX) { self.hoverX = idx; self._draw(); }
      });
      box.canvas.addEventListener('mouseleave', function () {
        self.hoverX = null; self._draw();
      });
    }
  };

  function roundRect(ctx, x, y, w2, h2, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w2, y, x + w2, y + h2, r);
    ctx.arcTo(x + w2, y + h2, x, y + h2, r);
    ctx.arcTo(x, y + h2, x, y, r);
    ctx.arcTo(x, y, x + w2, y, r);
    ctx.closePath();
  }

  /* ---------- 3D curve on the bench ---------- */

  EquationStudio.prototype._build3D = function (ast, varName, data) {
    var THREE = window.THREE;
    if (!THREE || !this.engine || !this.engine.scene) return;
    this._remove3D();

    var NPTS = 240;
    var pts = [];
    for (var i = 0; i <= NPTS; i++) {
      var t = i / NPTS;
      var x = data.x0 + (data.x1 - data.x0) * t;
      var y = sample(ast, varName, x);
      if (isNaN(y)) continue;
      var yc = Math.max(data.y0, Math.min(data.y1, y));           /* clamp into window */
      var n = (yc - data.y0) / (data.y1 - data.y0);               /* 0..1 */
      pts.push(new THREE.Vector3(-0.9 + 1.8 * t, 0.035 + 0.46 * n, 0));
    }
    if (pts.length < 4) return;

    var group = new THREE.Group();
    group.userData.eqCurve = true;

    try {
      var curve = new THREE.CatmullRomCurve3(pts);
      var geo = new THREE.TubeGeometry(curve, Math.min(400, pts.length * 2), 0.011, 8, false);
      var mat = new THREE.MeshStandardMaterial({
        color: 0xFF6B50, emissive: 0xFF6B50, emissiveIntensity: 0.55,
        roughness: 0.35, metalness: 0.05
      });
      var tube = new THREE.Mesh(geo, mat);
      tube.userData.eqCurve = true;
      group.add(tube);
    } catch (e) {
      /* fall back to a polyline if the tube cannot be built */
      var line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: 0xFF6B50 })
      );
      line.userData.eqCurve = true;
      group.add(line);
    }

    /* x-axis reference line on the bench */
    var axisGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-0.97, 0.036, 0), new THREE.Vector3(0.97, 0.036, 0)
    ]);
    var axis = new THREE.Line(axisGeo, new THREE.LineBasicMaterial({ color: 0x172747 }));
    axis.userData.eqCurve = true;
    group.add(axis);

    /* never intercept selection raycasts — the curve is a visual, not a prop */
    group.traverse(function (o) { o.raycast = function () {}; });

    this.curveGroup = group;
    this.engine.scene.add(group);
  };

  EquationStudio.prototype._remove3D = function () {
    if (!this.curveGroup || !this.engine || !this.engine.scene) return;
    var g = this.curveGroup;
    g.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (Array.isArray(o.material)) o.material.forEach(function (m) { m.dispose(); });
        else o.material.dispose();
      }
    });
    this.engine.scene.remove(g);
    this.curveGroup = null;
  };

  P.EquationStudio = EquationStudio;
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
