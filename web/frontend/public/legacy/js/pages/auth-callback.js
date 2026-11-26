/* Nerdlyy — OAuth callback handler (auth/callback.html).
   With supabase-js PKCE flow + detectSessionInUrl, the client exchanges the
   ?code=… for a session automatically during initialisation. This page then
   routes the student to their intended destination and shows honest errors
   (expired link, denied consent, misconfigured redirect URLs). */
(function (N) {
  'use strict';

  var el = function (id) { return document.getElementById(id); };
  function say(title, message, opts) {
    opts = opts || {};
    var art = el('callback-art');
    if (art && opts.ok === false && art.parentElement) art.parentElement.removeChild(art);
    el('callback-title').textContent = title;
    el('callback-message').textContent = message;
    var actions = el('callback-actions');
    actions.innerHTML = '';
    if (opts.link) {
      var a = document.createElement('a');
      a.className = 'btn btn-primary';
      a.href = opts.link.href;
      a.textContent = opts.link.label;
      actions.appendChild(a);
    }
  }

  /* Only same-origin, in-site destinations may be used as redirects. */
  function safeDestination(raw, root) {
    if (!raw) return null;
    try {
      var u = new URL(raw, window.location.origin + root);
      if (u.origin !== window.location.origin) return null;
      if (!/\.html?$/.test(u.pathname) && u.pathname !== '/' ) return null;
      return u.pathname + u.search + u.hash;
    } catch (e) { return null; }
  }

  function go(dest) {
    setTimeout(function () { window.location.assign(dest); }, 350);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var root = document.body.getAttribute('data-root') || '';
    var q = new URLSearchParams(window.location.search);

    /* OAuth provider errors arrive as ?error=…&error_description=… */
    if (q.get('error')) {
      var desc = q.get('error_description') || q.get('error');
      var friendly = /redirect/i.test(desc)
        ? 'The redirect URL is not allow-listed yet. Add “' + window.location.origin + root + 'auth/callback.html” to Authentication → URL Configuration → Redirect URLs in the Supabase dashboard.'
        : desc;
      say('Sign-in could not be completed', friendly, {
        ok: false,
        link: { href: root + 'index.html', label: 'Back to Nerdlyy' }
      });
      return;
    }

    if (!N.auth.isConfigured()) {
      say('Sign-in is unavailable', 'This deployment of Nerdlyy has no Supabase configuration, so accounts are disabled. The site still works fully without an account.', {
        ok: false,
        link: { href: root + 'index.html', label: 'Continue without an account' }
      });
      return;
    }

    /* Wait for the client to finish the PKCE code exchange. */
    var waited = 0;
    var timer = setInterval(function () {
      waited += 250;
      var s = N.auth.state();
      if (s.ready && s.user) {
        clearInterval(timer);
        var next = safeDestination(N.auth.popPostLogin() || q.get('next'), root) || (root + 'index.html');
        say('Welcome to Nerdlyy!', 'You are signed in. Taking you back…', { ok: true });
        go(next);
      } else if (waited >= 10000) {
        clearInterval(timer);
        say('Sign-in is taking too long', 'We could not confirm your session. This can happen if the sign-in link expired or was already used. Please try again.', {
          ok: false,
          link: { href: root + 'index.html', label: 'Try signing in again' }
        });
      }
    }, 250);
  });
})(window.NERDLYY = window.NERDLYY || {});
