/* Nerdlyy — topic page renderer.
   Each topics/<id>.html is a thin shell carrying <meta name="nerdlyy-topic">.
   This script assembles the full lesson from curriculum metadata + the
   optional content file (js/data/content/<id>.js). If the content file has
   not been written yet, the page still renders from metadata — honestly. */
(function (N) {
  'use strict';
  var U = N.utils;
  /* unit icons come from the curriculum manifest (pages live in topics/, hence ../) */

  /* Dedicated topic icons from the local asset pack (exact subject matches
     only — topics not listed keep their chapter unit icon). */
  var TOPIC_ICON = {
    'scientific-notation': 'scientific-notation', 'uncertainty': 'uncertainty',
    'significant-figures': 'significant-figures', 'collisions': 'collisions',
    'motion-graphs': 'motion-graphs', 'projectile-motion': 'projectile-motion',
    'newtons-laws': 'newtons-laws', 'angular-momentum': 'angular-momentum',
    'centripetal-acceleration': 'centripetal-acceleration', 'centripetal-force': 'centripetal-force',
    'torque': 'torque', 'power': 'power', 'energy-dissipation': 'energy-dissipation',
    'elastic-deformation': 'elastic-deformation', 'stress-strain': 'stress-strain',
    'resonance': 'resonance', 'beats': 'beats', 'doppler': 'doppler-effect',
    'circular': 'circular-motion', 'superposition': 'superposition',
    'interference': 'interference', 'diffraction': 'diffraction',
    'polarization': 'polarization', 'gravitational-waves': 'gravitational-waves',
    'electric-charge': 'electric-charge', 'coulomb': 'coulombs-law',
    'coulombs-law': 'coulombs-law', 'electric-field': 'electric-field',
    'electric-potential': 'electric-potential', 'electric-current': 'electric-current',
    'ohms-law': 'ohms-law', 'kirchhoff': 'kirchhoffs-laws',
    'magnetic-flux': 'magnetic-flux', 'electromagnetic-induction': 'electromagnetic-induction',
    'time-dilation': 'time-dilation', 'length-contraction': 'length-contraction',
    'nuclear-structure': 'nuclear-structure', 'half-life': 'half-life',
    'momentum-impulse': 'momentum', 'pendulum': 'simple-pendulum',
    'work-energy-theorem': 'work-energy'
  };

  document.addEventListener('DOMContentLoaded', function () {
    var root = document.getElementById('topic-root');
    var meta = document.querySelector('meta[name="nerdlyy-topic"]');
    if (!root || !meta || !N.data) return;
    var id = meta.getAttribute('content');
    var T = N.data.TOPICS[id];
    if (!T) { root.innerHTML = '<p>Unknown topic.</p>'; return; }
    var C = (N.content && N.content[id]) || null;
    var MOD = N.data.MODULES.filter(function (m) { return m.id === T.module; })[0];
    var labs = N.data.labsForTopic(id);
    var rel = N.data.relatedTopics(id);

    N.progress.markTopicVisited(id);

    var read = N.progress.isTopicRead(id);
    var bookmarked = N.progress.isBookmarked(id);

    var iconFile = TOPIC_ICON[id] || null;
    var iconSrc = iconFile
      ? '../assets/icons/topics/physics/' + iconFile + '.svg'
      : '../assets/icons/' + U.esc(MOD.icon || 'unit-02') + '.svg';

    root.innerHTML = '';

    /* ---------------- page head ---------------- */
    var head = U.el('div', { 'class': 'page-head' });
    head.innerHTML =
      '<div class="badges">' +
        '<span class="badge badge-dim">Chapter ' + MOD.num + ' · ' + U.esc(MOD.name) + '</span>' +
        '<span class="badge badge-dim">Topic ' + U.esc(T.num) + '</span>' +
        (labs.length ? '<span class="badge badge-ok"><span class="dot"></span>Interactive lab available</span>'
                     : '<span class="badge badge-plan"><span class="dot"></span>Lesson page — lab planned</span>') +
      '</div>' +
      '<div style="display:flex;gap:22px;align-items:flex-start">' +
        '<div style="flex:1;min-width:0">' +
          '<h1>' + U.esc(T.name) + '</h1>' +
          '<p class="desc">' + U.esc(T.short) + '</p>' +
          '<div class="meta-row">' +
            (T.prerequisites.length
              ? '<span>Prerequisites: ' + T.prerequisites.map(function (p) {
                  return '<a href="' + N.data.TOPICS[p].url + '">' + U.esc(N.data.TOPICS[p].name) + '</a>';
                }).join(' · ') + '</span>'
              : '<span>No prerequisites — this is a starting point</span>') +
            '<span><a href="../curriculum.html">Curriculum</a> · <a href="../labs.html">Lab catalogue</a></span>' +
          '</div>' +
        '</div>' +
        '<img class="module-icon" style="width:76px;height:76px;flex:none;margin-top:4px" loading="lazy" src="' + iconSrc +
          '" alt="" onerror="this.onerror=null;this.src=\'../assets/icons/unit-02.svg\'">' +
      '</div>';

    /* ---------------- bookmark control (private, syncs when signed in) ---------------- */
    var bmBtn = U.el('button', {
      'class': 'bookmark-btn' + (bookmarked ? ' is-saved' : ''), type: 'button',
      title: bookmarked ? 'Remove bookmark' : 'Bookmark this lesson',
      'aria-pressed': bookmarked ? 'true' : 'false'
    }, U.icon('book') + '<span>' + (bookmarked ? 'Bookmarked' : 'Bookmark') + '</span>');
    bmBtn.addEventListener('click', function () {
      var saved = N.progress.toggleBookmark(id);
      bmBtn.className = 'bookmark-btn' + (saved ? ' is-saved' : '');
      bmBtn.querySelector('span').textContent = saved ? 'Bookmarked' : 'Bookmark';
      bmBtn.setAttribute('aria-pressed', saved ? 'true' : 'false');
      bmBtn.title = saved ? 'Remove bookmark' : 'Bookmark this lesson';
      N.utils.toast(saved ? 'Bookmark saved.' : 'Bookmark removed.', 'ok');
    });
    head.appendChild(bmBtn);
    root.appendChild(head);

    /* ---------------- subnav ---------------- */
    var sub = U.el('nav', { 'class': 'subnav', 'aria-label': 'Sections' });
    sub.innerHTML =
      '<a href="#objectives">Objectives</a><a href="#lesson">Lesson</a><a href="#equations">Equations</a>' +
      (labs.length ? '<a href="#labs">Experiments</a>' : '') +
      '<a href="#notes">My notes</a><a href="#understand">Check yourself</a><a href="#related">Related topics</a>';
    root.appendChild(sub);

    /* ---------------- objectives ---------------- */
    var obj = U.el('section', { 'class': 'section', id: 'objectives' });
    obj.innerHTML = '<h2>Learning objectives</h2><p class="muted small">After studying this topic you should be able to:</p>' +
      '<ul style="columns:2;column-gap:34px" class="small">' +
      T.objectives.map(function (o) { return '<li style="margin-bottom:8px">' + U.esc(o) + '</li>'; }).join('') + '</ul>';
    root.appendChild(obj);

    /* ---------------- lesson ---------------- */
    var lesson = U.el('section', { 'class': 'section', id: 'lesson' });
    if (C) {
      lesson.innerHTML = '<h2>Lesson</h2>' +
        '<div class="tl-dr"><span class="tl-dr-label">In one line</span><p>' + U.esc(T.short) + '</p></div>';
      (C.intro || []).forEach(function (p) { lesson.appendChild(U.el('p', null, p)); });
      (C.sections || []).forEach(function (s) {
        lesson.appendChild(U.el('h3', null, U.esc(s.heading)));
        (s.body || []).forEach(function (p) { lesson.appendChild(U.el('p', null, p)); });
      });
      if (C.workedExample) {
        var we = U.el('div', { 'class': 'panel' });
        we.innerHTML = '<div class="panel-head"><h3>' + U.icon('chart') + 'Worked example</h3></div>' +
          '<div class="panel-body"><p style="margin-top:0"><strong>' + U.esc(C.workedExample.problem) + '</strong></p>' +
          C.workedExample.solution.map(function (l) { return '<p class="mono small" style="margin:6px 0">' + l + '</p>'; }).join('') + '</div>';
        lesson.appendChild(we);
      }
      if (C.keyPoints && C.keyPoints.length) {
        var kp = U.el('div', { 'class': 'panel' });
        kp.innerHTML = '<div class="panel-head"><h3>' + U.icon('check') + 'Key points to remember</h3></div><div class="panel-body"><ul style="margin:0;padding-left:18px">' +
          C.keyPoints.map(function (k) { return '<li style="margin-bottom:7px">' + k + '</li>'; }).join('') + '</ul></div>';
        lesson.appendChild(kp);
      }
      if (C.misconceptions && C.misconceptions.length) {
        var mc = U.el('div', { 'class': 'panel' });
        mc.innerHTML = '<div class="panel-head"><h3>' + U.icon('warn') + 'Common misconceptions</h3></div><div class="panel-body">' +
          C.misconceptions.map(function (m) {
            return '<p style="margin:0 0 10px"><span class="badge badge-dim" style="margin-right:8px">Often heard</span>' + U.esc(m.wrong) +
              '<br><span class="badge badge-ok" style="margin:6px 8px 0 0">Actually</span>' + U.esc(m.right) + '</p>';
          }).join('') + '</div>';
        lesson.appendChild(mc);
      }
    } else {
      lesson.innerHTML = '<h2>Lesson</h2>' +
        '<div class="note note-warn"><p>The extended lesson content for this topic has not been written yet. ' +
        'The objectives and equations below are complete and accurate; treat the prose as pending.</p></div>';
    }
    root.appendChild(lesson);

    /* ---------------- equations ---------------- */
    var eq = U.el('section', { 'class': 'section', id: 'equations' });
    eq.innerHTML = '<h2>Equations</h2><div class="eq-list">' +
      T.equations.map(function (e, ei) {
        return '<div class="eq"><span class="what">' + U.esc(e.what) + '</span>' + e.eq +
          '<button type="button" class="eq-explain" data-eq="' + ei + '" title="Ask the AI teacher to explain this equation in simple words">' +
          U.icon('ask') + '<span>Explain</span></button></div>';
      }).join('') +
      '</div><p class="tiny muted" style="margin-top:10px">Symbols follow the standard ICS Physics conventions. Units are SI unless stated. Tap Explain on any equation for a plain-words AI walkthrough.</p>';
    root.appendChild(eq);
    eq.querySelectorAll('.eq-explain').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var e = T.equations[Number(btn.dataset.eq)];
        var eqText = String(e.eq).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        var msg = 'Explain this equation from my Physics lesson "' + T.name + '" — ' + e.what + ': ' + eqText +
          '. Explain each symbol with its SI unit, when to use it, and one common mistake students make. Keep it short and clear.';
        if (N.aiTeacher && N.aiTeacher.ask) N.aiTeacher.ask(msg);
        else N.utils.toast('The AI teacher is still loading — try again in a second.', 'warn');
      });
    });

    /* ---------------- labs ---------------- */
    if (labs.length) {
      var lb = U.el('section', { 'class': 'section', id: 'labs' });
      lb.innerHTML = '<h2>Interactive experiments</h2>';
      var grid = U.el('div', { 'class': 'grid-cards' });
      labs.forEach(function (L) {
        var done = N.progress.isLabComplete(L.id);
        var card = U.el('a', { 'class': 'card' + (L.flagship ? ' card-flagship' : ''), href: '../' + L.url });
        card.innerHTML =
          '<div class="card-top">' + (L.flagship ? '<span class="badge badge-flag">3D</span>' : '<span class="badge badge-info">' + U.esc(L.sims) + '</span>') +
          (done ? '<span class="badge badge-ok"><span class="dot"></span>Completed</span>' : '') + '</div>' +
          '<h3>' + U.esc(L.name) + '</h3><p>' + U.esc(L.short) + '</p>' +
          '<span class="go">Enter lab <span class="ic-slot"></span></span>';
        card.querySelector('.ic-slot').outerHTML = U.icon('arrow');
        grid.appendChild(card);
      });
      lb.appendChild(grid);
      root.appendChild(lb);
    }

    /* ---------------- understand: quick checks ---------------- */
    var un = U.el('section', { 'class': 'section', id: 'understand' });
    un.innerHTML = '<h2>Check yourself</h2>' +
      '<p class="muted small">Two quick self-checks for this lesson. The real assessments live inside the labs.</p>';
    if (C && C.checks && C.checks.length) {
      var box = U.el('div', { 'class': 'panel' });
      box.innerHTML = '<div class="panel-body" id="topic-quiz"></div>';
      un.appendChild(box);
    } else {
      un.appendChild(U.el('div', { 'class': 'note note-info' },
        '<p>Self-check questions for this page are bundled with the labs above — open an experiment to test yourself properly.</p>'));
    }
    root.appendChild(un);

    /* ---------------- related ---------------- */
    var r = U.el('section', { 'class': 'section', id: 'related' });
    r.innerHTML = '<h2>Related topics</h2>';
    var rgrid = U.el('div', { 'class': 'grid-cards' });
    (rel.length ? rel : N.data.MODULES.map(function (m) { return N.data.topicsByModule(m.id)[0]; }).slice(0, 3)).forEach(function (t2) {
      if (!t2 || t2.id === id) return;
      var card = U.el('a', { 'class': 'card', href: '../' + t2.url });
      var isPrereq = (T.prerequisites || []).indexOf(t2.id) >= 0;
      card.innerHTML = '<div class="card-top"><span class="badge ' + (isPrereq ? 'badge-info' : 'badge-dim') + '">' +
        (isPrereq ? 'Prerequisite' : 'Builds on this') + '</span></div><h3>' + U.esc(t2.name) + '</h3><p>' + U.esc(t2.short) + '</p>';
      rgrid.appendChild(card);
    });
    r.appendChild(rgrid);
    root.appendChild(r);

    /* ---------------- personal notes (private, syncs when signed in) ---------------- */
    var noteWrap = U.el('section', { 'class': 'section', id: 'notes' });
    var note = N.progress.getNote(id);
    noteWrap.innerHTML =
      '<h2>My notes</h2>' +
      '<p class="muted small" style="margin:4px 0 10px">Private notes for this lesson — only you can read them' +
      (N.auth && N.auth.user() ? '; they sync to your account.' : '. Sign in to sync them across devices.') + '</p>' +
      '<textarea class="notes-input" id="topic-note-input" rows="6" placeholder="Write what finally made this topic click, questions to ask your teacher, formulas to revise…" maxlength="20000"></textarea>' +
      '<div class="btn-row" style="margin-top:8px;align-items:center"><span class="tiny muted" id="note-status" aria-live="polite">Saved on this device' + (note.at ? ' · ' + new Date(note.at).toLocaleString() : '') + '</span></div>';
    root.appendChild(noteWrap);
    var noteInput = noteWrap.querySelector('#topic-note-input');
    var noteStatus = noteWrap.querySelector('#note-status');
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

    /* ---------------- studied button ---------------- */
    var bar = U.el('div', { 'class': 'btn-row', style: 'padding:8px 0 30px' });
    var markBtn = U.el('button', { 'class': 'btn ' + (read ? 'btn-ok' : 'btn-ghost'), type: 'button' });
    markBtn.innerHTML = (read ? N.utils.icon('check') + ' Studied — tap to undo' : 'Mark this lesson as studied');
    markBtn.addEventListener('click', function () {
      if (N.progress.isTopicRead(id)) {
        N.progress.unmarkTopicRead(id);
        window.location.reload();
      } else { N.progress.markTopicRead(id); window.location.reload(); }
    });
    bar.appendChild(markBtn);
    root.appendChild(bar);

    /* ---------------- topic quiz (from content file) ---------------- */
    var tq = document.getElementById('topic-quiz');
    if (tq && C && C.checks && C.checks.length) {
      N.quiz.render(tq, { labId: 'topic-' + id, title: 'Self-check', questions: C.checks });
    }

    /* ---------------- offline ask helper ---------------- */
    if (C) {
      var ask = U.el('div', { 'class': 'ask-box', id: 'ask' });
      ask.innerHTML =
        '<label for="ask-input" class="small" style="font-weight:600">Ask Nerdlyy about this topic</label>' +
        '<p class="tiny muted" style="margin:4px 0 9px">Offline helper — searches the built-in lesson text on this page. ' +
        'It is not an AI service; nothing leaves your browser.</p>' +
        '<div class="ask-row"><input class="num-input" id="ask-input" type="text" placeholder="e.g. what happens to range if angle increases?" ' +
        'style="font-family:var(--font)"><button class="btn btn-ghost btn-sm" id="ask-btn" type="button">Search</button></div>' +
        '<div class="ask-result" id="ask-result" aria-live="polite"></div>' +
        '<p class="tiny" style="margin:9px 0 0"><button class="btn btn-sm btn-primary" id="ask-ai-btn" type="button" style="background:linear-gradient(135deg,var(--nerdlyy-coral),#E4573F);border:0;color:#fff">' +
        'Ask the AI teacher about this lesson</button></p>';
      root.appendChild(ask);
      var input = ask.querySelector('#ask-input');
      function doAsk() {
        var q = (input.value || '').trim().toLowerCase();
        var out = ask.querySelector('#ask-result');
        out.innerHTML = '';
        if (!q) return;
        var words = q.split(/\s+/).filter(function (w) { return w.length > 2; });
        var hits = [];
        var pool = (C.sections || []).map(function (s) { return { t: s.heading, text: s.body.join(' ') }; });
        if (C.intro) pool.unshift({ t: 'Introduction', text: C.intro.join(' ') });
        (C.keyPoints || []).forEach(function (k, i) { pool.push({ t: 'Key point ' + (i + 1), text: k }); });
        (C.faq || []).forEach(function (f) { pool.push({ t: f.q, text: f.a }); });
        pool.forEach(function (p) {
          var hay = (p.t + ' ' + p.text).toLowerCase();
          var score = words.reduce(function (n, w) { return n + (hay.indexOf(w) >= 0 ? 1 : 0); }, 0);
          if (score > 0) hits.push({ p: p, score: score });
        });
        hits.sort(function (a, b) { return b.score - a.score; });
        if (!hits.length) {
          out.innerHTML = '<div class="ask-hit muted">No match in this lesson\u2019s text. Try keywords like <em>' +
            (T.keywords || []).slice(0, 3).join('</em>, <em>') + '</em>.</div>';
        } else {
          hits.slice(0, 3).forEach(function (h) {
            out.appendChild(U.el('div', { 'class': 'ask-hit' },
              '<strong>' + U.esc(h.p.t) + '</strong> <span class="score">· relevance ' + Math.round(100 * h.score / words.length) + '%</span>' +
              '<br><span class="muted small">' + trim(h.p.text, 240) + '</span>'));
          });
        }
      }
      function trim(s, n) {
        var t = s.replace(/<[^>]+>/g, '');
        return t.length > n ? t.slice(0, n - 1) + '…' : t;
      }
      ask.querySelector('#ask-btn').addEventListener('click', doAsk);
      var aiBtn = ask.querySelector('#ask-ai-btn');
      if (aiBtn) aiBtn.addEventListener('click', function () {
        var topicName = (T && T.name) || document.title;
        if (N.aiTeacher) N.aiTeacher.open('Explain the main idea of "' + topicName + '" step by step, with a worked example.');
      });
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') doAsk(); });
    }
  });
})(window.NERDLYY = window.NERDLYY || {});
