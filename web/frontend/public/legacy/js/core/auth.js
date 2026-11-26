/* Nerdlyy — Supabase authentication & identity (Google OAuth, PKCE).
   Centralizes: client creation, session restore, auth state, profile,
   role loading, sign-in / sign-out, loading states, error handling.

   Design rules:
   • The site MUST stay fully usable signed-out and offline (labs/lessons
     never call the cloud). Every N.auth API tolerates "not configured".
   • Roles are NEVER read from localStorage or request bodies — they come
     from the user_roles table through RLS on every session restore.
   • No privileged key is ever used here (publishable key only). */
(function (N) {
  'use strict';

  var client = null;
  var listeners = [];
  var state = {
    ready: false,        // initial session restore finished
    configured: false,   // js/config.js + SDK present
    busy: false,         // a sign-in/out request is in flight
    error: null,         // last auth error message for UI
    user: null,          // Supabase auth user (or null)
    profile: null,       // row from public.profiles (or null)
    roles: [],           // e.g. ['student'] or ['admin','editor']
    isAdmin: false,
    isEditor: false
  };

  function emit() {
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](state); } catch (e) { /* listener error must not break auth */ }
    }
  }
  function onError(msg) { state.error = msg; emit(); }

  /* ---------- init ---------- */
  function init() {
    var env = (typeof window !== 'undefined' && window.NERDLYY_ENV) || {};
    var hasSdk = typeof window !== 'undefined' && window.supabase && typeof window.supabase.createClient === 'function';
    state.configured = !!(env.SUPABASE_URL && env.SUPABASE_PUBLISHABLE_KEY && hasSdk);

    if (!state.configured) {
      // Anonymous/offline mode: everything keeps working without accounts.
      state.ready = true;
      emit();
      return;
    }

    try {
      client = window.supabase.createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
        auth: {
          flowType: 'pkce',              // OAuth code flow with PKCE (recommended)
          detectSessionInUrl: true,      // completes OAuth/verification returns
          persistSession: true,
          autoRefreshToken: true,
          storageKey: 'nerdlyy-auth'
        }
      });
    } catch (e) {
      state.ready = true;
      onError('Could not initialise the authentication client.');
      return;
    }

    client.auth.getSession().then(function (res) {
      var user = (res && res.data && res.data.session) ? res.data.session.user : null;
      state.ready = true;
      return applyUser(user);
    }).catch(function () {
      state.ready = true;
      emit();
    });

    client.auth.onAuthStateChange(function (event, session) {
      var user = session ? session.user : null;
      if (event === 'SIGNED_OUT') {
        state.user = null; state.profile = null; state.roles = [];
        state.isAdmin = false; state.isEditor = false;
        emit();
        return;
      }
      applyUser(user);
    });
  }

  /* Load profile + roles for a user. Never trusts client-side claims. */
  function applyUser(user) {
    state.user = user || null;
    if (!user) {
      state.profile = null; state.roles = [];
      state.isAdmin = false; state.isEditor = false;
      emit();
      return Promise.resolve(state);
    }
    return Promise.all([fetchProfile(user), fetchRoles(user)]).then(function () {
      emit();
      return state;
    }).catch(function () {
      // Profile fetch failed (offline / policy) — still authenticated.
      emit();
      return state;
    });
  }

  function fetchProfile(user) {
    return client.from('profiles')
      .select('id,email,display_name,avatar_url,created_at,updated_at')
      .eq('id', user.id)
      .maybeSingle()
      .then(function (res) {
        if (res.error) throw res.error;
        var p = res.data;
        if (!p) {
          // Fallback for accounts created before the profile trigger existed.
          var meta = user.user_metadata || {};
          var fallback = {
            id: user.id,
            email: user.email || null,
            display_name: meta.full_name || meta.name || (user.email || 'Student').split('@')[0],
            avatar_url: meta.avatar_url || meta.picture || null
          };
          return client.from('profiles').upsert(fallback).then(function (ins) {
            state.profile = (ins && ins.data && ins.data[0]) || fallback;
          });
        }
        state.profile = p;
      });
  }

  function fetchRoles(user) {
    return client.from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .then(function (res) {
        if (res.error) { state.roles = []; }
        else {
          state.roles = (res.data || []).map(function (r) { return r.role; });
        }
        state.isAdmin = state.roles.indexOf('admin') !== -1;
        state.isEditor = state.isAdmin || state.roles.indexOf('editor') !== -1;
      });
  }

  /* ---------- actions ---------- */

  /* Google OAuth sign-in. `next` is an in-site path/URL to land on after
     the callback (defaults to the page that started the flow). */
  function signInWithGoogle(next) {
    if (!state.configured) {
      onError('Sign-in is not available in this deployment (no Supabase configuration).');
      return Promise.resolve(false);
    }
    state.busy = true; state.error = null; emit();
    var root = '';
    try { root = document.body.getAttribute('data-root') || ''; } catch (e) { /* file:// */ }
    var nextUrl = next || (window.location.href);
    try { localStorage.setItem('nerdlyy-postlogin', nextUrl); } catch (e) { /* private mode */ }
    /* Resolve relative to the current page so topics/, labs/ and root all work. */
    var redirectTo;
    try {
      redirectTo = new URL(root + 'auth/callback.html', window.location.href).toString();
    } catch (e) {
      redirectTo = window.location.origin + '/' + 'auth/callback.html';
    }
    return client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: redirectTo }
    }).then(function (res) {
      state.busy = false;
      if (res && res.error) { onError(res.error.message || 'Sign-in failed.'); emit(); return false; }
      emit(); // browser will navigate to the OAuth provider
      return true;
    }).catch(function (e) {
      state.busy = false;
      onError((e && e.message) || 'Sign-in failed. Check your connection and try again.');
      return false;
    });
  }

  function signOut() {
    if (!state.configured) return Promise.resolve(true);
    state.busy = true; emit();
    return client.auth.signOut().then(function (res) {
      state.busy = false;
      if (res && res.error) { onError(res.error.message || 'Sign-out failed.'); emit(); return false; }
      state.user = null; state.profile = null; state.roles = [];
      state.isAdmin = false; state.isEditor = false;
      emit();
      return true;
    }).catch(function (e) {
      state.busy = false;
      onError((e && e.message) || 'Sign-out failed.');
      return false;
    });
  }

  /* Post-login redirect target used by auth/callback.html. */
  function popPostLogin() {
    var next = null;
    try {
      next = localStorage.getItem('nerdlyy-postlogin');
      localStorage.removeItem('nerdlyy-postlogin');
    } catch (e) { /* private mode */ }
    return next;
  }

  /* ---------- public API ---------- */
  N.auth = {
    init: init,
    state: function () { return state; },
    user: function () { return state.user; },
    profile: function () { return state.profile; },
    isReady: function () { return state.ready; },
    isConfigured: function () { return state.configured; },
    isAdmin: function () { return state.isAdmin; },
    isEditor: function () { return state.isEditor; },
    roles: function () { return state.roles.slice(); },
    onChange: function (fn) { if (typeof fn === 'function') listeners.push(fn); },
    signInWithGoogle: signInWithGoogle,
    signOut: signOut,
    popPostLogin: popPostLogin,
    getAccessToken: function () {
      if (!client || !client.auth || typeof client.auth.getSession !== 'function') return Promise.resolve(null);
      return client.auth.getSession().then(function (result) {
        return result && result.data && result.data.session
          ? result.data.session.access_token || null
          : null;
      }).catch(function () { return null; });
    },
    /* Internal handle for modules that use the same publishable-key client and RLS. */
    _client: function () { return client; }
  };

  /* auto-boot on every page (defer scripts run before DOMContentLoaded) */
  if (typeof document !== 'undefined') {
    var boot = function () { init(); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})(window.NERDLYY = window.NERDLYY || {});
