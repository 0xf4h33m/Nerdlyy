/* Nerdlyy AI Teacher — reliable cross-page chat + AI study tools.
 *
 * Backend: the Groq-backed Supabase Edge Function `ai-teacher`
 * (<SUPABASE_URL>/functions/v1/ai-teacher — models: openai/gpt-oss-20b,
 * openai/gpt-oss-120b for complex Math/Physics/CS/coding). Deployments
 * without Supabase fall back to the legacy Groq-backed /api/ai-teacher
 * serverless path. The provider key (GROQ_API_KEY) lives ONLY server-side;
 * the browser sends just the public Supabase publishable key.
 *
 * Reliability model (v2):
 *  • Conversation lives in LOCALSTORAGE (not session) — it survives page
 *    navigation, reloads and browser restarts, and is capped at 40 messages.
 *  • A question that was in flight when the user navigated away is stored
 *    as "pending" and automatically re-asked on the next page, so the AI
 *    never silently "stops" mid-conversation.
 *  • Every request has an AbortController timeout (25 s) plus ONE automatic
 *    network-level retry with a short backoff before any error is shown.
 *  • Clear, honest error states with a Retry button (never silent failures).
 *  • The server API never receives a temperature or sampling parameter.
 *
 * AI tools beyond chat:
 *  • N.aiTeacher.generateQuiz(topicName, onDone) — strict-JSON MCQ generator
 *    (mode:"quiz" on the same endpoint, rendered by the Practice page).
 *  • Equation "Explain" buttons on lesson pages call N.aiTeacher.ask(...).
 */
(function (N) {
  'use strict';

  var OPEN_KEY = 'nerdlyy-ai-open';
  var HISTORY_KEY = 'nerdlyy-ai-history-v2';
  var LEGACY_HISTORY_KEY = 'nerdlyy-ai-history';
  var PENDING_KEY = 'nerdlyy-ai-pending';
  var MAX_MESSAGES = 40;
  var MAX_RETRIES = 1;          // extra attempts after the first network failure
  var REQUEST_TIMEOUT = 25000;  // ms — generous but bounded
  var PENDING_TTL = 3 * 60 * 1000; // only auto-continue very recent pendings

  /* v5 daily quota — the client-side hard cap that protects the Groq
     quota from a viral day. Server-side, signed-in users get the same cap
     enforced by the Edge Function via the ai_usage table. */
  var QUOTA_SIGNED_IN = 80;
  var QUOTA_ANON = 30;

  var state = {
    available: null,
    checking: null,
    pending: false,
    messages: [],
    lastFailedText: '',
    controller: null,
    fairPlay: false          /* v3.9 — set by the Arena while a match is live */
  };
  var FAIRPLAY_KEY = 'nerdlyy-ai-fairplay';

  /* Fair-play switch (v3.9): while the Arena has a match running, every AI
     request (chat, grade, generate — everything) carries fairPlay:true so the
     server-side FAIR_PLAY_LOCK rule is appended and the teacher cannot leak
     solutions mid-competition. Persisted so a reload mid-match keeps it on. */
  function loadFairPlay() {
    try { return storeGet(FAIRPLAY_KEY) === '1'; } catch (e) { return false; }
  }
  function setFairPlay(on) {
    state.fairPlay = !!on;
    try {
      if (on) storeSet(FAIRPLAY_KEY, '1'); else storeRemove(FAIRPLAY_KEY);
    } catch (e) { /* ignore */ }
  }
  state.fairPlay = loadFairPlay();
  var el = {};

  function root() {
    var r = document.body.getAttribute('data-root') || '';
    return r ? r.replace(/\/?$/, '/') : '/';
  }
  function api(path) { return '/api/ai-teacher'; }

  /* AI endpoint resolution + FAILOVER (v5):
     The Groq-backed Supabase Edge Function is the primary production path.
     The legacy /api/ai-teacher serverless route is a real fallback — used
     automatically when the Edge Function is not deployed (404), not
     configured (503) or unreachable, so a deployment regression can never
     take the whole AI offline while the legacy route still works. The
     resolution is remembered for the browser session to avoid re-probing. */
  function supabaseAI() {
    var env = window.NERDLYY_ENV || {};
    var base = env.SUPABASE_URL ? String(env.SUPABASE_URL).replace(/\/+$/, '') : '';
    if (!base || !/^https?:\/\//i.test(base)) return null;
    return { url: base + '/functions/v1/ai-teacher', key: env.SUPABASE_PUBLISHABLE_KEY || '' };
  }
  var AI_ENDPOINT_KEY = 'nerdlyy-ai-endpoint';
  function rememberEndpoint(kind) {
    try { sessionStorage.setItem(AI_ENDPOINT_KEY, kind); } catch (e) { /* session-only */ }
  }
  function rememberedEndpoint() {
    try { return sessionStorage.getItem(AI_ENDPOINT_KEY) || null; } catch (e) { return null; }
  }
  function legacyAI() {
    /* legacy same-origin route (Vercel serverless). Only meaningful when the
       page is actually served by a host that implements it — file:// never is. */
    if (location.protocol === 'file:') return null;
    return { url: api('api/ai-teacher'), key: '' };
  }
  function aiEndpoint(preferred) {
    var want = preferred || rememberedEndpoint() || 'supabase';
    if (want === 'legacy') {
      var lg = legacyAI();
      if (lg) return lg.url;
      want = 'supabase';
    }
    var sb = supabaseAI();
    return sb ? sb.url : (legacyAI() ? legacyAI().url : api('api/ai-teacher'));
  }
  /* Try an endpoint; resolve {ok, data, endpoint} — never throws. GET probe
     with a hard timeout so a hung endpoint cannot wedge the widget. */
  function probeEndpoint(url, key) {
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { try { controller.abort(); } catch (e) { /* ignore */ } }, 8000) : null;
    var headers = { 'accept': 'application/json' };
    if (key) { headers['apikey'] = key; headers['Authorization'] = 'Bearer ' + key; }
    return fetch(url, { method: 'GET', cache: 'no-store', headers: headers, signal: controller ? controller.signal : undefined })
      .then(function (r) { return r.json().catch(function () { return null; }).then(function (d) {
        return { ok: !!(r.ok && d && d.ok === true && d.service === 'ai-teacher'), data: d };
      }); })
      .catch(function () { return { ok: false, data: null }; })
      .then(function (res) { if (timer) clearTimeout(timer); return res; });
  }
  /* Resolve the BEST reachable endpoint once per session:
     1. the remembered choice (fast path — no probing),
     2. the Supabase Edge Function (readiness GET),
     3. the legacy /api/ai-teacher route,
     4. otherwise the default endpoint anyway (honest error surfaces later). */
  function resolveEndpoint() {
    var remembered = rememberedEndpoint();
    var sb = supabaseAI();
    var lg = legacyAI();
    if (remembered === 'legacy' && lg) return Promise.resolve(lg.url);
    if (remembered === 'supabase' && sb) return Promise.resolve(sb.url);
    if (!sb) return Promise.resolve(lg ? lg.url : api('api/ai-teacher'));
    return probeEndpoint(sb.url, sb.key).then(function (res) {
      if (res.ok) { rememberEndpoint('supabase'); return sb.url; }
      if (lg) {
        return probeEndpoint(lg.url, '').then(function (res2) {
          if (res2.ok) { rememberEndpoint('legacy'); return lg.url; }
          rememberEndpoint('supabase');   /* default back; the error UI explains */
          return sb.url;
        });
      }
      rememberEndpoint('supabase');
      return sb.url;
    });
  }
  function aiHeaders(extra) {
    var h = extra || {};
    var sb = supabaseAI();
    /* v5 FIX — no custom headers. The Edge Function's CORS preflight only
       allows `authorization, x-client-info, apikey, content-type`; the custom
       X-User-Token quota header used to FAIL THE PREFLIGHT for every
       signed-in user (AI "was working, now broken" — signed-out curl checks
       passed while real browser sessions failed). The signed-in JWT now
       travels inside the JSON body (userToken) — a simple request that
       never needs preflight. Publishable key stays in the apikey header. */
    if (sb && sb.key && rememberedEndpoint() !== 'legacy') {
      h['apikey'] = sb.key;                 // publishable key — public by design
      h['Authorization'] = 'Bearer ' + sb.key;
    }
    return h;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ================= safe Markdown + LaTeX rendering =================
     The AI Teacher's answers used to be printed as raw text: **bold**,
     ``` fences, \frac{a}{b}, \times — all of it landed on screen verbatim.
     The renderer below (v3.8) turns the AI's Markdown + LaTeX into real
     formatted HTML — headings, lists, tables, code blocks, stacked
     fractions, super/subscripts, Greek letters and operators — while
     staying fully offline and XSS-safe (everything is escaped FIRST, then
     a strict whitelist of constructs is re-introduced; no raw HTML from
     the model ever reaches the DOM). */

  var PH_OPEN = '\u0001', PH_CLOSE = '\u0002';   /* placeholder delimiters */

  function mathSymbols() {
    /* LaTeX name → unicode (single-point lookup, no runtime deps) */
    return {
      alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', Delta: 'Δ', epsilon: 'ε',
      varepsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ', vartheta: 'ϑ', Theta: 'Θ',
      iota: 'ι', kappa: 'κ', lambda: 'λ', Lambda: 'Λ', mu: 'μ', nu: 'ν',
      xi: 'ξ', Xi: 'Ξ', pi: 'π', Pi: 'Π', rho: 'ρ', sigma: 'σ', Sigma: 'Σ',
      tau: 'τ', upsilon: 'υ', phi: 'φ', varphi: 'ϕ', Phi: 'Φ', chi: 'χ',
      psi: 'ψ', Psi: 'Ψ', omega: 'ω', Omega: 'Ω',
      times: '×', cdot: '·', div: '÷', pm: '±', mp: '∓', ast: '∗',
      cdots: '⋯', ldots: '…', dots: '…', vdots: '⋮', ddots: '⋱',
      le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠',
      approx: '≈', equiv: '≡', sim: '∼', simeq: '≃', cong: '≅', propto: '∝',
      ll: '≪', gg: '≫', prec: '≺', succ: '≻',
      to: '→', rightarrow: '→', longrightarrow: '⟶', leftarrow: '←',
      Rightarrow: '⇒', Leftarrow: '⇐', Leftrightarrow: '⇔', mapsto: '↦',
      uparrow: '↑', downarrow: '↓', rightleftharpoons: '⇌',
      infty: '∞', partial: '∂', nabla: '∇', hbar: 'ℏ', ell: 'ℓ', imath: 'ı',
      angle: '∠', measuredangle: '∡', triangle: '△', square: '□', perp: '⊥',
      parallel: '∥', mid: '∣', degree: '°', circ: '∘', prime: '′',
      sum: '∑', prod: '∏', coprod: '∐', int: '∫', iint: '∬', iiint: '∭',
      oint: '∮', sqrtsym: '√',
      in: '∈', notin: '∉', ni: '∋', subset: '⊂', subseteq: '⊆', supset: '⊃',
      cup: '∪', cap: '∩', emptyset: '∅', varnothing: '∅', forall: '∀',
      exists: '∃', nexists: '∄', neg: '¬', land: '∧', lor: '∨', oplus: '⊕',
      otimes: '⊗', because: '∵', therefore: '∴',
      quad: ' ', qquad: '  ', space: ' ',
      langle: '⟨', rangle: '⟩', lbrace: '{', rbrace: '}', lvert: '|', rvert: '|',
      textleft: '', textright: ''
    };
  }
  var MATH_SYM = mathSymbols();

  /* Renders ONE line of LaTeX (already HTML-escaped) to formatted HTML.
     Supports: groups, \frac, \dfrac, \tfrac, \sqrt, ^, _, \text/\mathrm/
     \mathbf/\mathit/\mathbb/\operatorname, \boxed, \overline, \vec,
     \left/\right, spacing macros, symbol map, and unknown commands
     (rendered as their group content or their name — never raw). */
  function mathLine(src) {
    var i = 0;
    function group() {           /* parses a {…} group; returns inner HTML */
      while (i < src.length && /\s/.test(src[i])) i++;
      if (src[i] !== '{') { var one = atom(); return one; }
      i++;
      var out = parse('}');
      if (src[i] === '}') i++;
      return out;
    }
    function bracket() {         /* parses an optional […] group; returns inner text or '' */
      var save = i;
      while (i < src.length && /\s/.test(src[i])) i++;
      if (src[i] !== '[') { i = save; return ''; }
      i++;
      var out = '';
      var depth = 0;
      while (i < src.length) {
        var ch = src[i];
        if (ch === ']' && depth === 0) { i++; return out; }
        if (ch === '{' || ch === '[') depth++;
        if (ch === '}' || ch === ']') depth--;
        out += ch; i++;
      }
      i = save; return '';
    }
    function parse(stop) {
      var out = '';
      while (i < src.length) {
        var c = src[i];
        if (stop && c === stop) break;
        if (c === '\\') { out += cmd(); continue; }
        if (c === '{') { i++; out += parse('}'); if (src[i] === '}') i++; continue; }
        if (c === '}') { i++; break; }
        if (c === '^') { i++; out += '<sup>' + atom() + '</sup>'; continue; }
        if (c === '_') { i++; out += '<sub>' + atom() + '</sub>'; continue; }
        if (c === '\'') { out += '′'; i++; continue; }
        if (c === '~') { out += ' '; i++; continue; }
        if (c === '&') { out += '<span class="mm-gap"></span>'; i++; continue; }
        out += c; i++;
      }
      return out;
    }
    function atom() {            /* one sup/sub argument: group, symbol or char */
      while (i < src.length && /\s/.test(src[i])) i++;
      if (src[i] === '\\') return cmd();
      if (src[i] === '{') { i++; var inner = parse('}'); if (src[i] === '}') i++; return inner; }
      if (src[i] === '(') { i++; var p = parse(')'); if (src[i] === ')') i++; return '(' + p + ')'; }
      var ch = src[i]; if (ch == null) return '';
      i++;
      return ch;
    }
    function cmd() {
      i++;                        /* skip backslash */
      var name = '';
      while (i < src.length && /[a-zA-Z]/.test(src[i])) { name += src[i]; i++; }
      if (!name) {                /* escaped punctuation: \{ \} \% etc. */
        var ch2 = src[i]; if (ch2 != null) i++;
        return ch2 || '';
      }
      switch (name) {
        case 'frac': case 'dfrac': case 'tfrac': case 'cfrac': {
          var num = group(), den = group();
          return '<span class="mm-frac"><span class="mm-num">' + num + '</span><span class="mm-den">' + den + '</span></span>';
        }
        case 'sqrt': {
          bracket();              /* index ignored — √ reads fine */
          return '<span class="mm-sqrt"><span class="mm-rad">' + group() + '</span></span>';
        }
        case 'text': case 'mathrm': case 'textrm': case 'mathbf': case 'mbf':
        case 'mathit': case 'mathbb': case 'mathcal': case 'operatorname':
        case 'textbf': case 'textit': case 'mbox': case 'hbox':
          return '<span class="mm-text">' + group() + '</span>';
        case 'boxed': return '<span class="mm-box">' + group() + '</span>';
        case 'overline': case 'bar': return '<span class="mm-ovl">' + group() + '</span>';
        case 'vec': return '<span class="mm-vec">' + group() + '<span class="mm-vec-arrow" aria-hidden="true">→</span></span>';
        case 'hat': return '<span class="mm-hat">' + group() + '</span>';
        case 'left': case 'right': case 'big': case 'Big': case 'bigg': case 'Bigg':
        case 'bigl': case 'bigr': case 'Bigl': case 'Bigr': case 'displaystyle':
        case 'limits': case 'nolimits':
          return '';
        case ',': case ';': case ':': case '!': {
          var ch = src[i]; if (ch != null) i++;
          return ch === '!' ? '' : ' ';
        }
        default: {
          if (MATH_SYM[name] != null) return MATH_SYM[name];
          /* unknown command: a following group supplies its content
             (\mathbb{R} → R); otherwise render the bare name. */
          var save = i;
          while (i < src.length && /\s/.test(src[i])) i++;
          if (src[i] === '{') { i++; var inner2 = parse('}'); if (src[i] === '}') i++; return inner2; }
          i = save;
          return '<span class="mm-text">' + name + '</span>';
        }
      }
    }
    var html = parse(null);
    return html;
  }

  /* Full math block: handles the aligned environment (\\ line breaks) and
     single-line math. Input is HTML-escaped LaTeX. */
  function mathToHtml(tex, display) {
    var body = String(tex || '').trim();
    if (!body) return '';
    /* environment wrappers are layout noise in a chat bubble — \begin{aligned},
       \end{array}, \hline all go away before line splitting. */
    body = body.replace(/\\(?:begin|end)\s*\{[a-zA-Z*]+\}/g, '').replace(/\\hline/g, '');
    var lines = body.split(/\\{2,}/).map(function (s) { return s.trim(); }).filter(function (s) { return s; });
    var rendered = lines.map(function (ln) {
      return '<span class="mm-line">' + mathLine(ln) + '</span>';
    });
    if (display) return '<span class="mm-display">' + rendered.join('') + '</span>';
    return '<span class="mm-inline">' + rendered.join('') + '</span>';
  }

  /* Escape first, then add a deliberately small and safe Markdown subset. */
  function inline(s) {
    return s
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s.,;:)!?]|$)/g, '$1<em>$2</em>')
      .replace(/`([^`\n]+)`/g, '<code>$1</code>');
  }

  function md(text) {
    var s = String(text == null ? '' : text).replace(/\r/g, '');
    /* strip control chars so placeholders are collision-free */
    s = s.replace(/[\u0000-\u0008\u000B-\u001F]/g, '');
    s = esc(s);

    var stash = [];   /* protected segments (code blocks / math) */
    function keep(html) { stash.push(html); return PH_OPEN + (stash.length - 1) + PH_CLOSE; }

    /* 1 — fenced code blocks (``` … ```, tolerate a missing closing fence) */
    s = s.replace(/```[a-zA-Z0-9_+-]*\n?([\s\S]*?)(?:```|$)/g, function (m, code) {
      return keep('<pre class="ai-md-pre"><code>' + code.replace(/\n$/, '') + '</code></pre>');
    });
    /* 2 — display math: $$…$$ and \[…\] */
    s = s.replace(/\$\$([\s\S]+?)\$\$/g, function (m, tex) { return keep(mathToHtml(tex, true)); });
    s = s.replace(/\\\[([\s\S]+?)\\\]/g, function (m, tex) { return keep(mathToHtml(tex, true)); });
    /* 3 — inline math: \(…\) always; $…$ with the classic no-space rule
           (rejects currency like "$5 and $10", accepts "$x^2 + 1$") */
    s = s.replace(/\\\(([\s\S]+?)\\\)/g, function (m, tex) { return keep(mathToHtml(tex, false)); });
    s = s.replace(/\$(\S(?:[^\$\n]*\S)?)\$/g, function (m, tex) {
      if (tex.length > 160 || /\n/.test(tex)) return m;
      return keep(mathToHtml(tex, false));
    });
    /* 4 — inline code spans, protected from further formatting */
    s = s.replace(/`([^`\n]+)`/g, function (m, code) { return keep('<code>' + code + '</code>'); });

    /* 5 — line-based block Markdown */
    var lines = s.split('\n');
    var html = '', listType = '', para = [];
    function flushPara() {
      if (!para.length) return;
      html += '<p>' + para.join('<br>') + '</p>';
      para = [];
    }
    function closeList() { if (listType) { html += listType === 'ol' ? '</ol>' : '</ul>'; listType = ''; } }
    function inlineWithLinks(t) {
      return inline(t).replace(/\[([^\]\n]{1,200})\]\((https?:\/\/[^\s)<>]{1,300})\)/g, function (m2, label, url) {
        var safeUrl = url.replace(/"/g, '%22');
        return '<a href="' + safeUrl + '" target="_blank" rel="noopener noreferrer">' + label + '</a>';
      });
    }
    function restore(t) {
      return t.replace(new RegExp(PH_OPEN + '(\\d+)' + PH_CLOSE, 'g'), function (m2, idx) {
        return stash[Number(idx)] || '';
      });
    }
    for (var i = 0; i < lines.length; i++) {
      var t = lines[i].trim();
      if (!t) { flushPara(); closeList(); continue; }
      var heading = /^(#{1,6})\s+(.+)$/.exec(t);
      if (heading) {
        flushPara(); closeList();
        var level = Math.min(6, heading[1].length + 2);
        html += '<h' + level + '>' + inline(heading[2]) + '</h' + level + '>';
        continue;
      }
      if (/^(?:-{3,}|\*{3,}|_{3,})$/.test(t)) { flushPara(); closeList(); html += '<hr class="ai-md-hr">'; continue; }
      var quote = /^&gt;\s?(.*)$/.exec(t);
      if (quote) {
        flushPara(); closeList();
        html += '<blockquote class="ai-md-quote"><p>' + inline(quote[1]) + '</p></blockquote>';
        continue;
      }
      var bullet = /^[-*•]\s+(.*)$/.exec(t);
      var numbered = /^\d+[.)]\s+(.*)$/.exec(t);
      if (bullet || numbered) {
        flushPara();
        var wanted = numbered ? 'ol' : 'ul';
        if (listType !== wanted) { closeList(); html += '<' + wanted + ' class="ai-md-list">'; listType = wanted; }
        html += '<li>' + inline((numbered || bullet)[1]) + '</li>';
        continue;
      }
      /* table row — a header row followed by a |---|---| separator */
      if (/^\|.*\|?$/.test(t) && i + 1 < lines.length && /^\|?[\s:|-]*-[\s:|-]*$/.test(lines[i + 1].trim()) && lines[i + 1].indexOf('|') >= 0) {
        flushPara(); closeList();
        var headCells = t.replace(/^\||\|$/g, '').split('|').slice(0, 8);
        html += '<div class="ai-md-table-wrap"><table class="ai-md-table"><thead><tr>' +
          headCells.map(function (c) { return '<th>' + inline(c.trim()) + '</th>'; }).join('') +
          '</tr></thead><tbody>';
        i += 2;
        while (i < lines.length && /^\|.*\|?$/.test(lines[i].trim())) {
          var rowCells = lines[i].trim().replace(/^\||\|$/g, '').split('|').slice(0, 8);
          html += '<tr>' + rowCells.map(function (c) { return '<td>' + inline(c.trim()) + '</td>'; }).join('') + '</tr>';
          i++;
        }
        html += '</tbody></table></div>';
        i--;
        continue;
      }
      para.push(inlineWithLinks(t));
    }
    flushPara(); closeList();
    /* 6 — restore protected segments (math, code) */
    html = restore(html);
    return html;
  }

  function pageContext() {
    var parts = [];
    var topic = document.querySelector('meta[name="nerdlyy-topic"]');
    if (topic && topic.content) parts.push('Topic: ' + topic.content);
    var page = document.body.getAttribute('data-page');
    if (page) parts.push('page type: ' + page);
    parts.push(String(document.title || 'Nerdlyy'));
    return parts.join(' · ').slice(0, 280);
  }

  function svg(path, extra) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ' + (extra || '') + '>' + path + '</svg>';
  }

  /* ---------- storage helpers (never throw) ---------- */
  function storeGet(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function storeSet(key, val) {
    try { localStorage.setItem(key, val); } catch (e) { /* private browsing */ }
  }
  function storeRemove(key) {
    try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
  }
  function readJSON(key) {
    var raw = storeGet(key);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (e) { return null; }
  }

  /* Repairs a localStorage history string that was truncated mid-write
     (seen in the wild: '...},{"' — a torn trailing object). Salves every
     COMPLETE { ... } object from the damaged array and drops the torn tail,
     so a crashed/refreshed tab no longer wipes the whole conversation. */
  function readRepairedHistory(key) {
    var raw = storeGet(key);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (direct) { /* fall through to repair */ }
    var salvaged = [];
    var depth = 0, start = -1, inStr = false, esc = false;
    for (var i = 0; i < raw.length; i++) {
      var c = raw.charAt(i);
      if (inStr) {
        if (esc) esc = false;
        else if (c === '\\') esc = true;
        else if (c === '"') inStr = false;
        continue;
      }
      if (c === '"') { inStr = true; continue; }
      if (c === '{') { if (depth === 0) start = i; depth++; }
      else if (c === '}') {
        if (depth > 0) {
          depth--;
          if (depth === 0 && start >= 0) {
            try { salvaged.push(JSON.parse(raw.slice(start, i + 1))); } catch (e) { /* skip broken object */ }
            start = -1;
          }
        }
      }
    }
    if (!salvaged.length) return null;
    return salvaged;
  }

  function persistHistory() {
    storeSet(HISTORY_KEY, JSON.stringify(state.messages.slice(-MAX_MESSAGES)));
  }
  function persistPending(entry) {
    if (entry) storeSet(PENDING_KEY, JSON.stringify(entry));
    else storeRemove(PENDING_KEY);
  }

  function buildWidget() {
    var launcher = document.createElement('button');
    launcher.type = 'button';
    launcher.className = 'ai-launcher';
    launcher.setAttribute('aria-label', 'Open Nerdlyy AI Teacher');
    launcher.setAttribute('aria-expanded', 'false');
    launcher.setAttribute('aria-controls', 'ai-panel');
    launcher.innerHTML = '<span class="ai-launcher-ic">' + svg('<path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M5.99 5.99l2.12 2.12m7.78 7.78 2.12 2.12m0-12.02-2.12 2.12m-7.78 7.78-2.12 2.12"/><circle cx="12" cy="12" r="5"/>') + '</span><span class="ai-launcher-copy"><strong>Ask Nerdlyy</strong><small>AI study tutor</small></span><span class="ai-launcher-arrow">' + svg('<path d="m9 18 6-6-6-6"/>') + '</span>';
    launcher.addEventListener('click', togglePanel);

    var panel = document.createElement('section');
    panel.className = 'ai-panel';
    panel.id = 'ai-panel';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Nerdlyy AI Teacher chat');
    panel.setAttribute('aria-modal', 'false');
    panel.innerHTML =
      '<header class="ai-head">' +
        '<span class="ai-head-av"><img src="' + root() + 'assets/avatars/tutor.svg" alt=""></span>' +
        '<div class="ai-head-txt"><strong>Nerdlyy AI Teacher</strong><span>Physics · Maths · Study skills</span></div>' +
        '<div class="ai-status" id="ai-status" data-state="checking" role="status"><i></i><span id="ai-status-text">Checking</span></div>' +
        '<button type="button" class="ai-icon-btn" data-ai="clear" title="Clear conversation" aria-label="Clear conversation">' + svg('<path d="M4 7h16M10 11v6M14 11v6M5 7l1 13a1 1 0 0 0 1 .9h10a1 1 0 0 0 1-.9L19 7M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/>') + '</button>' +
        '<button type="button" class="ai-icon-btn" data-ai="close" title="Close" aria-label="Close AI teacher">' + svg('<path d="M6 6l12 12M18 6L6 18"/>') + '</button>' +
      '</header>' +
      '<div class="ai-connection" id="ai-connection" role="status" aria-live="polite" hidden>' +
        '<span class="ai-connection-icon">' + svg('<path d="M12 9v4m0 4h.01M10.3 3.9 2.7 17a1.8 1.8 0 0 0 1.6 2.7h15.4a1.8 1.8 0 0 0 1.6-2.7l-7.6-13.1a1.9 1.9 0 0 0-3.4 0Z"/>') + '</span>' +
        '<span class="ai-connection-copy"><strong id="ai-connection-title">AI setup required</strong><span id="ai-connection-text">Check the deployment settings and try again.</span></span>' +
        '<button type="button" class="ai-retry" data-ai="retry">Try again</button>' +
      '</div>' +
      '<div class="ai-messages" id="ai-messages" aria-live="polite" aria-relevant="additions text"></div>' +
      '<div class="ai-suggest" id="ai-suggest"></div>' +
      '<div class="ai-composer-wrap"><div class="ai-inputrow">' +
        '<textarea id="ai-input" rows="1" maxlength="2000" placeholder="Ask a physics or maths question…" aria-label="Your question for the AI teacher"></textarea>' +
        '<button type="button" class="ai-send" id="ai-send" title="Send message" aria-label="Send message">' + svg('<path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z"/>') + '</button>' +
      '</div><div class="ai-composer-meta"><span>Your chat follows you across pages <b>·</b> Enter to send</span><span>AI can make mistakes</span></div></div>';

    document.body.appendChild(launcher);
    document.body.appendChild(panel);

    /* Never block page controls: when the footer's links/buttons — or the IDE
       tab strips on the Python Playground — scroll into the launcher's corner,
       fade the launcher out (pointer-events: none, so even mid-transition
       clicks reach the page). It fades back as soon as the zone is clear. */
    var GHOST_WATCH = '#site-footer a, #site-footer button, #pg-term .ide-ttab, #pg-tabs .ide-tab';
    var ghostPending = false;
    function launcherGhostTick() {
      var open = launcher.getAttribute('aria-expanded') === 'true';
      var ghost = false;
      if (!open) {
        var r = launcher.getBoundingClientRect();
        if (r.width) {
          var pad = 6;
          var zL = r.left - pad, zR = r.right + pad, zT = r.top - pad, zB = r.bottom + pad;
          var hits = document.querySelectorAll(GHOST_WATCH);
          for (var i = 0; i < hits.length; i++) {
            var b = hits[i].getBoundingClientRect();
            if (b.width < 2 || b.height < 2) continue;
            if (b.left < zR && b.right > zL && b.top < zB && b.bottom > zT) { ghost = true; break; }
          }
        }
      }
      launcher.classList.toggle('ai-launcher--ghost', ghost);
    }
    function queueGhostTick() {
      if (ghostPending) return;
      ghostPending = true;
      window.requestAnimationFrame(function () { ghostPending = false; launcherGhostTick(); });
    }
    window.addEventListener('scroll', queueGhostTick, { passive: true });
    window.addEventListener('resize', queueGhostTick);
    launcherGhostTick();

    el = {
      launcher: launcher, panel: panel, messages: panel.querySelector('#ai-messages'),
      suggest: panel.querySelector('#ai-suggest'), input: panel.querySelector('#ai-input'),
      send: panel.querySelector('#ai-send'), status: panel.querySelector('#ai-status'),
      statusText: panel.querySelector('#ai-status-text'), connection: panel.querySelector('#ai-connection'),
      connectionTitle: panel.querySelector('#ai-connection-title'), connectionText: panel.querySelector('#ai-connection-text')
    };
    panel.querySelector('[data-ai="close"]').addEventListener('click', closePanel);
    panel.querySelector('[data-ai="clear"]').addEventListener('click', clearChat);
    panel.querySelector('[data-ai="retry"]').addEventListener('click', function () {
      checkAvailability(true).then(function (ok) {
        if (!ok) return;
        var retryText = state.lastFailedText;
        state.lastFailedText = '';
        if (retryText) sendQuestion(retryText, false);
        else if (el.input.value.trim()) sendQuestion(el.input.value.trim(), true);
      });
    });
    el.send.addEventListener('click', send);
    el.input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
    });
    el.input.addEventListener('input', function () {
      el.input.style.height = 'auto';
      el.input.style.height = Math.min(124, el.input.scrollHeight) + 'px';
      updateSendButton();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panel.hidden) closePanel();
    });
    /* If the user navigates while an answer is streaming, mark it as pending
       so the next page automatically continues the conversation. */
    window.addEventListener('pagehide', function () {
      if (state.pending && state.inFlightQuestion) {
        persistPending({ q: state.inFlightQuestion, at: Date.now() });
      }
    });
    updateSendButton();
  }

  function updateStatus(stateName, label) {
    if (!el.status) return;
    el.status.setAttribute('data-state', stateName);
    el.statusText.textContent = label;
  }
  function showConnectionIssue(title, message) {
    el.connectionTitle.textContent = title;
    el.connectionText.textContent = message;
    el.connection.hidden = false;
  }
  function hideConnectionIssue() { el.connection.hidden = true; }
  function setInputBusy(isBusy) {
    state.pending = isBusy;
    el.input.disabled = isBusy;
    el.send.disabled = isBusy || !el.input.value.trim();
    el.send.setAttribute('aria-busy', isBusy ? 'true' : 'false');
  }
  function updateSendButton() {
    if (el.send) el.send.disabled = state.pending || !el.input.value.trim();
  }

  function restoreHistory() {
    var msgs = readJSON(HISTORY_KEY);
    if (!msgs) {
      /* torn localStorage write (truncated tail JSON) → salvage what is intact
         and re-persist the repaired list so the conversation survives */
      msgs = readRepairedHistory(HISTORY_KEY);
      if (msgs) persistHistory();
    }
    if (!msgs) {
      var legacy = readJSON(LEGACY_HISTORY_KEY);   // migrate the old session list once
      if (Array.isArray(legacy)) msgs = legacy;
    }
    if (Array.isArray(msgs)) {
      state.messages = msgs.filter(function (m) {
        return m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string';
      }).slice(-MAX_MESSAGES);
    }
    renderMessages();
  }

  function selfCopyFallback(copyText, done) {
    var field = document.createElement('textarea');
    field.value = copyText;
    field.setAttribute('readonly', 'readonly');
    field.style.position = 'fixed'; field.style.opacity = '0';
    document.body.appendChild(field); field.select();
    try { document.execCommand('copy'); if (done) done(); } catch (e) { /* clipboard permissions may be disabled */ }
    field.remove();
  }

  function renderMessages(notice) {
    if (!state.messages.length) {
      el.messages.innerHTML =
        '<div class="ai-welcome">' +
          '<div class="ai-welcome-kicker"><span></span> YOUR PERSONAL STUDY PARTNER</div>' +
          '<div class="ai-welcome-avatar"><img src="' + root() + 'assets/avatars/tutor.svg" alt=""></div>' +
          '<h3>Let’s work it out.</h3>' +
          '<p>Get a tricky concept explained, walk through a solution, or warm up before an exam.</p>' +
          '<div class="ai-welcome-note">' + svg('<path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4m0-12.8L17 7M7 17l-1.4 1.4"/><circle cx="12" cy="12" r="4"/>') + '<span>Clear steps, helpful examples, no judgement. Your chat stays on this device.</span></div>' +
        '</div>';
      el.suggest.hidden = false;
      renderSuggestions();
      return;
    }
    el.suggest.hidden = true;
    var head = notice ? '<div class="ai-page-note" role="status">' + svg('<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>') + '<span>' + esc(notice) + '</span></div>' : '';
    el.messages.innerHTML = head + state.messages.map(function (m, index) {
      if (m.role === 'user') return '<div class="ai-msg ai-msg-user"><div class="ai-msg-content"><span class="ai-msg-label">YOU</span><div class="ai-bubble">' + md(m.content) + '</div></div></div>';
      var actions = '<div class="ai-msg-actions"><button type="button" class="ai-msg-action" data-ai-action="copy" data-index="' + index + '" aria-label="Copy answer">Copy</button>' +
        '<button type="button" class="ai-msg-action" data-ai-action="regenerate" data-index="' + index + '">Regenerate</button>' +
        (m.incomplete ? '<button type="button" class="ai-msg-action ai-msg-action-primary" data-ai-action="continue" data-index="' + index + '">Continue answer</button>' : '') + '</div>';
      return '<div class="ai-msg ai-msg-ai"><span class="ai-msg-av"><img src="' + root() + 'assets/avatars/tutor.svg" alt=""></span><div class="ai-msg-content"><span class="ai-msg-label">NERDLYY AI</span><div class="ai-bubble">' + md(m.content) + '</div>' + actions + '</div></div>';
    }).join('');
    el.messages.querySelectorAll('[data-ai-action]').forEach(function (button) {
      button.addEventListener('click', function () {
        var index = Number(button.dataset.index);
        var message = state.messages[index];
        if (!message || message.role !== 'assistant' || state.pending) return;
        var action = button.dataset.aiAction;
        if (action === 'copy') {
          var copyText = message.content;
          var copied = function () { button.textContent = 'Copied'; setTimeout(function () { if (button.isConnected) button.textContent = 'Copy'; }, 1200); };
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(copyText).then(copied).catch(function () { selfCopyFallback(copyText, copied); });
          else selfCopyFallback(copyText, copied);
        } else if (action === 'regenerate') {
          var question = '';
          for (var j = index - 1; j >= 0; j--) if (state.messages[j].role === 'user') { question = state.messages[j].content; break; }
          if (!question) return;
          state.messages = state.messages.slice(0, index);
          persistHistory();
          renderMessages();
          sendQuestion(question, false);
        } else if (action === 'continue') {
          state.messages = state.messages.slice(0, index + 1);
          state.messages[index].incomplete = false;
          state.messages.push({ role: 'user', content: 'Continue the previous answer exactly where it stopped. Do not repeat earlier points; finish the explanation.' });
          persistHistory();
          renderMessages();
          sendQuestion(state.messages[state.messages.length - 1].content, false);
        }
      });
    });
    el.messages.scrollTop = el.messages.scrollHeight;
  }

  function renderSuggestions() {
    var suggestions = [
      ['Worked example', 'Show a step-by-step worked example for the main physics idea on this page, with units.', 'book'],
      ['Check my solution', 'I will share my solution. Check every step and identify the first mistake without skipping the reasoning.', 'check'],
      ['Quiz me', 'Quiz me on this topic one question at a time. Wait for my answer before revealing the solution.', 'quiz'],
      ['Hint only', 'Give me one useful hint about this topic, but do not reveal the complete answer yet.', 'simple'],
      ['Revision plan', 'Make a practical 20-minute revision plan for this topic with retrieval practice and a short self-test.', 'plan'],
      ['Explain this experiment', 'Explain the physics behind the experiment or model shown on this page, give its key equation and suggest one variable to change. Do not invent live measurements.', 'lab']
    ];
    el.suggest.innerHTML = '<div class="ai-suggest-heading"><span>Not sure where to start?</span><small>CHOOSE A PROMPT</small></div><div class="ai-suggest-grid">' + suggestions.map(function (s) {
      var icon = s[2] === 'book' ? '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21zM4 5.5v15M8 7h8M8 11h7"/>' :
        s[2] === 'check' ? '<path d="m5 12 4 4L19 6"/><circle cx="12" cy="12" r="9"/>' :
        s[2] === 'quiz' ? '<path d="M9.5 9a2.7 2.7 0 1 1 4.7 1.8c-1.1 1.1-2.2 1.3-2.2 3.2M12 18h.01"/><circle cx="12" cy="12" r="9"/>' :
        s[2] === 'plan' ? '<path d="M8 4h8M9 2h6v4H9zM6 5H4v16h16V5h-2M8 11h8M8 15h5"/>' :
        s[2] === 'lab' ? '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6A2 2 0 0 0 19 18l-5-9V3M8 16h8"/>' :
        '<path d="M12 3v18m-5-13h8.5a2.5 2.5 0 0 1 0 5H8.5a2.5 2.5 0 0 0 0 5H17"/>';
      return '<button type="button" class="ai-chip" data-q="' + esc(s[1]) + '"><span class="ai-chip-icon">' + svg(icon) + '</span><span class="ai-chip-copy"><strong>' + esc(s[0]) + '</strong><small>' + esc(s[1]) + '</small></span>' + svg('<path d="M5 12h14m-6-6 6 6-6 6"') + '</button>';
    }).join('') + '</div>';
    el.suggest.querySelectorAll('.ai-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        el.input.value = chip.dataset.q;
        updateSendButton();
        send();
      });
    });
  }

  function typingOn(label) {
    var d = document.createElement('div');
    d.className = 'ai-msg ai-msg-ai ai-typing';
    d.innerHTML = '<span class="ai-msg-av"><img src="' + root() + 'assets/avatars/tutor.svg" alt=""></span><div class="ai-msg-content"><span class="ai-msg-label">NERDLYY AI</span><div class="ai-bubble"><span class="ai-thinking-copy">' + (label || 'Thinking it through') + '</span><span class="ai-dot"></span><span class="ai-dot"></span><span class="ai-dot"></span></div></div>';
    el.messages.appendChild(d);
    el.messages.scrollTop = el.messages.scrollHeight;
    return d;
  }

  function responseJson(response) {
    return response.text().then(function (bodyText) {
      var data = null;
      try { data = JSON.parse(bodyText); } catch (e) { /* login page or non-JSON response */ }
      return { response: response, data: data };
    });
  }

  /* ---------- request sanitation (mirrors the server contract) ---------- */
  /* Build a request-safe copy of the conversation: clip model replies (older
     sessions legitimately hold answers longer than the question limit, incl.
     joined continuations) and drop the oldest history until the payload fits.
     Without this a single long AI answer made every FOLLOW-UP question fail
     validation forever, wedging the saved conversation. */
  var MAX_SEND_MESSAGES = 12;
  var MAX_USER_SEND_CHARS = 2000;
  var MAX_ASSISTANT_SEND_CHARS = 24000;
  var MAX_CONVO_SEND_CHARS = 48000;
  function sanitizeConvo(messages) {
    var out = [];
    for (var i = 0; i < messages.length; i++) {
      var m = messages[i];
      if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string') continue;
      var content = m.content.trim();
      if (!content) continue;
      if (m.role === 'assistant' && content.length > MAX_ASSISTANT_SEND_CHARS) content = content.slice(0, MAX_ASSISTANT_SEND_CHARS);
      if (m.role === 'user' && content.length > MAX_USER_SEND_CHARS) content = content.slice(0, MAX_USER_SEND_CHARS);
      out.push({ role: m.role, content: content });
    }
    var total = 0;
    for (var j = 0; j < out.length; j++) total += out[j].content.length;
    while (out.length > 1 && total > MAX_CONVO_SEND_CHARS) { total -= out[0].content.length; out.shift(); }
    return out.slice(-MAX_SEND_MESSAGES);
  }

  function friendlyApiError(status, data) {
    var message = data && typeof data.error === 'string' ? data.error : '';
    if (status === 400 && /between 1 and 2,000/i.test(message)) {
      return { title: 'That question is a bit too long', message: 'Questions can be up to 2,000 characters. Please shorten your question and send it again — your conversation is safe.' };
    }
    if (status === 400) {
      return { title: 'The AI could not accept that request', message: message || 'Try clearing the conversation (broom icon) and asking again.' };
    }
    if (status === 503 && /not configured|GROQ_API_KEY|AI_API_KEY/i.test(message)) {
      return { title: 'AI key not available to production', message: 'Check Supabase Dashboard → Edge Functions → Secrets: the name must be GROQ_API_KEY. Save it, redeploy the ai-teacher function (supabase functions deploy ai-teacher), then select Try again.' };
    }
    if (status === 503 && /provider-side 5xx|fallback-model|temporarily unavailable|still unavailable/i.test(message)) {
      return { title: 'The AI provider is temporarily busy', message: 'Nerdlyy already retried Groq and tried a fallback model. A 503 alone does not mean the key is invalid. Use Try again in a moment; if it persists, run scripts/check-groq-key.sh locally and check your Groq console quota/status.' };
    }
    if (status === 401 || status === 403) {
      return { title: 'The AI request was blocked', message: message || 'Check the Groq key permissions and this site’s origin/CORS settings.' };
    }
    if (status === 429) return { title: 'AI usage limit reached', message: message || 'Wait a little, then try again. Also check the Groq rate limits and quotas for your key.' };
    if (status === 502 || status === 504) return { title: 'The AI did not answer', message: message || 'Check the Supabase Edge Function logs (supabase functions logs ai-teacher) and verify GROQ_API_KEY, the model names and API access.' };
    if (message) return { title: 'The AI request failed', message: message };
    return { title: 'The server did not return AI data', message: 'A login page or unexpected response was returned instead of JSON. Check that the Supabase Edge Function is deployed and publicly reachable: supabase functions deploy ai-teacher.' };
  }

  /* ---------- v5 daily quota (client side) ---------- */
  function todayKey() { return new Date().toISOString().slice(0, 10); }
  function usedToday() {
    var u = readJSON('nerdlyy-ai-usage') || {};
    return (u.byDay && u.byDay[todayKey()]) || 0;
  }
  function isSignedIn() {
    try { var s = N.auth && N.auth.state && N.auth.state(); return !!(s && s.ready && s.user); }
    catch (e) { return false; }
  }
  function quotaLimit() { return isSignedIn() ? QUOTA_SIGNED_IN : QUOTA_ANON; }
  function quotaLeft() { return Math.max(0, quotaLimit() - usedToday()); }
  function quotaMessage() {
    var lim = quotaLimit();
    return 'You have used all ' + lim + ' free AI questions for today — the counter resets at midnight. ' +
      (isSignedIn() ? 'Your progress is safe; come back tomorrow.' : 'Sign in for a larger daily allowance.');
  }
  /* Resolve the signed-in user's JWT (null when signed out / offline). */
  function resolveUserToken() {
    try {
      var s = N.auth && N.auth.state && N.auth.state();
      if (!s || !s.ready || !s.user) return Promise.resolve(null);
      var c = N.auth._client && N.auth._client();
      if (!c || !c.auth || !c.auth.getSession) return Promise.resolve(null);
      return c.auth.getSession().then(function (r) {
        return (r && r.data && r.data.session && r.data.session.access_token) || null;
      }).catch(function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }

  /* One fetch with timeout + bounded retries. Returns {response, data} or throws.
     v5: the signed-in JWT rides in the JSON body (`userToken`) — never as a
     custom header (the Edge Function CORS allow-list broke that preflight).
     The endpoint is resolved through the failover chain before each call. */
  function callApi(body, opts) {
    opts = opts || {};
    /* v5 quota gate — every AI mode (chat/quiz/explain/grade/generate)
       passes through here, so one check covers everything. When the daily
       cap is reached, answer with a 429-shaped result so every caller's
       existing error path shows the friendly message. */
    if (quotaLeft() <= 0) {
      return Promise.resolve({
        response: { ok: false, status: 429 },
        data: { ok: false, error: quotaMessage(), quota: true }
      });
    }
    if (state.fairPlay) body.fairPlay = true;   /* v3.9 arena lock — every mode */
    var attempt = 0;
    function run(userToken) {
      attempt++;
      state.controller = new AbortController();
      var timer = setTimeout(function () {
        if (state.controller) state.controller.abort();
      }, opts.timeout || REQUEST_TIMEOUT);
      var subjectKey = (document.body && document.body.getAttribute('data-subject')) || 'general';
      var brainSessionKey = 'nerdlyy-brain-session-v1-' + subjectKey;
      var brainSessionId = '';
      try { brainSessionId = sessionStorage.getItem(brainSessionKey) || ''; } catch (e) { /* private mode */ }
      var outgoing = Object.assign(
        {},
        body,
        userToken ? { userToken: userToken } : {},
        brainSessionId ? { sessionId: brainSessionId } : {}
      );
      return fetch(aiEndpoint(), {
        method: 'POST',
        cache: 'no-store',
        credentials: 'same-origin',
        headers: aiHeaders({ 'content-type': 'application/json', 'accept': 'application/json' }),
        body: JSON.stringify(outgoing),
        signal: state.controller.signal
      }).then(responseJson).then(function (result) {
        clearTimeout(timer);
        try {
          if (result && result.data && typeof result.data.sessionId === 'string') {
            sessionStorage.setItem(brainSessionKey, result.data.sessionId);
          }
        } catch (e) { /* one-page session still works without storage */ }
        /* One quiet retry for transient network-level failures (no response
           object at all) and for 502/504/503 gateway blips on attempt 1.
           A 404 (function not deployed) or a 503 "not configured" is NOT
           worth retrying on the same endpoint — switch endpoints once
           instead (v5 failover to the legacy /api/ai-teacher route). */
        var dead = !!(result && result.response &&
          ((result.response.status === 404) ||
           (result.response.status === 503 && /not configured|not deployed/i.test(String((result.data && result.data.error) || '')))));
        var transient = dead || (!result || !result.response) ||
          [502, 503, 504].indexOf(result.response.status) !== -1;
        if (transient && attempt <= MAX_RETRIES && !opts.noRetry) {
          if (dead && supabaseAI() && legacyAI() && rememberedEndpoint() !== 'legacy') {
            rememberEndpoint('legacy');
            attempt = MAX_RETRIES;   /* allow exactly one call on the new endpoint */
          }
          return new Promise(function (resolve) { setTimeout(resolve, 700 * attempt); }).then(function () { return run(userToken); });
        }
        return result;
      }, function (err) {
        clearTimeout(timer);
        if (err && err.name === 'AbortError' && attempt <= MAX_RETRIES && !opts.noRetry) {
          return new Promise(function (resolve) { setTimeout(resolve, 700 * attempt); }).then(function () { return run(userToken); });
        }
        throw err;
      });
    }
    return resolveUserToken().then(function (tok) {
      return resolveEndpoint().then(function () { return run(tok); });
    });
  }

  function send() {
    if (state.pending) return;
    var text = el.input.value.trim().slice(0, 2000);
    if (!text) return;
    if (state.available !== true) {
      checkAvailability(true).then(function (ok) {
        if (ok) sendQuestion(text, true);
        else {
          showConnectionIssue('Sign in or reconnect to NOVA', 'NOVA uses your Nerdlyy account and the current learning service. Sign in at Nerdlyy, then return here and choose Try again.');
          el.input.focus();
        }
      });
      return;
    }
    sendQuestion(text, true);
  }

  function sendQuestion(text, addUserMessage, opts) {
    if (state.pending) return;
    if (addUserMessage) {
      el.input.value = '';
      el.input.style.height = 'auto';
      state.messages.push({ role: 'user', content: text });
      state.messages = state.messages.slice(-MAX_MESSAGES);
      persistHistory();
      renderMessages();
      updateSendButton();
    }
    hideConnectionIssue();
    var typing = typingOn();
    setInputBusy(true);
    state.inFlightQuestion = text;
    persistPending({ q: text, at: Date.now() });   // survives navigation mid-answer
    trackUsage('ask');
    // The API contract allows at most 12 messages; sanitize (clip long model
    // replies, trim oldest history) so the request always passes validation.
    var convo = sanitizeConvo(state.messages.slice(-12));
    callApi({ messages: convo, context: pageContext() }).then(function (result) {
      typing.remove();
      setInputBusy(false);
      state.inFlightQuestion = null;
      persistPending(null);
      var d = result.data;
      if (result.response.ok && d && d.ok && d.reply) {
        state.lastFailedText = '';
        state.messages.push({ role: 'assistant', content: d.reply, incomplete: !!d.incomplete });
        state.messages = state.messages.slice(-MAX_MESSAGES);
        persistHistory();
        renderMessages();
        hideConnectionIssue();
        updateStatus('online', 'AI online');
      } else {
        state.lastFailedText = text;
        var error = friendlyApiError(result.response.status, d);
        showConnectionIssue(error.title, error.message);
        var needsSetup = result.response.status === 503 && /not configured|GROQ_API_KEY|AI_API_KEY/i.test((d && d.error) || '');
        updateStatus(needsSetup ? 'offline' : 'degraded', needsSetup ? 'Needs setup' : (result.response.status === 503 ? 'Provider busy' : 'Issue detected'));
        trackUsage('error');
      }
      el.input.focus();
      updateSendButton();
    }).catch(function () {
      typing.remove();
      setInputBusy(false);
      state.inFlightQuestion = null;
      persistPending(null);
      state.lastFailedText = text;
      showConnectionIssue('Could not reach the AI server', 'Check your connection and confirm that the production domain is public. Then choose Try again — your question is kept.');
      updateStatus('offline', 'Offline');
      trackUsage('error');
      el.input.focus();
      updateSendButton();
    });
  }

  /* If a question was left hanging when the user navigated to this page,
     offer to continue it automatically — this is what makes the AI feel
     like it "follows" the student across the site. */
  function resumePending() {
    var p = readJSON(PENDING_KEY);
    if (!p || typeof p.q !== 'string' || !p.q.trim()) return;
    if (!p.at || Date.now() - p.at > PENDING_TTL) { persistPending(null); return; }

    /* The user message is persisted before the network request. When navigation
       interrupts that request, the last message is therefore usually the exact
       pending question. Retry it without appending a duplicate; clear the marker
       only when a matching assistant response already exists. */
    var matchIndex = -1;
    for (var i = state.messages.length - 1; i >= 0; i--) {
      if (state.messages[i].role === 'user' && state.messages[i].content === p.q) {
        matchIndex = i;
        break;
      }
    }
    var alreadyAnswered = false;
    if (matchIndex >= 0) {
      for (var j = matchIndex + 1; j < state.messages.length; j++) {
        if (state.messages[j].role === 'assistant') { alreadyAnswered = true; break; }
      }
    }
    if (alreadyAnswered) { persistPending(null); return; }

    var addUserMessage = matchIndex < 0;
    var notice = 'Continuing your question from the previous page…';
    function deliver() {
      persistPending(null);
      renderMessages(notice);
      sendQuestion(p.q, addUserMessage);
    }
    if (state.available !== true) {
      checkAvailability(true).then(function (ok) {
        if (ok) deliver();
        else {
          persistPending(null);
          state.lastFailedText = p.q;
          renderMessages();
          showConnectionIssue('Sign in or reconnect to NOVA', 'Your last question could not be delivered. Sign in at Nerdlyy if needed, then use Try again.');
        }
      });
      return;
    }
    deliver();
  }

  function clearChat() {
    state.messages = [];
    state.lastFailedText = '';
    persistHistory();
    persistPending(null);
    renderMessages();
    hideConnectionIssue();
    el.input.focus();
  }

  function checkAvailability(force) {
    if (!force && state.available !== null) return Promise.resolve(state.available);
    if (state.checking) return state.checking;
    updateStatus('checking', 'Checking');
    state.checking = resolveEndpoint().then(function () {
      return fetch(aiEndpoint(), {
        method: 'GET', cache: 'no-store', headers: aiHeaders({ 'accept': 'application/json' })
      }).then(responseJson);
    }).then(function (result) {
      var d = result.data;
      var ok = !!(result.response.ok && d && d.ok === true && d.service === 'ai-teacher');
      state.available = ok;
      if (ok) {
        updateStatus('online', 'API ready');
        hideConnectionIssue();
        el.input.placeholder = 'Ask a physics or maths question…';
      } else {
        var err = friendlyApiError(result.response.status, d);
        var needsSetup = result.response.status === 503 && /not configured|GROQ_API_KEY|AI_API_KEY/i.test((d && d.error) || '');
        updateStatus(needsSetup ? 'offline' : 'degraded', needsSetup ? 'Needs setup' : (result.response.status === 503 ? 'Provider busy' : 'Unavailable'));
        showConnectionIssue(err.title, err.message);
        el.input.placeholder = 'Write your question here…';
      }
      return ok;
    }).catch(function () {
      state.available = false;
      updateStatus('offline', 'Offline');
      showConnectionIssue('Could not reach the AI server',
        'The AI endpoint could not be reached. Check your connection and that the Supabase Edge Function ai-teacher is deployed, then try again.');
      return false;
    }).then(function (ok) {
      state.checking = null;
      updateSendButton();
      return ok;
    });
    return state.checking;
  }

  /* ---------- usage tracking (device-local, shown in Profile + Admin) ---------- */
  function trackUsage(kind) {
    try {
      if (kind === 'ask' && N.progress && N.progress.recordEvent) N.progress.recordEvent('ai-ask');
      var d = readJSON('nerdlyy-ai-usage') || { count: 0, errors: 0, byDay: {}, lastAt: 0 };
      var day = new Date().toISOString().slice(0, 10);
      if (kind === 'ask') { d.count = (d.count || 0) + 1; d.byDay[day] = (d.byDay[day] || 0) + 1; d.lastAt = Date.now(); }
      if (kind === 'error') d.errors = (d.errors || 0) + 1;
      if (d.byDay && Object.keys(d.byDay).length > 60) {
        var keys = Object.keys(d.byDay).sort();
        while (keys.length > 60) delete d.byDay[keys.shift()];
      }
      storeSet('nerdlyy-ai-usage', JSON.stringify(d));
    } catch (e) { /* storage unavailable */ }
  }

  /* ---------- AI Quiz Generator (mode:"quiz" — strict JSON from the API) ---------- */
  function generateQuiz(topicName, onDone, onFail) {
    if (state.pending) { if (onFail) onFail('busy'); return; }
    state.pending = true;
    trackUsage('ask');
    callApi({
      mode: 'quiz',
      payload: { topic: String(topicName || 'general physics').slice(0, 120), level: 'Punjab Board Grade 11 / ICS Part-1', count: 5 },
      messages: [{ role: 'user', content: 'Generate ' + 5 + ' multiple-choice practice questions on "' + String(topicName || 'general physics') + '".' }],
      context: pageContext()
    }, { noRetry: false }).then(function (result) {
      state.pending = false;
      var d = result.data;
      if (result.response.ok && d && d.ok && Array.isArray(d.questions) && d.questions.length) {
        if (onDone) onDone(d.questions);
      } else if (onFail) {
        var err = friendlyApiError(result.response.status, d);
        onFail(err.message || 'The AI could not generate questions right now.');
      }
    }).catch(function () {
      state.pending = false;
      trackUsage('error');
      if (onFail) onFail('Could not reach the AI server. Check your connection and try again.');
    });
  }

  /* ---------- AI Challenge Grader (mode:"grade" — flexible second opinion) ----------
     Used by the Labs challenge page when the strict judge fails tests that a
     human teacher might pass (formatting, case of a single word, 13 vs 13.0).
     The server returns VALIDATED JSON verdicts — never raw model text. */
  function gradeChallenge(payload) {
    return callApi({
      mode: 'grade',
      payload: payload || {},
      messages: [{ role: 'user', content: 'Review my solution against the failing tests.' }],
      context: pageContext()
    }, { noRetry: false, timeout: 30000 }).then(function (result) {
      var d = result && result.data;
      if (result && result.response && result.response.ok && d && d.ok && d.review && d.review.tests) {
        trackUsage('ask');
        return { ok: true, review: d.review };
      }
      trackUsage('error');
      var err = friendlyApiError(result && result.response ? result.response.status : 0, d);
      return { ok: false, error: err.message || 'The AI review could not run right now. Please try again.' };
    }).catch(function () {
      trackUsage('error');
      return { ok: false, error: 'Could not reach the AI server. Check your connection and try again.' };
    });
  }

  /* ---------- Arena Challenge Forge (v3.9, mode:"generate") ----------
     The multiplayer Arena asks the AI to write a brand-new Python challenge
     (statement + starter + exact-output tests + hint). The server validates
     the JSON shape strictly before it can reach a live match. */
  function generateArenaChallenge(opts) {
    opts = opts || {};
    return callApi({
      mode: 'generate',
      payload: { difficulty: String(opts.difficulty || 'easy').slice(0, 40), topic: String(opts.topic || '').slice(0, 160) },
      messages: [{ role: 'user', content: 'Generate one arena challenge.' }],
      context: ''
    }, { noRetry: false, timeout: Number(opts.timeout) || 45000 }).then(function (result) {
      var d = result && result.data;
      if (result && result.response && result.response.ok && d && d.ok && d.challenge && Array.isArray(d.challenge.tests)) {
        trackUsage('ask');
        state.available = true;
        return { ok: true, challenge: d.challenge };
      }
      trackUsage('error');
      state.available = false;   /* v5.5: the Arena fast-path skips the AI next time */
      var err = friendlyApiError(result && result.response ? result.response.status : 0, d);
      return { ok: false, error: err.message || 'The AI forge could not create a challenge right now. Use the pool instead.' };
    }).catch(function () {
      trackUsage('error');
      state.available = false;
      return { ok: false, error: 'Could not reach the AI forge. Check your connection — or pick a challenge from the pool.' };
    });
  }

  function openPanel() {
    el.panel.hidden = false;
    el.launcher.setAttribute('aria-expanded', 'true');
    storeSet(OPEN_KEY, '1');
    restoreHistory();
    checkAvailability(false);
    el.input.focus();
  }
  function closePanel() {
    el.panel.hidden = true;
    el.launcher.setAttribute('aria-expanded', 'false');
    storeRemove(OPEN_KEY);
  }
  function togglePanel() { el.panel.hidden ? openPanel() : closePanel(); }

  function boot() {
    if (document.getElementById('ai-panel')) return;
    buildWidget();
    try { if (storeGet(OPEN_KEY) === '1') openPanel(); } catch (e) { /* ignore */ }
    /* Restore a conversation interrupted by navigation (the "AI stopped when
       I opened another page" fix) — a short delay keeps the page responsive. */
    setTimeout(resumePending, 350);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  N.aiTeacher = {
    open: function (question) {
      if (el.panel && el.panel.hidden) openPanel();
      if (question) { el.input.value = question; updateSendButton(); el.input.focus(); }
    },
    ask: function (question) {
      openPanel();
      if (question) { el.input.value = question; updateSendButton(); send(); }
    },
    generateQuiz: generateQuiz,
    gradeChallenge: gradeChallenge,
    generateArenaChallenge: generateArenaChallenge,
    isAvailable: function () { return state.available; },   /* v5.5: true / false / null (unknown) */
    setFairPlay: setFairPlay,
    isFairPlay: function () { return !!state.fairPlay; },
    usage: function () { return readJSON('nerdlyy-ai-usage') || { count: 0, errors: 0, byDay: {}, lastAt: 0 }; },
    quota: function () {
      var used = usedToday(), limit = quotaLimit();
      return { used: used, limit: limit, left: Math.max(0, limit - used), signedIn: isSignedIn() };
    },
    isChecking: function () { return !!state.checking; }
  };
})(window.NERDLYY = window.NERDLYY || {});
