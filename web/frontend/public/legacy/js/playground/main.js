/* Nerdlyy Physics Playground — page bootstrap. Sets the THREE reference,
   constructs engine + UI, opens the bench launcher (or restores the last
   bench), and exposes the debug hook used by automated browser verification. */
(function (N) {
  'use strict';
  var P = N.playground;
  if (!window.THREE) {
    document.body.innerHTML = '<p style="padding:2rem">Three.js failed to load — check js/lib/three.min.js.</p>';
    return;
  }
  P.THREE = window.THREE;
  // shared geometry cache flag helper (used by models that reuse geometry)
  P.markShared = function (geo) { geo.__shared = true; return geo; };

  var canvas = document.getElementById('pg-canvas');
  var engine = new P.Engine(canvas);
  var ui = new P.PlaygroundUI(engine);
  ui.bindCanvas(canvas);
  ui.setMode('translate');

  P.engine = engine;
  P.ui = ui;

  // validate staged benches against the registry once, loudly if broken
  if (P.benches && P.benches.validate) {
    var errs = P.benches.validate(P.registry);
    if (errs.length) errs.forEach(function (e) { console.error('[bench]', e); });
  }

  // restore the last bench if the URL does not pin one (?bench=sandbox etc.)
  var want = null;
  try {
    var q = new URLSearchParams(location.search).get('bench');
    var last = localStorage.getItem('nerdlyy.playground.bench');
    want = q || last;
  } catch (e) { /* private mode */ }
  if (want && P.benches.get(want)) {
    ui.enterBench(want);
  } else {
    ui.showLauncher();
  }

  // equation-studio focus shortcut ('/' opens the friendly maths box first;
  // Shift+/ is the same key as '?' so plain '/' is used)
  document.addEventListener('keydown', function (ev) {
    if (ev.key === '/' && !ev.shiftKey && document.activeElement.tagName !== 'INPUT') {
      var input = document.getElementById('pg-eq-in') || document.getElementById('pg-term-in');
      if (input) { input.focus(); ev.preventDefault(); }
    }
  });
})(window.NERDLYY = window.NERDLYY || {});
