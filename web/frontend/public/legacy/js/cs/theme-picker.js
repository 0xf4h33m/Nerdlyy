/* Nerdlyy CS — custom IDE theme picker (v3.8).
   WHY: the native <select> popup is painted by the OS, and with dark themes
   active (Monokai was the report) Chrome/Edge could render option group
   labels and entries with unreadable colors — white-on-white text inside
   the theme selector. CSS can style <option> but NOT the popup reliably.

   FIX: a fully custom dropdown panel built from the IDE's own CSS variables,
   so every theme — all 17 — paints it correctly by construction, in both
   the Playground IDE and the Challenge IDE, including while fullscreen
   (the panel lives inside the fullscreened #pg-ide subtree).

   HOW: N.themePicker.enhance(nativeSelect) keeps the <select> as the source
   of truth (its value + its 'change' event still drive the existing page
   code unchanged) and adds a styled button + panel next to it.

   Keyboard: Enter/Space/↓ open · ↑/↓ move · Enter select · Esc close ·
   type-ahead jumps · Tab closes. Click-outside closes. */
(function (N) {
  'use strict';

  /* shell · text · accent per theme id — mirrors the --ide-* palettes in
     css/ide-upgrades.css (kept in sync; the swatch preview only). */
  var SWATCH = {
    'nerdlyy':          ['#1e1e1e', '#d4d4d4', '#007acc'],
    'catppuccin':       ['#1e1e2e', '#cdd6f4', '#89b4fa'],
    'gruvbox':          ['#282828', '#ebdbb2', '#fabd2f'],
    'rose-pine':        ['#191724', '#e0def4', '#c4a7e7'],
    'ayu':              ['#0b0e14', '#bfbdb6', '#ffb454'],
    'kanagawa':         ['#1f1f28', '#dcd7ba', '#7e9cd8'],
    'everforest':       ['#2d353b', '#d3c6aa', '#a7c080'],
    'monokai':          ['#272822', '#f8f8f2', '#a6e22e'],
    'dracula':          ['#282a36', '#f8f8f2', '#bd93f9'],
    'nord':             ['#2e3440', '#d8dee9', '#88c0d0'],
    'one-dark':         ['#282c34', '#abb2bf', '#61afef'],
    'tokyo':            ['#1a1b26', '#c0caf5', '#7aa2f7'],
    'github-dark':      ['#0d1117', '#e6edf3', '#2f81f7'],
    'solarized':        ['#002b36', '#839496', '#2aa198'],
    'high-contrast':    ['#000000', '#ffffff', '#ffea00'],
    'github':           ['#ffffff', '#24292f', '#0969da'],
    'solarized-light':  ['#fdf6e3', '#586e75', '#268bd2']
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* Reads the native select's optgroups/options so page code stays the
     single source of truth for the theme list. */
  function readOptions(select) {
    var groups = [];
    var kids = select.children;
    for (var i = 0; i < kids.length; i++) {
      var el = kids[i];
      if (el.tagName === 'OPTGROUP') {
        groups.push({ label: el.getAttribute('label') || '', options: optionList(el.querySelectorAll('option')) });
      } else if (el.tagName === 'OPTION') {
        groups.push({ label: '', options: optionList([el]) });
      }
    }
    return groups;
  }
  function optionList(nodes) {
    var out = [];
    for (var i = 0; i < nodes.length; i++) {
      var o = nodes[i];
      out.push({ value: o.value, label: o.textContent || o.value });
    }
    return out;
  }

  function dots(themeId) {
    var c = SWATCH[themeId] || ['#333', '#ccc', '#888'];
    return '<span class="tp-swatch" aria-hidden="true">' +
      '<i style="background:' + c[0] + '"></i><i style="background:' + c[2] + '"></i><i style="background:' + c[1] + '"></i>' +
      '</span>';
  }

  function enhance(select, opts) {
    opts = opts || {};
    if (!select || select.dataset.tpBound) return null;
    select.dataset.tpBound = '1';

    var groups = readOptions(select);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tp-btn';
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    btn.title = 'Editor theme';

    var panel = document.createElement('div');
    panel.className = 'tp-panel';
    panel.hidden = true;
    panel.setAttribute('role', 'listbox');
    panel.setAttribute('aria-label', 'Editor theme');

    var items = [];   /* {el, value, label} for keyboard nav */

    function labelFor(value) {
      for (var g = 0; g < groups.length; g++) {
        for (var i = 0; i < groups[g].options.length; i++) {
          if (groups[g].options[i].value === value) return groups[g].options[i].label;
        }
      }
      return value;
    }
    function syncButton() {
      var v = select.value;
      btn.innerHTML = dots(v) + '<span class="tp-btn-label">' + esc(labelFor(v)) + '</span>' +
        '<span class="tp-caret" aria-hidden="true">▾</span>';
    }

    function buildPanel() {
      panel.innerHTML = '';
      items = [];
      var current = select.value;
      groups.forEach(function (g) {
        if (g.label) {
          var head = document.createElement('div');
          head.className = 'tp-group';
          head.textContent = g.label;
          panel.appendChild(head);
        }
        g.options.forEach(function (o) {
          var item = document.createElement('button');
          item.type = 'button';
          item.className = 'tp-opt' + (o.value === current ? ' tp-current' : '');
          item.setAttribute('role', 'option');
          item.setAttribute('aria-selected', o.value === current ? 'true' : 'false');
          item.innerHTML = dots(o.value) + '<span class="tp-opt-label">' + esc(o.label) + '</span>' +
            (o.value === current ? '<span class="tp-check" aria-hidden="true">✓</span>' : '');
          item.addEventListener('click', function () { choose(o.value); });
          panel.appendChild(item);
          items.push({ el: item, label: o.label.toLowerCase() });
        });
      });
    }

    function open() {
      buildPanel();
      panel.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      var cur = panel.querySelector('.tp-current');
      if (cur) cur.scrollIntoView({ block: 'nearest' });
      setTimeout(function () {
        document.addEventListener('pointerdown', outside, true);
      }, 0);
    }
    function close(refocus) {
      if (panel.hidden) return;
      panel.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      document.removeEventListener('pointerdown', outside, true);
      if (refocus) btn.focus();
    }
    function outside(e) {
      var wrap = btn.parentNode;
      if (wrap && !wrap.contains(e.target)) close(false);
    }
    function choose(value) {
      if (select.value !== value) {
        select.value = value;
        /* existing page listeners (applyTheme etc.) keep working unchanged */
        select.dispatchEvent(new Event('change', { bubbles: false }));
      }
      syncButton();
      close(true);
    }

    /* keyboard */
    var activeIdx = -1;
    function setActive(idx) {
      if (!items.length) return;
      if (activeIdx >= 0 && items[activeIdx]) items[activeIdx].el.classList.remove('tp-active');
      activeIdx = Math.max(0, Math.min(items.length - 1, idx));
      items[activeIdx].el.classList.add('tp-active');
      items[activeIdx].el.scrollIntoView({ block: 'nearest' });
    }
    btn.addEventListener('keydown', function (e) {
      if (panel.hidden) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          open();
          activeIdx = -1;
          for (var i = 0; i < items.length; i++) if (items[i].el.classList.contains('tp-current')) { setActive(i); break; }
          if (activeIdx < 0) setActive(e.key === 'ArrowUp' ? items.length - 1 : 0);
        }
        return;
      }
      if (e.key === 'Escape') { e.preventDefault(); close(true); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); setActive(activeIdx < 0 ? 0 : activeIdx + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(activeIdx < 0 ? items.length - 1 : activeIdx - 1); }
      else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (activeIdx >= 0 && items[activeIdx]) { /* choose the highlighted item's value */
          var optLabel = items[activeIdx].el.querySelector('.tp-opt-label');
          var all = groups.reduce(function (a, g) { return a.concat(g.options); }, []);
          for (var j = 0; j < all.length; j++) {
            if (optLabel && all[j].label === optLabel.textContent) { choose(all[j].value); return; }
          }
        }
        close(true);
      } else if (e.key === 'Tab') { close(false); }
      else if (/^[a-z0-9]$/i.test(e.key)) {
        /* type-ahead: jump to the next option starting with the key */
        var k = e.key.toLowerCase();
        for (var n = 1; n <= items.length; n++) {
          var idx = (activeIdx + n) % items.length;
          if (items[idx].label.charAt(0) === k) { setActive(idx); break; }
        }
      }
    });

    btn.addEventListener('click', function () { panel.hidden ? open() : close(true); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panel.hidden) close(true);
    });

    /* DOM: wrap button + panel right after the (visually hidden) select */
    var wrap = document.createElement('span');
    wrap.className = 'tp-wrap';
    select.parentNode.insertBefore(wrap, select.nextSibling);
    wrap.appendChild(btn);
    wrap.appendChild(panel);
    /* keep the native select functional for a11y/semantics but out of sight */
    select.classList.add('tp-native');

    select.addEventListener('change', syncButton);
    if (opts.onChange) select.addEventListener('change', function () { opts.onChange(select.value); });
    syncButton();

    return {
      button: btn,
      panel: panel,
      refresh: syncButton,
      close: function () { close(false); }
    };
  }

  N.themePicker = { enhance: enhance, SWATCH: SWATCH };
})(window.NERDLYY = window.NERDLYY || {});
