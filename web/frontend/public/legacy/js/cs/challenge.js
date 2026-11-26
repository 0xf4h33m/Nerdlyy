/* Nerdlyy CS — challenge page (cs-challenge.html?id=<challenge id>).
   Brief + built-in IDE (N.editor) + free Run with your own stdin + judged
   test runs (N.pyengine.runTests). Hidden tests are masked; a full pass
   awards XP once (N.progress.csMarkSolved) and unlocks the next challenge. */
(function (N) {
  'use strict';
  var U = N.utils;

  document.addEventListener('DOMContentLoaded', function () {
    var root = document.getElementById('challenge-root');
    if (!root || !N.csChallenges) return;

    var id = new URLSearchParams(location.search).get('id');
    var C = id && N.csChallenges.byId[id];
    if (!C) {
      root.innerHTML = '<div class="empty-state">' +
        '<img class="illus" src="assets/illustrations/not-found.svg" width="190" height="190" alt="">' +
        '<h3>Challenge not found</h3><p class="small" style="margin:0">Browse the ' +
        '<a href="cs-labs.html">challenge catalogue</a> to pick a problem.</p></div>';
      return;
    }
    document.title = C.title + ' — Python Challenge — Nerdlyy';
    document.getElementById('crumb-id').textContent = '#' + String(C.num).padStart(3, '0') + ' ' + C.title;
    root.innerHTML = '';   /* clear the static "Loading challenge…" placeholder */

    var MOD = N.csData.moduleById(C.chapter);
    var order = N.csChallenges.all;                     // stable tier order
    var idx = order.findIndex(function (x) { return x.id === C.id; });
    var prevC = idx > 0 ? order[idx - 1] : null;
    var nextC = idx < order.length - 1 ? order[idx + 1] : null;
    /* Function-style = the judge drives the student's function through a probe
       (either the challenge-level probe or any test-level one). */
    var isFnStyle = !!(C.probe && String(C.probe).trim()) || C.tests.some(function (t) { return !!t.probe; });

    /* record the visit as an attempt (once per load) */
    N.progress.csRecordAttempt(C.id);

    /* ---------------- head ---------------- */
    var head = U.el('div', { 'class': 'page-head' });
    head.innerHTML =
      '<div class="badges">' +
        '<span class="diff-badge diff-' + C.difficulty + '">' + C.difficulty + '</span>' +
        '<span class="badge badge-dim">+' + C.xp + ' XP</span>' +
        '<span class="badge badge-dim">Module ' + (MOD ? MOD.num : '?') + ' · ' + U.esc(MOD ? MOD.name : C.chapter) + '</span>' +
        '<span class="badge badge-dim">' + C.tests.length + ' tests · ' + visibleCount() + ' visible</span>' +
        (N.progress.csIsSolved(C.id) ? '<span class="badge badge-ok"><span class="dot"></span>Solved</span>' : '') +
      '</div>' +
      '<h1><span class="mono muted" style="font-size: .7em">#' + String(C.num).padStart(3, '0') + '</span> ' + U.esc(C.title) + '</h1>';
    root.appendChild(head);

    /* ---------------- layout ---------------- */
    var cols = U.el('div', { 'class': 'two-col two-col-ide', style: 'gap:24px;align-items:start' });
    root.appendChild(cols);
    var left = U.el('div');
    var right = U.el('div');
    cols.appendChild(left); cols.appendChild(right);

    /* brief */
    var brief = U.el('div', { 'class': 'panel' });
    brief.innerHTML = '<div class="panel-head challenge-goal-head"><h3>' + U.icon('book') + 'Challenge goal</h3><span class="badge badge-dim">What to build</span></div>' +
      '<div class="panel-body challenge-goal-body"><p class="challenge-goal-text">' + U.esc(C.brief) + '</p>' +
      (isFnStyle ? '<div class="note note-info" style="margin:12px 0 0"><p style="margin:0"><strong>Function style.</strong> ' +
        'Define the function exactly as named in the task — the judge calls it with its own inputs and prints the results. ' +
        'Do not add your own input() calls.</p></div>' : '') +
      '<div class="challenge-acceptance"><strong>Pass target</strong><span>Make your solution pass all ' + C.tests.length + ' tests. Visible tests show example cases; hidden tests check additional cases.</span></div>' +
      '</div>';
    left.appendChild(brief);

    /* hint */
    if (C.hint) {
      var hint = U.el('details', { 'class': 'panel', style: 'margin-top:14px' });
      hint.innerHTML = '<summary style="cursor:pointer;font-weight:650;padding:12px 16px">' + U.icon('ask') + ' Need a hint? (opens without penalty)</summary>' +
        '<div class="panel-body" style="padding-top:0"><p style="margin:0">' + U.esc(C.hint) + '</p></div>';
      left.appendChild(hint);
    }

    /* lesson back-link */
    var lessons = N.csData.topicsByModule(C.chapter);
    if (lessons.length) {
      var back = U.el('p', { 'class': 'small muted', style: 'margin-top:14px' });
      back.innerHTML = 'Stuck on the concepts? Revise <a href="cs-lesson.html?id=' + lessons[0].id + '">' +
        U.esc(lessons[0].name) + '</a> and the lessons of Module ' + MOD.num + '.';
      left.appendChild(back);
    }

    /* ---------------- IDE ---------------- */
    var themeKey = 'nerdlyy-pg-theme';
    /* Must stay in sync with the Playground theme registry (js/cs/playground.js). */
    var THEME_NAMES = {
      'nerdlyy': 'Nerdlyy Dark', 'catppuccin': 'Catppuccin Mocha', 'gruvbox': 'Gruvbox Dark',
      'rose-pine': 'Rosé Pine', 'ayu': 'Ayu Dark', 'kanagawa': 'Kanagawa',
      'everforest': 'Everforest', 'monokai': 'Monokai', 'dracula': 'Dracula',
      'nord': 'Nord', 'one-dark': 'One Dark Pro', 'tokyo': 'Tokyo Night',
      'github-dark': 'GitHub Dark', 'solarized': 'Solarized Dark',
      'high-contrast': 'High Contrast', 'github': 'GitHub Light', 'solarized-light': 'Solarized Light'
    };
    var validThemes = Object.keys(THEME_NAMES);
    var initialTheme = 'nerdlyy';
    try { initialTheme = localStorage.getItem(themeKey) || initialTheme; } catch (e) { /* storage may be disabled */ }
    if (validThemes.indexOf(initialTheme) < 0) initialTheme = 'nerdlyy';
    var ide = U.el('div', { 'class': 'panel ny-challenge-ide', 'data-theme': initialTheme, id: 'challenge-ide-shell' });
    ide.innerHTML = '<div class="panel-head challenge-ide-head"><div class="challenge-ide-title"><h3>' + U.icon('flask') + 'Your solution</h3><span class="tiny muted" id="engine-state">engine idle</span></div>' +
      '<label class="challenge-theme-control">Theme <select id="challenge-ide-theme" aria-label="IDE theme">' +
      validThemes.map(function (t) { return '<option value="' + t + '">' + THEME_NAMES[t] + '</option>'; }).join('') +
      '</select></label></div>';
    var challengeTheme = ide.querySelector('#challenge-ide-theme');
    challengeTheme.value = initialTheme;
    challengeTheme.addEventListener('change', function () {
      var chosen = challengeTheme.value;
      if (validThemes.indexOf(chosen) < 0) return;
      ide.setAttribute('data-theme', chosen);
      try { localStorage.setItem(themeKey, chosen); } catch (e) { /* storage may be disabled */ }
    });
    /* v3.8: custom themed dropdown — the native popup could paint unreadable
       option lists under dark themes (Monokai report). */
    if (N.themePicker) N.themePicker.enhance(challengeTheme);
    var ideBody = U.el('div', { 'class': 'panel-body challenge-ide-wrap' });
    ide.appendChild(ideBody);
    right.appendChild(ide);

    var ta = document.createElement('textarea');
    ta.value = C.starter || '';
    /* Draft autosave (additive): remember unsolved work per challenge and
       restore it on the next visit so a refresh never loses code. */
    var DRAFT_KEY = 'nerdlyy-lab-draft:' + C.id;
    var draft = '';
    try { draft = localStorage.getItem(DRAFT_KEY) || ''; } catch (e) { /* ignore */ }
    if (draft && draft.trim() && draft !== (C.starter || '')) {
      ta.value = draft;
    }
    ta.setAttribute('rows', '16');
    ideBody.appendChild(ta);
    var ed = N.editor.create(ta, {
      onZoom: function (dir) {
        var next = ed.setFont((parseInt(ed.wrap.style.getPropertyValue('--cse-fs'), 10) || savedFont) + dir);
        try { localStorage.setItem(FONT_KEY, String(next)); } catch (e) { /* ignore */ }
      },
      onChange: function (value) {
        try { localStorage.setItem(DRAFT_KEY, value); } catch (e) { /* ignore */ }
      },
      onCaret: function (c) {
        var el = document.getElementById('lab-caret');
        if (el) {
          var lines = ta.value.split('\n').length;
          el.textContent = 'Ln ' + c.line + ', Col ' + c.col + ' · ' + lines + ' line' + (lines === 1 ? '' : 's');
        }
      }
    });
    var FONT_KEY = 'nerdlyy-lab-font';
    var savedFont = 15;
    try { savedFont = Number(localStorage.getItem(FONT_KEY)) || 15; } catch (e) { /* ignore */ }
    ed.setFont(savedFont);
    if (draft && draft.trim() && draft !== (C.starter || '')) {
      U.toast('Draft restored for this challenge — keep going!', 'info');
    }

    /* stdin folded away until needed */
    var freeStdinDetails = U.el('details', { style: 'margin:0' });
    freeStdinDetails.innerHTML = '<summary style="cursor:pointer;font-weight:650;font-size:.85rem">Optional input (stdin) for your free Run</summary>';
    var freeStdin = U.el('textarea', {
      'class': 'notes-input mono', rows: '2',
      placeholder: 'One value per line. Judged tests use their own inputs.',
      style: 'margin-top:8px;font-size:.8rem;width:100%'
    });
    freeStdinDetails.appendChild(freeStdin);
    ideBody.appendChild(freeStdinDetails);

    /* --- Additive (v3.6): horizontal resize grip for the Labs editor —
       the Labs sibling of the Playground terminal splitter. Drag to
       grow/shrink the code editor, double-click resets, arrow keys work
       when the grip is focused. Purely additive: nothing else changes. --- */
    var LAB_H_KEY = 'nerdlyy-lab-editor-h';
    var labGrip = U.el('div', {
      'class': 'lab-vgrip', role: 'separator', 'aria-orientation': 'horizontal',
      tabindex: '0', title: 'Drag to resize the editor · double-click to reset'
    });
    ideBody.insertBefore(labGrip, freeStdinDetails);
    function labSetH(px, persist) {
      var h = Math.round(Math.max(200, Math.min(px, Math.min(window.innerHeight * 0.8, 1400))));
      ide.style.setProperty('--lab-editor-h', h + 'px');
      if (persist) { try { localStorage.setItem(LAB_H_KEY, String(h)); } catch (e) { /* ignore */ } }
      return h;
    }
    function currentLabH() {
      var h = ed.wrap.getBoundingClientRect().height;
      if (h < 1) { var raw = parseFloat(ide.style.getPropertyValue('--lab-editor-h')); return isNaN(raw) ? 430 : raw; }
      return h;
    }
    try {
      var savedLabH = Number(localStorage.getItem(LAB_H_KEY) || 0);
      if (savedLabH) labSetH(savedLabH, false);
    } catch (e) { /* ignore */ }
    var labDrag = null;
    labGrip.addEventListener('pointerdown', function (e) {
      labDrag = { y: e.clientY, h: currentLabH() };
      labGrip.classList.add('dragging');
      try { labGrip.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ }
      e.preventDefault();
    });
    labGrip.addEventListener('pointermove', function (e) {
      if (!labDrag) return;
      labSetH(labDrag.h + (e.clientY - labDrag.y), false);
    });
    labGrip.addEventListener('pointerup', function (e) {
      if (!labDrag) return;
      labGrip.classList.remove('dragging');
      try { labGrip.releasePointerCapture(e.pointerId); } catch (er) { /* ignore */ }
      labSetH(currentLabH(), true);
      labDrag = null;
      setTimeout(function () { ed.refresh(); }, 30);
    });
    labGrip.addEventListener('dblclick', function () {
      ide.style.removeProperty('--lab-editor-h');
      try { localStorage.removeItem(LAB_H_KEY); } catch (e) { /* ignore */ }
      setTimeout(function () { ed.refresh(); }, 30);
    });
    labGrip.addEventListener('keydown', function (e) {
      var step = e.shiftKey ? 48 : 16;
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); labSetH(currentLabH() - step, true); setTimeout(function () { ed.refresh(); }, 30); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); labSetH(currentLabH() + step, true); setTimeout(function () { ed.refresh(); }, 30); }
      else if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); labGrip.blur(); }
    });
    window.addEventListener('resize', function () {
      if (labDrag) return;
      try {
        var w = Number(localStorage.getItem(LAB_H_KEY) || 0);
        if (w) labSetH(w, false);
      } catch (e) { /* ignore */ }
    });

    var btnRow = U.el('div', { 'class': 'btn-row', style: 'margin:0;align-items:center;flex-wrap:wrap' });
    var runBtn = U.el('button', { 'class': 'btn btn-ghost btn-sm', type: 'button' }, '▶ Run (free)');
    var testBtn = U.el('button', { 'class': 'btn btn-primary btn-sm', type: 'button' }, 'Judge my code');
    var stopBtn = U.el('button', { 'class': 'btn btn-ghost btn-sm', type: 'button', title: 'Kill the engine (stops an infinite loop)' }, '■ Stop');
    var resetBtn = U.el('button', { 'class': 'btn btn-ghost btn-sm', type: 'button' }, 'Reset');
    var fsBtn = U.el('button', { 'class': 'btn btn-ghost btn-sm', type: 'button', title: 'Fullscreen IDE (Esc to exit)' }, 'Fullscreen');
    /* --- new tools (additive) --- */
    var fontMinusBtn = U.el('button', { 'class': 'btn btn-ghost btn-sm', type: 'button', title: 'Smaller editor font' }, 'A−');
    var fontPlusBtn = U.el('button', { 'class': 'btn btn-ghost btn-sm', type: 'button', title: 'Bigger editor font' }, 'A+');
    var formatBtn = U.el('button', { 'class': 'btn btn-ghost btn-sm', type: 'button', title: 'Format the code (Shift+Alt+F) — Ctrl+Z undoes it' }, '⤶ Format');
    var copyBtn = U.el('button', { 'class': 'btn btn-ghost btn-sm', type: 'button', title: 'Copy your code to the clipboard' }, '⧉ Copy');
    var dlBtn = U.el('button', { 'class': 'btn btn-ghost btn-sm', type: 'button', title: 'Download your solution as a .py file' }, '⬇ .py');
    var savePgBtn = U.el('button', { 'class': 'btn btn-ghost btn-sm', type: 'button', title: 'Save this solution into your Playground codebase' }, '⭳ Save to Playground');
    var openPgBtn = U.el('button', { 'class': 'btn btn-ghost btn-sm', type: 'button', title: 'Open this code in the Python Playground IDE' }, '⇗ Open in Playground');
    var status = U.el('span', { 'class': 'tiny muted' }, '');
    var caretEl = U.el('span', { 'class': 'tiny muted mono', id: 'lab-caret', style: 'font-family:var(--mono)' }, '');
    var timerEl = U.el('span', { 'class': 'tiny muted mono', title: 'Time spent on this challenge (this visit)', style: 'font-family:var(--mono)' }, '⏱ 0:00');
    btnRow.appendChild(testBtn); btnRow.appendChild(runBtn); btnRow.appendChild(stopBtn); btnRow.appendChild(resetBtn); btnRow.appendChild(fsBtn);
    btnRow.appendChild(fontMinusBtn); btnRow.appendChild(fontPlusBtn); btnRow.appendChild(formatBtn); btnRow.appendChild(copyBtn); btnRow.appendChild(dlBtn);
    btnRow.appendChild(savePgBtn); btnRow.appendChild(openPgBtn); btnRow.appendChild(status); btnRow.appendChild(caretEl); btnRow.appendChild(timerEl);
    ideBody.appendChild(btnRow);

    /* --- new tool wiring (additive, does not alter existing buttons) --- */
    fontMinusBtn.addEventListener('click', function () {
      var next = ed.setFont(Math.max(11, (parseInt(ed.wrap.style.getPropertyValue('--cse-fs'), 10) || savedFont) - 1));
      try { localStorage.setItem(FONT_KEY, String(next)); } catch (e) { /* ignore */ }
    });
    fontPlusBtn.addEventListener('click', function () {
      var next = ed.setFont(Math.min(22, (parseInt(ed.wrap.style.getPropertyValue('--cse-fs'), 10) || savedFont) + 1));
      try { localStorage.setItem(FONT_KEY, String(next)); } catch (e) { /* ignore */ }
    });
    formatBtn.addEventListener('click', function () {
      var r = ed.format();
      if (!r || !r.ok) { U.toast('Could not format safely — check for unbalanced brackets or an unterminated quote.', 'warn'); return; }
      U.toast(r.changed ? 'Code formatted — press Ctrl+Z to undo.' : 'Code is already tidy.', r.changed ? 'ok' : 'info');
    });
    document.addEventListener('keydown', function (e) {
      if (e.shiftKey && e.altKey && (e.key === 'F' || e.key === 'f') && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        formatBtn.click();
      }
    });
    copyBtn.addEventListener('click', function () {
      var code = ed.get();
      var done = function () { U.toast('Solution copied to the clipboard.', 'ok'); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(done).catch(function () { fallbackCopy(code); done(); });
      } else { fallbackCopy(code); done(); }
    });
    function fallbackCopy(text) {
      var tmp = document.createElement('textarea');
      tmp.value = text; tmp.style.position = 'fixed'; tmp.style.opacity = '0';
      document.body.appendChild(tmp); tmp.select();
      try { document.execCommand('copy'); } catch (e) { /* ignore */ }
      tmp.remove();
    }
    dlBtn.addEventListener('click', function () {
      var name = 'challenge-' + String(C.num).padStart(3, '0') + '-' + C.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) + '.py';
      var blob = new Blob([ed.get()], { type: 'text/x-python' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
      U.toast('Downloaded ' + name, 'ok');
    });
    savePgBtn.addEventListener('click', function () {
      var base = '#' + String(C.num).padStart(3, '0') + ' ' + C.title;
      var id = 'snip-' + Date.now().toString(36);
      try {
        N.progress.csSaveSnippet(id, base + '.py', ed.get());
        U.toast('Saved to your Playground codebase as “' + base + '.py”.', 'ok');
      } catch (e) {
        U.toast('Could not save the snippet in this browser.', 'warn');
      }
    });
    openPgBtn.addEventListener('click', function () {
      try {
        sessionStorage.setItem('nerdlyy-pg-handoff', JSON.stringify({ name: 'challenge-' + String(C.num).padStart(3, '0') + '.py', code: ed.get() }));
        window.location.href = 'cs-playground.html';
      } catch (e) {
        U.toast('Could not open the Playground here (storage blocked).', 'warn');
      }
    });
    var t0 = Date.now();
    setInterval(function () {
      var s = Math.floor((Date.now() - t0) / 1000);
      timerEl.textContent = '⏱ ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    }, 1000);
    ed.refresh();   /* populate the caret/line status now that the row exists */

    /* terminal-styled output */
    var term = U.el('div', { 'class': 'term' });
    var termBar = U.el('div', { 'class': 'term-bar' });
    termBar.innerHTML = '<span class="term-dots"><i></i><i></i><i></i></span>' +
      '<span class="term-title">output — free run</span>' +
      '<span class="term-status" id="free-run-meta"></span>';
    var con = U.el('div', { 'class': 'code-console', 'data-empty': 'Free-run output appears here. Judging results appear under each test below.' });
    term.appendChild(termBar); term.appendChild(con);
    ideBody.appendChild(term);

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

    /* VS Code-style live input row for the free run — type straight into the
       output console while the program waits inside input(). Judged tests
       never use it (they feed their own stdin). */
    var inputRow = N.termInput ? N.termInput.create(con, {
      onLine: function (line) { N.pyengine.stdinSend(line); },
      onCancel: function () {
        N.pyengine.stdinCancel();
        write('⌨ Input cancelled — the program sees EOF.\n', 'out-meta');
      }
    }) : null;

    N.pyengine.onChange(function (s) {
      var el = document.getElementById('engine-state');
      if (!el) return;
      el.textContent = s === 'idle' ? 'engine idle' : s === 'booting' ? 'booting Python…' :
        s === 'ready' ? 'Python ' + (N.pyengine.version() || '') + ' ready' :
        s === 'running' ? 'running…' : 'engine crashed — it will restart on the next run';
    });

    runBtn.addEventListener('click', function () {
      con.innerHTML = '';
      runBtn.disabled = true; status.textContent = 'Booting…';
      var freeMeta = document.getElementById('free-run-meta');
      if (freeMeta) freeMeta.textContent = 'running…';
      var live = N.pyengine.interactiveAvailable();
      N.pyengine.load().then(function () {
        status.textContent = 'Running…';
        return N.pyengine.run(ed.get(), {
          stdin: freeStdin.value,
          interactive: live,
          onInputRequest: function (prompt) {
            if (!live || !inputRow) return;
            inputRow.begin({ prompt: prompt || '' });
            if (freeMeta) freeMeta.textContent = 'waiting for input — type after the prompt ⌨';
          },
          onInputCancelled: function () { if (inputRow) inputRow.end(); },
          onStdio: function (t) { write(t, 'out-stdio'); },
          onOutput: function (t, stream) { write(t, stream === 'stderr' ? 'out-stderr' : ''); }
        });
      }).then(function (r) {
        runBtn.disabled = false;
        if (inputRow) inputRow.end();
        if (r.error) { write(r.error + '\n', 'out-error'); status.textContent = 'Finished with an error'; if (freeMeta) freeMeta.textContent = 'exit 1 · ' + (r.elapsed / 1000).toFixed(1) + ' s'; }
        else { write('✓ Finished (exit 0)\n', 'out-ok'); status.textContent = 'Done in ' + (r.elapsed / 1000).toFixed(1) + ' s'; if (freeMeta) freeMeta.textContent = 'exit 0 · ' + (r.elapsed / 1000).toFixed(1) + ' s'; }
        if (r.error && r.error.indexOf('EOFError') >= 0 && !live) {
          write('Tip: the program asked for input(). Live terminal input is not available in this browser session — type the values in “Optional input (stdin)” above, then Run again.\n', 'out-warn');
        }
      }).catch(function (e) {
        runBtn.disabled = false; status.textContent = '';
        if (inputRow) inputRow.end();
        write(String(e && e.message || e) + '\n', 'out-error');
      });
    });

    stopBtn.addEventListener('click', function () {
      N.pyengine.respawn();
      runBtn.disabled = false;
      status.textContent = 'Engine stopped — it reboots on your next run.';
      var freeMeta2 = document.getElementById('free-run-meta');
      if (freeMeta2) freeMeta2.textContent = 'stopped by user';
      write('■ Engine stopped.\n', 'out-meta');
    });

    fsBtn.addEventListener('click', function () {
      var on = N.editor.fullscreen(ide);
      fsBtn.textContent = on ? 'Exit fullscreen' : 'Fullscreen';
    });
    function syncChallengeFullscreenLabel() {
      var active = document.fullscreenElement === ide || ide.classList.contains('ny-fs');
      fsBtn.textContent = active ? 'Exit fullscreen' : 'Fullscreen';
      fsBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
    ide.addEventListener('nyfschange', syncChallengeFullscreenLabel);
    document.addEventListener('fullscreenchange', syncChallengeFullscreenLabel);

    resetBtn.addEventListener('click', function () {
      ed.set(C.starter || '');
      con.innerHTML = '';
      status.textContent = 'Starter code restored';
      try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* ignore */ }
      var freeMeta3 = document.getElementById('free-run-meta');
      if (freeMeta3) freeMeta3.textContent = '';
    });

    /* Ctrl+Enter in the editor judges the code (wired directly below) */

    /* ---------------- tests ---------------- */
    var testPanel = U.el('div', { 'class': 'panel challenge-tests-panel', style: 'margin-top:14px' });
    testPanel.innerHTML = '<div class="panel-head challenge-tests-head"><h3>' + U.icon('check') + 'Test results</h3>' +
      '<span class="tiny muted" id="test-summary">0 / ' + C.tests.length + ' passed · ' + visibleCount() + ' visible, ' + (C.tests.length - visibleCount()) + ' hidden</span></div>' +
      '<div class="panel-body"><div class="challenge-tests-target"><strong>Success criteria</strong><span>Every test must pass before this challenge is marked complete.</span></div><div class="test-list" id="test-list" aria-live="polite" aria-label="Individual test results"></div>' +
      '<p class="tiny muted" style="margin:10px 0 0">Your program is re-run for every test with that test\u2019s input. ' +
      'A timeout usually means an infinite loop — re-read the task and check your loop\u2019s exit condition.</p></div>';
    right.appendChild(testPanel);
    var listEl = testPanel.querySelector('#test-list');

    testBtn.addEventListener('click', judge);
    /* Ctrl/Cmd+Enter → judge */
    ta.addEventListener('keydown', function (ev) {
      if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter') { ev.preventDefault(); judge(); }
    });

    function visibleCount() { return C.tests.filter(function (t) { return !t.hidden; }).length; }

    function paintTest(res, i) {
      var t = C.tests[i];
      var row = U.el('div', { 'class': 'test-row ' + (res.pass ? 'pass' : 'fail') });
      if (res.ai) row.classList.add('ai-reviewed');
      var mask = !!t.hidden;
      var headHtml =
        '<span class="t-ic ' + (res.pass ? 'pass' : 'fail') + '">' + (res.pass ? U.icon('check') : U.icon('warn')) + '</span>' +
        '<span style="flex:1">' + U.esc(t.name || ('Test ' + (i + 1))) + (mask ? ' <span class="badge badge-dim">hidden</span>' : '') +
        (res.pass && res.lenient ? ' <span class="badge badge-dim" title="Passed with flexible matching — aim for the exact output next time">flexible match</span>' : '') + '</span>' +
        '<span class="tiny muted">' + (res.timedOut ? 'timed out' : (res.pass ? (res.lenient ? 'passed · flexible' : 'passed') : 'failed')) + '</span>';
      var html = '<div class="test-head">' + headHtml + '</div>';
      if (!mask) {
        html += '<div class="test-body"><div class="test-io">' +
          '<div><div class="lbl">Input' + (t.stdin ? '' : ' (none)') + '</div><pre>' + U.esc(t.stdin || '—') + '</pre></div>' +
          '<div><div class="lbl">Expected output</div><pre>' + U.esc(t.expect || '') + '</pre></div>' +
          '</div>';
        if (!res.pass) {
          html += '<div class="test-io" style="margin-top:7px"><div><div class="lbl">Your output</div><pre>' + U.esc((res.got || '').slice(0, 800) || '(empty)') + '</pre></div>' +
            (res.error ? '<div><div class="lbl">Error</div><pre>' + U.esc(res.error.slice(0, 500)) + '</pre></div>' : '') +
            '</div>';
        }
        html += '</div>';
      } else if (!res.pass && res.timedOut) {
        html += '<div class="test-body"><p class="tiny muted" style="margin:0">Timed out — check for an infinite loop.</p></div>';
      }
      if (res.ai) {
        html += '<div class="ai-verdict ai-verdict-' + res.ai.verdict + '"><span class="ai-verdict-tag">AI review: ' +
          (res.ai.verdict === 'pass' ? 'accepted' : 'rejected') + '</span>' +
          (res.ai.reason ? '<span class="ai-verdict-reason">' + U.esc(res.ai.reason) + '</span>' : '') + '</div>';
      }
      row.innerHTML = html;
      return row;
    }

    var lastResults = [];   /* kept for the AI re-review */

    /* v5 — single source of truth for the "X / N passed · …" line.
       The mid-run state may ONLY be written through setSummary(); every
       completion path (pass, fail, runtime error, AI review success/error)
       MUST call finishSummary() so the line can never stay stuck mid-run —
       the v3.x bug class this replaces. */
    function setSummary(text) {
      var el = document.getElementById('test-summary');
      if (el) el.textContent = String(text);
    }
    function finishSummary(passed, total, note) {
      setSummary(passed + ' / ' + total + ' passed · ' + note);
    }

    function judge() {
      testBtn.disabled = true;
      listEl.innerHTML = '';
      removeAiReviewBox();
      status.textContent = N.pyengine.status() === 'ready' ? 'Starting tests…' : 'Preparing Python runtime…';
      var results = [];
      N.pyengine.load().then(function () {
        status.textContent = 'Judging… 0 / ' + C.tests.length;
        return N.pyengine.runTests(C, ed.get(), function (res, i, total) {
          results.push(res);
          listEl.appendChild(paintTest(res, i));
          status.textContent = 'Judging… ' + (i + 1) + ' / ' + total;
          setSummary(results.filter(function (r) { return r.pass; }).length + ' / ' + total + ' passed · judging…');
        });
      }).then(function (results2) {
        testBtn.disabled = false;
        lastResults = results2;
        var passed = results2.filter(function (r) { return r.pass; }).length;
        var total = results2.length;
        if (passed === total) {
          var isNew = N.progress.csMarkSolved(C.id, C.difficulty, C.xp);
          status.textContent = 'All tests passed!';
          finishSummary(total, total, 'all tests green');
          try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* ignore */ }   /* solved — no draft needed */
          if (isNew) {
            U.toast('Challenge solved! +' + C.xp + ' XP', 'ok');
            N.celebrate && N.celebrate.trophy(C.xp, { tests: total, detail: C.title });
            N.achievements && N.achievements.evaluate && N.achievements.evaluate();
          } else {
            U.toast('All tests pass — already solved, no extra XP.', 'info');
          }
          refreshSolvedBadge();
          showVictory(total);
        } else {
          status.textContent = passed + ' / ' + total + ' tests passing — keep going!';
          finishSummary(passed, total, 'judging finished — ' + (total - passed) + ' still failing');
          U.toast(passed + ' of ' + total + ' tests pass. Read the failing test\u2019s output — or ask the AI teacher to review it.', 'warn');
          offerAiReview(results2);
        }
        window.scrollTo({ top: testPanel.offsetTop - 90, behavior: 'smooth' });
      }).catch(function (e) {
        testBtn.disabled = false;
        status.textContent = '';
        /* v5 — even a crashed judge finalises the summary line */
        finishSummary(results.filter(function (r) { return r.pass; }).length,
          Math.max(results.length, C.tests.length), 'judging stopped on an error');
        write(String(e && e.message || e) + '\n', 'out-error');
      });
    }

    /* ---------- AI review (v3.8): a fair second opinion ---------- */
    var aiBox = null;
    function removeAiReviewBox() {
      if (aiBox && aiBox.parentNode) aiBox.parentNode.removeChild(aiBox);
      aiBox = null;
    }
    function offerAiReview(results2) {
      if (!N.aiTeacher || !N.aiTeacher.gradeChallenge) return;   // no AI client on this page
      removeAiReviewBox();
      aiBox = U.el('div', { 'class': 'ai-review-box', id: 'ai-review-box' });
      aiBox.innerHTML =
        '<div class="ai-review-copy"><strong>Stuck on the remaining tests?</strong> ' +
        '<span class="small">The AI Teacher can re-check your output with flexible, human-style matching — ' +
        'whitespace, capitalisation of single words and number formatting are forgiven; wrong answers are not.</span></div>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="ai-review-run">Check with AI Teacher</button>';
      testPanel.querySelector('.panel-body').appendChild(aiBox);
      var btn = aiBox.querySelector('#ai-review-run');
      btn.addEventListener('click', function () {
        btn.disabled = true;
        btn.textContent = 'Asking the AI Teacher…';
        N.aiTeacher.gradeChallenge({
          title: C.title,
          brief: C.brief,
          code: ed.get(),
          tests: results2.map(function (r) {
            return { name: r.name, stdin: r.stdin || '', expect: r.expected || '', got: r.got || '', error: r.error || '', passed: !!r.pass };
          })
        }).then(function (res) {
          btn.disabled = false;
          btn.textContent = 'Check again with AI Teacher';
          if (!res.ok) {
            status.textContent = 'AI review unavailable: ' + res.error;
            /* v5 — finalise the summary line here too */
            setSummary(results2.filter(function (r) { return r.pass; }).length + ' / ' + results2.length +
              ' passed · AI review unavailable');
            U.toast(res.error, 'warn');
            return;
          }
          var review = res.review;
          var accepted = 0;
          results2.forEach(function (r) {
            var v = review.tests.filter(function (t) { return t.name === r.name; })[0];
            if (!v && r.pass) return;
            if (v && v.verdict === 'pass' && !r.pass) { r.pass = true; r.ai = { verdict: 'pass', reason: v.reason || 'The AI reviewer accepted this output.' }; accepted++; }
            else if (v) { r.ai = { verdict: v.verdict, reason: v.reason || '' }; if (v.verdict === 'pass' && !r.pass) { r.pass = true; accepted++; } }
          });
          listEl.innerHTML = '';
          results2.forEach(function (r, i2) { listEl.appendChild(paintTest(r, i2)); });
          var passedNow = results2.filter(function (r) { return r.pass; }).length;
          var totalNow = results2.length;
          finishSummary(passedNow, totalNow, 'AI review applied');
          var fb = (review.feedback || '').trim();
          if (fb) {
            var fbEl = U.el('p', { 'class': 'small ai-review-feedback' });
            fbEl.textContent = fb;
            aiBox.insertBefore(fbEl, btn);
          }
          if (passedNow === totalNow) {
            var isNew = N.progress.csMarkSolved(C.id, C.difficulty, C.xp);
            status.textContent = 'All tests passed (AI review accepted your output)!';
            try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* ignore */ }
            if (isNew) {
              U.toast('Solved — the AI reviewer accepted your solution! +' + C.xp + ' XP', 'ok');
              N.celebrate && N.celebrate.trophy(C.xp, { tests: totalNow, detail: C.title });
              N.achievements && N.achievements.evaluate && N.achievements.evaluate();
            } else {
              U.toast('All tests pass — already solved, no extra XP.', 'info');
            }
            refreshSolvedBadge();
            showVictory(totalNow);
            window.scrollTo({ top: testPanel.offsetTop - 90, behavior: 'smooth' });
          } else {
            U.toast('AI review: ' + accepted + ' more test' + (accepted === 1 ? '' : 's') + ' accepted — ' + (totalNow - passedNow) + ' still failing. ' + (fb || 'Check the reasons under each test.'), 'warn');
          }
        }).catch(function (err) {
          /* v5 — a network/AI failure must never leave the button disabled
             or the summary line mid-run. The judged result stands as-is. */
          btn.disabled = false;
          btn.textContent = 'Check with AI Teacher';
          status.textContent = 'AI review could not run — the judge result above stands.';
          finishSummary(results2.filter(function (r) { return r.pass; }).length, results2.length,
            'AI review could not run');
          U.toast((err && err.message) || 'AI review failed — try again in a moment.', 'warn');
        });
      });
    }

    function refreshSolvedBadge() {
      var badges = head.querySelector('.badges');
      if (badges && !badges.querySelector('.badge-ok')) {
        var b = U.el('span', { 'class': 'badge badge-ok' }, '<span class="dot"></span>Solved');
        badges.appendChild(b);
      }
    }

    function showVictory(total) {
      var old = document.getElementById('victory-panel');
      if (old) old.remove();
      var v = U.el('div', { 'class': 'note note-info', id: 'victory-panel', style: 'margin-top:16px' });
      var html = '<p style="margin:0 0 4px"><strong>All ' + total + ' tests passed.</strong> ' +
        (N.progress.csIsSolved(C.id) ? 'This challenge is marked solved on this device' +
          (N.auth && N.auth.user() ? ' and synced to your account.' : '.') : '') + '</p>';
      html += '<div class="btn-row" style="margin-top:10px;flex-wrap:wrap">';
      if (nextC) html += '<a class="btn btn-primary btn-sm" href="cs-challenge.html?id=' + nextC.id + '">Next challenge: ' + U.esc(nextC.title) + ' →</a>';
      html += '<a class="btn btn-ghost btn-sm" href="cs-labs.html">Back to the catalogue</a>';
      if (MOD) html += '<a class="btn btn-ghost btn-sm" href="cs-lesson.html?id=' + (N.csData.topicsByModule(C.chapter)[0] || {}).id + '">Revise Module ' + MOD.num + '</a>';
      html += '</div>';
      v.innerHTML = html;
      testPanel.parentNode.insertBefore(v, testPanel);
    }

    /* ---------------- prev / next footer ---------------- */
    var foot = U.el('div', { 'class': 'btn-row', style: 'padding:22px 0 30px;flex-wrap:wrap' });
    if (prevC) foot.appendChild(U.el('a', { 'class': 'btn btn-ghost btn-sm', href: 'cs-challenge.html?id=' + prevC.id }, '← #' + String(prevC.num).padStart(3, '0') + ' ' + U.esc(prevC.title)));
    foot.appendChild(U.el('a', { 'class': 'btn btn-ghost btn-sm', href: 'cs-labs.html' }, 'All challenges'));
    if (nextC) foot.appendChild(U.el('a', { 'class': 'btn btn-primary btn-sm', href: 'cs-challenge.html?id=' + nextC.id }, U.esc(nextC.title) + ' →'));
    root.appendChild(foot);
  });
})(window.NERDLYY = window.NERDLYY || {});
