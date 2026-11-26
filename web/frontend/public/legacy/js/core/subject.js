/* Nerdlyy — subject context (Physics ⇄ Computer Science).
   The site hosts two subjects that share one design system, one account
   system and one progress store. A page declares its subject via
   <body data-subject="physics|computer|choose">; the chooser records the
   student's pick in localStorage so future visits land on the right home.
   Every page carries switch controls (header pill + footer banner) that
   jump to the equivalent page of the other subject. */
(function (N) {
  'use strict';
  var KEY = 'nerdlyy-subject';

  var HOMES = { physics: 'physics.html', computer: 'cs-home.html' };

  /* Slot equivalence: the same nav slot maps to the other subject's page.
     Deep pages (topics, labs, challenges) map to the other subject's home. */
  var MIRROR = {
    physics: {
      home: 'cs-home.html',
      curriculum: 'cs-curriculum.html',
      labs: 'cs-labs.html',
      playground: 'cs-playground.html',
      practice: 'cs-practice.html',
      about: 'about.html', achievements: 'achievements.html', profile: 'profile.html', admin: 'admin.html'
    },
    computer: {
      home: 'physics.html',
      curriculum: 'curriculum.html',
      labs: 'labs.html',
      playground: 'playground.html',
      practice: 'practice.html',
      about: 'about.html', achievements: 'achievements.html', profile: 'profile.html', admin: 'admin.html'
    }
  };

  var NAMES = { physics: 'Physics', computer: 'Computer Science' };

  function stored() {
    try { return localStorage.getItem(KEY) || null; } catch (e) { return null; }
  }

  function current() {
    var s = document.body ? document.body.getAttribute('data-subject') : null;
    if (s === 'physics' || s === 'computer') {
      /* deep links into either subject update the remembered choice */
      if (stored() !== s) { try { localStorage.setItem(KEY, s); } catch (e) { /* ignore */ } }
      return s;
    }
    return stored() === 'computer' ? 'computer' : 'physics';
  }

  function declared() {
    var s = document.body ? document.body.getAttribute('data-subject') : null;
    return s || null;
  }

  function other(s) { return (s || current()) === 'physics' ? 'computer' : 'physics'; }

  function name(s) { return NAMES[s || current()] || 'Physics'; }

  function home(s) { return HOMES[s || current()] || 'index.html'; }

  /* Where should "switch subject" land for the current page? */
  function switchTarget(page) {
    var s = declared() || current();
    if (s === 'choose' || !page) return home(other());
    var m = MIRROR[s] || {};
    return m[page] || home(other());
  }

  function switchTo(page) {
    var target = switchTarget(page);
    try { localStorage.setItem(KEY, other()); } catch (e) { /* ignore */ }
    if (target) location.href = target;
  }

  N.subject = {
    current: current,
    declared: declared,
    other: other,
    name: name,
    home: home,
    switchTo: switchTo,
    switchTarget: switchTarget,
    MIRROR: MIRROR,
    HOMES: HOMES
  };
})(window.NERDLYY = window.NERDLYY || {});
