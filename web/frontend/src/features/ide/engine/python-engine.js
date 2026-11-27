/* Nerdlyy Computer Science — Python engine (main-thread manager).
   Owns the pyworker.js Web Worker: boots the bundled Pyodide, streams
   output, enforces per-run timeouts (kill + respawn the worker on runaway
   loops) and batches challenge test runs.

   API:
     N.pyengine.status()               → 'idle' | 'booting' | 'ready' | 'running' | 'crashed'
     N.pyengine.load(onState)          → Promise<version>   (idempotent)
     N.pyengine.run(code, opts)        → Promise<{ok, output, error, elapsed, timedOut}>
                                          opts: { stdin, timeoutMs, onOutput(text, stream),
                                                  onStdio(text), interactive,
                                                  onInputRequest(prompt), onInputCancelled() }
     N.pyengine.installPackage(name)   → Promise<{ok, error, log, elapsed}>  (micropip)
     N.pyengine.runTests(ch, code, onEach) → Promise<[{name, pass, got, expected, error, timedOut}]>
     N.pyengine.onChange(fn)           → UI hook for engine status changes.
     N.pyengine.interactiveAvailable() → true when live terminal input() is possible
                                          (cross-origin isolated page → SharedArrayBuffer)
     N.pyengine.stdinSend(line)        → deliver one typed line to a blocked input()
     N.pyengine.stdinCancel()          → cancel the pending input() (→ EOFError)

   INTERACTIVE STDIN: on cross-origin-isolated pages the engine hands the
   worker a SharedArrayBuffer; when Python calls input() with no pre-fed lines
   left, the worker blocks on Atomics.wait and emits 'input-request' carrying
   the prompt text. The UI shows a terminal input row with the prompt INLINE
   ("Enter age: ▍"); typing + Enter calls stdinSend(), which writes the UTF-8
   line into the buffer and wakes the worker. input() prompts and echoed
   values arrive as 'input-echo' events (opts.onStdio) — visible in the
   terminal but never captured as judged stdout. Runs without isolation
   (older browsers, file://) keep the classic stdin-box behaviour. */
const __NERDLYY$pythonEngine = {};
(function (N) {
  'use strict';

  var worker = null;
  var state = 'idle';           /* idle | booting | ready | running | crashed */
  var version = '';
  var seq = 0;
  var pending = {};             /* runId → {resolve, output, done, timer, timeoutMs} */
  /* v6.1: how much output the SCREEN is given per run. The screens add one element per line,
     so a runaway `while True: print("hi")` (hundreds of thousands of lines) froze or crashed
     the tab. The judge still receives the full output; only what is shown is limited. */
  var UI_MAX_LINES = 5000;
  var UI_MAX_CHARS = 200000;
  var bootWaiters = [];
  var stateListeners = [];
  var DEFAULT_TIMEOUT = 12000;  /* ms — generous for Pyodide's ~2-4× slowdown */

  /* v5 — serialize every worker operation (runs, installs, listings).
     Pyodide is single-threaded: a user run interleaved with an in-flight
     micropip install used to race on globals (globals.clear() could wipe the
     installer mid-await). A tiny promise-chain mutex fixes that class of
     bugs for good. */
  var opQueue = Promise.resolve();
  function enqueue(fn) {
    var next = opQueue.then(fn, fn);
    opQueue = next.catch(function () { /* keep the chain alive */ });
    return next;
  }

  /* v5 — persist installed packages so they survive Stop, a timeout kill,
     a crash and even a full page reload. The list lives in localStorage;
     every freshly booted worker re-installs the remembered specs (browser
     HTTP cache makes repeats cheap). This is the fix for "I installed it and
     the next run still says No module named 'requests'". */
  var PKG_KEY = 'nerdlyyPipSpecs';
  function loadSpecs() {
    try { return JSON.parse(localStorage.getItem(PKG_KEY) || '[]') || []; } catch (e) { return []; }
  }
  function saveSpecs(list) {
    try { localStorage.setItem(PKG_KEY, JSON.stringify(list)); } catch (e) { /* private mode — session-only */ }
  }
  function rememberSpec(spec) {
    var base = String(spec || '').toLowerCase().split(/[=<>!~\[]/)[0].trim();
    if (!base) return;
    var list = loadSpecs().filter(function (s) {
      return String(s).toLowerCase().split(/[=<>!~\[]/)[0].trim() !== base;
    });
    list.push(String(spec));
    saveSpecs(list);
  }
  var restoreDone = false;
  function restorePackages() {
    if (restoreDone) return;
    var specs = loadSpecs();
    if (!specs.length) return;
    restoreDone = true;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return; /* retried on next boot */
    specs.forEach(function (spec) {
      installPackage(spec, true, 15000).catch(function () { /* retried on next boot */ });
    });
  }

  /* ---------- interactive stdin shared buffer ----------
     Layout contract (must mirror js/cs/pyworker.js):
       Int32 word 0 = state: 0 idle · 1 request pending · 2 line ready · 3 cancelled
       Int32 word 1 = byte length of the pending line
       bytes 8..    = UTF-8 line text (buffer is 16 KB) */
  var IAB = null;
  var IAB_I32 = null;
  var IAB_BYTE_OFFSET = 8;
  var STATE_REQUEST = 1, STATE_READY = 2, STATE_CANCEL = 3;
  try {
    if (typeof SharedArrayBuffer !== 'undefined' && typeof Atomics !== 'undefined' && window.crossOriginIsolated) {
      IAB = new SharedArrayBuffer(16384);
      IAB_I32 = new Int32Array(IAB);
      Atomics.store(IAB_I32, 0, 0);
      Atomics.store(IAB_I32, 1, 0);
    }
  } catch (e) { IAB = null; IAB_I32 = null; }

  function interactiveAvailable() { return !!IAB_I32; }

  function stdinSend(line) {
    if (!IAB_I32) return false;
    try {
      var text = String(line == null ? '' : line).replace(/[\r\n]+$/, '');
      var bytes = new TextEncoder().encode(text.slice(0, 4000));
      if (bytes.length > 16384 - IAB_BYTE_OFFSET) bytes = bytes.subarray(0, 16384 - IAB_BYTE_OFFSET);
      new Uint8Array(IAB).set(bytes, IAB_BYTE_OFFSET);
      Atomics.store(IAB_I32, 1, bytes.length);
      Atomics.store(IAB_I32, 0, STATE_READY);
      Atomics.notify(IAB_I32, 0);
      return true;
    } catch (e) { return false; }
  }

  function stdinCancel() {
    if (!IAB_I32) return false;
    try {
      Atomics.store(IAB_I32, 0, STATE_CANCEL);
      Atomics.notify(IAB_I32, 0);
      return true;
    } catch (e) { return false; }
  }

  function setState(s) {
    state = s;
    for (var i = 0; i < stateListeners.length; i++) {
      try { stateListeners[i](s); } catch (e) { /* ignore */ }
    }
  }

  function onChange(fn) { if (typeof fn === 'function') stateListeners.push(fn); }

  function status() { return state; }
  function getVersion() { return version; }

  function spawnWorker() {
    var root = '/python/';
    var w = new Worker(root + 'js/cs/pyworker.js');
    w.onmessage = function (ev) {
      var m = ev.data || {};
      if (m.type === 'boot-ok') {
        version = m.version || '';
        if (m.source === 'cdn') version = (version ? version + ' ' : '') + '(CDN)';
        setState('ready');
        var waiters = bootWaiters.splice(0);
        waiters.forEach(function (res) { res(version); });
        restorePackages();   /* v5 — bring back remembered packages */
      } else if (m.type === 'notice') {
        /* v5 — auto-install progress. Same contract as input-echo: shown
           in the terminal, NEVER captured as judged stdout. */
        var np = pending[m.id];
        if (np && np.onStdio) { try { np.onStdio(m.text || ''); } catch (e) { /* ignore */ } }
      } else if (m.type === 'boot-error') {
        setState('crashed');
        var waiters2 = bootWaiters.splice(0);
        waiters2.forEach(function (rej) { rej(new Error(m.error || 'Engine failed to boot')); });
      } else if (m.type === 'debug-event') {
        var dp = pending[m.id];
        if (dp && dp.onDebug) { try { dp.onDebug(m.event || {}); } catch (e) { /* ignore */ } }
      } else if (m.type === 'output') {
        var p = pending[m.id];
        if (p) {
          p.output += m.text;
          p.shownLines = (p.shownLines || 0) + 1;
          p.shownChars = (p.shownChars || 0) + String(m.text || '').length;
          if (p.shownLines <= UI_MAX_LINES && p.shownChars <= UI_MAX_CHARS) {
            if (p.onOutput) { try { p.onOutput(m.text, m.stream); } catch (e) { /* ignore */ } }
          } else if (!p.capNotified) {
            p.capNotified = true;
            if (p.onOutput) { try { p.onOutput('\n… output limit reached. The rest is hidden so the page stays fast.\n', 'stderr'); } catch (e) { /* ignore */ } }
          }
        }
      } else if (m.type === 'input-request') {
        var ip = pending[m.id];
        if (ip) {
          ip.pendingInput = true;   /* pause the runaway-loop timer while the program waits for the student */
          if (ip.onInputRequest) { try { ip.onInputRequest(m.prompt || ''); } catch (e) { /* UI hook only */ } }
        }
      } else if (m.type === 'input-echo') {
        /* Terminal transcript of prompt/echoed input ("Enter age: 13").
           Deliberately NOT appended to p.output — challenge judging compares
           p.output, and a prompt written by the STUDENT (input("Enter a
           number")) must never count against their expected output. */
        var ie = pending[m.id];
        if (ie && ie.onStdio) { try { ie.onStdio(m.text || ''); } catch (e) { /* UI hook only */ } }
      } else if (m.type === 'input-cancelled') {
        var ic = pending[m.id];
        if (ic) {
          ic.pendingInput = false;
          if (ic.onInputCancelled) { try { ic.onInputCancelled(); } catch (e) { /* UI hook only */ } }
        }
      } else if (m.type === 'run-done') {
        var p2 = pending[m.id];
        if (!p2) return;
        if (p2.timer) { clearTimeout(p2.timer); p2.timer = null; }
        delete pending[m.id];
        if (!Object.keys(pending).length) setState('ready');
        p2.resolve({
          ok: !!m.ok,
          output: p2.output,
          error: m.error,
          elapsed: m.elapsed || 0,
          timedOut: false
        });
      } else if (m.type === 'pip-done') {
        var p3 = pending[m.id];
        if (!p3) return;
        if (p3.timer) { clearTimeout(p3.timer); p3.timer = null; }
        delete pending[m.id];
        if (!Object.keys(pending).length) setState('ready');
        p3.resolve({ ok: !!m.ok, error: m.error, log: m.log || '', elapsed: m.elapsed || 0 });
      }
    };
    w.onerror = function (ev) {
      /* Worker-level crash (script load failure etc.) */
      setState('crashed');
      failAllPending('The Python engine crashed unexpectedly. Please run again.');
      /* worker is dead — drop it so the next run respawns */
      try { w.terminate(); } catch (e) { /* ignore */ }
      if (worker === w) worker = null;
    };
    return w;
  }

  function failAllPending(message) {
    Object.keys(pending).forEach(function (id) {
      var p = pending[id];
      if (p.timer) { clearTimeout(p.timer); p.timer = null; }
      p.resolve({ ok: false, output: p.output, error: message, elapsed: 0, timedOut: false });
    });
    pending = {};
  }

  function load(onState) {
    if (onState) onChange(onState);
    if (worker && (state === 'ready' || state === 'running')) {
      return Promise.resolve(version);
    }
    if (!worker) {
      worker = spawnWorker();
      setState('booting');
      worker.postMessage(IAB ? { type: 'boot', sab: IAB } : { type: 'boot' });
    }
    return new Promise(function (resolve, reject) {
      bootWaiters.push(resolve);
      /* never leave callers hanging forever if the worker dies silently */
      setTimeout(function () {
        var i = bootWaiters.indexOf(resolve);
        if (i >= 0) { bootWaiters.splice(i, 1); reject(new Error('Python engine boot timed out. Check that js/lib/pyodide/ is served correctly.')); }
      }, 120000);
    });
  }

  function respawn() {
    if (worker) { try { worker.terminate(); } catch (e) { /* ignore */ } }
    worker = null;
    failAllPending('Run cancelled (engine restart).');
    setState('idle');
  }

  function run(code, opts) {
    opts = opts || {};
    var timeoutMs = opts.timeoutMs || DEFAULT_TIMEOUT;
    var interactive = !!opts.interactive && !!IAB_I32 && !opts.debug;
    return enqueue(function () {
      return load().then(function () {
      setState('running');
      if (IAB_I32) { Atomics.store(IAB_I32, 0, 0); Atomics.store(IAB_I32, 1, 0); }
      var id = ++seq;
      return new Promise(function (resolve) {
        var entry = {
          resolve: resolve,
          output: '',
          onOutput: opts.onOutput || null,
          onStdio: opts.onStdio || null,
          onDebug: opts.onDebug || null,
          onInputRequest: opts.onInputRequest || null,
          onInputCancelled: opts.onInputCancelled || null,
          pendingInput: false,
          timer: setTimeout(function onTimer() {
            /* A program waiting for typed input is not a runaway loop — grant
               a fresh time budget each time the student is given the mic. */
            if (entry.pendingInput) {
              entry.timer = setTimeout(onTimer, timeoutMs);
              return;
            }
            /* Runaway loop: terminate and respawn — the only reliable kill switch. */
            delete pending[id];
            respawn();
            setState('ready');
            resolve({
              ok: false,
              output: entry.output,
              error: 'Time limit exceeded (' + Math.round(timeoutMs / 1000) + ' s). Your program ran too long — ' +
                     'check for an infinite loop (a while that never ends) or a much too large range.',
              elapsed: timeoutMs,
              timedOut: true
            });
          }, timeoutMs)
        };
        pending[id] = entry;
        worker.postMessage({ type: 'run', id: id, code: String(code || ''), stdin: opts.stdin || '', interactive: interactive, debug: !!opts.debug, persistent: !!opts.persistent });
      });
      });
    });
  }

  /* ---------- package installs (micropip) ----------
     v5: serialized with runs via enqueue(); successful installs are
     remembered (localStorage) and auto-restored on the next engine boot.
     silent=true is for background restores — no state churn. */
  function installPackage(pkg, silent, timeoutMs) {
    var limit = timeoutMs || 60000;
    return enqueue(function () {
      return load().then(function () {
        if (!silent) setState('running');
        var id = ++seq;
        return new Promise(function (resolve) {
          var entry = {
            resolve: resolve,
            output: '',
            onOutput: null,
            timer: setTimeout(function () {
              delete pending[id];
              respawn();
              setState('ready');
              resolve({ ok: false, log: '',
                error: 'Package install timed out after ' + Math.round(limit / 1000) + ' s — check the package name and your connection, then try again.' });
            }, limit)
          };
          pending[id] = entry;
          worker.postMessage({ type: 'pip', id: id, pkg: String(pkg || '') });
        });
      }).then(function (r) {
        if (r && r.ok) rememberSpec(pkg);
        return r;
      });
    });
  }

  /* v5 — terminal `pip list` support. */
  function listPackages() {
    return enqueue(function () {
      return load().then(function () {
        var id = ++seq;
        return new Promise(function (resolve) {
          pending[id] = {
            resolve: resolve,
            output: '',
            onOutput: null,
            timer: setTimeout(function () {
              delete pending[id];
              resolve({ ok: false, log: '', error: 'Package listing timed out.' });
            }, 15000)
          };
          worker.postMessage({ type: 'pip-list', id: id });
        });
      });
    });
  }

  /* ---------- challenge test batches ---------- */

  /* Probe semantics:
     - ch.probe / test.probe: judge driver source that runs AFTER the student
       code; ONLY its stdout is compared against the test expectation. A
       test-level probe overrides the challenge-level one. Function-style
       challenges declare a challenge-level probe (the judge harness calls
       the student's function); stdin-driven challenges declare a driver
       probe that consumes stdin.
     - The student's own prints are silenced during probed runs: students
       legitimately print results themselves (free-run shows them), and that
       output used to leak into the captured stream, breaking every exact
       match with a duplicated/hybrid transcript (e.g. "8\n25\n8\n25").
     - match: 'exact' (default, trimmed), 'contains', 'regex', 'lines' (order-insensitive trimmed lines). */

  /* JSON string escaping is a safe subset of Python's double-quoted string
     escapes (control chars, quotes and backslashes), so this yields a valid
     Python literal for any student source. */
  function pyLiteral(src) { return JSON.stringify(String(src == null ? '' : src)); }

  /* Judge harness: student source runs with stdout redirected into a
     discarded buffer; the probe then prints to the real stdout. try/finally
     guarantees the worker's stdout is restored even when the student code
     crashes, so later tests in the same worker can never lose output. The
     source is exec'd unmodified (no re-indentation), so tracebacks, triple
     -quoted strings and line continuations all keep their exact meaning;
     formatError already renames <exec> frames to <your code>. */
  function buildProbedCode(studentCode, probeCode) {
    return 'import sys as __jdg_sys, io as __jdg_io\n' +
      '__jdg_real = __jdg_sys.stdout\n' +
      '__jdg_sys.stdout = __jdg_io.StringIO()\n' +
      'try:\n' +
      '    exec(compile(' + pyLiteral(studentCode) + ', "<exec>", "exec"), globals(), globals())\n' +
      'finally:\n' +
      '    __jdg_sys.stdout = __jdg_real\n' +
      'del __jdg_real, __jdg_sys, __jdg_io\n' +
      String(probeCode).trim() + '\n';
  }

  function probeFor(ch, t) {
    if (t && t.probe != null && String(t.probe).trim()) return t.probe;
    if (ch && ch.probe != null && String(ch.probe).trim()) return ch.probe;
    return null;
  }
  function compareOutput(mode, got, expected) {
    var g = String(got == null ? '' : got);
    var e = String(expected == null ? '' : expected);
    if (mode === 'contains') return g.indexOf(e) >= 0;
    if (mode === 'regex') { try { return new RegExp(e.trim()).test(g); } catch (x) { return false; } }
    if (mode === 'lines') {
      var gl = g.split('\n').map(function (s) { return s.trim(); }).filter(function (s) { return s.length; }).sort().join('\n');
      var el = e.split('\n').map(function (s) { return s.trim(); }).filter(function (s) { return s.length; }).sort().join('\n');
      return gl === el;
    }
    var gt = g.replace(/\r\n/g, '\n').trim();
    var et = e.replace(/\r\n/g, '\n').trim();
    return gt === et;
  }

  /* FLEXIBLE FALLBACK (v3.8) — used only when the strict exact-match fails,
     so a human-fair solution is no longer failed by invisible characters:
       · per-line trimming + collapsed space runs + dropped trailing blanks
       · single-token answers: case-insensitive (Even vs even)
       · single-token numbers: 13 vs 13.0 vs 25.00 all compare numerically
     Multi-line wording differences still fail — the AI review (mode:"grade")
     is the second chance for those. */
  var NUM_RE = /^[+-]?\d+(?:\.\d+)?$/;
  function lenientEquals(got, expected) {
    var g = String(got == null ? '' : got).replace(/\r\n/g, '\n');
    var e = String(expected == null ? '' : expected).replace(/\r\n/g, '\n');
    function norm(t) {
      return t.split('\n').map(function (l) { return l.replace(/[ \t]+/g, ' ').trim(); }).join('\n')
        .replace(/\n+$/, '').replace(/^\n+/, '');
    }
    if (norm(g) === norm(e)) return true;
    var gl = norm(g), el = norm(e);
    if (gl.indexOf('\n') >= 0 || el.indexOf('\n') >= 0 || !gl || !el) return false;
    if (NUM_RE.test(gl) && NUM_RE.test(el)) {
      return Math.abs(parseFloat(gl) - parseFloat(el)) < 1e-9;
    }
    return gl.toLowerCase() === el.toLowerCase();
  }

  function runTests(ch, code, onEach) {
    var tests = (ch && ch.tests) || [];
    var results = [];
    var timeLimit = (ch && ch.timeLimit) || DEFAULT_TIMEOUT;
    var i = 0;
    function next() {
      if (i >= tests.length) return Promise.resolve(results);
      var t = tests[i];
      var probeCode = probeFor(ch, t);
      var fullCode = probeCode ? buildProbedCode(code, probeCode) : code;
      return run(fullCode, { stdin: t.stdin || '', timeoutMs: timeLimit }).then(function (r) {
        var res = {
          name: t.name || ('Test ' + (i + 1)),
          pass: false,
          got: r.output,
          expected: t.expect != null ? String(t.expect) : '',
          error: r.error,
          timedOut: !!r.timedOut,
          hidden: !!t.hidden,
          stdin: t.stdin || ''
        };
        res.pass = !r.error && !r.timedOut && compareOutput(t.match || 'exact', r.output, t.expect);
        if (!res.pass && !r.error && !r.timedOut && (t.match || 'exact') === 'exact' && lenientEquals(r.output, t.expect)) {
          res.pass = true;
          res.lenient = true;   /* UI shows "flexible match" — the output was human-fair, not byte-perfect */
        }
        results.push(res);
        if (onEach) { try { onEach(res, i, tests.length); } catch (e) { /* ignore */ } }
        i++;
        return next();
      });
    }
    return next();
  }

  N.pyengine = {
    load: load,
    run: run,
    installPackage: installPackage,
    listPackages: listPackages,
    installedSpecs: loadSpecs,
    runTests: runTests,
    respawn: respawn,
    onChange: onChange,
    status: status,
    version: getVersion,
    compareOutput: compareOutput,
    lenientEquals: lenientEquals,
    interactiveAvailable: interactiveAvailable,
    stdinSend: stdinSend,
    stdinCancel: stdinCancel
  };

  /* Warm the WebAssembly runtime in the background on Python learning pages.
     The first Run/Judge action can then use an already-created worker instead
     of paying the boot cost on the critical path. The load is idempotent. */
  function warmRelevantPythonPage() {
    if (!document.body) return;
    var body = document.body;
    if (body.getAttribute('data-subject') !== 'computer' ||
        !document.querySelector('#pg-code, #lesson-root, #challenge-root, #ar-ide')) return;
    load().catch(function () { /* UI actions surface a retryable boot error. */ });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', warmRelevantPythonPage, { once: true });
  } else {
    warmRelevantPythonPage();
  }
})(__NERDLYY$pythonEngine);

export default __NERDLYY$pythonEngine.pyengine;
