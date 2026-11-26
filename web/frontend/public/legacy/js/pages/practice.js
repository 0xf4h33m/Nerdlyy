/* Nerdlyy — Practice page: Exam Mode + AI Quiz Generator + attempt history.
   Exam Mode draws board-style MCQs from js/data/question-bank.js (hand-written,
   deterministic). AI Quiz calls the AI teacher's quiz mode. Both feed the
   gamification layer (XP, streaks, exam badges). */
(function (N) {
  'use strict';
  var U = N.utils;

  var EX = { qids: [], qs: [], idx: 0, score: 0, perChapter: {}, started: 0, seconds: 0, timer: null, chapters: [], answered: false };

  document.addEventListener('DOMContentLoaded', function () {
    var D = N.data, QB = N.questionBank;
    var $ = function (id) { return document.getElementById(id); };

    /* ---------- tabs ---------- */
    var tabs = [['tab-exam', 'pane-exam'], ['tab-aiquiz', 'pane-aiquiz'], ['tab-history', 'pane-history']];
    tabs.forEach(function (t) {
      var a = $(t[0]);
      if (!a) return;
      a.addEventListener('click', function (e) {
        e.preventDefault();
        tabs.forEach(function (x) {
          $(x[0]).classList.toggle('active', x[0] === t[0]);
          $(x[1]).hidden = x[1] !== t[1];
        });
        if (t[0] === 'tab-history') renderHistory();
      });
    });

    /* ---------- head counts ---------- */
    if (QB) {
      var c = $('qb-count');
      if (c) c.textContent = String(QB.count);
    }

    /* ================= Exam Mode ================= */
    function chapterName(id) {
      var m = D ? D.MODULES.filter(function (x) { return x.id === id; })[0] : null;
      return m ? ('Ch ' + m.num + ' · ' + m.name) : id;
    }

    function buildChapterPicker() {
      var box = $('exam-chapters');
      if (!box || !QB || !D) return;
      box.innerHTML = '';
      var picked = readPicked();
      D.MODULES.forEach(function (m, i) {
        var n = (QB.chapters[m.id] || []).length;
        if (!n) return;
        var lab = 'chk-' + m.id;
        var wrap = U.el('label', { 'class': 'exam-opt', style: 'margin:0' });
        wrap.innerHTML = '<input type="checkbox" id="' + lab + '"' + (picked.indexOf(m.id) >= 0 ? ' checked' : '') +
          ' style="margin-top:3px"><span><strong style="font-size:.82rem">' + U.esc(chapterName(m.id)) +
          '</strong><br><small class="muted">' + n + ' questions</small></span>';
        box.appendChild(wrap);
        if (i === 0 && !picked.length) $('' + lab).checked = true;
        $('' + lab).addEventListener('change', syncPoolNote);
      });
      syncPoolNote();
    }

    function pickedChapters() {
      var out = [];
      document.querySelectorAll('#exam-chapters input[type=checkbox]').forEach(function (cb) {
        if (cb.checked) out.push(cb.id.replace('chk-', ''));
      });
      return out;
    }
    function readPicked() {
      try { return JSON.parse(localStorage.getItem('nerdlyy-exam-picked') || '[]'); } catch (e) { return []; }
    }
    function syncPoolNote() {
      var picked = pickedChapters();
      try { localStorage.setItem('nerdlyy-exam-picked', JSON.stringify(picked)); } catch (e) { /* ignore */ }
      var total = picked.reduce(function (n, c) { return n + (N.questionBank.chapters[c] || []).length; }, 0);
      var note = $('exam-pool-note');
      if (note) note.textContent = picked.length
        ? 'Pool: ' + total + ' question(s) across ' + picked.length + ' chapter(s). The exam shuffles questions and options.'
        : 'Select at least one chapter.';
    }

    function shuffle(arr) {
      var a = arr.slice();
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    }

    function startExam() {
      var picked = pickedChapters();
      if (!picked.length) { U.toast('Select at least one chapter first.', 'warn'); return; }
      var want = parseInt(($('exam-length') || {}).value || '15', 10);
      EX.seconds = parseInt(($('exam-time') || {}).value || '900', 10);
      var pool = [];
      picked.forEach(function (c) {
        (N.questionBank.chapters[c] || []).forEach(function (q, qi) {
          pool.push({ ch: c, q: q, key: c + ':' + qi });
        });
      });
      pool = shuffle(pool).slice(0, Math.min(want, pool.length));
      if (!pool.length) { U.toast('Not enough questions in the selected chapters.', 'warn'); return; }
      EX.qs = pool; EX.idx = 0; EX.score = 0; EX.perChapter = {}; EX.started = Date.now();
      EX.chapters = picked;
      $('exam-setup').hidden = true;
      $('exam-result').hidden = true;
      $('exam-live').hidden = false;
      renderQuestion();
      startTimer();
      window.scrollTo({ top: $('exam-live').offsetTop - 90, behavior: 'smooth' });
    }

    function startTimer() {
      clearInterval(EX.timer);
      var t = $('exam-timer');
      if (!EX.seconds) { t.textContent = 'Open'; t.className = 'exam-timer'; return; }
      var left = EX.seconds;
      paint();
      EX.timer = setInterval(function () {
        left--;
        if (left <= 0) { clearInterval(EX.timer); finishExam(true); return; }
        paint();
      }, 1000);
      function paint() {
        var m = Math.floor(left / 60), s = left % 60;
        t.textContent = m + ':' + String(s).padStart(2, '0');
        t.className = 'exam-timer' + (left <= 60 ? ' warn' : '');
      }
    }

    function renderQuestion() {
      EX.answered = false;
      var item = EX.qs[EX.idx];
      var q = item.q;
      EX._lastCh = item.ch;
      var body = $('exam-body');
      $('exam-progress-label').textContent = 'Question ' + (EX.idx + 1) + ' of ' + EX.qs.length + ' · ' + chapterName(item.ch);
      $('exam-progress-bar').style.width = (100 * EX.idx / EX.qs.length) + '%';
      /* shuffle options but remember the correct one */
      var order = shuffle([0, 1, 2, 3]);
      body.innerHTML = '<p class="exam-q">' + U.esc(q.q) + '</p>';
      order.forEach(function (oi, pos) {
        var b = U.el('button', { 'class': 'exam-opt', type: 'button' });
        b.innerHTML = '<span class="key">' + String.fromCharCode(65 + pos) + '</span><span>' + U.esc(q.options[oi]) + '</span>';
        b.addEventListener('click', function () { answer(oi, q, body); });
        body.appendChild(b);
      });
      var explain = U.el('div');
      body.appendChild(explain);
      var row = U.el('div', { 'class': 'btn-row', style: 'justify-content:space-between' });
      var prev = U.el('button', { 'class': 'btn btn-ghost btn-sm', type: 'button' }, '← Previous');
      var next = U.el('button', { 'class': 'btn btn-primary btn-sm', type: 'button' }, (EX.idx === EX.qs.length - 1 ? 'Finish exam' : 'Next question') + ' →');
      prev.disabled = EX.idx === 0;
      prev.addEventListener('click', function () { if (EX.idx > 0) { EX.idx--; renderQuestion(); } });
      next.addEventListener('click', function () {
        if (EX.idx === EX.qs.length - 1) finishExam(false);
        else { EX.idx++; renderQuestion(); }
      });
      row.appendChild(prev); row.appendChild(next);
      body.appendChild(row);
    }

    function answer(oi, q, body) {
      if (EX.answered) return;
      EX.answered = true;
      var right = oi === q.answer;
      if (right) EX.score++;
      var pc = EX.perChapter[EX._lastCh] || (EX.perChapter[EX._lastCh] = { ok: 0, n: 0 });
      pc.n++; if (right) pc.ok++;
      body.querySelectorAll('.exam-opt').forEach(function (b) { b.disabled = true; });
      var opts = body.querySelectorAll('.exam-opt');
      opts.forEach(function (b) {
        var text = b.querySelector('span:last-child').textContent;
        var origIdx = q.options.indexOf(text);
        if (origIdx === q.answer) b.classList.add('correct');
        else if (origIdx === oi) b.classList.add('wrong');
      });
      var ex = body.querySelector('div');
      ex.className = 'exam-explain' + (right ? '' : ' bad');
      ex.innerHTML = '<strong>' + (right ? 'Correct.' : 'Not quite.') + '</strong> ' + U.esc(q.explain);
      /* move focus to Next for keyboard flow */
      var nextBtn = body.querySelector('.btn-primary');
      if (nextBtn) nextBtn.focus();
    }

    function finishExam(timedOut) {
      clearInterval(EX.timer);
      $('exam-live').hidden = true;
      var res = $('exam-result');
      res.hidden = false;
      var total = EX.qs.length;
      var pct = total ? Math.round(100 * EX.score / total) : 0;
      var secs = Math.round((Date.now() - EX.started) / 1000);
      N.progress.recordExam({ chapters: EX.chapters, score: EX.score, total: total, seconds: secs });
      N.achievements.evaluate();
      var verdict = pct >= 90 ? 'Outstanding — exam ready.' : pct >= 75 ? 'Strong. Polish the weak chapters below.' :
        pct >= 50 ? 'A fair attempt — targeted revision will move this fast.' : 'Build the basics from the lessons, then retake.';
      var html = '<h2 style="margin-top:0">' + (timedOut ? 'Time up — ' : 'Exam finished — ') + EX.score + ' / ' + total + ' (' + pct + '%)</h2>' +
        '<p class="small muted">' + verdict + ' Time: ' + Math.floor(secs / 60) + 'm ' + (secs % 60) + 's. +' + (25 + EX.score * 2) + ' XP.</p>';
      var chapters = Object.keys(EX.perChapter).filter(function (c) { return c; });
      if (chapters.length) {
        html += '<h3 style="font-size:.95rem">Chapter breakdown</h3>';
        chapters.forEach(function (c) {
          var pc = EX.perChapter[c];
          var p = pc.n ? Math.round(100 * pc.ok / pc.n) : 0;
          var color = p >= 75 ? '#1E9E7B' : p >= 50 ? '#C77C00' : '#D63A3A';
          html += '<div class="exam-result-chapter"><span class="lbl">' + U.esc(chapterName(c)) + '</span>' +
            '<span class="bar"><i style="width:' + p + '%;background:' + color + '"></i></span>' +
            '<span class="pct" style="color:' + color + '">' + p + '%</span></div>';
        });
        var weakest = chapters.slice().sort(function (a, b) {
          var pa = EX.perChapter[a], pb = EX.perChapter[b];
          return (pa.ok / Math.max(1, pa.n)) - (pb.ok / Math.max(1, pb.n));
        })[0];
        var mod = N.data.MODULES.filter(function (m) { return m.id === weakest; })[0];
        if (mod) {
          html += '<div class="note note-info" style="margin-top:14px"><p><strong>Weak topic detected:</strong> ' + U.esc(mod.name) +
            '. Revise a few lessons from <a href="curriculum.html#module-' + U.esc(mod.id) + '">Chapter ' + U.esc(mod.num) + '</a>, ' +
            'then retake a short exam on just this chapter.</p></div>';
        }
      }
      html += '<div class="btn-row" style="margin-top:16px"><button type="button" class="btn btn-primary" id="exam-again">Take another exam</button>' +
        '<a class="btn btn-ghost" href="flashcards.html">Drill flashcards</a></div>';
      res.innerHTML = html;
      $('exam-setup').hidden = false;
      $('exam-again').addEventListener('click', function () { res.hidden = true; $('exam-setup').scrollIntoView({ behavior: 'smooth' }); });
      window.scrollTo({ top: res.offsetTop - 90, behavior: 'smooth' });
    }

    var startBtn = $('exam-start');
    if (startBtn) startBtn.addEventListener('click', startExam);

    /* ================= AI Quiz Generator ================= */
    var SUGGESTED = ['Projectile motion', "Newton's laws", 'Circular motion', 'Work and energy', 'Bernoulli principle',
      'Gas laws', 'Simple harmonic motion', 'Standing waves', 'Interference of light', "Malus's law",
      "Coulomb's law", "Kirchhoff's laws", "Faraday's law", 'Time dilation', 'Radioactive half-life'];
    var sugBox = $('aiq-suggestions');
    if (sugBox) {
      SUGGESTED.slice(0, 8).forEach(function (s) {
        var chip = U.el('button', { 'class': 'badge badge-info', type: 'button', style: 'cursor:pointer' }, U.esc(s));
        chip.addEventListener('click', function () { $('aiq-topic').value = s; genAiQuiz(); });
        sugBox.appendChild(chip);
      });
    }
    function genAiQuiz() {
      var topic = ($('aiq-topic').value || '').trim();
      if (!topic) { U.toast('Type a topic first — e.g. "projectile motion".', 'warn'); return; }
      var status = $('aiq-status'), body = $('aiq-body');
      body.innerHTML = '';
      status.textContent = 'Writing questions on "' + topic + '"… this usually takes a few seconds.';
      $('aiq-go').disabled = true;
      N.aiTeacher.generateQuiz(topic, function (qs) {
        $('aiq-go').disabled = false;
        status.textContent = qs.length + ' fresh question(s) on "' + topic + '". Answer them right here.';
        renderMcqSet(body, qs, 'ai-' + topic);
      }, function (err) {
        $('aiq-go').disabled = false;
        status.textContent = '';
        body.innerHTML = '<div class="note note-warn"><p><strong>Could not generate questions.</strong> ' + U.esc(String(err || 'Unknown error.')) +
          '<br><span class="tiny">The AI teacher needs the server-side GROQ_API_KEY secret (Supabase → Edge Functions → ai-teacher) to be configured. The hand-written Exam Mode above always works offline.</span></p></div>';
      });
    }
    var aiqBtn = $('aiq-go');
    if (aiqBtn) aiqBtn.addEventListener('click', genAiQuiz);
    var aiqIn = $('aiq-topic');
    if (aiqIn) aiqIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') genAiQuiz(); });

    /* shared MCQ runner (AI questions — no timer, instant feedback) */
    function renderMcqSet(root, qs, recordId) {
      var i = 0, score = 0;
      function show() {
        var q = qs[i];
        root.innerHTML = '<p class="small muted" style="margin:10px 0 8px">Question ' + (i + 1) + ' of ' + qs.length + '</p>' +
          '<p class="exam-q">' + U.esc(q.q) + '</p>';
        q.options.forEach(function (opt, idx) {
          var b = U.el('button', { 'class': 'exam-opt', type: 'button' });
          b.innerHTML = '<span class="key">' + String.fromCharCode(65 + idx) + '</span><span>' + U.esc(opt) + '</span>';
          b.addEventListener('click', function () { pick(idx, b, q); });
          root.appendChild(b);
        });
        root.appendChild(U.el('div'));
      }
      function pick(idx, btn, q) {
        root.querySelectorAll('.exam-opt').forEach(function (b, j) {
          b.disabled = true;
          if (j === q.answer) b.classList.add('correct');
          else if (j === idx) b.classList.add('wrong');
        });
        var right = idx === q.answer;
        if (right) score++;
        var ex = root.lastChild;
        ex.className = 'exam-explain' + (right ? '' : ' bad');
        ex.innerHTML = '<strong>' + (right ? 'Correct.' : 'Not quite.') + '</strong> ' + U.esc(q.explain || '');
        var next = U.el('button', { 'class': 'btn btn-primary btn-sm', type: 'button', style: 'margin-top:10px' },
          (i + 1 < qs.length ? 'Next question' : 'See score') + ' →');
        ex.appendChild(next);
        next.addEventListener('click', function () { i++; if (i < qs.length) show(); else done(); });
      }
      function done() {
        N.progress.recordQuiz(recordId, score, qs.length);
        N.achievements.evaluate();
        root.innerHTML = '<p class="quiz-score">You scored ' + score + ' out of ' + qs.length + '.</p>' +
          '<p class="small muted">+' + (score * 4) + ' XP. Generate another set on the same topic to beat yourself, or switch topics to widen coverage.</p>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="aiq-retry">Try again</button>';
        root.querySelector('#aiq-retry').addEventListener('click', genAiQuiz);
      }
      show();
    }

    /* ================= history ================= */
    function renderHistory() {
      var box = $('exam-history');
      if (!box) return;
      var d = N.progress.get();
      var exams = (d.examHistory || []).slice().reverse();
      if (!exams.length) {
        box.innerHTML = '<p class="small muted" style="margin:6px 0 0">No exams yet. Take your first one above — 10 questions, 10 minutes, honest analysis.</p>';
        return;
      }
      var rows = exams.slice(0, 20).map(function (e) {
        var pct = e.total ? Math.round(100 * e.score / e.total) : 0;
        var color = pct >= 75 ? '#1E9E7B' : pct >= 50 ? '#C77C00' : '#D63A3A';
        return '<div class="exam-result-chapter"><span class="lbl">' + new Date(e.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) +
          ' · ' + e.score + '/' + e.total + '</span><span class="bar"><i style="width:' + pct + '%;background:' + color + '"></i></span>' +
          '<span class="pct" style="color:' + color + '">' + pct + '%</span></div>';
      }).join('');
      var avg = exams.reduce(function (n, e) { return n + (e.total ? e.score / e.total : 0); }, 0) / exams.length;
      box.innerHTML = '<p class="small" style="margin:0 0 10px">Average score: <strong>' + Math.round(100 * avg) + '%</strong> across ' + exams.length + ' exam(s).</p>' + rows;
    }

    buildChapterPicker();
    renderHistory();
  });
})(window.NERDLYY = window.NERDLYY || {});
