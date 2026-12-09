/* Nerdlyy Computer Science — Python execution worker.
   Loads the bundled Pyodide (CPython compiled to WebAssembly, shipped in
   js/lib/pyodide/) inside a Web Worker so student code never blocks the UI
   and runaway loops can be killed by terminating the worker.

   SAFETY MODEL (the browser sandbox is already air-tight — no real files,
   no real network, no real processes — but we fail EARLY and explain):
     1. Import blocker  — system-access modules (subprocess, ctypes,
        multiprocessing, tty, …) raise a friendly PermissionError that
        explains what IS allowed instead of a cryptic WASM traceback.
     2. Audit hook      — os.system / os.exec / os.spawn / os.popen and
        socket connect/bind raise the same friendly error at call time.
     3. Belt & braces   — os.system & friends are overwritten to raise.
     4. "pip install" typed as Python code is intercepted and the student
        is pointed to the Packages button (micropip) instead.

   Protocol (postMessage):
     → { type: 'boot', sab? }        sab: SharedArrayBuffer for interactive stdin
                                     (present only when the page is cross-origin isolated)
     → { type: 'run', id, code, stdin, interactive?, debug? }
     → { type: 'pip', id, pkg }
     ← { type: 'boot-ok', version, source: 'local'|'cdn' }
     ← { type: 'boot-error', error }
     ← { type: 'output', id, text, stream: 'stdout'|'stderr' }
     ← { type: 'input-request', id, prompt }  (interactive runs only; prompt = the
                                               text the student should see INLINE
                                               in the terminal input row)
     ← { type: 'input-echo', id, text }       transcript line for prompt/echoed input
                                               (NEVER part of judged stdout — this
                                               is what keeps "Enter a numberEven"
                                               out of challenge test comparisons)
     ← { type: 'input-cancelled', id }        (student pressed the cancel button)
     ← { type: 'run-done', id, ok, error, elapsed }          (error: formatted string | null)
     ← { type: 'pip-done', id, ok, error, log, elapsed }

   INTERACTIVE STDIN (VS Code-style typing straight into the terminal):
     When the run is interactive and a SharedArrayBuffer was provided at boot,
     input() BLOCKS the worker with Atomics.wait instead of hitting EOF. The
     main thread owns the terminal: it shows an input row, and when the student
     presses Enter it writes the UTF-8 line into the buffer, flips the state
     word and notifies. SAB layout (Int32 word indexes):
       [0] = state   0 idle · 1 request pending · 2 line ready · 3 cancelled
       [1] = byte length of the pending line
       bytes 8..     = UTF-8 line text (max 16,000 bytes)
     Non-interactive runs (challenge judging, lesson examples with pre-fed
     input) keep the classic buffered behaviour and EOF semantics.

   ENGINE LOADING: the bundled runtime in js/lib/pyodide/ is always tried
     first. If those files are missing from a deployment (the classic “assets
     not loading” case), the worker transparently falls back to the exact
     version-matched Pyodide CDN build, so the IDE still boots with internet.

   User code runs in the browser-local WebAssembly interpreter. Package wheels not bundled with the app may be fetched from the version-matched Pyodide CDN or PyPI on demand. */
'use strict';

var PYODIDE_URL = '../lib/pyodide/pyodide.js';
var INDEX_URL = '../lib/pyodide/';
var PYODIDE_PACKAGE_CDN = 'https://cdn.jsdelivr.net/pyodide/v0.26.2/full/';
var _nativeFetch = self.fetch.bind(self);
var _localWheels = { 'micropip-0.6.0-py3-none-any.whl': true, 'packaging-23.2-py3-none-any.whl': true };
/* Mirrors the bundled pyodide-lock.json package keys (Pyodide 0.26.2). */
var PYODIDE_BUILT_PACKAGES = new Set(('aiohttp aiohttp-tests aiosignal altair annotated-types annotated-types-tests asciitree astropy astropy-iers-data astropy-iers-data-tests asttokens async-timeout atomicwrites attrs autograd autograd-tests awkward-cpp b2d bcrypt beautifulsoup4 beautifulsoup4-tests biopython bitarray bitarray-tests bitstring bleach bokeh boost-histogram brotli cachetools cartopy cartopy-tests cbor-diag certifi cffi cffi-example cftime charset-normalizer clarabel click cligj cloudpickle cmyt cmyt-tests colorspacious contourpy coolprop coolprop-tests coverage cpp-exceptions-test cpp-exceptions-test2 cramjam crc32c cryptography cssselect cvxpy-base cvxpy-base-tests cycler cysignals cytoolz cytoolz-tests decorator demes deprecation distlib docutils duckdb ewah-bool-utils ewah-bool-utils-tests exceptiongroup executing fastparquet fiona fiona-tests fonttools fpcast-test freesasa frozenlist fsspec fsspec-tests future future-tests galpy gdal gensim gensim-tests geopandas geopandas-tests geos gmpy2 gsw gsw-tests h5py h5py-tests hashlib html5lib idna igraph imageio iniconfig ipython ipython-tests jedi jedi-tests jinja2 joblib joblib-tests jsonschema jsonschema-specifications jsonschema-specifications-tests jsonschema-tests kiwisolver lakers-python lazy-loader lazy-loader-tests lazy-object-proxy libcst libcst-tests libhdf5 libheif libmagic libnetcdf lightgbm logbook lxml lzma markupsafe matplotlib matplotlib-inline matplotlib-pyodide matplotlib-tests memory-allocator micropip mmh3 mne mne-tests more-itertools mpmath mpmath-tests msgpack msgspec msprime multidict munch mypy mypy-tests netcdf4 networkx networkx-tests newick nh3 nlopt nltk nltk-tests numcodecs numcodecs-tests numpy numpy-tests openblas opencv-python openssl optlang optlang-tests orjson packaging pandas pandas-tests parso patsy patsy-tests peewee peewee-tests pillow pillow-heif pkgconfig pluggy pplpy primecountpy prompt-toolkit protobuf pure-eval py pyclipper pycparser pycryptodome pycryptodome-tests pydantic pydantic-core pydecimal pydoc-data pyerfa pyerfa-tests pygame-ce pygame-ce-tests pygments pyheif pyiceberg pyinstrument pynacl pyodide-http pyparsing pyproj pyrsistent pysam pyshp pytest pytest-asyncio pytest-benchmark python-dateutil python-flint python-magic python-sat python-solvespace pytz pywavelets pywavelets-tests pyxel pyxirr pyyaml rebound reboundx referencing referencing-tests regex regex-tests requests retrying rich river river-tests robotraconteur rpds-py ruamel-yaml rust-panic-test scikit-image scikit-image-tests scikit-learn scikit-learn-tests scipy scipy-tests screed screed-tests setuptools shapely shapely-tests sharedlib-test sharedlib-test-py simplejson simplejson-tests sisl sisl-tests six smart-open sortedcontainers soupsieve sourmash sparseqr sqlalchemy sqlalchemy-tests sqlite3 ssl stack-data statsmodels statsmodels-tests strictyaml suitesparse svgwrite swiglpk sympy sympy-tests tblib termcolor test texttable threadpoolctl tomli tomli-w toolz toolz-tests tqdm traitlets traitlets-tests traits traits-tests tskit typing-extensions tzdata uncertainties uncertainties-tests unyt unyt-tests urllib3 wcwidth webencodings wordcloud wrapt xarray xarray-tests xgboost xlrd xxhash xyzservices xyzservices-tests yarl yt zarr zarr-tests zengl zstandard').split(' '));
/* The interpreter/stdlib stay bundled locally. If a Pyodide wheel is not in
   this repository, fetch that version-matched wheel from the official Pyodide
   package CDN. The browser may cache it; package installs need internet once.

   v5 CRITICAL FIX — TWO root causes made every package install a silent
   no-op ("pip install" said ✓ while site-packages stayed EMPTY and
   "No module named 'requests'" never went away):
     1. Pyodide 0.26 fetches wheels as `URL` OBJECTS (resource.href), not
        strings — the old shim only read `resource.url`, got '' for every
        URL-object fetch, so its redirect never fired and the fetch hit a
        404 under the local index (the wheels ship without the repo).
     2. Relative fetch URLs were resolved against the WORKER's own path
        (js/cs/…) instead of the Pyodide index.
   Both fixed: URL objects / Requests / strings all normalise to an absolute
   URL, relative paths resolve against the Pyodide index, and any wheel that
   is not physically bundled is transparently fetched from the version-matched
   official CDN (the lockfile sha256 integrity check still applies — the CDN
   wheels are byte-identical to the ones the lockfile pins). */
self.fetch = function (resource, init) {
  var raw;
  try {
    if (typeof resource === 'string') raw = resource;
    else if (resource && typeof resource.href === 'string') raw = resource.href;      /* URL object */
    else if (resource && typeof resource.url === 'string') raw = resource.url;        /* Request object */
    else raw = String(resource || '');
  } catch (e) { raw = ''; }
  try {
    var base = new URL(INDEX_URL, self.location.href);
    var u = null;
    try { u = new URL(raw, base); } catch (e2) { u = null; }
    if (u) {
      var file = u.pathname.split('/').pop();
      var onLocalIndex = u.origin === base.origin && u.pathname.indexOf(base.pathname) === 0;
      var isRelative = !/^[a-z][a-z0-9+.-]*:/i.test(raw) && raw.charAt(0) !== '/';
      var isWheel = /\.(?:whl|tar)$/.test(file);
      if (isWheel && !_localWheels[file] && (isRelative || onLocalIndex)) {
        return _nativeFetch(PYODIDE_PACKAGE_CDN + encodeURIComponent(file), init);
      }
    }
  } catch (e3) { /* non-URL resources use the normal fetch path */ }
  return _nativeFetch(resource, init);
};
var PYODIDE_PACKAGE_ALIASES = { pil: 'pillow', bs4: 'beautifulsoup4', sklearn: 'scikit-learn', cv2: 'opencv-python' };
var pyodide = null;
var booting = false;
/* v5 — packages successfully loaded in THIS worker instance. A memo, not
   the source of truth: the main thread persists the install list and
   re-installs everything after a restart, so `import requests` keeps working
   even after Stop / a timeout kill / a page reload. */
var installedPackages = {};
var httpPatchApplied = false;
/* Packages that talk HTTP once installed — after loading any of these we
   apply the pyodide-http patch so requests/urllib actually reach the web
   through the browser (the sandbox forbids raw sockets). */
var NETWORK_PATCH_SET = { requests: 1, urllib3: 1, 'pyodide-http': 1, aiohttp: 1 };
var stdinLines = [];
var stdinIdx = 0;
var currentId = null;
var startTime = 0;
var outputChars = 0;
var outputLines = 0;
var outputLimited = false;
var outputLimitNoticeSent = false;
var MAX_RUN_OUTPUT_CHARS = 200000;
var MAX_RUN_OUTPUT_LINES = 5000;

function emitRunOutput(text, stream) {
  if (currentId == null || outputLimited) return;
  var value = String(text == null ? '' : text);
  if (outputLines >= MAX_RUN_OUTPUT_LINES || outputChars >= MAX_RUN_OUTPUT_CHARS) {
    outputLimited = true;
    if (!outputLimitNoticeSent) {
      outputLimitNoticeSent = true;
      send({
        type: 'output',
        id: currentId,
        text: '\n… Output was stopped at the browser limit (5,000 lines / 200,000 characters) to keep the runtime responsive.\n',
        stream: 'stderr'
      });
    }
    return;
  }
  var remaining = MAX_RUN_OUTPUT_CHARS - outputChars;
  var chunk = value.slice(0, remaining);
  outputLines += 1;
  outputChars += chunk.length;
  if (chunk) send({ type: 'output', id: currentId, text: chunk, stream: stream });
  if (chunk.length < value.length) {
    outputLimited = true;
    if (!outputLimitNoticeSent) {
      outputLimitNoticeSent = true;
      send({
        type: 'output',
        id: currentId,
        text: '\n… Output was stopped at the browser limit (5,000 lines / 200,000 characters) to keep the runtime responsive.\n',
        stream: 'stderr'
      });
    }
  }
}

/* ---- interactive stdin shared buffer (created on the main thread) ---- */
var IAB_I32 = null;   /* Int32Array view: [0]=state, [1]=byte length */
var IAB_U8 = null;    /* Uint8Array view: line bytes from offset 8 */
var IAB_DECODER = (typeof TextDecoder !== 'undefined') ? new TextDecoder() : null;
var IAB_STATE_IDLE = 0, IAB_STATE_REQUEST = 1, IAB_STATE_READY = 2, IAB_STATE_CANCEL = 3;
var IAB_BYTE_OFFSET = 8;
var IAB_MAX_BYTES = 16384 - IAB_BYTE_OFFSET;

function iabBind(sab) {
  try {
    console.log('[Nerdlyy stdin] iabBind', !!sab, typeof SharedArrayBuffer, typeof Atomics);
    if (!sab || typeof Atomics === 'undefined' || typeof Int32Array === 'undefined') return;
    IAB_I32 = new Int32Array(sab);
    IAB_U8 = new Uint8Array(sab);
    Atomics.store(IAB_I32, 0, IAB_STATE_IDLE);
    Atomics.store(IAB_I32, 1, 0);
  } catch (e) { IAB_I32 = null; IAB_U8 = null; }
}

/* Blocking wait for one line typed in the terminal. Returns the line WITHOUT
   the trailing newline (the caller appends '\n' for CPython's readline), or
   null when the student cancelled the input. `prompt` is shown INLINE in the
   terminal input row ("Enter age: ▍") — exactly like a real terminal. */
function iabWaitForLine(runId, prompt) {
  Atomics.store(IAB_I32, 0, IAB_STATE_REQUEST);
  Atomics.store(IAB_I32, 1, 0);
  send({ type: 'input-request', id: runId, prompt: String(prompt || '') });
  for (;;) {
    var state = Atomics.load(IAB_I32, 0);
    if (state === IAB_STATE_READY) {
      var len = Atomics.load(IAB_I32, 1);
      if (len < 0 || len > IAB_MAX_BYTES) len = 0;
      var line = '';
      try {
        /* TextDecoder.decode() REJECTS views over a SharedArrayBuffer
           ("value must not be shared") — copy the bytes into a plain
           Uint8Array before decoding, or every line silently becomes ''. */
        var chunk = new Uint8Array(len);
        chunk.set(IAB_U8.subarray(IAB_BYTE_OFFSET, IAB_BYTE_OFFSET + len));
        line = IAB_DECODER ? IAB_DECODER.decode(chunk) : String.fromCharCode.apply(null, chunk);
      } catch (e) { line = ''; }
      Atomics.store(IAB_I32, 0, IAB_STATE_IDLE);
      return line;
    }
    if (state === IAB_STATE_CANCEL) {
      Atomics.store(IAB_I32, 0, IAB_STATE_IDLE);
      send({ type: 'input-cancelled', id: runId });
      return null;
    }
    var woken = Atomics.wait(IAB_I32, 0, state, 120);
    if (woken === 'not-equal' || woken === 'ok') {
      /* loop re-reads the fresh state — also covers a missed notify */
    }
    /* 'timed-out': re-check the state word (cheap) and keep waiting; the
       Stop button kills this worker outright, so no other exit is needed. */
  }
}

function send(msg) { self.postMessage(msg); }

function formatError(err) {
  var msg = String((err && (err.message || err)) || err);
  /* Strip Pyodide/stdlib internals from tracebacks so students see THEIR frames. */
  var lines = msg.split('\n');
  var out = [];
  for (var i = 0; i < lines.length; i++) {
    var ln = lines[i];
    if (ln.indexOf('/lib/python3') >= 0 && ln.indexOf('File "') >= 0) continue;
    if (ln.indexOf('pyodide.asm') >= 0 || ln.indexOf('_pyodide') >= 0) continue;
    if (ln.indexOf('CodeRunner') >= 0 || ln.indexOf('coroutine = eval') >= 0 || ln.indexOf('await coroutine') >= 0) continue;
    if (ln.indexOf('exec(self.code') >= 0 || ln.indexOf('run_async') >= 0 && ln.indexOf('File "') >= 0) continue;
    if (/^\s*\^+\s*$/.test(ln)) continue;                 /* caret source pointers of stripped frames */
    if (ln.indexOf('File "<exec>", line') >= 0) ln = ln.replace('<exec>', '<your code>');
    if (ln.indexOf('File "<string>"') >= 0) ln = ln.replace('File "<string>"', 'File "<your code>"');
    /* the import machinery + sandbox finder frames between the user's import
       and our raise add pure noise — collapse the whole middle section */
    if (/File "<frozen importlib[^"]*>", line \d+/.test(ln)) continue;
    if (/File "<(your code|exec)>", line \d+, in (find_spec|_blocked|_nerdlyy)/.test(ln)) continue;
    if (/^Traceback \(most recent call last\):$/.test(ln) && out.length && out[out.length - 1] === '') {
      /* drop a duplicate traceback header after stripped internals */
      if (msg.indexOf(ln) !== msg.lastIndexOf(ln)) continue;
    }
    out.push(ln);
  }
  /* collapse leading blank run */
  while (out.length && !out[0].trim()) out.shift();
  while (out.length && !out[out.length - 1].trim()) out.pop();
  var text = out.join('\n');
  if (!text) text = String(msg);
  if (text.indexOf('EOFError') >= 0) {
    text += '\n\nHint: your code called input() but there was no more input to read.\n' +
            'In challenges, each test feeds the exact input listed under "Test input".';
  }
  return text;
}

/* ---------------------------------------------------------------- safety --
   Pure-Python sandbox shim. Injected right after boot so it exists before
   the FIRST character of user code runs. Kept as a standalone string so it
   is easy to audit: nothing here touches the DOM, the network or the host. */
var SAFETY_SHIM = [
  '# Nerdlyy sandbox shim - everything lives inside _nerdlyy_install() so the',
  '# hooks survive pyodide.globals.clear() (closures + sys refs survive;',
  '# module-level names would not).',
  'def _nerdlyy_install():',
  '    import sys',
  '    import os',
  '',
  '    _CLS = type("NerdlyyBlocked", (PermissionError,),',
  '                {"__doc__": "Raised when student code asks for real system access."})',
  "    _MSG = (",
  "        \"Blocked for safety: '{name}' needs real operating-system access, \"",
  '        "and a web page can never touch your real computer (no processes, no shell, no hardware).\\n\\n"',
  '        "What you CAN use in Nerdlyy:\\n"',
  '        "  - the pure-Python standard library: math, random, json, re, datetime, collections, itertools, heapq, string, time, statistics, os.path\\n"',
  '        "  - text files in the in-memory sandbox filesystem (they disappear when the engine restarts)\\n"',
  '        "  - pure-Python packages from the Packages button in the toolbar (micropip)\\n"',
  '        "  - HTTP(S) requests through requests / urllib (routed through the browser;\\n"',
  '        "    the target server must allow cross-origin access — CORS)\\n"',
  '        "  - raw network sockets are disabled by design in a web page."',
  '    )',
  '    _PLATFORM_MSG = (',
  '        "\'{name}\' is not available in the browser engine — it needs a real "',
  '        "operating system (this is normal for browser Python, not a bug in your code)."',
  '    )',
  '    _OS_EVENTS = frozenset({',
  '        "os.system", "os.exec", "os.posix_spawn", "os.spawn", "os.startfile",',
  '        "subprocess.Popen", "pty.spawn",',
  '    })',
  '    _NET_EVENTS = frozenset({',
  '        "socket.connect", "socket.bind", "socket.listen", "socket.getaddrinfo",',
  '        "socket.sethostname",',
  '    })',
  '    _BLOCKED_MODULES = frozenset({',
  '        "subprocess", "ctypes", "multiprocessing", "pty", "tty",',
  '    })',
  '    # Platform-only stdlib modules the browser engine does not really have.',
  '    # They raise ModuleNotFoundError (an ImportError subclass!) instead of',
  '    # PermissionError, because the stdlib imports them inside try/except',
  '    # ImportError fallback chains (mimetypes -> winreg, urllib3 -> mimetypes);',
  '    # a PermissionError there broke the whole requests import chain.',
  '    _PLATFORM_MODULES = frozenset({',
  '        "fcntl", "termios", "resource", "syslog", "pwd", "grp", "crypt",',
  '        "dbus", "winreg",',
  '    })',
  '',
  '    _HOOK_EVENTS = frozenset({"sys.addaudithook"})',
  '    _HOOK_MSG = ("Blocked for safety: programs cannot install audit hooks in the "',
  '        "Nerdlyy sandbox — this keeps the safety guarantees intact for every run.")',
  '',
  '    def _nerdlyy_audit(event, args):',
  '        if event in _OS_EVENTS:',
  '            raise _CLS(_MSG.format(name=event + "()"))',
  '        if event in _NET_EVENTS:',
  '            raise _CLS(_MSG.format(name="raw network sockets"))',
  '        if event in _HOOK_EVENTS:',
  '            raise _CLS(_HOOK_MSG)',
  '',
  '    class _NerdlyyFinder:',
  '        """Meta-path import hook: system modules fail fast, with a reason."""',
  '        def find_spec(self, fullname, path=None, target=None):',
  '            root = fullname.split(".")[0]',
  '            if root in _BLOCKED_MODULES:',
  '                raise _CLS(_MSG.format(name=fullname))',
  '            if root in _PLATFORM_MODULES:',
  '                raise ModuleNotFoundError(_PLATFORM_MSG.format(name=fullname))',
  '            return None',
  '',
  '    def _nerdlyy_make_blocked(fname):',
  '        def _blocked(*_a, **_k):',
  '            raise _CLS(_MSG.format(name="os." + fname))',
  '        _blocked.__name__ = fname',
  '        return _blocked',
  '',
  '    try:',
  '        sys.addaudithook(_nerdlyy_audit)',
  '    except Exception:',
  '        pass',
  '    try:',
  '        sys.meta_path.insert(0, _NerdlyyFinder())',
  '    except Exception:',
  '        pass',
  '    for _n in ("system", "popen", "execv", "execve", "execvp", "execvpe",',
  '               "spawnv", "spawnve", "spawnvp", "spawnvpe", "posix_spawn",',
  '               "fork", "forkpty", "startfile"):',
  '        try:',
  '            setattr(os, _n, _nerdlyy_make_blocked(_n))',
  '        except Exception:',
  '            pass',
  '',
  '    # Pyodide pre-imports some system modules at boot (subprocess, ...),',
  '    # which would bypass the import blocker. Evict them so any LATER',
  '    # "import subprocess" re-enters the finder and gets our explanation.',
  '    for _m in list(sys.modules):',
  '        try:',
  '            if _m.split(".")[0] in _BLOCKED_MODULES or _m.split(".")[0] in _PLATFORM_MODULES:',
  '                del sys.modules[_m]',
  '        except Exception:',
  '            pass',
  '',
  '_nerdlyy_install()',
  'del _nerdlyy_install',
  ''
].join('\n');

/* Detects "pip install …" typed as (bad) Python or as a Jupyter magic. */
var PIP_RE = /(^|\n)\s*(?:!|%)\s*pip\b|(^|\n)\s*pip\s+(?:install|uninstall)\b/;
var PIP_HINT = [
  '"pip install" is a terminal command — it is not Python code.',
  '',
  'To install a package in the Nerdlyy Playground:',
  '  1. Click the Packages button in the toolbar (top right).',
  '  2. Type the package name (for example: rich, pyfiglet, sympy).',
  '  3. Press Install — pure-Python wheels come from PyPI via micropip.',
  '',
  'Common scientific packages can be loaded from the version-matched Pyodide',
  'package catalog; compatible pure-Python wheels can be installed from PyPI.',
  'Package downloads require an internet connection the first time they are used.'
].join('\n');

/* v5 — packages that ship with the bundled Pyodide distribution load
   AUTOMATICALLY when student code imports them, so "import requests",
   "import numpy", "import cv2" … just work (also right after an engine
   restart, because the main thread re-installs the remembered list).
   Generated from the bundled pyodide-lock.json — import root → package. */
var PYODIDE_IMPORT_MAP = {
  "Bio":'biopython', "BioSQL":'biopython', "CoolProp":'coolprop', "Crypto":'pycryptodome', "IPython":'ipython',
  "PIL":'pillow', "RobotRaconteur":'robotraconteur', "_distutils_hack":'setuptools',
  "_pyrsistent_version":'pyrsistent', "_pytest":'pytest', "_yaml":'pyyaml', "_zengl":'zengl',
  "aiohttp":'aiohttp', "aiosignal":'aiosignal', "altair":'altair', "annotated_types":'annotated-types',
  "asciitree":'asciitree', "astropy":'astropy', "astropy_iers_data":'astropy-iers-data', "asttokens":'asttokens',
  "async_timeout":'async-timeout', "atomicwrites":'atomicwrites', "attr":'attrs', "attrs":'attrs',
  "autograd":'autograd', "awkward_cpp":'awkward-cpp', "b2d":'b2d', "bcrypt":'bcrypt', "bigtests":'screed',
  "bitarray":'bitarray', "bitstring":'bitstring', "bleach":'bleach', "bokeh":'bokeh',
  "boost_histogram":'boost-histogram', "brotli":'brotli', "bs4":'beautifulsoup4', "cachetools":'cachetools',
  "cartopy":'cartopy', "cbor_diag":'cbor-diag', "certifi":'certifi', "cffi":'cffi',
  "cffi_example":'cffi-example', "cftime":'cftime', "charset_normalizer":'charset-normalizer',
  "clarabel":'clarabel', "click":'click', "cligj":'cligj', "cloudpickle":'cloudpickle', "cmyt":'cmyt',
  "colorspacious":'colorspacious', "contourpy":'contourpy', "coverage":'coverage',
  "cpp-exceptions-test2":'cpp-exceptions-test2', "cramjam":'cramjam', "crc32c":'crc32c',
  "cryptography":'cryptography', "cssselect":'cssselect', "cv2":'opencv-python', "cvxpy":'cvxpy-base',
  "cycler":'cycler', "cysignals":'cysignals', "cytoolz":'cytoolz', "dateutil":'python-dateutil',
  "decorator":'decorator', "demes":'demes', "deprecation":'deprecation', "distlib":'distlib',
  "docutils":'docutils', "duckdb":'duckdb', "erfa":'pyerfa', "ewah_bool_utils":'ewah-bool-utils',
  "exceptiongroup":'exceptiongroup', "executing":'executing', "fastparquet":'fastparquet', "fiona":'fiona',
  "flint":'python-flint', "fontTools":'fonttools', "fpcast_test":'fpcast-test', "freesasa":'freesasa',
  "frozenlist":'frozenlist', "fsspec":'fsspec', "future":'future', "galpy":'galpy', "gensim":'gensim',
  "geopandas":'geopandas', "gmpy2":'gmpy2', "google":'protobuf', "gsw":'gsw', "h5py":'h5py',
  "html5lib":'html5lib', "idna":'idna', "igraph":'igraph', "imageio":'imageio', "iniconfig":'iniconfig',
  "isympy":'sympy', "jedi":'jedi', "jinja2":'jinja2', "joblib":'joblib', "jsonschema":'jsonschema',
  "jsonschema_specifications":'jsonschema-specifications', "kiwisolver":'kiwisolver', "lakers":'lakers-python',
  "lazy_loader":'lazy-loader', "lazy_object_proxy":'lazy-object-proxy', "libcst":'libcst', "lightgbm":'lightgbm',
  "logbook":'logbook', "lxml":'lxml', "magic":'python-magic', "markupsafe":'markupsafe',
  "matplotlib":'matplotlib', "matplotlib-inline":'matplotlib-inline', "matplotlib_pyodide":'matplotlib-pyodide',
  "memory_allocator":'memory-allocator', "micropip":'micropip', "mmh3":'mmh3', "mne":'mne',
  "more_itertools":'more-itertools', "mpl_toolkits":'matplotlib', "mpmath":'mpmath', "msgpack":'msgpack',
  "msgspec":'msgspec', "msprime":'msprime', "multidict":'multidict', "munch":'munch', "mypy":'mypy',
  "mypyc":'mypy', "nacl":'pynacl', "netCDF4":'netcdf4', "networkx":'networkx', "newick":'newick', "nh3":'nh3',
  "nlopt":'nlopt', "nltk":'nltk', "numcodecs":'numcodecs', "numpy":'numpy', "optlang":'optlang',
  "orjson":'orjson', "packaging":'packaging', "pandas":'pandas', "parso":'parso', "patsy":'patsy',
  "peewee":'peewee', "pillow_heif":'pillow-heif', "pkg_resources":'setuptools', "pkgconfig":'pkgconfig',
  "pluggy":'pluggy', "ppl":'pplpy', "primecountpy":'primecountpy', "prompt_toolkit":'prompt-toolkit',
  "pure_eval":'pure-eval', "py":'py', "pyclipper":'pyclipper', "pycparser":'pycparser', "pydantic":'pydantic',
  "pydantic_core":'pydantic-core', "pygame":'pygame-ce', "pygments":'pygments', "pyheif":'pyheif',
  "pyiceberg":'pyiceberg', "pyinstrument":'pyinstrument', "pylab":'matplotlib', "pyodide_http":'pyodide-http',
  "pyparsing":'pyparsing', "pyproj":'pyproj', "pyrsistent":'pyrsistent', "pysam":'pysam', "pysat":'python-sat',
  "pytest":'pytest', "pytest_asyncio":'pytest-asyncio', "pytest_benchmark":'pytest-benchmark',
  "python_solvespace":'python-solvespace', "pytz":'pytz', "pywt":'pywavelets', "pyxel":'pyxel',
  "pyxirr":'pyxirr', "rebound":'rebound', "reboundx":'reboundx', "referencing":'referencing', "regex":'regex',
  "requests":'requests', "retrying":'retrying', "rich":'rich', "river":'river', "rpds":'rpds-py',
  "ruamel":'ruamel-yaml', "rust-panic-test":'rust-panic-test', "scipy":'scipy', "screed":'screed',
  "setuptools":'setuptools', "shapefile":'pyshp', "shapely":'shapely', "sharedlib_test":'sharedlib-test-py',
  "simplejson":'simplejson', "sisl":'sisl', "sisl_toolbox":'sisl', "six":'six', "skimage":'scikit-image',
  "sklearn":'scikit-learn', "smart_open":'smart-open', "sortedcontainers":'sortedcontainers',
  "soupsieve":'soupsieve', "sourmash":'sourmash', "sparseqr":'sparseqr', "sqlalchemy":'sqlalchemy',
  "stack_data":'stack-data', "statsmodels":'statsmodels', "strictyaml":'strictyaml', "svgwrite":'svgwrite',
  "swiglpk":'swiglpk', "sympy":'sympy', "tblib":'tblib', "termcolor":'termcolor', "texttable":'texttable',
  "threadpoolctl":'threadpoolctl', "tlz":'toolz', "tomli":'tomli', "tomli_w":'tomli-w', "toolz":'toolz',
  "tqdm":'tqdm', "traitlets":'traitlets', "traits":'traits', "tskit":'tskit',
  "typing_extensions":'typing-extensions', "tzdata":'tzdata', "uncertainties":'uncertainties', "unyt":'unyt',
  "urllib3":'urllib3', "wcwidth":'wcwidth', "webencodings":'webencodings', "wordcloud":'wordcloud',
  "wrapt":'wrapt', "xarray":'xarray', "xgboost":'xgboost', "xlrd":'xlrd', "xxhash":'xxhash',
  "xyzservices":'xyzservices', "yaml":'pyyaml', "yarl":'yarl', "yt":'yt', "zarr":'zarr', "zengl":'zengl',
  "zstandard":'zstandard'
};


var UNKNOWN_MODULE_HINT = function (root) {
  return 'Hint: the sandbox has no module called "' + root + '". ' +
    'If it is a pure-Python package, install it from the Packages button in the toolbar ' +
    '(or type \'pip install ' + root + '\' in the terminal), then run again. ' +
    'Packages that ship with the bundled catalog (numpy, requests, pandas, sympy, cv2, …) load automatically.';
};

function notice(id, text) {
  /* Terminal-only progress line. Travels as its own message type so the main
     thread can show it WITHOUT capturing it as judged stdout. */
  send({ type: 'notice', id: id, text: text });
}

/* Resolve any user-typed package name to the name the catalog knows:
   "PIL"→pillow, "cv2"→opencv-python, "yaml"→pyyaml, "sklearn"→scikit-learn. */
function resolvePkgName(raw) {
  var name = String(raw || '').toLowerCase().replace(/_/g, '-').split(/[=<>!~\[]/)[0].trim();
  name = PYODIDE_PACKAGE_ALIASES[name] || name;
  if (!PYODIDE_BUILT_PACKAGES.has(name) && PYODIDE_IMPORT_MAP[name] && PYODIDE_BUILT_PACKAGES.has(PYODIDE_IMPORT_MAP[name])) {
    name = PYODIDE_IMPORT_MAP[name];
  }
  return name;
}

/* Install one spec ("requests", "rich==13.4.2", "pyfiglet") with memoization.
   Catalog packages use loadPackage; everything else goes through micropip.
   Python-level output during the install is routed to `sink` so it can never
   pollute judged stdout. The CALLER restores the normal IO bindings. */
function installOne(spec, sink) {
  var log = sink || function () {};
  var packageName = resolvePkgName(spec);
  if (installedPackages[packageName]) return Promise.resolve();
  pyodide.setStdout({ batched: function (s) { log(s); } });
  pyodide.setStderr({ batched: function (s) { log(s); } });
  var useCatalog = PYODIDE_BUILT_PACKAGES.has(packageName);
  var p = useCatalog
    ? pyodide.loadPackage(packageName)
    : pyodide.loadPackage('micropip').then(function () {
        return pyodide.runPythonAsync(
          'import micropip as _mp\nawait _mp.install("' + String(spec).replace(/["\\]/g, '') + '")\ndel _mp'
        );
      });
  return p.then(function () {
    installedPackages[packageName] = true;
    installedPackages[resolvePkgName(spec).split(/[=<>!~\[]/)[0]] = true;
    if (NETWORK_PATCH_SET[packageName]) return ensureHttpPatch();
  });
}

/* requests/urllib work in a browser only after the pyodide-http patch. */
function ensureHttpPatch() {
  if (httpPatchApplied) return Promise.resolve();
  return pyodide.loadPackage('pyodide-http').then(function () {
    return pyodide.runPythonAsync(
      'try:\n' +
      '    from pyodide_http import patch_all as _ny_patch\n' +
      '    _ny_patch()\n' +
      '    del _ny_patch\n' +
      'except Exception:\n' +
      '    pass\n'
    );
  }).then(function () {
    httpPatchApplied = true;
    installedPackages['pyodide-http'] = true;
  }).catch(function () { /* offline: network packages stay unpatched, runs still work */ });
}

/* Extracts "requests" from "… ModuleNotFoundError: No module named 'requests'"
   when that module is available in the bundled catalog and not loaded yet. */
function missingCatalogModule(errText) {
  var m = /No module named '([^']+)'/.exec(String(errText || ''));
  if (!m) return null;
  var root = String(m[1]).split('.')[0];
  var pkg = PYODIDE_IMPORT_MAP[root];
  if (!pkg || installedPackages[pkg]) return null;
  return { mod: root, pkg: pkg };
}

/* ---- builtins.input() override (prompt routing + clean judged output) ----

   WHY: CPython's input(prompt) writes the prompt into sys.stdout. In the
   browser terminal the prompt then arrives glued to the NEXT printed text
   ("Enter a numberOdd") and — much worse — it pollutes the captured stdout
   of judged challenge runs, so a correct solution that writes
   input("Enter a number") failed every exact-output test forever.

   HOW: a tiny Python shim replaces builtins.input with a version that hands
   the prompt to THIS JS bridge. The bridge decides where the prompt goes:
     • pre-fed line available  → consume it instantly and emit an
       'input-echo' transcript line ("Enter age: 13") via input-echo, which
       is displayed in the terminal but NEVER captured as judged stdout.
     • interactive (SAB page)  → send input-request carrying the prompt; the
       terminal opens its input row with the prompt INLINE; the typed echo is
       drawn by the row itself (no duplicate transcript here).
     • dry non-interactive    → emit the bare prompt as input-echo, then EOF
       (the shim raises the familiar EOFError).
   Direct sys.stdin reads keep using the classic provider below, so
   sys.stdin.read()/readline() semantics are untouched. */
function nerdlyyInput(promptText) {
  console.log('[Nerdlyy stdin] nerdlyyInput', { stdinIdx: stdinIdx, lines: stdinLines.length, interactive: stdinInteractive, iab: !!IAB_I32 });
  var prompt = String(promptText == null ? '' : promptText);
  if (stdinIdx < stdinLines.length) {
    /* A pre-fed value is available — a real terminal would print the prompt
       and read the piped line instantly, so we show both, glued. */
    var value = stdinLines[stdinIdx++];
    send({ type: 'input-echo', id: currentId, text: prompt + value + '\n' });
    return value;
  }
  var live = stdinInteractive && !!IAB_I32;
  if (live) {
    /* No pre-fed line left: the program is now really waiting for the
       student. The terminal input row opens with the prompt INLINE. The
       row itself draws the "prompt + typed line" transcript on Enter, so
       no input-echo is sent on this path. */
    var typed = iabWaitForLine(currentId, prompt);
    return typed == null ? null : typed;
  }
  /* Dry non-interactive run (judged tests, lesson examples): show the bare
     prompt in the transcript, then EOF. Judged stdout stays untouched. */
  if (prompt) send({ type: 'input-echo', id: currentId, text: prompt });
  return null; /* → the shim raises EOFError('EOF when reading a line') */
}

/* Injected at boot AFTER _nerdlyy_input_js is pinned into pyodide.globals.
   The JS bridge is captured into a CLOSURE (not a module global) so it
   survives pyodide.globals.clear() — the same trick the safety shim uses. */
var INPUT_SHIM = [
  '# Nerdlyy input shim - routes input() prompts to the terminal UI and keeps',
  '# them OUT of sys.stdout, so judged output is never polluted by prompts.',
  'def _nerdlyy_input_install():',
  '    import builtins as _b',
  '    _js_input = _nerdlyy_input_js   # closure cell - survives globals.clear()',
  '    def _nerd_input(prompt=\'\'):',
  '        v = _js_input(str(prompt))',
  '        if v is None:',
  '            raise EOFError("EOF when reading a line")',
  '        return v',
  '    _b.input = _nerd_input',
  '    # v6.1: the built-in exit()/quit() CLOSE sys.stdin. Every run shares one interpreter,',
  '    # so after one exit() call, sys.stdin.read()/readline() failed in all later runs',
  '    # ("I/O operation on closed file"). These versions just raise SystemExit.',
  '    class _NerdQuit:',
  '        def __init__(self, name):',
  '            self._name = name',
  '        def __repr__(self):',
  '            return \'Use \' + self._name + \'() or Ctrl-D (i.e. EOF) to exit\'',
  '        def __call__(self, code=None):',
  '            raise SystemExit(code)',
  '    _b.exit = _NerdQuit(\'exit\')',
  '    _b.quit = _NerdQuit(\'quit\')',
  '_nerdlyy_input_install()',
  'del _nerdlyy_input_install',
  ''
].join('\n');

function makeStdinProvider(interactive) {
  stdinIdx = 0;
  var live = !!interactive && !!IAB_I32;
  return function () {
    if (stdinIdx < stdinLines.length) {
      var line = stdinLines[stdinIdx++];
      return line + '\n';
    }
    if (live) {
      /* Pre-fed lines exhausted → block until the student types a line in
         the terminal (exactly like VS Code's integrated terminal). */
      var typed = iabWaitForLine(currentId);
      if (typed == null) return null;  /* cancelled → EOF → friendly EOFError */
      return typed + '\n';
    }
    /* v6.1: end-of-input must be null. An EMPTY STRING is read by Pyodide as one more blank
       line, so sys.stdin.read(), sys.stdin.readlines() and `for line in sys.stdin` never
       reached the end and ran until the 12-second limit. input() was not affected (it has
       its own path above) and still raises EOFError. */
    return null;
  };
}

function prepareStdin(raw) {
  var s = String(raw == null ? '' : raw);
  var lines = s.split('\n');
  /* v6.1: only the FINAL newline is a terminator. It used to strip every trailing empty
     string, so the input "1\n\n" (a number, then a blank line) lost its blank line and
     the program's second input() hit end-of-input. A blank line before it is real input. */
  if (lines.length && lines[lines.length - 1] === '') lines.pop();
  return lines;
}

var stdinInteractive = false;

function bindIO(interactive) {
  if (typeof interactive === 'boolean') stdinInteractive = !!interactive;
  pyodide.setStdout({ batched: function (s) {
    emitRunOutput(String(s) + '\n', 'stdout');
  } });
  pyodide.setStderr({ batched: function (s) {
    emitRunOutput(String(s) + '\n', 'stderr');
  } });
  pyodide.setStdin({ stdin: makeStdinProvider(stdinInteractive), isatty: false });
}

function boot(msg) {
  console.log('[Nerdlyy stdin] boot', { hasSab: !!(msg && msg.sab) });
  if (pyodide || booting) return;
  if (msg && msg.sab) iabBind(msg.sab);
  booting = true;
  var loadedFrom = '';
  try {
    importScripts(PYODIDE_URL);
    loadedFrom = 'local';
  } catch (localErr) {
    /* The bundled engine files are missing from this deployment (or failed to
       parse). Fall back to the version-matched official Pyodide CDN build so
       the IDE still works — package wheels already come from there too. */
    try {
      self.importScripts(PYODIDE_PACKAGE_CDN + 'pyodide.js');
      INDEX_URL = PYODIDE_PACKAGE_CDN;
      loadedFrom = 'cdn';
    } catch (cdnErr) {
      booting = false;
      send({
        type: 'boot-error',
        error: 'Could not load the Python engine.\n' +
          'Tried the bundled copy at ' + PYODIDE_URL + ' (' + (localErr && localErr.message || localErr) + ')\n' +
          'and the CDN copy at ' + PYODIDE_PACKAGE_CDN + ' (' + (cdnErr && cdnErr.message || cdnErr) + ').\n' +
          'Re-upload the js/lib/pyodide/ folder, or check the internet connection.'
      });
      return;
    }
  }
  if (typeof loadPyodide !== 'function') {
    booting = false;
    send({ type: 'boot-error', error: 'Python engine files are missing from ' + INDEX_URL + '.' });
    return;
  }
  loadPyodide({ indexURL: INDEX_URL }).then(function (py) {
    pyodide = py;
    // micropip's import graph includes compatibility modules that may probe
    // subprocess. Warm it while the runtime is still unrestricted, then the
    // safety shim can evict subprocess from sys.modules so learner code still
    // receives the normal friendly sandbox denial.
    return pyodide.loadPackage('micropip')
      .then(function () { pyodide.runPython('import micropip'); })
      .catch(function (error) {
        console.warn('[Nerdlyy Python] micropip warm-up failed; package installs may be unavailable.', error);
      });
  }).then(function () {
    booting = false;
    try { bindIO(false); } catch (e) { /* older shim — still functional for non-input programs */ }
    /* Install the safety shim BEFORE any user code ever runs. The input()
       override is installed the same way: pin the JS bridge into globals
       FIRST, then run the shim that captures it into a closure. */
    try {
      pyodide.globals.set('_nerdlyy_input_js', nerdlyyInput);
      pyodide.runPython(INPUT_SHIM);
    } catch (e) { /* input() keeps CPython behaviour — still fully functional */ }
    try { pyodide.runPython(SAFETY_SHIM); } catch (e) { /* never block boot on the shim */ }
    try { pyodide.runPython(SCAN_SHIM); } catch (e) { /* auto-install disabled; runs still work */ }
    var version = '';
    try { version = pyodide.runPython('import sys; sys.version.split()[0]'); } catch (e) { /* ignore */ }
    send({ type: 'boot-ok', version: version, source: loadedFrom });
  }).catch(function (e) {
    booting = false;
    send({ type: 'boot-error', error: formatError(e) });
  });
}

/* v5 — pre-flight import scan: parse the student source with Python's own
   ast module and load every import that ships with the bundled catalog but
   is not loaded yet. The scanner lives in sys.modules (a real module) so
   pyodide.globals.clear() cannot remove it. */
var SCAN_SHIM = [
  '# Nerdlyy import scanner - reports the root modules a source file imports.',
  'def _nerdlyy_scan_install():',
  '    import ast as _ast, json as _json, sys as _sys, types as _types',
  '    _m = _types.ModuleType("_nerdlyy_scan")',
  '    def _scan(src):',
  '        try:',
  '            tree = _ast.parse(src)',
  '        except Exception:',
  '            return "[]"',
  '        mods = set()',
  '        for node in _ast.walk(tree):',
  '            if isinstance(node, _ast.Import):',
  '                for a in node.names:',
  '                    mods.add(a.name.split(".")[0])',
  '            elif isinstance(node, _ast.ImportFrom):',
  '                if node.module and not node.level:',
  '                    mods.add(node.module.split(".")[0])',
  '        return _json.dumps(sorted(mods))',
  '    _m.scan = _scan',
  '    _sys.modules["_nerdlyy_scan"] = _m',
  '_nerdlyy_scan_install()',
  'del _nerdlyy_scan_install',
  ''
].join('\n');

function scanImports(code) {
  var mods = [];
  try {
    pyodide.globals.set('__ny_scan_src', String(code || ''));
    mods = JSON.parse(pyodide.runPython('import _nerdlyy_scan as __ny_scan_m; __ny_scan_m.scan(__ny_scan_src)'));
  } catch (e) { mods = []; }
  try {
    pyodide.globals.delete('__ny_scan_src');
    pyodide.globals.delete('__ny_scan_m');
  } catch (e2) { /* non-fatal cleanup */ }
  return Array.isArray(mods) ? mods : [];
}

function autoInstallImports(msg) {
  var code = String(msg.code || '');
  if (!code.trim() || PIP_RE.test(code)) return Promise.resolve();
  var seen = {}, pkgs = [];
  scanImports(code).forEach(function (mod) {
    var pkg = PYODIDE_IMPORT_MAP[mod];
    if (pkg && !installedPackages[pkg] && !seen[pkg]) { seen[pkg] = true; pkgs.push({ mod: mod, pkg: pkg }); }
  });
  if (!pkgs.length) return Promise.resolve();
  notice(msg.id, 'Loading bundled package' + (pkgs.length > 1 ? 's' : '') + ': ' +
    pkgs.map(function (x) { return x.pkg; }).join(', ') + ' — one-time download…\n');
  var chain = Promise.resolve();
  pkgs.forEach(function (x) {
    chain = chain.then(function () {
      return installOne(x.pkg).catch(function (e) {
        /* visible in devtools AND in the terminal — an offline student deserves a reason */
        try { console.warn('[nerdlyy] auto-install of "' + x.pkg + '" failed:', e && (e.message || e)); } catch (e2) { /* ignore */ }
        try {
          var why = String((e && (e.message || e)) || e || 'unknown error').split('\n')[0].slice(0, 160);
          notice(msg.id, 'Could not auto-load "' + x.pkg + '": ' + why + '\n');
        } catch (e2) { /* ignore */ }
      });
    });
  });
  return chain.then(function () {
    bindIO(!!msg.interactive && !!IAB_I32);
  });
}

function run(msg) {
  console.log('[Nerdlyy stdin] run', { interactive: msg.interactive, iab: !!IAB_I32 });
  currentId = msg.id;
  startTime = Date.now();
  outputChars = 0;
  outputLines = 0;
  outputLimited = false;
  outputLimitNoticeSent = false;
  stdinLines = prepareStdin(msg.stdin);
  var done = function (ok, error) {
    if (outputLimited) {
      ok = false;
      error = error || 'Output limit reached. Reduce the amount of data printed and run again.';
    }
    send({ type: 'run-done', id: msg.id, ok: ok, error: error || null, elapsed: Date.now() - startTime });
    currentId = null;
  };
  try {
    /* Friendly interception BEFORE Python even parses it. */
    if (PIP_RE.test(String(msg.code || ''))) { done(false, PIP_HINT); return; }
    /* Fresh namespace per run: globals.clear() keeps loaded modules while
       wiping student variables, so each run starts clean. */
    if (!msg.persistent) pyodide.globals.clear();
    bindIO(!!msg.interactive && !!IAB_I32);
    autoInstallImports(msg).then(function () {
      execWithAutoInstall(msg, done, 0);
    }).catch(function (e) {
      done(false, formatError(e));
    });
  } catch (e) {
    done(false, formatError(e));
  }
}

/* Executes the student code; if it dies with ModuleNotFoundError for a
   package that exists in the bundled catalog, install it and retry (max 3
   attempts — covers __import__, importlib and lazy imports). */
function execWithAutoInstall(msg, done, attempt) {
  var p;
  if (msg.debug) {
    /* A source-line trace debugger: run once while recording executed lines
       and a compact snapshot of local variables after each line. */
    pyodide.globals.set('__ny_debug_source', String(msg.code || ''));
    pyodide.globals.set('__ny_debug_emit', function (payload) {
      try { send({ type: 'debug-event', id: msg.id, event: JSON.parse(String(payload || '{}')) }); } catch (e) { /* ignore malformed trace data */ }
    });
    p = pyodide.runPythonAsync(
      'import sys as __ny_sys, json as __ny_json\n' +
      'def __ny_trace(frame, event, arg):\n' +
      '    if event == "line" and frame.f_code.co_filename == "<nerdlyy-debug>":\n' +
      '        snap = {}\n' +
      '        for key, value in list(frame.f_locals.items()):\n' +
      '            if key.startswith("__ny_") or key.startswith("_"): continue\n' +
      '            try: val = repr(value)\n' +
      '            except Exception: val = "<unavailable>"\n' +
      '            snap[key] = val[:140]\n' +
      '            if len(snap) >= 8: break\n' +
      '        __ny_debug_emit(__ny_json.dumps({"line": frame.f_lineno, "locals": snap}))\n' +
      '    return __ny_trace\n' +
      '__ny_sys.settrace(__ny_trace)\n' +
      'try:\n' +
      '    exec(compile(__ny_debug_source, "<nerdlyy-debug>", "exec"), globals(), globals())\n' +
      'finally:\n' +
      '    __ny_sys.settrace(None)'
    );
  } else if (msg.persistent) {
    /* Notebook-style cells preserve globals and echo a final expression,
       similar to the output area of a lightweight Jupyter notebook. */
    pyodide.globals.set('__ny_cell_source', String(msg.code || ''));
    p = pyodide.runPythonAsync(
      'import ast as _ny_ast\n' +
      '_ny_tree = _ny_ast.parse(__ny_cell_source, filename="<nerdlyy-cell>")\n' +
      'if _ny_tree.body and isinstance(_ny_tree.body[-1], _ny_ast.Expr):\n' +
      '    _ny_last = _ny_tree.body.pop()\n' +
      '    if _ny_tree.body:\n' +
      '        exec(compile(_ny_tree, "<nerdlyy-cell>", "exec"), globals(), globals())\n' +
      '    _ny_value = eval(compile(_ny_ast.Expression(_ny_last.value), "<nerdlyy-cell>", "eval"), globals(), globals())\n' +
      '    if _ny_value is not None: print(repr(_ny_value))\n' +
      'else:\n' +
      '    exec(compile(_ny_tree, "<nerdlyy-cell>", "exec"), globals(), globals())\n' +
      'del __ny_cell_source, _ny_ast, _ny_tree\n' +
      'globals().pop("_ny_last", None); globals().pop("_ny_value", None)'
    );
  } else {
    p = pyodide.runPythonAsync(msg.code);
  }
  function finish(ok, err) {
    if (!ok && err && attempt < 3 && /No module named '/.test(String(err))) {
      var missing = missingCatalogModule(err);
      if (missing) {
        notice(msg.id, "'" + missing.mod + "' ships with the bundled catalog — installing '" + missing.pkg + "' (one-time download)…\n");
        installOne(missing.pkg).then(function () {
          bindIO(!!msg.interactive && !!IAB_I32);
          if (!msg.persistent) pyodide.globals.clear();
          execWithAutoInstall(msg, done, attempt + 1);
        }).catch(function (e) {
          try { console.warn('[nerdlyy] auto-install retry of "' + missing.pkg + '" failed:', e && (e.message || e)); } catch (e2) { /* ignore */ }
          bindIO(!!msg.interactive && !!IAB_I32);
          done(false, String(err) + '\n\n' + UNKNOWN_MODULE_HINT(missing.mod));
        });
        return;
      }
      var mRoot = /No module named '([^']+)'/.exec(String(err));
      if (mRoot) err = String(err) + '\n\n' + UNKNOWN_MODULE_HINT(String(mRoot[1]).split('.')[0]);
    }
    if (!ok && err && /^(requests\.)?(ConnectionError|ConnectTimeout|ReadTimeout|HTTPError)\b|\bFailed to fetch\b|\bNetworkError\b/i.test(String(err))) {
      err = String(err) + '\n\nHint: browser Python reaches the web THROUGH the page, so the target server must allow ' +
            'cross-origin browser access (CORS). jsonplaceholder.typicode.com and httpbin.org are good test targets.';
    }
    done(ok, err);
  }
  p.then(function () { finish(true, null); }).catch(function (e) {
    /* v6.1: exit(), quit(), sys.exit() and sys.exit(0) end a program normally — real Python
       prints nothing and reports success. They used to show a red traceback and fail the
       judge even when the output was right. A non-zero code or a message is still an error. */
    var last = String((e && e.message) || '').trim().split('\n').pop().trim();
    if (/^SystemExit(?::\s*(?:None|0))?$/.test(last)) { finish(true, null); return; }
    finish(false, formatError(e));
  });
}

/* v5 — list what the runtime currently has loaded (terminal `pip list`). */
function pipList(msg) {
  var names = [];
  try { names = Object.keys(pyodide.loadedPackages || {}).sort(); } catch (e) { names = []; }
  var body = names.length ? names.join(', ') : '(no packages installed yet)';
  send({ type: 'pip-done', id: msg.id, ok: true, error: null, log: 'Installed packages (' + names.length + '): ' + body, elapsed: 0 });
}

/* micropip install of a pure-Python wheel (or a Pyodide-bundled package).
   Needs the network ONCE (PyPI/CDN); everything else stays local. */
function pipInstall(msg) {
  var t0 = Date.now();
  var pkg = String(msg.pkg || '').trim();
  var done = function (ok, error, log) {
    send({ type: 'pip-done', id: msg.id, ok: ok, error: error || null, log: log || '', elapsed: Date.now() - t0 });
  };
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*(\[[a-zA-Z,]+\])?(===|==|>=|~=|<=|<|>|)[A-Za-z0-9._!+-]*$/.test(pkg)) {
    done(false, 'That does not look like a valid package name: "' + pkg + '". Try a plain name like "rich".', '');
    return;
  }
  if (!pyodide) { done(false, 'Python engine is not ready yet.', ''); return; }
  var log = [];
  var safe = pkg.replace(/["\\]/g, '');
  /* v5 — single install path (memo + alias/import-name resolution + HTTP
     patch). pip output is captured to the modal/terminal log as before. */
  installOne(safe, function (s) { log.push(s); }).then(function () {
    bindIO(false);
    done(true, null, log.join('\n'));
  }).catch(function (e) {
    bindIO(false);
    var err = formatError(e);
    if (err.indexOf('NetworkError') >= 0 || err.indexOf('fetch') >= 0 || err.indexOf('network') >= 0) {
      err = 'Could not reach PyPI (you may be offline).\n' + err;
    } else if (err.indexOf('No matching distribution') >= 0 || err.indexOf('Cannot install') >= 0) {
      err = 'This package needs compiled C extensions that the browser engine cannot run.\n' +
            'Only pure-Python wheels (or packages bundled with Pyodide) can be installed.\n\n' + err;
    }
    done(false, err, log.join('\n'));
  });
}

self.onmessage = function (ev) {
  var msg = ev.data || {};
  if (msg.type === 'boot') boot(msg);
  else if (msg.type === 'run') {
    if (!pyodide) { send({ type: 'run-done', id: msg.id, ok: false, error: 'Python engine is not ready yet.', elapsed: 0 }); return; }
    run(msg);
  } else if (msg.type === 'pip') {
    pipInstall(msg);
  } else if (msg.type === 'pip-list') {
    if (!pyodide) { send({ type: 'pip-done', id: msg.id, ok: false, error: 'Python engine is not ready yet.', log: '', elapsed: 0 }); return; }
    pipList(msg);
  }
};
