/* Nerdlyy — feedback widget (v5).
   ─────────────────────────────────────────────────────────────────────────
   A small floating Feedback button (bottom-right, above the AI launcher) opens a
   one-field report: Bug / Idea / Other + the message. Signed-in students
   get their account attached (so the admin can reply); signed-out visitors
   may leave an optional email.

   Delivery (v5 — reports MUST reach the owner's inbox):
     1. Cloud inbox   — a row in the Supabase `feedback` table (the Admin
        page reads it) when Supabase is configured.
     2. Email         — the same report is POSTed to the owner's inbox at
        fah33m9xx@gmail.com through FormSubmit's AJAX endpoint (no API key,
        CORS-enabled, made for static sites). The very first submission asks
        the owner to confirm the address once — after that every report
        lands in the Gmail inbox directly.
     3. Never lost    — if BOTH fail, the report is copied to the clipboard
        and a pre-filled mailto: draft to fah33m9xx@gmail.com is opened. */
(function (N) {
  'use strict';
  if (typeof document === 'undefined') return;   /* node tests */
  if (window.__nerdlyyFeedbackLoaded) return;
  window.__nerdlyyFeedbackLoaded = true;

  var OWNER_EMAIL = 'fah33m9xx@gmail.com';
  var EMAIL_ENDPOINT = 'https://formsubmit.co/ajax/' + OWNER_EMAIL;
  var EMAIL_TIMEOUT_MS = 9000;

  var KINDS = [
    { id: 'bug', label: 'Bug', hint: 'Something is broken or wrong' },
    { id: 'idea', label: 'Idea', hint: 'A feature you wish existed' },
    { id: 'other', label: 'Other', hint: 'Anything else' }
  ];

  function configured() {
    try { return !!(N.auth && N.auth.isConfigured && N.auth.isConfigured()); } catch (e) { return false; }
  }
  function currentUser() {
    try {
      var s = N.auth && N.auth.state && N.auth.state();
      return (s && s.ready && s.user) ? s.user : null;
    } catch (e) { return null; }
  }
  function client() {
    try { return (N.auth && N.auth._client && N.auth._client()) || null; } catch (e) { return null; }
  }

  /* ---------- submit ---------- */

  function validate(kind, message, email) {
    if (!KINDS.some(function (k) { return k.id === kind; })) return 'Pick a report type first.';
    if (!message || message.trim().length < 10) return 'Tell us a little more — at least 10 characters.';
    if (message.length > 4000) return 'That is a long report — 4000 characters max (shorter is read faster too).';
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'That email does not look right — or leave it empty.';
    return null;
  }

  function reportText(kind, message, email) {
    var u = currentUser();
    return '[Nerdlyy ' + kind + '] ' + message.trim() + '\n\n' +
      'page: ' + location.pathname + location.hash +
      (email ? '\nreply-to: ' + email : '') +
      (u ? '\naccount: ' + (u.email || u.id || 'signed-in') : '') +
      '\nurl: ' + location.href + '\nsent: ' + new Date().toISOString();
  }

  /* clipboard + mailto fallback — the report must NEVER dead-end with an
     error, whatever happens to the cloud and the email service. */
  function offlineDeliver(kind, message, email) {
    var text = reportText(kind, message, email);
    var copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text); copied = true;
      } else {
        var ta = document.createElement('textarea');
        ta.value = text; document.body.appendChild(ta); ta.select();
        copied = document.execCommand('copy'); ta.remove();
      }
    } catch (e) { copied = false; }
    var subject = encodeURIComponent('Nerdlyy ' + kind + ' report');
    var mail = 'mailto:' + OWNER_EMAIL + '?subject=' + subject + '&body=' + encodeURIComponent(text.slice(0, 1800));
    try { window.open(mail, '_blank'); } catch (e) { /* popup blocked — the clipboard copy still holds the report */ }
    return Promise.resolve({ delivered: 'mailto', copied: copied, fellBack: true });
  }

  /* Direct email delivery (v5). FormSubmit's AJAX endpoint needs no API
     key and supports CORS; the first ever submission makes FormSubmit send
     the owner a one-time activation link. A hung or failing service is
     abandoned after EMAIL_TIMEOUT_MS and the report still lands via the
     cloud row / mailto fallback — sending feedback must never hang the UI. */
  function emailDeliver(kind, message, email) {
    if (typeof fetch !== 'function') return Promise.resolve({ delivered: false });
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { try { controller.abort(); } catch (e) { /* ignore */ } }, EMAIL_TIMEOUT_MS) : null;
    var u = currentUser();
    var payload = {
      _subject: ('Nerdlyy ' + kind + ' report').slice(0, 120),
      _template: 'table',
      _captcha: 'false',
      kind: kind,
      message: String(message || '').trim().slice(0, 3500),
      page: String(location.pathname + location.hash).slice(0, 200),
      url: String(location.href).slice(0, 300),
      'reply-to': (email || (u && u.email) || 'anonymous').slice(0, 120),
      sentAt: new Date().toISOString()
    };
    return fetch(EMAIL_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller ? controller.signal : undefined
    }).then(function (r) {
      if (timer) clearTimeout(timer);
      if (!r.ok) return { delivered: false, status: r.status };
      return r.json().catch(function () { return null; }).then(function (d) {
        /* FormSubmit answers {success:"true"} after activation; before the
           one-time owner confirmation it answers with an activation message. */
        var ok = !!(d && (d.success === 'true' || d.success === true));
        return { delivered: ok, needsActivation: !ok && !!(d && /activat/i.test(String(d.message || d.error || ''))) };
      });
    }).catch(function () {
      if (timer) clearTimeout(timer);
      return { delivered: false };
    });
  }

  function submit(kind, message, email) {
    var invalid = validate(kind, message, email);
    if (invalid) return Promise.reject(new Error(invalid));
    var c = client(), u = currentUser();

    /* 1) cloud inbox (best effort) */
    var cloud = c
      ? (function () {
          var row = {
            kind: kind,
            message: message.trim().slice(0, 4000),
            page: location.pathname.slice(-120),
            email: (email || '').trim().slice(0, 120)
          };
          if (u) row.user_id = u.id;
          return c.from('feedback').insert(row).then(function (res) {
            if (res && res.error) {
              /* v5.7: self-contained classifier — classroom.js is gone, so
                 feedback no longer leans on it to spot a missing/unreachable
                 cloud (schema cache, PGRST205, 42P01, RLS, network). */
              var cloudUnavailable = /row-level security|permission|failed to fetch|network|offline|schema cache|pgrst205|42p01|does not exist/i.test(String((res.error && res.error.message) || ''));
              return { delivered: false, unavailable: cloudUnavailable };
            }
            return { delivered: true };
          }).catch(function () { return { delivered: false, unavailable: true }; });
        })()
      : Promise.resolve({ delivered: false, unavailable: true });

    /* 2) direct email to the owner's inbox (best effort, in parallel) */
    var mail = emailDeliver(kind, message, email);

    return Promise.all([cloud, mail]).then(function (results) {
      var cl = results[0], em = results[1];
      if (cl.delivered || em.delivered) {
        return { delivered: cl.delivered ? 'cloud' : 'email', emailed: em.delivered, fellBack: false };
      }
      /* 3) both channels failed → clipboard + mailto draft, never lost */
      return offlineDeliver(kind, message, email);
    });
  }

  /* ---------- UI ---------- */

  function buildLauncher() {
    if (document.getElementById('fb-launcher')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'fb-launcher';
    b.id = 'fb-launcher';
    b.setAttribute('aria-haspopup', 'dialog');
    b.setAttribute('aria-label', 'Send feedback about Nerdlyy');
    b.title = 'Report a problem or share an idea';
    b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>';
    b.addEventListener('click', openModal);
    document.body.appendChild(b);
  }

  function openModal() {
    if (document.querySelector('.fb-overlay')) return;
    var u = currentUser();
    var ov = document.createElement('div');
    ov.className = 'fb-overlay';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', 'Send feedback about Nerdlyy');
    ov.innerHTML =
      '<div class="fb-modal">' +
        '<h3>Help make Nerdlyy better</h3>' +
        '<p class="fb-sub">Broken lab? Wrong answer? An idea? Tell us — every report is read.</p>' +
        '<div class="fb-kinds" role="radiogroup" aria-label="Report type">' +
          KINDS.map(function (k, i) {
            return '<button type="button" class="fb-kind' + (i === 0 ? ' on' : '') + '" data-kind="' + k.id + '" title="' + k.hint + '">' + k.label + '</button>';
          }).join('') +
        '</div>' +
        '<textarea id="fb-message" maxlength="4000" placeholder="What happened, or what would you love to see? (min 10 characters)" aria-label="Your feedback"></textarea>' +
        (u ? '' : '<input id="fb-email" class="fb-email" type="email" placeholder="Your email (optional — only if you want a reply)" aria-label="Email for a reply">') +
        '<p class="fb-note">' + (u
          ? 'Sent with your account so the team can follow up on your progress page — and by email to the site owner.'
          : 'Sent to the site owner\u2019s inbox' + (configured() ? ' and the admin dashboard' : '') +
            ' — add an email above only if you want a reply.') + '</p>' +
        '<div class="fb-actions">' +
          '<button type="button" class="btn btn-ghost btn-sm" data-fb="cancel">Cancel</button>' +
          '<button type="button" class="btn btn-primary btn-sm" data-fb="send">Send report</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(ov);

    var kind = 'bug';
    ov.querySelectorAll('.fb-kind').forEach(function (chip) {
      chip.addEventListener('click', function () {
        ov.querySelectorAll('.fb-kind').forEach(function (c2) { c2.classList.remove('on'); });
        chip.classList.add('on');
        kind = chip.getAttribute('data-kind');
      });
    });
    function close() { ov.remove(); document.removeEventListener('keydown', onKey, true); }
    function onKey(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } }
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); });
    ov.querySelector('[data-fb="cancel"]').addEventListener('click', close);
    document.addEventListener('keydown', onKey, true);
    ov.querySelector('[data-fb="send"]').addEventListener('click', function () {
      var btn = ov.querySelector('[data-fb="send"]');
      var msg = ov.querySelector('#fb-message').value;
      var emailEl = ov.querySelector('#fb-email');
      var email = emailEl ? emailEl.value : '';
      btn.disabled = true;
      btn.textContent = 'Sending…';
      submit(kind, msg, email).then(function (r) {
        close();
        if (N.utils && N.utils.toast) {
          var msg2;
          if (r.delivered === 'cloud') {
            msg2 = r.emailed ? 'Report sent — it is in the owner\u2019s inbox and the admin dashboard. Thank you!'
                             : 'Report sent — thank you! It appears in the admin dashboard.';
          } else if (r.delivered === 'email') {
            msg2 = 'Report sent straight to the owner\u2019s inbox (' + OWNER_EMAIL + ') — thank you!';
          } else {
            msg2 = r.copied ? 'Could not send right now — a copy is on your clipboard and an email draft to ' + OWNER_EMAIL + ' is open.'
                            : 'Could not send right now — an email draft to ' + OWNER_EMAIL + ' is open. Send it and your report arrives.';
          }
          N.utils.toast(msg2, r.fellBack ? 'warn' : 'ok', r.fellBack ? 7000 : 4200);
        }
      }).catch(function (err) {
        btn.disabled = false;
        btn.textContent = 'Send report';
        if (N.utils && N.utils.toast) N.utils.toast(err.message || 'Could not send — try again.', 'warn');
      });
    });
    ov.querySelector('#fb-message').focus();
  }

  function boot() { buildLauncher(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  N.feedback = { submit: submit, validate: validate, open: openModal, KINDS: KINDS, OWNER_EMAIL: OWNER_EMAIL, emailDeliver: emailDeliver };
})(window.NERDLYY = window.NERDLYY || {});
