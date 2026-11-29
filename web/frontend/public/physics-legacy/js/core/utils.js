/* Nerdlyy — core utilities: icons, formatting, DOM helpers, toasts.
   No dependencies. Safe over file:// . */
(function (N) {
  'use strict';

  /* ---------- SVG icon set (inline, stroke-based) ---------- */
  var ICONS = {
    atom: '<circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none"/><ellipse cx="12" cy="12" rx="10" ry="4.2"/><ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(120 12 12)"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19a2 2 0 0 1 2-2h13"/>',
    flask: '<path d="M10 2v6L4.5 18a2 2 0 0 0 1.8 3h11.4a2 2 0 0 0 1.8-3L14 8V2"/><path d="M8.5 2h7"/><path d="M7 15h10"/>',
    play: '<path d="M7 4.5v15l12-7.5z"/>',
    pause: '<path d="M7 4h3v16H7zM14 4h3v16h-3z"/>',
    reset: '<path d="M3 12a9 9 0 1 0 2.6-6.3L3 8"/><path d="M3 3v5h5"/>',
    arrow: '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
    check: '<path d="M4 12.5l5 5L20 6.5"/>',
    chart: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="M7 15l4-5 3 3 5-7"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 8h.01"/><path d="M12 11v6"/>',
    warn: '<path d="M12 3L2 20h20z"/><path d="M12 9v5"/><path d="M12 17.5h.01"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/>',
    bolt: '<path d="M13 2L4 14h6l-1 8 9-12h-6z"/>',
    orbit: '<circle cx="12" cy="12" r="3"/><path d="M19.3 8.2c2 3.6-1.3 8.8-7.3 11.6S.7 20.6 1.7 16.9" transform="translate(1.5 0)"/>',
    camera: '<path d="M3 8h3l2-3h8l2 3h3v12H3z"/><circle cx="12" cy="13" r="3.5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
    ask: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3a2.6 2.6 0 0 1 5.1.6c0 1.7-2.6 2.2-2.6 3.6"/><path d="M12 17h.01"/>'
  };

  function icon(name, cls) {
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      (ICONS[name] || '') + '</svg>';
  }

  /* ---------- DOM helpers ---------- */
  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === 'class') e.className = attrs[k];
      else if (k === 'text') e.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    }
    if (html != null) e.innerHTML = html;
    return e;
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- Number formatting ---------- */
  function fmt(v, digits) {
    if (v == null || !isFinite(v)) return '—';
    var d = digits == null ? 2 : digits;
    var a = Math.abs(v);
    if (a !== 0 && (a < 0.001 || a >= 1e6)) return sci(v, 3);
    var s = v.toFixed(d);
    if (s.indexOf('.') >= 0) s = s.replace(/\.?0+$/, '');
    return s;
  }
  function sci(v, digits) {
    if (v == null || !isFinite(v)) return '—';
    if (v === 0) return '0';
    var d = digits == null ? 3 : digits;
    var exp = Math.floor(Math.log10(Math.abs(v)));
    var mant = v / Math.pow(10, exp);
    var m = mant.toFixed(d).replace(/\.?0+$/, '');
    return m + ' \u00d7 10<sup>' + exp + '</sup>';
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------- Toasts ---------- */
  function toastZone() {
    var z = $('.toast-zone');
    if (!z) { z = el('div', { 'class': 'toast-zone' }); document.body.appendChild(z); }
    return z;
  }
  function toast(msg, kind, ms) {
    try {
      var z = toastZone();
      var ic = kind === 'ok' ? 'check' : kind === 'err' ? 'warn' : kind === 'warn' ? 'warn' : 'info';
      var t = el('div', { 'class': 'toast ' + (kind || '') , role: 'status' }, icon(ic) + '<span>' + msg + '</span>');
      z.appendChild(t);
      setTimeout(function () { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; }, ms || 3200);
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, (ms || 3200) + 350);
    } catch (e) { /* non-fatal */ }
  }

  /* ---------- Canvas helpers (DPR-correct sizing) ---------- */
  function fitCanvas(canvas) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = canvas.getBoundingClientRect();
    var w = Math.max(80, Math.round(rect.width)), h = Math.max(60, Math.round(rect.height));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr; canvas.height = h * dpr;
    }
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h, dpr: dpr };
  }

  /* ---------- Misc ---------- */
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function deg2rad(d) { return d * Math.PI / 180; }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- UI motion (lightweight, reduced-motion aware) ----------
     Adds: scroll-reveal for cards/stats, header scroll shadow, count-in
     free. Elements stay fully visible when JS is off — arming classes are
     added from JS only, so no-JS users never see hidden content. */
  function motion() {
    /* DOM-less environments (Node test sandboxes) simply skip the polish. */
    if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return;
    var reduce = false;
    try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* ignore */ }
    if (reduce) return;

    /* header shadow once the page scrolls */
    var header = $('.site-header');
    if (header) {
      var hs = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
      window.addEventListener('scroll', hs, { passive: true });
      hs();
    }

    /* reveal cards & stats once when they enter the viewport */
    var targets = $$('.grid-cards > .card, .stat-row .stat');
    if (!targets.length || !('IntersectionObserver' in window)) return;
    targets.forEach(function (t, i) {
      t.classList.add('reveal-armed');
      t.style.transitionDelay = Math.min(240, (i % 6) * 45) + 'ms';
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('reveal-in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    targets.forEach(function (t) { io.observe(t); });
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', motion);
    else motion();
  }

  N.utils = {
    icon: icon, el: el, $: $, $$: $$,
    fmt: fmt, sci: sci, pad2: pad2,
    toast: toast, fitCanvas: fitCanvas,
    clamp: clamp, deg2rad: deg2rad, esc: esc
  };

  /* ---------- v5 production error guard ----------
     Nerdlyy is a production site: unexpected crashes must be logged with
     enough context to debug from the console, but students must never see
     a stack trace or a wall of alerts. The guard:
       • tags every error in the console ("nerdlyy:") with page + message;
       • keeps a small per-session counter;
       • if errors repeat, surfaces ONE quiet toast pointing at the Feedback
         feedback button (once per session — never nagging);
       • never throws, never blocks, never touches existing flows. */
  (function installErrorGuard() {
    if (typeof window === 'undefined' || window.__nerdlyyErrorGuard) return;
    /* Node test environments mock a bare window without addEventListener —
       the guard must simply not exist there. */
    if (typeof window.addEventListener !== 'function') return;
    window.__nerdlyyErrorGuard = true;
    var count = 0, toldOnce = false;
    function tag() { return 'nerdlyy: [' + (location.pathname.split('/').pop() || 'index') + ']'; }
    function note(kind, detail) {
      count++;
      try { console.warn(tag(), kind, detail); } catch (e) { /* console blocked */ }
      if (!toldOnce && count >= 3 && typeof document !== 'undefined') {
        toldOnce = true;
        try {
          setTimeout(function () {
            if (N.utils && N.utils.toast) {
              N.utils.toast('A part of this page hit a snag and was contained. If something looks off, tap the Feedback button to tell us what happened.', 'warn', 8000);
            }
          }, 1200);
        } catch (e) { /* never break the page here */ }
      }
    }
    window.addEventListener('error', function (ev) {
      /* Resource load failures (img/script/css) have no error.message —
         they are noisy but harmless; skip them. */
      if (ev && ev.target && (ev.target.tagName === 'IMG' || ev.target.tagName === 'SCRIPT' || ev.target.tagName === 'LINK')) return;
      note('error', ev && (ev.message + (ev.lineno ? ' @' + ev.lineno + ':' + (ev.colno || 0) : '')) || 'unknown');
    }, true);
    window.addEventListener('unhandledrejection', function (ev) {
      var r = ev && ev.reason;
      note('unhandled promise', (r && (r.message || String(r))) || 'unknown rejection');
    });
  })();
})(window.NERDLYY = window.NERDLYY || {});
