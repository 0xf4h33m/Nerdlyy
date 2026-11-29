/* Nerdlyy — achievement definitions + evaluation.
   Badges unlock from the local progress document (and cloud-synced fields
   when signed in). evaluate() is called on the achievements page and after
   notable actions; unlocking shows a toast + XP-style celebration. */
(function (N) {
  'use strict';

  function svg(p) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  /* id, name, description, icon, test(progressDoc, data) → boolean */
  var DEFS = [
    { id: 'first-lesson', name: 'First Steps', desc: 'Study your first lesson.', icon: svg('<path d="M4 19V6a2 2 0 0 1 2-2h13v14H6a2 2 0 0 0-2 2zm0 0a2 2 0 0 0 2 2h13"/>'), test: function (d) { return Object.keys(d.topicsRead).length >= 1; } },
    { id: 'five-lessons', name: 'Bookworm', desc: 'Study 5 different lessons.', icon: svg('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>'), test: function (d) { return Object.keys(d.topicsRead).length >= 5; } },
    { id: 'twelve-lessons', name: 'Chapter Climber', desc: 'Study 12 different lessons.', icon: svg('<path d="M12 6.5C10.5 5 8.5 4.5 6 4.5c-1.5 0-2.7.3-3.5.6v13c.8-.3 2-.6 3.5-.6 2.5 0 4.5.5 6 2 1.5-1.5 3.5-2 6-2 1.5 0 2.7.3 3.5.6v-13c-.8-.3-2-.6-3.5-.6-2.5 0-4.5.5-6 2zm0 0v13"/>'), test: function (d) { return Object.keys(d.topicsRead).length >= 12; } },
    { id: 'first-lab', name: 'Hands On', desc: 'Complete your first experiment.', icon: svg('<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6A2 2 0 0 0 19 18l-5-9V3M8 16h8"/>'), test: function (d) { return Object.keys(d.labsCompleted).length >= 1; } },
    { id: 'five-labs', name: 'Lab Regular', desc: 'Complete 5 experiments.', icon: svg('<path d="M14 6v6l4 6a2 2 0 0 1-1.7 3H7.7A2 2 0 0 1 6 18l4-6V6M9 6h6M7 3h10"/>'), test: function (d) { return Object.keys(d.labsCompleted).length >= 5; } },
    { id: 'ten-labs', name: 'Lab Veteran', desc: 'Complete 10 experiments.', icon: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>'), test: function (d) { return Object.keys(d.labsCompleted).length >= 10; } },
    { id: 'three-d-explorer', name: '3D Explorer', desc: 'Complete 2 fully-3D labs.', icon: svg('<path d="M12 2 3 7v10l9 5 9-5V7l-9-5zM3 7l9 5 9-5M12 12v10"/>'), test: function (d, data) { var n = Object.keys(d.labsCompleted).filter(function (id) { return data && data.LABS[id] && data.LABS[id].flagship; }).length; return n >= 2; } },
    { id: 'perfect-quiz', name: 'Flawless', desc: 'Score 100% on any quiz.', icon: svg('<circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 5-5.5"/>'), test: function (d) { return (d.quizHistory || []).some(function (q) { return q.total > 0 && q.score === q.total; }); } },
    { id: 'quiz-20', name: 'Quiz Grinder', desc: 'Answer 20 quiz questions.', icon: svg('<path d="M9.5 9a2.7 2.7 0 1 1 4.7 1.8c-1.1 1.1-2.2 1.3-2.2 3.2M12 18h.01"/><circle cx="12" cy="12" r="9"/>'), test: function (d) { return (d.quizHistory || []).reduce(function (n, q) { return n + q.total; }, 0) >= 20; } },
    { id: 'streak-3', name: 'Warming Up', desc: 'Keep a 3-day study streak.', icon: svg('<path d="M12 3c2.8 3-2.2 4.5 0 8 1.2-1.4 1.8-2.4 2-4 2 2.6 3 4.6 3 6.6A5 5 0 0 1 7 13.6C7 10 10 8 12 3Z"/>'), test: function (d) { return (d.streak && d.streak.best) >= 3; } },
    { id: 'streak-7', name: 'On Fire', desc: 'Keep a 7-day study streak.', icon: svg('<path d="M12 2c3 4-2.5 5.5 0 9.5 1.4-1.7 2-2.8 2.3-4.6 2.3 3 3.2 5.3 3.2 7.6A5.5 5.5 0 0 1 6.5 14c0-4 3.3-8.5 5.5-12Z"/>'), test: function (d) { return (d.streak && d.streak.best) >= 7; } },
    { id: 'streak-14', name: 'Unstoppable', desc: 'Keep a 14-day study streak.', icon: svg('<path d="M12 2c3 4-2.5 5.5 0 9.5 1.4-1.7 2-2.8 2.3-4.6 2.3 3 3.2 5.3 3.2 7.6A5.5 5.5 0 0 1 6.5 14c0-4 3.3-8.5 5.5-12Z"/><path d="M4 21h16"/>'), test: function (d) { return (d.streak && d.streak.best) >= 14; } },
    { id: 'exam-ace', name: 'Exam Ace', desc: 'Score 90% or more in Exam Mode.', icon: svg('<path d="M12 15a7 7 0 1 0 0-14 7 7 0 0 0 0 14zm-4.5 3L6 22l6-3 6 3-1.5-4"/>'), test: function (d) { return (d.examHistory || []).some(function (e) { return e.total > 0 && e.score / e.total >= 0.9; }); } },
    { id: 'exam-5', name: 'Test Ready', desc: 'Finish 5 practice exams.', icon: svg('<path d="M8 4h8M9 2h6v4H9zM6 5H4v16h16V5h-2M8 11h8M8 15h5"/>'), test: function (d) { return (d.examHistory || []).length >= 5; } },
    { id: 'card-shark', name: 'Card Shark', desc: 'Review 25 flashcards.', icon: svg('<rect x="3" y="6" width="13" height="14" rx="2"/><path d="M8 3h11a2 2 0 0 1 2 2v11"/>'), test: function (d) { return Object.keys(d.flashcards || {}).reduce(function (n, k) { return n + (d.flashcards[k].reps || 0); }, 0) >= 25; } },
    { id: 'predictor', name: 'Hypothesis Tester', desc: 'Record 5 lab predictions.', icon: svg('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5M8 10.5h5M10.5 8v5"/>'), test: function (d) { return Object.keys(d.predictions || {}).reduce(function (n, k) { return n + (d.predictions[k] || []).length; }, 0) >= 5; } },
    { id: 'tinkerer', name: 'Playground Tinkerer', desc: 'Save a scene in the 3D Playground.', icon: svg('<path d="M14.7 6.3a4.5 4.5 0 0 0-6 6L3 18v3h3l5.7-5.7a4.5 4.5 0 0 0 6-6L14 13l-3-3 3.7-3.7z"/>'), test: function (d) { return (d.events && d.events['playground-save']) >= 1; } },
    { id: 'ai-student', name: 'AI Study Partner', desc: 'Ask the AI teacher 5 questions.', icon: svg('<path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M6 6l2 2m8 8 2 2m0-12-2 2m-8 8-2 2"/><circle cx="12" cy="12" r="5"/>'), test: function (d) { return (d.events && d.events['ai-ask']) >= 5; } },
    { id: 'xp-500', name: 'Rising Star', desc: 'Earn 500 XP.', icon: svg('<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>'), test: function (d) { return (d.xp || 0) >= 500; } },
    { id: 'xp-1500', name: 'Supernova', desc: 'Earn 1500 XP.', icon: svg('<path d="M12 3l2.1 5.4L20 9l-4.5 3.6L17 19l-5-3.2L7 19l1.5-6.4L4 9l5.9-.6L12 3z"/>'), test: function (d) { return (d.xp || 0) >= 1500; } }
  ];

  function evaluate() {
    var d = N.progress.get();
    var data = N.data || null;
    var newly = [];
    DEFS.forEach(function (def) {
      var ok = false;
      try { ok = !!def.test(d, data); } catch (e) { ok = false; }
      if (ok) {
        var isNew = N.progress.award(def.id);
        if (isNew) newly.push(def);
      }
    });
    if (newly.length) {
      newly.forEach(function (def) {
        N.utils.toast('Badge unlocked — ' + def.name + '!', 'ok');
      });
      N.progress.recordEvent('award-' + newly[0].id);
    }
    return newly;
  }

  N.achievements = {
    defs: DEFS,
    evaluate: evaluate,
    get: function (id) { return DEFS.filter(function (d) { return d.id === id; })[0] || null; }
  };
})(window.NERDLYY = window.NERDLYY || {});
