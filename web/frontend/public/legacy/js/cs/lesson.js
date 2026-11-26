/* Nerdlyy CS — lesson renderer (cs-lesson.html?id=<topic id>).
   Assembles the full Python lesson from N.csData: objectives, notes,
   RUNNABLE code examples (bundled Pyodide via js/cs/python-engine.js),
   key terms, misconceptions, graded practice links, self-check quiz,
   related lessons and private notes. */
(function (N) {
  'use strict';
  var U = N.utils;

  document.addEventListener('DOMContentLoaded', function () {
    var root = document.getElementById('lesson-root');
    if (!root || !N.csData) return;

    var id = new URLSearchParams(location.search).get('id');
    var T = id && N.csData.TOPICS[id];
    if (!T) {
      root.innerHTML = '<div class="empty-state">' +
        '<img class="illus" src="assets/illustrations/not-found.svg" width="190" height="190" alt="">' +
        '<h3>Lesson not found</h3><p class="small" style="margin:0">The link is missing a valid lesson id. ' +
        'Browse the <a href="cs-curriculum.html">Python curriculum</a> to pick a lesson.</p></div>';
      return;
    }
    document.title = T.name + ' — Python — Nerdlyy';
    document.getElementById('crumb-topic').textContent = T.name;

    var MOD = N.csData.moduleById(T.module);
    var rel = N.csData.relatedTopics(id);
    var counts = N.csData.countsForModule(T.module);
    var nextTopic = nextInModule(T);
    var prevTopic = prevInModule(T);

    N.progress.markTopicVisited(id);   // visits are shared with the physics store (ids are namespaced)

    /* ---------------- page head ---------------- */
    var head = U.el('div', { 'class': 'page-head' });
    head.innerHTML =
      '<div class="badges">' +
        '<span class="badge badge-dim">Module ' + MOD.num + ' · ' + U.esc(MOD.name) + '</span>' +
        '<span class="badge badge-dim">Lesson ' + U.esc(T.num) + '</span>' +
        '<span class="badge badge-ok"><span class="dot"></span>' + T.codeExamples.length + ' runnable examples</span>' +
        (N.progress.csIsTopicRead(id) ? '<span class="badge badge-info"><span class="dot"></span>Studied</span>' : '') +
      '</div>' +
      '<div style="display:flex;gap:22px;align-items:flex-start">' +
        '<div style="flex:1;min-width:0">' +
          '<h1>' + U.esc(T.name) + '</h1>' +
          '<p class="desc">' + U.esc(T.short) + '</p>' +
          '<div class="meta-row">' +
            (T.prereqs.length
              ? '<span>Prerequisites: ' + T.prereqs.map(function (p) {
                  return '<a href="cs-lesson.html?id=' + p + '">' + U.esc(N.csData.TOPICS[p].name) + '</a>';
                }).join(' · ') + '</span>'
              : '<span>No prerequisites — this is a starting point</span>') +
            '<span><a href="cs-curriculum.html#module-' + MOD.id + '">Module ' + MOD.num + ' in the curriculum</a></span>' +
          '</div>' +
        '</div>' +
        '<img class="module-icon" style="width:76px;height:76px;flex:none;margin-top:4px" loading="lazy" src="assets/' +
          U.esc(MOD.icon || 'icons/subject-computer-science.svg') + '" alt="" onerror="this.onerror=null;this.src=\'assets/icons/subject-computer-science.svg\'">' +
      '</div>';
    root.appendChild(head);

    /* ---------------- subnav ---------------- */
    var sub = U.el('nav', { 'class': 'subnav', 'aria-label': 'Sections' });
    sub.innerHTML =
      '<a href="#objectives">Objectives</a><a href="#lesson">Lesson</a><a href="#examples">Live examples</a>' +
      '<a href="#practice">Practice</a><a href="#understand">Check yourself</a><a href="#related">Related</a><a href="#notes">My notes</a>';
    root.appendChild(sub);

    /* ---------------- objectives ---------------- */
    var obj = U.el('section', { 'class': 'section', id: 'objectives' });
    obj.innerHTML = '<h2>Learning objectives</h2><p class="muted small">After studying this lesson you should be able to:</p>' +
      '<ul style="columns:2;column-gap:34px" class="small">' +
      T.objectives.map(function (o) { return '<li style="margin-bottom:8px">' + U.esc(o) + '</li>'; }).join('') + '</ul>';
    root.appendChild(obj);

    /* ---------------- lesson notes ---------------- */
    var lesson = U.el('section', { 'class': 'section', id: 'lesson' });
    lesson.innerHTML = '<h2>Lesson</h2>' +
      '<div class="tl-dr"><span class="tl-dr-label">In one line</span><p>' + U.esc(T.short) + '</p></div>';
    T.notes.forEach(function (p) { lesson.appendChild(U.el('p', null, p)); });

    /* key terms */
    var kt = U.el('div', { 'class': 'panel', 'data-ny-reveal': '' });
    kt.innerHTML = '<div class="panel-head"><h3>' + U.icon('book') + 'Key terms</h3></div>' +
      '<div class="panel-body"><div class="kv-grid">' +
      T.keyTerms.map(function (k) {
        return '<div class="kv"><div class="k">' + U.esc(k.term) + '</div><div class="v small">' + U.esc(k.def) + '</div></div>';
      }).join('') + '</div></div>';
    lesson.appendChild(kt);

    /* misconceptions */
    var mc = U.el('div', { 'class': 'panel', 'data-ny-reveal': '' });
    mc.innerHTML = '<div class="panel-head"><h3>' + U.icon('warn') + 'Common misconceptions</h3></div><div class="panel-body">' +
      T.misconceptions.map(function (m) {
        return '<p style="margin:0 0 10px"><span class="badge badge-dim" style="margin-right:8px">Often heard</span>' + U.esc(m.wrong) +
          '<br><span class="badge badge-ok" style="margin:6px 8px 0 0">Actually</span>' + U.esc(m.right) + '</p>';
      }).join('') + '</div>';
    lesson.appendChild(mc);
    root.appendChild(lesson);

    /* ---------------- runnable examples ---------------- */
    var exSec = U.el('section', { 'class': 'section', id: 'examples' });
    exSec.innerHTML = '<h2>Live examples — run them, then change them</h2>' +
      '<p class="muted small">Each example runs on a genuine Python interpreter (CPython via WebAssembly) inside this ' +
      'browser tab — nothing is uploaded anywhere. Python starts warming in the background as this page opens, so the runtime is often ready before you reach an example. ' +
      'Edit the code and run again: breaking things is how the ideas stick.</p>';
    T.codeExamples.forEach(function (ex, i) {
      exSec.appendChild(buildExample(T, ex, i));
    });
    /* local enhancer: syntax colours + Copy buttons for the expected-output cards */
    if (window.NerdlyyCodeHighlight) window.NerdlyyCodeHighlight.highlightAll(exSec);
    root.appendChild(exSec);

    /* ---------------- practice links ---------------- */
    var prac = U.el('section', { 'class': 'section', id: 'practice' });
    var chList = N.csChallenges ? N.csChallenges.byChapter(T.module) : [];
    var byTier = {};
    chList.forEach(function (c) { byTier[c.difficulty] = (byTier[c.difficulty] || 0) + 1; });
    var tiers = ['easy', 'medium', 'hard', 'extreme', 'brutal'].filter(function (t) { return byTier[t]; });
    prac.innerHTML = '<h2>Practice this module</h2>' +
      '<p class="muted small">Reading is step one. These graded challenges judge your code with hidden tests — solving them is what makes the lesson stick.</p>';
    var pGrid = U.el('div', { 'class': 'grid-cards' });

    var chCard = U.el('a', { 'class': 'card', href: 'cs-labs.html?chapter=' + T.module });
    chCard.innerHTML = '<div class="card-top"><span class="badge badge-flag">CODE LABS</span></div>' +
      '<h3>' + chList.length + ' challenges on Module ' + MOD.num + '</h3>' +
      '<p class="clamp-2">Graded from ' + (tiers.join(', ') || 'easy') + '. Hidden tests, instant judging, XP for every first solve.</p>' +
      '<span class="go">Open the challenge labs <span class="ic-slot"></span></span>';
    chCard.querySelector('.ic-slot').outerHTML = U.icon('arrow');
    pGrid.appendChild(chCard);

    var qCard = U.el('a', { 'class': 'card', href: 'cs-practice.html?chapter=' + T.module });
    var nQ = (N.csQuestionBank && N.csQuestionBank.chapters[T.module] || []).length;
    qCard.innerHTML = '<div class="card-top"><span class="badge badge-info">MCQ</span></div>' +
      '<h3>' + nQ + ' board-style MCQs</h3>' +
      '<p class="clamp-2">Quick multiple-choice drills on this module — or build a full timed exam from several modules.</p>' +
      '<span class="go">Practise the MCQs <span class="ic-slot"></span></span>';
    qCard.querySelector('.ic-slot').outerHTML = U.icon('arrow');
    pGrid.appendChild(qCard);

    if (nextTopic) {
      var nCard = U.el('a', { 'class': 'card', href: 'cs-lesson.html?id=' + nextTopic.id });
      nCard.innerHTML = '<div class="card-top"><span class="badge badge-dim">Up next</span></div>' +
        '<h3>' + U.esc(nextTopic.name) + '</h3><p class="clamp-2">' + U.esc(nextTopic.short) + '</p>' +
        '<span class="go">Continue the chapter <span class="ic-slot"></span></span>';
      nCard.querySelector('.ic-slot').outerHTML = U.icon('arrow');
      pGrid.appendChild(nCard);
    }
    prac.appendChild(pGrid);
    root.appendChild(prac);

    /* ---------------- check yourself ---------------- */
    var un = U.el('section', { 'class': 'section', id: 'understand' });
    un.innerHTML = '<h2>Check yourself</h2>';
    var qbox = U.el('div', { 'class': 'panel', 'data-ny-reveal': '' });
    qbox.innerHTML = '<div class="panel-body" id="cs-topic-quiz"></div>';
    un.appendChild(qbox);
    root.appendChild(un);
    N.quiz.render(qbox.querySelector('#cs-topic-quiz'), {
      labId: 'cs-topic-' + id,
      title: 'Self-check: ' + T.name,
      questions: T.check
    });

    /* ---------------- studied / prev-next bar ---------------- */
    var bar = U.el('div', { 'class': 'btn-row', style: 'padding:8px 0 30px;flex-wrap:wrap' });
    var read = N.progress.csIsTopicRead(id);
    var markBtn = U.el('button', { 'class': 'btn ' + (read ? 'btn-ok' : 'btn-ghost'), type: 'button' });
    paintMark();
    markBtn.addEventListener('click', function () {
      if (N.progress.csIsTopicRead(id)) {
        var d = N.progress.get();
        delete d.csTopicsRead[id];
        N.progress.save(d);
        window.location.reload();
      } else { N.progress.csMarkTopicRead(id); window.location.reload(); }
    });
    bar.appendChild(markBtn);
    if (prevTopic) {
      var prevBtn = U.el('a', { 'class': 'btn btn-ghost', href: 'cs-lesson.html?id=' + prevTopic.id }, '← ' + U.esc(prevTopic.name));
      bar.appendChild(prevBtn);
    }
    if (nextTopic) {
      var nextBtn = U.el('a', { 'class': 'btn btn-primary', href: 'cs-lesson.html?id=' + nextTopic.id }, U.esc(nextTopic.name) + ' →');
      bar.appendChild(nextBtn);
    }
    root.appendChild(bar);

    /* ---------------- related ---------------- */
    var r = U.el('section', { 'class': 'section', id: 'related', style: 'padding-top:6px' });
    r.innerHTML = '<h2>Related lessons</h2>';
    var rgrid = U.el('div', { 'class': 'grid-cards' });
    (rel.length ? rel : N.csData.MODULES.slice(0, 3).map(function (m) { return N.csData.topicsByModule(m.id)[0]; })).forEach(function (t2) {
      if (!t2 || t2.id === id) return;
      var isPrereq = (T.prereqs || []).indexOf(t2.id) >= 0;
      var card = U.el('a', { 'class': 'card', href: 'cs-lesson.html?id=' + t2.id });
      card.innerHTML = '<div class="card-top"><span class="badge ' + (isPrereq ? 'badge-info' : 'badge-dim') + '">' +
        (isPrereq ? 'Prerequisite' : 'Builds on this') + '</span></div><h3>' + U.esc(t2.name) + '</h3><p>' + U.esc(t2.short) + '</p>';
      rgrid.appendChild(card);
    });
    r.appendChild(rgrid);
    root.appendChild(r);

    /* ---------------- personal notes ---------------- */
    var noteWrap = U.el('section', { 'class': 'section', id: 'notes', style: 'padding-top:6px' });
    var note = N.progress.getNote(id);
    noteWrap.innerHTML =
      '<h2>My notes</h2>' +
      '<p class="muted small" style="margin:4px 0 10px">Private notes for this lesson — only you can read them' +
      (N.auth && N.auth.user() ? '; they sync to your account.' : '. Sign in to sync them across devices.') + '</p>' +
      '<textarea class="notes-input" id="cs-note-input" rows="6" placeholder="Write what finally made this lesson click, the trace that confused you, questions for your teacher…" maxlength="20000"></textarea>' +
      '<div class="btn-row" style="margin-top:8px"><span class="tiny muted" id="cs-note-status" aria-live="polite">Saved on this device' + (note.at ? ' · ' + new Date(note.at).toLocaleString() : '') + '</span></div>';
    root.appendChild(noteWrap);
    var noteInput = noteWrap.querySelector('#cs-note-input');
    var noteStatus = noteWrap.querySelector('#cs-note-status');
    noteInput.value = note.content || '';
    var noteTimer = null;
    noteInput.addEventListener('input', function () {
      if (noteTimer) clearTimeout(noteTimer);
      noteStatus.textContent = 'Saving…';
      noteTimer = setTimeout(function () {
        noteTimer = null;
        N.progress.setNote(id, noteInput.value);
        noteStatus.textContent = 'Saved on this device · ' + new Date().toLocaleTimeString();
      }, 700);
    });

    /* ================= helpers ================= */

    function paintMark() {
      read = N.progress.csIsTopicRead(id);
      markBtn.className = 'btn ' + (read ? 'btn-ok' : 'btn-ghost');
      markBtn.innerHTML = (read ? U.icon('check') + ' Studied — tap to undo' : 'Mark this lesson as studied');
    }

    function nextInModule(t) {
      var list = N.csData.topicsByModule(t.module);
      var i = list.findIndex(function (x) { return x.id === t.id; });
      if (i >= 0 && i < list.length - 1) return list[i + 1];
      var mi = N.csData.MODULES.findIndex(function (m) { return m.id === t.module; });
      while (mi >= 0 && mi < N.csData.MODULES.length - 1) {
        var nx = N.csData.topicsByModule(N.csData.MODULES[mi + 1].id);
        if (nx.length) return nx[0];
        mi++;
      }
      return null;
    }
    function prevInModule(t) {
      var list = N.csData.topicsByModule(t.module);
      var i = list.findIndex(function (x) { return x.id === t.id; });
      if (i > 0) return list[i - 1];
      var mi = N.csData.MODULES.findIndex(function (m) { return m.id === t.module; });
      while (mi > 0) {
        var pv = N.csData.topicsByModule(N.csData.MODULES[mi - 1].id);
        if (pv.length) return pv[pv.length - 1];
        mi--;
      }
      return null;
    }

    /* ---------------- one runnable example ---------------- */
    function buildExample(T, ex, i) {
      var panel = U.el('div', { 'class': 'panel', style: 'margin-bottom:18px' });
      var body = U.el('div', { 'class': 'panel-body' });
      panel.appendChild(body);

      body.innerHTML =
        '<h3 style="margin-top:0;display:flex;align-items:center;gap:9px">' + U.icon('play') + U.esc(ex.title) + '</h3>' +
        '<p class="small muted" style="margin:0 0 10px">Example ' + (i + 1) + ' of ' + T.codeExamples.length + ' · edit freely, then run.</p>';

      var ta = document.createElement('textarea');
      ta.value = ex.code;
      body.appendChild(ta);
      var ed = N.editor.create(ta, {
        onZoom: function (dir) { ed.setFont((parseFloat(getComputedStyle(ta).fontSize) || 15) + dir); }
      });

      if (ex.stdin) {
        var inRow = U.el('div', { 'class': 'tiny muted', style: 'margin:8px 0 0' });
        inRow.innerHTML = 'Program input (fed automatically when you run): <span class="mono" style="color:var(--text)">' + U.esc(ex.stdin.replace(/\n/g, ' ⏎ ')) + '</span>';
        body.appendChild(inRow);
      } else if (N.termInput && N.pyengine.interactiveAvailable()) {
        var liveRow = U.el('div', { 'class': 'tiny muted', style: 'margin:8px 0 0' });
        liveRow.textContent = 'This example can read input() live — type straight into the output panel when it asks.';
        body.appendChild(liveRow);
      }

      var btnRow = U.el('div', { 'class': 'btn-row', style: 'margin-top:10px;align-items:center' });
      var runBtn = U.el('button', { 'class': 'btn btn-primary btn-sm', type: 'button' }, '▶ Run example');
      var resetBtn = U.el('button', { 'class': 'btn btn-ghost btn-sm', type: 'button' }, 'Reset code');
      var status = U.el('span', { 'class': 'tiny muted', style: 'margin-left:4px' }, '');
      btnRow.appendChild(runBtn); btnRow.appendChild(resetBtn); btnRow.appendChild(status);
      body.appendChild(btnRow);

      var expected = U.el('details', { 'class': 'tiny', style: 'margin-top:8px' });
      expected.innerHTML = '<summary class="muted">Expected output — tap to check, or copy it</summary>' +
        '<pre class="nyx-code-block" data-ny-copy data-language-label="Expected output" style="margin:.6rem 0 0"><code class="language-python">' +
        U.esc(ex.output.replace(/\\n/g, '\n').replace(/\\t/g, '\t')) + '</code></pre>';
      body.appendChild(expected);

      var termBox = U.el('div', { 'class': 'term', style: 'margin-top:10px' });
      var termBar = U.el('div', { 'class': 'term-bar' });
      termBar.innerHTML = '<span class="term-dots"><i></i><i></i><i></i></span>' +
        '<span class="term-title">output</span>' +
        '<span class="term-status" data-meta></span>';
      var con = U.el('div', { 'class': 'code-console', 'data-empty': 'Output appears here when you press Run…' });
      termBox.appendChild(termBar); termBox.appendChild(con);
      body.appendChild(termBox);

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
      function clearCon() { con.innerHTML = ''; }

      /* live input() support when the browser allows it (pre-fed stdin is
         consumed first, exactly like the big IDE) */
      var inputRow = N.termInput ? N.termInput.create(con, {
        onLine: function (line) { N.pyengine.stdinSend(line); },
        onCancel: function () {
          N.pyengine.stdinCancel();
          write('⌨ Input cancelled — the program sees EOF.\n', 'out-meta');
        }
      }) : null;

      runBtn.addEventListener('click', function () {
        clearCon();
        runBtn.disabled = true;
        status.textContent = N.pyengine.status() === 'ready' ? 'Python ready — starting…' : 'Preparing Python runtime…';
        var live = N.pyengine.interactiveAvailable();
        N.pyengine.load(function (s) {
          if (s === 'booting') status.textContent = 'Preparing Python runtime…';
          else if (s === 'ready') status.textContent = 'Python ' + (N.pyengine.version() || '') + ' ready';
        }).then(function () {
          status.textContent = 'Running…';
          return N.pyengine.run(ed.get(), {
            stdin: ex.stdin || '',
            interactive: live,
            onInputRequest: function (prompt) { if (live && inputRow) inputRow.begin({ prompt: prompt || '' }); },
            onInputCancelled: function () { if (inputRow) inputRow.end(); },
            onStdio: function (t) { write(t, 'out-stdio'); },
            onOutput: function (t, stream) { write(t, stream === 'stderr' ? 'out-stderr' : ''); }
          });
        }).then(function (r) {
          runBtn.disabled = false;
          if (inputRow) inputRow.end();
          var metaEl = termBar.querySelector('[data-meta]');
          if (r.error) {
            write(r.error + '\n', 'out-error');
            status.textContent = 'Finished with an error';
            if (metaEl) metaEl.textContent = 'exit 1 · ' + (r.elapsed / 1000).toFixed(1) + ' s';
          } else {
            write('✓ Finished (exit 0)\n', 'out-ok');
            status.textContent = 'Done in ' + (r.elapsed / 1000).toFixed(1) + ' s';
            if (metaEl) metaEl.textContent = 'exit 0 · ' + (r.elapsed / 1000).toFixed(1) + ' s';
          }
        }).catch(function (e) {
          runBtn.disabled = false;
          if (inputRow) inputRow.end();
          status.textContent = '';
          write(String(e && e.message || e) + '\n', 'out-error');
        });
      });

      resetBtn.addEventListener('click', function () {
        ed.set(ex.code);
        clearCon();
        status.textContent = 'Code reset';
      });

      return panel;
    }
  });
})(window.NERDLYY = window.NERDLYY || {});
