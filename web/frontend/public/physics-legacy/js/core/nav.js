/* Nerdlyy — shared header/footer shell (subject-aware).
   Pages declare: <body data-page="home|curriculum|labs|about|topic|lab|…"
                        data-subject="physics|computer|choose" data-root="">
   data-root is the relative path prefix to the site root ("../" inside topics/ or labs/).
   The nav links, the footer and the progress chip all follow the subject;
   a switch pill (header, top) and a switch banner (footer, bottom) let the
   student jump between Physics ⇄ Computer Science from anywhere. */
(function (N) {
  'use strict';
  var U = N.utils;

  var ICONS = {
    flame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c2.8 3-2.2 4.5 0 8 1.2-1.4 1.8-2.4 2-4 2 2.6 3 4.6 3 6.6A5 5 0 0 1 7 13.6C7 10 10 8 12 3Z"/><path d="M6 21h12"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none"/></svg>',
    github: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2A10 10 0 0 0 8.84 21.5c.5.08.66-.23.66-.5v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.1-1.47-1.1-1.47-.9-.61.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.56-1.11-4.56-4.95 0-1.1.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02a9.58 9.58 0 0 1 5 0c1.91-1.3 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.6 1.03 2.69 0 3.85-2.34 4.7-4.57 4.95.36.31.68.92.68 1.85V21c0 .27.16.59.67.5A10 10 0 0 0 12 2z"/></svg>',
    zap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>',
    swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3 4 7l4 4"/><path d="M4 7h12a4 4 0 0 1 4 4v1"/><path d="m16 21 4-4-4-4"/><path d="M20 17H8a4 4 0 0 1-4-4v-1"/></svg>',
    orbit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none"/><ellipse cx="12" cy="12" rx="10" ry="4.2"/><ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(60 12 12)"/></svg>',
    code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 6-6 6 6 6"/><path d="m16 6 6 6-6 6"/></svg>'
  };

  /* Segmented subject switch: [icon current] ⇄ [icon other]. The current
     side is a static label (active chip), the other side is the button. */
  function subjectSwitchHtml(inCS, page, root) {
    var curIcon = inCS ? ICONS.code : ICONS.orbit;
    var othIcon = inCS ? ICONS.orbit : ICONS.code;
    var curLong = inCS ? 'Computer' : 'Physics';
    var curShort = inCS ? 'CS' : 'Phy';
    var othLong = inCS ? 'Physics' : 'Computer';
    var othShort = inCS ? 'Phy' : 'CS';
    return '<div class="subject-switch" id="subject-switch" role="group" aria-label="Switch subject">' +
      '<span class="ss-opt ss-active" aria-current="true" title="You are here">' + curIcon +
        '<span class="ss-long">' + curLong + '</span><span class="ss-short">' + curShort + '</span></span>' +
      '<span class="ss-arrow" aria-hidden="true">' + ICONS.swap + '</span>' +
      '<button type="button" class="ss-opt" id="subject-switch-go" title="Switch to ' + othLong + '">' + othIcon +
        '<span class="ss-long">' + othLong + '</span><span class="ss-short">' + othShort + '</span></button>' +
    '</div>';
  }

  /* Nav slots per subject. Each entry: [pageId, href, label]. */
  function navLinksFor(subject, root, page) {
    function L(id, href, label) { return navLink(root + href, id, page, label); }
    if (subject === 'computer') {
      return [
        L('cs-home', 'cs-home.html', 'Home'),
        L('cs-curriculum', 'cs-curriculum.html', 'Curriculum'),
        L('cs-labs', 'cs-labs.html', 'Labs'),
        L('cs-playground', 'cs-playground.html', 'Playground'),
        L('cs-practice', 'cs-practice.html', 'Practice'),
        L('arena', 'multiplayer.html', 'Arena'),
        L('about', 'about.html', 'About')
      ].join('');
    }
    if (subject === 'choose') {
      return [
        L('home', 'index.html', 'Home'),
        L('home', 'physics.html', 'Physics'),
        L('cs-home', 'cs-home.html', 'Computer Science'),
        L('about', 'about.html', 'About')
      ].join('');
    }
    return [
      L('home', 'physics.html', 'Home'),
      L('curriculum', 'curriculum.html', 'Curriculum'),
      L('labs', 'labs.html', 'Labs'),
      L('playground', 'playground.html', 'Playground'),
      L('practice', 'practice.html', 'Practice'),
      L('about', 'about.html', 'About')
    ].join('');
  }

  function render() {
    var body = document.body;
    var page = body.getAttribute('data-page') || '';
    var root = body.getAttribute('data-root') || '';
    var sub = ensureSubjectApi();
    var subject = body.getAttribute('data-subject') || sub.current() || 'physics';
    var onChoose = subject === 'choose';
    var inCS = subject === 'computer';

    var header = document.getElementById('site-header');
    if (header && !header.hasChildNodes()) {
      header.className = 'site-header';
      header.innerHTML =
        '<div class="container header-inner">' +
          '<a class="brand" href="' + root + 'index.html" aria-label="Nerdlyy home — choose subject">' +
            '<img src="' + root + 'assets/img/nerdlyy_transparent_logo.png" alt="" width="34" height="34">' +
            '<span class="brand-copy"><span class="brand-name">Nerdlyy</span><span class="brand-sub">' + (onChoose ? 'Choose your subject' : (inCS ? 'Interactive Computer Science' : 'Interactive Physics')) + '</span></span>' +
          '</a>' +
          '<button class="nav-toggle" aria-expanded="false" aria-controls="main-nav" aria-label="Toggle menu">' + U.icon('menu') + ' Menu</button>' +
          '<nav class="main-nav" id="main-nav" aria-label="Main">' +
            navLinksFor(subject, root, page) +
            /* subject switch (segmented control) — top, always visible */
            (onChoose ? '' : subjectSwitchHtml(inCS, page, root)) +
            '<a class="streak-chip" id="nav-streak" href="' + root + (inCS ? 'achievements.html' : 'achievements.html') + '" title="Your study streak and achievements" hidden>' +
              ICONS.flame + '<span><b id="nav-streak-n">0</b> day<span id="nav-streak-s">s</span></span>' +
            '</a>' +
            '<span class="progress-chip" id="nav-progress" title="Your study progress">' +
              U.icon('check') + '<span class="pc-label"></span><span class="bar"><i style="width:0%"></i></span>' +
            '</span>' +
            '<span class="nav-auth" id="nav-auth"></span>' +
          '</nav>' +
        '</div>';

      var toggle = header.querySelector('.nav-toggle');
      var nav = header.querySelector('.main-nav');
      toggle.addEventListener('click', function () {
        var open = nav.classList.toggle('open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      var pill = header.querySelector('#subject-switch-go');
      if (pill) pill.addEventListener('click', function () { sub.switchTo(page); });
    }

    renderAuth();
    if (N.auth) N.auth.onChange(renderAuth);

    var footer = document.getElementById('site-footer');
    if (footer && !footer.hasChildNodes()) {
      footer.className = 'site-footer';
      footer.innerHTML =
        '<div class="container">' +
          '<div class="footer-grid">' +
            '<div style="max-width:340px">' +
              '<h4>Nerdlyy</h4>' +
              '<p class="small" style="margin:0">' + (inCS
                ? 'A free, interactive Computer Science learning platform for Punjab Board / ICS students. Learn Python by writing it, running it, and breaking it — safely, entirely in your browser.'
                : 'A free, interactive Physics learning platform for Punjab Board / ICS students. ' +
                  'Learn by understanding it, experimenting with it, and observing its consequences.') + '</p>' +
              '<div class="social-row">' +
                '<a class="social-btn" href="https://instagram.com/fah33m9xx" target="_blank" rel="noopener" aria-label="Nerdlyy on Instagram (@fah33m9xx)" title="Instagram · @fah33m9xx">' + ICONS.instagram + '</a>' +
                '<a class="social-btn" href="https://github.com/0xf4h33m" target="_blank" rel="noopener" aria-label="Nerdlyy on GitHub (0xf4h33m)" title="GitHub · 0xf4h33m">' + ICONS.github + '</a>' +
              '</div>' +
            '</div>' +
            '<div><h4>Explore</h4><ul>' +
              (inCS
                ? '<li><a href="' + root + 'cs-curriculum.html">ICS Part-1 Curriculum</a></li>' +
                  '<li><a href="' + root + 'cs-labs.html">Challenge labs (200+)</a></li>' +
                  '<li><a href="' + root + 'cs-playground.html">Python Playground &amp; IDE</a></li>' +
                  '<li><a href="' + root + 'multiplayer.html">Arena — multiplayer</a></li>' +
                  '<li><a href="' + root + 'cs-practice.html">Practice &amp; Exam Mode</a></li>'
                : '<li><a href="' + root + 'curriculum.html">Curriculum</a></li>' +
                  '<li><a href="' + root + 'labs.html">Laboratory catalogue</a></li>' +
                  '<li><a href="' + root + 'playground.html">3D Physics Playground</a></li>' +
                  '<li><a href="' + root + 'practice.html">Practice &amp; Exam Mode</a></li>' +
                  '<li><a href="' + root + 'flashcards.html">Flashcards</a></li>' +
                  '<li><a href="' + root + 'formulas.html">Formula Sheet</a></li>') +
            '</ul></div>' +
            '<div><h4>Subjects</h4><ul>' +
              '<li><a href="' + root + 'physics.html">Physics</a></li>' +
              '<li><a href="' + root + 'cs-home.html">Computer Science</a></li>' +
              '<li><a href="' + root + 'index.html">Choose a subject</a></li>' +
            '</ul></div>' +
            '<div><h4>You</h4><ul>' +
              '<li><a href="' + root + 'achievements.html">Streaks &amp; badges</a></li>' +
              '<li><a href="' + root + 'leaderboard.html">Leaderboard</a></li>' +
              '<li><a href="' + root + 'multiplayer.html">Arena multiplayer</a></li>' +
              '<li><a href="' + root + 'profile.html">Your profile</a></li>' +
              '<li><a href="' + root + 'setup-database.html">Database setup</a></li>' +
              (inCS
                ? '<li><a href="' + root + 'cs-labs.html">Jump into a challenge</a></li>'
                : '<li><a href="' + root + 'labs/projectile-motion.html">3D Projectile Motion Lab</a></li>') +
            '</ul></div>' +
          '</div>' +
          /* subject switch banner — bottom, always visible */
          '<div class="subject-switch-bar" id="subject-switch-bar">' +
            '<span class="ssb-copy">' + U.icon(inCS ? 'bolt' : 'orbit') +
              '<span class="ssb-text">You are in <strong>' + (inCS ? 'Computer Science' : 'Physics') + '</strong> — ' +
              (onChoose ? 'pick a subject above.' : 'switch anytime, your progress stays.') + '</span>' +
            '</span>' +
            (onChoose ? '' :
              '<button type="button" class="btn btn-ghost btn-sm ssb-btn" id="footer-subject-switch">' +
                ICONS.swap + ' Switch to ' + (inCS ? 'Physics' : 'Computer Science') + '</button>') +
          '</div>' +
          '<p class="footer-note">All simulations and the Python engine run locally in your browser — nothing is sent to a third-party service. ' +
          'Accounts are optional — sign in to sync your progress across devices; everything works signed-out too. ' +
          'Built with Three.js (MIT) and Pyodide (CPython via WebAssembly, MPL-2.0). ' +
          '<a href="' + root + 'privacy.html">Privacy</a> · <a href="' + root + 'terms.html">Terms</a></p>' +
        '</div>';
      var fbtn = footer.querySelector('#footer-subject-switch');
      if (fbtn) fbtn.addEventListener('click', function () { sub.switchTo(page); });
    }

    updateChip();
    N.progress.onChange(updateChip);
    updateStreakChip();
    if (N.progress) N.progress.onChange(updateStreakChip);
    renderAnnouncement(root);
    ensureAiTeacher();
    ensureV4();
    maybeShowSignInNudge();
  }

  /* ---------- v5 lazy upgrades (search, demo, feedback) ----------
     Same pattern as ensureAiTeacher: inject the module once; each module
     bootstraps itself and degrades silently where it cannot run.
     v5: the PWA/service-worker module was REMOVED by design — Nerdlyy is
     an online platform and must never offer a local/offline install. */
  function ensureV4() {
    var root = document.body.getAttribute('data-root') || '';
    ['search', 'demo', 'feedback'].forEach(function (m) {
      if (N[m]) return;
      var s = document.createElement('script');
      s.src = root + 'js/core/' + m + '.js';
      s.defer = true;
      document.head.appendChild(s);
    });
  }

  /* ---------- first-visit sign-in nudge (v3.8) ----------
     Shown ONCE per browser, only when Supabase auth is configured and the
     visitor is signed out. Entirely optional: × / Continue / Esc dismiss it
     for good (localStorage flag) and the site keeps working signed-out. */
  var NUDGE_KEY = 'nerdlyy-signin-nudge';
  var nudgeShownThisLoad = false;
  function maybeShowSignInNudge() {
    if (nudgeShownThisLoad || !N.auth || !N.auth.isConfigured || !N.auth.isConfigured()) return;
    var page = document.body.getAttribute('data-page') || '';
    if (page === 'auth-callback' || page === 'admin') return;   // never on flow/utility pages
    var dismissed = false;
    try { dismissed = !!localStorage.getItem(NUDGE_KEY); } catch (e) { /* private mode */ }
    if (dismissed) return;
    var s = N.auth.state();
    if (!s.ready) {
      /* session restore is async on a cold visit — re-check when auth settles */
      if (!maybeShowSignInNudge._waiting) {
        maybeShowSignInNudge._waiting = true;
        N.auth.onChange(function () { maybeShowSignInNudge(); });
      }
      return;
    }
    if (s.user) return;                                        // signed-in users never see it
    nudgeShownThisLoad = true;
    setTimeout(function () {
      var s2 = N.auth.state();
      if (s2.user || document.querySelector('.auth-nudge-overlay')) return;
      showSignInNudge();
    }, 1600);
    /* signed-in later on this same visit → nothing to do */
    N.auth.onChange(function (st) {
      if (st.user) {
        var ov = document.querySelector('.auth-nudge-overlay');
        if (ov) ov.remove();
      }
    });
  }

  function showSignInNudge() {
    var root = document.body.getAttribute('data-root') || '';
    var ov = document.createElement('div');
    ov.className = 'auth-nudge-overlay';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', 'Sign in to Nerdlyy — optional');
    ov.innerHTML =
      '<div class="auth-nudge">' +
        '<button type="button" class="auth-nudge-close" aria-label="Close — continue without signing in">×</button>' +
        '<div class="auth-nudge-ava"><img src="' + root + 'assets/avatars/tutor.svg" alt=""></div>' +
        '<h3>Keep your progress forever</h3>' +
        '<p class="auth-nudge-sub">Sign in with Google — it takes 10 seconds and unlocks the full experience.</p>' +
        '<ul class="auth-nudge-list">' +
          '<li><span class="tick">✓</span><span><strong>Progress synced</strong> across every device — phone, laptop, school computer.</span></li>' +
          '<li><span class="tick">✓</span><span><strong>Your name on the leaderboard</strong> as you climb the ranks.</span></li>' +
          '<li><span class="tick">✓</span><span><strong>XP, streaks and badges</strong> are safe even if this browser is cleared.</span></li>' +
          '<li><span class="tick">✓</span><span><strong>Free forever</strong> — one click, no password to remember.</span></li>' +
        '</ul>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-primary" data-nudge="signin">Sign in with Google</button>' +
          '<button type="button" class="btn btn-ghost" data-nudge="later">Continue without signing in</button>' +
        '</div>' +
        '<p class="auth-nudge-note">100% optional — everything works signed-out too. Your progress is already saved on this device.</p>' +
      '</div>';
    document.body.appendChild(ov);
    function dismiss() {
      try { localStorage.setItem(NUDGE_KEY, '1'); } catch (e) { /* private mode */ }
      ov.remove();
      document.removeEventListener('keydown', onKey, true);
    }
    function onKey(e) { if (e.key === 'Escape') { e.stopPropagation(); dismiss(); } }
    ov.querySelector('.auth-nudge-close').addEventListener('click', dismiss);
    ov.querySelector('[data-nudge="later"]').addEventListener('click', dismiss);
    ov.querySelector('[data-nudge="signin"]').addEventListener('click', function () {
      try { localStorage.setItem(NUDGE_KEY, '1'); } catch (e) { /* private mode */ }
      N.auth.signInWithGoogle();
    });
    ov.addEventListener('click', function (e) { if (e.target === ov) dismiss(); });
    document.addEventListener('keydown', onKey, true);
    var primary = ov.querySelector('[data-nudge="signin"]');
    if (primary) primary.focus();
  }

  /* ---------- streak chip ---------- */
  function updateStreakChip() {
    var chip = document.getElementById('nav-streak');
    if (!chip || !N.progress || !N.progress.gamification) return;
    var g = N.progress.gamification();
    chip.hidden = !(g && g.streak && g.streak.current > 0);
    var n = document.getElementById('nav-streak-n');
    var s = document.getElementById('nav-streak-s');
    if (n) n.textContent = g.streak.current;
    if (s) s.textContent = g.streak.current === 1 ? '' : 's';
  }

  /* ---------- announcement banner (admin-controlled, cached, dismissible) ---------- */
  function renderAnnouncement(root) {
    var body = document.body;
    if (!N.siteSettings || body.querySelector('.announce')) return;
    var dismissed = 0;
    try { dismissed = Number(localStorage.getItem('nerdlyy-announce-dismissed') || 0); } catch (e) { /* ignore */ }
    N.siteSettings.announcement().then(function (a) {
      if (!a || !a.title) return;
      if (a.at && dismissed && dismissed >= a.at) return;   // user closed this version already
      var bar = document.createElement('div');
      bar.className = 'announce announce-' + a.level;
      var icon = a.level === 'warn' ? ICONS.flame : ICONS.zap;
      bar.innerHTML =
        '<span class="announce-ic">' + icon + '</span>' +
        '<div class="announce-body"><strong>' + esc(a.title) + '</strong>' +
          (a.body ? '<p>' + esc(a.body) + '</p>' : '') + '</div>' +
        (a.link ? '<a href="' + root + a.link.replace(/^\//, '') + '">' + esc(a.linkLabel || 'Open') + ' →</a>' : '') +
        '<button type="button" class="announce-close" aria-label="Dismiss announcement">×</button>';
      bar.querySelector('.announce-close').addEventListener('click', function () {
        bar.remove();
        try { localStorage.setItem('nerdlyy-announce-dismissed', String(a.at || Date.now())); } catch (e) { /* ignore */ }
      });
      body.insertBefore(bar, body.firstChild);
    });
  }

  /* ---------- AI teacher on every page ----------
     Topic/lab pages already bundle js/core/ai-teacher.js; every other page
     gets the same floating tutor injected here so the chat follows the
     student everywhere. */
  function ensureAiTeacher() {
    if (window.NERDLYY.aiTeacher || document.getElementById('ai-panel')) return;
    var root = document.body.getAttribute('data-root') || '';
    var s = document.createElement('script');
    s.src = root + 'js/core/ai-teacher.js';
    s.defer = true;
    document.head.appendChild(s);
  }

  function navLink(href, id, current, label) {
    return '<a href="' + href + '"' + (current === id ? ' class="active" aria-current="page"' : '') + '>' + label + '</a>';
  }

  /* ---------- auth area (rendered from N.auth state — never from localStorage) ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function renderAuth() {
    var slot = document.getElementById('nav-auth');
    if (!slot) return;
    var A = window.NERDLYY.auth;
    if (!A) return;
    var s = A.state();

    if (!s.ready) {
      slot.innerHTML = '<span class="nav-auth-loading" aria-hidden="true"></span>';
      return;
    }
    if (!s.configured) return; // offline deployment: no auth UI at all

    if (!s.user) {
      slot.innerHTML =
        '<button type="button" class="btn btn-primary btn-sm" data-auth="signin"' + (s.busy ? ' disabled' : '') + '>' +
          (s.busy ? 'Signing in…' : 'Sign in') +
        '</button>';
      var btn = slot.querySelector('[data-auth="signin"]');
      btn.addEventListener('click', function () { A.signInWithGoogle(); });
      return;
    }

    var p = s.profile || {};
    var name = p.display_name || (s.user.email || 'Student').split('@')[0];
    var first = String(name).split(' ')[0];
    var avatar = p.avatar_url
      ? '<img class="nav-avatar" src="' + esc(p.avatar_url) + '" alt="" width="28" height="28" referrerpolicy="no-referrer" crossorigin="anonymous" data-fallback-letter="' + esc(first.charAt(0).toUpperCase()) + '">'
      : '<span class="nav-avatar nav-avatar-fallback" aria-hidden="true">' + esc(first.charAt(0).toUpperCase()) + '</span>';
    var root = document.body.getAttribute('data-root') || '';

    slot.innerHTML =
      '<div class="user-menu">' +
        '<button type="button" class="user-menu-btn" aria-haspopup="true" aria-expanded="false">' +
          avatar + '<span class="user-menu-name">' + esc(first) + '</span>' +
        '</button>' +
        '<div class="user-menu-panel" hidden>' +
          '<a href="' + root + 'profile.html">Your profile</a>' +
          '<a href="' + root + 'achievements.html">Achievements</a>' +
          '<a href="' + root + 'leaderboard.html">Leaderboard</a>' +
          (s.isAdmin ? '<a href="' + root + 'admin.html">Admin dashboard</a>' : '') +
          '<button type="button" data-auth="signout"' + (s.busy ? ' disabled' : '') + '>Sign out</button>' +
        '</div>' +
      '</div>';

    var menuBtn = slot.querySelector('.user-menu-btn');
    var panel = slot.querySelector('.user-menu-panel');
    /* If the Google-hosted photo fails to load (expired URL, offline), swap
       in the initial-letter fallback instead of a broken image. */
    var avImg = slot.querySelector('img.nav-avatar');
    if (avImg) avImg.addEventListener('error', function () {
      var fb = document.createElement('span');
      fb.className = 'nav-avatar nav-avatar-fallback';
      fb.setAttribute('aria-hidden', 'true');
      fb.textContent = avImg.getAttribute('data-fallback-letter') || '·';
      avImg.replaceWith(fb);
    });
    function closeMenu() { panel.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); }
    menuBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = panel.hidden;
      panel.hidden = !open;
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('click', function (e) {
      if (!slot.contains(e.target)) closeMenu();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panel.hidden) { closeMenu(); menuBtn.focus(); }
    });
    slot.querySelector('[data-auth="signout"]').addEventListener('click', function () {
      A.signOut();
    });
  }

  /* Some legacy/shared pages predate js/core/subject.js (notably About and
     a few utility pages). Keep the subject switch functional on every page. */
  function ensureSubjectApi() {
    if (N.subject && typeof N.subject.switchTo === 'function') return N.subject;
    var KEY = 'nerdlyy-subject';
    var HOMES = { physics: 'physics.html', computer: 'cs-home.html' };
    var MIRROR = {
      physics: { home: 'cs-home.html', curriculum: 'cs-curriculum.html', labs: 'cs-labs.html', playground: 'cs-playground.html', practice: 'cs-practice.html', about: 'about.html', achievements: 'achievements.html', profile: 'profile.html', admin: 'admin.html' },
      computer: { home: 'physics.html', curriculum: 'curriculum.html', labs: 'labs.html', playground: 'playground.html', practice: 'practice.html', about: 'about.html', achievements: 'achievements.html', profile: 'profile.html', admin: 'admin.html' }
    };
    function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
    function declared() { return document.body && document.body.getAttribute('data-subject') || null; }
    function current() {
      var d = declared();
      if (d === 'physics' || d === 'computer' || d === 'choose') {
        if (d !== 'choose') try { localStorage.setItem(KEY, d); } catch (e) { /* private mode */ }
        return d;
      }
      return stored() === 'computer' ? 'computer' : 'physics';
    }
    function other(s) { return (s || current()) === 'computer' ? 'physics' : 'computer'; }
    function home(s) { return HOMES[s] || 'index.html'; }
    function switchTarget(page) {
      var s = declared() === 'choose' ? 'choose' : (declared() || current());
      return s === 'choose' || !page ? home(other(s)) : ((MIRROR[s] || {})[page] || home(other(s)));
    }
    function switchTo(page) {
      var next = other(declared() === 'choose' ? current() : (declared() || current()));
      var target = switchTarget(page);
      try { localStorage.setItem(KEY, next); } catch (e) { /* private mode */ }
      if (target) window.location.href = target;
    }
    N.subject = { current: current, declared: declared, other: other, home: home, switchTo: switchTo, switchTarget: switchTarget, MIRROR: MIRROR, HOMES: HOMES };
    return N.subject;
  }

  /* ---------- progress chip (subject-aware) ---------- */
  function updateChip() {
    var chip = document.getElementById('nav-progress');
    if (!chip || !N.progress || !N.progress.summary) return;   /* pages without progress.js stay clean */
    var inCS = ((document.body.getAttribute('data-subject') || ensureSubjectApi().current()) === 'computer');
    var pct, label;
    if (inCS && N.csChallenges && N.csChallenges.count) {
      var solved = Object.keys(N.progress.get().csChallenges || {}).filter(function (id) {
        return (N.progress.get().csChallenges[id] || {}).solved;
      }).length;
      var total = N.csChallenges.count;
      label = solved + '/' + total + ' challenges';
      pct = total ? Math.round(100 * solved / total) : 0;
    } else {
      var s = N.progress.summary({ topics: 11, labs: 8 });
      label = s.labsDone + '/' + s.labsTotal + ' labs · ' + s.topicsRead + '/' + s.topicsTotal + ' lessons';
      pct = s.labsTotal ? Math.round(100 * s.labsDone / s.labsTotal) : 0;
    }
    chip.querySelector('.pc-label').textContent = label;
    chip.querySelector('.bar i').style.width = pct + '%';
  }

  document.addEventListener('DOMContentLoaded', render);
})(window.NERDLYY = window.NERDLYY || {});
