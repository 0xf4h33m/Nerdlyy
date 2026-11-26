/* Nerdlyy Physics Playground — page UI wiring.
   The page is organised around guided experiment benches: a launcher overlay
   picks a bench, a floating guide card walks the user through it, and the
   catalogue lives in a slide-in drawer so the 3D lab stays the hero.
   All DOM building is plain; styling comes from css/playground.css. */
(function (N) {
  'use strict';

  var P = N.playground = N.playground || {};

  function $(sel, root) { return (root || document).querySelector(sel); }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function PlaygroundUI(engine) {
    this.engine = engine;
    this.terminal = null;
    this.mode = 'translate';
    this.wireMode = false;
    this._catOpen = false;
    this.activeExperiment = null;
    /* Simple mode default: ON for first-time visitors, remembered afterwards */
    try { this.simpleMode = localStorage.getItem('nerdlyy.playground.simple') !== '0'; }
    catch (e) { this.simpleMode = true; }
    this._build();
    this._bindEngineEvents();
    this._bindKeyboard();
  }

  var ICON_EXPAND =
    '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3"/></svg>';
  var ICON_COMPRESS =
    '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3"/></svg>';


  // Quick-start setups reuse the existing staged benches and lab links.
  // They guide the learner; quantitative measurements are only claimed where the linked lab/solver provides them.
  /* The canonical readymade-experiment list lives in js/playground/experiments.js
     (12 balanced one-click experiments). The bench launcher below renders the
     same list — one source of truth, plain-language prompts. */
  var QUICK_EXPERIMENTS = P.experiments.all();

  PlaygroundUI.prototype._build = function () {
    var self = this;
    var E = this.engine;

    /* ---------- toolbar ---------- */
    var bar = $('#pg-toolbar');
    bar.innerHTML = '';
    function tbtn(id, label, title, fn, toggle) {
      var b = el('button', 'pg-btn' + (toggle ? ' pg-toggle' : ''), label);
      b.id = id;
      b.title = title;
      b.addEventListener('click', fn);
      bar.appendChild(b);
      return b;
    }
    this.btnBenches = tbtn('pg-benches-menu', '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 6h18M3 12h18M3 18h18"/></svg> Benches', 'Switch experiment bench (B)', function () { self.showLauncher(); });
    this.btnBenches.classList.add('pg-brand-btn');
    this.btnExperiments = tbtn('pg-experiments-menu', '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6A2 2 0 0 0 19 18l-5-9V3M8 16h8"/></svg> Experiments', '12 ready-made experiments — one click each', function () { self.showExperiments(); });
    this.btnExperiments.classList.add('pg-brand-btn');
    this.btnExperiments.style.background = 'linear-gradient(180deg,#2FA98C,#1E9E7B)';
    this.btnExperiments.style.borderColor = 'rgba(30,158,123,.5)';
    this.btnExperiments.style.color = '#fff';
    this.btnCatalogue = tbtn('pg-cat-toggle', '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg> Add models', 'Open the model catalogue (A)', function () { self.toggleCatalogue(); });
    bar.appendChild(el('span', 'pg-sep'));
    this.btnTranslate = tbtn('pg-mode-translate', 'Move <kbd>G</kbd>', 'Move (G)' , function () { self.setMode('translate'); });
    this.btnRotate = tbtn('pg-mode-rotate', 'Rotate <kbd>R</kbd>', 'Rotate (R)' , function () { self.setMode('rotate'); });
    this.btnScale = tbtn('pg-mode-scale', 'Scale <kbd>S</kbd>', 'Scale (S)' , function () { self.setMode('scale'); });
    this.btnWire = tbtn('pg-mode-wire', 'Wire', 'Wire mode: connect terminals (W)', function () { self.setWireMode(!self.wireMode); });
    bar.appendChild(el('span', 'pg-sep'));
    tbtn('pg-dup', 'Duplicate', 'Duplicate selection (Ctrl+D)', function () {
      var s = E.getSelected(); if (s) E.duplicateObject(s.userData.objectId);
    });
    var delBtn = tbtn('pg-del', 'Delete <kbd>X</kbd>', 'Delete selected object (X)', function () {
      var s = E.getSelected();
      if (s) { E.deleteObject(s.userData.objectId); self.toast('Object deleted · Ctrl+Z to undo', 'ok'); }
      else self.toast('Select an object first', 'err');
    });
    delBtn.classList.add('pg-delete-btn');
    bar.appendChild(el('span', 'pg-sep'));
    tbtn('pg-undo', '↶', 'Undo (Ctrl+Z)', function () { var r = E.undo(); if (r.error) self.toast(r.error, 'err'); });
    tbtn('pg-redo', '↷', 'Redo (Ctrl+Y)', function () { var r = E.redo(); if (r.error) self.toast(r.error, 'err'); });
    bar.appendChild(el('span', 'pg-sep'));
    var snap = el('label', 'pg-check', '<input type="checkbox" id="pg-snap" checked> snap');
    bar.appendChild(snap);
    $('#pg-snap', bar).addEventListener('change', function () {
      E.snapTranslate = this.checked ? 0.05 : 0;
      E.snapRotateDeg = this.checked ? 15 : 0;
      E.dragSnap = this.checked ? 0.01 : 0;
      E.gizmo.snapTranslate = E.snapTranslate;
      E.gizmo.snapRotateDeg = E.snapRotateDeg;
    });
    this.btnGrid = tbtn('pg-grid', 'Grid', 'Toggle grid (Shift+G)', function () {
      E.gridVisible = !E.gridVisible; E.setGridVisible(E.gridVisible);
      this.classList.toggle('off', !E.gridVisible);
    });
    bar.appendChild(el('span', 'pg-sep'));
    /* Simple mode: hides the advanced editor tools (nothing is removed —
       flip the toggle and every control comes straight back). */
    this.btnSimple = tbtn('pg-simple-mode', 'Advanced', 'Show/hide advanced editing tools (Move keys, duplicate, undo, import/export…)', function () {
      self.setSimpleMode(!self.simpleMode);
    });
    this.btnSimple.setAttribute('aria-pressed', 'false');
    bar.appendChild(el('span', 'pg-flex'));
    tbtn('pg-save', 'Save', 'Save scene to this browser', function () {
      var r = E.save(); self.toast(r.ok ? 'Scene saved' : r.error, r.ok ? 'ok' : 'err');
      if (r.ok && window.NERDLYY.progress && window.NERDLYY.progress.recordEvent) window.NERDLYY.progress.recordEvent('playground-save');
    });
    tbtn('pg-load', 'Load', 'Load saved scene', function () {
      var r = E.load(); self.toast(r.ok ? 'Scene loaded' : r.error, r.ok ? 'ok' : 'err');
    });
    tbtn('pg-export', 'Export', 'Download scene JSON', function () { self.exportScene(); });
    tbtn('pg-import', 'Import', 'Import scene JSON', function () { $('#pg-file').click(); });
    var file = el('input'); file.type = 'file'; file.id = 'pg-file'; file.accept = '.json';
    file.style.display = 'none';
    file.addEventListener('change', function () {
      var f = file.files[0];
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var r = E.importJSON(JSON.parse(rd.result));
          self.toast(r.ok ? 'Scene imported' : 'Imported with ' + r.errors.length + ' issue(s)', r.ok ? 'ok' : 'err');
        } catch (e) { self.toast('Invalid scene file: ' + e.message, 'err'); }
      };
      rd.readAsText(f);
      file.value = '';
    });
    bar.appendChild(file);
    tbtn('pg-shot', 'Photo', 'Save a PNG screenshot (P)', function () {
      var url = E.screenshot();
      var a = el('a'); a.href = url; a.download = 'nerdlyy-lab.png'; a.click();
    });
    tbtn('pg-fs', '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3"/></svg> Fullscreen', 'Fullscreen the lab (Shift+F)', function () { self.toggleFullscreen(); });
    tbtn('pg-home', '⌂', 'Reset camera to the bench view (H)', function () { E.viewHome(); });
    tbtn('pg-help', '?', 'Controls & shortcuts (F1)', function () { self.toggleHelp(true); });
    var aiBtn = tbtn('pg-ai-help', 'Ask AI', 'Ask the AI teacher about this experiment or selected model', function () {
      var selected = E.getSelected();
      var bench = E.benchId && P.benches && P.benches.get ? P.benches.get(E.benchId) : null;
      var prompt = 'I am in the Nerdlyy 3D Physics Playground. ';
      if (bench && bench.name) prompt += 'Current experiment bench: ' + bench.name + '. ';
      if (selected) prompt += 'Selected model: ' + String(selected.userData.name || selected.userData.modelId || selected.userData.objectId).slice(0, 100) + '. ';
      prompt += 'Explain the relevant physics in simple words, give the key equation with units, and suggest one safe experiment I can try here. Do not invent live measurements.';
      if (N.aiTeacher && typeof N.aiTeacher.ask === 'function') N.aiTeacher.ask(prompt);
      else self.toast('AI Teacher is still loading. Please try again.', 'err');
    });
    aiBtn.classList.add('pg-ai-btn');

    /* ---------- floating buttons on the 3D view (fullscreen + help) ---------- */
    var center = document.querySelector('.pg-center');
    if (center) {
      var floatRow = el('div', 'pg-float-btns');
      var helpFloat = el('button', 'pg-float-btn');
      helpFloat.type = 'button';
      helpFloat.id = 'pg-float-help';
      helpFloat.title = 'Controls & shortcuts (F1)';
      helpFloat.setAttribute('aria-label', 'Open the controls help');
      helpFloat.innerHTML = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>';
      helpFloat.addEventListener('click', function () { self.toggleHelp(true); });
      floatRow.appendChild(helpFloat);
      var fsFloat = el('button', 'pg-float-btn');
      fsFloat.type = 'button';
      fsFloat.id = 'pg-float-fs';
      fsFloat.title = 'Fullscreen the lab (Shift+F)';
      fsFloat.setAttribute('aria-label', 'Toggle fullscreen');
      this.btnFsFloat = fsFloat;
      fsFloat.innerHTML = ICON_EXPAND;
      fsFloat.addEventListener('click', function () { self.toggleFullscreen(); });
      floatRow.appendChild(fsFloat);
      center.appendChild(floatRow);
      /* keep the icon in sync when fullscreen is entered/exited anywhere */
      var syncIcon = function () { self._syncFullscreenIcon(); };
      document.addEventListener('fullscreenchange', syncIcon);
      document.addEventListener('webkitfullscreenchange', syncIcon);
      this._syncFullscreenIcon();
    }

    /* ---------- catalogue drawer ---------- */
    this._buildCatalogue();

    /* ---------- inspector ---------- */
    var insp = $('#pg-inspector');
    insp.innerHTML = '<h3 class="pg-panel-title">Inspector</h3><div id="pg-insp-body"><p class="pg-dim">Click any part on the bench — or just drag it. Double-click zooms in. Change its numbers here.</p></div>';
    // initial snap sync between engine and gizmo
    E.gizmo.snapTranslate = E.snapTranslate;
    E.gizmo.snapRotateDeg = E.snapRotateDeg;
    E.gizmo.snapScale = E.snapScale || 0;
    E.on('selection', function () { self.renderInspector(); });
    E.on('change', function () { self.renderInspector(); });

    /* ---------- circuit panel ---------- */
    var circ = $('#pg-circuit');
    circ.innerHTML =
      '<h3 class="pg-panel-title">Circuit</h3>' +
      '<div class="pg-row">' +
        '<label>Simulation <select id="pg-an-mode" title="DC = steady state, Transient = switch-on behaviour, AC = frequency sweep"><option value="dc">DC (steady)</option><option value="tran">Transient</option><option value="ac">AC sweep</option></select></label>' +
        '<button class="pg-btn pg-primary" id="pg-run" title="Solve the circuit now">Run</button>' +
      '</div>' +
      '<div class="pg-row" id="pg-tran-opts" style="display:none">' +
        '<label>dt <input id="pg-dt" type="number" value="0.1" step="0.01" min="0.001" style="width:70px"> ms</label>' +
        '<label>t <input id="pg-tstop" type="number" value="50" step="10" min="1" style="width:70px"> ms</label>' +
      '</div>' +
      '<div id="pg-results" class="pg-results"><p class="pg-dim">Press <b>Run</b> — every voltage and current is computed from your actual wiring. Build your own first? Press <b>Wire</b> and click two glowing terminals.</p></div>' +
      '<canvas id="pg-plot" width="360" height="150" class="pg-plot"></canvas>' +
      '<div id="pg-plot-label" class="pg-dim pg-plot-label"></div>';
    $('#pg-an-mode').addEventListener('change', function () {
      $('#pg-tran-opts').style.display = this.value === 'tran' ? '' : 'none';
      self.analysisMode = this.value;
      if (self.terminal) self.terminal.mode = this.value;
    });
    $('#pg-run').addEventListener('click', function () {
      var opts = { type: $('#pg-an-mode').value };
      if (opts.type === 'tran') {
        opts.dt = (parseFloat($('#pg-dt').value) || 0.1) / 1000;
        opts.tStop = (parseFloat($('#pg-tstop').value) || 50) / 1000;
      }
      var r = E.runExperiment(opts);
      self.renderResults(r);
    });

    /* ---------- equation studio + advanced console ---------- */
    var term = $('#pg-term');
    term.innerHTML = '';
    this.studio = new P.EquationStudio(E, term, self);
    this.terminal = this.studio.terminal;   /* analysis-mode sync + programmatic use */

    /* ---------- bench switcher (bottom of canvas) ---------- */
    this._buildBenchBar();

    /* ---------- guide card ---------- */
    this._buildGuide();

    /* ---------- launcher + help overlays ---------- */
    this._buildLauncher();
    this._buildHelpOverlay();

    /* ---------- stats ---------- */
    this.statsEl = $('#pg-stats');

    /* apply remembered Simple/Advanced preference */
    this.setSimpleMode(this.simpleMode);
  };

  PlaygroundUI.prototype._syncFullscreenIcon = function () {
    var fs = document.fullscreenElement || document.webkitFullscreenElement;
    if (this.btnFsFloat) {
      this.btnFsFloat.innerHTML = fs ? ICON_COMPRESS : ICON_EXPAND;
      this.btnFsFloat.title = fs ? 'Exit fullscreen (Shift+F)' : 'Fullscreen the lab (Shift+F)';
      this.btnFsFloat.setAttribute('aria-label', fs ? 'Exit fullscreen' : 'Toggle fullscreen');
    }
  };

  PlaygroundUI.prototype.toggleFullscreen = function () {
    var self = this;
    var target = document.querySelector('.pg-workbench');
    if (!target) return;
    var fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    try {
      if (!fsEl) {
        var fn = target.requestFullscreen || target.webkitRequestFullscreen;
        if (fn) {
          var res = fn.call(target);
          /* degrade gracefully when the browser blocks fullscreen */
          if (res && typeof res.catch === 'function') {
            res.catch(function (e) {
              self.toast('Fullscreen was blocked: ' + (e && e.message ? e.message : 'permission denied') + '.', 'err');
            });
          }
        } else {
          this.toast('Fullscreen is not supported in this browser.', 'err');
        }
      } else {
        var exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (exit) exit.call(document);
      }
    } catch (e) { this.toast('Fullscreen failed: ' + e.message, 'err'); }
    setTimeout(function () { self.engine._resize(); self._syncFullscreenIcon(); }, 120);
  };

  PlaygroundUI.prototype.greet = function (out) {
    var lines = [
      'Nerdlyy Physics Lab — advanced console.',
      'Arbitrary JavaScript is NOT executed; input is parsed by a restricted grammar with SI units.',
      'Try:  help      experiment.run()      demo("divider")      measure.current("led")'
    ];
    lines.forEach(function (l) {
      out.appendChild(el('div', 'pg-term-line pg-dim', esc(l)));
    });
  };

  PlaygroundUI.prototype.runCommand = function (src) {
    if (this.studio && this.studio.openAdvanced) this.studio.openAdvanced();
    var input = $('#pg-term-in');
    if (input) {
      input.value = src;
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      input.focus();
    }
  };

  /* ---------- simple vs advanced toolbar ---------- */
  PlaygroundUI.prototype.setSimpleMode = function (on) {
    this.simpleMode = !!on;
    var simple = this.simpleMode;
    try { localStorage.setItem('nerdlyy.playground.simple', simple ? '1' : '0'); } catch (e) { /* private mode */ }
    /* Simple mode hides only editing references — nothing is deleted: every tool
       still exists behind the Advanced flip, a keyboard shortcut or the guide. */
    var ids = [
      'pg-mode-translate', 'pg-mode-rotate', 'pg-mode-scale', 'pg-dup',
      'pg-undo', 'pg-redo', 'pg-load', 'pg-export', 'pg-import', 'pg-shot',
      'pg-grid', 'pg-home'
    ];
    ids.forEach(function (id) {
      var b = document.getElementById(id);
      if (b) b.classList.toggle('pg-advanced-hidden', simple);
    });
    var snap = document.getElementById('pg-snap');
    if (snap) snap.closest('label').classList.toggle('pg-advanced-hidden', simple);
    var bar = document.getElementById('pg-toolbar');
    if (bar) bar.classList.toggle('pg-simple', simple);   /* separators off in simple mode */
    if (this.btnSimple) {
      this.btnSimple.textContent = simple ? 'Advanced' : 'Simple';
      this.btnSimple.classList.toggle('active', !simple);
      this.btnSimple.setAttribute('aria-pressed', simple ? 'false' : 'true');
      this.btnSimple.title = simple ? 'Show advanced editing tools' : 'Hide advanced editing tools';
    }
    if (simple) this.setMode('translate');
  };

  /* ---------- readymade experiments launcher ---------- */
  PlaygroundUI.prototype.showExperiments = function () {
    var self = this;
    var host = document.getElementById('pg-launcher');
    var P = window.NERDLYY.playground;
    /* preserve the default (benches + experiments) launcher content so the
       Benches button keeps working after this custom view closes */
    if (!this._launcherHome) this._launcherHome = host.innerHTML;
    var list = P.experiments.all();
    var byCat = {};
    list.forEach(function (e) { (byCat[e.category] = byCat[e.category] || []).push(e); });
    var cards = '';
    Object.keys(byCat).forEach(function (cat) {
      byCat[cat].forEach(function (e) {
        cards += '<button type="button" class="pg-exp-card" data-exp="' + esc(e.id) + '">' +
          '<span class="pg-exp-tag">' + esc(cat) + '</span>' +
          '<h4>' + esc(e.title) + '</h4>' +
          '<p>' + esc(e.tag) + '</p>' +
          '<span class="pg-exp-meta"><span class="pg-exp-badge">' + e.steps.length + ' steps</span>' +
          (e.lab ? '<span class="pg-exp-badge" style="color:#5B8DEF;background:rgba(141,181,244,.25)">+ lab link</span>' : '') + '</span>' +
        '</button>';
      });
    });
    host.innerHTML =
      '<div class="pg-launch-inner" role="dialog" aria-label="Readymade experiments">' +
        '<div class="pg-launch-head" style="display:flex;align-items:flex-start;justify-content:space-between;gap:14px;text-align:left">' +
          '<div><span class="pg-launch-kicker">One click each</span>' +
          '<h1 style="font-size:clamp(24px,3.4vw,34px)">Readymade experiments</h1>' +
          '<p>Pick any card — the bench stages itself and a step-by-step guide opens. Nothing to configure.</p></div>' +
          '<button type="button" class="pg-cat-close" data-exp-close title="Close" style="flex:none">×</button>' +
        '</div>' +
        '<div class="pg-exp-grid">' + cards + '</div>' +
      '</div>';
    host.classList.add('open');
    host.querySelector('[data-exp-close]').addEventListener('click', function () { self.hideLauncher(); });
    host.querySelectorAll('[data-exp]').forEach(function (b) {
      b.addEventListener('click', function () {
        var exp = P.experiments.get(b.dataset.exp);
        self.hideLauncher();
        if (exp) self.enterBench(exp.bench, exp);
      });
    });
  };

  /* ---------- catalogue drawer ---------- */
  PlaygroundUI.prototype._buildCatalogue = function () {
    var self = this;
    var cat = $('#pg-catalogue');
    var reg = P.registry;
    cat.innerHTML = '';

    var head = el('div', 'pg-cat-head');
    head.appendChild(el('h3', 'pg-cat-title', 'Model catalogue'));
    var closeBtn = el('button', 'pg-cat-close', '×');
    closeBtn.title = 'Close catalogue';
    closeBtn.addEventListener('click', function () { self.toggleCatalogue(false); });
    head.appendChild(closeBtn);
    cat.appendChild(head);

    var search = el('input');
    search.type = 'search';
    search.id = 'pg-search';
    search.placeholder = 'Search ' + reg.all().length + ' models…';
    search.setAttribute('aria-label', 'Search model catalogue');
    cat.appendChild(search);

    var chips = el('div', 'pg-cat-chips');
    var activeCat = 'all';
    cat.appendChild(chips);

    var listWrap = el('div', 'pg-cat-list');
    cat.appendChild(listWrap);

    function renderChips() {
      chips.innerHTML = '';
      var byCat = reg.byCategory();
      var mk = function (cid, label) {
        var c = el('button', 'pg-chip' + (cid === activeCat ? ' active' : ''), esc(label));
        c.type = 'button';
        c.addEventListener('click', function () { activeCat = cid; renderChips(); render(search.value.trim()); });
        chips.appendChild(c);
      };
      mk('all', 'All ' + reg.all().length);
      Object.keys(byCat).forEach(function (cid) { mk(cid, reg.CATEGORIES[cid]); });
    }

    function render(filter) {
      listWrap.innerHTML = '';
      var byCat = reg.byCategory();
      Object.keys(byCat).forEach(function (cid) {
        if (activeCat !== 'all' && cid !== activeCat) return;
        var models = byCat[cid].filter(function (d) {
          if (!filter) return true;
          var f = filter.toLowerCase();
          return d.id.toLowerCase().indexOf(f) !== -1 ||
            String(d.name).toLowerCase().indexOf(f) !== -1 ||
            String(d.description || '').toLowerCase().indexOf(f) !== -1 ||
            (d.tags || []).indexOf(filter.toLowerCase()) !== -1;
        });
        models.sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
        if (!models.length) return;
        var sec = el('section', 'pg-cat-group');
        sec.appendChild(el('h4', 'pg-cat-h', esc(reg.CATEGORIES[cid]) + ' <span class="pg-count">' + models.length + '</span>'));
        var grid = el('div', 'pg-cat-grid');
        models.forEach(function (d) {
          var item = el('button', 'pg-cat-item');
          item.type = 'button';
          item.title = d.name + ' — ' + d.description;
          item.innerHTML = '<span class="pg-cat-dot" style="background:' + (d.accent || '#5b6b85') + '"></span>' +
            '<span class="pg-cat-name">' + esc(d.name) + '</span>' +
            (d.sim ? '<span class="pg-cat-sim" title="electrically simulated">' + esc(d.sim.type) + '</span>' : '');
          item.addEventListener('click', function () {
            var r = self.engine.addObject(d.id);
            if (r.error) self.toast(r.error, 'err');
            else {
              self.engine.select(r.object);
              self.toast('Added ' + r.id, 'ok');
            }
          });
          grid.appendChild(item);
        });
        sec.appendChild(grid);
        listWrap.appendChild(sec);
      });
      if (!listWrap.children.length) {
        listWrap.appendChild(el('p', 'pg-dim', 'No models match "' + filter + '". Try a shorter word — e.g. "lens" or "resistor".'));
      }
    }
    search.addEventListener('input', function () { render(search.value.trim()); });
    renderChips();
    render('');
    this._renderCatalogue = render;
  };

  PlaygroundUI.prototype.toggleCatalogue = function (force) {
    var host = document.querySelector('.pg-workbench');
    this._catOpen = force != null ? !!force : !this._catOpen;
    host.classList.toggle('cat-open', this._catOpen);
    if (this.btnCatalogue) this.btnCatalogue.classList.toggle('active', this._catOpen);
    if (this._catOpen) {
      var search = $('#pg-search');
      if (search) { try { search.focus({ preventScroll: true }); } catch (e) { search.focus(); } }
    }
  };

  /* ---------- bench switcher ---------- */
  PlaygroundUI.prototype._buildBenchBar = function () {
    var self = this;
    var bar = $('#pg-benchbar');
    bar.innerHTML = '';
    P.benches.all().forEach(function (b) {
      var c = el('button', 'pg-bench-chip', esc(b.name.replace(' Bench', '').replace(' Workbench', '')));
      c.type = 'button';
      c.title = b.tagline;
      c.dataset.bench = b.id;
      c.addEventListener('click', function () { self.enterBench(b.id); });
      bar.appendChild(c);
    });
  };

  /* ---------- guide card ---------- */
  PlaygroundUI.prototype._buildGuide = function () {
    var self = this;
    var host = $('#pg-guide');
    host.innerHTML =
      '<div class="pg-guide-head">' +
        '<div class="pg-guide-kicker">Experiment</div>' +
        '<h3 id="pg-guide-title"></h3>' +
        '<button class="pg-guide-toggle" title="Collapse / expand">–</button>' +
      '</div>' +
      '<div class="pg-guide-body" id="pg-guide-body"></div>';
    host.querySelector('.pg-guide-toggle').addEventListener('click', function () {
      host.classList.toggle('collapsed');
      this.textContent = host.classList.contains('collapsed') ? '+' : '–';
    });
  };

  PlaygroundUI.prototype.renderGuide = function (benchId, experiment) {
    var self = this;
    var b = P.benches.get(benchId);
    var host = $('#pg-guide');
    if (!b || !b.guide) { host.style.display = 'none'; return; }
    experiment = experiment || null;
    host.style.display = '';
    $('#pg-guide-title').textContent = experiment ? experiment.title : b.guide.title;
    var body = $('#pg-guide-body');
    var intro = experiment ? experiment.intro : b.guide.intro;
    var steps = experiment ? experiment.steps : b.guide.steps;
    var html =
      '<p class="pg-guide-intro">' + intro + '</p>' +
      /* live pointer: "Step 2 of 4" moves as steps are ticked off */
      '<div class="pg-guide-progress" id="pg-guide-progress" role="status" aria-live="polite"></div>' +
      /* tappable checklist: tap a step to tick it off — first un-ticked step is highlighted */
      '<div class="pg-guide-steps" id="pg-guide-steps">';
    steps.forEach(function (s, i) {
      html += '<div class="pg-step" data-i="' + i + '" role="checkbox" tabindex="0" aria-checked="false" aria-label="Step ' + (i + 1) + ' — tap to mark done">' +
        '<button class="pg-step-dot" type="button" tabindex="-1" aria-hidden="true">' + (i + 1) + '</button>' +
        '<div class="pg-step-text">' + s + '</div>' +
      '</div>';
    });
    html += '</div>';
    var tryCommands = experiment && experiment.try ? experiment.try : b.guide.try;
    if (tryCommands && tryCommands.length) {
      html += '<div class="pg-guide-try"><span>Try in the Equation Studio:</span>';
      tryCommands.forEach(function (cmd) {
        html += '<button class="pg-chip pg-try-cmd" data-cmd="' + esc(cmd) + '"><code>' + esc(cmd) + '</code></button>';
      });
      html += '</div>';
    }
    var labLink = experiment && experiment.lab ? experiment.lab : b.guide.lab;
    if (labLink) {
      html += '<a class="pg-guide-lab" href="' + esc(labLink.href) + '">' + esc(labLink.label) + ' →</a>';
    }
    /* the four gestures that run this whole lab — one quiet, always-visible line */
    html += '<div class="pg-guide-tips"><span>drag any part</span><span>scroll = zoom</span><span>double-click = zoom in</span><span>? = all keys</span></div>';
    if (experiment) {
      html += '<div class="pg-experiment-note"><b>Learning note:</b> Run executes a live circuit solve or starts the apparatus animation. Any illustrative animation is clearly distinguished from calculated measurements; use the linked laboratory for quantitative models where noted.</div>';
      html += '<div id="pg-experiment-status" class="pg-experiment-status" role="status" aria-live="polite">Ready when you are. Press Run experiment to start.</div>';
      html += '<div class="pg-experiment-actions"><button class="pg-btn pg-primary pg-guide-run">Run experiment</button><button class="pg-btn pg-guide-stop" disabled>Stop</button></div>';
    } else if (b.run) {
      html += '<button class="pg-btn pg-primary pg-guide-run">Run circuit</button>';
    }
    body.innerHTML = html;
    body.querySelectorAll('.pg-try-cmd').forEach(function (btn) {
      btn.addEventListener('click', function () {
        self.runCommand(btn.dataset.cmd);
        var input = $('#pg-term-in');
        if (input) input.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    });
    /* ---------- step checklist plumbing: tick → pointer moves to next step ---------- */
    var stepRows = body.querySelectorAll('.pg-step');
    var progress = body.querySelector('#pg-guide-progress');
    function paintSteps() {
      var total = stepRows.length, done = 0, pointer = -1;
      for (var i = 0; i < total; i++) {
        var row = stepRows[i];
        row.classList.remove('current');
        if (row.classList.contains('done')) done++;
      }
      if (done < total) pointer = done;
      if (pointer !== -1) {
        stepRows[pointer].classList.add('current');
        stepRows[pointer].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      if (progress) {
        progress.textContent = pointer === -1
          ? 'All ' + total + ' steps done — brilliant work. Try another experiment!'
          : 'Step ' + (pointer + 1) + ' of ' + total + ': do the highlighted step now.';
      }
    }
    stepRows.forEach(function (row) {
      function flip() {
        row.classList.toggle('done');
        var ticked = row.classList.contains('done');
        row.setAttribute('aria-checked', ticked ? 'true' : 'false');
        row.querySelector('.pg-step-dot').textContent = ticked ? '✓' : String(Number(row.dataset.i) + 1);
        paintSteps();
      }
      row.addEventListener('click', flip);
      row.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); flip(); }
      });
    });
    paintSteps();
    var runBtn = body.querySelector('.pg-guide-run');
    var stopBtn = body.querySelector('.pg-guide-stop');
    var statusBox = body.querySelector('#pg-experiment-status');
    if (runBtn) runBtn.addEventListener('click', function () {
      if (experiment && P.experiments && P.experiments.start) {
        var outcome = P.experiments.start(self.engine, experiment);
        if (!outcome || outcome.kind === 'error') {
          var message = outcome && outcome.message ? outcome.message : 'This experiment could not start.';
          if (statusBox) statusBox.textContent = message;
          self.toast(message, 'err');
          return;
        }
        if (outcome.kind === 'circuit') {
          if (outcome.result) self.renderResults(outcome.result);
          if (statusBox) statusBox.textContent = outcome.message + (outcome.result && !outcome.result.ok ? ' The solver returned an error; see the Circuit results panel below.' : '');
          if (stopBtn) stopBtn.disabled = true;
          runBtn.disabled = false;
          runBtn.textContent = 'Run again';
        } else {
          if (statusBox) statusBox.textContent = outcome.message;
          if (stopBtn) stopBtn.disabled = false;
          runBtn.disabled = false;
          runBtn.textContent = 'Restart animation';
        }
        return;
      }
      if (b.run) {
        var r = self.engine.runExperiment({ type: b.run.mode });
        self.renderResults(r);
      }
    });
    if (stopBtn) stopBtn.addEventListener('click', function () {
      if (P.experiments && P.experiments.stop) P.experiments.stop(self.engine);
      if (statusBox) statusBox.textContent = 'Stopped. The apparatus has been returned to its starting position.';
      stopBtn.disabled = true;
      if (runBtn) { runBtn.disabled = false; runBtn.textContent = 'Run experiment'; }
    });
  };

  /* ---------- bench switching ---------- */
  PlaygroundUI.prototype.enterBench = function (id, experiment) {
    var self = this;
    var E = this.engine;
    var r = E.loadBench(id);
    if (r.error) { this.toast(r.error, 'err'); return; }
    if (r.errors && r.errors.length) {
      r.errors.forEach(function (e) { console.error('[bench]', e); });
      this.toast('Some apparatus could not be loaded: ' + r.errors.slice(0, 2).join(' · '), 'err');
    }
    try { localStorage.setItem('nerdlyy.playground.bench', id); } catch (e) { /* private mode */ }
    this.activeExperiment = experiment || null;
    document.querySelectorAll('.pg-bench-chip').forEach(function (c) {
      c.classList.toggle('active', c.dataset.bench === id);
    });
    this.renderGuide(id, experiment || null);
    this.toggleCatalogue(id === 'sandbox');
    this.setMode('translate');
    this.hideLauncher();
    if (experiment && experiment.extraObjects && experiment.extraObjects.length) {
      experiment.extraObjects.forEach(function (extra) {
        var exists = E.objects.some(function (obj) { return obj.userData && obj.userData.modelId === extra.model; });
        if (!exists) {
          var added = E.addObject(extra.model, { name: extra.name, position: extra.position || [0.72, 0, -0.24] });
          if (added && added.error) self.toast('Could not add ' + extra.model + ': ' + added.error, 'err');
        }
      });
    }
    if (experiment && experiment.focusModel) {
      var focusObj = E.objects.find(function (obj) { return obj.userData && obj.userData.modelId === experiment.focusModel; });
      if (focusObj) { E.select(focusObj); E.focusOn(focusObj); }
    }
    var b = P.benches.get(id);
    if (b && b.run) {
      // auto-run staged circuits once so the scene is alive immediately
      setTimeout(function () {
        var res = E.runExperiment({ type: b.run.mode });
        if (res && res.ok === false && res.error && res.error.code !== 'empty') { /* surfaced in circuit panel */ }
      }, 250);
    }
  };

  /* ---------- launcher overlay ---------- */
  PlaygroundUI.prototype._buildLauncher = function () {
    var self = this;
    var host = $('#pg-launcher');
    var cards = '';
    P.benches.all().forEach(function (b) {
      cards +=
        '<button class="pg-launch-card" data-bench="' + esc(b.id) + '" data-search="' + esc((b.name + ' ' + b.tagline).toLowerCase()) + '" style="--accent:' + esc(b.accent) + '">' +
          '<span class="pg-launch-icon">' + b.icon + '</span>' +
          '<span class="pg-launch-name">' + esc(b.name) + '</span>' +
          '<span class="pg-launch-tag">' + esc(b.tagline) + '</span>' +
        '</button>';
    });
    var experimentCards = '';
    QUICK_EXPERIMENTS.forEach(function (experiment, i) {
      var bench = P.benches.get(experiment.bench);
      var accent = bench ? bench.accent : '#FF6B50';
      var icon = bench ? bench.icon : '';
      experimentCards +=
        '<button class="pg-launch-card pg-exp-card" data-experiment="' + i + '" data-search="' + esc((experiment.title + ' ' + experiment.tag + ' ' + experiment.bench).toLowerCase()) + '" style="--accent:' + esc(accent) + '">' +
          '<span class="pg-exp-number">' + String(i + 1).padStart(2, '0') + '</span>' +
          (experiment.id === 'exp-ohm' ? '<span class="pg-launch-badge">Best first step</span>' : '') +
          '<span class="pg-launch-icon">' + icon + '</span>' +
          '<span class="pg-launch-name">' + esc(experiment.title) + '</span>' +
          '<span class="pg-launch-tag">' + esc(experiment.tag) + '</span>' +
        '</button>';
    });
    host.innerHTML =
      '<div class="pg-launch-inner">' +
        '<div class="pg-launch-head">' +
          '<div class="pg-launch-kicker">Nerdlyy Physics Lab</div>' +
          '<h1>Pick an experiment and follow the steps</h1>' +
          '<p>Every card below opens a bench already set up for that experiment, with a number-by-number checklist beside the 3D view. One click and you are running real physics — nothing to configure.</p>' +
        '</div>' +
        '<section class="pg-exp-section" aria-labelledby="pg-exp-heading">' +
          '<h2 id="pg-exp-heading">Guided experiments <span class="pg-exp-count">' + QUICK_EXPERIMENTS.length + '</span></h2>' +
          '<p>Press <b>Run experiment</b>, tap each step when you have done it, and watch live solver numbers. Not sure what to pick? <b>Best first step</b> is exactly that.</p>' +
          '<input class="pg-exp-search" id="pg-exp-search" type="search" placeholder="Search — e.g. lens, current, waves, pendulum…" aria-label="Search experiments and benches">' +
          '<div class="pg-launch-grid pg-exp-grid" id="pg-exp-grid">' + experimentCards + '</div>' +
        '</section>' +
        '<section class="pg-bench-section" aria-labelledby="pg-bench-heading">' +
          '<h2 id="pg-bench-heading">Explore a bench freely</h2>' +
          '<p>Seven staged benches with real apparatus already on the desk — the same checklist guides you.</p>' +
          '<div class="pg-launch-grid pg-bench-grid" id="pg-bench-grid">' + cards + '</div>' +
          '<div class="pg-exp-empty" id="pg-exp-empty">No matches for that search — try a shorter word like “lens” or “pendulum”.</div>' +
        '</section>' +
        '<div class="pg-launch-foot">You can switch benches any time — <b>B</b> key, the <b>Benches</b> button, or the chips under the 3D view. Help is always one <b>?</b> away.</div>' +
      '</div>';
    this._bindLauncherCards();
    function _bind() {} // (bindings live in _bindLauncherCards so restores re-bind cleanly)
    var search = $('#pg-exp-search', host);
    if (search) search.addEventListener('input', function () {
      var q = search.value.trim().toLowerCase();
      var visible = 0;
      host.querySelectorAll('.pg-launch-card[data-search]').forEach(function (card) {
        var show = !q || card.dataset.search.indexOf(q) !== -1;
        card.hidden = !show;
        if (show) visible++;
      });
      $('#pg-exp-empty', host).style.display = visible ? 'none' : 'block';
    });
  };

  /* Re-bind launcher card clicks (used after the experiments view restores
     the default launcher markup). */
  PlaygroundUI.prototype._bindLauncherCards = function () {
    var self = this;
    var host = $('#pg-launcher');
    if (!host) return;
    host.querySelectorAll('.pg-launch-card[data-bench]').forEach(function (card) {
      card.addEventListener('click', function () { self.enterBench(card.dataset.bench); });
    });
    host.querySelectorAll('.pg-launch-card[data-experiment]').forEach(function (card) {
      card.addEventListener('click', function () {
        var experiment = QUICK_EXPERIMENTS[Number(card.dataset.experiment)];
        if (experiment) self.enterBench(experiment.bench, experiment);
      });
    });
  };

  PlaygroundUI.prototype.showLauncher = function () {
    var h = $('#pg-launcher');
    if (h) h.classList.add('open');
  };
  PlaygroundUI.prototype.hideLauncher = function () {
    var h = $('#pg-launcher');
    if (!h) return;
    h.classList.remove('open');
    /* restore the default launcher content if the experiments view replaced it */
    if (this._launcherHome && h.innerHTML !== this._launcherHome) {
      h.innerHTML = this._launcherHome;
      this._bindLauncherCards();
    }
  };

  /* ---------- help overlay ---------- */
  PlaygroundUI.prototype._buildHelpOverlay = function () {
    var host = $('#pg-help-overlay');
    host.innerHTML =
      '<div class="pg-help-card">' +
        '<h2>Controls</h2>' +
        '<table class="pg-help-table">' +
          '<tr><td>Orbit</td><td>drag empty space · one finger</td></tr>' +
          '<tr><td>Pan</td><td>right-drag · middle-drag · Alt-drag · two fingers</td></tr>' +
          '<tr><td>Zoom</td><td>wheel · pinch</td></tr>' +
          '<tr><td>Move an object</td><td><b>just drag it</b> (snaps to 1 cm) · or select + coloured gizmo</td></tr>' +
          '<tr><td>Select / deselect</td><td>click · Esc</td></tr>' +
          '<tr><td>Zoom to object</td><td>double-click it · F when selected</td></tr>' +
          '<tr><td>Wire terminals</td><td>W, then click two glowing terminals</td></tr>' +
          '<tr><td>Move / rotate / scale</td><td>G / R / S (Blender-style)</td></tr>' +
          '<tr><td>Duplicate / delete</td><td>Ctrl+D · X or Delete</td></tr>' +
          '<tr><td>Undo / redo</td><td>Ctrl+Z · Ctrl+Y</td></tr>' +
          '<tr><td>Benches · catalogue · grid</td><td>B · A · Shift+G</td></tr>' +
          '<tr><td>Home view · photo</td><td>H · P</td></tr>' +
          '<tr><td>Fullscreen</td><td>the Fullscreen button on the 3D view · Shift+F</td></tr>' +
          '<tr><td>Equation box focus</td><td>/</td></tr>' +
        '</table>' +
        '<button class="pg-btn pg-primary pg-help-close">Got it</button>' +
      '</div>';
    var self = this;
    host.querySelector('.pg-help-close').addEventListener('click', function () { self.toggleHelp(false); });
    host.addEventListener('click', function (ev) { if (ev.target === host) self.toggleHelp(false); });
  };

  PlaygroundUI.prototype.toggleHelp = function (force) {
    var h = $('#pg-help-overlay');
    if (!h) return;
    var open = force != null ? !!force : !h.classList.contains('open');
    h.classList.toggle('open', open);
  };

  /* ---------- inspector ---------- */
  PlaygroundUI.prototype.renderInspector = function () {
    var E = this.engine;
    var body = $('#pg-insp-body');
    var s = E.getSelected();
    if (!s) {
      body.innerHTML = '<p class="pg-dim">Click any part on the bench — or just drag it. Double-click zooms in. Change its numbers here.</p>';
      return;
    }
    var ud = s.userData;
    var self = this;
    var html = '<h4 class="pg-insp-name">' + esc(ud.name || ud.objectId) + ' <span class="pg-dim">(' + esc(ud.modelId) + ')</span></h4>';
    html += '<div class="pg-insp-sec"><h5>Transform</h5><div class="pg-transform">';
    ['x', 'y', 'z'].forEach(function (ax) {
      var locked = ax === 'y' ? ' readonly aria-label="Y position is determined by the physical support" title="Objects rest on the bench or on another object; free-air placement is disabled."' : '';
      html += '<label' + (ax === 'y' ? ' class="pg-support-y" title="Support height is automatic"' : '') + '>' + ax.toUpperCase() + ' <input data-t="p" data-ax="' + ax + '" type="number" step="0.01" value="' + s.position[ax].toFixed(3) + '"' + locked + '></label>';
    });
    html += '<p class="pg-support-note">Placement stays on the tabletop or rests on another object. Use X/Z to position; height is automatic.</p>';
    ['x', 'y', 'z'].forEach(function (ax) {
      html += '<label>R' + ax.toUpperCase() + ' <input data-t="r" data-ax="' + ax + '" type="number" step="5" value="' + (s.rotation[ax] * 180 / Math.PI).toFixed(1) + '"></label>';
    });
    if (ud.def.scalable) {
      ['x', 'y', 'z'].forEach(function (ax) {
        html += '<label>S' + ax.toUpperCase() + ' <input data-t="s" data-ax="' + ax + '" type="number" step="0.1" value="' + s.scale[ax].toFixed(2) + '"></label>';
      });
    }
    html += '</div></div>';
    if (ud.def.params.length) {
      html += '<div class="pg-insp-sec"><h5>Parameters</h5>';
      ud.def.params.forEach(function (pm) {
        var v = ud.params[pm.key];
        html += '<label class="pg-param"><span>' + esc(pm.label) + (pm.unit ? ' <em class="pg-dim">(' + esc(pm.unit) + ')</em>' : '') + '</span>';
        if (pm.type === 'select') {
          html += '<select data-param="' + esc(pm.key) + '">';
          pm.options.forEach(function (o) {
            html += '<option value="' + esc(o.value) + '"' + (o.value === v ? ' selected' : '') + '>' + esc(o.label) + '</option>';
          });
          html += '</select>';
        } else if (pm.type === 'toggle') {
          html += '<input type="checkbox" data-param="' + esc(pm.key) + '"' + (v ? ' checked' : '') + '>';
        } else if (pm.type === 'number') {
          html += '<input type="number" data-param="' + esc(pm.key) + '" value="' + v + '" step="' + (pm.step || 0.1) + '"' + (pm.min != null ? ' min="' + pm.min + '"' : '') + (pm.max != null ? ' max="' + pm.max + '"' : '') + '>';
        } else {
          html += '<input type="text" data-param="' + esc(pm.key) + '" value="' + esc(v) + '">';
        }
        html += '</label>';
      });
      html += '</div>';
    }
    if (ud.terminals && ud.terminals.length) {
      html += '<div class="pg-insp-sec"><h5>Terminals</h5><div class="pg-term-list">';
      ud.terminals.forEach(function (t) {
        html += '<span class="pg-term-chip' + (t.kind === 'electrical' ? ' elec' : '') + '" title="' + esc(t.kind) + '">' + esc(t.id) + (t.polarity ? ' <b>' + esc(t.polarity) + '</b>' : '') + '</span>';
      });
      html += '</div><p class="pg-dim">Enable Wire mode (W) to connect them.</p></div>';
    }
    html += '<div class="pg-insp-sec"><h5>Simulation</h5><p class="pg-dim">' +
      (ud.sim ? 'Type: ' + esc(ud.sim.type) : 'Visual model only — not part of the electrical simulation.') + '</p></div>';
    body.innerHTML = html;
    body.querySelectorAll('input[data-t]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var v = parseFloat(inp.value);
        if (!isFinite(v)) return;
        if (inp.dataset.t === 'p') {
          if (inp.dataset.ax === 'y') return;
          var nextX = inp.dataset.ax === 'x' ? v : s.position.x;
          var nextZ = inp.dataset.ax === 'z' ? v : s.position.z;
          var oldSnap = E.snapTranslate;
          E.snapTranslate = 0;
          try { E.moveObject(ud.objectId, nextX, s.position.y, nextZ); }
          finally { E.snapTranslate = oldSnap; }
          self.renderInspector();
          return;
        } else if (inp.dataset.t === 'r') {
          var rx = inp.dataset.ax === 'x' ? v : s.rotation.x * 180 / Math.PI;
          var ry = inp.dataset.ax === 'y' ? v : s.rotation.y * 180 / Math.PI;
          var rz = inp.dataset.ax === 'z' ? v : s.rotation.z * 180 / Math.PI;
          E.rotateObject(ud.objectId, rx, ry, rz);
          self.renderInspector();
          return;
        } else {
          var sx = inp.dataset.ax === 'x' ? v : s.scale.x;
          var sy = inp.dataset.ax === 'y' ? v : s.scale.y;
          var sz = inp.dataset.ax === 'z' ? v : s.scale.z;
          E.scaleObject(ud.objectId, sx, sy, sz);
          self.renderInspector();
          return;
        }
        E.dirtyWires = true;
      });
    });
    body.querySelectorAll('[data-param]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var key = inp.dataset.param;
        var val = inp.type === 'checkbox' ? inp.checked : inp.value;
        var r = E.setParam(ud.objectId, key, val);
        if (r.error) self.toast(r.error, 'err');
      });
    });
  };

  /* ---------- results + plot ---------- */
  PlaygroundUI.prototype.renderResults = function (r) {
    var box = $('#pg-results');
    var C = P.circuit;
    if (!r.ok) {
      box.innerHTML = '<div class="pg-error"><strong>' + esc(r.error.code || 'error') + '</strong><p>' + esc(r.error.message) + '</p>' +
        (r.error.hint ? '<p class="pg-dim">Hint: ' + esc(r.error.hint) + '</p>' : '') + '</div>';
      return;
    }
    var html = '';
    if (r.analysis === 'dc') {
      var nodes = Object.keys(r.nodeVoltages), elems = Object.keys(r.branch);
      html += '<div class="pg-result-summary"><b>Solved ✓</b> ' + nodes.length + ' node voltages · ' + elems.length +
        ' element currents — computed from your actual wiring, not a textbook diagram.</div>';
      /* the full tables stay one click away for the quantitative learners */
      html += '<details class="pg-raw"><summary>See every node and element</summary>';
      html += '<table class="pg-table"><thead><tr><th>Node</th><th>V</th></tr></thead><tbody>';
      Object.keys(r.nodeVoltages).slice(0, 12).forEach(function (k) {
        html += '<tr><td>' + esc(k) + '</td><td>' + C.formatValue(r.nodeVoltages[k], 'V') + '</td></tr>';
      });
      html += '</tbody></table>';
      html += '<table class="pg-table"><thead><tr><th>Element</th><th>I</th><th>P</th></tr></thead><tbody>';
      Object.keys(r.branch).slice(0, 16).forEach(function (k) {
        var b = r.branch[k];
        html += '<tr><td>' + esc(k) + '</td><td>' + (typeof b.i === 'number' ? C.formatValue(b.i, 'A') : '—') + '</td><td>' + (typeof b.p === 'number' ? C.formatValue(b.p, 'W') : '—') + '</td></tr>';
      });
      html += '</tbody></table>';
      html += '</details>';
      if (r.warnings && r.warnings.length) {
        r.warnings.forEach(function (w) { html += '<div class="pg-warn">' + esc(w) + '</div>'; });
      }
    } else if (r.analysis === 'tran') {
      html += '<p class="pg-dim">' + r.times.length + ' steps, t = 0 → ' + C.formatValue(r.tStop, 's') + '. Click a channel below to plot.</p>';
      var keys = Object.keys(r.channels);
      html += '<div class="pg-channels">';
      keys.slice(0, 24).forEach(function (k) {
        html += '<button class="pg-chip" data-channel="' + esc(k) + '">' + esc(k) + '</button>';
      });
      html += '</div>';
    } else if (r.analysis === 'ac') {
      if (r.probe) {
        var peak = 0;
        for (var i = 1; i < r.magnitudes.length; i++) if (r.magnitudes[i] > r.magnitudes[peak]) peak = i;
        html += '<p>Probe ' + esc(r.probe) + ': peak ' + C.formatValue(r.magnitudes[peak], 'V') + ' @ ' + C.formatValue(r.freqs[peak], 'Hz') + '</p>';
        this._drawPlot(r.freqs, r.magnitudes, r.probe, 'f (Hz, log)');
      }
    }
    box.innerHTML = html;
    var self = this;
    box.querySelectorAll('[data-channel]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.dataset.channel;
        var y = r.channels[k];
        self._drawPlot(r.times, y, k, 't (s)');
      });
    });
  };

  PlaygroundUI.prototype._drawPlot = function (xs, ys, label, xLabel) {
    var canvas = $('#pg-plot');
    var ctx = canvas.getContext('2d');
    var W = canvas.width, H = canvas.height;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(23,39,71,0.14)';
    ctx.lineWidth = 1;
    for (var gx = 0; gx <= 6; gx++) { ctx.beginPath(); ctx.moveTo(gx * W / 6, 0); ctx.lineTo(gx * W / 6, H); ctx.stroke(); }
    for (var gy = 0; gy <= 4; gy++) { ctx.beginPath(); ctx.moveTo(0, gy * H / 4); ctx.lineTo(W, gy * H / 4); ctx.stroke(); }
    var xmin = xs[0], xmax = xs[xs.length - 1];
    var ymin = Infinity, ymax = -Infinity;
    for (var i = 0; i < ys.length; i++) { if (ys[i] < ymin) ymin = ys[i]; if (ys[i] > ymax) ymax = ys[i]; }
    if (ymax === ymin) { ymax += 1; ymin -= 1; }
    ctx.strokeStyle = '#FF6B50';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (var j = 0; j < xs.length; j++) {
      var px = (xs[j] - xmin) / (xmax - xmin || 1) * (W - 8) + 4;
      var py = H - 6 - (ys[j] - ymin) / (ymax - ymin) * (H - 12);
      if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.fillStyle = '#3E4F6D';
    ctx.font = '11px "Consolas", monospace';
    ctx.fillText(label, 6, 12);
    ctx.fillText('[' + ymin.toPrecision(3) + ' … ' + ymax.toPrecision(3) + ']', 6, H - 4);
    $('#pg-plot-label').textContent = 'x axis: ' + (xLabel || '');
  };

  PlaygroundUI.prototype._bindEngineEvents = function () {
    var self = this;
    var E = this.engine;
    E.on('results', function (r) { self.renderResults(r); });
    E.on('bench', function (id) { self.renderGuide(id); });
    E.on('plot', function (data) {
      if (data.clear) {
        var c = $('#pg-plot');
        c.getContext('2d').clearRect(0, 0, c.width, c.height);
        $('#pg-plot-label').textContent = '';
        return;
      }
      self._drawPlot(data.x, data.y, data.label, data.xLabel);
    });
    E.on('wirepending', function (term) {
      var elp = $('#pg-wire-status');
      if (elp) elp.textContent = term ? 'Wiring from ' + term.objectId + '.' + term.terminalId + ' — click the second terminal (Esc to cancel)' : '';
    });
    // periodic stats (real fps tracked by the engine loop)
    setInterval(function () {
      if (!self.statsEl) return;
      self.statsEl.textContent = E.objects.length + ' parts on the bench · ' + E.wires.length + ' wires · ' + Math.round(E.fps) + ' fps';
    }, 700);
  };

  PlaygroundUI.prototype._bindKeyboard = function () {
    var self = this;
    var E = this.engine;
    document.addEventListener('keydown', function (ev) {
      var inInput = ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA' || ev.target.tagName === 'SELECT');
      if (ev.key === 'Escape') {
        if ($('#pg-help-overlay').classList.contains('open')) { self.toggleHelp(false); return; }
        if ($('#pg-launcher').classList.contains('open') && E.benchId) { self.hideLauncher(); return; }
        if (self._catOpen) { self.toggleCatalogue(false); return; }
        if (self.wireMode) self.setWireMode(false);
        else E.select(null);
        return;
      }
      if (ev.key === 'F1') { self.toggleHelp(); ev.preventDefault(); return; }
      if (inInput) return;
      if (ev.key === 'Delete' || ev.key === 'Backspace' || ev.key === 'x' || ev.key === 'X') {
        var s = E.getSelected();
        if (s) { E.deleteObject(s.userData.objectId); self.toast('Object deleted · Ctrl+Z to undo', 'ok'); ev.preventDefault(); }
      } else if (ev.ctrlKey && ev.key === 'z') { E.undo(); ev.preventDefault(); }
      else if (ev.ctrlKey && (ev.key === 'y' || (ev.shiftKey && ev.key === 'Z'))) { E.redo(); ev.preventDefault(); }
      else if (ev.ctrlKey && ev.key === 'd') {
        var s2 = E.getSelected();
        if (s2) { E.duplicateObject(s2.userData.objectId); ev.preventDefault(); }
      } else if (ev.shiftKey && ev.key === 'F') { self.toggleFullscreen(); ev.preventDefault(); }
      else if (ev.shiftKey && (ev.key === 'G' || ev.key === 'g')) {
        E.gridVisible = !E.gridVisible;
        E.setGridVisible(E.gridVisible);
        var gridBtn = $('#pg-grid'); if (gridBtn) gridBtn.classList.toggle('off', !E.gridVisible);
        ev.preventDefault();
      } else if (ev.key === 'g' || ev.key === 'G' || ev.key === 't' || ev.key === 'T') {
        self.setMode('translate'); ev.preventDefault();
      } else if (ev.key === 'r' || ev.key === 'R') {
        self.setMode('rotate'); ev.preventDefault();
      } else if (ev.key === 's' || ev.key === 'S' || ev.key === 'y' || ev.key === 'Y') {
        self.setMode('scale'); ev.preventDefault();
      } else if (ev.key === 'w' || ev.key === 'W') self.setWireMode(!self.wireMode);
      else if (ev.key === 'f' || ev.key === 'F') { var s3 = E.getSelected(); if (s3) E.focusOn(s3); }
      else if (ev.key === 'b' || ev.key === 'B') self.showLauncher();
      else if (ev.key === 'a' || ev.key === 'A') self.toggleCatalogue();
      else if (ev.key === 'h' || ev.key === 'H') E.viewHome();
      else if (ev.key === 'p' || ev.key === 'P') {
        var url = E.screenshot();
        var a = el('a'); a.href = url; a.download = 'nerdlyy-lab.png'; a.click();
      }
    });
  };

  /* ---------- modes ---------- */
  PlaygroundUI.prototype.setMode = function (m) {
    this.mode = m;
    this.engine.gizmo.setMode(m);
    if (m !== 'translate' && this.wireMode) this.setWireMode(false);
    ['translate', 'rotate', 'scale'].forEach(function (mm) {
      var b = $('#pg-mode-' + mm);
      if (b) b.classList.toggle('active', mm === m);
    });
  };

  PlaygroundUI.prototype.setWireMode = function (on) {
    this.wireMode = !!on;
    this.engine.setWireMode(on);
    var b = $('#pg-mode-wire');
    if (b) b.classList.toggle('active', on);
    if (on) this.toast('Wire mode: click two terminals to connect. Esc exits.', 'ok');
  };

  /* ---------- toasts ---------- */
  PlaygroundUI.prototype.toast = function (msg, kind) {
    var host = $('#pg-toasts');
    if (!host) return;
    var t = el('div', 'pg-toast ' + (kind || ''), esc(msg));
    host.appendChild(t);
    setTimeout(function () { t.classList.add('gone'); }, 2600);
    setTimeout(function () { t.remove(); }, 3100);
  };

  PlaygroundUI.prototype.exportScene = function () {
    var data = JSON.stringify(this.engine.serialize(), null, 1);
    var blob = new Blob([data], { type: 'application/json' });
    var a = el('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'nerdlyy-lab-scene.json';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  };

  /* canvas click routing */
  PlaygroundUI.prototype.bindCanvas = function (canvas) {
    var E = this.engine;
    canvas.addEventListener('pointerup', function (ev) {
      if (E.gizmo.dragging || E.gizmo.activeAxis || E._justDragged) return;
      if (ev.button !== 0) return;
      E.clickAt(ev);
    });
  };

  P.PlaygroundUI = PlaygroundUI;
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
