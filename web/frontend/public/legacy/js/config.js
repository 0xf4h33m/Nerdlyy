(function (window) {
  'use strict';
  /* The imported subject experiences run locally by default. They do not
     reuse the previous project's Supabase URL, keys, tables or API. */
  var supplied = window.NERDLYY_ENV || {};
  window.NERDLYY_ENV = {
    SUPABASE_URL: typeof supplied.SUPABASE_URL === 'string' ? supplied.SUPABASE_URL : '',
    SUPABASE_PUBLISHABLE_KEY: typeof supplied.SUPABASE_PUBLISHABLE_KEY === 'string'
      ? supplied.SUPABASE_PUBLISHABLE_KEY
      : ''
  };
})(window);
