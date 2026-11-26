/* Nerdlyy CS — Practice page (cs-practice.html): Exam Mode over the 96-question
   hand-written Python bank + attempt history. Mirrors the Physics practice
   flow; records via N.progress.recordExam / csRecordQuiz. */
(function (N) {
  'use strict';
  var U = N.utils;

  var EX = { qs: [], idx: 0, score: 0, perModule: {}, started: 0, seconds: 0, timer: null, modules: [], answered: false };

  document.addEventListener('DOMContentLoaded', function () {
    var QB = N.csQuestionBank, D = N.csData;
    var $ = function (id) { return document.getElementById(id); };
    if (!QB || !D) return;

    var c = $('qb-count');
    if (c) c.textContent = String(QB.count);

    /* ---------- tabs ---------- */
    var tabs = [['tab-exam', 'pane-exam'], ['tab-history', 'pane-history']];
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

    /* ---------- deep link ?chapter=... ---------- */
    var params = new URLSearchParams(location.search);
    var forced = params.get('chapter');
    if (forced && QB.chapters[forced]) {
      try { localStorage.setItem('nerdlyy-cs-exam-picked', JSON.stringify([forced])); } catch (e) { /* ignore */ }
    }

    /* ---------- exam setup ---------- */
    function moduleName(id) {
      var m = D.MODULES.filter(function (x) { return x.id === id; })[0];
      return m ? ('Module ' + m.num + ' · ' + m.name) : id;
    }

    function readPicked() {
      try { return JSON.parse(localStorage.getItem('nerdlyy-cs-exam-picked') || '[]'); } catch (e) { return []; }
    }

    function buildChapterPicker() {
      var box = $('exam-chapters');
      box.innerHTML = '';
      var picked = readPicked();
      D.MODULES.forEach(function (m, i) {
        var n = (QB.chapters[m.id] || []).length;
        if (!n) return;
        var lab = 'cschk-' + m.id;
        var wrap = U.el('label', { 'class': 'exam-opt', style: 'margin:0' });
        wrap.innerHTML = '<input type="checkbox" id="' + lab + '"' + (picked.indexOf(m.id) >= 0 ? ' checked' : '') +
          ' style="margin-top:3px"><span><strong style="font-size:.82rem">' + U.esc(moduleName(m.id)) +
          '</strong><br><small class="muted">' + n + ' questions</small></span>';
        box.appendChild(wrap);
        if (i === 0 && !picked.length) $(lab).checked = true;
        $(lab).addEventListener('change', syncPoolNote);
      });
      syncPoolNote();
    }

    function pickedModules() {
      var out = [];
      document.querySelectorAll('#exam-chapters input[type=checkbox]').forEach(function (cb) {
        if (cb.checked) out.push(cb.id.replace('cschk-', ''));
      });
      return out;
    }

    function syncPoolNote() {
      var picked = pickedModules();
      try { localStorage.setItem('nerdlyy-cs-exam-picked', JSON.stringify(picked)); } catch (e) { /* ignore */ }
      var total = picked.reduce(function (n, m) { return n + (QB.chapters[m] || []).length; }, 0);
      var note = $('exam-pool-note');
      if (note) note.textContent = picked.length
        ? 'Pool: ' + total + ' question(s) across ' + picked.length + ' module(s). Questions and options are shuffled every attempt.'
        : 'Select at least one module.';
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
      var picked = pickedModules();
      if (!picked.length) { U.toast('Select at least one module first.', 'warn'); return; }
      var want = parseInt(($('exam-length') || {}).value || '15', 10);
      EX.seconds = parseInt(($('exam-time') || {}).value || '900', 10);
      var pool = [];
      picked.forEach(function (m) {
        (QB.chapters[m] || []).forEach(function (q, qi) {
          pool.push({ mod: m, q: q, key: m + ':' + qi });
        });
      });
      pool = shuffle(pool).slice(0, Math.min(want, pool.length));
      if (!pool.length) { U.toast('Not enough questions in the selected modules.', 'warn'); return; }
      EX.qs = pool; EX.idx = 0; EX.score = 0; EX.perModule = {}; EX.started = Date.now();
      EX.modules = picked;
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
      EX._lastMod = item.mod;
      var body = $('exam-body');
      $('exam-progress-label').textContent = 'Question ' + (EX.idx + 1) + ' of ' + EX.qs.length + ' · ' + moduleName(item.mod);
      $('exam-progress-bar').style.width = (100 * EX.idx / EX.qs.length) + '%';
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
      var pm = EX.perModule[EX._lastMod] || (EX.perModule[EX._lastMod] = { ok: 0, n: 0 });
      pm.n++; if (right) pm.ok++;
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
      N.progress.recordExam({ chapters: EX.modules, score: EX.score, total: total, seconds: secs });
      N.achievements && N.achievements.evaluate && N.achievements.evaluate();
      var verdict = pct >= 90 ? 'Outstanding — exam ready.' : pct >= 75 ? 'Strong. Polish the weak modules below.' :
        pct >= 50 ? 'A fair attempt — targeted revision will move this fast.' : 'Build the basics from the lessons, then retake.';
      var html = '<h2 style="margin-top:0">' + (timedOut ? 'Time up — ' : 'Exam finished — ') + EX.score + ' / ' + total + ' (' + pct + '%)</h2>' +
        '<p class="small muted">' + verdict + ' Time: ' + Math.floor(secs / 60) + 'm ' + (secs % 60) + 's. +' + (25 + EX.score * 2) + ' XP.</p>';
      var mods = Object.keys(EX.perModule).filter(function (m) { return m; });
      if (mods.length) {
        html += '<h3 style="font-size:.95rem">Module breakdown</h3>';
        mods.forEach(function (m) {
          var pm = EX.perModule[m];
          var p = pm.n ? Math.round(100 * pm.ok / pm.n) : 0;
          var color = p >= 75 ? '#1E9E7B' : p >= 50 ? '#C77C00' : '#D63A3A';
          html += '<div class="exam-result-chapter"><span class="lbl">' + U.esc(moduleName(m)) + '</span>' +
            '<span class="bar"><i style="width:' + p + '%;background:' + color + '"></i></span>' +
            '<span class="pct" style="color:' + color + '">' + p + '%</span></div>';
        });
        var weakest = mods.slice().sort(function (a, b) {
          var pa = EX.perModule[a], pb = EX.perModule[b];
          return (pa.ok / Math.max(1, pa.n)) - (pb.ok / Math.max(1, pb.n));
        })[0];
        var mod = D.MODULES.filter(function (m) { return m.id === weakest; })[0];
        var lessons = D.topicsByModule(weakest);
        if (mod && lessons.length) {
          html += '<div class="note note-info" style="margin-top:14px"><p><strong>Weak module detected:</strong> ' + U.esc(mod.name) +
            '. Revise the lesson <a href="cs-lesson.html?id=' + lessons[0].id + '">' + U.esc(lessons[0].name) + '</a>' +
            ' and its live examples, then retake a short exam on just this module.</p></div>';
        }
      }
      html += '<div class="btn-row" style="margin-top:16px"><button type="button" class="btn btn-primary" id="cs-exam-again">Take another exam</button>' +
        '<a class="btn btn-ghost" href="cs-labs.html">Solve coding challenges</a></div>';
      res.innerHTML = html;
      $('exam-setup').hidden = false;
      $('cs-exam-again').addEventListener('click', function () { res.hidden = true; $('exam-setup').scrollIntoView({ behavior: 'smooth' }); });
      window.scrollTo({ top: res.offsetTop - 90, behavior: 'smooth' });
    }

    $('exam-start').addEventListener('click', startExam);

    /* ---------- history ---------- */
    function renderHistory() {
      var box = $('exam-history');
      var d = N.progress.get();
      var exams = (d.examHistory || []).slice().reverse();
      if (!exams.length) {
        box.innerHTML = '<p class="small muted" style="margin:6px 0 0">No exams yet. Build your first paper above — 15 questions, 15 minutes, honest analysis.</p>';
      } else {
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
      var qbox = $('quiz-history');
      var quizzes = (d.csQuizHistory || []).slice().reverse();
      if (!quizzes.length) {
        qbox.innerHTML = '<p class="small muted" style="margin:6px 0 0">No self-check quizzes yet — every lesson page ends with one, and your scores collect here.</p>';
      } else {
        qbox.innerHTML = quizzes.slice(0, 15).map(function (q) {
          var pct = q.total ? Math.round(100 * q.score / q.total) : 0;
          var color = pct >= 75 ? '#1E9E7B' : pct >= 50 ? '#C77C00' : '#D63A3A';
          return '<div class="exam-result-chapter"><span class="lbl">' + U.esc(String(q.quiz).replace('cs-topic-', 'Lesson: ')) +
            ' · ' + q.score + '/' + q.total + '</span><span class="bar"><i style="width:' + pct + '%;background:' + color + '"></i></span>' +
            '<span class="pct" style="color:' + color + '">' + pct + '%</span></div>';
        }).join('');
      }
    }

    buildChapterPicker();
    renderHistory();
  });
})(window.NERDLYY = window.NERDLYY || {});
