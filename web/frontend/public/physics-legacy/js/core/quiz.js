/* Nerdlyy — quiz engine.
   Renders one question at a time with instant feedback and explanations.
   Records best score via N.progress. Pure DOM, no dependencies. */
(function (N) {
  'use strict';
  var U = N.utils;

  /**
   * render(container, opts)
   *  opts = { labId, title, questions: [{q, options:[...], answer: idx, explain}], onPass }
   */
  function render(container, opts) {
    var qs = opts.questions || [];
    var i = 0, score = 0, answered = false;
    container.innerHTML = '';

    var head = U.el('div', null,
      '<h3 style="display:flex;align-items:center;gap:9px">' + U.icon('ask') + U.esc(opts.title || 'Check your understanding') + '</h3>' +
      '<p class="small muted" style="margin:4px 0 0">Answer each question, then read the explanation. Your best score is saved locally.</p>');
    container.appendChild(head);

    var stage = U.el('div');
    container.appendChild(stage);

    var prev = N.progress.getQuiz(opts.labId);
    if (prev) {
      container.appendChild(U.el('p', { 'class': 'tiny muted' },
        'Previous best: ' + prev.score + ' / ' + prev.total));
    }

    function showQ() {
      answered = false;
      var q = qs[i];
      stage.innerHTML = '';
      stage.appendChild(U.el('p', { 'class': 'quiz-meta' }, 'Question ' + (i + 1) + ' of ' + qs.length + ' · Score ' + score));
      stage.appendChild(U.el('p', { 'class': 'quiz-q' }, q.q));

      q.options.forEach(function (opt, idx) {
        var b = U.el('button', {
          'class': 'quiz-opt', type: 'button',
          onclick: function () { pick(idx, b); }
        }, '<span class="key">' + String.fromCharCode(65 + idx) + '</span><span>' + opt + '</span>');
        stage.appendChild(b);
      });
      var ex = U.el('div');
      stage.appendChild(ex);
    }

    function pick(idx, btn) {
      if (answered) return;
      answered = true;
      var q = qs[i];
      var right = idx === q.answer;
      if (right) score++;
      // Keep the visible score chip in sync with the answer just graded.
      // showQ() used to update it only after Next was clicked.
      var meta = stage.querySelector('.quiz-meta');
      if (meta) meta.textContent = 'Question ' + (i + 1) + ' of ' + qs.length + ' · Score ' + score;
      U.$$('.quiz-opt', stage).forEach(function (b, j) {
        b.disabled = true;
        if (j === q.answer) b.classList.add('correct');
        else if (j === idx) b.classList.add('wrong');
      });
      var ex = stage.lastChild;
      ex.className = 'quiz-explain ' + (right ? 'good' : 'bad');
      ex.innerHTML = '<strong>' + (right ? 'Correct.' : 'Not quite.') + '</strong> ' + q.explain;

      var next = U.el('button', {
        'class': 'btn btn-ghost btn-sm', type: 'button',
        onclick: function () { i++; if (i < qs.length) showQ(); else finish(); }
      }, (i + 1 < qs.length ? 'Next question ' : 'See score ') + U.icon('arrow'));
      ex.appendChild(U.el('div', { style: 'margin-top:10px' })).appendChild(next);
      ex.querySelector('.btn .ic').style.marginLeft = '4px';
    }

    function finish() {
      stage.innerHTML = '';
      N.progress.recordQuiz(opts.labId, score, qs.length);
      var pass = score >= Math.ceil(qs.length * 0.6);
      stage.appendChild(U.el('p', { 'class': 'quiz-score' },
        'You scored ' + score + ' out of ' + qs.length + '.'));
      stage.appendChild(U.el('p', { 'class': 'small muted' },
        pass
          ? 'Well done — the core ideas are in place. Review the explanations for anything you missed.'
          : 'Review the lesson above and the explanations, then try again — understanding why an answer is wrong is where learning happens.'));
      var again = U.el('button', { 'class': 'btn btn-ghost btn-sm', type: 'button', onclick: function () { i = 0; score = 0; showQ(); } },
        'Retry quiz ' + U.icon('reset'));
      stage.appendChild(U.el('div', null)).appendChild(again);
      if (opts.onPass && pass) opts.onPass(score, qs.length);
    }

    if (qs.length) showQ();
    else stage.textContent = 'No questions available yet for this lab.';
  }

  N.quiz = { render: render };
})(window.NERDLYY = window.NERDLYY || {});
