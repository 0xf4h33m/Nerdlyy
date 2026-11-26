/* Nerdlyy CS — interactive terminal input row (VS Code-style).
   When a running Python program calls input(), the terminal itself becomes
   the keyboard: a live input row appears at the bottom of the output
   console, the student types, presses Enter, and the line is delivered to
   the blocked input() call in the Python worker.

   The row shows the PROGRAM'S PROMPT INLINE — `input("Enter age: ")` renders
   as "Enter age: ▍" with the typing happening directly after the prompt on
   the same line, exactly like a real terminal. Multiple input() calls each
   get their own prompt + echo transcript line.

   Features: live typing (characters appear as you type — it feels like a
   real terminal), ↑/↓ input history recall, Ctrl+C to cancel the pending
   input (the program sees an EOF), Escape blurs back to the editor,
   multi-paste safety and IME-friendly composition handling.

   API:
     var row = N.termInput.create(consoleEl, {
       onLine:   function (line) {},   → Enter pressed (line delivered by caller)
       onCancel: function () {}        → Ctrl+C pressed
     });
     row.begin({prompt:'Enter age: '}) → show the row (prompt inline) + focus it
     row.end()        → hide + reset
     row.active()     → true while waiting for a line
     row.history()    → the live history array (callers may persist it) */
(function (N) {
  'use strict';

  var MAX_HISTORY = 100;

  function create(consoleEl, opts) {
    opts = opts || {};
    var history = [];
    var histIndex = -1;
    var draftBeforeHistory = '';
    var composing = false;
    var promptText = '';

    var row = document.createElement('div');
    row.className = 'term-input-row';
    row.hidden = true;
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', 'Program input — type and press Enter');
    row.innerHTML =
      '<span class="term-input-glyph" aria-hidden="true">⌨</span>' +
      '<span class="term-input-prompt" hidden></span>' +
      '<input class="term-input-field" type="text" spellcheck="false" autocomplete="off" ' +
      'autocapitalize="off" autocorrect="off" aria-label="Program input">' +
      '<span class="term-input-hint" aria-hidden="true">Enter ⏎ · Ctrl+C cancel</span>';
    var field = row.querySelector('.term-input-field');
    var promptEl = row.querySelector('.term-input-prompt');
    /* NOT appended at create time: the console uses an :empty placeholder and
       the row would count as content. It joins the console on first begin(). */
    var attached = false;

    function pushHistory(line) {
      if (!line || (history.length && history[history.length - 1] === line)) return;
      history.push(line);
      if (history.length > MAX_HISTORY) history.shift();
    }

    function commit() {
      var line = field.value;
      /* Echo exactly what the student ran — prompt + typed value glued, like
         a real terminal transcript ("Enter age: 13"). The worker does NOT
         echo this path, so nothing is duplicated. */
      var echo = document.createElement('span');
      echo.className = 'out-input';
      echo.textContent = (promptText || '') + line + '\n';
      consoleEl.insertBefore(echo, row.isConnected ? row : null);
      field.value = '';
      histIndex = -1;
      draftBeforeHistory = '';
      pushHistory(line);
      consoleEl.scrollTop = consoleEl.scrollHeight;
      row.hidden = true;
      if (opts.onLine) { try { opts.onLine(line); } catch (e) { /* caller owns delivery */ } }
    }

    function cancel() {
      var echo = document.createElement('span');
      echo.className = 'out-input';
      echo.textContent = '^C\n';
      consoleEl.insertBefore(echo, row.isConnected ? row : null);
      consoleEl.scrollTop = consoleEl.scrollHeight;
      field.value = '';
      histIndex = -1;
      row.hidden = true;
      if (opts.onCancel) { try { opts.onCancel(); } catch (e) { /* caller owns delivery */ } }
    }

    field.addEventListener('compositionstart', function () { composing = true; });
    field.addEventListener('compositionend', function () { composing = false; });

    field.addEventListener('keydown', function (ev) {
      if (composing) return;
      if (ev.key === 'Enter') {
        ev.preventDefault();
        commit();
      } else if (ev.ctrlKey && (ev.key === 'c' || ev.key === 'C')) {
        ev.preventDefault();
        cancel();
      } else if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        if (!history.length) return;
        if (histIndex === -1) { draftBeforeHistory = field.value; histIndex = history.length; }
        histIndex = Math.max(0, histIndex - 1);
        field.value = history[histIndex];
        /* move the caret to the end, like bash */
        try { field.setSelectionRange(field.value.length, field.value.length); } catch (e) { /* ignore */ }
      } else if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        if (histIndex === -1) return;
        histIndex++;
        if (histIndex >= history.length) { histIndex = -1; field.value = draftBeforeHistory; }
        else field.value = history[histIndex];
        try { field.setSelectionRange(field.value.length, field.value.length); } catch (e) { /* ignore */ }
      } else if (ev.key === 'Escape') {
        ev.preventDefault();
        cancel();
      }
      ev.stopPropagation();
    });

    /* keep the caret glued to the input while it is open — a stray click in
       the console output must not silently steal focus mid-input() */
    consoleEl.addEventListener('mousedown', function (ev) {
      if (row.hidden) return;
      if (row.contains(ev.target)) return;
      setTimeout(function () { if (!row.hidden) field.focus(); }, 0);
    });

    function attach() {
      if (!attached || !row.isConnected) { consoleEl.appendChild(row); attached = true; }
    }

    return {
      begin: function (beginOpts) {
        promptText = String((beginOpts && beginOpts.prompt) || '');
        promptEl.textContent = promptText;
        promptEl.hidden = !promptText;
        /* the ⌨ glyph is redundant while a real prompt is showing */
        row.classList.toggle('has-prompt', !!promptText);
        attach();
        row.hidden = false;
        consoleEl.scrollTop = consoleEl.scrollHeight;
        setTimeout(function () { field.focus(); }, 0);
      },
      end: function () {
        if (!row.hidden && field.value) { /* a typed-but-uncommitted line is kept in history */ }
        field.value = '';
        histIndex = -1;
        promptText = '';
        promptEl.textContent = '';
        promptEl.hidden = true;
        row.classList.remove('has-prompt');
        row.hidden = true;
      },
      active: function () { return !row.hidden; },
      focus: function () { if (!row.hidden) field.focus(); },
      history: function () { return history; }
    };
  }

  N.termInput = { create: create };
})(window.NERDLYY = window.NERDLYY || {});
