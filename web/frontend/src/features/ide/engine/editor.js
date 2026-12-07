/* Nerdlyy Computer Science — lightweight Python code editor.
   A dependency-free editor built on a transparent <textarea> layered over a
   syntax-highlighted <pre> (the classic overlay technique) with a live line
   gutter. Features: Python highlighting, current-line highlight, caret
   reporting (Ln/Col for status bars), Tab↔indent, Enter auto-indent with
   colon-aware extra level, bracket/quote auto-close, Ctrl/Cmd+Enter to run,
   Ctrl/Cmd+S to save, adjustable font size, Undo (native textarea history),
   scroll sync, mobile-friendly.

   API:
     var ed = N.editor.create(textarea, { onRun, onChange, onSave, onCaret });
     ed.get() / ed.set(code) / ed.focus() / ed.refresh()
     ed.setFont(px)            → editor font size (persists via CSS var)
     ed.caret()                → { line, col }  (1-based)
     N.editor.fullscreen(el)   → toggle fullscreen on any element (API + fixed fallback) */
const __NERDLYY$editor = {};
(function (N) {
  'use strict';

  var KEYWORDS = [
    'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break',
    'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally',
    'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal',
    'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield',
    'match', 'case'
  ];
  var BUILTINS = [
    'abs', 'all', 'any', 'bin', 'bool', 'chr', 'dict', 'dir', 'divmod', 'enumerate',
    'eval', 'filter', 'float', 'format', 'frozenset', 'getattr', 'hasattr', 'hash',
    'hex', 'id', 'input', 'int', 'isinstance', 'issubclass', 'iter', 'len', 'list',
    'map', 'max', 'min', 'next', 'object', 'oct', 'open', 'ord', 'pow', 'print',
    'range', 'repr', 'reversed', 'round', 'set', 'setattr', 'slice', 'sorted', 'str',
    'sum', 'super', 'tuple', 'type', 'vars', 'zip',
    'Exception', 'ValueError', 'TypeError', 'KeyError', 'IndexError', 'ZeroDivisionError',
    'StopIteration', 'ArithmeticError', 'RuntimeError', 'NameError', 'AttributeError',
    'FileNotFoundError', 'EOFError', 'OSError'
  ];
  var KW_RE = '(' + KEYWORDS.join('|') + ')';
  var BI_RE = '(' + BUILTINS.join('|') + ')';

  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* Tokenizer good enough for teaching code: comments, strings (incl. triple
     and f-strings), numbers, keywords, builtins, decorators, def/class names.
     Brackets are rainbow-coloured by nesting depth (3 rotating colours), only
     OUTSIDE strings and comments — the sequential tokenizer makes that free. */
  var BR_OPENERS = { '(': ')', '[': ']', '{': '}' };
  var BR_CLOSERS = { ')': '(', ']': '[', '}': '{' };

  function highlight(src) {
    var out = '';
    var i = 0;
    var n = src.length;
    var strRe = /^(?:[rbfu]{0,2}("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|(?:\\.|[^'\\\n])*'))/i;
    var wordRe = /^[A-Za-z_][A-Za-z0-9_]*/;
    var numRe = /^(?:0[xXbBoO][0-9a-fA-F_]+|\d[\d_]*(?:\.\d*)?(?:[eE][+-]?\d+)?j?|\.\d[\d_]*(?:[eE][+-]?\d+)?j?)/;
    var commentRe = /^#.*/;
    var decoRe = /^@[A-Za-z_][A-Za-z0-9_.]*/;
    var brStack = [];
    while (i < n) {
      var rest = src.slice(i);
      var m;
      if ((m = commentRe.exec(rest))) { out += '<span class="tok-com">' + esc(m[0]) + '</span>'; i += m[0].length; continue; }
      if ((m = strRe.exec(rest))) { out += '<span class="tok-str">' + esc(m[0]) + '</span>'; i += m[0].length; continue; }
      if (src[i] === '@' && (m = decoRe.exec(rest))) { out += '<span class="tok-deco">' + esc(m[0]) + '</span>'; i += m[0].length; continue; }
      if ((m = numRe.exec(rest))) { out += '<span class="tok-num">' + esc(m[0]) + '</span>'; i += m[0].length; continue; }
      if ((m = wordRe.exec(rest))) {
        var w = m[0];
        var cls = null;
        if (KEYWORDS.indexOf(w) >= 0) cls = 'tok-kw';
        else if (BUILTINS.indexOf(w) >= 0) cls = 'tok-bi';
        else if ((src.slice(i + w.length).match(/^\s*\(/)) && (i === 0 || !/[\w.]/.test(src[i - 1] || '')) &&
                 (/^\s*(?:def|class)\s+[A-Za-z0-9_]+\s*$/.test(src.slice(0, i).split('\n').pop() || '')) === false) {
          /* function-call shape: name followed by '(' and not an attribute */ cls = 'tok-fn';
        }
        out += cls ? '<span class="' + cls + '">' + esc(w) + '</span>' : esc(w);
        i += w.length;
        continue;
      }
      var ch = src[i];
      if (BR_OPENERS[ch]) {
        var openDepth = Math.min(brStack.length, 2);
        brStack.push(ch);
        out += '<span class="tok-br tok-br' + openDepth + '">' + ch + '</span>';
        i++;
        continue;
      }
      if (BR_CLOSERS[ch]) {
        /* only pop when it actually matches the innermost open bracket — a
           stray closer keeps the stack intact so later colours stay sane */
        if (brStack.length && brStack[brStack.length - 1] === BR_CLOSERS[ch]) brStack.pop();
        var closeDepth = Math.min(brStack.length, 2);
        out += '<span class="tok-br tok-br' + closeDepth + '">' + ch + '</span>';
        i++;
        continue;
      }
      out += esc(ch);
      i++;
    }
    return out;
  }

  /* ---------- pure helpers (exported for the test suite) ---------- */

  /* One linear pass over the source that maps every balanced bracket to its
     partner (string/comment/triple-quote aware). Powers the live
     matching-bracket highlight; O(n) and cached per value by the editor. */
  function scanBrackets(src) {
    var match = Object.create(null);
    var stack = [];
    var i = 0, n = src.length;
    var q = null, triple = null;
    while (i < n) {
      var c = src.charAt(i);
      if (triple) {
        if (src.substr(i, 3) === triple) { triple = null; i += 3; }
        else if (c === '\\') i += 2;
        else i++;
        continue;
      }
      if (q) {
        if (c === '\\') { i += 2; continue; }
        if (c === q) q = null;
        i++;
        continue;
      }
      if (c === '#') { while (i < n && src.charAt(i) !== '\n') i++; continue; }
      var three = src.substr(i, 3);
      if (three === '"""' || three === "'''") { triple = three; i += 3; continue; }
      if (c === '"' || c === "'") { q = c; i++; continue; }
      if (BR_OPENERS[c]) { stack.push(i); i++; continue; }
      if (BR_CLOSERS[c]) {
        /* pop only when it matches the nearest opener — a stray closer keeps
           the stack intact so the colours/positions stay sane */
        if (stack.length && src.charAt(stack[stack.length - 1]) === BR_CLOSERS[c]) {
          var o = stack.pop();
          match[o] = i; match[i] = o;
        }
        i++;
        continue;
      }
      i++;
    }
    return match;
  }

  function buildRange(from, to) {
    var out = [];
    for (var i = from; i < to; i++) out.push(i);
    return out;
  }

  /* VS Code-flavoured fuzzy match: prefix > word-boundary > subsequence;
     gaps and word length break ties. Returns { score, pos } (pos = matched
     character indices for the bold highlight) or null when no match. */
  function fuzzyScore(query, word) {
    if (!query) return { score: 1, pos: [] };
    var q = String(query).toLowerCase(), w = String(word).toLowerCase();
    if (q === w) return { score: 1300, pos: buildRange(0, q.length) };
    var at = w.indexOf(q);
    if (at === 0) return { score: 1100 - w.length, pos: buildRange(0, q.length) };
    var pos = [], wi = 0, gaps = 0;
    for (var qi = 0; qi < q.length; qi++) {
      var f = w.indexOf(q.charAt(qi), wi);
      if (f < 0) return null;
      if (f > wi) gaps += f - wi;
      pos.push(f);
      wi = f + 1;
    }
    var score = 620 - gaps * 9 - w.length;
    if (pos[0] === 0) score += 140;
    else if (/[_A-Z0-9]/.test(word.charAt(pos[0] - 1))) score += 100;
    return { score: score, pos: pos };
  }

  /* ---------- one-click formatter (PEP8-flavoured) ----------
     Uses CPython's own INDENT/DEDENT model: the ORIGINAL indentation of each
     line decides which open block it belongs to, and every level is then
     normalised to 4-space multiples. Bracket continuation lines align to the
     line that opened them. Trailing whitespace is stripped, runs of 3+ blank
     lines collapse to one. It NEVER reorders, merges or rewrites statements,
     and it BAILS (ok:false) on unbalanced brackets, unterminated quotes or
     runaway nesting — student code can never be mangled by a bad click. */
  var FMT_OPEN = BR_OPENERS;
  var FMT_CLOSE = BR_CLOSERS;

  function formatCode(src) {
    if (typeof src !== 'string' || !src.trim()) return { ok: false, reason: 'empty' };
    var lines = src.replace(/\r\n?/g, '\n').split('\n');
    var out = [];
    var brackets = [];           /* open brackets: { ch, base } — base = final indent of the opener line */
    var blocks = [{ orig: 0 }];  /* open block levels: the ORIGINAL indent that opened each */
    var pending = false;         /* a ':' line is waiting for its first body line */
    var inTriple = null;
    var blanks = 0;

    for (var li = 0; li < lines.length; li++) {
      var raw = lines[li].replace(/[ \t]+$/, '');
      if (inTriple) {
        out.push(lines[li]);                       /* string content — verbatim */
        if (lines[li].indexOf(inTriple) >= 0) inTriple = null;
        continue;
      }
      if (!raw.trim()) {
        blanks++;
        if (blanks <= 1) out.push(raw);            /* collapse runs of 2+ blanks to one */
        continue;
      }
      blanks = 0;

      /* original leading indent (tabs expand to 4-space stops, like Python) */
      var lead = (raw.match(/^[ \t]*/) || [''])[0];
      var orig = 0;
      for (var ti = 0; ti < lead.length; ti++) orig = lead.charAt(ti) === '\t' ? orig + (4 - (orig % 4)) : orig + 1;
      /* brackets open BEFORE this line make it a true continuation line —
         captured BEFORE the scan (the scan itself pushes and pops) */
      var depthAtStart = brackets.length;
      var topAtStart = depthAtStart > 0 ? brackets[depthAtStart - 1] : null;
      var firstCh = raw.trim().charAt(0);
      var isComment = firstCh === '#';

      /* desired indent — computed BEFORE the scan, from the pre-line state */
      var desired;
      if (depthAtStart > 0) {
        /* bracket continuation — align to the opener line, one level deeper;
           a line starting with a closer aligns to the line that opened the
           bracket it actually closes */
        if (FMT_CLOSE[firstCh]) {
          var mi = -1;
          for (var mi2 = depthAtStart - 1; mi2 >= 0; mi2--) {
            if (brackets[mi2].ch === FMT_CLOSE[firstCh]) { mi = mi2; break; }
          }
          desired = mi >= 0 ? brackets[mi].base : topAtStart.base;
        } else {
          desired = topAtStart.base + 4;
        }
      } else if (isComment) {
        /* comments never mutate the block stack — peek only (like CPython);
           while a ':' line is still waiting for its body, park the comment at
           the level that body will occupy */
        if (pending) {
          desired = 4 * blocks.length;
        } else {
          var visible = 0;
          for (var bi = 0; bi < blocks.length; bi++) if (blocks[bi].orig <= orig) visible++;
          desired = 4 * Math.max(0, visible - 1);
        }
      } else {
        if (pending) {
          /* the first body line of a ':' block can never dedent below its
             parent — skip the pop loop so chained flat colons stay valid */
          blocks.push({ orig: Math.max(orig, blocks[blocks.length - 1].orig + 1) });
          pending = false;
        } else {
          while (blocks.length > 1 && blocks[blocks.length - 1].orig > orig) blocks.pop();
        }
        if (blocks.length - 1 > 24) return { ok: false, reason: 'nesting' };
        desired = 4 * (blocks.length - 1);
      }
      if (desired > 120) return { ok: false, reason: 'nesting' };

      /* scan the line: comments, strings, triple-quotes, brackets */
      var code = '';
      var q = null;
      var mismatch = false;
      for (var ci = 0; ci < raw.length; ci++) {
        var c = raw.charAt(ci);
        if (inTriple) {
          var tri3 = raw.substr(ci, 3);
          if (tri3 === inTriple) { inTriple = null; code += tri3; ci += 2; }
          else code += c;
          continue;
        }
        if (q) {
          code += c;
          if (c === '\\') { code += raw.charAt(ci + 1) || ''; ci++; }
          else if (c === q) q = null;
          continue;
        }
        var three = raw.substr(ci, 3);
        if (three === '"""' || three === "'''") { inTriple = three; code += three; ci += 2; continue; }
        if (c === '#') break;                      /* comment — the rest is ignored */
        if (c === '"' || c === "'") { q = c; code += c; continue; }
        if (FMT_OPEN[c]) { brackets.push({ ch: c, base: -1 }); continue; }
        if (FMT_CLOSE[c]) {
          if (!brackets.length || brackets[brackets.length - 1].ch !== FMT_CLOSE[c]) { mismatch = true; break; }
          brackets.pop();
          continue;
        }
        code += c;
      }
      if (mismatch) return { ok: false, reason: 'brackets' };
      if (q) return { ok: false, reason: 'quotes' };
      var trimmedCode = code.trim();

      /* remember the base indent for bracket lines opened on THIS line */
      for (var ri = depthAtStart; ri < brackets.length; ri++) brackets[ri].base = desired;

      out.push(desired ? new Array(desired + 1).join(' ') + raw.replace(/^[ \t]+/, '') : raw.replace(/^[ \t]+/, ''));
      if (!isComment && brackets.length === 0 && !inTriple && /:\s*$/.test(trimmedCode)) pending = true;
    }
    if (brackets.length) return { ok: false, reason: 'brackets' };
    if (inTriple) return { ok: false, reason: 'quotes' };

    var result = out.join('\n');
    while (result.length && result.charAt(result.length - 1) === '\n') result = result.slice(0, -1);
    result += '\n';
    return { ok: true, code: result, changed: result !== src };
  }

  /* ---------- fullscreen helper (used by the playground + challenge IDE) ---------- */
  function toggleFullscreen(el) {
    if (!el) return false;
    var fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (!fsEl && !el.classList.contains('ny-fs')) {
      var req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) {
        try {
          var p = req.call(el);
          if (p && p.catch) p.catch(function () { fallbackFs(el, true); });
        } catch (e) { fallbackFs(el, true); }
      } else fallbackFs(el, true);
      return true;
    }
    if (fsEl) {
      var exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) { try { exit.call(document); } catch (e) { /* ignore */ } }
      fallbackFs(el, false);
      return false;
    }
    fallbackFs(el, false);
    return false;
  }
  function fallbackFs(el, on) {
    el.classList.toggle('ny-fs', on);
    document.body.classList.toggle('ny-fs-lock', on);
    el.dispatchEvent(new CustomEvent('nyfschange', { detail: { fullscreen: on }, bubbles: true }));
  }
  document.addEventListener('fullscreenchange', function () {
    /* keep the fallback class in sync when the native API exits via Esc */
    var open = !!(document.fullscreenElement || document.webkitFullscreenElement);
    document.querySelectorAll('.ny-fs').forEach(function (el) {
      if (!open) { el.classList.remove('ny-fs'); el.dispatchEvent(new CustomEvent('nyfschange', { detail: { fullscreen: false }, bubbles: true })); }
    });
    document.body.classList.toggle('ny-fs-lock', open);
  });

  function create(textarea, opts) {
    opts = opts || {};
    var ta = textarea;
    ta.classList.add('cse-text');
    ta.setAttribute('spellcheck', 'false');
    ta.setAttribute('autocapitalize', 'off');
    ta.setAttribute('autocomplete', 'off');
    ta.setAttribute('autocorrect', 'off');

    var wrap = document.createElement('div');
    wrap.className = 'cse-wrap';
    var gutter = document.createElement('div');
    gutter.className = 'cse-gutter';
    var stack = document.createElement('div');
    stack.className = 'cse-stack';
    var active = document.createElement('div');
    active.className = 'cse-active';
    active.setAttribute('aria-hidden', 'true');
    var pre = document.createElement('pre');
    pre.className = 'cse-pre';
    pre.setAttribute('aria-hidden', 'true');
    var code = document.createElement('code');
    pre.appendChild(code);
    ta.parentNode.insertBefore(wrap, ta);
    stack.appendChild(active);
    stack.appendChild(pre);
    stack.appendChild(ta);
    wrap.appendChild(gutter);
    wrap.appendChild(stack);

    /* Word-only IntelliSense: suggestions replace only the identifier under
       the caret. No inline/full-line or AI completion is inserted. */
    var suggestBox = document.createElement('div');
    suggestBox.className = 'cse-suggest';
    suggestBox.setAttribute('role', 'listbox');
    suggestBox.setAttribute('aria-label', 'Python word suggestions');
    suggestBox.hidden = true;
    stack.appendChild(suggestBox);
    var suggestItems = [];
    var suggestMeta = [];
    var suggestIndex = 0;
    var lastQuery = null;
    var MODULES = ('abc argparse array ast asyncio base64 bisect calendar cmath collections contextlib copy csv dataclasses datetime decimal difflib enum fractions functools hashlib heapq inspect itertools json logging math operator pathlib pickle pprint random re statistics string subprocess sys textwrap threading time tkinter typing unittest urllib uuid warnings zipfile numpy pandas matplotlib scipy sympy requests PIL seaborn sklearn').split(' ');
    var COMMON_WORDS = ('self cls args kwargs result results value values item items data df ax fig x y i j k n total count name names message error file path').split(' ');
    /* One-line signature hints for the most-used builtins — shown in the
       popup footer for the highlighted suggestion (VS Code detail line). */
    var DOCS = {
      print: 'print(value, …, sep=" ", end="\\n")',
      range: 'range(stop) · range(start, stop[, step])',
      len: 'len(obj) → int',
      input: 'input([prompt]) → str',
      int: 'int(x, base=10)', str: 'str(object)', float: 'float(x)',
      bool: 'bool(x)', list: 'list(iterable)', dict: 'dict(mapping, **kw)',
      set: 'set(iterable)', tuple: 'tuple(iterable)',
      sum: 'sum(iterable[, start])', min: 'min(iterable | a, b, …)',
      max: 'max(iterable | a, b, …)', abs: 'abs(n)',
      round: 'round(n[, ndigits])',
      sorted: 'sorted(iterable, key=None, reverse=False)',
      sort: 'list.sort(key=None, reverse=False)',
      enumerate: 'enumerate(iterable, start=0)',
      zip: 'zip(*iterables)', type: 'type(obj)',
      isinstance: 'isinstance(obj, cls)',
      open: 'open(file, mode="r")', reversed: 'reversed(seq)',
      any: 'any(iterable)', all: 'all(iterable)',
      append: 'list.append(item)', join: 'str.join(iterable)',
      split: 'str.split(sep=None, maxsplit=-1)',
      lower: 'str.lower()', upper: 'str.upper()',
      strip: 'str.strip(chars)', keys: 'dict.keys()', values: 'dict.values()'
    };
    /* Fuzzy-ranked suggestions for the word under the caret: prefix matches
       first, then word-boundary matches, then in-order subsequences. */
    function suggestionsFor(prefix) {
      var words = KEYWORDS.concat(BUILTINS, MODULES, COMMON_WORDS);
      var ids = (ta.value.match(/[A-Za-z_][A-Za-z0-9_]*/g) || []);
      words = words.concat(ids);
      var seen = Object.create(null), out = [];
      for (var i = 0; i < words.length; i++) {
        var w = words[i];
        if (!w || w === prefix || seen[w]) continue;
        seen[w] = true;
        var fm = fuzzyScore(prefix, w);
        if (!fm) continue;
        out.push({
          word: w,
          score: fm.score,
          pos: fm.pos,
          kind: KEYWORDS.indexOf(w) >= 0 ? 'keyword' : BUILTINS.indexOf(w) >= 0 ? 'builtin' : MODULES.indexOf(w) >= 0 ? 'module' : 'word'
        });
      }
      out.sort(function (a, b) {
        return b.score - a.score || a.word.length - b.word.length || a.word.localeCompare(b.word);
      });
      return out.slice(0, 10);
    }
    function detailFor(item) {
      if (!item) return '';
      if (item.kind === 'keyword') return 'Python keyword';
      if (item.kind === 'module') return 'module — import to use';
      if (DOCS[item.word]) return DOCS[item.word];
      if (item.kind === 'builtin') return 'built-in function';
      return 'from your code';
    }
    function wordRange() {
      var pos = ta.selectionStart, v = ta.value;
      if (ta.selectionEnd !== pos) return null;
      var left = v.slice(0, pos), m = /[A-Za-z_][A-Za-z0-9_]*$/.exec(left);
      if (!m || m[0].length < 2) return null;
      var lineStart = left.lastIndexOf('\n') + 1;
      var linePrefix = left.slice(lineStart);
      if (linePrefix.indexOf('#') >= 0) return null;
      var quoteCount = (linePrefix.replace(/\\./g, '').match(/["']/g) || []).length;
      if (quoteCount % 2) return null;
      return { start: pos - m[0].length, end: pos, word: m[0], line: left.slice(0, lineStart).split('\n').length, col: pos - lineStart };
    }
    function hideSuggestions() { suggestBox.hidden = true; suggestItems = []; suggestMeta = []; lastQuery = null; }
    function selectSuggestion(index) {
      if (!suggestItems.length) return;
      suggestIndex = (index + suggestItems.length) % suggestItems.length;
      Array.prototype.forEach.call(suggestBox.children, function (el, i) {
        if (!el.classList || !el.classList.contains('cse-suggest-item')) return;
        el.classList.toggle('active', i === suggestIndex);
        el.setAttribute('aria-selected', i === suggestIndex ? 'true' : 'false');
      });
      var activeItem = suggestBox.children[suggestIndex];
      if (activeItem && activeItem.scrollIntoView) activeItem.scrollIntoView({ block: 'nearest' });
      paintDocFooter();
    }
    function paintDocFooter() {
      var doc = suggestBox.querySelector('.cse-suggest-doc');
      if (!doc) return;
      var m = suggestMeta[suggestIndex] || null;
      doc.textContent = '';
      if (m) {
        var d1 = document.createElement('span');
        d1.className = 'cse-suggest-doc-sig';
        d1.textContent = detailFor(m);
        var d2 = document.createElement('span');
        d2.className = 'cse-suggest-doc-keys';
        d2.textContent = '\u2191\u2193 pick · Tab / Enter accept';
        doc.appendChild(d1); doc.appendChild(d2);
      }
    }
    function acceptSuggestion(value) {
      var range = wordRange();
      var choice = value || (suggestMeta[suggestIndex] ? suggestMeta[suggestIndex].word : null);
      if (!range || !choice) { hideSuggestions(); return false; }
      ta.setRangeText(choice, range.start, range.end, 'end');
      hideSuggestions(); render();
      if (opts.onChange) try { opts.onChange(ta.value); } catch (e) { /* ignore */ }
      if (opts.onCaret) try { opts.onCaret(caretPos()); } catch (e) { /* ignore */ }
      ta.focus();
      return true;
    }
    /* Real glyph metrics of the editor text layer — shared by the suggest
       popup, the matching-bracket highlight and the active block guides. */
    var metricCache = null;
    function textMetrics() {
      var cs = getComputedStyle(ta);
      var fs = parseFloat(cs.fontSize) || 14;
      var lh = parseFloat(cs.lineHeight) || fs * 1.55;
      var key = cs.font + '|' + cs.paddingLeft + '|' + cs.paddingTop;
      if (metricCache && metricCache.key === key) return metricCache.m;
      var canvas = document.createElement('canvas');
      var ctx = canvas.getContext && canvas.getContext('2d');
      if (ctx) ctx.font = cs.font;
      var m = {
        fs: fs, lineH: lh,
        charW: ctx ? ctx.measureText('M').width : fs * .61,
        padL: parseFloat(cs.paddingLeft) || 0,
        padT: parseFloat(cs.paddingTop) || 0
      };
      metricCache = { key: key, m: m };
      return m;
    }
    /* Place the dropdown under the caret (canvas-measured, exact at every
       font size) — then measure the popup and flip it ABOVE the caret or
       clamp it inside the editor when it would overflow. */
    function positionSuggestBox(range) {
      var m = textMetrics();
      var left = Math.max(4, m.padL + (range.col * m.charW) - ta.scrollLeft);
      var top = Math.max(4, m.padT + ((range.line - 1) * m.lineH) - ta.scrollTop + m.lineH);
      var host = stack.getBoundingClientRect();
      suggestBox.style.left = left + 'px';
      suggestBox.style.top = top + 'px';
      var bw = suggestBox.offsetWidth, bh = suggestBox.offsetHeight;
      if (bw && left + bw > host.width - 6) suggestBox.style.left = Math.max(4, host.width - bw - 6) + 'px';
      if (bh && top + bh > host.height - 6) {
        var flipped = top - bh - m.lineH - 2;
        suggestBox.style.top = Math.max(4, flipped) + 'px';
      }
    }
    /* mode 'typing' (input events) may open the list; mode 'move' (clicks,
       arrow keys, selection changes) only re-anchors an already-open list —
       the box must never pop open just because the caret travelled. */
    function updateSuggestions(mode) {
      if (document.activeElement !== ta) { hideSuggestions(); return; }
      var range = wordRange();
      if (!range) { hideSuggestions(); return; }
      var open = !suggestBox.hidden;
      if (mode !== 'typing' && !open) return;          /* navigation never opens */
      if (open && range.word === lastQuery && suggestItems.length) {
        positionSuggestBox(range);                     /* same word — keep the list AND the selection */
        return;
      }
      var found = suggestionsFor(range.word);
      if (!found.length) { hideSuggestions(); return; }
      lastQuery = range.word;
      suggestItems = found.map(function (f) { return f.word; });
      suggestMeta = found; suggestIndex = 0;
      suggestBox.innerHTML = '';
      found.forEach(function (item, i) {
        var word = item.word;
        var itemEl = document.createElement('button');
        itemEl.type = 'button'; itemEl.className = 'cse-suggest-item' + (i === 0 ? ' active' : '');
        itemEl.setAttribute('role', 'option'); itemEl.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
        var badge = document.createElement('span');
        badge.className = 'cse-suggest-kind cse-kind-' + item.kind;
        badge.textContent = item.kind === 'keyword' ? 'K' : item.kind === 'builtin' ? 'ƒ' : item.kind === 'module' ? 'M' : '•';
        var label = document.createElement('span'); label.className = 'cse-suggest-label';
        /* bold the fuzzy-matched characters, VS Code style */
        var bold = Object.create(null);
        (item.pos || []).forEach(function (p) { bold[p] = true; });
        var html = '';
        for (var ci = 0; ci < word.length; ci++) {
          html += bold[ci] ? '<b>' + esc(word.charAt(ci)) + '</b>' : esc(word.charAt(ci));
        }
        label.innerHTML = html;
        var detail = document.createElement('span');
        detail.className = 'cse-suggest-detail';
        detail.textContent = DOCS[word] ? DOCS[word] : (item.kind === 'keyword' ? 'keyword' : item.kind === 'module' ? 'module' : item.kind === 'builtin' ? 'builtin' : '');
        itemEl.title = item.kind === 'keyword' ? 'Python keyword' : item.kind === 'builtin' ? 'Built-in function' : item.kind === 'module' ? 'Module' : 'Word from your code';
        itemEl.appendChild(badge); itemEl.appendChild(label);
        if (detail.textContent) itemEl.appendChild(detail);
        itemEl.addEventListener('pointerdown', function (ev) { ev.preventDefault(); });
        itemEl.addEventListener('mouseenter', function () { selectSuggestion(i); });
        itemEl.addEventListener('click', function () { acceptSuggestion(word); });
        suggestBox.appendChild(itemEl);
      });
      var docFoot = document.createElement('div');
      docFoot.className = 'cse-suggest-doc';
      suggestBox.appendChild(docFoot);
      suggestBox.hidden = false;
      positionSuggestBox(range);   /* measure AFTER the popup is filled + visible */
      paintDocFooter();
    }

    var MAX_HL = 60000;
    var lineH = 0;

    function measure() {
      var cs = getComputedStyle(ta);
      var fs = parseFloat(cs.fontSize) || 14;
      lineH = parseFloat(cs.lineHeight) || fs * 1.55;
      active.style.height = lineH + 'px';
      syncScroll();
    }

    function caretPos() {
      var pos = ta.selectionStart;
      var v = ta.value;
      var before = v.slice(0, pos);
      var line = before.split('\n').length;
      var col = pos - (before.lastIndexOf('\n') + 1) + 1;
      return { line: line, col: col, index: pos };
    }

    function updateActive() {
      var c = caretPos();
      var top = (parseFloat(getComputedStyle(ta).paddingTop) || 0) + (c.line - 1) * lineH - ta.scrollTop;
      active.style.transform = 'translateY(' + top + 'px)';
      var focused = document.activeElement === ta;
      active.style.opacity = focused ? '1' : '0';
      return c;
    }

    function render() {
      var v = ta.value;
      code.innerHTML = v.length <= MAX_HL ? (highlight(v) + '\n') : esc(v);
      var lines = v.split('\n').length;
      var nums = '';
      for (var i = 1; i <= lines; i++) nums += i + '\n';
      gutter.textContent = nums;
      syncScroll();
    }

    function syncScroll() {
      pre.scrollTop = ta.scrollTop;
      pre.scrollLeft = ta.scrollLeft;
      gutter.scrollTop = ta.scrollTop;
      updateActive();
      updateDecorations();
    }
    /* Layer-drift guard: at fractional zoom levels (110–150%) a few browsers
       scroll the textarea without firing `scroll` immediately, which used to
       desync the highlight overlay/gutter from the caret layer and clip the
       first code line. Re-syncing a few extra frames after any change makes
       the three layers converge no matter what. */
    function syncSoon(frames) {
      var n = frames || 2;
      for (var i = 0; i < n; i++) window.requestAnimationFrame(syncScroll);
    }
    var onWindowResize = function () { syncScroll(); syncSoon(2); };
    window.addEventListener('resize', onWindowResize);

    /* ---------- live decorations (v6) ----------
       • matching-bracket highlight — the bracket beside the caret and its
         partner glow (catches a missing ) instantly)
       • active block guides — the static 4ch dashed guides get a stronger,
         block-scoped line for every indent level the caret sits inside
       Both layers are absolutely positioned like the suggest popup, hidden
       under soft word wrap (column math does not hold there), and cheap:
       the bracket scan is cached per value. */
    var decor = { guides: null, brA: null, brB: null, scanSrc: null, scanMap: null };
    function ensureDecorLayers() {
      if (decor.guides) return;
      decor.guides = document.createElement('div');
      decor.guides.className = 'cse-guides';
      decor.guides.setAttribute('aria-hidden', 'true');
      decor.brA = document.createElement('div');
      decor.brA.className = 'cse-bracket-hl';
      decor.brB = document.createElement('div');
      decor.brB.className = 'cse-bracket-hl';
      decor.guides.appendChild(decor.brA);
      decor.guides.appendChild(decor.brB);
      stack.insertBefore(decor.guides, pre);   /* behind the highlight layer */
    }
    function bracketScanMap() {
      if (decor.scanSrc !== ta.value) {
        decor.scanSrc = ta.value;
        decor.scanMap = ta.value.length <= 120000 ? scanBrackets(ta.value) : null;
      }
      return decor.scanMap;
    }
    function placeDecorBox(box, idx, m) {
      var before = ta.value.slice(0, idx);
      var line = before.split('\n').length - 1;             /* 0-based */
      var col = idx - (before.lastIndexOf('\n') + 1);       /* 0-based */
      box.style.left = (m.padL + col * m.charW - ta.scrollLeft) + 'px';
      box.style.top = (m.padT + line * m.lineH - ta.scrollTop) + 'px';
      box.style.width = Math.ceil(m.charW) + 'px';
      box.style.height = m.lineH + 'px';
      box.style.display = 'block';
    }
    function updateBracketHl() {
      ensureDecorLayers();
      var m = textMetrics();
      var show = document.activeElement === ta && ta.selectionStart === ta.selectionEnd &&
                 !wrap.classList.contains('word-wrap');
      var v = ta.value, pos = ta.selectionStart;
      var a = -1;
      if (show) {
        if (BR_OPENERS[v.charAt(pos)] || BR_CLOSERS[v.charAt(pos)]) a = pos;
        else if (BR_OPENERS[v.charAt(pos - 1)] || BR_CLOSERS[v.charAt(pos - 1)]) a = pos - 1;
      }
      if (a < 0) { decor.brA.style.display = 'none'; decor.brB.style.display = 'none'; return; }
      var map = bracketScanMap();
      var b = map ? map[a] : -1;
      if (typeof b !== 'number' || b < 0) { decor.brA.style.display = 'none'; decor.brB.style.display = 'none'; return; }
      placeDecorBox(decor.brA, a, m);
      placeDecorBox(decor.brB, b, m);
    }
    function updateGuides() {
      ensureDecorLayers();
      var wrapOn = wrap.classList.contains('word-wrap');
      while (decor.guides.childNodes.length > 2) decor.guides.removeChild(decor.guides.lastChild);
      if (wrapOn || document.activeElement !== ta || !ta.value) return;
      var v = ta.value;
      var lines = v.split('\n');
      var cl = v.slice(0, ta.selectionStart).split('\n').length - 1;
      var curLine = lines[cl] || '';
      var curIndent = (curLine.match(/^ */) || [''])[0].length;
      if (curIndent < 4) return;
      var m = textMetrics();
      var made = 0;
      for (var L = 4; L <= curIndent && made < 40; L += 4) {
        /* the opener of this level: nearest non-blank line above with indent <= L */
        var start = -1;
        for (var up = cl; up >= 0; up--) {
          var ln = lines[up];
          if (!ln.trim()) continue;
          var ind = (ln.match(/^ */) || [''])[0].length;
          if (ind <= L) { if (ind === L) start = up; break; }
        }
        if (start < 0) continue;
        /* the block ends at the first non-blank line below the caret that dedents to <= L */
        var end = lines.length;
        for (var dn = cl + 1; dn < lines.length; dn++) {
          var ln2 = lines[dn];
          if (!ln2.trim()) continue;
          if ((ln2.match(/^ */) || [''])[0].length <= L) { end = dn; break; }
        }
        if (end - start < 2) continue;
        var g = document.createElement('div');
        g.className = 'cse-guide-line' + (L === curIndent ? ' cse-guide-on' : '');
        g.style.left = (m.padL + L * m.charW - ta.scrollLeft) + 'px';
        g.style.top = (m.padT + start * m.lineH - ta.scrollTop) + 'px';
        g.style.height = ((end - start) * m.lineH) + 'px';
        decor.guides.appendChild(g);
        made++;
      }
    }
    function updateDecorations() {
      try { updateBracketHl(); updateGuides(); } catch (e) { /* decorations must never break typing */ }
    }

    function caretLineInfo() {
      var pos = ta.selectionStart;
      var v = ta.value;
      var lineStart = v.lastIndexOf('\n', pos - 1) + 1;
      var line = v.slice(lineStart, pos);
      return { lineStart: lineStart, indent: (line.match(/^ */) || [''])[0], line: line, atLineEnd: pos === lineStart + line.length };
    }

    function fireCaret() {
      var c = updateActive();
      updateDecorations();
      if (opts.onCaret) { try { opts.onCaret(c); } catch (e) { /* ignore */ }
      }
    }

    /* undo snapshot kept only for programmatic whole-value edits (Format,
       Replace All) — the first manual keystroke drops it so native undo
       stays the default behaviour for normal typing. */
    var formatUndo = null;

    /* ---------- Find & Replace (Ctrl+F / Ctrl+H, VS Code style) ---------- */
    var findBar = document.createElement('div');
    findBar.className = 'cse-findbar';
    findBar.hidden = true;
    findBar.innerHTML =
      '<div class="cse-find-row">' +
        '<button type="button" class="cse-find-toggle" data-toggle title="Toggle replace (Ctrl+H)" aria-label="Toggle replace">⌄</button>' +
        '<input type="text" class="cse-find-input" data-find placeholder="Find" spellcheck="false" autocomplete="off" aria-label="Find in code">' +
        '<span class="cse-find-count" data-count>0 results</span>' +
        '<button type="button" class="cse-find-btn" data-prev title="Previous match (Shift+Enter)" aria-label="Previous match">↑</button>' +
        '<button type="button" class="cse-find-btn" data-next title="Next match (Enter)" aria-label="Next match">↓</button>' +
        '<button type="button" class="cse-find-btn cse-find-case" data-case title="Match case" aria-label="Match case">Aa</button>' +
        '<button type="button" class="cse-find-btn" data-close title="Close (Esc)" aria-label="Close find">✕</button>' +
      '</div>' +
      '<div class="cse-find-replace" data-reprow hidden>' +
        '<input type="text" class="cse-find-input" data-replace placeholder="Replace" spellcheck="false" autocomplete="off" aria-label="Replace with">' +
        '<button type="button" class="cse-find-btn cse-find-wide" data-rep1>Replace</button>' +
        '<button type="button" class="cse-find-btn cse-find-wide" data-repall>All</button>' +
      '</div>';
    stack.appendChild(findBar);
    var findInput = findBar.querySelector('[data-find]');
    var repInput = findBar.querySelector('[data-replace]');
    var findCount = findBar.querySelector('[data-count]');
    var repRow = findBar.querySelector('[data-reprow]');
    var findMatches = [];
    var findIndex = -1;
    var findCase = false;

    function findNeedles() {
      var q = findInput.value;
      return findCase ? { hay: ta.value, needle: q } : { hay: ta.value.toLowerCase(), needle: q.toLowerCase() };
    }
    function recomputeMatches(selectFirst) {
      findMatches = [];
      var q = findInput.value;
      if (q) {
        var nv = findNeedles();
        var at = nv.hay.indexOf(nv.needle);
        while (at >= 0 && findMatches.length < 20000) {
          findMatches.push(at);
          at = nv.hay.indexOf(nv.needle, at + Math.max(1, nv.needle.length));
        }
      }
      findCount.textContent = q ? (findMatches.length ? ((findIndex + 1) || 1) + ' / ' + findMatches.length : 'no results') : '';
      if (selectFirst && findMatches.length) { findIndex = 0; showMatch(0); }
      else if (!findMatches.length) { findIndex = -1; }
      else findCount.textContent = (findIndex + 1) + ' / ' + findMatches.length;
    }
    function showMatch(i) {
      if (i < 0 || i >= findMatches.length) return;
      findIndex = i;
      var start = findMatches[i];
      ta.setSelectionRange(start, start + findInput.value.length);
      var line = ta.value.slice(0, start).split('\n').length;
      ta.scrollTop = Math.max(0, (line - 1) * (lineH || 22) - ta.clientHeight / 3);
      syncScroll();
      findCount.textContent = (i + 1) + ' / ' + findMatches.length;
    }
    function findNav(dir) {
      if (!findMatches.length) return;
      showMatch((findIndex + dir + findMatches.length) % findMatches.length);
    }
    function openFind(mode) {
      findBar.hidden = false;
      repRow.hidden = mode !== 'replace';
      findBar.querySelector('[data-toggle]').classList.toggle('open', mode === 'replace');
      var sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
      if (sel && sel.indexOf('\n') < 0 && sel.length < 120) findInput.value = sel;
      findIndex = -1;
      recomputeMatches(true);
      findInput.focus();
      findInput.select();
    }
    function closeFind() {
      findBar.hidden = true;
      try { ta.focus(); } catch (e) { /* ignore */ }
    }
    findInput.addEventListener('input', function () { findIndex = -1; recomputeMatches(true); });
    findInput.addEventListener('keydown', function (ev) {
      ev.stopPropagation();
      if (ev.key === 'Enter') { ev.preventDefault(); findNav(ev.shiftKey ? -1 : 1); }
      else if (ev.key === 'Escape') { ev.preventDefault(); closeFind(); }
    });
    repInput.addEventListener('keydown', function (ev) {
      ev.stopPropagation();
      if (ev.key === 'Enter') { ev.preventDefault(); replaceCurrent(); }
      else if (ev.key === 'Escape') { ev.preventDefault(); closeFind(); }
    });
    function replaceCurrent() {
      if (!findMatches.length || !findInput.value) return;
      var start = findMatches[findIndex < 0 ? 0 : findIndex];
      var end = start + findInput.value.length;
      ta.setRangeText(repInput.value, start, end, 'end');
      render();
      if (opts.onChange) try { opts.onChange(ta.value); } catch (e) { /* ignore */ }
      recomputeMatches(false);
      if (findMatches.length) showMatch(Math.min(findIndex < 0 ? 0 : findIndex, findMatches.length - 1));
      else findCount.textContent = 'no results';
    }
    findBar.addEventListener('click', function (ev) {
      var btn = ev.target.closest ? ev.target.closest('button') : null;
      if (!btn) return;
      if (btn.hasAttribute('data-toggle')) {
        var show = repRow.hidden;
        repRow.hidden = !show;
        btn.classList.toggle('open', show);
        if (show) repInput.focus(); else findInput.focus();
      }
      else if (btn.hasAttribute('data-next')) findNav(1);
      else if (btn.hasAttribute('data-prev')) findNav(-1);
      else if (btn.hasAttribute('data-case')) {
        findCase = !findCase;
        btn.classList.toggle('on', findCase);
        recomputeMatches(findMatches.length > 0);
      }
      else if (btn.hasAttribute('data-close')) closeFind();
      else if (btn.hasAttribute('data-rep1')) replaceCurrent();
      else if (btn.hasAttribute('data-repall')) {
        var q = findInput.value;
        if (!q) return;
        formatUndo = { value: ta.value, selStart: ta.selectionStart, selEnd: ta.selectionEnd };
        var nv;
        if (findCase) nv = ta.value.split(q).join(repInput.value);
        else nv = ta.value.replace(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), repInput.value.replace(/\$/g, '$$$$'));
        ta.value = nv;
        render(); fireCaret();
        if (opts.onChange) try { opts.onChange(ta.value); } catch (e) { /* ignore */ }
        findIndex = -1; recomputeMatches(false);
      }
    });

    /* Ctrl + mouse-wheel zoom (VS Code style) — A−/A+ keep working too */
    wrap.addEventListener('wheel', function (ev) {
      if (!(ev.ctrlKey || ev.metaKey)) return;
      ev.preventDefault();
      if (opts.onZoom) opts.onZoom(ev.deltaY < 0 ? 1 : -1);
    }, { passive: false });

    function doFormat() {
      var r = formatCode(ta.value);
      if (!r.ok) return { ok: false, reason: r.reason };
      formatUndo = { value: ta.value, selStart: ta.selectionStart, selEnd: ta.selectionEnd };
      ta.value = r.code;
      ta.selectionStart = ta.selectionEnd = 0;
      render(); fireCaret(); syncSoon(2);
      if (opts.onChange) try { opts.onChange(ta.value); } catch (e) { /* ignore */ }
      return { ok: true, changed: r.changed };
    }

    /* PEP 8 smart dedent: finishing a line with else / elif / except /
       finally right after the auto-indent pops the line back one level —
       the classic "why is my else indented under the if" annoyance. */
    var DEDENT_RE = /^(\s{4,})(else|elif|except|finally)\b\s*:?\s*$/;
    var dedentGuard = false;
    function smartDedent() {
      if (dedentGuard) return;
      var pos = ta.selectionStart;
      if (pos !== ta.selectionEnd) return;
      var v = ta.value;
      var lineStart = v.lastIndexOf('\n', pos - 1) + 1;
      var m = DEDENT_RE.exec(v.slice(lineStart, pos));
      if (!m || m[1].length < 4) return;
      var indent = m[1].length;
      /* the previous non-blank line must be shallower — a real block opener */
      var lines = v.slice(0, lineStart).split('\n');
      for (var i = lines.length - 1; i >= 0; i--) {
        if (!lines[i].trim()) continue;
        if (((lines[i].match(/^ */) || [''])[0].length) >= indent) return;
        break;
      }
      dedentGuard = true;
      try {
        ta.setRangeText('', lineStart, lineStart + 4, 'end');
        ta.selectionStart = ta.selectionEnd = Math.max(lineStart, pos - 4);
      } finally {
        dedentGuard = false;
      }
    }

    ta.addEventListener('input', function () {
      formatUndo = null;
      // IME composition (CJK input): mutating the textarea or re-rendering the
      // highlight layers mid-composition corrupts the candidate session. Only
      // notify onChange; the compositionend handler below re-syncs.
      if (ta.isComposing || ta.getAttribute('data-composing') === '1') {
        if (opts.onChange) try { opts.onChange(ta.value); } catch (e) { /* ignore */ }
        return;
      }
      if (!dedentGuard) smartDedent();
      render(); updateSuggestions('typing'); syncSoon();
      if (opts.onChange) try { opts.onChange(ta.value); } catch (e) { /* ignore */ }
    });
    ta.addEventListener('compositionstart', function () {
      ta.setAttribute('data-composing', '1');
    });
    ta.addEventListener('compositionend', function () {
      ta.removeAttribute('data-composing');
      if (!dedentGuard) smartDedent();
      render(); updateSuggestions('typing'); syncSoon();
      if (opts.onChange) try { opts.onChange(ta.value); } catch (e) { /* ignore */ }
    });
    ta.addEventListener('scroll', syncScroll);
    ta.addEventListener('focus', syncScroll);
    ['keyup', 'click', 'select'].forEach(function (evName) {
      ta.addEventListener(evName, function () { fireCaret(); updateSuggestions('move'); });
    });
    ta.addEventListener('blur', function () { updateActive(); setTimeout(hideSuggestions, 100); });

    ta.addEventListener('keydown', function (ev) {
      if (!suggestBox.hidden && suggestItems.length) {
        if (ev.key === 'ArrowDown') { ev.preventDefault(); selectSuggestion(suggestIndex + 1); return; }
        if (ev.key === 'ArrowUp') { ev.preventDefault(); selectSuggestion(suggestIndex - 1); return; }
        if (ev.key === 'Home') { ev.preventDefault(); selectSuggestion(0); return; }
        if (ev.key === 'End') { ev.preventDefault(); selectSuggestion(suggestItems.length - 1); return; }
        if (ev.key === 'Escape') { ev.preventDefault(); hideSuggestions(); return; }
        if ((ev.key === 'Tab' || ev.key === 'Enter') && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey) {
          ev.preventDefault(); acceptSuggestion(); return;
        }
      }
      /* Ctrl/Cmd + F / H → find / replace */
      if ((ev.ctrlKey || ev.metaKey) && !ev.shiftKey && (ev.key === 'f' || ev.key === 'F')) { ev.preventDefault(); openFind('find'); return; }
      if ((ev.ctrlKey || ev.metaKey) && !ev.shiftKey && (ev.key === 'h' || ev.key === 'H')) { ev.preventDefault(); openFind('replace'); return; }
      /* Shift + Alt + F → format */
      if (ev.shiftKey && ev.altKey && (ev.key === 'F' || ev.key === 'f')) { ev.preventDefault(); doFormat(); return; }
      /* Ctrl/Cmd + Z right after Format / Replace All → undo that edit */
      if ((ev.ctrlKey || ev.metaKey) && !ev.shiftKey && (ev.key === 'z' || ev.key === 'Z') && formatUndo) {
        ev.preventDefault();
        var snap = formatUndo; formatUndo = null;
        ta.value = snap.value;
        ta.selectionStart = snap.selStart; ta.selectionEnd = snap.selEnd;
        render(); fireCaret(); updateSuggestions('move');
        if (opts.onChange) try { opts.onChange(ta.value); } catch (e) { /* ignore */ }
        return;
      }
      /* Ctrl/Cmd + Enter → run */
      if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter') {
        ev.preventDefault();
        if (opts.onRun) opts.onRun();
        return;
      }
      /* Ctrl/Cmd + S → save */
      if ((ev.ctrlKey || ev.metaKey) && (ev.key === 's' || ev.key === 'S')) {
        ev.preventDefault();
        if (opts.onSave) opts.onSave();
        return;
      }
      /* smart backspace: empty bracket pair deletes both; an indent run
         deletes back to the previous indent stop instead of space by space */
      if (ev.key === 'Backspace' && ta.selectionStart === ta.selectionEnd && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        var bpos = ta.selectionStart, bv = ta.value;
        var bprev = bv.charAt(bpos - 1), bnext = bv.charAt(bpos);
        if (BR_OPENERS[bprev] && bnext && bnext === BR_OPENERS[bprev]) {
          ev.preventDefault();
          ta.setRangeText('', bpos - 1, bpos + 1, 'end');
          render(); updateSuggestions('move');
          if (opts.onChange) try { opts.onChange(ta.value); } catch (e) { /* ignore */ }
          return;
        }
        var bstart = bv.lastIndexOf('\n', bpos - 1) + 1;
        var bbefore = bv.slice(bstart, bpos);
        if (bbefore.length >= 2 && /^ +$/.test(bbefore)) {
          ev.preventDefault();
          var btarget = Math.floor((bbefore.length - 1) / 4) * 4;
          ta.setRangeText('', bstart + btarget, bpos, 'end');
          render(); updateSuggestions('move'); fireCaret();
          if (opts.onChange) try { opts.onChange(ta.value); } catch (e) { /* ignore */ }
          return;
        }
      }
      if (ev.key === 'Tab') {
        ev.preventDefault();
        var s = ta.selectionStart, e2 = ta.selectionEnd, v = ta.value;
        if (s !== e2) {
          /* indent / outdent the selection */
          var st = v.lastIndexOf('\n', s - 1) + 1;
          var block = v.slice(st, e2);
          var changed;
          if (ev.shiftKey) { changed = block.replace(/^ {1,4}/gm, ''); }
          else { changed = block.replace(/^/gm, '    '); }
          ta.value = v.slice(0, st) + changed + v.slice(e2);
          ta.selectionStart = st;
          ta.selectionEnd = st + changed.length;
        } else if (ev.shiftKey) {
          var ls = v.lastIndexOf('\n', s - 1) + 1;
          var lead = (v.slice(ls, s).match(/^ {1,4}/) || [''])[0];
          if (lead) {
            ta.value = v.slice(0, ls) + v.slice(ls + lead.length);
            ta.selectionStart = ta.selectionEnd = Math.max(ls, s - lead.length);
          }
        } else {
          ta.setRangeText('    ', s, e2, 'end');
        }
        render();
        if (opts.onChange) try { opts.onChange(ta.value); } catch (e) { /* ignore */ }
        return;
      }
      if (ev.key === 'Enter' && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey) {
        var info = caretLineInfo();
        var v5 = ta.value, pos4 = ta.selectionStart;
        var indent = info.indent;
        var beforeTrim = info.line.replace(/\s+$/, '');
        var afterCh = v5.charAt(pos4);
        var lastBefore = beforeTrim.charAt(beforeTrim.length - 1);
        var extra = '';
        if (/:\s*$/.test(beforeTrim)) extra = '    ';
        else {
          /* inside an open bracket → continue one level deeper */
          var depth = 0;
          for (var di = 0; di < beforeTrim.length; di++) {
            var dc = beforeTrim.charAt(di);
            if (BR_OPENERS[dc]) depth++;
            else if (BR_CLOSERS[dc] && depth > 0) depth--;
          }
          if (depth > 0) extra = '    ';
        }
        /* Enter between an empty pair expands into a classic 3-line block */
        if (BR_OPENERS[lastBefore] && afterCh && afterCh === BR_OPENERS[lastBefore]) {
          ev.preventDefault();
          var inner = indent + '    ';
          ta.setRangeText('\n' + inner + '\n' + indent, pos4, ta.selectionEnd, 'end');
          ta.selectionStart = ta.selectionEnd = pos4 + 1 + inner.length;
          render(); updateSuggestions('move'); syncSoon();
          if (opts.onChange) try { opts.onChange(ta.value); } catch (e) { /* ignore */ }
          return;
        }
        if (indent || extra) {
          ev.preventDefault();
          ta.setRangeText('\n' + indent + extra, pos4, ta.selectionEnd, 'end');
          render(); updateSuggestions('move');
          if (opts.onChange) try { opts.onChange(ta.value); } catch (e) { /* ignore */ }
        }
        return;
      }
      /* auto-close brackets & quotes — full VS Code style:
         • an opener with a selection WRAPS the selection
         • an opener with a collapsed caret inserts a pair and leaves the
           caret BETWEEN the two characters (the classic print|() bug is dead)
         • typing a closer directly before its matching closer skips OVER it
           instead of doubling it (the classic )() bug is dead)
         • typing the closing quote right before the same quote skips over it
         • openers stay literal in front of a word character, quotes stay
           literal inside a word */
      var PAIRS = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'" };
      var CLOSERS = { ')': '(', ']': '[', '}': '{' };
      if (PAIRS[ev.key] && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        var closing = PAIRS[ev.key];
        var isQuote = ev.key === '"' || ev.key === "'";
        var selA = ta.selectionStart, selB = ta.selectionEnd;
        var prevCh = ta.value.charAt(selA - 1);
        var nextCh = ta.value.charAt(selB);
        if (isQuote && selA === selB && nextCh === ev.key) {
          /* the closing quote is already there → step over it */
          ev.preventDefault();
          ta.selectionStart = ta.selectionEnd = selA + 1;
          return;
        }
        if (isQuote && selA === selB && /[\w"'\\]/.test(prevCh)) return; /* inside a word — literal quote */
        if (!isQuote && selA === selB && /[\w$]/.test(nextCh)) return;   /* foo|bar + ( → foo(|bar */
        ev.preventDefault();
        if (selA !== selB) {
          var selText = ta.value.slice(selA, selB);
          ta.setRangeText(ev.key + selText + closing, selA, selB, 'end');
          ta.selectionStart = selA + 1;
          ta.selectionEnd = selA + 1 + selText.length;
        } else {
          ta.setRangeText(ev.key + closing, selA, selB, 'end');
          ta.selectionStart = ta.selectionEnd = selA + 1;   /* caret between the pair */
        }
        render();
        if (opts.onChange) try { opts.onChange(ta.value); } catch (e) { /* ignore */ }
        return;
      }
      if (CLOSERS[ev.key] && !ev.ctrlKey && !ev.metaKey && !ev.altKey &&
          ta.selectionStart === ta.selectionEnd && ta.value.charAt(ta.selectionStart) === ev.key) {
        ev.preventDefault();
        ta.selectionStart = ta.selectionEnd = ta.selectionStart + 1;
        return;
      }
    });

    render();
    measure();
    fireCaret();
    syncSoon(3);

    return {
      get: function () { return ta.value; },
      set: function (v) { ta.value = String(v == null ? '' : v); render(); fireCaret(); syncSoon(2); if (opts.onChange) try { opts.onChange(ta.value); } catch (e) { /* ignore */ } },
      focus: function () { ta.focus(); },
      refresh: function () { render(); measure(); fireCaret(); syncSoon(2); },
      /* Layout-only refresh for ResizeObserver/fullscreen changes. Rebuilding
         syntax highlighting and the line-number gutter on every resize is
         expensive and can cause visible jank for large files. */
      layout: function () { measure(); syncSoon(2); },
      setFont: function (px) {
        var size = Math.max(11, Math.min(22, Number(px) || 14));
        wrap.style.setProperty('--cse-fs', size + 'px');
        measure();
        fireCaret();
        return size;
      },
      format: doFormat,
      caret: function () { var c = caretPos(); return { line: c.line, col: c.col }; },
      wrap: wrap,
      textarea: ta,
      acceptSuggestion: acceptSuggestion,
      hideSuggestions: hideSuggestions,
      openFind: openFind,
      closeFind: closeFind,
      /* Releases the window-level listeners (the resize handler used to leak
         and re-sync dead layers on every editor remount). */
      destroy: function () {
        window.removeEventListener('resize', onWindowResize);
      }
    };
  }

  N.editor = { create: create, highlight: highlight, fullscreen: toggleFullscreen, formatCode: formatCode, scanBrackets: scanBrackets, fuzzyScore: fuzzyScore };
})(__NERDLYY$editor);

export default __NERDLYY$editor.editor;
