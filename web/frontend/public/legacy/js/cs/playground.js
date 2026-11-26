/* Nerdlyy CS — Python IDE (cs-playground.html).
   A professional single-page IDE over the bundled Pyodide engine:
     - File explorer: main.py (scratch, localStorage) + your codebase files
       (N.progress.csSnippets — cloud-synced when signed in)
     - Tab bar with unsaved dot, autosave (debounced) + Ctrl/Cmd+S
     - Toolbar: Run / Stop / Clear / font size / download .py / fullscreen
     - Resizable terminal panel (drag splitter, persisted) with Terminal +
       Input (stdin) tabs
     - Status bar: engine state, Ln/Col, loop-kill time limit, saved flag
     - Packages modal: installs pure-Python wheels via micropip
     - Safety: per-run time limit (engine kill + respawn), "pip install"
       interception, friendly blocks for os.system / subprocess / sockets
       (see pyworker.js SAFETY_SHIM). */
(function (N) {
  'use strict';
  var U = N.utils;
  var LAST_KEY = 'nerdlyy-cs-playground-last';
  var TERM_H_KEY = 'nerdlyy-pg-term-h';
  var FS_KEY = 'nerdlyy-pg-fs';
  var TIMEOUT_KEY = 'nerdlyy-pg-timeout';
  var FONT_KEY = 'nerdlyy-pg-font';
  var THEME_KEY = 'nerdlyy-pg-theme';
  var TABS_KEY = 'nerdlyy-pg-open-tabs';
  var ACTIVE_FILE_KEY = 'nerdlyy-pg-active-file';
  var RECOVERY_KEY = 'nerdlyy-pg-recovery';
  var ENV_PROFILES_KEY = 'nerdlyy-pg-env-profiles';
  var EXPLORER_COLLAPSED_KEY = 'nerdlyy-pg-explorer-collapsed';
  var SIDE_W_KEY = 'nerdlyy-pg-side-w';
  var WRAP_KEY = 'nerdlyy-pg-word-wrap';
  var HANDOFF_KEY = 'nerdlyy-pg-handoff';

  /* Single source of truth for editor themes (id → display name). */
  var THEMES = [
    ['nerdlyy', 'Nerdlyy Dark'],
    ['catppuccin', 'Catppuccin Mocha'],
    ['gruvbox', 'Gruvbox Dark'],
    ['rose-pine', 'Rosé Pine'],
    ['ayu', 'Ayu Dark'],
    ['kanagawa', 'Kanagawa'],
    ['everforest', 'Everforest'],
    ['monokai', 'Monokai'],
    ['dracula', 'Dracula'],
    ['nord', 'Nord'],
    ['one-dark', 'One Dark Pro'],
    ['tokyo', 'Tokyo Night'],
    ['github-dark', 'GitHub Dark'],
    ['solarized', 'Solarized Dark'],
    ['high-contrast', 'High Contrast'],
    ['github', 'GitHub Light'],
    ['solarized-light', 'Solarized Light']
  ];
  var THEME_IDS = THEMES.map(function (t) { return t[0]; });

  var ST = {
    file: null,          // currently open file: null = main.py, or a snippet id
    dirty: false,
    running: false,
    loading: false,
    syncingMain: false,
    syncingSplit: false,
    splitFile: null,
    splitDirty: false,
    openTabs: [null]
  };

  var EXAMPLES = [
    {
      name: 'Hello + inputs',
      code: String.raw`name = input()
print("Salam,", name + "!")
print("Welcome to the Nerdlyy Python IDE.")`,
      stdin: 'Ayesha'
    },
    {
      name: 'Times table (nested loop)',
      code: String.raw`n = 7
for r in range(1, 11):
    print(n, "x", r, "=", n * r)`
    },
    {
      name: 'Star pyramid',
      code: String.raw`rows = 5
for i in range(1, rows + 1):
    print(" " * (rows - i) + "*" * (2 * i - 1))`
    },
    {
      name: 'FizzBuzz 1..30',
      code: String.raw`for n in range(1, 31):
    if n % 15 == 0:
        print("FizzBuzz")
    elif n % 3 == 0:
        print("Fizz")
    elif n % 5 == 0:
        print("Buzz")
    else:
        print(n)`
    },
    {
      name: 'Prime checker',
      code: String.raw`n = int(input())
is_prime = n > 1
d = 2
while d * d <= n:
    if n % d == 0:
        is_prime = False
        break
    d += 1
print(n, "is prime" if is_prime else "is not prime")`,
      stdin: '97'
    },
    {
      name: 'Word census (dict)',
      code: String.raw`sentence = "the quick brown fox jumps over the lazy dog the end"
counts = {}
for word in sentence.split():
    counts[word] = counts.get(word, 0) + 1
for word in sorted(counts, key=counts.get, reverse=True):
    print(word, counts[word])`
    },
    {
      name: 'Multiplication grid (f-strings)',
      code: String.raw`for r in range(1, 6):
    row = ""
    for c in range(1, 6):
        row += f"{r * c:4}"
    print(row)`
    },
    {
      name: 'Guess my number (while True + break)',
      code: String.raw`import random
secret = random.randint(1, 50)
tries = 0
while True:
    guess = int(input())
    tries += 1
    if guess < secret:
        print("higher")
    elif guess > secret:
        print("lower")
    else:
        print("correct in", tries, "tries")
        break`,
      stdin: '25\n40\n33\n37\n35\n36'
    },
    {
      name: 'SAFETY DEMO: blocked system access',
      code: String.raw`# The browser sandbox has no real shell — this raises a clear,
# friendly explanation instead of a cryptic error. Try it!
import subprocess
subprocess.run(["ls", "-l"])`
    },
    {
      name: 'SAFETY DEMO: runaway loop + Stop button',
      code: String.raw`# This loop never ends — the engine kills it automatically at the
# time limit set in the status bar (or press ■ Stop right now).
n = 0
while True:
    n += 1`
    }
  ];

  document.addEventListener('DOMContentLoaded', function () {
    var codeTa = document.getElementById('pg-code');
    var stdinTa = document.getElementById('pg-stdin');
    var con = document.getElementById('pg-console');
    var meta = document.getElementById('pg-meta');
    var runBtn = document.getElementById('pg-run');
    var stopBtn = document.getElementById('pg-stop');
    var clearBtn = document.getElementById('pg-clear');
    var fsBtn = document.getElementById('pg-fs');
    var dlBtn = document.getElementById('pg-download');
    var debugBtn = document.getElementById('pg-debug');
    var runCellBtn = document.getElementById('pg-run-cell');
    var commandBtn = document.getElementById('pg-command');
    var quickOpenBtn = document.getElementById('pg-quick-open');
    var splitToggleBtn = document.getElementById('pg-split-toggle');
    var outlineToggleBtn = document.getElementById('pg-outline-toggle');
    var sidebarToggleBtn = document.getElementById('pg-sidebar-toggle');
    var activityExplorerBtn = document.getElementById('pg-activity-explorer');
    var activitySearchBtn = document.getElementById('pg-activity-search');
    var activityPackagesBtn = document.getElementById('pg-activity-packages');
    var themeSelect = document.getElementById('pg-theme');
    var tabsBox = document.getElementById('pg-tabs');
    var breadcrumb = document.getElementById('pg-breadcrumb');
    var splitView = document.getElementById('pg-split-view');
    var splitTa = document.getElementById('pg-split-code');
    var splitFileSelect = document.getElementById('pg-split-file');
    var outlineBox = document.getElementById('pg-outline');
    var debuggerBox = document.getElementById('pg-debugger');
    var debugEventsBox = document.getElementById('pg-debug-events');
    var debugCount = document.getElementById('pg-debug-count');
    var terminalForm = document.getElementById('pg-term-form');
    var terminalCommand = document.getElementById('pg-term-command');
    var newBtn = document.getElementById('pg-new');
    var pkgBtn = document.getElementById('pg-packages');
    var exBtn = document.getElementById('pg-examples-btn');
    var filesBox = document.getElementById('pg-files');
    var fileCount = document.getElementById('pg-filecount');
    var ide = document.getElementById('pg-ide');
    var caretEl = document.getElementById('pg-caret');
    var savedEl = document.getElementById('pg-saved');
    var timeoutSel = document.getElementById('pg-timeout');
    var term = document.getElementById('pg-term');
    try { ide.classList.toggle('no-explorer', localStorage.getItem(EXPLORER_COLLAPSED_KEY) === '1'); } catch (e) { /* storage may be disabled */ }

    /* ---------- active file and crash recovery (before editor creation) ---------- */
    var last = '';
    try { last = localStorage.getItem(LAST_KEY) || ''; } catch (e) { /* ignore */ }
    var STARTER = [
      '# Welcome to the Nerdlyy Python IDE!',
      '# Everything here runs locally in your browser.',
      '',
      'def greet(who):',
      '    return f"Salam, {who}!"',
      '',
      'print(greet("Python"))',
      '',
      'for i in range(1, 6):',
      '    print(i, "squared is", i ** 2)',
      ''
    ].join('\n');
    var snippetsAtStart = {};
    try { snippetsAtStart = N.progress.get().csSnippets || {}; } catch (e) { /* ignore */ }
    try {
      var rememberedFile = localStorage.getItem(ACTIVE_FILE_KEY);
      if (rememberedFile && rememberedFile !== '__main__' && snippetsAtStart[rememberedFile]) {
        ST.file = rememberedFile;
      }
    } catch (e) { /* storage may be disabled */ }
    var baseCode = ST.file ? ((snippetsAtStart[ST.file] && snippetsAtStart[ST.file].code) || '') : (last || STARTER);
    var recovered = '';
    try { recovered = sessionStorage.getItem(RECOVERY_KEY + ':' + (ST.file || 'main')) || ''; } catch (e) { /* ignore */ }
    var recoveredNotice = !!(recovered && recovered !== baseCode);
    codeTa.value = recoveredNotice ? recovered : baseCode;

    /* ---------- editor ---------- */
    var splitEd = null;
    var ed = N.editor.create(codeTa, {
      onRun: run,
      onSave: function () { forceSave(); },
      onZoom: function (dir) { ed.setFont(currentFont() + dir); storeFont(); },
      onChange: function (value) {
        if (ST.loading || ST.syncingMain) return;
        markDirty(); scheduleSave(); updateBreadcrumb(); renderMinimap(); renderOutline();
        try { sessionStorage.setItem(currentRecoveryKey(), value); } catch (e) { /* storage may be disabled */ }
        if (splitEd && splitView && !splitView.hidden && ST.splitFile === ST.file) {
          ST.syncingSplit = true; splitEd.set(value); ST.syncingSplit = false;
        }
      },
      onCaret: function (c) {
        caretEl.textContent = 'Ln ' + c.line + ', Col ' + c.col;
      }
    });

    splitEd = N.editor.create(splitTa, {
      onRun: function () { run(splitEd.get()); },
      onSave: function () { forceSaveSplit(); },
      onZoom: function (dir) { splitEd.setFont(currentFont() + dir); storeFont(); },
      onChange: function (value) {
        if (ST.loading || ST.syncingSplit) return;
        if (ST.splitFile === ST.file) {
          ST.syncingMain = true; ed.set(value); ST.syncingMain = false;
          markDirty(); scheduleSave();
        } else {
          ST.splitDirty = true; scheduleSplitSave();
        }
        renderMinimap();
      },
      onCaret: function () { /* each pane keeps its own caret */ }
    });
    ST.loading = true; splitEd.set(''); ST.loading = false;
    if (recoveredNotice) {
      try { sessionStorage.removeItem(RECOVERY_KEY + ':' + (ST.file || 'main')); } catch (e) { /* ignore */ }
      U.toast('Recovered your most recent unsaved Python edits for ' + (ST.file ? ((snippetsAtStart[ST.file] && snippetsAtStart[ST.file].name) || ST.file) : 'main.py') + '.', 'info');
    }

    /* restore font size */
    var fontPx = Number(localStorage.getItem(FONT_KEY) || 0);
    if (fontPx) ed.setFont(fontPx);
    document.getElementById('pg-font-plus').addEventListener('click', function () { ed.setFont(currentFont() + 1); storeFont(); });
    document.getElementById('pg-font-minus').addEventListener('click', function () { ed.setFont(currentFont() - 1); storeFont(); });
    function currentFont() {
      var v = parseInt(ed.wrap.style.getPropertyValue('--cse-fs'), 10);
      return v || Math.round(parseFloat(getComputedStyle(codeTa).fontSize));
    }
    function storeFont() {
      try { localStorage.setItem(FONT_KEY, String(currentFont())); } catch (e) { /* ignore */ }
    }

    /* restore time limit */
    var savedTimeout = localStorage.getItem(TIMEOUT_KEY);
    if (savedTimeout) timeoutSel.value = savedTimeout;
    timeoutSel.addEventListener('change', function () {
      try { localStorage.setItem(TIMEOUT_KEY, timeoutSel.value); } catch (e) { /* ignore */ }
      write('⏱ Run time limit set to ' + (Number(timeoutSel.value) / 1000) + ' s.\n', 'out-meta');
    });

    /* ---------- engine status chip ---------- */
    N.pyengine.onChange(function (s) {
      var chip = document.getElementById('pg-engine');
      if (!chip) return;
      if (s === 'idle') { chip.textContent = 'engine idle'; chip.className = 'badge badge-dim'; }
      else if (s === 'booting') { chip.textContent = 'booting Python…'; chip.className = 'badge badge-info'; }
      else if (s === 'ready') { chip.textContent = 'Python ' + (N.pyengine.version() || '') + ' ready'; chip.className = 'badge badge-ok'; }
      else if (s === 'running') { chip.textContent = 'running…'; chip.className = 'badge badge-info'; }
      else { chip.textContent = 'engine crashed — will restart on next run'; chip.className = 'badge badge-plan'; }
    });

    /* ---------- terminal ---------- */
    /* v6.1: join consecutive output of the same kind into ONE element and scroll once per
       frame. One new element plus one forced layout per printed line froze the page on
       long outputs (thousands of lines took tens of seconds). */
    var lastOut = null, lastOutCls = '', scrollQueued = false;
    function write(text, cls) {
      cls = cls || '';
      if (lastOut && lastOutCls === cls && con.lastChild === lastOut && lastOut.firstChild) {
        lastOut.firstChild.appendData(text);          /* raw program output — never HTML */
      } else {
        var line = document.createElement('span');
        if (cls) line.className = cls;
        line.appendChild(document.createTextNode(text));   /* raw program output — never HTML */
        con.appendChild(line);
        lastOut = line; lastOutCls = cls;
      }
      if (!scrollQueued) {
        scrollQueued = true;
        requestAnimationFrame(function () { scrollQueued = false; con.scrollTop = con.scrollHeight; });
      }
    }

    /* VS Code-style live input row: appears in the terminal whenever the
       running program calls input() and has no pre-fed lines left. */
    var inputRow = N.termInput ? N.termInput.create(con, {
      onLine: function (line) { N.pyengine.stdinSend(line); },
      onCancel: function () {
        N.pyengine.stdinCancel();
        write('⌨ Input cancelled — the program sees EOF.\n', 'out-meta');
      }
    }) : null;

    /* terminal output quick actions (copy / clear) live in the tab strip */
    var termCopyBtn = document.getElementById('pg-term-copy');
    var termClearBtn = document.getElementById('pg-term-clear');
    if (termCopyBtn) termCopyBtn.addEventListener('click', function () {
      var text = con.innerText || '';
      var done = function () { U.toast('Terminal output copied.', 'ok'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done).catch(function () { U.toast('Could not copy — select the text manually.', 'warn'); });
      else U.toast('Clipboard is not available in this browser.', 'warn');
    });
    if (termClearBtn) termClearBtn.addEventListener('click', function () { con.innerHTML = ''; meta.textContent = ''; });

    /* terminal command history (↑ / ↓ recall, persisted) */
    var TERM_HIST_KEY = 'nerdlyy-pg-term-hist';
    var termHist = [];
    var termHistIdx = -1;
    try { termHist = JSON.parse(localStorage.getItem(TERM_HIST_KEY) || '[]'); if (!Array.isArray(termHist)) termHist = []; } catch (e) { termHist = []; }
    function termHistPush(cmd) {
      if (termHist[termHist.length - 1] === cmd) { termHistIdx = -1; return; }
      termHist.push(cmd);
      if (termHist.length > 100) termHist.shift();
      termHistIdx = -1;
      try { localStorage.setItem(TERM_HIST_KEY, JSON.stringify(termHist)); } catch (e) { /* ignore */ }
    }
    if (terminalCommand) terminalCommand.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        if (!termHist.length) return;
        if (termHistIdx === -1) termHistIdx = termHist.length;
        termHistIdx = Math.max(0, termHistIdx - 1);
        terminalCommand.value = termHist[termHistIdx];
      } else if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        if (termHistIdx === -1) return;
        termHistIdx++;
        if (termHistIdx >= termHist.length) { termHistIdx = -1; terminalCommand.value = ''; }
        else terminalCommand.value = termHist[termHistIdx];
      }
    });

    function showTerminalTab() { setTermTab('terminal'); }
    function setTermTab(which) {
      term.setAttribute('data-tab', which);
      term.querySelectorAll('.ide-ttab').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-ttab') === which);
      });
      if (debuggerBox) debuggerBox.hidden = which !== 'debug';
      if (terminalCommand) terminalCommand.disabled = which !== 'terminal';
    }
    term.querySelectorAll('.ide-ttab').forEach(function (b) {
      b.addEventListener('click', function () { setTermTab(b.getAttribute('data-ttab')); });
    });

    var interactiveRun = false;

    function run(codeOverride, runOptions) {
      runOptions = runOptions || {};
      if (ST.running) return;
      var code = typeof codeOverride === 'string' ? codeOverride : ed.get();
      /* gentle heads-up for a likely runaway loop (non-blocking, once per load) */
      if (!run.loopHintShown && /while\s+True\s*:/.test(code) && !/break|return|sys\.exit|raise |exit\(/.test(code)) {
        run.loopHintShown = true;
        U.toast('That while True never ends — Stop kills it, or the time limit in the status bar does.', 'warn');
      }
      ST.running = true;
      runBtn.disabled = true;
      interactiveRun = !runOptions.debug && N.pyengine.interactiveAvailable();
      if (runOptions.debug) {
        setTermTab('debug'); debuggerBox.hidden = false; debugEventsBox.innerHTML = ''; debugCount.textContent = '0 events';
      } else showTerminalTab();
      con.innerHTML = '';
      meta.textContent = runOptions.debug ? 'debug trace — running…' : 'python3 — running…';
      if (N.pyengine.status() !== 'ready') write('⌛ Preparing the local Python runtime if needed…\n', 'out-meta');
      N.pyengine.load().then(function () {
        con.innerHTML = '';
        var executedName = runOptions.fileName || currentName();
        write('$ python ' + executedName + (runOptions.debug ? '  [trace]' : '') + '\n', 'out-meta');
        return N.pyengine.run(code, {
          stdin: stdinTa.value,
          timeoutMs: Number(timeoutSel.value) || 15000,
          debug: !!runOptions.debug,
          persistent: !!runOptions.persistent,
          interactive: interactiveRun,
          onDebug: runOptions.onDebug || null,
          onInputRequest: function (prompt) {
            if (!interactiveRun || !inputRow) return;
            setTermTab('terminal');
            inputRow.begin({ prompt: prompt || '' });
            meta.textContent = 'waiting for input — type after the prompt ⌨';
          },
          onInputCancelled: function () { if (inputRow) inputRow.end(); },
          onStdio: function (t) { write(t, 'out-stdio'); },
          onOutput: function (t, stream) { write(t, stream === 'stderr' ? 'out-stderr' : ''); }
        });
      }).then(function (r) {
        ST.running = false;
        runBtn.disabled = false;
        if (inputRow) inputRow.end();
        if (r.timedOut) {
          write(r.error + '\n', 'out-warn');
          write('■ Process killed — the engine was restarted; remembered packages are restored automatically on the next run.\n', 'out-meta');
          meta.textContent = 'killed after ' + (r.elapsed / 1000).toFixed(0) + ' s · exit 137';
        } else if (r.error) {
          if (r.error.indexOf('Run cancelled') < 0) {
            write(r.error + '\n', 'out-error');
            write('✗ Finished with an error (exit 1)\n', 'out-error');
            meta.textContent = 'finished with an error in ' + (r.elapsed / 1000).toFixed(1) + ' s · exit 1';
          }
          /* a program that ran out of input without live typing available */
          if (r.error.indexOf('EOFError') >= 0 && !N.pyengine.interactiveAvailable()) {
            setTermTab('input');
            write('Tip: the program asked for input() but live terminal input is not available in this browser session.\n' +
                  'Type the values in the “Input (stdin)” tab (one per line), then Run again.\n', 'out-warn');
          }
        } else {
          write('✓ Finished (exit 0)\n', 'out-ok');
          meta.textContent = (runOptions.debug ? 'trace captured · ' : 'finished in ') + (r.elapsed / 1000).toFixed(1) + (runOptions.debug ? ' s' : ' s · exit 0');
        }
        if (N.progress && N.progress.recordEvent) N.progress.recordEvent('cs-playground-run');
      }).catch(function (e) {
        ST.running = false;
        runBtn.disabled = false;
        if (inputRow) inputRow.end();
        write(String(e && e.message || e) + '\n', 'out-error');
      });
    }

    function debugRun(code, filename) {
      var events = 0;
      debuggerBox.hidden = false;
      run(typeof code === 'string' ? code : ed.get(), {
        debug: true,
        fileName: filename || currentName(),
        onDebug: function (ev) {
          events++;
          debugCount.textContent = events + ' event' + (events === 1 ? '' : 's');
          var item = document.createElement('button');
          item.type = 'button'; item.className = 'ide-debug-event';
          var vars = Object.keys(ev.locals || {}).map(function (k) { return k + ' = ' + ev.locals[k]; }).join('  ·  ');
          item.innerHTML = '<b>Line ' + Number(ev.line || 0) + '</b>' + (vars ? '  ' + U.esc(vars) : '  <span style="color:#888">no local variables</span>');
          item.addEventListener('click', function () { jumpToLine(Number(ev.line || 1)); });
          debugEventsBox.appendChild(item);
          debugEventsBox.scrollTop = debugEventsBox.scrollHeight;
        }
      });
    }

    runBtn.addEventListener('click', run);
    if (debugBtn) debugBtn.addEventListener('click', function () { debugRun(ed.get(), currentName()); });
    if (runCellBtn) runCellBtn.addEventListener('click', runCurrentCell);
    clearBtn.addEventListener('click', function () { con.innerHTML = ''; meta.textContent = ''; });
    stopBtn.addEventListener('click', function () {
      var wasRunning = ST.running || N.pyengine.status() === 'running';
      if (wasRunning) {
        N.pyengine.respawn();
        ST.running = false;
        runBtn.disabled = false;
        meta.textContent = 'stopped by user · exit 130';
        write('■ Stopped — engine killed. It reboots on your next run and remembered packages are restored automatically.\n', 'out-meta');
      } else {
        /* v5 — Stop on an idle engine used to TERMINATE the worker, silently
           wiping every installed package. Nothing is running, so keep it. */
        meta.textContent = 'nothing is running — engine kept (packages preserved)';
      }
    });

    /* ---------- More-tools dropdown (re-parented toolbar buttons) ---------- */
    var moreWrap = document.getElementById('pg-more');
    var moreBtn = document.getElementById('pg-more-btn');
    var morePanel = document.getElementById('pg-more-panel');
    function closeMoreMenu() {
      if (!morePanel || morePanel.hidden) return;
      morePanel.hidden = true;
      if (moreBtn) { moreBtn.setAttribute('aria-expanded', 'false'); moreBtn.classList.remove('active'); }
      document.removeEventListener('pointerdown', moreOutside, true);
    }
    function moreOutside(e) { if (moreWrap && !moreWrap.contains(e.target)) closeMoreMenu(); }
    if (moreBtn && morePanel) {
      moreBtn.addEventListener('click', function () {
        var willOpen = morePanel.hidden;
        morePanel.hidden = !willOpen;
        moreBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        moreBtn.classList.toggle('active', willOpen);
        if (willOpen) document.addEventListener('pointerdown', moreOutside, true);
        else document.removeEventListener('pointerdown', moreOutside, true);
      });
      morePanel.addEventListener('click', function (e) {
        if (e.target && e.target.closest && e.target.closest('button')) closeMoreMenu();
      });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMoreMenu(); });
    }

    /* ---------- fullscreen (single control, top-right tab-strip corner) ---------- */
    function syncFsLabel() {
      var on = !!(document.fullscreenElement === ide || ide.classList.contains('ny-fs'));
      fsBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      fsBtn.title = on ? 'Exit fullscreen (Esc)' : 'Fullscreen (Esc to exit)';
      fsBtn.classList.toggle('active', on);
      var lbl = fsBtn.querySelector('.ide-fs-label');
      if (lbl) lbl.textContent = on ? 'Exit' : 'Fullscreen';
    }
    fsBtn.addEventListener('click', function () {
      N.editor.fullscreen(ide);
      /* re-measure the overlay editor once the fullscreen transition settles —
         prevents the first code line from looking clipped at odd zoom levels */
      setTimeout(function () { ed.refresh(); if (splitEd) splitEd.refresh(); }, 280);
    });
    ide.addEventListener('nyfschange', syncFsLabel);
    document.addEventListener('fullscreenchange', syncFsLabel);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && ide.classList.contains('ny-fs')) N.editor.fullscreen(ide);
      /* F for fullscreen when the editor is not focused */
      if ((e.key === 'F' || e.key === 'f') && (e.altKey) && document.activeElement !== codeTa) {
        e.preventDefault(); N.editor.fullscreen(ide);
      }
    });

    /* ---------- resizable terminal ---------- */
    var split = document.getElementById('pg-split');
    var drag = null;
    function setTermH(px, persist) {
      var h = Math.max(130, Math.min(px, Math.min(window.innerHeight * 0.75, 720)));
      term.style.setProperty('--term-h', h + 'px');
      if (persist) { try { localStorage.setItem(TERM_H_KEY, String(h)); } catch (e) { /* ignore */ } }
    }
    var savedH = Number(localStorage.getItem(TERM_H_KEY) || 0);
    if (savedH) setTermH(savedH, false);
    split.addEventListener('pointerdown', function (e) {
      drag = { y: e.clientY, h: term.getBoundingClientRect().height };
      split.classList.add('dragging');
      term.classList.add('no-anim');
      split.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    split.addEventListener('pointermove', function (e) {
      if (!drag) return;
      setTermH(drag.h + (drag.y - e.clientY), false);
    });
    split.addEventListener('pointerup', function (e) {
      if (!drag) return;
      split.classList.remove('dragging');
      term.classList.remove('no-anim');
      try { split.releasePointerCapture(e.pointerId); } catch (er) { /* ignore */ }
      setTermH(term.getBoundingClientRect().height, true);
      drag = null;
    });
    split.addEventListener('dblclick', function () {
      term.style.removeProperty('--term-h');
      try { localStorage.removeItem(TERM_H_KEY); } catch (e) { /* ignore */ }
      term.classList.add('resize-anim');
      setTimeout(function () { term.classList.remove('resize-anim'); }, 320);
    });

    /* ---------- resizable Explorer (files panel) — vertical grip, same feel
       as the terminal splitter: drag, double-click to reset, persisted. ---------- */
    var grip = document.getElementById('pg-side-grip');
    var side = ide.querySelector('.ide-side');
    var sideDrag = null;
    function currentExplorerW() {
      if (!side || side.getBoundingClientRect().width < 1) {
        var raw = parseFloat(ide.style.getPropertyValue('--ide-explorer-w'));
        return isNaN(raw) ? 232 : raw;
      }
      return side.getBoundingClientRect().width;
    }
    function setExplorerW(px, persist) {
      var max = Math.max(260, Math.min(window.innerWidth * 0.42, 560));
      var w = Math.round(Math.max(150, Math.min(px, max)));
      ide.style.setProperty('--ide-explorer-w', w + 'px');
      if (persist) { try { localStorage.setItem(SIDE_W_KEY, String(w)); } catch (e) { /* ignore */ } }
      return w;
    }
    function refreshEditorsSoon() {
      window.requestAnimationFrame(function () {
        if (ed && ed.refresh) ed.refresh();
        if (splitEd && splitEd.refresh) splitEd.refresh();
      });
    }
    var savedW = 0;
    try { savedW = Number(localStorage.getItem(SIDE_W_KEY) || 0); } catch (e) { /* ignore */ }
    if (savedW) setExplorerW(savedW, false);
    if (grip) {
      grip.addEventListener('pointerdown', function (e) {
        if (ide.classList.contains('no-explorer')) return;
        sideDrag = { x: e.clientX, w: currentExplorerW() };
        grip.classList.add('dragging');
        try { grip.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ }
        e.preventDefault();
      });
      grip.addEventListener('pointermove', function (e) {
        if (!sideDrag) return;
        setExplorerW(sideDrag.w + (e.clientX - sideDrag.x), false);
      });
      grip.addEventListener('pointerup', function (e) {
        if (!sideDrag) return;
        grip.classList.remove('dragging');
        try { grip.releasePointerCapture(e.pointerId); } catch (er) { /* ignore */ }
        setExplorerW(currentExplorerW(), true);
        sideDrag = null;
        refreshEditorsSoon();
      });
      grip.addEventListener('dblclick', function () {
        ide.style.removeProperty('--ide-explorer-w');
        try { localStorage.removeItem(SIDE_W_KEY); } catch (e) { /* ignore */ }
        refreshEditorsSoon();
      });
      grip.addEventListener('keydown', function (e) {
        var step = e.shiftKey ? 48 : 16;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); setExplorerW(currentExplorerW() - step, true); refreshEditorsSoon(); }
        else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); setExplorerW(currentExplorerW() + step, true); refreshEditorsSoon(); }
        else if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); grip.blur(); }
      });
      window.addEventListener('resize', function () {
        if (sideDrag) return;
        try {
          var w = Number(localStorage.getItem(SIDE_W_KEY) || 0);
          if (w) setExplorerW(w, false);
        } catch (e) { /* ignore */ }
      });
    }

    /* ---------- files, tabs, split editor, outline and minimap ---------- */
    function snippets() { return N.progress.get().csSnippets || {}; }
    function displayName(id, s) {
      var n = (s && s.name) || id;
      return /\.py$/.test(n) ? n : n + '.py';
    }
    function currentName() {
      if (!ST.file) return 'main.py';
      var s = snippets()[ST.file];
      return displayName(ST.file, s);
    }
    function currentCode() { return ed.get(); }
    function currentRecoveryKey() { return RECOVERY_KEY + ':' + (ST.file || 'main'); }
    function fileKey(id) { return id == null ? '__main__' : String(id); }
    function idFromKey(key) { return key === '__main__' ? null : key; }
    function getCodeForFile(id) {
      if (!id) { try { return localStorage.getItem(LAST_KEY) || STARTER; } catch (e) { return STARTER; } }
      var data = snippets()[id]; return data ? (data.code || '') : '';
    }
    function fileNameFor(id) { return id ? displayName(id, snippets()[id]) : 'main.py'; }

    function renderTabs() {
      if (!tabsBox) return;
      if (!ST.openTabs.some(function (id) { return id == null; })) ST.openTabs.unshift(null);
      tabsBox.innerHTML = '';
      ST.openTabs.forEach(function (id) {
        var isActive = ST.file === id;
        var tab = document.createElement('button');
        tab.type = 'button'; tab.className = 'ide-tab' + (isActive ? ' active' : '');
        tab.setAttribute('role', 'tab'); tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
        var icon = document.createElement('span'); icon.className = 'f-ic'; icon.textContent = id == null ? 'py' : 'file';
        var label = document.createElement('span'); label.textContent = fileNameFor(id);
        tab.appendChild(icon); tab.appendChild(label);
        if (isActive && ST.dirty) { var dot = document.createElement('span'); dot.className = 't-dot'; dot.title = 'Unsaved changes'; tab.appendChild(dot); }
        if (ST.openTabs.length > 1) {
          var close = document.createElement('span'); close.className = 'tab-close'; close.textContent = '×'; close.title = 'Close tab';
          close.addEventListener('click', function (e) {
            e.stopPropagation();
            if (ST.file === id && ST.dirty) doSave();
            ST.openTabs = ST.openTabs.filter(function (openId) { return openId !== id; });
            if (!ST.openTabs.length) ST.openTabs = [null];
            if (ST.file === id) openFile(ST.openTabs[ST.openTabs.length - 1], false);
            else { renderTabs(); }
          });
          tab.appendChild(close);
        }
        tab.addEventListener('click', function () { openFile(id, true); });
        tabsBox.appendChild(tab);
      });
      try { localStorage.setItem(TABS_KEY, JSON.stringify(ST.openTabs)); } catch (e) { /* ignore */ }
      updateBreadcrumb();
    }
    function markDirty() {
      ST.dirty = true;
      if (savedEl) { savedEl.textContent = 'unsaved…'; savedEl.className = 'st-item st-warn'; }
      renderTabs();
    }
    function markSaved() {
      ST.dirty = false;
      if (savedEl) { savedEl.textContent = 'saved'; savedEl.className = 'st-item st-ok'; }
      renderTabs();
    }
    var saveTimer = null;
    var splitSaveTimer = null;
    function scheduleSave() {
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(function () { saveTimer = null; doSave(); }, 550);
    }
    function scheduleSplitSave() {
      if (splitSaveTimer) clearTimeout(splitSaveTimer);
      splitSaveTimer = setTimeout(function () { splitSaveTimer = null; saveSplit(); }, 550);
    }
    function doSave() {
      var code = ed.get();
      if (!ST.file) {
        try { localStorage.setItem(LAST_KEY, code); } catch (e) { /* ignore */ }
      } else {
        var s = snippets()[ST.file];
        if (s) N.progress.csSaveSnippet(ST.file, s.name, code);
      }
      try { sessionStorage.removeItem(currentRecoveryKey()); } catch (e) { /* ignore */ }
      markSaved();
      renderFiles();
    }
    function forceSave() {
      if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
      doSave();
      U.toast('Saved ' + currentName() + '.', 'ok');
    }
    function saveSplit() {
      if (!splitEd) return;
      if (ST.splitFile === ST.file) { doSave(); ST.splitDirty = false; return; }
      var code = splitEd.get();
      if (ST.splitFile) {
        var item = snippets()[ST.splitFile];
        if (item) N.progress.csSaveSnippet(ST.splitFile, item.name, code);
      } else {
        try { localStorage.setItem(LAST_KEY, code); } catch (e) { /* ignore */ }
      }
      ST.splitDirty = false; renderFiles(); refreshSplitOptions();
    }
    function forceSaveSplit() {
      if (splitSaveTimer) { clearTimeout(splitSaveTimer); splitSaveTimer = null; }
      saveSplit(); U.toast('Saved split file ' + fileNameFor(ST.splitFile) + '.', 'ok');
    }
    function openFile(id, keepTab) {
      id = id || null;
      if (ST.file === id) {
        if (keepTab !== false && !ST.openTabs.some(function (openId) { return openId === id; })) ST.openTabs.push(id);
        try { localStorage.setItem(ACTIVE_FILE_KEY, fileKey(id)); } catch (e) { /* storage may be disabled */ }
        if (keepTab !== false) renderTabs();
        return;
      }
      if (ST.dirty) doSave();
      ST.file = id;
      if (keepTab !== false && !ST.openTabs.some(function (openId) { return openId === id; })) ST.openTabs.push(id);
      try { localStorage.setItem(ACTIVE_FILE_KEY, fileKey(id)); } catch (e) { /* storage may be disabled */ }
      ST.loading = true;
      var nextCode = getCodeForFile(id);
      try {
        var nextRecovery = sessionStorage.getItem(RECOVERY_KEY + ':' + (id || 'main'));
        if (nextRecovery && nextRecovery !== nextCode) nextCode = nextRecovery;
      } catch (e) { /* ignore */ }
      ed.set(nextCode);
      ST.loading = false;
      markSaved();
      renderFiles();
      if (ST.splitFile === ST.file && splitEd) { ST.syncingSplit = true; splitEd.set(ed.get()); ST.syncingSplit = false; }
      ed.focus();
    }
    function renderFiles() {
      var snips = snippets();
      var ids = Object.keys(snips).sort(function (a, b) { return (snips[b].at || 0) - (snips[a].at || 0); });
      if (fileCount) fileCount.textContent = (ids.length + 1) + (ids.length + 1 === 1 ? ' file' : ' files');
      filesBox.innerHTML = '';
      var mainRow = U.el('button', { 'class': 'ide-file' + (ST.file ? '' : ' active'), type: 'button' });
      mainRow.innerHTML = '<span class="f-ic">py</span><span class="f-name">main.py</span>';
      mainRow.addEventListener('click', function () { openFile(null, true); });
      filesBox.appendChild(mainRow);
      ids.forEach(function (sid) {
        var item = snips[sid];
        var row = U.el('button', { 'class': 'ide-file' + (ST.file === sid ? ' active' : ''), type: 'button' });
        row.innerHTML = '<span class="f-ic">file</span><span class="f-name">' + U.esc(displayName(sid, item)) + '</span>' +
          '<span class="f-menu" role="button" aria-label="File actions for ' + U.esc(displayName(sid, item)) + '" title="Rename · duplicate · delete">⋯</span>' +
          '<span class="f-del" role="button" aria-label="Delete ' + U.esc(displayName(sid, item)) + '" title="Delete file">✕</span>';
        row.addEventListener('click', function (e) { if (e.target && e.target.classList && (e.target.classList.contains('f-del') || e.target.classList.contains('f-menu'))) return; openFile(sid, true); });
        row.querySelector('.f-menu').addEventListener('click', function (e) {
          e.stopPropagation();
          openFileMenu(sid, e.currentTarget);
        });
        row.querySelector('.f-del').addEventListener('click', function (e) {
          e.stopPropagation();
          N.progress.csDeleteSnippet(sid);
          ST.openTabs = ST.openTabs.filter(function (openId) { return openId !== sid; });
          if (ST.file === sid) { ST.file = null; ST.dirty = false; openFile(null, true); }
          if (ST.splitFile === sid) loadSplitFile(null);
          renderFiles(); U.toast('Deleted ' + displayName(sid, item) + '.', 'info');
        });
        filesBox.appendChild(row);
      });
      renderTabs(); refreshSplitOptions(); renderOutline(); renderMinimap();
    }

    function refreshSplitOptions() {
      if (!splitFileSelect) return;
      var snips = snippets();
      var ids = Object.keys(snips).sort();
      var existing = splitFileSelect.value;
      splitFileSelect.innerHTML = '';
      var mainOpt = document.createElement('option'); mainOpt.value = '__main__'; mainOpt.textContent = 'main.py'; splitFileSelect.appendChild(mainOpt);
      ids.forEach(function (id) { var opt = document.createElement('option'); opt.value = id; opt.textContent = fileNameFor(id); splitFileSelect.appendChild(opt); });
      splitFileSelect.value = ST.splitFile ? ST.splitFile : '__main__';
      if (existing && Array.prototype.some.call(splitFileSelect.options, function (o) { return o.value === existing; })) splitFileSelect.value = existing;
    }
    function loadSplitFile(id) {
      ST.splitFile = id || null;
      ST.loading = true; splitEd.set(getCodeForFile(ST.splitFile)); ST.loading = false;
      ST.splitDirty = false; refreshSplitOptions(); renderMinimap();
    }
    function toggleSplitView(force) {
      var show = typeof force === 'boolean' ? force : splitView.hidden;
      splitView.hidden = !show;
      splitToggleBtn.classList.toggle('active', show);
      splitToggleBtn.textContent = show ? 'Close Split' : 'Split View';
      if (show) {
        var candidate = Object.keys(snippets()).find(function (id) { return id !== ST.file; });
        loadSplitFile(ST.file == null ? (candidate || null) : null);
        setTimeout(function () { splitEd.refresh(); }, 20);
      }
    }
    if (splitFileSelect) splitFileSelect.addEventListener('change', function () { loadSplitFile(splitFileSelect.value === '__main__' ? null : splitFileSelect.value); });
    if (splitToggleBtn) splitToggleBtn.addEventListener('click', function () { toggleSplitView(); });
    document.getElementById('pg-split-close').addEventListener('click', function () { toggleSplitView(false); });

    function ensureMinimap() {
      if (document.getElementById('pg-minimap')) return document.getElementById('pg-minimap');
      var map = document.createElement('div'); map.id = 'pg-minimap'; map.className = 'ide-minimap'; map.title = 'Click to navigate through the file'; map.setAttribute('aria-label', 'Code minimap');
      var lines = document.createElement('div'); lines.className = 'ide-minimap-lines'; map.appendChild(lines);
      document.getElementById('pg-editor').appendChild(map);
      map.addEventListener('click', function (e) {
        var rect = map.getBoundingClientRect();
        var total = ed.get().split('\n').length;
        jumpToLine(Math.max(1, Math.min(total, Math.ceil(((e.clientY - rect.top) / Math.max(1, rect.height)) * total))));
      });
      return map;
    }
    function renderMinimap() {
      if (!ed || !document.getElementById('pg-editor')) return;
      var map = ensureMinimap(); var holder = map.firstChild; holder.innerHTML = '';
      var lines = ed.get().split('\n'); var max = Math.min(lines.length, 130);
      for (var i = 0; i < max; i++) {
        var line = document.createElement('span'); line.className = 'ide-minimap-line';
        line.style.width = Math.max(5, Math.min(100, Math.round((lines[i].trim().length / 90) * 100))) + '%';
        holder.appendChild(line);
      }
    }
    function jumpToLine(lineNo) {
      var lines = ed.get().split('\n'); var index = 0;
      for (var i = 0; i < Math.max(0, lineNo - 1); i++) index += lines[i].length + 1;
      ed.textarea.focus(); ed.textarea.setSelectionRange(index, index);
      var lineH = parseFloat(getComputedStyle(ed.textarea).lineHeight) || 22;
      ed.textarea.scrollTop = Math.max(0, (lineNo - 1) * lineH - ed.textarea.clientHeight / 3);
      ed.refresh();
    }
    function symbolList() {
      var lines = ed.get().split('\n'), symbols = [];
      lines.forEach(function (line, i) {
        var m = /^\s*(async\s+)?(def|class)\s+([A-Za-z_][\w]*)/.exec(line);
        if (m) symbols.push({ name: m[3], type: m[2], line: i + 1, indent: (line.match(/^\s*/) || [''])[0].length });
      });
      return symbols;
    }
    function renderOutline() {
      if (!outlineBox) return;
      if (outlineBox.hidden) return;
      var symbols = symbolList(); outlineBox.innerHTML = '<h4>Outline · ' + U.esc(currentName()) + '</h4>';
      if (!symbols.length) { outlineBox.appendChild(document.createTextNode('No functions or classes found.')); return; }
      symbols.forEach(function (sym) {
        var b = document.createElement('button'); b.type = 'button'; b.style.paddingLeft = (8 + Math.min(24, sym.indent)) + 'px';
        b.innerHTML = '<span class="symbol-kind">' + (sym.type === 'class' ? 'C' : 'ƒ') + '</span><span>' + U.esc(sym.name) + '</span><span style="margin-left:auto;color:#888">' + sym.line + '</span>';
        b.addEventListener('click', function () { jumpToLine(sym.line); outlineBox.hidden = true; }); outlineBox.appendChild(b);
      });
    }
    function updateBreadcrumb() {
      if (!breadcrumb) return;
      var line = 1;
      try { line = ed.caret().line; } catch (e) { /* editor initializing */ }
      var lines = ed ? ed.get().split('\n') : [], symbol = '';
      for (var i = Math.min(lines.length - 1, line - 1); i >= 0; i--) {
        var m = /^\s*(?:async\s+)?(def|class)\s+([A-Za-z_][\w]*)/.exec(lines[i]);
        if (m) { symbol = m[2]; break; }
      }
      breadcrumb.textContent = currentName() + (symbol ? '  ›  ' + symbol : '');
    }

    function outlineToggle() { outlineBox.hidden = !outlineBox.hidden; renderOutline(); }
    if (outlineToggleBtn) outlineToggleBtn.addEventListener('click', outlineToggle);

    /* ---------- word wrap (soft wrap) ---------- */
    var wrapBtn = document.getElementById('pg-wrap-toggle');
    function applyWrap(on) {
      ed.wrap.classList.toggle('word-wrap', on);
      if (wrapBtn) {
        wrapBtn.classList.toggle('active', on);
        wrapBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      }
      try { localStorage.setItem(WRAP_KEY, on ? '1' : '0'); } catch (e) { /* ignore */ }
      ed.refresh(); if (splitEd) splitEd.refresh();
    }
    if (wrapBtn) {
      wrapBtn.addEventListener('click', function () {
        applyWrap(!ed.wrap.classList.contains('word-wrap'));
      });
      var savedWrap = false;
      try { savedWrap = localStorage.getItem(WRAP_KEY) === '1'; } catch (e) { /* ignore */ }
      if (savedWrap) applyWrap(true);
    }

    /* ---------- handoff from the Challenge Labs IDE ---------- */
    try {
      var handoff = null;
      try { handoff = JSON.parse(sessionStorage.getItem(HANDOFF_KEY) || 'null'); } catch (e) { handoff = null; }
      if (handoff && typeof handoff.code === 'string') {
        sessionStorage.removeItem(HANDOFF_KEY);
        var hName = String(handoff.name || 'challenge.py').replace(/[\\/:*?"<>|]/g, '_').slice(0, 60);
        if (!/\.py$/i.test(hName)) hName += '.py';
        var hId = 'snip-' + Date.now().toString(36);
        N.progress.csSaveSnippet(hId, hName, handoff.code);
        ST.openTabs.push(hId);
        openFile(hId, true);
        window.setTimeout(function () {
          U.toast('Opened “' + hName + '” from Challenge Labs — press Run to try it.', 'ok');
        }, 350);
      }
    } catch (e) { /* handoff is best-effort */ }

    /* ---------- VS Code-style activity rail + collapsible Explorer ---------- */
    function syncExplorerChrome() {
      var open = !ide.classList.contains('no-explorer');
      [sidebarToggleBtn, activityExplorerBtn].forEach(function (btn) {
        if (!btn) return;
        btn.setAttribute('aria-pressed', open ? 'true' : 'false');
        btn.classList.toggle('active', open);
      });
      if (sidebarToggleBtn) {
        sidebarToggleBtn.textContent = open ? '‹' : '›';
        sidebarToggleBtn.title = open ? 'Collapse Explorer sidebar (Ctrl+B)' : 'Open Explorer sidebar (Ctrl+B)';
      }
    }
    function toggleExplorer(forceOpen) {
      var shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : ide.classList.contains('no-explorer');
      /* animate the collapse/expand, but never while drag-resizing the grip */
      ide.classList.add('explorer-anim');
      ide.classList.toggle('no-explorer', !shouldOpen);
      syncExplorerChrome();
      setTimeout(function () { ide.classList.remove('explorer-anim'); }, 380);
      try { localStorage.setItem(EXPLORER_COLLAPSED_KEY, shouldOpen ? '0' : '1'); } catch (e) { /* storage may be disabled */ }
      window.requestAnimationFrame(function () {
        if (ed && ed.refresh) ed.refresh();
        if (splitEd && splitEd.refresh) splitEd.refresh();
      });
    }
    if (sidebarToggleBtn) sidebarToggleBtn.addEventListener('click', function () { toggleExplorer(); });
    if (activityExplorerBtn) activityExplorerBtn.addEventListener('click', function () { toggleExplorer(); });
    if (activitySearchBtn) activitySearchBtn.addEventListener('click', function () { openPicker('file', activitySearchBtn); });
    if (activityPackagesBtn) activityPackagesBtn.addEventListener('click', function () { pkgBtn.click(); });
    syncExplorerChrome();

    /* ---------- themes ---------- */
    /* Portalled overlays live outside #pg-ide, so they cannot inherit its
       theme variables — copy the live computed palette onto them and flag
       them with .ide-themed so the CSS can re-skin the panel to match the
       active IDE theme (instead of the light paper modal on a dark shell).
       EXCEPTION — fullscreen: while #pg-ide is the fullscreen element the
       browser only paints its OWN subtree, so overlays appended to <body>
       would be invisible. They are parented INTO the IDE for that case. */
    function overlayHost() {
      var fsActive = ide.classList.contains('ny-fs') || document.fullscreenElement === ide || document.webkitFullscreenElement === ide;
      return fsActive ? ide : document.body;
    }
    function copyIdeVars(el) {
      if (!el || !ide) return;
      try {
        var cs = getComputedStyle(ide);
        ['--ide-shell', '--ide-toolbar', '--ide-panel', '--ide-fg', '--ide-muted',
         '--ide-line', '--ide-border', '--ide-accent', '--term-bg', '--term-fg', '--term-border',
         '--term-head', '--term-muted', '--term-accent', '--term-input'].forEach(function (v) {
          var val = cs.getPropertyValue(v);
          if (val) el.style.setProperty(v, val);
        });
        el.classList.add('ide-themed');
      } catch (e) { /* cosmetic only */ }
    }
    function applyTheme(theme) {
      if (THEME_IDS.indexOf(theme) < 0) theme = 'nerdlyy';
      ide.setAttribute('data-theme', theme);
      if (themeSelect) themeSelect.value = theme;
      try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* ignore */ }
      ed.refresh(); if (splitEd) splitEd.refresh(); renderMinimap();
    }
    var startTheme = 'nerdlyy';
    try { startTheme = localStorage.getItem(THEME_KEY) || startTheme; } catch (e) { /* ignore */ }
    applyTheme(startTheme);
    if (themeSelect) themeSelect.addEventListener('change', function () { applyTheme(themeSelect.value); });
    /* v3.8: custom themed dropdown replaces the OS-painted select popup
       (Monokai + friends rendered unreadable option lists in some browsers).
       The select stays the source of truth — this only upgrades the UI. */
    if (themeSelect && N.themePicker) N.themePicker.enhance(themeSelect);

    /* ---------- command palette + quick open ---------- */
    function fileChoices() {
      var list = [{ id: null, name: 'main.py', subtitle: 'Scratch file' }];
      Object.keys(snippets()).forEach(function (id) { list.push({ id: id, name: displayName(id, snippets()[id]), subtitle: 'Python file' }); });
      return list;
    }
    function openPicker(mode, srcBtn) {
      function closePicker() { overlay.remove(); if (srcBtn) srcBtn.classList.remove('active'); }
      var overlay = document.createElement('div'); overlay.className = 'pkg-overlay ide-picker-overlay';
      var panel = document.createElement('div'); panel.className = 'pkg-panel ide-picker-panel';
      copyIdeVars(overlay);   /* theme the portalled palette with the IDE's live palette */
      panel.innerHTML = '<div class="pkg-head"><strong>' + (mode === 'file' ? 'Quick Open' : 'Command Palette') + '</strong><button type="button" class="btn btn-ghost btn-sm" data-close style="margin-left:auto">Esc</button></div><div class="ide-picker-search"><input type="text" data-query aria-label="Search" placeholder="' + (mode === 'file' ? 'Type a file name…' : 'Type a command…') + '"></div><div class="ide-picker-results" data-results></div><div class="ide-picker-hint">↑ ↓ to navigate · Enter to run · Esc to close</div>';
      var query = panel.querySelector('[data-query]'), results = panel.querySelector('[data-results]'), selection = 0, visible = [];
      var commands = [
        ['Run Python File', function () { run(); }],
        ['Debug Python File (line trace)', function () { debugRun(ed.get(), currentName()); }],
        ['Run Current Cell (# %%)', runCurrentCell],
        ['Save File', forceSave],
        ['New Python File', function () { newBtn.click(); }],
        ['Quick Open File…', function () { openPicker('file'); }],
        ['Toggle Split View', function () { toggleSplitView(); }],
        ['Toggle Code Outline', outlineToggle],
        ['Toggle Explorer', function () { toggleExplorer(); }],
        ['Toggle Terminal', function () { ide.classList.toggle('term-collapsed'); }],
        ['Reset Panel Sizes', function () {
          term.style.removeProperty('--term-h');
          try { localStorage.removeItem(TERM_H_KEY); } catch (e) { /* ignore */ }
          ide.style.removeProperty('--ide-explorer-w');
          try { localStorage.removeItem(SIDE_W_KEY); } catch (e) { /* ignore */ }
          refreshEditorsSoon();
          U.toast('Terminal and Explorer sizes reset.', 'ok');
        }],
        ['Open Package Manager', function () { pkgBtn.click(); }],
        ['Format Code (Shift+Alt+F)', function () { runFormat(); }],
        ['Import a .py file…', function () { importBtn.click(); }],
        ['Clear Terminal', function () { con.innerHTML = ''; meta.textContent = ''; }],
        ['Toggle Word Wrap', function () { wrapBtn.click(); }]
      ];
      THEMES.forEach(function (t) {
        commands.push(['Theme: ' + t[1], function () { applyTheme(t[0]); }]);
      });
      function runSelected() { if (!visible.length) return; var v = visible[selection]; closePicker(); if (v.openFile) openFile(v.id, true); else v.run(); }
      function draw() {
        results.innerHTML = ''; selection = 0;
        var q = query.value.trim().toLowerCase();
        if (mode === 'file') {
          visible = fileChoices().filter(function (f) { return !q || (f.name + ' ' + f.subtitle).toLowerCase().indexOf(q) >= 0; }).map(function (f) { return { label: f.name, subtitle: f.subtitle, id: f.id, openFile: true }; });
        } else {
          visible = commands.filter(function (c) { return !q || c[0].toLowerCase().indexOf(q) >= 0; }).map(function (c) { return { label: c[0], subtitle: 'Command', run: c[1] }; });
        }
        visible.forEach(function (item, i) {
          var b = document.createElement('button'); b.type = 'button'; b.className = 'ide-picker-item' + (i === 0 ? ' active' : '');
          var l = document.createElement('span'); l.textContent = item.label;
          var sub = document.createElement('small'); sub.textContent = item.subtitle || '';
          b.appendChild(l); b.appendChild(sub);
          b.addEventListener('mouseenter', function () { selection = i; syncSelection(); });
          b.addEventListener('click', runSelected); results.appendChild(b);
        });
        if (!visible.length) results.innerHTML = '<div class="ide-picker-empty">No matching ' + (mode === 'file' ? 'files' : 'commands') + '.</div>';
      }
      function syncSelection() { Array.prototype.forEach.call(results.children, function (b, i) { b.classList.toggle('active', i === selection); }); }
      query.addEventListener('input', draw);
      query.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') { e.preventDefault(); selection = visible.length ? (selection + 1) % visible.length : 0; syncSelection(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); selection = visible.length ? (selection + visible.length - 1) % visible.length : 0; syncSelection(); }
        else if (e.key === 'Enter') { e.preventDefault(); runSelected(); }
        else if (e.key === 'Escape') { closePicker(); }
      });
      panel.querySelector('[data-close]').addEventListener('click', closePicker);
      overlay.addEventListener('click', function (e) { if (e.target === overlay) closePicker(); });
      overlay.appendChild(panel); overlayHost().appendChild(overlay); draw(); query.focus();
      if (srcBtn) srcBtn.classList.add('active');
    }
    if (commandBtn) commandBtn.addEventListener('click', function () { openPicker('command'); });
    if (quickOpenBtn) quickOpenBtn.addEventListener('click', function () { openPicker('file'); });
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'p') { e.preventDefault(); openPicker('command'); }
      else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'p') { e.preventDefault(); openPicker('file'); }
      else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'b' && !(document.activeElement.matches && document.activeElement.matches('input,textarea') && !document.activeElement.classList.contains('cse-text'))) { e.preventDefault(); toggleExplorer(); }
      else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'j' && !(document.activeElement.matches && document.activeElement.matches('input,textarea') && !document.activeElement.classList.contains('cse-text'))) { e.preventDefault(); ide.classList.toggle('term-collapsed'); }
    });

    /* ---------- notebook-style # %% cells ---------- */
    function runCurrentCell() {
      var source = ed.get(), lines = source.split('\n'), caretLine = Math.max(0, ed.caret().line - 1);
      var markers = [];
      lines.forEach(function (line, i) { if (/^\s*#\s*%%/.test(line)) markers.push(i); });
      if (!markers.length) { U.toast('No # %% cell markers found — running the whole file in the notebook namespace.', 'info'); run(source, { fileName: currentName(), persistent: true }); return; }
      var start = 0, end = lines.length;
      markers.forEach(function (n) { if (n <= caretLine) start = n + 1; else if (end === lines.length) end = n; });
      var cell = lines.slice(start, end).join('\n');
      if (!cell.trim()) { U.toast('This cell is empty.', 'warn'); return; }
      run(cell, { fileName: currentName() + ' · cell', persistent: true });
    }

    /* ---------- safe, browser-local integrated terminal ---------- */
    if (terminalForm) terminalForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var cmd = (terminalCommand.value || '').trim(); terminalCommand.value = '';
      if (!cmd) return;
      termHistPush(cmd);
      var parts = cmd.split(/\s+/), verb = parts[0].toLowerCase(), arg = parts.slice(1).join(' ');
      setTermTab('terminal'); write('$ ' + cmd + '\n', 'out-meta');
      if (verb === 'clear') { con.innerHTML = ''; meta.textContent = ''; return; }
      if (verb === 'help') {
        write('Browser terminal commands:\n  python [file.py]  run a Python file\n  python --version  show interpreter version\n  pip install NAME  install a package (persists; restored after restarts)\n  pip list          show installed packages\n  ls  list project files\n  cat FILE.py  print a file\n  clear  clear output\n\nThis is a browser sandbox, not an operating-system shell.\nCatalog packages (numpy, requests, pandas, sympy, cv2, …) also install\nautomatically the first time your code imports them.\n'); return;
      }
      if (verb === 'ls' || verb === 'dir') { write(fileChoices().map(function (f) { return f.name; }).join('\n') + '\n'); return; }
      if (verb === 'cat') {
        var target = fileChoices().find(function (f) { return f.name === arg; });
        if (!target) { write('File not found: ' + arg + '\n', 'out-error'); return; }
        write(getCodeForFile(target.id) + '\n'); return;
      }
      if ((verb === 'python' || verb === 'python3') && (arg === '--version' || arg === '-V')) {
        N.pyengine.load().then(function () { write('Python ' + N.pyengine.version() + '\n'); }).catch(function (err) { write(String(err.message || err) + '\n', 'out-error'); }); return;
      }
      if (verb === 'pip' && parts[1] === 'install') {
        var pkg = parts.slice(2).join(' ');
        if (!pkg || !/^[A-Za-z0-9][A-Za-z0-9._-]*(==[A-Za-z0-9._+-]+)?$/.test(pkg)) { write('Usage: pip install package-name\n', 'out-error'); return; }
        write('Installing ' + pkg + ' through Pyodide…\n', 'out-meta');
        N.pyengine.installPackage(pkg).then(function (r) { write((r.ok ? '✓ ' + pkg + ' installed — remembered, so it survives restarts and reloads\n' : 'Install failed: ' + (r.error || 'unknown error') + '\n'), r.ok ? 'out-meta' : 'out-error'); if (r.log) write(r.log + '\n'); }).catch(function (err) { write(String(err.message || err) + '\n', 'out-error'); }); return;
      }
      if (verb === 'pip' && (parts[1] === 'list' || parts[1] === 'ls')) {
        write('Reading installed packages…\n', 'out-meta');
        N.pyengine.listPackages().then(function (r) { write((r.log || '') + '\n', r.ok ? '' : 'out-error'); }).catch(function (err) { write(String(err.message || err) + '\n', 'out-error'); }); return;
      }
      if (verb === 'pip' && parts[1] === 'uninstall') {
        write('Uninstalling is not supported in the browser sandbox — packages are removed when you clear this site\'s storage in the browser settings.\n', 'out-warn'); return;
      }
      if (verb === 'python' || verb === 'python3' || verb === 'run') {
        if (arg && arg !== currentName()) {
          var requested = fileChoices().find(function (f) { return f.name === arg; });
          if (!requested) { write('File not found: ' + arg + '\n', 'out-error'); return; }
          openFile(requested.id, true);
          run(getCodeForFile(requested.id), { fileName: requested.name });
        } else run(ed.get(), { fileName: currentName() });
        return;
      }
      write('Command not available in the browser sandbox. Type help for supported commands.\n', 'out-error');
    });

    /* Restore recently opened tabs but never reference deleted snippets. */
    try {
      var savedTabs = JSON.parse(localStorage.getItem(TABS_KEY) || '[]');
      if (Array.isArray(savedTabs)) {
        ST.openTabs = [null];
        savedTabs.forEach(function (id) { if (id != null && snippets()[id] && !ST.openTabs.includes(id)) ST.openTabs.push(id); });
        if (ST.file && snippets()[ST.file] && !ST.openTabs.includes(ST.file)) ST.openTabs.push(ST.file);
      }
      localStorage.setItem(ACTIVE_FILE_KEY, fileKey(ST.file));
    } catch (e) { ST.openTabs = [null]; }

    newBtn.addEventListener('click', function () {
      var n = Object.keys(snippets()).length + 1;
      var name = 'file' + n + '.py';
      var id = 'snip-' + Date.now().toString(36);
      N.progress.csSaveSnippet(id, name, '# New File - Happy Coding\n');
      openFile(id);
      U.toast('Created ' + name + '.', 'ok');
    });

    /* download current file */
    dlBtn.addEventListener('click', function () {
      var name = currentName().replace(/[^\w.-]/g, '_');
      var blob = new Blob([ed.get()], { type: 'text/x-python' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
      U.toast('Downloaded ' + name, 'ok');
    });

    /* ---------- examples dropdown (kept simple: menu of buttons) ----------
       Every modal gets the same treatment: backdrop click, ✕ and Escape close. */
    function escapeClosable(ov, onClose) {
      var onKey = function (e) { if (e.key === 'Escape' && ov.isConnected) { ov.remove(); document.removeEventListener('keydown', onKey); } };
      document.addEventListener('keydown', onKey);
      /* stop listening once the overlay is gone for any reason */
      var mo = new MutationObserver(function () {
        if (!ov.isConnected) { document.removeEventListener('keydown', onKey); mo.disconnect(); if (onClose) onClose(); }
      });
      mo.observe(document.body, { childList: true, subtree: true });
    }
    exBtn.addEventListener('click', function () {
      var ov = U.el('div', { 'class': 'pkg-overlay' });
      copyIdeVars(ov);   /* keep the examples gallery on the IDE palette */
      var panel = U.el('div', { 'class': 'pkg-panel' });
      panel.innerHTML = '<div class="pkg-head"><h3>' + U.icon('flask') + ' Load an example</h3>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-close style="margin-left:auto">✕ Close</button></div>' +
        '<div class="pkg-body" data-list style="display:grid;gap:6px"></div>';
      var list = panel.querySelector('[data-list]');
      EXAMPLES.forEach(function (ex) {
        var b = U.el('button', { 'class': 'btn btn-ghost btn-sm', type: 'button', style: 'justify-content:flex-start;text-align:left' }, ex.name);
        b.addEventListener('click', function () {
          if (ST.file) openFile(null, true);
          ed.set(ex.code);
          stdinTa.value = ex.stdin || '';
          forceSave();
          con.innerHTML = '';
          meta.textContent = 'Example loaded — press Run';
          showTerminalTab();
          ov.remove();
        });
        list.appendChild(b);
      });
      panel.querySelector('[data-close]').addEventListener('click', function () { ov.remove(); });
      ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); });
      escapeClosable(ov);
      ov.appendChild(panel);
      overlayHost().appendChild(ov);
    });

    /* ---------- package manager + browser-compatible environment profiles ---------- */
    pkgBtn.addEventListener('click', function () {
      var ov = U.el('div', { 'class': 'pkg-overlay' });
      copyIdeVars(ov);   /* keep the package manager on the IDE palette */
      var panel = U.el('div', { 'class': 'pkg-panel' });
      panel.innerHTML =
        '<div class="pkg-head"><h3>' + U.icon('flask') + ' Python Packages &amp; Environments</h3>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-close style="margin-left:auto">✕ Close</button></div>' +
        '<div class="pkg-body">' +
          '<p class="pkg-note">Install Python libraries in the bundled Pyodide runtime. Scientific packages such as <code>numpy</code>, <code>pandas</code>, <code>matplotlib</code>, <code>scipy</code>, <code>sympy</code>, <code>scikit-learn</code> and <code>pillow</code> use version-matched Pyodide builds; compatible pure-Python packages use <code>micropip</code>.</p>' +
          '<p class="pkg-note"><b>Auto-install:</b> catalog packages (requests, numpy, pandas, cv2, …) load automatically the first time your code imports them. <b>Persistence:</b> installed packages are remembered in this browser and restored automatically after engine restarts or page reloads.</p>' +
          '<div class="pkg-row"><input type="text" class="num-input" data-pkg placeholder="Package names, comma-separated — e.g. rich, sympy" aria-label="Package names"><button type="button" class="btn btn-primary btn-sm" data-install>Install list</button></div>' +
          '<div class="ide-env-box"><div class="ide-env-title">Environment profiles <span>Save dependency lists for reuse</span></div>' +
            '<div class="ide-env-row"><select data-profile aria-label="Environment profile"></select><button type="button" class="btn btn-ghost btn-sm" data-load-profile>Load list</button></div>' +
            '<div class="ide-env-row"><input type="text" class="num-input" data-profile-name placeholder="Name this profile…" aria-label="Profile name"><button type="button" class="btn btn-ghost btn-sm" data-save-profile>Save profile</button></div>' +
          '</div>' +
          '<p class="pkg-note">Profiles save requirements in this browser so you can reload a group of packages. Browser Python cannot create isolated OS-level <code>venv</code> directories; profiles share one WebAssembly interpreter and installed packages reset when the engine restarts. Package downloads require internet access the first time.</p>' +
          '<div class="pkg-log" data-log></div>' +
        '</div>';
      var input = panel.querySelector('[data-pkg]');
      var instBtn = panel.querySelector('[data-install]');
      var profileSelect = panel.querySelector('[data-profile]');
      var profileName = panel.querySelector('[data-profile-name]');
      var logEl = panel.querySelector('[data-log]');
      panel.querySelector('[data-close]').addEventListener('click', function () { ov.remove(); });
      ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); });
      escapeClosable(ov, function () { if (activityPackagesBtn) activityPackagesBtn.classList.remove('active'); });
      if (activityPackagesBtn) activityPackagesBtn.classList.add('active');

      var presetProfiles = {
        'Starter utilities': ['rich', 'requests', 'beautifulsoup4'],
        'Scientific computing': ['numpy', 'scipy', 'sympy'],
        'Data science': ['numpy', 'pandas', 'matplotlib', 'scikit-learn'],
        'Visualization': ['numpy', 'pandas', 'matplotlib', 'pillow'],
        'Notebook essentials': ['ipython', 'numpy', 'pandas', 'matplotlib'],
        'Web and parsing': ['requests', 'beautifulsoup4', 'lxml']
      };
      var customProfiles = {};
      try { customProfiles = JSON.parse(localStorage.getItem(ENV_PROFILES_KEY) || '{}') || {}; } catch (e) { customProfiles = {}; }
      function log(text, cls) {
        logEl.classList.add('show');
        var span = document.createElement('span');
        if (cls) span.className = cls;
        span.style.color = cls === 'err' ? '#FF9A85' : cls === 'ok' ? '#63E6BE' : '';
        span.textContent = text + '\n';
        logEl.appendChild(span); logEl.scrollTop = logEl.scrollHeight;
      }
      function fillProfiles(selectValue) {
        profileSelect.innerHTML = '';
        Object.keys(presetProfiles).forEach(function (name) {
          var option = document.createElement('option'); option.value = 'preset:' + name; option.textContent = name; profileSelect.appendChild(option);
        });
        Object.keys(customProfiles).sort().forEach(function (name) {
          var option = document.createElement('option'); option.value = 'custom:' + name; option.textContent = 'Saved: ' + name; profileSelect.appendChild(option);
        });
        if (selectValue && Array.prototype.some.call(profileSelect.options, function (option) { return option.value === selectValue; })) profileSelect.value = selectValue;
      }
      function selectedProfilePackages() {
        var value = profileSelect.value || '';
        var name = value.slice(value.indexOf(':') + 1);
        return (value.indexOf('custom:') === 0 ? customProfiles[name] : presetProfiles[name]) || [];
      }
      function parsePackages(value) {
        var parts = String(value || '').split(/[\n,]+/).map(function (name) { return name.trim(); }).filter(Boolean);
        return parts.filter(function (name, index) { return parts.indexOf(name) === index; });
      }
      fillProfiles();
      profileSelect.addEventListener('change', function () { input.value = selectedProfilePackages().join(', '); });
      panel.querySelector('[data-load-profile]').addEventListener('click', function () {
        input.value = selectedProfilePackages().join(', '); input.focus();
      });
      panel.querySelector('[data-save-profile]').addEventListener('click', function () {
        var name = (profileName.value || '').trim(); var packages = parsePackages(input.value);
        if (!name || !packages.length) { U.toast('Enter a profile name and at least one package.', 'warn'); return; }
        if (!/^[A-Za-z0-9 _.-]{2,40}$/.test(name)) { U.toast('Use 2–40 letters, numbers, spaces, dots, underscores or hyphens.', 'warn'); return; }
        customProfiles[name] = packages;
        try { localStorage.setItem(ENV_PROFILES_KEY, JSON.stringify(customProfiles)); } catch (e) { U.toast('Could not save the profile in this browser.', 'warn'); return; }
        fillProfiles('custom:' + name); U.toast('Saved environment profile: ' + name, 'ok');
        log('Saved profile "' + name + '" with ' + packages.length + ' package(s).', 'ok');
      });
      function install() {
        var packages = parsePackages(input.value);
        if (!packages.length) { U.toast('Type package names or load an environment profile first.', 'warn'); return; }
        var invalid = packages.find(function (pkg) { return !/^[A-Za-z0-9][A-Za-z0-9._-]*(?:\[[a-zA-Z,]+\])?(?:===|==|>=|~=|<=|<|>)?[A-Za-z0-9._!+-]*$/.test(pkg); });
        if (invalid) { U.toast('Invalid package specification: ' + invalid, 'warn'); return; }
        instBtn.disabled = true; panel.querySelector('[data-save-profile]').disabled = true;
        var okCount = 0, failCount = 0;
        var chain = Promise.resolve();
        packages.forEach(function (pkg) {
          chain = chain.then(function () {
            log('Installing ' + pkg + ' …');
            return N.pyengine.installPackage(pkg).then(function (result) {
              if (result.log) log(result.log);
              if (result.ok) { okCount++; log('✓ ' + pkg + ' installed.', 'ok'); }
              else { failCount++; log('✗ ' + pkg + ': ' + (result.error || 'Install failed.'), 'err'); }
            });
          });
        });
        chain.catch(function (error) { failCount++; log('✗ ' + String(error && error.message || error), 'err'); }).then(function () {
          instBtn.disabled = false; panel.querySelector('[data-save-profile]').disabled = false;
          log('Finished: ' + okCount + ' installed, ' + failCount + ' failed.');
          U.toast(okCount + ' package(s) installed' + (failCount ? '; ' + failCount + ' failed.' : '.'), failCount ? 'warn' : 'ok');
        });
      }
      instBtn.addEventListener('click', install);
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') install(); });
      profileSelect.value = 'preset:Scientific computing';
      input.value = presetProfiles['Scientific computing'].join(', ');
      ov.appendChild(panel); overlayHost().appendChild(ov);
      setTimeout(function () { input.focus(); }, 60);
    });

    /* ---------- format / import .py / file actions (rename · duplicate) ---------- */
    var importBtn = document.getElementById('pg-import');
    var formatBtn = document.getElementById('pg-format');
    var fileMenuEl = null;

    function closeFileMenu() {
      if (!fileMenuEl) return;
      fileMenuEl.remove();
      fileMenuEl = null;
      document.removeEventListener('pointerdown', fileMenuOutside, true);
      document.removeEventListener('keydown', fileMenuKey, true);
    }
    function fileMenuOutside(e) { if (fileMenuEl && !fileMenuEl.contains(e.target)) closeFileMenu(); }
    function fileMenuKey(e) { if (e.key === 'Escape') closeFileMenu(); }

    function openFileMenu(sid, anchor) {
      closeFileMenu();
      var item = snippets()[sid];
      if (!item) return;
      var menu = U.el('div', { 'class': 'ide-file-menu', role: 'menu', 'aria-label': 'File actions' });
      var mk = function (label, icon, fn) {
        var b = U.el('button', { 'class': 'ide-file-menu-item', type: 'button', role: 'menuitem' });
        b.innerHTML = '<span class="m-ic">' + icon + '</span>' + label;
        b.addEventListener('click', function () { closeFileMenu(); fn(); });
        menu.appendChild(b);
      };
      mk('Rename', '✎', function () {
        var current = displayName(sid, item);
        var next = window.prompt('Rename file:', current);
        if (next == null) return;
        next = next.trim().replace(/[\\/:*?"<>|]/g, '_').slice(0, 60);
        if (!next) return;
        if (!/\.py$/i.test(next)) next += '.py';
        if (next === current) return;
        N.progress.csSaveSnippet(sid, next, (snippets()[sid] || {}).code || '');
        renderFiles();
        U.toast('Renamed to ' + next + '.', 'ok');
      });
      mk('Duplicate', '⧉', function () {
        var src = snippets()[sid];
        if (!src) return;
        var copyName = displayName(sid, src).replace(/\.py$/i, '') + ' copy.py';
        var nid = 'snip-' + Date.now().toString(36) + 'c';
        N.progress.csSaveSnippet(nid, copyName, src.code || '');
        renderFiles();
        U.toast('Created ' + copyName + '.', 'ok');
      });
      mk('Delete', '✕', function () {
        N.progress.csDeleteSnippet(sid);
        ST.openTabs = ST.openTabs.filter(function (openId) { return openId !== sid; });
        if (ST.file === sid) { ST.file = null; ST.dirty = false; openFile(null, true); }
        if (ST.splitFile === sid) loadSplitFile(null);
        renderFiles();
        U.toast('Deleted ' + displayName(sid, item) + '.', 'info');
      });
      document.body.appendChild(menu);
      var r = anchor.getBoundingClientRect();
      var mw = menu.offsetWidth || 150, mh = menu.offsetHeight || 100;
      var left = Math.min(Math.max(8, r.left), window.innerWidth - mw - 8);
      var top = r.bottom + 6;
      if (top + mh > window.innerHeight - 8) top = Math.max(8, r.top - mh - 6);
      menu.style.left = left + 'px';
      menu.style.top = top + 'px';
      fileMenuEl = menu;
      document.addEventListener('pointerdown', fileMenuOutside, true);
      document.addEventListener('keydown', fileMenuKey, true);
    }

    function runFormat() {
      var r = ed.format();
      if (!r || !r.ok) {
        U.toast('Could not format safely — check for unbalanced brackets or an unterminated quote.', 'warn');
        return;
      }
      U.toast(r.changed ? 'Code formatted — press Ctrl+Z to undo.' : 'Code is already tidy.', r.changed ? 'ok' : 'info');
    }
    if (formatBtn) formatBtn.addEventListener('click', runFormat);
    document.addEventListener('keydown', function (e) {
      if (e.shiftKey && e.altKey && (e.key === 'F' || e.key === 'f') && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        runFormat();
      }
    });

    function importPyFile(file) {
      if (!/\.py$/i.test(file.name)) { U.toast('Only .py files can be imported (got ' + file.name + ').', 'warn'); return; }
      if (file.size > 200000) { U.toast('That file is too large to import (max 200 KB).', 'warn'); return; }
      var reader = new FileReader();
      reader.onload = function () {
        var name = file.name.replace(/[\\/:*?"<>|]/g, '_').slice(0, 60);
        var id = 'snip-' + Date.now().toString(36) + 'i';
        N.progress.csSaveSnippet(id, name, String(reader.result || ''));
        ST.openTabs.push(id);
        openFile(id, true);
        U.toast('Imported ' + name + ' into your Playground.', 'ok');
      };
      reader.onerror = function () { U.toast('Could not read ' + file.name + '.', 'warn'); };
      reader.readAsText(file);
    }
    var importInput = document.getElementById('pg-import-input');
    if (importInput) importInput.addEventListener('change', function () {
      var files = Array.prototype.slice.call(importInput.files || []);
      files.forEach(importPyFile);
      importInput.value = '';
    });
    if (importBtn) importBtn.addEventListener('click', function () { if (importInput) importInput.click(); });
    /* drag a .py file anywhere onto the IDE to import it */
    var dragDepth = 0;
    ide.addEventListener('dragenter', function (e) { e.preventDefault(); dragDepth++; ide.classList.add('drag-import'); });
    ide.addEventListener('dragover', function (e) { e.preventDefault(); });
    ide.addEventListener('dragleave', function () { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) ide.classList.remove('drag-import'); });
    ide.addEventListener('drop', function (e) {
      e.preventDefault();
      dragDepth = 0;
      ide.classList.remove('drag-import');
      var files = Array.prototype.slice.call((e.dataTransfer && e.dataTransfer.files) || []);
      files.forEach(importPyFile);
    });

    /* ---------- boot ---------- */
    renderFiles();
    markSaved();
    N.progress.onChange(function () { renderFiles(); });
    window.addEventListener('beforeunload', function () {
      if (ST.dirty) doSave();
      if (ST.splitDirty) saveSplit();
    });
    /* Warm the bundled WebAssembly interpreter while the user is choosing a
       file. That removes the engine-download/initialization wait from the
       first Run click whenever the page has had time to finish loading. */
    write('Preparing the local Python runtime in the background…\n', 'out-meta');
    meta.textContent = 'warming Python runtime…';
    N.pyengine.load().then(function () {
      con.innerHTML = '';
      write('✓ Python ' + N.pyengine.version() + ' is ready. Run a file or type help below.\n', 'out-meta');
      meta.textContent = 'runtime ready';
    }).catch(function (e) {
      write('Runtime warm-up failed; Run will retry. ' + String(e && e.message || e) + '\n', 'out-warn');
      meta.textContent = 'runtime will retry on Run';
    });
  });
})(window.NERDLYY = window.NERDLYY || {});
