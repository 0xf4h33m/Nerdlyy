/* Nerdlyy CS — curriculum explorer: search, module filter, study-status filter,
   lesson cards with challenge counts and "Studied" badges. Mirrors the Physics
   explorer but reads N.csData and csTopicsRead. */
(function (N) {
  'use strict';
  var U = N.utils;

  document.addEventListener('DOMContentLoaded', function () {
    var root = document.getElementById('curriculum-root');
    if (!root || !N.csData) return;

    var search = document.getElementById('topic-search');
    var moduleSel = document.getElementById('module-filter');
    var readSel = document.getElementById('read-filter');

    var sic = document.getElementById('search-ic'); if (sic) sic.outerHTML = U.icon('search');
    var nic = document.getElementById('note-ic'); if (nic) nic.outerHTML = U.icon('info');

    N.csData.MODULES.forEach(function (m) {
      moduleSel.appendChild(U.el('option', { value: m.id, text: 'Module ' + m.num + ' — ' + m.name }));
    });

    /* ---------- module overview grid (moved here from the CS home page) ---------- */
    var grid = document.getElementById('cs-module-grid');
    if (grid) {
      N.csData.MODULES.forEach(function (mod) {
        var counts = N.csData.countsForModule(mod.id);
        var card = U.el('a', { 'class': 'card', href: '#module-' + mod.id });
        card.innerHTML =
          '<div class="card-top">' +
            '<span class="badge badge-dim">Module ' + mod.num + '</span>' +
            '<span class="badge badge-info"><span class="dot"></span>' + counts.challenges + ' challenges</span>' +
          '</div>' +
          '<h3>' + U.esc(mod.name) + '</h3>' +
          '<p class="clamp-2">' + U.esc(mod.blurb) + '</p>' +
          '<div class="tiny muted" style="margin-top:auto;padding-top:8px">' + counts.lessons + ' lesson' + (counts.lessons === 1 ? '' : 's') + ' · graded practice included</div>' +
          '<span class="go">Open module <span class="ic-slot"></span></span>';
        card.querySelector('.ic-slot').outerHTML = U.icon('arrow');
        grid.appendChild(card);
      });
    }

    /* ---------- full Python syllabus, unit by unit ---------- */
    /* The topic lines are the exam-facing detail behind each module. Counts
       stay live (lessons + linked challenges) so the syllabus never drifts
       from the data. Vanilla Python only — no imports needed anywhere. */
    var SYLLABUS = [
      { mod: 'python-intro',
        topics: 'What Python is and why it is the teaching language · where Python runs (the interpreter, and the in-browser WebAssembly build) · the IDE and your first program · print() basics · comments and readability · statements, indentation and program structure · how Python reports its first errors',
        outcome: 'run, read and explain a complete small program line by line.' },
      { mod: 'python-basics',
        topics: 'Identifiers and keywords · variables and assignment · numeric types (int, float) and bool · arithmetic operators and precedence · augmented assignment (+=, -=) · comparison and logical operators · type conversion and casting with int(), float() and str() · predicting the type of every expression',
        outcome: 'store, convert and combine values confidently, knowing the type of every result.' },
      { mod: 'python-io-strings',
        topics: 'input() and type-safe reading · print() with sep and end · escape sequences (\\n, \\t, \\\\ and quotes) · string indexing and slicing, including negative indices · string methods (upper, lower, strip, replace, split, join, find) · f-strings and number formatting · iterating over characters',
        outcome: 'produce clean, formatted output and transform text with methods instead of manual work.' },
      { mod: 'python-conditionals',
        topics: 'Boolean expressions · if, if/else and if/elif/else · nested and multi-way decisions · comparison chains · and / or / not · truthiness of values · the classic decision bugs (= vs == and misplaced indentation)',
        outcome: 'translate any real-world rule into correct branching code.' },
      { mod: 'python-loops',
        topics: 'while loops and loop conditions · for loops with range() (start, stop, step) · counters and accumulators · running totals and products · nested loops and printed patterns · break and continue · loop else · choosing while vs for · infinite loops and how to escape them',
        outcome: 'automate repetition of any size — from ten rows to ten thousand.' },
      { mod: 'python-data-structures',
        topics: 'Creating, indexing and slicing lists · list methods (append, insert, remove, pop, sort, reverse) · tuples and immutability · dictionaries: keys, values, get() and iteration · sets and uniqueness · nested data and 2D lists · len(), sum(), min(), max(), sorted() · choosing the right structure for the job',
        outcome: 'pick the right data structure for a problem and reshape data inside it.' },
      { mod: 'python-functions',
        topics: 'Defining functions with def · parameters, arguments and return values · default parameter values · scope and lifetime (local vs global) · docstrings · splitting a program into functions · what modules and import are, and how the standard library is organised (concept) · writing reusable helpers',
        outcome: 'design reusable, testable building blocks instead of copy-pasting code.' },
      { mod: 'python-algorithms',
        topics: 'Linear search and binary search · bubble, selection and insertion sorting · sorting with keys · recursion and base cases · problem decomposition and pseudocode · tracing and dry runs · a first look at comparing efficiency',
        outcome: 'analyse a problem, choose a strategy and defend why it works.' },
      { mod: 'python-exceptions',
        topics: 'Syntax errors vs runtime errors vs logic errors · reading tracebacks · the everyday exceptions (ValueError, TypeError, IndexError, KeyError, ZeroDivisionError) · try / except / else / finally · handling bad input gracefully · raising your own exceptions · practical debugging habits',
        outcome: 'crash-proof the input paths of a program and debug from a traceback alone.' },
      { mod: 'python-data-analysis',
        topics: 'From raw values to insight: totals, averages, min/max and counts · grouping with dictionaries · frequency counting and ranking · sorting and formatting a report · building a complete statistics report in vanilla Python — no libraries',
        outcome: 'turn a raw dataset into a clean, formatted report using the standard language alone.' }
    ];
    var syl = document.getElementById('syllabus-list');
    if (syl) {
      SYLLABUS.forEach(function (u, i) {
        var mod = N.csData.moduleById(u.mod);
        var counts = N.csData.countsForModule(u.mod);
        var li = U.el('li', { 'class': 'syllabus-unit' });
        li.innerHTML =
          '<div class="su-head">' +
            '<span class="su-num">Unit ' + (i + 1) + '</span>' +
            '<a class="su-title" href="#module-' + u.mod + '">' + U.esc(mod ? mod.name : u.mod) + '</a>' +
            '<span class="badge badge-dim">' + counts.lessons + ' lessons · ' + counts.challenges + ' challenges</span>' +
          '</div>' +
          '<p class="su-topics">' + u.topics + '</p>' +
          '<p class="su-outcome"><strong>You will be able to</strong> ' + u.outcome + '</p>';
        syl.appendChild(li);
      });
    }

    function isRead(t) { return N.progress.csIsTopicRead(t.id); }

    function matches(t, q, mod, read) {
      if (mod && t.module !== mod) return false;
      if (read === 'read' && !isRead(t)) return false;
      if (read === 'todo' && isRead(t)) return false;
      if (q) {
        var hay = (t.name + ' ' + t.short + ' ' + (t.keywords || []).join(' ')).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    }

    function render() {
      var q = (search.value || '').trim().toLowerCase();
      var mod = moduleSel.value, read = readSel.value;
      root.innerHTML = '';
      var shown = 0, shownCh = 0;

      N.csData.MODULES.forEach(function (m) {
        var all = N.csData.topicsByModule(m.id);
        var counts = N.csData.countsForModule(m.id);
        var topics = all.filter(function (t) { return matches(t, q, mod, read); });
        if (!topics.length) return;

        var block = U.el('section', { 'class': 'module-block', id: 'module-' + m.id });
        block.appendChild(U.el('div', { 'class': 'module-head' },
          '<span class="module-code">' + m.num + '</span>' +
          '<img class="module-icon" src="assets/' + U.esc(m.icon || 'icons/subject-computer-science.svg') + '" alt="" onerror="this.onerror=null;this.src=\'assets/icons/subject-computer-science.svg\'">' +
          '<div><h2>Module ' + m.num + ' · ' + U.esc(m.name) + '</h2>' +
          '<span class="muted">' + U.esc(m.blurb) + '</span>' +
          '<div class="tiny" style="margin-top:4px"><span class="badge badge-dim">' + all.length + ' lessons</span> ' +
          '<span class="badge badge-ok"><span class="dot"></span>' + counts.challenges + ' challenges</span></div></div>'));

        var grid = U.el('div', { 'class': 'grid-cards' });
        shownCh += counts.challenges;
        topics.forEach(function (t) {
          shown++;
          var readBadge = isRead(t);
          var card = U.el('a', { 'class': 'card', href: 'cs-lesson.html?id=' + t.id });
          card.innerHTML =
            '<div class="card-top">' +
              '<span class="badge badge-dim">Lesson ' + U.esc(t.num) + '</span>' +
              (readBadge ? '<span class="badge badge-info"><span class="dot"></span>Studied</span>' : '') +
            '</div>' +
            '<h3>' + U.esc(t.name) + '</h3>' +
            '<p class="clamp-2">' + U.esc(t.short) + '</p>' +
            '<div class="tiny" style="margin-top:2px"><span class="badge badge-flag">Run in browser</span> ' +
              '<span class="badge badge-dim">' + t.codeExamples.length + ' live examples</span></div>' +
            '<div class="tiny muted" style="margin-top:auto;padding-top:8px">' +
              (t.prereqs.length ? 'Prerequisites: ' + t.prereqs.map(function (p) {
                return U.esc(N.csData.TOPICS[p].name);
              }).join(', ') : 'Starting point — no prerequisites') +
            '</div>' +
            '<span class="go">Open lesson <span class="ic-slot"></span></span>';
          card.querySelector('.ic-slot').outerHTML = U.icon('arrow');
          grid.appendChild(card);
        });
        block.appendChild(grid);
        root.appendChild(block);
      });

      if (!shown) {
        root.appendChild(U.el('div', { 'class': 'empty-state' },
          '<img class="illus" src="assets/illustrations/empty-library.svg" width="190" height="190" alt="">' +
          '<h3>Nothing found on this shelf</h3>' +
          '<p class="small" style="margin:0">No lessons match your search. Try a keyword like <em>slicing</em>, <em>while</em> or <em>dictionary</em> — or clear the filters.</p>'));
      }
      var ct = document.getElementById('count-topics'), cc = document.getElementById('count-challenges');
      if (ct) ct.textContent = String(shown);
      if (cc) cc.textContent = String(shownCh);
    }

    search.addEventListener('input', render);
    moduleSel.addEventListener('change', render);
    readSel.addEventListener('change', render);
    N.progress.onChange(render);
    render();

    /* deep link: #module-xyz already handled by the browser; highlight it */
    if (location.hash) {
      var target = document.querySelector(location.hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        target.style.transition = 'box-shadow .6s';
        setTimeout(function () { target.style.boxShadow = '0 0 0 3px rgba(255,107,80,.35)'; }, 400);
        setTimeout(function () { target.style.boxShadow = ''; }, 2200);
      }
    }
  });
})(window.NERDLYY = window.NERDLYY || {});
