/* Nerdlyy Arena — multiplayer page logic (v5).
   Real-time Python challenge rooms over Supabase Realtime broadcast, with an
   automatic same-browser fallback (BroadcastChannel) so the arena works in
   local testing without any cloud configuration.

   Rules engine: js/cs/arena-core.js (pure, unit-tested).
   Judging: every client runs the SAME tests locally via N.pyengine.runTests
   and broadcasts its result; the host aggregates and announces round/match
   results. Fair-play: the AI Teacher is locked for the whole match.

   v5 reliability upgrades:
     • AI-forged challenges are SELF-VERIFIED before a room opens — the forge
       now returns a reference solution, the host runs it through the same
       judge the players get, and the challenge is retried/discarded when no
       correct solution can pass. The solution is stripped before broadcast.
     • Submissions never lock you out: a failed submit leaves the button
       enabled while the round is live (race/hp/royale retry freely).
     • Code Golf keeps your BEST passing submission — a failing (or longer)
       re-submit can no longer erase it.
     • Timer-draw edge cases: a timed race/hp round that expires with no
       winner now ENDS as a draw instead of freezing the room.
     • Battle Royale: a round with zero submissions is a draw (no name
       lottery eliminations).
     • Host migration: if the host vanishes, the remaining players elect a
       new host and the match continues.
     • Room capacity is enforced; extra joiners get a clear "room full".
     • Clock-skew compensation so round timers match across devices.
     • Demo match: an explicit button spawns friendly bots (always named
       Bot-1, Bot-2, …) — local-only, no XP, never on by default.

   Match flow:
     lobby → create (host picks settings + challenge source)
           → room (share ID, players hop in, host starts the round)
           → round (solve + submit; live progress ticks on every card)
           → round-end (placements + scoreboard)
           → … more rounds …
           → match-end (winner, XP payout / wager pot, trophy celebration)
           → instant rematch (same room, brand-new AI challenge). */
(function (N) {
  'use strict';
  var U = N.utils;
  var AC = N.arenaCore;
  if (!AC) return;

  /* ---------- identity ---------- */

  var meId = 'p' + Math.random().toString(36).slice(2, 9);
  function myName() {
    try {
      var u = N.auth && N.auth.user && N.auth.user();
      if (u) {
        var n = (u.display_name || u.user_metadata && (u.user_metadata.full_name || u.user_metadata.name) || (u.email || '').split('@')[0] || 'Student');
        return String(n).slice(0, 16);
      }
    } catch (e) { /* not signed in */ }
    return 'Guest ' + meId.slice(1, 5).toUpperCase();
  }

  /* ---------- state ---------- */

  var S = {
    phase: 'lobby',
    code: null,
    isHost: false,
    settings: null,
    challenge: null,
    round: 0,
    scores: Object.create(null),
    players: Object.create(null),          /* id → {id, name, isHost, last, hp, eliminated, at} */
    roundEndsAt: 0,
    roundLive: false,
    roundDone: false,
    matchOver: false,
    mySub: null,
    timerInt: null,
    pingInt: null,
    pollInt: null,
    demo: false,          /* demo match vs bots — no XP, local only */
    botTimers: [],
    hostGoneAt: 0,        /* when we first noticed the host went quiet */
    clockOffset: 0,       /* guest clock vs host clock (ms) */
    reconnects: 0,
    autoNext: null,       /* pending auto-advance timer between rounds */
    cdSeq: 0,             /* countdown token — stale countdowns are ignored */
    roundStartAt: null,   /* host-clock round start (clock-offset corrected) */
    streaks: Object.create(null),          /* v6: id → consecutive round-win streak */
    revealed: Object.create(null),         /* v6: round → { name, code } — winner code reveal */
    rematchBusy: false,
    forgeBusy: false,
    lastActive: 0,        /* v7: reset on ANY real traffic; 30 min idle = room closes */
    hbTimer: null,        /* v7.1: lobby-row heartbeat (host only, 60 s) */
    rowLive: false        /* v7.1: true once OUR lobby row round-tripped ok */
  };
  var ed = null;
  var lastPlacement = null;

  /* ---------- v7 profile identity + admin power ---------- */

  /* the user's REAL profile picture (null → caller falls back to the avatar kit) */
  function myAva() {
    try {
      var p = N.auth && N.auth.profile && N.auth.profile();
      var u = N.auth && N.auth.user && N.auth.user();
      var url = (p && p.avatar_url) || (u && u.user_metadata && (u.user_metadata.avatar_url || u.user_metadata.picture));
      url = url && String(url).trim();
      return (url && /^https?:\/\//.test(url) && url.slice(0, 400)) || '';
    } catch (e) { return ''; }
  }

  /* v7: admins get super-powers inside the Arena (kick anyone, takeover,
     force-close rooms, join full rooms). Reads the live role each call —
     a role granted mid-session applies on the next frame. */
  function iAmAdmin() {
    try { return !!(N.auth && N.auth.isAdmin && N.auth.isAdmin()); } catch (e) { return false; }
  }

  var IDLE_CLOSE_MS = 30 * 60 * 1000;   /* v7: rooms idle 30 min self-close */

  /* ---------- transport (Supabase Realtime ↔ BroadcastChannel) ---------- */

  var ROOM_MESSAGE_TYPES = new Set([
    'bye', 'chat', 'eliminate', 'hello', 'host-change', 'kick', 'match-end',
    'ping', 'react', 'reset', 'reveal', 'room-close', 'room-full', 'round-end',
    'start', 'submit', 'sync', 'sync-request'
  ]);

  var T = {
    kind: null,          /* 'supabase' | 'local' */
    ch: null,
    handlers: [],
    send: function (t, payload) {
      /* v5 fix: demo matches are 100% local — bots, judging and results all
         live in this tab. Broadcasting demo state on the room channel used to
         leak half the match to anyone who guessed the room code. */
      if (S.demo) return;
      /* v7: avatar + admin flag ride along on EVERY frame, so profile pics
         and the ADMIN badge stay fresh without extra syncing. */
      /* Transport identity and message type are envelope-owned, never
         overridable by an application payload. */
      var msg = Object.assign({}, payload || {}, { t: t, from: meId, name: myName(), ava: myAva() });
      if (T.kind === 'supabase' && T.ch) {
        T.ch.send({ type: 'broadcast', event: 'msg', payload: msg }).catch(function () { /* transient */ });
      } else if (T.kind === 'local' && T.ch) {
        T.ch.postMessage(msg);
      }
    },
    _recv: function (msg) {
      if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return;
      if (!validRemotePeerId(msg.from)) return;
      if (msg.from === meId || typeof msg.t !== 'string' || !ROOM_MESSAGE_TYPES.has(msg.t)) return;
      for (var i = 0; i < T.handlers.length; i++) {
        try { T.handlers[i](msg); } catch (e) { /* keep the arena alive */ }
      }
    },
    open: function (code, onReady, onFail) {
      T.close();
      var env = window.NERDLYY_ENV || {};
      /* v5.6 CRITICAL cross-device fix: this gate used to require a signed-in
         user (N.auth.user()), so every guest fell back to the BroadcastChannel
         transport — which is SAME-BROWSER ONLY. Two people joining the same
         room code from two devices each saw "1 player" forever and could
         never see each other. Realtime broadcast on a public channel works
         with the publishable key signed-out, so the sign-in requirement is
         gone; only the project configuration is still required. */
      S.cloudExpected = !!(env.SUPABASE_URL && env.SUPABASE_PUBLISHABLE_KEY);
      var configured = S.cloudExpected &&
        N.auth && N.auth.isConfigured && N.auth.isConfigured();
      if (configured) {
        try {
          var client = N.auth._client();
          var ch = client.channel('arena:' + code, { config: { broadcast: { self: false } } });
          ch.on('broadcast', { event: 'msg' }, function (m) { T._recv(m && m.payload); });
          ch.subscribe(function (status) {
            if (status === 'SUBSCRIBED') {
              T.kind = 'supabase'; T.ch = ch; S.reconnects = 0; onReady();
            } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
              if (T.kind !== 'supabase') {
                /* never connected — fall back to the same-browser channel */
                fallbackLocal(code, onReady, onFail);
              } else if (S.phase === 'room' && S.reconnects < 2) {
                /* dropped MID-match — one quiet reconnect attempt */
                S.reconnects++;
                setTimeout(function () {
                  if (S.phase === 'room' && T.kind === 'supabase') T.open(code, onReady, onFail);
                }, 1500);
              } else if (S.phase === 'room') {
                U.toast('Arena connection dropped — check your internet, then leave and rejoin with the room ID.', 'warn');
              }
            }
          });
          return;
        } catch (e) { /* fall through to local */ }
      }
      fallbackLocal(code, onReady, onFail);
    },
    close: function () {
      if (T.ch) {
        try { T.ch.close && T.ch.close(); } catch (e) { /* ignore */ }
        try { T.ch.untrack && T.ch.untrack(); } catch (e) { /* ignore */ }
      }
      /* NOTE: T.handlers survive close() — they are page-level listeners
         wired once at boot, not per-connection. */
      T.ch = null; T.kind = null;
    },
    on: function (fn) { T.handlers.push(fn); }
  };

  function fallbackLocal(code, onReady, onFail) {
    if (typeof BroadcastChannel === 'undefined') {
      onFail && onFail();
      return;
    }
    T.kind = 'local';
    T.ch = new BroadcastChannel('nerdlyy-arena:' + code);
    T.ch.onmessage = function (e) { T._recv(e && e.data); };
    onReady();
    /* v5.6: the site IS configured for cloud rooms but the Realtime socket
       failed (offline, blocked websocket, outage) — warn loudly instead of
       silently degrading to a link that only works inside this browser. */
    if (S.cloudExpected) {
      U.toast('Live cloud link unavailable — this room is same-browser only right now. Check your connection and refresh to retry.', 'warn');
    }
  }

  /* ---------- tiny DOM helpers ---------- */

  function $(id) { return document.getElementById(id); }
  function esc(s) { return U.esc(String(s == null ? '' : s)); }
  function chip(text) { return '<span class="badge">' + esc(text) + '</span>'; }
  function avatarImg(id, small) {
    /* v7: a player's broadcast profile pic wins; the deterministic avatar kit
       stays as both the fallback (onerror) and the placeholder for anyone
       who has not sent a frame yet (bots, fresh joins). */
    var p = S.players ? S.players[id] : null;
    var kit = AC.avatarFor(id);
    var url = (p && p.ava) ? p.ava : kit;
    return '<img class="ar-avatar' + (small ? ' ar-avatar-sm' : '') + '" src="' + esc(url) + '" alt="" loading="lazy"' +
      (url !== kit ? ' crossorigin="anonymous" referrerpolicy="no-referrer"' : '') +
      (url !== kit ? ' onerror="this.onerror=null;this.removeAttribute(\'crossorigin\');this.src=\'' + kit + '\'"' : '') + '>';
  }
  function medal(i) { return '<span class="ar-rank ar-rank-' + (i + 1) + '">' + (i + 1) + '</span>';
  }
  /* v6 win-streak flame — inline SVG keeps the v5 "no emoji in UI" rule */
  var FLAME_SVG = '<svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true"><path fill="currentColor" d="M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67zM11.71 19c-1.78 0-3.22-1.4-3.22-3.14 0-1.62 1.05-2.76 2.81-3.12 1.77-.36 3.6-1.21 4.62-2.58.39 1.29.59 2.65.59 4.04 0 2.65-2.15 4.8-4.8 4.8z"/></svg>';

  /* ---------- v5 sound effects (asset pack, default OFF) ----------
     The pack ships local synthesized WAVs + a dependency-free helper.
     Per the pack's own UX brief: never autoplay, default OFF until the
     student opts in, short + quiet, and never the only status signal
     (every sound here accompanies an existing visual/chat signal). */
  var AR_SOUND_KEY = 'nerdlyy-ar-sound';
  function soundOn() {
    try { return localStorage.getItem(AR_SOUND_KEY) === '1'; } catch (e) { return false; }
  }
  function arSound(key) {
    if (!soundOn()) return;
    try {
      if (window.NerdlyySounds && window.NerdlyySounds.play) window.NerdlyySounds.play(key, { volume: 0.35 });
    } catch (e) { /* sound must never break the match */ }
  }
  function paintSoundBtn() {
    var b = $('ar-sound');
    if (!b) return;
    var on = soundOn();
    b.textContent = on ? 'Sounds on' : 'Sounds off';
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.title = on ? 'Turn the arena sound effects off' : 'Turn the arena sound effects on (join, countdown, win…)';
  }
  function toggleSound() {
    var next = !soundOn();
    try { localStorage.setItem(AR_SOUND_KEY, next ? '1' : '0'); } catch (e) { /* private mode */ }
    if (next && window.NerdlyySounds && window.NerdlyySounds.preload) {
      try { window.NerdlyySounds.preload(['click', 'countdown', 'go', 'win', 'loss', 'playerJoined', 'playerLeft', 'heartLost', 'eliminated', 'roomFound', 'testPass', 'testFail']); } catch (e) { /* ignore */ }
    }
    paintSoundBtn();
    arSound(next ? 'toggleOn' : 'toggleOff');
    U.toast(next ? 'Arena sounds on — join, countdown and win cues are audible now.' : 'Arena sounds off.', next ? 'ok' : 'info');
  }

  function playerList() {
    return Object.keys(S.players).map(function (id) { return S.players[id]; })
      .filter(function (p) { return Date.now() - (p.at || 0) < 9000 || p.id === meId || p.demoBot; });
  }

  function validRemotePeerId(id) {
    return typeof id === 'string' && /^p[a-z0-9]{1,12}$/i.test(id);
  }

  function validPeerId(id) {
    return validRemotePeerId(id) || (S.demo && typeof id === 'string' && /^bot[1-8]$/.test(id));
  }

  function touchPlayer(id, name, isHost, ava) {
    var localDemoBot = S.demo && typeof id === 'string' && /^bot[1-8]$/.test(id);
    if (!validPeerId(id) && !localDemoBot) return null;
    var p = S.players[id] || { id: id, last: null, hp: AC.HP_START, eliminated: false };
    var safeName = typeof name === 'string' ? name : 'Player';
    p.name = safeName.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 16) || 'Player';
    p.isHost = !!isHost || p.isHost || false;
    if (typeof ava === 'string' && /^https:\/\//.test(ava)) p.ava = ava.slice(0, 400);
    /* Remote admin claims are not trusted. Only the current browser can
       render its own verified role; the wire never grants privileges. */
    if (id === meId) p.adm = iAmAdmin();
    p.at = Date.now();
    S.players[id] = p;
    return p;
  }

  /* v7: who is allowed to moderate the room right now */
  function canModerate() { return (S.isHost || iAmAdmin()) && S.phase === 'room' && !S.demo; }

  function kickPlayer(id) {
    if (typeof id !== 'string' || id === meId) return;
    var target = S.players[id];
    if (!target || target.demoBot) return;   /* demo bots are local-only — nothing to kick */
    var by = (iAmAdmin() ? 'Admin ' : 'The host ') + myName();
    T.send('kick', { id: id, by: by });
    if (S.players[id]) {
      chatSystem('[' + S.players[id].name + '] was removed from the room.');
      arSound('playerLeft');
      delete S.players[id];
      renderPlayers();
      renderScoreboard();
    }
  }

  /* ---------- lobby ---------- */

  var chosenMode = 'race';

  /* v5 — match-mode card art from the asset pack (same palette, no theme
     change). Each of the four modes has a dedicated card illustration. */
  var MODE_ART = {
    race: 'assets/illustrations/match-modes/speed-race-card.svg',
    golf: 'assets/illustrations/match-modes/code-golf-card.svg',
    hp: 'assets/illustrations/match-modes/hp-battle-card.svg',
    royale: 'assets/illustrations/match-modes/battle-royale-card.svg'
  };

  function paintModeGrid() {
    var grid = $('ar-mode-grid');
    if (!grid) return;
    grid.innerHTML = Object.keys(AC.MODES).map(function (id) {
      var m = AC.MODES[id];
      return '<label class="ar-mode-card ar-mode-' + id + (id === chosenMode ? ' ar-mode-on' : '') + '" data-mode="' + id + '">' +
        '<input type="radio" name="ar-mode" value="' + id + '"' + (id === chosenMode ? ' checked' : '') + '>' +
        (MODE_ART[id] ? '<span class="ar-mode-art" aria-hidden="true"><img src="' + MODE_ART[id] + '" alt="" loading="lazy"></span>' : '') +
        '<span class="ar-mode-row">' +
        '<span class="ar-mode-ico ar-ico-text" aria-hidden="true">' + m.icon + '</span>' +
        '<span class="ar-mode-body"><span class="ar-mode-title">' + esc(m.label) + '</span>' +
        '<span class="ar-mode-desc">' + esc(m.tagline) + '</span></span></span></label>';
    }).join('');
    grid.querySelectorAll('input[name="ar-mode"]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        chosenMode = inp.value;
        paintModeGrid();
        if ($('ar-timer')) {
          /* golf really wants a timer so short solutions can be compared */
          if (chosenMode === 'golf' && $('ar-timer').value === '0') $('ar-timer').value = '2';
        }
        syncLobbySelects();   /* v5 — programmatic value sets must repaint the custom dropdowns */
      });
    });
  }

  /* ---------- v5 custom dropdowns ----------
     The lobby's <select>s rendered the raw OS dropdown — jarring and off-brand.
     These replacements keep the NATIVE select as the single source of truth
     (every existing $('ar-x').value read / change listener keeps working) and
     only replace the visible UI: a styled trigger + a themed listbox with
     keyboard support (arrows / Enter / Esc), click-outside close, and a
     rebuild-on-open so the dynamic pool picker always shows fresh options. */
  function upgradeLobbySelects() {
    var panel = $('arena-create-panel');
    if (!panel) return;
    panel.querySelectorAll('select.input').forEach(function (sel) {
      if (sel.getAttribute('data-arsel') === 'on') return;
      sel.setAttribute('data-arsel', 'on');
      sel.classList.add('arsel-native');

      var wrap = document.createElement('div');
      wrap.className = 'arsel';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'arsel-btn input';
      btn.setAttribute('aria-haspopup', 'listbox');
      btn.setAttribute('aria-expanded', 'false');
      var label = document.createElement('span');
      label.className = 'arsel-label';
      var chev = document.createElement('span');
      chev.className = 'arsel-chev';
      chev.setAttribute('aria-hidden', 'true');
      chev.textContent = '▾';
      btn.appendChild(label); btn.appendChild(chev);

      var list = document.createElement('div');
      list.className = 'arsel-list';
      list.setAttribute('role', 'listbox');
      list.setAttribute('aria-label', 'Options');
      list.hidden = true;

      sel.parentNode.insertBefore(wrap, sel);
      wrap.appendChild(btn);
      wrap.appendChild(list);

      function syncLabel() {
        var o = sel.options[sel.selectedIndex];
        label.textContent = o ? o.textContent : '';
      }
      function buildList() {
        list.innerHTML = '';
        Array.prototype.forEach.call(sel.options, function (o) {
          if (o.disabled) return;
          var it = document.createElement('button');
          it.type = 'button';
          it.className = 'arsel-opt' + (o.selected ? ' on' : '');
          it.setAttribute('role', 'option');
          it.setAttribute('aria-selected', o.selected ? 'true' : 'false');
          it.innerHTML = '<span class="arsel-check">' + (o.selected ? '✓' : '') + '</span>' + esc(o.textContent);
          it.addEventListener('click', function () {
            if (sel.value !== o.value) {
              sel.value = o.value;
              sel.dispatchEvent(new Event('change', { bubbles: true }));
            }
            close();
            btn.focus();
          });
          list.appendChild(it);
        });
      }
      function open() {
        buildList();
        syncLabel();
        list.hidden = false;
        wrap.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
        var cur = list.querySelector('.arsel-opt.on') || list.firstChild;
        if (cur) cur.focus();
      }
      function close() {
        list.hidden = true;
        wrap.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
      }
      function isOpen() { return !list.hidden; }

      btn.addEventListener('click', function () { if (isOpen()) close(); else open(); });
      btn.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!isOpen()) open(); }
      });
      list.addEventListener('keydown', function (e) {
        var items = Array.prototype.slice.call(list.querySelectorAll('.arsel-opt'));
        var i = items.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') { e.preventDefault(); (items[i + 1] || items[0]).focus(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); (items[i - 1] || items[items.length - 1]).focus(); }
        else if (e.key === 'Escape') { e.preventDefault(); close(); btn.focus(); }
        else if (e.key === 'Tab') { close(); }
      });
      document.addEventListener('pointerdown', function (e) { if (isOpen() && !wrap.contains(e.target)) close(); });
      sel.addEventListener('change', syncLabel);

      syncLabel();
    });
  }

  /* repaint custom triggers after programmatic value changes */
  function syncLobbySelects() {
    var panel = $('arena-create-panel');
    if (!panel) return;
    panel.querySelectorAll('select.input[data-arsel="on"]').forEach(function (sel) {
      var label = sel.parentNode.querySelector('.arsel-label');
      var o = sel.options[sel.selectedIndex];
      if (label) label.textContent = o ? o.textContent : '';
    });
  }

  /* visibility radios → themed selectable cards */
  function wireVisCards() {
    function upd() {
      document.querySelectorAll('.ar-vis-row .ar-radio').forEach(function (l) {
        l.classList.toggle('on', !!(l.control && l.control.checked));
      });
    }
    document.querySelectorAll('input[name="ar-vis"]').forEach(function (r) {
      r.addEventListener('change', upd);
    });
    upd();
  }

  function fillPoolPicker() {
    var sel = $('ar-pool');
    if (!sel || !N.csChallenges) return;
    var usable = (N.csChallenges.all || []).filter(poolUsable);
    sel.innerHTML = usable.map(function (c) {
      return '<option value="' + esc(c.id) + '">#' + String(c.num).padStart(3, '0') + ' · ' + esc(c.title) + ' (' + esc(c.difficulty || 'easy') + ')</option>';
    }).join('');
  }

  /* Arena rounds need plain stdin/expected-output challenges — function-style
     probe challenges (and anything without exact-output tests) stay out.
     v5 SOLVE-LOGIC FIX: poolUsable only checked the CHALLENGE-level probe,
     so 22 function-style challenges whose probes live on individual TESTS
     (medium-020…, extreme-003…, brutal-013) slipped into the pool. The arena
     strips the probes when copying a pool challenge, so the judge then
     compared raw stdout against function-style solutions — output was always
     empty and EVERY test failed for every player: an unsolvable round.
     A test-level probe now disqualifies a challenge exactly like a
     challenge-level one. */
  function poolUsable(C) {
    return C && !C.probe && Array.isArray(C.tests) && C.tests.length > 0 &&
      C.tests.every(function (t) { return typeof t.expect === 'string' && !(t && t.probe && String(t.probe).trim()); });
  }

  function randomPoolChallenge() {
    var usable = (N.csChallenges.all || []).filter(poolUsable);
    if (!usable.length) return null;
    var want = S.settings && S.settings.difficulty;
    var tiered = usable.filter(function (c) { return c.difficulty === want; });
    var pool = tiered.length ? tiered : usable;
    return pool[(Math.random() * pool.length) | 0];
  }

  function challengeFromPool(C) {
    return {
      title: C.title,
      brief: C.brief,
      starter: C.starter || '',
      tests: C.tests.map(function (t) {
        return { name: t.name || 'Test', stdin: t.stdin || '', expect: t.expect, match: t.match || 'exact' };
      }),
      hint: C.hint || '',
      source: 'pool',
      difficulty: C.difficulty || 'easy'
    };
  }

  /* v5 safety net: if a challenge with test-level probes ever reaches the
     pool path anyway (host hand-edited settings, future data), keep the
     probes so the round stays solvable instead of silently breaking. */
  function sanitizeArenaChallenge(C) {
    if (!C) return C;
    var hasProbes = (C.tests || []).some(function (t) { return t && t.probe && String(t.probe).trim(); });
    if (!hasProbes) return C;
    return Object.assign({}, C, {
      tests: (C.tests || []).map(function (t) {
        return t && t.probe ? Object.assign({}, t) : t;
      })
    });
  }

  /* ---------- AI forge self-verification (v5) ----------
     A forged challenge is only usable if a CORRECT solution can actually
     pass it. The forge now returns a reference solution; the host runs it
     through the very same judge players get. Failure → retry → fallback to
     a pool challenge (which are all pre-validated). The solution never
     leaves the host's browser: it is stripped before anything is stored. */

  function stripSolution(ch) {
    if (!ch) return ch;
    var clean = Object.assign({}, ch);
    delete clean.solution;
    delete clean._solution;
    return clean;
  }

  function forgeVerified(opts, attemptsLeft) {
    /* v5.5: 1 forge + 1 retry (was 1+2 — three 45 s AI calls made hosts wait
       minutes). The self-test engine is pre-warmed IN PARALLEL with the AI
       call, and every AI request is bounded to 18 s. */
    if (attemptsLeft == null) attemptsLeft = 1;
    if (N.pyengine && N.pyengine.load && !S._enginePreWarm) {
      S._enginePreWarm = N.pyengine.load().catch(function () { /* pool needs no engine */ });
    }
    var req = Object.assign({ timeout: 18000 }, opts || {});
    return N.aiTeacher.generateArenaChallenge(req).then(function (res) {
      if (!res.ok) return res;
      var ch = res.challenge;
      if (!ch || !ch.solution || !String(ch.solution).trim()) {
        return attemptsLeft > 0 ? forgeVerified(opts, attemptsLeft - 1)
          : { ok: false, error: 'The forge did not return a verifiable solution.' };
      }
      return (S._enginePreWarm || Promise.resolve()).then(function () {
        return N.pyengine.runTests(ch, ch.solution, null);
      }).then(function (results) {
        var allPass = results.length > 0 && results.every(function (r) { return r.pass; });
        if (allPass) return { ok: true, challenge: stripSolution(ch) };
        if (attemptsLeft > 0) return forgeVerified(opts, attemptsLeft - 1);
        return { ok: false, error: 'The forged challenge failed its own self-test.' };
      }).catch(function () {
        return attemptsLeft > 0 ? forgeVerified(opts, attemptsLeft - 1)
          : { ok: false, error: 'The forged challenge could not be judged.' };
      });
    });
  }

  function poolFallback(reason) {
    /* v5.5 BACKUP FORGE: the create/round flow can never dead-end on the AI —
       a difficulty-matched challenge from the verified local pool is always
       ready, even fully offline. */
    var C = randomPoolChallenge();
    if (!C) return { ok: false, error: 'No challenge could be prepared — try again.' };
    U.toast(reason + ' — a verified pool challenge is ready instead.', 'warn');
    return { ok: true, challenge: challengeFromPool(C) };
  }

  function forgeWithFallback(opts) {
    /* Fast path: the AI Teacher is known to be unavailable (probe failed or
       a previous call just failed) → skip the wait entirely. */
    var knownOffline = N.aiTeacher && typeof N.aiTeacher.isAvailable === 'function' &&
      N.aiTeacher.isAvailable() === false;
    if (knownOffline) {
      return Promise.resolve(poolFallback('The AI forge is not reachable right now'));
    }
    /* Hard deadline: however slow the AI is, a challenge is guaranteed within
       ~26 s — the deadline unblocks the room with the pool backup. */
    var deadline = new Promise(function (resolve) {
      setTimeout(function () { resolve({ ok: false, timedOut: true }); }, 26000);
    });
    return Promise.race([forgeVerified(opts), deadline]).then(function (res) {
      if (res && res.ok) return res;
      if (res && res.timedOut) return poolFallback('The AI forge took too long');
      return poolFallback('The AI challenge failed its self-test');
    });
  }

  function cloudStateBanner() {
    var env = window.NERDLYY_ENV || {};
    var configured = !!(env.SUPABASE_URL && env.SUPABASE_PUBLISHABLE_KEY);
    var signed = N.auth && N.auth.user && N.auth.user();
    var box = $('arena-cloud-state');
    if (!box) return configured && signed;
    if (!configured) {
      box.innerHTML = '<div class="note note-info ar-local-note"><p style="margin:0"><strong>Local test mode.</strong> Without the Supabase configuration the Arena runs on a same-browser channel — open this page in a <em>second tab</em> and join with the room ID to play both sides. Cross-device play needs the Supabase configuration (no sign-in required).</p></div>';
    } else if (!signed) {
      box.innerHTML = '<div class="note note-info ar-local-note"><p style="margin:0"><strong>Guest play is live.</strong> You can play across devices right now — share the room ID and anyone can join. Sign in if you also want your XP saved and your room listed publicly.</p></div>';
    }
    return configured && signed;
  }

  /* Public room discovery uses Nerdlyy's authenticated first-party API.
     * Realtime gameplay remains an independent public broadcast channel, so
     * guests can still create/join by code while signed-in hosts may publish
     * a private or public room listing. No legacy Supabase table is queried. */
  var ROOM_FRESH_MS = 5 * 60 * 1000;

  function apiFetch(url, options) {
    var requestOptions = Object.assign({}, options || {});
    var headers = Object.assign({}, requestOptions.headers || {});
    return Promise.resolve(N.auth && typeof N.auth.getAccessToken === 'function'
      ? N.auth.getAccessToken()
      : null).then(function (token) {
      if (token) headers.Authorization = 'Bearer ' + token;
      requestOptions.headers = headers;
      return fetch(url, requestOptions);
    });
  }

  function pollRooms() {
    var box = $('ar-rooms');
    if (!box) return;
    apiFetch('/api/legacy-arena/rooms', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { accept: 'application/json' }
    }).then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok) {
          var error = new Error(data && data.error || 'Public rooms are unavailable.');
          error.status = response.status;
          throw error;
        }
        return data;
      });
    }).then(function (data) {
      var rows = ((data && data.rooms) || []).filter(function (r) {
        var t = r.updated_at ? Date.parse(r.updated_at) : NaN;
        return !(t > 0 && Date.now() - t > ROOM_FRESH_MS);
      });
      if (!rows.length) {
        box.innerHTML = '<p class="small muted" style="margin:0">No open public rooms right now — create one and share its room ID!</p>';
        return;
      }
      box.innerHTML = rows.map(function (r) {
        var m = AC.MODES[r.mode] || AC.MODES.race;
        return '<div class="ar-player"><span class="ar-player-tag">' + m.icon + '</span>' +
          '<span class="ar-player-name">' + esc(r.host_name) + '</span>' +
          '<span class="ar-player-status">' + esc(m.label) + ' · ' + esc(r.difficulty) + ' · ' + (r.players || 1) + '/' + (r.max_players || 2) + '</span>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-join="' + esc(r.code) + '">Join</button></div>';
      }).join('');
      box.querySelectorAll('[data-join]').forEach(function (b) {
        b.addEventListener('click', function () { joinRoom(b.getAttribute('data-join')); });
      });
    }).catch(function (error) {
      if (error && error.status === 401) {
        box.innerHTML = '<p class="small muted" style="margin:0">Sign in to browse public rooms. You can still join instantly with a room ID.</p>';
      } else {
        box.innerHTML = '<p class="small muted" style="margin:0">Public lobby unavailable — you can still create a room or join by ID. Press ↻ to retry.</p>';
      }
    });
  }

  /* ---------- room lifecycle ---------- */

  function createRoom() {
    var settings = AC.validateSettings({
      mode: chosenMode,
      difficulty: $('ar-difficulty') ? $('ar-difficulty').value : 'easy',
      topic: $('ar-topic') ? $('ar-topic').value : '',
      rounds: $('ar-rounds') ? Number($('ar-rounds').value) : 1,
      timeLimit: $('ar-timer') ? Number($('ar-timer').value) : 0,
      stake: $('ar-stake') ? Number($('ar-stake').value) : 0,
      visibility: document.querySelector('input[name="ar-vis"]:checked') ? document.querySelector('input[name="ar-vis"]:checked').value : 'public',
      maxPlayers: $('ar-max') ? Number($('ar-max').value) : 2
    });
    var source = $('ar-source') ? $('ar-source').value : 'ai';
    S.settings = settings;
    S.isHost = true;
    S.code = AC.makeRoomCode();
    S.demo = false;

    var provideChallenge;
    if (source === 'pool') {
      var picked = N.csChallenges && N.csChallenges.byId[$('ar-pool').value];
      provideChallenge = picked ? Promise.resolve({ ok: true, challenge: challengeFromPool(picked) })
        : Promise.resolve({ ok: false, error: 'Pick a challenge from the list first.' });
    } else if (source === 'surprise') {
      var C = randomPoolChallenge();
      provideChallenge = C ? Promise.resolve({ ok: true, challenge: challengeFromPool(C) })
        : Promise.resolve({ ok: false, error: 'No pool challenge available.' });
    } else {
      provideChallenge = forgeWithFallback({ difficulty: settings.difficulty, topic: settings.topic });
    }

    var btn = $('ar-create');
    if (btn) { btn.disabled = true; btn.textContent = source === 'ai' ? 'Forging + self-testing the challenge…' : 'Opening the room…'; }
    provideChallenge.then(function (res) {
      if (btn) { btn.disabled = false; btn.textContent = 'Create room'; }
      if (!res.ok) { U.toast(res.error || 'Could not prepare a challenge.', 'warn'); return; }
      S.challenge = sanitizeArenaChallenge(res.challenge);   /* v5: never open a room on an unsolvable challenge */
      registerRoomRow();
      openRoom();
    });
  }

  /* Host-owned public lobby metadata is stored through Nerdlyy's current
     * authenticated API. The room itself remains usable with guest Realtime
     * even when publishing/listing is unavailable or the account is signed out. */
  function registerRoomRow() {
    if (S.demo) return;
    apiFetch('/api/legacy-arena/rooms', {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        code: S.code,
        hostName: myName(),
        title: S.challenge && S.challenge.title || 'Arena match',
        mode: S.settings.mode,
        difficulty: S.settings.difficulty,
        rounds: S.settings.rounds,
        timeLimit: S.settings.timeLimit,
        stake: S.settings.stake,
        maxPlayers: S.settings.maxPlayers,
        visibility: S.settings.visibility
      })
    }).then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok) {
          var error = new Error(data && data.error || 'The public room listing could not be created.');
          error.status = response.status;
          throw error;
        }
        return data;
      });
    }).then(function () {
      S.rowLive = true;
      startRowHeartbeat();
    }).catch(function (error) {
      S.rowLive = false;
      if (error && error.status !== 401) console.warn('classic arena public lobby:', error.message || error);
    });
  }

  function startRowHeartbeat() {
    stopRowHeartbeat();
    if (S.demo || !S.rowLive) return;
    S.hbTimer = setInterval(function () {
      if (!S.rowLive || S.phase !== 'room' || !S.code) {
        stopRowHeartbeat();
        return;
      }
      apiFetch('/api/legacy-arena/rooms', {
        method: 'PATCH',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({
          code: S.code,
          players: Math.max(1, Object.keys(S.players).length)
        })
      }).then(function (response) {
        if (!response.ok) throw new Error('Public room heartbeat failed.');
      }).catch(function () {
        /* Listing freshness is cosmetic and never gates the live match. */
        S.rowLive = false;
        stopRowHeartbeat();
      });
    }, 60000);
  }

  function stopRowHeartbeat() {
    if (S.hbTimer) { clearInterval(S.hbTimer); S.hbTimer = null; }
  }

  function closeRoomRow() {
    var shouldClose = S.rowLive;
    S.rowLive = false;
    stopRowHeartbeat();
    if (!shouldClose || !S.code) return;
    apiFetch('/api/legacy-arena/rooms', {
      method: 'DELETE',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ code: S.code })
    }).catch(function () { /* closed rows are also removed by their short freshness window */ });
  }

  function joinRoom(codeRaw) {
    var code = AC.normalizeCode(codeRaw || ($('ar-join-code') ? $('ar-join-code').value : ''));
    if (!AC.isRoomCode(code)) { U.toast('That does not look like a room ID — it is 6 characters, e.g. K7T2QX.', 'warn'); return; }
    S.code = code;
    S.isHost = false;
    S.settings = null;
    S.challenge = null;
    S.demo = false;
    openRoom();
  }

  function openRoom() {
    S.phase = 'room';
    S.round = 0;
    S.scores = Object.create(null);
    S.players = Object.create(null);
    S.matchOver = false;
    S.roundLive = false;
    S.roundDone = false;
    S.mySub = null;
    S.hostGoneAt = 0;
    S.clockOffset = 0;
    S.roundStartAt = null;
    S.rematchBusy = false;
    S.forgeBusy = false;
    lastPlacement = null;
    clearAutoNext();
    clearBotTimers();
    S.lastActive = Date.now();
    touchPlayer(meId, myName(), S.isHost, myAva());

    $('arena-lobby').hidden = true;
    $('arena-room').hidden = false;
    $('ar-room-code').textContent = S.code;
    var connChip = $('ar-conn-chip');
    if (connChip) connChip.hidden = true;   /* repainted once the channel is up */
    $('ar-chat').innerHTML = '';
    S.chatReactions = Object.create(null);
    chatReset();
    $('ar-scoreboard').innerHTML = '<p class="small muted" style="margin:0">No rounds played yet.</p>';
    $('ar-waiting').hidden = false;
    $('ar-ide').hidden = true;
    $('ar-ch-title').textContent = S.isHost ? 'Your room is open — share the ID!' : 'Joined! Waiting for the host…';
    $('ar-ch-brief').textContent = S.isHost
      ? 'Players can join with this room ID until you start the round. You can also start solo to warm up.'
      : 'You will see the challenge the moment the host starts the round.';
    $('ar-host-actions').hidden = !S.isHost;
    if (S.isHost) {
      $('ar-start').textContent = '▶ Start round';
      $('ar-start').disabled = false;
      $('ar-endround').hidden = true;
      $('ar-forge').disabled = false;
    }
    if ($('ar-demo-chip')) $('ar-demo-chip').hidden = !S.demo;
    if (S.isHost && S.challenge) paintHostPrep();
    paintAdmin();   /* v7: admin strip reacts anywhere in the room lifecycle */

    var m = AC.MODES[S.settings ? S.settings.mode : 'race'];
    $('ar-mode-chip').textContent = m.label;
    $('ar-mode-chip').className = 'badge ar-chip-' + (S.settings ? S.settings.mode : 'race');
    var stakeChip = $('ar-stake-chip');
    if (S.settings && S.settings.stake) { stakeChip.hidden = false; stakeChip.textContent = S.settings.stake + ' XP pot'; }
    else stakeChip.hidden = true;
    $('ar-settings-line').textContent = S.settings
      ? S.settings.difficulty + ' · best of ' + S.settings.rounds + (S.settings.timeLimit ? ' · ' + S.settings.timeLimit + ' min per round' : ' · untimed') + ' · ' + (S.settings.visibility === 'public' ? 'public' : 'private')
      : 'waiting for the host to announce the settings…';

    T.open(S.code, function () {
      var cc = $('ar-conn-chip');
      if (cc) {
        cc.hidden = false;
        cc.textContent = T.kind === 'supabase' ? 'Cloud live' : 'Same-browser only';
        cc.className = 'badge ar-conn ' + (T.kind === 'supabase' ? 'ar-conn-cloud' : 'ar-conn-local');
      }
      chatSystem(S.demo ? 'Demo room ready — bots incoming.'
        : (S.isHost ? 'Room opened. Waiting for players…' : 'You joined room ' + S.code + '.'));
      arSound('roomFound');   /* v5 opt-in cue */
      T.send('hello', { host: S.isHost });
      T.send('sync-request', {});
      if (S.pingInt) clearInterval(S.pingInt);
      S.pingInt = setInterval(function () {
        /* v7 idle guard — checked ONLY while no round is live: 30 minutes
           without ANY real traffic (join, chat, submit, emote…) closes the
           room. Demo matches are fully local and never close. */
        if (!S.demo && !S.roundLive && !S.matchOver &&
            Date.now() - (S.lastActive || 0) > IDLE_CLOSE_MS) {
          if (S.isHost) teardownRoom('Room closed automatically — it sat idle for 30 minutes.');
          else teardownRoom('Room closed — it sat idle for 30 minutes.', { silent: true });
          return;
        }
        T.send('ping', { host: S.isHost });
        touchPlayer(meId, myName(), S.isHost, myAva());   /* self stays alive in hostCheckRoundEnd */
        keepBotsAlive();
        /* expire silent players (9 s) — demo bots never expire */
        var hostAlive = S.isHost;
        Object.keys(S.players).forEach(function (id) {
          if (id === meId) return;
          if (S.players[id].demoBot) { S.players[id].at = Date.now(); if (S.players[id].isHost) hostAlive = true; return; }
          if (Date.now() - (S.players[id].at || 0) > 9000) {
            chatSystem(S.players[id].name + ' left the room.');
            if (S.players[id].isHost) S.hostGoneAt = Date.now();
            delete S.players[id];
            renderPlayers();
          } else if (S.players[id].isHost) hostAlive = true;
        });
        /* host migration: no host seen for a while → the surviving players
           hold an election (deterministic, everyone picks the same heir) */
        if (hostAlive) { S.hostGoneAt = 0; }
        else if (!S.isHost && S.phase === 'room' && !S.matchOver) {
          if (!S.hostGoneAt) S.hostGoneAt = Date.now();
          else if (Date.now() - S.hostGoneAt > (S.roundLive ? 12000 : 6000)) maybeTakeOver();
        }
      }, 3000);
      if (S.pollInt) clearInterval(S.pollInt);
    }, function () {
      U.toast('This browser cannot open arena channels. Try a recent Chrome, Edge or Firefox.', 'warn');
    });

    try { history.replaceState(null, '', 'multiplayer.html?room=' + S.code); } catch (e) { /* ignore */ }
    renderPlayers();
    if (S.pollInt) clearInterval(S.pollInt);
  }

  function paintHostPrep() {
    $('ar-ch-title').textContent = 'Ready: ' + S.challenge.title;
    $('ar-ch-brief').textContent = S.challenge.brief;
    var hintRow = $('ar-hint-row');
    if (S.challenge.hint) { hintRow.hidden = false; $('ar-hint-btn').textContent = 'Show hint'; }
    else hintRow.hidden = true;
  }

  /* ---------- v7: ONE room teardown path ----------
     • A guest leaving sends 'bye' (as before).
     • The HOST leaving — button, admin close, or tab close — CLOSES THE ROOM
       for everyone inside. The old behavior elected a new host in an
       abandoned room and left ghost rooms idling for hours.
     • A host CRASH (tab closed before any goodbye is sent) still falls back
       to the guest-side host-migration election below — untouched. */
  function teardownRoom(reason, opts) {
    opts = opts || {};
    if (S.isHost && S.code) closeRoomRow();   /* the lobby row dies with the room */
    if (S.isHost && !opts.silent) {
      T.send('room-close', { reason: String(reason || '').slice(0, 140) });
      T.send('bye', {});              /* legacy/late guests just lose the host */
    } else if (!opts.silent) {
      T.send('bye', {});
    }
    if (S.pingInt) clearInterval(S.pingInt);
    if (S.timerInt) clearInterval(S.timerInt);
    stopTimer();
    clearAutoNext();
    clearBotTimers();
    S.cdSeq++;                        /* invalidate any pending round countdown */
    setFair(false);
    T.close();
    S.phase = 'lobby';
    S.code = null;
    S.isHost = false;
    S.demo = false;
    S.rematchBusy = false;
    S.forgeBusy = false;
    S.players = Object.create(null);
    S.roundLive = false;
    S.roundDone = false;
    S.matchOver = false;
    S.mySub = null;
    S.lastActive = 0;
    $('arena-room').hidden = true;
    $('arena-lobby').hidden = false;
    try { history.replaceState(null, '', 'multiplayer.html'); } catch (e) { /* ignore */ }
    if (reason) U.toast(reason, opts.warn === false ? 'info' : 'warn');
    /* the public-rooms list resumes auto-refresh (v5 fix, kept) */
    if (S.pollInt) clearInterval(S.pollInt);
    S.pollInt = setInterval(pollRooms, 6000);
    pollRooms();
  }

  function leaveRoom() {
    teardownRoom(null);
  }

  /* ---------- host migration (v5) ---------- */

  function maybeTakeOver() {
    if (S.isHost || S.phase !== 'room' || S.matchOver) return;
    /* v5 fix: elect over FRESH players only — the stale player map used to
       re-elect the vanished host and nobody ever took over. */
    var heir = AC.electHost(playerList().map(function (p) { return p.id; }).concat([meId]));
    if (heir === meId) becomeHost(true);
  }

  function becomeHost(announce) {
    if (S.isHost) return;
    S.isHost = true;
    if (S.players[meId]) S.players[meId].isHost = true;
    S.hostGoneAt = 0;
    if ($('ar-host-actions')) {
      $('ar-host-actions').hidden = !(S.phase === 'room');
      $('ar-endround').hidden = !S.roundLive;
      $('ar-start').disabled = S.roundLive;
    }
    /* v5 fix: a new host must TAKE OVER the round clock — previously a
       migrated host inherited a stopped timer and a timed round stalled
       forever with nobody able to end it. */
    if (S.roundLive && S.roundEndsAt) {
      if (Date.now() >= S.roundEndsAt) hostCheckRoundEnd(true);
      else startTimer();
    }
    if (announce) {
      chatSystem(myName() + ' is the new host — the match continues.');
      T.send('host-change', { host: meId });
    }
    paintAdmin();   /* v7: an admin who BECOMES host swaps takeover → close */
  }

  /* ---------- v7 admin super-powers ---------- */

  /* An admin (even a guest) claims the host seat directly. Everyone else is
     told with a FORCED host-change that live hosts cannot ignore. */
  function adminTakeover() {
    if (!(iAmAdmin() && S.phase === 'room' && !S.isHost)) return;
    S.lastActive = Date.now();
    T.send('host-change', { host: meId, force: true });
    becomeHost(false);
    chatSystem('Admin ' + myName() + ' took over the room as host.');
  }

  /* An admin (even a guest) force-closes the room for everyone. */
  function adminCloseRoom() {
    if (!(iAmAdmin() && S.phase === 'room')) return;
    T.send('room-close', { reason: 'An admin closed this room.', by: myName() });
    teardownRoom('An admin closed this room — everyone is back in the lobby.', { silent: true });
  }

  /* Builds/refreshes the ADMIN CONTROL strip (wired once in boot()) */
  function paintAdmin() {
    var strip = $('ar-admin-strip');
    if (!strip) return;
    var on = iAmAdmin() && S.phase === 'room' && !S.demo;
    strip.hidden = !on;
    if (!on) { strip.innerHTML = ''; return; }
    strip.innerHTML =
      '<span class="ar-admin-label">ADMIN CONTROL</span>' +
      (S.isHost
        ? '<span class="ar-admin-note">host seat held</span>'
        : '<button type="button" class="btn btn-ink btn-sm" data-adm-act="takeover">Take over as host</button>') +
      '<button type="button" class="btn btn-danger btn-sm" data-adm-act="close">Close room for everyone</button>';
  }

  /* ---------- fair-play lock ---------- */

  function setFair(on) {
    try {
      if (N.aiTeacher && N.aiTeacher.setFairPlay) {
        N.aiTeacher.setFairPlay(on);
        if (on) chatSystem('Fair-play lock: the AI Teacher will not give solutions until the match ends.');
        else chatSystem('Match over — the AI Teacher is unlocked again.');
      }
    } catch (e) { /* ignore */ }
  }

  /* ---------- demo bots (v5) ----------
     Friendly local-only opponents, ALWAYS named "Bot-1", "Bot-2", …
     They exist only inside this browser (no broadcast messages), so no other
     player can ever mistake them for humans, and demo matches never pay XP. */

  function spawnBots(n) {
    var names = [];
    for (var i = 1; i <= n; i++) {
      var id = 'bot' + i;
      var p = touchPlayer(id, AC.botName(i), false);
      if (!p) continue;
      p.demoBot = true;
      p.last = null;
      p.hp = AC.HP_START;
      p.eliminated = false;
      names.push(AC.botName(i));
    }
    renderPlayers();
    chatSystem(names.join(', ') + ' joined as demo bots (Bot-N names, no XP).');
  }

  function keepBotsAlive() {
    Object.keys(S.players).forEach(function (id) {
      if (id.indexOf('bot') === 0 && S.players[id].demoBot) S.players[id].at = Date.now();
    });
  }

  function clearBotTimers() {
    (S.botTimers || []).forEach(function (t) { clearInterval(t); });
    S.botTimers = [];
  }

  function botSolveMs(idx) {
    var d = (S.settings && S.settings.difficulty) || 'easy';
    var base = d === 'starter' ? 15000 : d === 'easy' ? 28000 : d === 'medium' ? 48000 : 68000;
    return base + Math.random() * base * 1.1 + idx * 4500;
  }

  /* v6 bot difficulty — the demo room gets an Easy / Normal / Brutal picker.
     The level is persisted and turned into a per-bot PLAN each round: how
     fast it solves, whether it finishes at all, how far it crawls before
     stalling. Easy bots are slow and often stall; Brutal bots are quick and
     almost never give up. */
  var AR_BOT_KEY = 'nerdlyy-ar-bot';
  function botLevelId() {
    var v = null;
    try { v = localStorage.getItem(AR_BOT_KEY); } catch (e) { /* private mode */ }
    return AC.botLevelOk(v) ? v : 'normal';
  }
  function setBotLevel(id) {
    if (!AC.botLevelOk(id)) id = 'normal';
    try { localStorage.setItem(AR_BOT_KEY, id); } catch (e) { /* private mode */ }
  }

  /* Bots tick progress once the round is live and "solve" per their plan.
     Every callback re-checks that the round is still live so timers never
     leak past a round/match/leave. */
  function startBots() {
    if (!S.demo) return;
    clearBotTimers();
    var total = (S.challenge.tests || []).length;
    var level = botLevelId();
    var bots = Object.keys(S.players).filter(function (id) { return id.indexOf('bot') === 0 && S.players[id].demoBot && !S.players[id].eliminated; });
    bots.forEach(function (id, idx) {
      var p = S.players[id];
      var plan = AC.makeBotPlan(level, idx);
      p._botPlan = plan;
      var passed = 0;
      var iv = setInterval(function () {
        if (!S.roundLive || S.roundDone || S.matchOver || S.phase !== 'room' || !S.players[id] || S.players[id].eliminated) {
          clearInterval(iv);
          return;
        }
        var elapsed = Date.now() - (S.roundStartAt || Date.now());
        var cap = plan.willFinish ? total : Math.max(1, Math.floor(total * plan.stallFrac));
        if (passed < cap) {
          var shouldHave = Math.min(cap - (elapsed >= plan.solveMs ? 0 : 1), Math.floor((elapsed / Math.max(1, plan.solveMs)) * (cap + 0.35)));
          if (Math.random() < 0.6) passed = Math.max(passed, Math.max(0, shouldHave));
        }
        if (plan.willFinish && elapsed >= plan.solveMs) passed = total;
        if (passed >= total && !(p.last && p.last.done)) {
          p.last = { id: id, name: p.name, passed: total, total: total, chars: 42 + ((idx * 37 + Math.floor(plan.solveMs / 97)) % 88), timeMs: elapsed, done: true, eliminated: false, bot: true };
          chatSystem('✓ ' + p.name + ' finished all tests!');
          renderPlayers();
          if (S.isHost) hostCheckRoundEnd(false);
          clearInterval(iv);
          return;
        }
        if (passed > (p.last ? p.last.passed : 0)) {
          p.last = { id: id, name: p.name, passed: Math.min(passed, total), total: total, chars: 0, timeMs: elapsed, done: false, eliminated: false, bot: true };
          renderPlayers();
        }
      }, 1600 + idx * 400);
      S.botTimers.push(iv);
    });
  }

  /* ---------- demo match ---------- */

  function startDemo() {
    clearBotTimers();
    S.demo = true;
    S.settings = AC.validateSettings({
      mode: chosenMode,
      difficulty: $('ar-difficulty') ? $('ar-difficulty').value : 'easy',
      topic: '',
      rounds: chosenMode === 'royale' ? 3 : 1,   /* royale: enough eliminations to crown a champion */
      timeLimit: 2,                 /* v5 fix: 3 wasn't in TIMER_OPTIONS, so validateSettings silently dropped it and demo rounds ran untimed */
      stake: 0,                     /* demo never wagers XP */
      visibility: 'private',
      maxPlayers: 4
    });
    S.isHost = true;
    S.code = AC.makeRoomCode();
    var C = randomPoolChallenge();
    if (!C) { S.demo = false; U.toast('No pool challenge available for the demo right now.', 'warn'); return; }
    S.challenge = challengeFromPool(C);
    openRoom();
    spawnBots(3);
    var L = AC.BOT_LEVELS[botLevelId()] || AC.BOT_LEVELS.normal;
    chatSystem('Bot difficulty: ' + L.label + ' — change it any time from the lobby.');
  }

  /* ---------- rounds ---------- */

  function clearAutoNext() {
    if (S.autoNext) { clearTimeout(S.autoNext); S.autoNext = null; }
  }

  function startRound(challenge) {
    if (!S.isHost) return;
    if (S.roundLive) return;                 /* a round is already running */
    S.lastActive = Date.now();               /* v7 idle clock */
    clearAutoNext();                          /* manual start cancels the pending auto-advance */
    var nextRound = S.round + 1;
    if (nextRound > S.settings.rounds) { endMatch(); return; }
    /* +3.2 s: the 3-2-1-GO countdown must not eat into solve time
       (previously a 2-minute round really gave ~1 min 57 s). */
    var endsAt = S.settings.timeLimit ? Date.now() + S.settings.timeLimit * 60000 + 3200 : 0;
    if (S.settings.mode !== 'royale') {
      /* royale keeps eliminations across rounds; others reset HP */
      Object.keys(S.players).forEach(function (id) { S.players[id].hp = AC.HP_START; S.players[id].eliminated = false; S.players[id].last = null; });
    } else {
      Object.keys(S.players).forEach(function (id) { S.players[id].last = null; });
    }
    var msg = {
      challenge: challenge || S.challenge,
      round: nextRound,
      endsAt: endsAt,
      hostNow: Date.now(),
      settings: S.settings,
      scores: S.scores,
      players: Object.keys(S.players).filter(function (id) { return !S.players[id].eliminated; })
    };
    T.send('start', msg);
    beginRound(msg);          /* the host plays too */
  }

  function beginRound(msg) {
    S.settings = msg.settings || S.settings;
    S.challenge = sanitizeArenaChallenge(msg.challenge);   /* v5: a wire-delivered round must stay solvable */
    S.round = msg.round;
    if (typeof msg.hostNow === 'number') S.clockOffset = Date.now() - msg.hostNow;
    S.roundEndsAt = msg.endsAt ? msg.endsAt + (S.clockOffset || 0) : 0;
    S.scores = cleanScores(msg.scores, S.scores);
    S.roundLive = true;
    S.roundDone = false;
    S.matchOver = false;        /* v5 fix: guests stayed matchOver after a rematch forever */
    S.mySub = null;
    /* host-clock round start: cross-device timeMs comparisons are now fair
       (previously every tab measured from its own countdown end). */
    S._roundDue = (typeof msg.hostNow === 'number' ? msg.hostNow : Date.now()) + 3100;
    setFair(true);                     /* every player: AI locked until the match ends */
    (msg.players || []).forEach(function (id) {
      if (S.players[id] && S.settings.mode !== 'royale') { S.players[id].hp = AC.HP_START; S.players[id].eliminated = false; }
    });
    (msg.players || []).forEach(function (id) { if (S.players[id]) S.players[id].last = null; });

    S.cdSeq++;
    var seq = S.cdSeq;
    countdown(function () {
      if (seq !== S.cdSeq) return;             /* a newer round replaced this countdown */
      if (S.phase !== 'room') return;          /* we left the room mid-countdown */
      S.roundStartAt = S._roundDue + (S.clockOffset || 0);
      if (!S.roundStartAt || Date.now() < S.roundStartAt) S.roundStartAt = Date.now();
      ensureRoundUi(false);
      chatSystem('Round ' + S.round + ' started: ' + S.challenge.title);
      if (S.demo) startBots();
    });
  }

  /* One shared "the round is on" UI writer — used by the round start AND by
     late joiners applying a mid-round sync.
     keepCode=true (mid-round sync) preserves the code the player already
     wrote — previously a reconnect wiped it back to the starter. */
  function ensureRoundUi(keepCode) {
    $('ar-waiting').hidden = true;
    $('ar-ide').hidden = false;
    $('ar-ch-title').textContent = S.challenge.title;
    $('ar-ch-brief').textContent = S.challenge.brief;
    $('ar-round-chip').textContent = 'Round ' + S.round + ' / ' + S.settings.rounds;
    ensureEditor();
    var hadCode = ed && typeof ed.get === 'function' && String(ed.get() || '').trim().length > 0;
    if (ed && (!keepCode || !hadCode)) ed.set(S.challenge.starter || '');
    $('ar-submit').disabled = false;
    $('ar-run').disabled = false;
    /* v5.8: the IDE console + metadata line must never carry stale output
       into a new round; the stdin tab is cleared too — last round's input()
       values are the classic source of "why does Run print nonsense". */
    var arCon = $('ar-out');
    if (arCon) arCon.innerHTML = '';
    setMeta('');
    var arStdin = $('ar-stdin-in');
    if (arStdin) arStdin.value = '';
    showTermTab('terminal');
    var bc = $('ar-breadcrumb');
    if (bc) bc.textContent = 'Round ' + S.round + ' · ' + ((AC.MODES[S.settings.mode] || AC.MODES.race).label);
    var runStateEl = $('ar-run-state');
    if (runStateEl) runStateEl.textContent = '';
    var hintRow = $('ar-hint-row');
    if (S.challenge.hint) { hintRow.hidden = false; $('ar-hint-btn').textContent = 'Show hint'; $('ar-hint-btn').dataset.open = ''; }
    else hintRow.hidden = true;
    var golf = S.settings.mode === 'golf';
    $('ar-golf-count').hidden = !golf;
    $('ar-submit').textContent = defaultSubmitLabel();
    if (golf) updateGolfCount();
    if (S.settings.timeLimit) startTimer();
    /* v5 fix: host controls used to VANISH after round 1 (renderRoundResult
       hid them and nothing restored them) — the host could no longer end a
       round early or re-forge. Start is disabled while the round runs; the
       new End-round button is the backstop for silent players. */
    if (S.isHost) {
      $('ar-host-actions').hidden = false;
      $('ar-start').disabled = true;
      $('ar-start').textContent = '▶ Round running';
      $('ar-endround').hidden = false;
      $('ar-forge').disabled = true;
    }
    renderPlayers();
  }

  /* The editor is created lazily on the first round — the textarea must be
     visible for the editor's layer measurements. If the fancy editor fails
     to initialise we fall back to a plain textarea so the round is ALWAYS
     playable and submittable (a null editor used to make Submit a no-op).
     v5.8: the workspace AROUND the editor is now the full Playground IDE —
     tab bar, toolbar, terminal with stdin tab, status bar, 17 themes —
     minus the file Explorer, Packages and Debug views (an arena round is
     one file judged live). That chrome is static HTML; wireArenaIde()
     below wires it once at boot. */
  var AR_FONT_KEY = 'nerdlyy-ar-font';
  var AR_THEME_KEY = 'nerdlyy-ar-theme';
  var AR_TERM_H_KEY = 'nerdlyy-ar-term-h';
  var AR_TIMEOUT_KEY = 'nerdlyy-ar-timeout';
  var AR_THEME_IDS = ['nerdlyy', 'catppuccin', 'gruvbox', 'rose-pine', 'ayu', 'kanagawa', 'everforest', 'monokai', 'dracula', 'nord', 'one-dark', 'tokyo', 'github-dark', 'solarized', 'high-contrast', 'github', 'solarized-light'];
  function ensureEditor() {
    var ta = $('ar-code');
    if (!ta) return null;
    if (ed) return ed;
    try {
      if (N.editor && N.editor.create) {
        ed = N.editor.create(ta, {
          onChange: function () {
            if (S.settings && S.settings.mode === 'golf') updateGolfCount();
          },
          onRun: function () { var b = $('ar-run'); if (b && !b.disabled) b.click(); },
          onSave: function () { var b = $('ar-submit'); if (b && !b.disabled) b.click(); },
          onCaret: function (c) {
            var el = $('ar-caret');
            if (el && c) el.textContent = 'Ln ' + (c.line || 1) + ', Col ' + (c.col || 1);
          }
        });
        try {
          var px = Number(localStorage.getItem(AR_FONT_KEY) || 0);
          if (px) ed.setFont(px);
        } catch (e2) { /* private mode */ }
      }
    } catch (e) {
      console.warn('arena editor fallback:', e && e.message || e);
      ed = null;
    }
    if (!ed) {
      ed = {
        get: function () { return ta.value; },
        set: function (v) { ta.value = v == null ? '' : v; }
      };
    }
    return ed;
  }

  /* ---------- v5.8 Arena IDE chrome — same code path as the Playground ---- */

  var IDE = null;            /* cached #ar-ide workspace element */
  var RUN = { running: false };   /* free-Run state (the judge has its own) */
  var inputRow = null;       /* live input() row (term-input.js) */
  var interactiveRun = false;

  /* v6.1: same fix as the IDE terminals — one element per run of same-kind output and
     one scroll per frame (a forced layout per printed line froze the page). */
  var lastOut = null, lastOutCls = '', scrollQueued = false, stickToBottom = true;
  function write(text, cls) {
    var con = $('ar-out');
    if (!con) return;
    cls = cls || '';
    if (!scrollQueued) stickToBottom = con.scrollTop + con.clientHeight >= con.scrollHeight - 28;   /* one layout per frame */
    if (lastOut && lastOutCls === cls && con.lastChild === lastOut && lastOut.firstChild) {
      lastOut.firstChild.appendData(text);          /* raw program output — never HTML */
    } else {
      var span = document.createElement('span');
      if (cls) span.className = cls;
      span.appendChild(document.createTextNode(text));   /* raw program output — never HTML */
      con.appendChild(span);
      lastOut = span; lastOutCls = cls;
    }
    if (!scrollQueued) {
      scrollQueued = true;
      requestAnimationFrame(function () {
        scrollQueued = false;
        var c = $('ar-out');
        if (c && stickToBottom) c.scrollTop = c.scrollHeight;
      });
    }
  }

  function setMeta(t) { var el = $('ar-meta'); if (el) el.textContent = t || ''; }

  function showTermTab(which) {
    var term = $('ar-term');
    if (!term) return;
    term.setAttribute('data-tab', which);
    var btns = term.querySelectorAll('.ide-ttab');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('active', btns[i].getAttribute('data-ttab') === which);
    }
  }

  function currentTimeout() {
    var sel = $('ar-timeout');
    return (sel && Number(sel.value)) || 15000;
  }

  /* Free Run — the exact Playground run flow: live stdio, stdin tab, loop
     kill, exit-code metadata. The JUDGE path (submitSolution) stays
     separate: it runs the same engine but with the challenge's tests. */
  function runMyCode() {
    var codeEd = ensureEditor();
    if (!codeEd || !N.pyengine) return;
    if (RUN.running) return;
    if (S.judging) { U.toast('The judge is running — you can Run again once it finishes.', 'info'); return; }
    var code = codeEd.get();
    RUN.running = true;
    var runBtn = $('ar-run');
    if (runBtn) runBtn.disabled = true;
    interactiveRun = !!N.pyengine.interactiveAvailable();
    showTermTab('terminal');
    var con = $('ar-out');
    if (con) con.innerHTML = '';
    setMeta('python3 — running…');
    if (N.pyengine.status() !== 'ready') write('⌛ Preparing the local Python runtime if needed…\n', 'out-meta');
    N.pyengine.load().then(function () {
      if (con) con.innerHTML = '';
      write('$ python round.py\n', 'out-meta');
      return N.pyengine.run(code, {
        stdin: ($('ar-stdin-in') ? $('ar-stdin-in').value : ''),
        timeoutMs: currentTimeout(),
        interactive: interactiveRun,
        onInputRequest: function (prompt) {
          if (!interactiveRun || !inputRow) return;
          showTermTab('terminal');
          inputRow.begin({ prompt: prompt || '' });
          setMeta('waiting for input — type after the prompt ⌨');
        },
        onInputCancelled: function () { if (inputRow) inputRow.end(); },
        onStdio: function (t) { write(t, 'out-stdio'); },
        onOutput: function (t, stream) { write(t, stream === 'stderr' ? 'out-stderr' : ''); }
      });
    }).then(function (r) {
      RUN.running = false;
      if (runBtn) runBtn.disabled = false;
      if (inputRow) inputRow.end();
      if (r.timedOut) {
        write(r.error + '\n', 'out-warn');
        write('■ Process killed — the engine was restarted; it reboots on your next run.\n', 'out-meta');
        setMeta('killed after ' + (r.elapsed / 1000).toFixed(0) + ' s · exit 137');
      } else if (r.error) {
        if (r.error.indexOf('Run cancelled') < 0) {
          write(r.error + '\n', 'out-error');
          write('✗ Finished with an error (exit 1)\n', 'out-error');
          setMeta('finished with an error in ' + (r.elapsed / 1000).toFixed(1) + ' s · exit 1');
        }
        if (r.error.indexOf('EOFError') >= 0 && !N.pyengine.interactiveAvailable()) {
          showTermTab('input');
          write('Tip: the program asked for input() but live typing is not available in this browser session.\n' +
                'Type the values in the “Input (stdin)” tab (one per line), then Run again.\n', 'out-warn');
        }
      } else {
        write('✓ Finished (exit 0)\n', 'out-ok');
        setMeta('finished in ' + (r.elapsed / 1000).toFixed(1) + ' s · exit 0');
      }
    }).catch(function (e) {
      RUN.running = false;
      if (runBtn) runBtn.disabled = false;
      if (inputRow) inputRow.end();
      write(String(e && e.message || e) + '\n', 'out-error');
      setMeta('run failed');
    });
  }

  function wireArenaIde() {
    if (IDE) return IDE;
    IDE = $('ar-ide');
    if (!IDE) return null;

    /* --- editor theme: the same 17 palettes as the Playground IDE --- */
    var themeSel = $('ar-theme');
    var startTheme = 'nerdlyy';
    try { startTheme = localStorage.getItem(AR_THEME_KEY) || startTheme; } catch (e) { /* private mode */ }
    function applyTheme(theme) {
      if (AR_THEME_IDS.indexOf(theme) < 0) theme = 'nerdlyy';
      IDE.setAttribute('data-theme', theme);
      if (themeSel) themeSel.value = theme;
      try { localStorage.setItem(AR_THEME_KEY, theme); } catch (e2) { /* private mode */ }
    }
    applyTheme(startTheme);
    if (themeSel) {
      themeSel.addEventListener('change', function () { applyTheme(themeSel.value); });
      if (N.themePicker && N.themePicker.enhance) {
        try { N.themePicker.enhance(themeSel); } catch (e) { /* native select still works */ }
      }
    }

    /* --- engine status chip (same wording as the Playground status bar) --- */
    if (N.pyengine && N.pyengine.onChange) {
      N.pyengine.onChange(function (s) {
        var chip = $('ar-engine');
        if (!chip) return;
        if (s === 'idle') { chip.textContent = 'engine idle'; chip.className = 'badge badge-dim'; }
        else if (s === 'booting') { chip.textContent = 'booting Python…'; chip.className = 'badge badge-info'; }
        else if (s === 'ready') { chip.textContent = 'Python ready'; chip.className = 'badge badge-ok'; }
        else if (s === 'running') { chip.textContent = 'running…'; chip.className = 'badge badge-info'; }
        else { chip.textContent = 'engine restarts on next run'; chip.className = 'badge badge-plan'; }
      });
    }

    /* --- toolbar: run / stop / clear --- */
    var runBtn = $('ar-run');
    if (runBtn) runBtn.addEventListener('click', runMyCode);
    var stopBtn = $('ar-stop');
    if (stopBtn) stopBtn.addEventListener('click', function () {
      if (S.judging) { U.toast('The judge is running — Stop stays locked so it can never kill a submission.', 'warn'); return; }
      var wasRunning = RUN.running || (N.pyengine && N.pyengine.status() === 'running');
      if (wasRunning) {
        N.pyengine.respawn();
        RUN.running = false;
        if (runBtn) runBtn.disabled = false;
        if (inputRow) inputRow.end();
        setMeta('stopped by user · exit 130');
        write('■ Stopped — engine killed. It reboots on your next run and the judge is unaffected.\n', 'out-meta');
      } else {
        setMeta('nothing is running — engine kept');
      }
    });
    var clearBtn = $('ar-clear');
    if (clearBtn) clearBtn.addEventListener('click', function () {
      var con = $('ar-out');
      if (con) con.innerHTML = '';
      setMeta('');
    });

    /* --- format + font size --- */
    var fmt = $('ar-format');
    if (fmt) fmt.addEventListener('click', function () {
      var codeEd = ensureEditor();
      if (!codeEd || !codeEd.format) return;
      var r = codeEd.format();
      if (N.utils && N.utils.toast) {
        N.utils.toast(r && r.ok ? (r.changed ? 'Code formatted — Ctrl+Z to undo.' : 'Code is already tidy.') : 'Could not format safely — check for unbalanced brackets.', r && r.ok ? 'ok' : 'warn');
      }
    });
    function currentFont() {
      try { return Number(localStorage.getItem(AR_FONT_KEY) || 0) || 14; } catch (e) { return 14; }
    }
    function zoom(dir) {
      var codeEd = ensureEditor();
      if (!codeEd || !codeEd.setFont) return;
      var next = codeEd.setFont(currentFont() + dir);   /* editor clamps to 11–22 px */
      try { localStorage.setItem(AR_FONT_KEY, String(next)); } catch (e) { /* private mode */ }
    }
    var fm = $('ar-font-minus');
    var fp = $('ar-font-plus');
    if (fm) fm.addEventListener('click', function () { zoom(-1); });
    if (fp) fp.addEventListener('click', function () { zoom(1); });

    /* --- fullscreen (same .ny-fs mechanics as the Playground) --- */
    var fsBtn = $('ar-fullscreen');
    function syncFsLabel(on) {
      if (!fsBtn) return;
      fsBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      var lbl = fsBtn.querySelector('.ide-fs-label');
      if (lbl) lbl.textContent = on ? 'Exit' : 'Fullscreen';
    }
    if (fsBtn) fsBtn.addEventListener('click', function () {
      if (!IDE) return;
      var on = N.editor.fullscreen(IDE);
      syncFsLabel(on);
      setTimeout(function () { var codeEd = ensureEditor(); if (codeEd && codeEd.refresh) codeEd.refresh(); }, 280);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && IDE && IDE.classList.contains('ny-fs')) {
        syncFsLabel(false);
        setTimeout(function () { var codeEd = ensureEditor(); if (codeEd && codeEd.refresh) codeEd.refresh(); }, 280);
      }
    });

    /* --- terminal tabs + quick actions --- */
    var term = $('ar-term');
    if (term) {
      var ttabs = term.querySelectorAll('.ide-ttab');
      for (var ti = 0; ti < ttabs.length; ti++) {
        (function (b) {
          b.addEventListener('click', function () { showTermTab(b.getAttribute('data-ttab')); });
        })(ttabs[ti]);
      }
    }
    var termCopy = $('ar-term-copy');
    if (termCopy) termCopy.addEventListener('click', function () {
      var con2 = $('ar-out');
      var text = con2 ? (con2.innerText || '') : '';
      var done = function () { U.toast('Terminal output copied.', 'ok'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done).catch(function () { U.toast('Could not copy — select the text manually.', 'warn'); });
      else U.toast('Clipboard is not available in this browser.', 'warn');
    });
    var termClear = $('ar-term-clear');
    if (termClear) termClear.addEventListener('click', function () {
      var con3 = $('ar-out');
      if (con3) con3.innerHTML = '';
      setMeta('');
    });

    /* --- live input row (VS Code-style input() in the terminal) --- */
    if (N.termInput && N.termInput.create && $('ar-out')) {
      inputRow = N.termInput.create($('ar-out'), {
        onLine: function (line) { N.pyengine.stdinSend(line); },
        onCancel: function () {
          N.pyengine.stdinCancel();
          write('⌨ Input cancelled — the program sees EOF.\n', 'out-meta');
        }
      });
    }

    /* --- resizable terminal (drag + double-click reset, persisted) --- */
    var split = $('ar-term-split');
    var termEl = $('ar-term');
    var drag = null;
    function setTermH(px, persist) {
      if (!termEl) return;
      var h = Math.max(130, Math.min(px, Math.min(window.innerHeight * 0.75, 720)));
      termEl.style.setProperty('--term-h', h + 'px');
      if (persist) { try { localStorage.setItem(AR_TERM_H_KEY, String(h)); } catch (e) { /* ignore */ } }
    }
    try {
      var savedH = Number(localStorage.getItem(AR_TERM_H_KEY) || 0);
      if (savedH && termEl) termEl.style.setProperty('--term-h', savedH + 'px');
    } catch (e) { /* private mode */ }
    if (split && termEl) {
      split.addEventListener('pointerdown', function (e) {
        drag = { y: e.clientY, h: termEl.getBoundingClientRect().height };
        split.classList.add('dragging');
        termEl.classList.add('no-anim');
        try { split.setPointerCapture(e.pointerId); } catch (e2) { /* ignore */ }
        e.preventDefault();
      });
      split.addEventListener('pointermove', function (e) {
        if (!drag) return;
        setTermH(drag.h + (drag.y - e.clientY), false);
      });
      split.addEventListener('pointerup', function (e) {
        if (!drag) return;
        split.classList.remove('dragging');
        termEl.classList.remove('no-anim');
        try { split.releasePointerCapture(e.pointerId); } catch (e2) { /* ignore */ }
        setTermH(termEl.getBoundingClientRect().height, true);
        drag = null;
      });
      split.addEventListener('dblclick', function () {
        if (termEl) termEl.style.removeProperty('--term-h');
        try { localStorage.removeItem(AR_TERM_H_KEY); } catch (e) { /* ignore */ }
        if (termEl) { termEl.classList.add('resize-anim'); setTimeout(function () { termEl.classList.remove('resize-anim'); }, 320); }
      });
    }

    /* --- loop-kill time limit (persisted, same semantics as Playground) --- */
    var timeoutSel = $('ar-timeout');
    if (timeoutSel) {
      try {
        var savedT = Number(localStorage.getItem(AR_TIMEOUT_KEY) || 0);
        if (savedT) timeoutSel.value = String(savedT);
      } catch (e) { /* private mode */ }
      timeoutSel.addEventListener('change', function () {
        try { localStorage.setItem(AR_TIMEOUT_KEY, timeoutSel.value); } catch (e2) { /* private mode */ }
      });
    }

    return IDE;
  }

  /* ---------- v5.8 round-start overlay ----------
     A cinematic 3-2-1-GO: brand-glow backdrop with blur, an SVG progress
     ring that drains per tick, the number popping with a spring + blur-in,
     the challenge title and mode chip rising beneath, and a green GO burst
     with rotating rays. Same 850 ms beat as before (the round-timer
     compensation in startRound() still matches), same sound cues, and a
     prefers-reduced-motion fallback that shows plain numbers with fades. */
  function countdown(fn) {
    var prev = document.getElementById('ar-countdown');
    if (prev && prev.parentNode) prev.parentNode.removeChild(prev);
    var reduced = typeof matchMedia === 'function' &&
      matchMedia('(prefers-reduced-motion: reduce)').matches;
    var ch = S.challenge || {};
    var modeLabel = (S.settings && AC.MODES && AC.MODES[S.settings.mode] && AC.MODES[S.settings.mode].label) || 'Speed Race';
    var el = document.createElement('div');
    el.className = 'ar-countdown' + (reduced ? ' ar-cd-calm' : '');
    el.id = 'ar-countdown';
    el.setAttribute('role', 'timer');
    el.setAttribute('aria-live', 'assertive');
    el.innerHTML =
      '<div class="ar-cd-stage">' +
        '<div class="ar-cd-dots" aria-hidden="true"></div>' +
        '<div class="ar-cd-rays" aria-hidden="true"></div>' +
        '<div class="ar-cd-kicker" aria-hidden="true">' +
          '<img src="assets/img/nerdlyy_transparent_logo.png" alt="" onerror="this.style.display=\'none\'">' +
          '<span>NERDLYY ARENA</span>' +
        '</div>' +
        '<div class="ar-cd-ring">' +
          '<svg viewBox="0 0 190 190" aria-hidden="true">' +
            '<defs><linearGradient id="arCdGrad" x1="0" y1="0" x2="1" y2="1">' +
              '<stop offset="0%" stop-color="#FF6B50"/><stop offset="55%" stop-color="#FFD166"/><stop offset="100%" stop-color="#9DD9C7"/>' +
            '</linearGradient></defs>' +
            '<circle class="ar-cd-track" cx="95" cy="95" r="81"></circle>' +
            '<circle class="ar-cd-bar" cx="95" cy="95" r="81"></circle>' +
          '</svg>' +
          '<span class="ar-cd-num">3</span>' +
        '</div>' +
        '<div class="ar-cd-side">' +
          '<span class="ar-cd-mode">' + U.esc(modeLabel) + '</span>' +
          '<span class="ar-cd-title">' + U.esc(ch.title || 'Round starting') + '</span>' +
          '<span class="ar-cd-sub">First to pass every test takes the round — judge opens at GO</span>' +
        '</div>' +
      '</div>';
    document.body.appendChild(el);
    var numEl = el.querySelector('.ar-cd-num');
    var barEl = el.querySelector('.ar-cd-bar');
    arSound('countdown');            /* v5 opt-in cue — the overlay remains the real signal */
    function popTick(n) {
      numEl.textContent = String(n);
      if (!reduced) {
        if (barEl) { barEl.style.animation = 'none'; void barEl.getBoundingClientRect(); barEl.style.animation = ''; }
        numEl.style.animation = 'none';
        void numEl.offsetWidth;
        numEl.style.animation = '';
      }
    }
    popTick(3);
    var n = 3;
    var iv = setInterval(function () {
      n--;
      if (n <= 0) {
        clearInterval(iv);
        el.classList.add('ar-cd-go');
        numEl.textContent = 'GO!';
        arSound('go');
        setTimeout(function () { el.classList.add('ar-cd-out'); }, reduced ? 250 : 640);
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, reduced ? 620 : 1180);
        fn();
      } else {
        popTick(n);
        arSound('countdown');
      }
    }, 850);
  }

  function startTimer() {
    stopTimer();
    var el = $('ar-timer-live');
    if (!el) return;
    el.hidden = false;
    S.timerInt = setInterval(function () {
      var left = Math.max(0, S.roundEndsAt - Date.now());
      var m = Math.floor(left / 60000), s = Math.floor((left % 60000) / 1000);
      var txt = $('ar-timer-text');
      if (txt) txt.textContent = m + ':' + String(s).padStart(2, '0');
      else el.textContent = m + ':' + String(s).padStart(2, '0');
      el.classList.toggle('ar-timer-low', left < 30000 && left > 0);
      if (left <= 0 && S.isHost && S.roundLive) hostCheckRoundEnd(true);
      if (left <= 0) stopTimer();
    }, 500);
  }

  function stopTimer() {
    if (S.timerInt) clearInterval(S.timerInt);
    S.timerInt = null;
    var el = $('ar-timer-live');
    if (el) { el.hidden = true; el.classList.remove('ar-timer-low'); }
  }

  function updateGolfCount() {
    if (!ed) return;
    var n = AC.countChars(ed.get());
    var el = $('ar-golf-count');
    /* v5: the pack's shortest-code icon leads the live golf counter */
    if (el) el.innerHTML = '<img class="ar-chip-ico" src="assets/icons/match-modes/shortest-code.svg" alt="" aria-hidden="true">' + n + ' chars';
  }

  /* ---------- judging + submissions ---------- */

  /* Never put submitted source code on the live room broadcast. The local
     submission retains its code for the winner-only post-round reveal. */
  function submissionForWire(submission) {
    var number = function (value, max) {
      var parsed = Number(value);
      return isFinite(parsed) ? Math.max(0, Math.min(max, Math.floor(parsed))) : 0;
    };
    var summary = {
      id: String(submission.id || '').slice(0, 32),
      name: String(submission.name || 'Player').slice(0, 16),
      passed: number(submission.passed, 1000),
      total: number(submission.total, 1000),
      chars: number(submission.chars, 100000),
      timeMs: number(submission.timeMs, 86400000),
      done: !!submission.done,
      eliminated: !!submission.eliminated
    };
    if (typeof submission.hp === 'number' && isFinite(submission.hp)) {
      summary.hp = number(submission.hp, 100);
    }
    return summary;
  }

  function cleanWireSubmission(raw, peerId, player) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)
      || !validRemotePeerId(peerId) || !player) return null;
    var passed = Number(raw.passed);
    var total = Number(raw.total);
    if (!Number.isInteger(passed) || !Number.isInteger(total)
      || total < 1 || total > 1000 || passed < 0 || passed > total) return null;
    var result = {
      id: peerId,
      name: player.name,
      passed: passed,
      total: total,
      chars: Number.isFinite(Number(raw.chars))
        ? Math.max(0, Math.min(100000, Math.floor(Number(raw.chars))))
        : 0,
      timeMs: Number.isFinite(Number(raw.timeMs))
        ? Math.max(0, Math.min(86400000, Math.floor(Number(raw.timeMs))))
        : 0,
      done: passed === total,
      eliminated: false
    };
    if (S.settings && S.settings.mode === 'hp' && typeof raw.hp === 'number' && Number.isFinite(raw.hp)) {
      result.hp = Math.max(0, Math.min(AC.HP_START, Math.floor(raw.hp)));
      result.eliminated = result.hp <= 0;
    }
    return result;
  }

  function submitSolution() {
    if (!S.roundLive || S.roundDone) return;
    if (S.judging) return;                       /* one judge at a time */
    S.lastActive = Date.now();                   /* v7 idle clock */
    if (!S.challenge || !S.settings) return;
    var codeEd = ensureEditor();
    if (!codeEd) return;
    /* v5 fix: eliminated (royale) and out-of-hearts (hp) players could keep
       submitting — their results polluted placements and could even announce
       wins for players who were already out. */
    var meP = S.players[meId] || touchPlayer(meId, myName(), S.isHost);
    if (S.settings.mode === 'royale' && meP.eliminated) {
      U.toast('You are eliminated — you are back when the next round starts.', 'warn');
      return;
    }
    if (S.settings.mode === 'hp' && typeof meP.hp === 'number' && meP.hp <= 0) {
      U.toast('Out of hearts — wait for the next round to rejoin.', 'warn');
      return;
    }
    var btn = $('ar-submit');
    btn.disabled = true;
    btn.textContent = '⏳ Judging…';   /* v5 UI: honest busy state while Pyodide runs */
    var runStateEl = $('ar-run-state');
    if (runStateEl) runStateEl.textContent = 'Judging…';
    /* v5.8 judging UX: the engine is shared with free-Run, so lock Stop and
       Run while the judge owns it; the terminal shows each test live. */
    S.judging = true;
    var arCon = $('ar-out');
    if (arCon) arCon.innerHTML = '';
    showTermTab('terminal');
    write('⚖ Judging with the arena judge — same tests, every player…\n', 'out-meta');
    var code = codeEd.get();
    /* v6 winner-code reveal: the code NEVER rides on the live submission
       broadcast (nobody can peek mid-round). It stays local in S.mySub and
       is shared only AFTER the round, by the winner, via a 'reveal' frame. */
    var myCodeSnapshot = String(code || '').slice(0, 8000);
    N.pyengine.load().then(function () {
      return N.pyengine.runTests(S.challenge, code, function (r, idx, total) {
        /* v5.8: live per-test lines — you SEE the judge work instead of
           staring at a frozen button. Each line lands the moment its test
           finished, with expected/got detail under every failure. */
        setMeta('judging ' + (idx + 1) + '/' + total + ' — ' + r.name);
        judgeLine(r, idx, total);
      });
    }).then(function (results) {
      if (!S.roundLive || S.roundDone) {
        /* v6 fix: a round that ended WHILE judging left the button frozen
           on "⏳ Judging…" until the next round started. */
        S.judging = false;
        btn.disabled = false;
        btn.textContent = defaultSubmitLabel();
        if (runStateEl) runStateEl.textContent = 'Round ended before your submission counted.';
        return;
      }
      S.judging = false;
      var passed = results.filter(function (r) { return r.pass; }).length;
      var total = results.length;
      var allPassed = total > 0 && passed === total;
      var mode = S.settings.mode;
      var p = touchPlayer(meId, myName(), S.isHost);
      var sub = {
        id: meId, name: myName(),
        passed: passed, total: total,
        chars: AC.countChars(code),
        timeMs: Math.max(0, Date.now() - (S.roundStartAt || Date.now())),
        done: allPassed, eliminated: p.eliminated || false,
        code: myCodeSnapshot
      };
      if (mode === 'hp' && !allPassed) {
        p.hp = AC.hpAfter(p.hp, false);
        sub.hp = p.hp;
        if (p.hp <= 0) { sub.done = true; sub.eliminated = true; }
      }
      /* v5 sound cue (opt-in): the judged result already shows in the run
         line + test list; the sound just makes it pop while you code. */
      arSound(allPassed ? 'testPass' : 'testFail');
      if (mode === 'hp' && !allPassed) arSound('heartLost');
      if (mode === 'golf') {
        /* v5: a failing or LONGER re-submit never erases your best passing
           submission — the room always sees your best golf score. */
        sub = AC.golfKeepBest(S.mySub, sub);
      }
      S.mySub = sub;
      p.last = sub;
      T.send('submit', { submission: submissionForWire(sub) });
      paintJudgeVerdict(results, allPassed, mode, sub);
      if (runStateEl) runStateEl.textContent = allPassed
        ? 'All tests passed! ' + (mode === 'golf' ? sub.chars + ' chars · ' : '') + (sub.timeMs / 1000).toFixed(1) + 's'
        : passed + ' of ' + total + ' tests passed — ' + (mode === 'hp' ? 'you lost a heart' + (typeof p.hp === 'number' && p.hp > 0 ? ' — ' + p.hp + ' left!' : '!') : 'fix and resubmit — the round is still live.');
      if (mode === 'hp' && p.hp <= 0 && !allPassed) {
        N.celebrate && N.celebrate.banner('Out of hearts for this round!', 'danger');
      }
      /* v5 fix: submissions used to lock the button FOREVER after the first
         attempt (a failed submit meant you could never retry). While the
         round is live you can always submit again. */
      btn.disabled = S.roundDone;
      btn.textContent = golfLabel(mode, sub);
      renderPlayers();
      if (S.isHost) hostCheckRoundEnd(false);
    }).catch(function (e) {
      S.judging = false;
      btn.disabled = false;
      btn.textContent = defaultSubmitLabel();
      if (runStateEl) runStateEl.textContent = 'Judge error — try again.';
      write(String(e && e.message || e) + '\n', 'out-error');
      setMeta('judge error');
      U.toast(String(e && e.message || e), 'warn');
    });
  }

  /* v5 UI: one place that knows what the submit button should say */
  function defaultSubmitLabel() {
    return S.settings && S.settings.mode === 'golf' ? 'Submit (golf score)' : 'Submit solution';
  }
  function golfLabel(mode, sub) {
    if (mode !== 'golf') return 'Submit solution';
    return sub && sub.done && sub.passed === sub.total ? 'Submit a shorter one!' : 'Submit (golf score)';
  }

  /* v5.8 judge rendering — the terminal IS the result panel now.
     judgeLine paints each test the moment it finishes (colored, with the
     expected/got diff under failures); paintJudgeVerdict closes with the
     round verdict line + golf/hp context. */
  function judgeLine(r, idx, total) {
    var head = '(' + (idx + 1) + '/' + total + ') ';
    if (r.timedOut) {
      write(head + '✗ ' + r.name + ' — timed out (infinite loop?)\n', 'out-warn');
    } else if (r.error) {
      write(head + '✗ ' + r.name + ' — crashed\n', 'out-error');
      write(String(r.error).split('\n').slice(0, 4).join('\n') + '\n', 'out-error');
    } else if (r.pass) {
      write(head + '✓ ' + r.name + (r.lenient ? ' — passed (flexible match)' : '') + '\n', 'out-ok');
    } else {
      write(head + '✗ ' + r.name + '\n', 'out-error');
      write('   expected ' + JSON.stringify(String(r.expected == null ? '' : r.expected).slice(0, 120)) +
        '\n   got      ' + JSON.stringify(String(r.got == null ? '' : r.got).slice(0, 120)) + '\n', 'out-stderr');
    }
  }

  function paintJudgeVerdict(results, allPassed, mode, sub) {
    var total = results.length;
    var passed = results.filter(function (r) { return r.pass; }).length;
    if (allPassed) {
      write('★ All ' + total + ' tests passed' + (mode === 'golf' ? ' — ' + sub.chars + ' chars' : '') + '! Submitted to the room.\n', 'out-ok');
      setMeta('all tests passed · submitted');
    } else {
      write(passed + ' of ' + total + ' tests passed — ' +
        (mode === 'hp' ? 'you lost a heart.' : 'fix and resubmit, the round is still live.') + '\n', 'out-warn');
      setMeta(passed + '/' + total + ' tests');
    }
  }

  /* ---------- host: round + match decisions ---------- */

  function hostCheckRoundEnd(fromTimer) {
    if (!S.isHost || !S.roundLive || S.roundDone) return;
    S.lastActive = Date.now();                 /* v7 idle clock */
    var mode = S.settings.mode;
    var subs = playerList().map(function (p) { return p.last || { id: p.id, name: p.name, passed: 0, total: (S.challenge.tests || []).length, done: false, chars: 0, hp: p.hp, eliminated: p.eliminated }; });
    var active = subs.filter(function (s) { return !s.eliminated; });
    var winner = null, decided = false;

    if (mode === 'race') {
      winner = AC.raceWinner(subs);
      decided = !!winner || !!fromTimer;      /* v5: a timed race with no finisher ENDS (draw) */
    } else if (mode === 'golf') {
      decided = fromTimer || AC.allDone(subs);
      winner = decided ? AC.golfBest(subs) : null;
    } else if (mode === 'hp') {
      winner = AC.hpWinner(subs);
      /* v5: explicit burnout check — the round ends when NO player is
         still standing (everyone out of hearts = draw) or the timer fired. */
      decided = !!winner || !!fromTimer || active.length === 0;
      if (!winner && decided) winner = null;   // mutual burnout / timer = draw
    } else if (mode === 'royale') {
      /* v5 fix: a 2-player royale where the last active solver finishes
         never hit the champion check (it sat behind the `decided` guard and
         `allDone` counted eliminated players' empty subs) — the round hung
         until the timer. The champion is checked FIRST, always. */
      var champNow = AC.royaleChampion(subs.map(function (s) {
        var p = S.players[s.id] || s;
        return { id: s.id, name: s.name, eliminated: p.eliminated, done: s.done, passed: s.passed, total: s.total, chars: s.chars, timeMs: s.timeMs, hp: p.hp };
      }));
      if (champNow) { finishRound(placed(subs), champNow.id); endMatch(); return; }
      /* v5 fix: "everyone finished" means every ACTIVE player — eliminated
         players' stale/empty submissions used to keep allDone() false, so
         fully-solved royale rounds stalled until the timer or End-round. */
      decided = fromTimer || AC.allDone(active);
      /* v5: nobody submitted anything → the round is a draw, NOT a
         name-lottery elimination. The match moves on with the SAME challenge. */
      if (decided && AC.royaleNobodyStarted(subs)) {
        finishRound(placed(subs), null, false);
        chatSystem('⌛ Nobody started this round — no elimination. Same challenge, go!');
        if (S.round >= S.settings.rounds) endMatch();   /* v5 fix: drawn rounds must still respect the round cap */
        return;
      }
    }

    if (!decided) return;

    if (mode === 'royale') {
      var outId = AC.royaleEliminate(subs);
      if (outId) {
        if (S.players[outId]) S.players[outId].eliminated = true;
        T.send('eliminate', { id: outId, round: S.round });
        chatSystem((S.players[outId] ? S.players[outId].name : 'A player') + ' was eliminated!');
        /* v5 logic fix: survivors earn +1 — elimination rounds used to award
           nothing, so a royale match always ended 0-0-0 (a hollow draw). */
        S.scores = AC.royaleSurvivePoints(S.scores, subs
          .filter(function (s) { return s.id !== outId && !(S.players[s.id] && S.players[s.id].eliminated); })
          .map(function (s) { return s.id; }));
        var champ = AC.royaleChampion(subs.map(function (s) {
          var p = S.players[s.id] || s;
          return { id: s.id, name: s.name, eliminated: p.eliminated, done: s.done, passed: s.passed, total: s.total, chars: s.chars, timeMs: s.timeMs, hp: p.hp };
        }));
        if (champ) { finishRound(placed(subs), champ.id); endMatch(); return; }
        finishRound(placed(subs), null, false);   /* v5 fix: keepOpen=true used to STALL the match here — nothing ever started the next royale round */
        return;
      }
      var champ2 = AC.royaleChampion(subs);
      if (champ2) { finishRound(placed(subs), champ2.id); endMatch(); return; }
      finishRound(placed(subs), null, false);
      if (S.round >= S.settings.rounds) endMatch();   /* v5 fix: a drawn final round used to stall the match forever */
      return;
    }

    finishRound(placed(subs), winner ? winner.id : null);
    if (S.round >= S.settings.rounds) endMatch();
  }

  function placed(subs) {
    /* v5 fix: golf rounds ranked by SHORTEST passing code — the generic
       time-based podium could crown a different player than golfBest did. */
    if (S.settings && S.settings.mode === 'golf' && AC.golfPlacements) {
      return AC.golfPlacements(subs).map(function (s) {
        return { id: s.id, name: s.name, passed: s.passed, total: s.total, chars: s.chars, timeMs: s.timeMs };
      });
    }
    return AC.placeSubmissions(subs).map(function (s) {
      return { id: s.id, name: s.name, passed: s.passed, total: s.total, chars: s.chars, timeMs: s.timeMs };
    });
  }

  function finishRound(placement, winnerId, keepRoundOpen) {
    S.roundDone = true;
    S.roundLive = false;
    stopTimer();
    clearBotTimers();
    if (winnerId) S.scores = AC.applyRoundPoints(S.scores, winnerId, S.settings.mode, Object.keys(S.players).length);
    /* v6 win streak: the winner's streak climbs, everyone else resets; a
       streak ≥ 2 pays bonus match points BEFORE the scoreboard is broadcast,
       so every client sees the same totals. Draws leave streaks alone. */
    S.streaks = AC.streakUpdate(S.streaks, winnerId, Object.keys(S.players));
    if (winnerId) {
      var sBonus = AC.streakBonus(S.streaks[winnerId]);
      if (sBonus > 0) {
        S.scores[winnerId] = (S.scores[winnerId] || 0) + sBonus;
        chatSystem((S.players[winnerId] ? S.players[winnerId].name : 'Player') +
          ' is on a ×' + S.streaks[winnerId] + ' win streak (+' + sBonus + ' bonus pt' + (sBonus > 1 ? 's' : '') + ')!');
      }
    }
    /* v6 reveal: the host-winner stores their code directly; a guest winner
       shares theirs via the 'reveal' frame from the round-end handler. */
    if (winnerId === meId && S.mySub && S.mySub.code) {
      S.revealed[S.round] = { name: myName(), code: String(S.mySub.code).slice(0, 8000) };
    }
    T.send('round-end', { round: S.round, placements: placement, winnerId: winnerId, scores: S.scores, streaks: S.streaks, keepOpen: !!keepRoundOpen });
    renderRoundResult(placement, winnerId, keepRoundOpen);
    renderScoreboard();
    renderPlayers();
  }

  function endMatch() {
    /* v5 fix: a player who LEFT mid-match can no longer be crowned —
       only players still in the room can win the match (and the pot). */
    var winnerIds = AC.matchWinners(S.scores).filter(function (id) { return S.players[id]; });
    var playerIds = Object.keys(S.players);
    /* demo matches NEVER pay XP — even though bots make the room ≥2 players */
    var pays = (!S.demo && playerIds.length >= 2) ? AC.payout(S.settings, winnerIds, playerIds) : [];
    T.send('match-end', { winners: winnerIds, scores: S.scores, payout: pays, demo: S.demo });
    renderMatchEnd(winnerIds, pays);
  }

  /* v6.1: scores arrive from the HOST's browser. Keep only numbers, so a score can never
     carry markup into the scoreboard (it is printed inside HTML). */
  function cleanScores(raw, fallback) {
    var source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : fallback;
    if (!source || typeof source !== 'object' || Array.isArray(source)) return Object.create(null);
    var out = Object.create(null);
    Object.keys(source).filter(validRemotePeerId).slice(0, 64).forEach(function (id) {
      var value = source[id];
      /* Only finite primitive numbers / numeric strings are accepted. */
      var score = (typeof value === 'number' || typeof value === 'string') ? Number(value) : NaN;
      if (Number.isFinite(score)) out[id] = Math.max(-100000, Math.min(100000, Math.round(score)));
    });
    return out;
  }

  function applyPayouts(pays) {
    if (S.demo) return;
    /* v6.1: the amounts also come from the host's browser, so a bad host could hand out any
       amount of XP. The real range is fixed by the wager options: a win pays 2 x stake (15
       with no stake) and a loss costs the stake. Anything outside that is ignored. */
    var maxStake = Math.max.apply(null, (AC && AC.STAKE_OPTIONS) || [0]);
    var maxWin = Math.max(15, maxStake * 2), maxLoss = maxStake;
    (pays || []).forEach(function (p) {
      if (!p || p.id !== meId) return;
      var amount = (typeof p.amount === 'number' || typeof p.amount === 'string') ? Math.round(Number(p.amount)) : 0;
      if (!isFinite(amount) || !amount || amount > maxWin || amount < -maxLoss) return;
      p = { id: p.id, amount: amount, reason: String(p.reason || '').slice(0, 80) };
      if (N.progress && N.progress.addXp) N.progress.addXp(amount, p.reason || 'Arena award');
      if (amount < 0) U.toast('Arena: ' + amount + ' XP (' + (p.reason || 'wager') + ')', 'warn');
      /* the victory celebration itself now fires once, in renderMatchEnd */
    });
  }

  /* v5: EVERY match win now gets the full epic celebration — confetti +
     radial firework bursts + spring trophy + XP roll-up. Previously demo
     wins and no-stake wins only got a small text banner.
     v6: the current win streak rides along — the champion card grows a
     flame ribbon for ×2 and beyond. */
  function fireVictory(xpAmount) {
    if (!N.celebrate || !N.celebrate.trophy) return;
    var streakN = meId ? (S.streaks[meId] || 0) : 0;
    N.celebrate.trophy(xpAmount, {
      epic: true,
      title: 'Victory!',
      subtitle: S.demo ? 'You beat the bots! (demo — no XP)'
        : 'Arena champion' + (S.settings && S.settings.stake ? ' · ' + S.settings.stake + ' XP pot' : ' · friendly match'),
      detail: S.challenge ? S.challenge.title : '',
      streak: streakN
    });
  }

  /* ---------- v6 winner code reveal ----------
     After a round the winner's code can be opened in a read-only viewer.
     The code never travels with the live submission (fair play) — the
     WINNER shares it once, after the round, via a 'reveal' frame. */
  var revealEl = null;
  function ensureReveal() {
    if (revealEl) return revealEl;
    revealEl = document.createElement('div');
    revealEl.className = 'ar-reveal';
    revealEl.hidden = true;
    revealEl.setAttribute('role', 'dialog');
    revealEl.setAttribute('aria-modal', 'true');
    revealEl.setAttribute('aria-label', 'Winning code');
    revealEl.innerHTML =
      '<div class="ar-reveal-backdrop" data-close aria-hidden="true"></div>' +
      '<div class="ar-reveal-card" role="document">' +
        '<div class="ar-reveal-head">' +
          '<h3 id="ar-reveal-title">Winning code</h3>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-close aria-label="Close">✕ Close</button>' +
        '</div>' +
        '<p class="tiny muted" id="ar-reveal-meta"></p>' +
        '<pre class="ar-reveal-code"><code id="ar-reveal-code"></code></pre>' +
        '<div class="ar-reveal-actions">' +
          '<button type="button" class="btn btn-ghost btn-sm" id="ar-reveal-copy">Copy code</button>' +
          '<span class="tiny muted">Read-only — learning view, not editable.</span>' +
        '</div>' +
      '</div>';
    document.body.appendChild(revealEl);
    revealEl.addEventListener('click', function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest('[data-close]')) closeReveal();
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && revealEl && !revealEl.hidden) closeReveal();
    });
    return revealEl;
  }
  function openReveal(name, code) {
    var el = ensureReveal();
    var t = $('ar-reveal-title');
    if (t) t.textContent = 'Winning code — ' + name;
    var meta = $('ar-reveal-meta');
    if (meta) meta.textContent = 'Round ' + S.round + (S.challenge ? ' · ' + S.challenge.title : '');
    var codeEl = $('ar-reveal-code');
    if (codeEl) codeEl.innerHTML = (N.editor && N.editor.highlight) ? N.editor.highlight(String(code)) : esc(String(code));
    el.hidden = false;
    var cp = $('ar-reveal-copy');
    if (cp) cp.onclick = function () {
      var done = function () { U.toast('Winning code copied.', 'ok'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(String(code)).then(done).catch(function () { U.toast('Could not copy — select it manually.', 'warn'); });
      else U.toast('Clipboard is not available in this browser.', 'warn');
    };
  }
  function closeReveal() { if (revealEl) revealEl.hidden = true; }
  /* Fills (or clears) the reveal button inside the round/match result card. */
  function paintRevealButtons() {
    var slot = $('ar-reveal-slot');
    if (!slot) return;
    var r = S.revealed[S.round];
    if (r && r.code) {
      slot.innerHTML = '<button type="button" class="btn btn-ghost btn-sm ar-reveal-btn" id="ar-reveal-btn">' +
        '<img class="ar-chip-ico" src="assets/icons/ide/code-lens.svg" alt="" aria-hidden="true">View ' + esc(r.name) + '\u2019s winning code</button>';
      var b = $('ar-reveal-btn');
      if (b) b.addEventListener('click', function () { openReveal(r.name, r.code); });
    } else {
      slot.innerHTML = '';
    }
  }

  /* ---------- rendering ---------- */

  function statusFor(p) {
    var mode = S.settings ? S.settings.mode : 'race';
    var live = S.roundLive && p.last;
    if (p.eliminated) return { text: 'eliminated', cls: 'ar-st-out' };
    if (live) {
      if (p.last.done && p.last.passed === p.last.total) return { text: 'finished ✔', cls: 'ar-st-done' };
      if (p.last.done && mode === 'hp') return { text: 'out of hearts', cls: 'ar-st-out' };
      return { text: p.last.passed + '/' + p.last.total + ' tests', cls: 'ar-st-solving' };
    }
    return { text: S.roundLive ? 'solving…' : 'ready', cls: 'ar-st-idle' };
  }

  function renderPlayers() {
    var box = $('ar-players');
    if (box) {
      var list = playerList().sort(function (a, b) {
        return (b.isHost ? 1 : 0) - (a.isHost ? 1 : 0) || String(a.name).localeCompare(String(b.name));
      });
      /* v5 UI: live player counter in the room header */
      var cnt = $('ar-count-chip');
      if (cnt) { cnt.hidden = false; cnt.textContent = list.length + (list.length === 1 ? ' player' : ' players'); }
      /* v5.6: honest solo state — nobody should wonder whether the room is
         really shared. The note flips the moment a second player lands. */
      var note = $('ar-lobby-note');
      if (note && !S.demo && !S.roundLive) {
        note.textContent = list.length === 1
          ? (S.isHost
              ? 'You are the only player here so far — share the room ID above, or start solo to warm up.'
              : 'Waiting for the host and other players — the room ID is shown above.')
          : 'Share the room ID — new players can hop in until the round starts. You can also start solo to test the arena.';
      }
      box.innerHTML = list.map(function (p) {
        var mode = S.settings ? S.settings.mode : 'race';
        var live = S.roundLive && p.last;
        var st = statusFor(p);
        /* v5 UI: real progress bar — the old ●○ dots overflowed and lied
           once a challenge had more than 8 tests */
        var bar = '';
        if (live && mode !== 'hp' && p.last.total > 0) {
          var dn = Math.max(0, Math.min(p.last.total, p.last.passed));
          bar = '<span class="ar-progress" role="img" aria-label="' + dn + ' of ' + p.last.total + ' tests passed">' +
            '<span class="ar-progress-fill' + (dn === p.last.total ? ' ar-progress-full' : '') + '" style="width:' + Math.round((100 * dn) / p.last.total) + '%"></span></span>' +
            '<span class="ar-progress-count">' + dn + '/' + p.last.total + '</span>';
        }
        var pts = S.scores[p.id] ? '<span class="ar-score-pill" title="Match points">' + (Number(S.scores[p.id]) || 0) + '</span>' : '';
        /* v6 win streak — a flame with the streak count rides next to the
           name from the 2nd consecutive round win (streak = bonus points). */
        var streakN = S.streaks[p.id] || 0;
        var fire = streakN >= 2
          ? '<span class="ar-streak" role="img" aria-label="' + streakN + ' round win streak" title="' + streakN + ' round win streak — bonus points every win">' + FLAME_SVG + '×' + streakN + '</span>'
          : '';
        /* v5 → v5: the pack's own heart SVG icons are used for HP — every
           player always sees exactly 3 slots (full + empty). */
        var hp = '';
        if (mode === 'hp') {
          var hpNow = (typeof p.hp === 'number') ? p.hp : AC.HP_START;
          var slots = '';
          for (var hi = 0; hi < AC.HP_START; hi++) {
            slots += '<img class="ar-heart" src="assets/icons/match-modes/heart-' + (hi < hpNow ? 'full' : 'empty') + '.svg" alt="" aria-hidden="true" loading="lazy">';
          }
          hp = '<span class="ar-hp' + (hpNow === 1 ? ' ar-hp-low' : '') + '" role="img" aria-label="' + hpNow + ' of ' + AC.HP_START + ' hearts left">' + slots + '</span>';
        }
        /* v7: host/admin can remove players (never themselves, never bots) */
        var canKick = canModerate() && p.id !== meId && !p.demoBot;
        var kick = canKick
          ? '<button type="button" class="ar-kick" data-kick="' + esc(p.id) + '" title="Remove ' + esc(p.name) + ' from the room" aria-label="Remove ' + esc(p.name) + ' from the room">' +
            '<svg viewBox="0 0 14 14" width="9" height="9" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button>'
          : '';
        return '<div class="ar-player' + (p.isHost ? ' ar-host' : '') + (p.eliminated ? ' ar-out' : '') + (p.demoBot ? ' ar-bot' : '') + (p.id === meId ? ' ar-me' : '') + '">' +
          avatarImg(p.id) +
          '<span class="ar-player-name">' + esc(p.name) + (p.id === meId ? ' <span class="tiny muted">(you)</span>' : '') + '</span>' +
          (p.isHost ? '<span class="ar-player-tag">HOST</span>' : '') +
          (p.adm && !p.demoBot ? '<span class="ar-player-tag ar-tag-admin" title="Site admin">ADMIN</span>' : '') +
          (p.demoBot ? '<span class="ar-player-tag ar-tag-bot">BOT</span>' : '') + fire + hp + pts + bar +
          '<span class="ar-player-status ' + st.cls + '">' + esc(st.text) + '</span>' + kick + '</div>';
      }).join('');
    }
  }

  function renderScoreboard() {
    var box = $('ar-scoreboard');
    if (!box) return;
    var ids = Object.keys(S.scores).filter(function (id) { return S.players[id]; });
    if (!ids.length) { box.innerHTML = '<p class="small muted" style="margin:0">No rounds played yet.</p>'; return; }
    ids.sort(function (a, b) { return S.scores[b] - S.scores[a]; });
    box.innerHTML = ids.map(function (id, i) {
      var stN = S.streaks[id] || 0;
      return '<div class="ar-score-row' + (i === 0 ? ' ar-score-first' : '') + '"><span class="ar-score-name">' + medal(i) + ' ' + avatarImg(id, true) + esc(S.players[id].name) + (id === meId ? ' <span class="tiny muted">(you)</span>' : '') +
        (stN >= 2 ? ' <span class="ar-streak ar-streak-sm" title="' + stN + ' round win streak">' + FLAME_SVG + '×' + stN + '</span>' : '') +
        '</span><span class="ar-score-pts">' + S.scores[id] + '</span></div>';
    }).join('');
  }

  function cleanPlacements(raw) {
    if (!Array.isArray(raw)) return [];
    var seen = Object.create(null);
    return raw.slice(0, 64).reduce(function (result, item) {
      if (!item || typeof item !== 'object' || Array.isArray(item)
        || !validRemotePeerId(item.id) || seen[item.id]) return result;
      var player = S.players[item.id];
      if (!player) return result;
      var passed = Number(item.passed), total = Number(item.total);
      if (!Number.isInteger(passed) || !Number.isInteger(total)
        || total < 1 || total > 1000 || passed < 0 || passed > total) return result;
      seen[item.id] = true;
      result.push({
        id: item.id,
        name: player.name,
        passed: passed,
        total: total,
        chars: Number.isFinite(Number(item.chars))
          ? Math.max(0, Math.min(100000, Math.floor(Number(item.chars))))
          : 0,
        timeMs: Number.isFinite(Number(item.timeMs))
          ? Math.max(0, Math.min(86400000, Math.floor(Number(item.timeMs))))
          : 0
      });
      return result;
    }, []);
  }

  function renderRoundResult(placement, winnerId, keepOpen) {
    placement = Array.isArray(placement) ? placement : [];
    var box = $('ar-ch-brief');
    var title = winnerId
      ? (winnerId === meId ? 'You won round ' + S.round + '!' : (S.players[winnerId] ? S.players[winnerId].name : 'Player') + ' won round ' + S.round)
      : 'Round ' + S.round + ' ended — draw';
    var golf = !!(S.settings && S.settings.mode === 'golf');
    /* v5 UI: the top 3 get a real podium; 4th+ fold into a compact list */
    var top = placement.slice(0, 3);
    var rest = placement.slice(3);
    function line(p, i) {
      return '<div class="ar-place-row' + (i === 0 && winnerId === p.id ? ' ar-first' : '') + '"><span>' + medal(i) + ' ' + avatarImg(p.id, true) + esc(p.name) + (p.id === meId ? ' <span class="tiny muted">(you)</span>' : '') + '</span><span>' + p.passed + '/' + p.total + (golf && p.chars ? ' · ' + p.chars + ' chars' : '') + '</span></div>';
    }
    var pod = top.map(function (p, i) {
      /* v7: podium shows the real profile pic with kit fallback */
      var rp = S.players ? S.players[p.id] : null;
      var kit = AC.avatarFor(p.id);
      var purl = (rp && rp.ava) ? rp.ava : kit;
      return '<div class="ar-pod ar-pod-' + (i + 1) + (winnerId === p.id ? ' ar-pod-won' : '') + (p.id === meId ? ' ar-pod-me' : '') + '" style="--pod-i:' + i + '">' +
        (i === 0 && winnerId ? '<span class="ar-pod-crown" aria-hidden="true">♛</span>' : '') +
        '<span class="ar-pod-medal">' + medal(i) + '</span>' +
        '<img class="ar-pod-ava" src="' + esc(purl) + '" alt="" loading="lazy"' +
          (purl !== kit ? ' crossorigin="anonymous" referrerpolicy="no-referrer" onerror="this.onerror=null;this.removeAttribute(\'crossorigin\');this.src=\'' + kit + '\'"' : '') + '>' +
        '<span class="ar-pod-name">' + esc(p.name) + '</span>' +
        '<span class="ar-pod-stat">' + p.passed + '/' + p.total + (golf && p.chars ? ' · ' + p.chars + 'ch' : '') + '</span></div>';
    }).join('');
    var restHtml = rest.map(function (p, i) { return line(p, i + 3); }).join('');
    box.innerHTML = '<div class="ar-round-result">' +
      (winnerId === meId ? '<img class="ar-sticker" src="assets/stickers/well-done.svg" alt="" aria-hidden="true">' : '') +
      '<h3>' + esc(title) + '</h3>' +
      '<p class="ar-place">' + (winnerId ? 'Scoreboard updates below — next round soon.' : 'Nobody solved it this time.') + '</p>' +
      (pod ? '<div class="ar-podium" role="list">' + pod + '</div>' : '') +
      (restHtml ? '<div class="ar-place-list">' + restHtml + '</div>' : '') +
      '<div class="ar-reveal-slot" id="ar-reveal-slot"></div></div>';
    $('ar-ide').hidden = true;
    $('ar-waiting').hidden = false;
    stopTimer();
    paintRevealButtons();
    if (winnerId === meId) {
      N.celebrate && N.celebrate.banner('Round ' + S.round + ' won!', 'gold');
      try { N.celebrate && N.celebrate.burst && N.celebrate.burst(); } catch (e) { /* celebration must never break the round flow */ }
      arSound('win');   /* v5 opt-in cue */
    } else if (winnerId) {
      arSound('loss');  /* someone else took the round — keep the cue gentle */
    }
    /* v5 fix: host controls stay reachable between rounds (Start = skip the
       wait, End-round hidden while no round is live). The auto-advance is
       tracked + cancellable so it can never double-start a round with a
       manual click. */
    if (S.isHost) {
      $('ar-host-actions').hidden = false;
      $('ar-endround').hidden = true;
      $('ar-forge').disabled = false;
      $('ar-start').disabled = false;
      $('ar-start').textContent = '▶ Next round';
    }
    clearAutoNext();
    if (S.isHost && S.settings && !keepOpen && S.round < S.settings.rounds) {
      S.autoNext = setTimeout(function () {
        S.autoNext = null;
        /* NOTE: roundDone is the NORMAL state between rounds — only a left
           room or a finished match cancels the advance. startRound() itself
           refuses to double-start while a round is live. */
        if (S.phase !== 'room' || S.matchOver) return;
        startRound(null);
      }, 4200);
    }
  }

  function renderMatchEnd(winnerIds, pays) {
    var repeatEnd = !!S.matchOver;   /* v6.1: a repeated match-end message must not pay again */
    S.matchOver = true;
    setFair(false);
    clearBotTimers();
    var box = $('ar-ch-brief');
    var iWin = winnerIds.indexOf(meId) !== -1;
    var draw = !winnerIds.length;
    var names = winnerIds.map(function (id) { return S.players[id] ? S.players[id].name : 'Player'; }).join(' & ');
    var rows = Object.keys(S.scores).sort(function (a, b) { return S.scores[b] - S.scores[a]; }).map(function (id, i) {
      return '<div class="ar-place-row' + (winnerIds.indexOf(id) !== -1 ? ' ar-first' : '') + '"><span>' + medal(i) + ' ' + avatarImg(id, true) + esc(S.players[id] ? S.players[id].name : id) + (id === meId ? ' <span class="tiny muted">(you)</span>' : '') + '</span><span>' + S.scores[id] + ' pts</span></div>';
    }).join('');
    var headline = draw
      ? 'Match over — it\u2019s a draw!'
      : (iWin ? 'You are the Arena champion!' : 'Match over — ' + esc(names) + ' win' + (winnerIds.length > 1 ? '' : 's') + '!');
    var foot = S.demo
      ? 'Demo match — bots only, no XP is ever awarded.'
      : (draw ? 'Draw — the purse rolls over to nobody. Rematch?'
        : ((S.settings && S.settings.stake) ? 'Wager pot settled.' : (Object.keys(S.players).length >= 2 ? '+15 XP to the winner.' : 'Solo practice — no XP this time.')));
    var rankIds = Object.keys(S.scores).filter(function (id) { return S.players[id]; })
      .sort(function (a, b) { return S.scores[b] - S.scores[a]; });
    var podium = rankIds.slice(0, 3).map(function (id, i) {
      return '<div class="ar-pod ar-pod-' + (i + 1) + (winnerIds.indexOf(id) !== -1 ? ' ar-pod-won' : '') + (id === meId ? ' ar-pod-me' : '') + '" style="--pod-i:' + i + '">' +
        (i === 0 && !draw ? '<span class="ar-pod-crown" aria-hidden="true">♛</span>' : '') +
        '<span class="ar-pod-medal">' + medal(i) + '</span>' +
        '<img class="ar-pod-ava" src="' + AC.avatarFor(id) + '" alt="" loading="lazy">' +
        '<span class="ar-pod-name">' + esc(S.players[id].name) + '</span>' +
        '<span class="ar-pod-stat">' + (S.scores[id] || 0) + ' pts</span></div>';
    }).join('');
    box.innerHTML = '<div class="ar-round-result' + (iWin ? ' ar-champion' : '') + '">' +
      (iWin ? '<img class="ar-sticker ar-sticker-burst" src="assets/animations/win-burst.svg" alt="" aria-hidden="true">' : '') +
      '<h3>' + headline + '</h3>' +
      '<p class="ar-place">' + foot + '</p>' +
      (podium ? '<div class="ar-podium ar-podium-final" role="list">' + podium + '</div>' : '') +
      '<div class="ar-place-list">' + rows + '</div>' +
      '<div class="ar-reveal-slot" id="ar-reveal-slot"></div></div>';
    $('ar-ide').hidden = true;
    $('ar-waiting').hidden = false;
    paintRevealButtons();
    if (S.isHost) {
      $('ar-host-actions').hidden = false;
      $('ar-endround').hidden = true;
      $('ar-start').disabled = false;
      $('ar-start').textContent = '▶ New match';
    }
    if (iWin) {
      var myPay = (pays || []).filter(function (p) { return p.id === meId; })[0];
      fireVictory(myPay ? Math.max(0, Math.round(Number(myPay.amount) || 0)) : 0);
      arSound('win');       /* v5 opt-in cue — champion gets the same fanfare as the visual burst */
    } else if (S.demo && !draw) {
      N.celebrate && N.celebrate.banner('The bots take this one — rematch?', 'info');
    } else if (!draw) {
      arSound('loss');      /* v5 opt-in cue — losing is a normal result, keep it gentle */
    }
    applyPayouts(repeatEnd ? [] : pays);
    renderScoreboard();
  }

  /* v5 CRITICAL FIX — the rematch loop: rematch() used to keep S.round at
     the last finished round, so startRound() computed "round N+1 of N" and
     called endMatch() again immediately. The host saw: forge → "match over"
     → forge → "match over"… and a real round NEVER started. It also fired
     TWICE per click (a boot listener AND an onclick assigned in
     renderMatchEnd), doubling every forge. Both are dead now. */
  function rematch() {
    if (!S.isHost || S.rematchBusy || S.phase !== 'room') return;
    S.rematchBusy = true;
    S.scores = Object.create(null);
    S.round = 0;                 /* ← the loop killer: back to round 0 */
    S.roundLive = false;
    S.roundDone = false;
    S.matchOver = false;
    S.mySub = null;
    S.roundStartAt = null;
    lastPlacement = null;
    S.streaks = Object.create(null);          /* v6: a new match, a fresh streak board */
    S.revealed = Object.create(null);
    stopTimer();
    clearAutoNext();
    clearBotTimers();
    Object.keys(S.players).forEach(function (id) {
      S.players[id].hp = AC.HP_START;
      S.players[id].eliminated = false;
      S.players[id].last = null;
    });
    T.send('reset', {});         /* guests clear their scoreboard too */
    renderScoreboard();
    var startBtn = $('ar-start');
    if (startBtn) { startBtn.disabled = true; startBtn.textContent = 'Preparing the new match…'; }
    var finish = function (res) {
      S.rematchBusy = false;
      if (startBtn) { startBtn.disabled = false; startBtn.textContent = '▶ Start round'; }
      if (!res || !res.ok) { U.toast((res && res.error) || 'Could not prepare a challenge.', 'warn'); return; }
      S.challenge = res.challenge;
      paintHostPrep();
      chatSystem('New match! Scoreboard reset — ' + S.challenge.title);
      startRound(res.challenge);
    };
    if (S.demo) {
      var C = randomPoolChallenge();
      if (!C) { S.rematchBusy = false; if (startBtn) { startBtn.disabled = false; startBtn.textContent = '▶ New match'; } U.toast('No pool challenge available for the demo right now.', 'warn'); return; }
      S.challenge = challengeFromPool(C);
      paintHostPrep();
      S.rematchBusy = false;
      if (startBtn) { startBtn.disabled = false; startBtn.textContent = '▶ Start round'; }
      startRound(null);
      return;
    }
    var source = $('ar-source') ? $('ar-source').value : 'surprise';
    var next;
    var pickedId = $('ar-pool') ? $('ar-pool').value : null;
    if (source === 'pool' && N.csChallenges && N.csChallenges.byId && N.csChallenges.byId[pickedId]) {
      /* v5 fix: a picked pool challenge is honoured on rematch — it used to
         be silently swapped for a RANDOM one, so the room solved a different
         challenge than the host chose. */
      next = Promise.resolve({ ok: true, challenge: challengeFromPool(N.csChallenges.byId[pickedId]) });
    } else if (source === 'ai' && N.aiTeacher && N.aiTeacher.generateArenaChallenge) {
      U.toast('Forging + self-testing a fresh challenge…', 'info');
      next = forgeWithFallback({ difficulty: S.settings.difficulty, topic: S.settings.topic });
    } else {
      var C2 = randomPoolChallenge();
      next = C2 ? Promise.resolve({ ok: true, challenge: challengeFromPool(C2) }) : Promise.resolve({ ok: false, error: 'No pool challenge available.' });
    }
    next.then(finish, function (e) {
      S.rematchBusy = false;
      if (startBtn) { startBtn.disabled = false; startBtn.textContent = '▶ New match'; }
      U.toast(String(e && e.message || e), 'warn');
    });
  }

  /* ---------- chat (v5.5 — Teams-style) ----------
     Grouped messages with avatars, names and timestamps, full emoji input
     via a dependency-free picker, and hover reactions on every message.
     Reactions broadcast as { t:'react', mid, emote, on } and are aggregated
     per message id; every client holds the same aggregate. */

  var CHAT_MAX = 80;
  var chatLast = { name: null, at: 0 };   /* grouping state */
  var CHAT_RECENT_KEY = 'nerdlyy-chat-recent-emoji';

  var CHAT_EMOJI_TABS = [
    { id: 'recent', label: 'Recent', icon: '\u23F2', list: null },
    { id: 'smileys', label: 'Smileys & people', icon: '\uD83D\uDE00', list: (
      '\uD83D\uDE00\uD83D\uDE01\uD83D\uDE02\uD83E\uDD23\uD83D\uDE0A\uD83D\uDE07\uD83D\uDE42\uD83D\uDE09\uD83D\uDE0D\uD83E\uDD70\uD83D\uDE18\uD83D\uDE17\uD83D\uDE0B\uD83D\uDE1B\uD83E\uDD2A\uD83E\uDD28\uD83E\uDD14\uD83E\uDD13\uD83D\uDE0E\uD83E\uDD73\uD83D\uDE0F\uD83D\uDE12\uD83D\uDE41\uFE0F\uD83D\uDE14\uD83D\uDE1F\uD83D\uDE15\uD83D\uDE43\uD83D\uDE23\uD83D\uDE16\uD83D\uDE29\uD83D\uDE2B\uD83E\uDD7A\uD83D\uDE22\uD83D\uDE2D\uD83D\uDE24\uD83D\uDE20\uD83D\uDE21\uD83E\uDD2C\uD83E\uDD2F\uD83D\uDE33\uD83E\uDD75\uD83E\uDD76\uD83D\uDE28\uD83D\uDE30\uD83D\uDE25\uD83D\uDE13\uD83E\uDD17\uD83E\uDD10\uD83D\uDE36\uD83D\uDE10\uD83D\uDE11\uD83D\uDE2C\uD83D\uDE44\uD83D\uDE2F\uD83D\uDE26\uD83D\uDE27\uD83D\uDE2E\uD83D\uDE32\uD83E\uDD29\uD83D\uDE34\uD83E\uDD24\uD83D\uDE35\u200D\uD83D\uDCAB\uD83E\uDD10\uD83E\uDD74\uD83E\uDD22\uD83E\uDD2E\uD83E\uDD27\uD83D\uDE37\uD83E\uDD12\uD83E\uDD15' ) },
    { id: 'gestures', label: 'Gestures', icon: '\uD83D\uDC4B', list: (
      '\uD83D\uDC4B\uD83D\uDE9A\uD83D\uAA96\uD83D\uDC4C\uD83E\uDD0C\uD83D\uDC4C\uD83D\uDC46\uD83D\uDC4D\uD83D\uDC4E\u270A\uD83D\uDC4A\uD83E\uDD1B\uD83E\uDD1C\uD83D\uDC4F\uD83D\uDE4C\uD83D\uDE50\uD83E\uDD32\uD83E\uDD1D\uD83D\uDE4F\uD83D\uDCAA\uD83E\uDDBE\uD83D\uDC40\uD83D\uDC42\uD83D\uDC43\uD83E\uDDB5\uD83D\uDC64\uD83D\uDC65\uD83D\uDC6A\uD83D\uDC6D\uD83E\uDD3A\uD83C\uDFC3\uD83C\uDFC4\uD83D\uDEB4' ) },
    { id: 'hearts', label: 'Hearts & symbols', icon: '\u2764\uFE0F', list: (
      '\u2764\uFE0F\uD83E\uDDE1\uD83D\uDC9B\uD83D\uDC9A\uD83D\uDC99\uD83D\uDC9C\uD83D\uDDA4\uD83E\uDD0D\uD83E\uDD0E\uD83D\uDC94\uD83D\uDC97\uD83D\uDC96\uD83D\uDC98\uD83D\uDC9D\uD83D\uDC9E\uD83D\uDCAF\u2728\u2B50\uD83C\uDF1F\uD83D\uDD25\uD83D\uDCA5\uD83C\uDF89\uD83C\uDF8A\uD83C\uDFC6\uD83E\uDD47\uD83C\uDFC5\u26A1\uD83D\uDCA1\u2705\u274C\u2753\u2757\uD83C\uDFB6\uD83C\uDF88\uD83E\uDD8B\u2728' ) },
    { id: 'nature', label: 'Animals & nature', icon: '\uD83D\uDC0D', list: (
      '\uD83D\uDC0D\uD83D\uDC22\uD83D\uDC38\uD83D\uDC19\uD83E\uDD84\uD83D\uDC1D\uD83E\uDD8B\uD83E\uDDA5\uD83D\uDC27\uD83E\uDD89\uD83E\uDD94\uD83E\uDDA7\uD83D\uDC31\uD83D\uDC36\uD83D\uDC31\uD83E\uDD81\uD83D\uDC28\uD83D\uDC3C\uD83D\uDC18\uD83D\uDC2D\uD83D\uDC1C\uD83C\uDF19\u2600\uFE0F\uD83C\uDF1E\uD83C\uDF05\uD83C\uDF08\u26C5\uD83C\uDF27\uFE0F\u2744\uFE0F\uD83C\uDF2A\uD83C\uDF0A\uD83C\uDF0D\uD83C\uDF31\uD83C\uDF38\uD83C\uDF39\uD83C\uDF3A\uD83C\uDF40\uD83C\uDF41\uD83C\uDF44\uD83C\uDF3E\uD83C\uDF47\uD83C\uDF49\uD83C\uDF4A\uD83C\uDF51\uD83C\uDF53\uD83C\uDF4E' ) },
    { id: 'food', label: 'Food & drink', icon: '\uD83C\uDF55', list: (
      '\uD83C\uDF55\uD83C\uDF54\uD83C\uDF5F\uD83C\uDF5D\uD83C\uDF7F\uD83C\uDF6C\uD83C\uDF70\uD83C\uDF6B\uD83C\uDF6F\uD83C\uDF6A\uD83C\uDF61\uD83C\uDF75\uD83C\uDF7A\uD83C\uDF7B\uD83E\uDD64\uD83C\uDF4C\uD83C\uDF49\uD83C\uDF4A\uD83C\uDF4D\uD83C\uDF45\uD83C\uDF46\uD83E\uDD51\uD83E\uDD52\uD83C\uDF73\uD83C\uDF71\uD83C\uDF2E\uD83C\uDF2F\uD83C\uDF63\uD83C\uDF5A\uD83C\uDF5C\uD83E\uDD6B\uD83C\uDF76\uD83E\uDD42' ) },
    { id: 'objects', label: 'Activities & objects', icon: '\uD83C\uDFB2', list: (
      '\u26BD\uD83C\uDFC0\uD83C\uDFC8\uD83C\uDFBE\uD83C\uDFB2\uD83C\uDFAF\uD83C\uDFAE\uD83C\uDFA7\uD83C\uDFB8\uD83C\uDFB9\uD83D\uDE80\uD83D\uDEF8\uD83D\uDCF1\uD83D\uDCBB\u231A\uD83D\uDCDA\u270F\uFE0F\uD83D\uDCCE\uD83D\uDD10\uD83D\uDD11\uD83C\uDF81\uD83E\uDDE0\uD83E\uDD16\uD83D\uDCDD\uD83D\uDC8A\uD83D\uDD2D\uD83D\uDD26\uD83D\uDE9A\uD83C\uDF96\uFE0F\uD83E\uDDFF\uD83E\uDDF5\uD83C\uDFAE' )
    }
  ];

  /* split a concatenated emoji string into individual graphemes (keeps
     ZWJ sequences like 😵‍💫 and VS16 emoji like ❤️ intact) */
  function splitEmoji(str) {
    try {
      if (typeof Intl !== 'undefined' && Intl.Segmenter) {
        var seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
        var out = [];
        var it = seg.segment(str)[Symbol.iterator]();
        for (var r = it.next(); !r.done; r = it.next()) out.push(r.value.segment);
        return out;
      }
    } catch (e) { /* fall through */ }
    return Array.from(str);
  }

  function chatRecent() {
    try { return JSON.parse(localStorage.getItem(CHAT_RECENT_KEY) || '[]') || []; }
    catch (e) { return []; }
  }
  function chatRememberEmoji(em) {
    try {
      var list = chatRecent().filter(function (x) { return x !== em; });
      list.unshift(em);
      localStorage.setItem(CHAT_RECENT_KEY, JSON.stringify(list.slice(0, 16)));
    } catch (e) { /* private mode */ }
  }

  function chatTime() {
    try { return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }
    catch (e) { return ''; }
  }

  function chatReset() {
    chatLast = { name: null, at: 0 };
  }

  function chatTrim(box) {
    while (box.children.length > CHAT_MAX) box.removeChild(box.firstChild);
  }

  var REACT_BAR = ['👍', '❤️', '😂', '🎉', '🔥', '👏'];

  function validMessageId(value) {
    return typeof value === 'string' && /^m[a-z0-9]{1,48}$/i.test(value);
  }

  function safeReactionEmote(value) {
    return typeof value === 'string' && REACT_BAR.indexOf(value) !== -1 ? value : null;
  }

  /* reaction aggregate for one message -> chip html */
  function reactionChips(mid) {
    if (!validMessageId(mid)) return '';
    var agg = (S.chatReactions || Object.create(null))[mid];
    if (!agg) return '';
    var out = '';
    Object.keys(agg).forEach(function (em) {
      var names = agg[em];
      if (!names || !names.length) return;
      var mine = names.indexOf(myName()) !== -1;
      out += '<button type="button" class="ar-react-chip' + (mine ? ' ar-react-mine' : '') + '" data-react="' + esc(em) + '" title="' + esc(names.join(', ')) + '">' +
        esc(em) + ' <i>' + names.length + '</i></button>';
    });
    return out ? '<div class="ar-tmsg-reacts">' + out + '</div>' : '';
  }

  function repaintReactions(mid) {
    if (!validMessageId(mid)) return;
    var el = document.querySelector('.ar-tmsg[data-mid="' + mid + '"] .ar-tmsg-reacts-slot');
    if (!el) return;
    el.innerHTML = reactionChips(mid);
    el.querySelectorAll('[data-react]').forEach(function (b) {
      b.addEventListener('click', function () {
        toggleReaction(mid, b.getAttribute('data-react'));
      });
    });
  }

  function toggleReaction(mid, em) {
    em = safeReactionEmote(em);
    if (!validMessageId(mid) || !em) return;
    if (!S.chatReactions || Object.getPrototypeOf(S.chatReactions) !== null) S.chatReactions = Object.create(null);
    var agg = S.chatReactions[mid] = S.chatReactions[mid] || Object.create(null);
    var names = agg[em] = agg[em] || [];
    var me = myName();
    var idx = names.indexOf(me);
    var on = idx === -1;
    if (on) names.push(me); else names.splice(idx, 1);
    if (!names.length) delete agg[em];
    T.send('react', { mid: mid, emote: em, on: on });
    repaintReactions(mid);
  }

  function applyReaction(mid, em, name, on) {
    em = safeReactionEmote(em);
    if (!validMessageId(mid) || !em || (on !== true && on !== false)) return;
    if (!S.chatReactions || Object.getPrototypeOf(S.chatReactions) !== null) S.chatReactions = Object.create(null);
    var agg = S.chatReactions[mid] = S.chatReactions[mid] || Object.create(null);
    var names = agg[em] = agg[em] || [];
    var safeName = typeof name === 'string' ? name.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 16) : 'Player';
    var idx = names.indexOf(safeName);
    if (on && idx === -1 && names.length < 64) names.push(safeName);
    if (!on && idx !== -1) names.splice(idx, 1);
    if (!names.length) delete agg[em];
    repaintReactions(mid);
  }


  function chatMsg(name, text, mid, fromId, sticker) {
    var box = $('ar-chat');
    if (!box) return;
    var now = Date.now();
    var sameSender = chatLast.name === name && (now - chatLast.at) < 4 * 60 * 1000;
    var div = document.createElement('div');
    div.className = 'ar-tmsg' + (sameSender ? ' ar-tmsg-same' : '');
    div.dataset.mid = validMessageId(mid)
      ? mid
      : 'm' + now.toString(36) + Math.random().toString(36).slice(2, 6);
    var ava = '<img class="ar-tmsg-ava" src="' + AC.avatarFor(fromId || div.dataset.mid) + '" alt="" loading="lazy">';
    var head = sameSender ? '' :
      '<div class="ar-tmsg-head"><span class="ar-tmsg-name">' + esc(name) + '</span>' +
      '<span class="ar-tmsg-time">' + esc(chatTime()) + '</span></div>';
    div.innerHTML =
      ava +
      '<div class="ar-tmsg-body">' + head +
        '<div class="ar-tmsg-text' + (sticker ? ' ar-tmsg-sticker' : '') + '">' + esc(text) + '</div>' +
        '<div class="ar-tmsg-reacts-slot">' + reactionChips(div.dataset.mid) + '</div>' +
        '<div class="ar-tmsg-actions" role="toolbar" aria-label="React to this message">' +
          REACT_BAR.map(function (em) { return '<button type="button" class="ar-tmsg-act" data-act="' + em + '" title="React ' + em + '">' + em + '</button>'; }).join('') +
        '</div>' +
      '</div>';
    div.querySelectorAll('[data-act]').forEach(function (b) {
      b.addEventListener('click', function () { toggleReaction(div.dataset.mid, b.getAttribute('data-act')); });
    });
    var slot = div.querySelector('.ar-tmsg-reacts-slot [data-react]');
    if (slot) {
      div.querySelectorAll('[data-react]').forEach(function (b) {
        b.addEventListener('click', function () { toggleReaction(div.dataset.mid, b.getAttribute('data-react')); });
      });
    }
    box.appendChild(div);
    chatTrim(box);
    chatLast = { name: name, at: now };
    box.scrollTop = box.scrollHeight;
  }

  function chatSystem(text) {
    var box = $('ar-chat');
    if (!box) return;
    chatLast = { name: null, at: 0 };
    var div = document.createElement('div');
    div.className = 'ar-msg ar-msg-system';
    div.textContent = text;
    box.appendChild(div);
    chatTrim(box);
    box.scrollTop = box.scrollHeight;
  }

  function chatLine(cls, nameText, bodyHtml) {
    /* legacy one-line renderer — kept for rare fallback paths */
    var box = $('ar-chat');
    if (!box) return;
    var div = document.createElement('div');
    div.className = 'ar-msg ' + cls;
    div.innerHTML = (nameText ? '<span class="ar-msg-name">' + esc(nameText) + '</span>' : '') + bodyHtml;
    box.appendChild(div);
    chatTrim(box);
    box.scrollTop = box.scrollHeight;
  }

  function sendChat() {
    var inp = $('ar-chat-input');
    var text = (inp.value || '').trim().slice(0, 200);
    if (!text) return;
    inp.value = '';
    S.lastActive = Date.now();                 /* v7 idle clock */
    var mid = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    T.send('chat', { text: text, mid: mid });
    chatMsg(myName(), text, mid, meId);
  }

  function sendEmote(em) {
    /* quick-reaction chips behave exactly like chat messages now */
    if (S.phase === 'room') S.lastActive = Date.now();   /* v7 idle clock */
    var mid = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    T.send('chat', { text: String(em || '').slice(0, 24), mid: mid });
    chatMsg(myName(), String(em || '').slice(0, 24), mid, meId);
  }

  /* ---------- emoji picker (dependency-free, Teams-style) ---------- */

  function buildEmojiPicker() {
    var pick = $('ar-emoji-picker');
    if (!pick || pick.dataset.built) return;
    pick.dataset.built = '1';
    var html = '<div class="ar-emoji-tabs" role="tablist" aria-label="Emoji categories">';
    CHAT_EMOJI_TABS.forEach(function (t, i) {
      html += '<button type="button" class="ar-emoji-tab' + (i === 0 ? ' on' : '') + '" data-tab="' + t.id + '" title="' + esc(t.label) + '" aria-label="' + esc(t.label) + '">' + t.icon + '</button>';
    });
    html += '</div><div class="ar-emoji-grid" id="ar-emoji-grid" role="listbox" aria-label="Emoji"></div>';
    pick.innerHTML = html;

    function paintTab(id) {
      var tab = CHAT_EMOJI_TABS.filter(function (t) { return t.id === id; })[0] || CHAT_EMOJI_TABS[0];
      var list = tab.id === 'recent' ? chatRecent() : splitEmoji(tab.list);
      if (tab.id === 'recent' && !list.length) list = CHAT_EMOJI_TABS[1].list.split(' ').slice(0, 24);
      var grid = $('ar-emoji-grid');
      if (!grid) return;
      grid.innerHTML = list.map(function (em) {
        return '<button type="button" class="ar-emoji-cell" role="option" aria-label="Insert ' + em + '" data-emoji="' + em + '">' + em + '</button>';
      }).join('');
      grid.querySelectorAll('[data-emoji]').forEach(function (b) {
        b.addEventListener('click', function () {
          var em = b.getAttribute('data-emoji');
          chatRememberEmoji(em);
          insertAtCursor($('ar-chat-input'), em);
        });
      });
    }

    pick.querySelectorAll('[data-tab]').forEach(function (t) {
      t.addEventListener('click', function () {
        pick.querySelectorAll('[data-tab]').forEach(function (x) { x.classList.remove('on'); });
        t.classList.add('on');
        paintTab(t.getAttribute('data-tab'));
      });
    });
    paintTab(chatRecent().length ? 'recent' : 'smileys');
  }

  function insertAtCursor(inp, text) {
    if (!inp) return;
    var s = typeof inp.selectionStart === 'number' ? inp.selectionStart : inp.value.length;
    var e = typeof inp.selectionEnd === 'number' ? inp.selectionEnd : inp.value.length;
    inp.value = inp.value.slice(0, s) + text + inp.value.slice(e);
    var np = s + text.length;
    try { inp.setSelectionRange(np, np); } catch (err) { /* older browsers */ }
    inp.focus();
  }

  function toggleEmojiPicker(force) {
    var pick = $('ar-emoji-picker');
    var btn = $('ar-emoji-btn');
    if (!pick || !btn) return;
    var show = typeof force === 'boolean' ? force : pick.hidden;
    if (show) { buildEmojiPicker(); pick.hidden = false; btn.setAttribute('aria-expanded', 'true'); }
    else { pick.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
  }

  function floatEmote(em) {
    /* v5 UI: reactions stack now (each gets its own floater at a random
       spot) instead of one shared overlay erasing the previous reaction. */
    var el = document.createElement('div');
    el.className = 'ar-countdown ar-float-emote';
    el.style.fontSize = '30px';
    el.style.fontWeight = '800';
    el.style.background = 'transparent';
    el.style.boxShadow = 'none';
    el.style.left = (28 + Math.random() * 44) + 'vw';
    el.style.right = 'auto';
    el.style.transform = 'translateX(-50%) scale(1)';
    el.textContent = em;
    document.body.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1100);
  }

  /* ---------- message wiring ---------- */

  function wire() {
    T.on(function (msg) {
      var p;
      /* v7: every arriving frame (except pings) resets the 30-min idle clock */
      if (msg.t !== 'ping') S.lastActive = Date.now();
      /* Refresh existing remote avatars only. Admin identity is local and
         verified; a broadcast payload cannot elevate another player. */
      if (msg.from && S.players[msg.from]) {
        if (typeof msg.ava === 'string' && /^https:\/\//.test(msg.ava)) S.players[msg.from].ava = msg.ava.slice(0, 400);
      }
      switch (msg.t) {
        case 'hello':
        case 'ping':
          /* v5 CRITICAL capacity fix: the check must count the occupants
             BEFORE the joiner is admitted. It used to run AFTER touchPlayer,
             so a max-2 room always counted 2 players and the SECOND player
             was permanently kicked with "room is full" — 2-player matches
             were impossible. Re-connecting friends (known players) are
             always re-admitted. v7: admins bypass the capacity cap. */
          var known = !!(S.players[msg.from] && Date.now() - (S.players[msg.from].at || 0) < 20000);
          if (msg.t === 'hello' && !known && S.isHost && S.settings && !S.demo &&
              AC.roomFull(playerList().length, S.settings.maxPlayers)) {
            chatSystem((msg.name || 'A player') + ' tried to join — the room is full (' + S.settings.maxPlayers + ' max).');
            T.send('room-full', { to: msg.from });
            break;
          }
          p = touchPlayer(msg.from, msg.name, !!msg.host, msg.ava);
          if (!p) break;
          if (msg.t === 'hello') {
            /* v5: announce real joins only — a reconnecting player (hello
               after a refresh) used to spam “joined the room” again. */
            if (!known) { chatSystem(p.name + ' joined the room.'); arSound('playerJoined'); }
            if (S.isHost) sendSync(msg.from);   /* late joiners need the current state */
          }
          renderPlayers();
          break;
        case 'bye':
          /* v7: the host's explicit goodbye closes the room for everyone
             (guests see bye only for ordinary leaves). */
          if (S.players[msg.from] && S.players[msg.from].isHost && !S.isHost) {
            teardownRoom((S.players[msg.from].name || 'The host') + ' closed the room — everyone is back in the lobby.', { silent: true });
            break;
          }
          if (S.players[msg.from]) {
            var wasHost = !!S.players[msg.from].isHost;
            chatSystem(S.players[msg.from].name + ' left the room.');
            arSound('playerLeft');
            delete S.players[msg.from];
            /* an explicit goodbye speeds up the election */
            if (wasHost && !S.isHost) S.hostGoneAt = Date.now() - (S.roundLive ? 9000 : 3000);
            renderPlayers();
            renderScoreboard();
          }
          break;
        case 'sync-request':
          if (S.isHost) sendSync(msg.from);
          break;
        case 'sync':
          if (!S.isHost) applySync(msg);
          break;
        case 'chat':
          chatMsg(msg.name || 'Player', String(msg.text || '').slice(0, 200), msg.mid, msg.from);
          break;
        case 'emote':
          /* legacy emote frame — rendered as a sticker-style message */
          chatMsg(msg.name || 'Player', String(msg.emote || 'Nice!').slice(0, 24), msg.mid, msg.from, true);
          break;
        case 'react':
          applyReaction(msg.mid, msg.emote, msg.name || 'Player', msg.on);
          break;
        case 'reset':
          /* host started a NEW match — clear the guest-side scoreboard and
             stale match-over state (previously guests stayed matchOver).
             v5 fix: hp / eliminated / last / round are cleared too — a
             Battle Royale rematch used to leave guests permanently marked
             as eliminated, and the stale round number could swallow the
             next 'start' if the reset broadcast was lost. */
          if (!S.isHost) {
            S.scores = Object.create(null);
            S.round = 0;
            S.roundLive = false;
            S.roundDone = false;
            S.matchOver = false;
            S.mySub = null;
            S.streaks = Object.create(null);
            S.revealed = Object.create(null);
            Object.keys(S.players).forEach(function (id) {
              S.players[id].hp = AC.HP_START;
              S.players[id].eliminated = false;
              S.players[id].last = null;
            });
            renderScoreboard();
            renderPlayers();
            chatSystem((msg.name || 'The host') + ' started a new match — scoreboard reset.');
          }
          break;
        case 'start':
          /* stale/duplicate guard: a repeated 'start' for the round we already
             have (double broadcast, out-of-order delivery) must not run two
             countdowns. A genuinely NEW round always has round + 1. */
          if (S.round === msg.round && (S.roundLive || S.roundDone)) break;
          beginRound(msg);
          break;
        case 'submit':
          /* v5: an unknown submitter is admitted, not dropped — submissions
             used to vanish when the sender had not pinged yet. */
          if (!S.roundLive || S.roundDone || !S.settings) break;
          p = S.players[msg.from] || touchPlayer(msg.from, msg.name || 'Player', false);
          if (!p) break;
          var safeSubmission = cleanWireSubmission(msg.submission, msg.from, p);
          if (!safeSubmission) break;
          p.last = safeSubmission;
          if (typeof safeSubmission.hp === 'number') p.hp = safeSubmission.hp;
          if (safeSubmission.eliminated) p.eliminated = true;
          if (safeSubmission.done && S.settings && S.settings.mode !== 'golf') {
            chatSystem('✓ ' + p.name + ' finished all tests!');
          } else if (safeSubmission.done && S.settings && S.settings.mode === 'golf') {
            chatSystem(p.name + ' passed in ' + safeSubmission.chars + ' chars!');
          }
          renderPlayers();
          if (S.isHost) hostCheckRoundEnd(false);
          break;
        case 'eliminate':
          if (!validRemotePeerId(msg.id) || !S.players[msg.id]) break;
          S.players[msg.id].eliminated = true;
          if (msg.id === meId) {
            N.celebrate && N.celebrate.banner('You were eliminated!', 'danger');
            arSound('eliminated');   /* v5 opt-in cue */
          }
          renderPlayers();
          break;
        case 'round-end':
          if (!S.isHost) {
            if (!Number.isInteger(msg.round) || msg.round !== S.round) break;
            var safeWinnerId = validRemotePeerId(msg.winnerId) && S.players[msg.winnerId]
              ? msg.winnerId
              : null;
            var safePlacements = cleanPlacements(msg.placements);
            /* v6: the round WINNER shares their code after the round —
               captured before S.mySub is cleared below. */
            var myWinningCode = (safeWinnerId === meId && S.mySub && S.mySub.code)
              ? String(S.mySub.code).slice(0, 8000) : null;
            S.round = msg.round;
            S.scores = cleanScores(msg.scores, S.scores);
            if (msg.streaks && typeof msg.streaks === 'object' && !Array.isArray(msg.streaks)) {
              var roundStreaks = Object.create(null);
              Object.keys(msg.streaks).slice(0, 64).forEach(function (id) {
                var value = Number(msg.streaks[id]);
                if (validRemotePeerId(id) && Number.isFinite(value)) roundStreaks[id] = Math.max(0, Math.min(100, Math.floor(value)));
              });
              S.streaks = roundStreaks;
            }
            S.roundDone = true;
            S.roundLive = false;
            S.mySub = null;
            stopTimer();
            if (myWinningCode) {
              S.revealed[msg.round] = { name: myName(), code: myWinningCode };
              T.send('reveal', { round: msg.round, name: myName(), code: myWinningCode });
            }
            renderRoundResult(safePlacements, safeWinnerId, msg.keepOpen === true);
            renderScoreboard();
            renderPlayers();
          }
          break;
        case 'reveal':
          /* The only accepted identity is the transport sender already
             resolved in the current room roster. */
          if (typeof msg.code === 'string' && msg.code.length <= 8000
            && S.players[msg.from] && Number.isInteger(msg.round) && msg.round === S.round) {
            S.revealed[msg.round] = {
              name: S.players[msg.from].name,
              code: msg.code
            };
            paintRevealButtons();
            chatSystem(S.revealed[msg.round].name + ' shared their winning code — open it from the result card.');
          }
          break;
        case 'match-end':
          /* v5 fix: the host's FINAL scoreboard now rides along — a guest
             who missed a 'round-end' broadcast used to render a stale
             scoreline on the match-over screen. */
          if (!S.isHost) {
            if (msg.scores) S.scores = cleanScores(msg.scores, S.scores);
            var safeWinners = Array.isArray(msg.winners)
              ? msg.winners.filter(function (id, index, all) {
                  return validRemotePeerId(id) && all.indexOf(id) === index && !!S.players[id];
                }).slice(0, 64)
              : [];
            var safePayouts = Array.isArray(msg.payout)
              ? msg.payout.filter(function (item) {
                  return item && typeof item === 'object' && validRemotePeerId(item.id)
                    && (typeof item.amount === 'number' || typeof item.amount === 'string');
                }).slice(0, 64)
              : [];
            renderMatchEnd(safeWinners, safePayouts);
          }
          break;
        case 'room-full':
          if (msg.to && msg.to !== meId) break;
          if (msg.to && !validRemotePeerId(msg.to)) break;
          U.toast('That room is full — the host has the player limit reached.', 'warn');
          chatSystem('The room is full.');
          setTimeout(function () { if (S.phase === 'room' && !S.isHost) leaveRoom(); }, 900);
          break;
        case 'kick':
          /* v7: host-side enforcement — everyone drops the kicked player;
             the kicked client tears down straight back to the lobby. */
          if (!validRemotePeerId(msg.id)) break;
          if (msg.id === meId) {
            teardownRoom('You were removed from the room by ' + (msg.by || 'the host') + '.', { silent: true, warn: false });
            break;
          }
          if (S.players[msg.id]) {
            chatSystem('[' + S.players[msg.id].name + '] was removed from the room.');
            arSound('playerLeft');
            delete S.players[msg.id];
            renderPlayers();
            renderScoreboard();
          }
          break;
        case 'room-close':
          /* v7: the host (or an admin) ended the session for the whole room */
          if (S.phase !== 'room') break;
          teardownRoom(String(msg.reason || ((S.players[msg.from] || {}).name || 'The host') + ' ended the room — everyone is back in the lobby.').slice(0, 140), { silent: true, warn: false });
          break;
        case 'host-change':
          /* v7: admin takeovers broadcast a FORCED change that even a live
             host must honour (the mutineer guard below stays for votes). */
          if (S.isHost && msg.force) {
            S.isHost = false;
            ($('ar-host-actions') || {}).hidden = true;
            stopTimer();
            clearAutoNext();          /* the demoted host must not auto-advance */
            S.rowLive = false;        /* the mutineer's takeover owns the room now */
            stopRowHeartbeat();
            if (typeof T.send === 'function') T.send('sync-request', {});
          } else if (S.isHost) break;   /* a live host ignores mutineers */
          Object.keys(S.players).forEach(function (id) { S.players[id].isHost = false; });
          if (S.players[msg.host]) S.players[msg.host].isHost = true;
          S.hostGoneAt = 0;
          if (msg.host === meId) { becomeHost(false); registerRoomRow(); }
          else chatSystem((S.players[msg.host] ? S.players[msg.host].name : 'A player') + ' is the new host.');
          renderPlayers();
          break;
      }
    });
  }

  function sendSync(forId) {
    /* v5: roundDone + per-player hp/elimination state ride along, so a
       rejoining player lands in EXACTLY the room everyone else sees.
       v5: each player's live submission summary rides along too — before
       this, a mid-round rejoiner saw empty progress bars for everyone else
       until their next submit. */
    T.send('sync', {
      to: forId,
      settings: S.settings,
      challenge: S.challenge,
      round: S.round,
      scores: S.scores,
      roundLive: S.roundLive,
      roundDone: S.roundDone,
      roundEndsAt: S.roundEndsAt,
      matchOver: S.matchOver,
      roundStartAt: S.roundStartAt || null,
      streaks: S.streaks,
      playersState: Object.keys(S.players).map(function (id) {
        var p = S.players[id];
        return { id: id, name: p.name, hp: p.hp, eliminated: !!p.eliminated, isHost: !!p.isHost,
          ava: p.ava || '',
          last: p.last ? { passed: p.last.passed, total: p.last.total, done: !!p.last.done, chars: p.last.chars || 0, timeMs: p.last.timeMs || 0 } : null };
      }),
      hostNow: Date.now()
    });
  }

  function applySync(msg) {
    S.settings = msg.settings || S.settings;
    S.challenge = msg.challenge;
    S.round = msg.round || 0;
    S.scores = cleanScores(msg.scores, {});
    if (typeof msg.hostNow === 'number') S.clockOffset = Date.now() - msg.hostNow;
    S.roundEndsAt = msg.roundEndsAt ? msg.roundEndsAt + (S.clockOffset || 0) : 0;
    S.roundStartAt = msg.roundStartAt ? msg.roundStartAt + (S.clockOffset || 0) : null;
    if (msg.streaks && typeof msg.streaks === 'object' && !Array.isArray(msg.streaks)) {
      var safeStreaks = Object.create(null);
      Object.keys(msg.streaks).slice(0, 64).forEach(function (id) {
        var value = msg.streaks[id];
        if (validPeerId(id) && Number.isFinite(Number(value))) {
          safeStreaks[id] = Math.max(0, Math.min(100, Math.floor(Number(value))));
        }
      });
      S.streaks = safeStreaks;
    }
    /* v5 CRITICAL fix: msg.roundLive was sent but NEVER applied — a player
       who joined mid-round (or refreshed the page) stayed on the locked
       "challenge loaded" screen for the whole round. Rejoiners now drop
       straight back into the live round with their code preserved. */
    S.roundLive = !!msg.roundLive && !S.isHost;
    S.roundDone = !!msg.roundDone;
    (Array.isArray(msg.playersState) ? msg.playersState.slice(0, 64) : []).forEach(function (ps) {
      if (!ps || typeof ps !== 'object' || !validPeerId(ps.id) || ps.id === meId) return;
      var p = touchPlayer(ps.id, ps.name, ps.isHost, ps.ava);
      if (!p) return;
      if (typeof ps.hp === 'number' && Number.isFinite(ps.hp)) p.hp = Math.max(0, Math.min(AC.HP_START, ps.hp));
      p.eliminated = !!ps.eliminated;
      /* v5: restore the live progress snapshot so the room shows real
         bars for everyone, not just for players who submit after you join */
      if (ps.last && typeof ps.last === 'object' && !Array.isArray(ps.last) && !p.last) {
        var passed = Number(ps.last.passed), total = Number(ps.last.total);
        if (Number.isFinite(passed) && Number.isFinite(total)) {
          p.last = {
            id: ps.id, name: p.name,
            passed: Math.max(0, Math.min(1000, Math.floor(passed))),
            total: Math.max(0, Math.min(1000, Math.floor(total))),
            done: !!ps.last.done,
            chars: Number.isFinite(Number(ps.last.chars)) ? Math.max(0, Math.min(100000, Math.floor(Number(ps.last.chars)))) : 0,
            timeMs: Number.isFinite(Number(ps.last.timeMs)) ? Math.max(0, Math.min(86400000, Math.floor(Number(ps.last.timeMs)))) : 0,
            eliminated: !!ps.eliminated
          };
        }
      }
    });
    if (!S.challenge || S.isHost) { renderScoreboard(); renderPlayers(); return; }
    S.matchOver = !!msg.matchOver;   /* v5 fix: joining a FINISHED match now shows it */
    if (S.matchOver) {
      $('ar-waiting').hidden = false;
      $('ar-ide').hidden = true;
      $('ar-hint-row').hidden = true;
      $('ar-ch-title').textContent = 'Match over';
      $('ar-ch-brief').textContent = 'You joined right after this match finished — waiting for the host to start a new one.';
    } else if (S.roundLive) {
      ensureRoundUi(true);           /* keepCode: a reconnect must not wipe your code */
      chatSystem('You jumped into round ' + S.round + ' — it is already live. Go!');
    } else if (S.roundDone) {
      /* v5: joined between rounds — show an honest intermission, not a
         locked brief for a round that is already over. */
      $('ar-waiting').hidden = false;
      $('ar-ide').hidden = true;
      $('ar-hint-row').hidden = true;
      $('ar-ch-title').textContent = 'Round ' + S.round + ' just ended';
      $('ar-ch-brief').textContent = 'You hopped in between rounds' +
        (S.settings ? ' — ' + S.settings.difficulty + ' · best of ' + S.settings.rounds + '.' : '.') +
        ' The host starts the next one in a moment.';
    } else {
      /* v5 fix: guests no longer receive the challenge brief + HINT before
         the round starts (applySync used to call the host-only prep painter). */
      $('ar-waiting').hidden = false;
      $('ar-ide').hidden = true;
      $('ar-hint-row').hidden = true;
      $('ar-ch-title').textContent = 'Challenge loaded: ' + S.challenge.title;
      $('ar-ch-brief').textContent = 'The brief unlocks when the host starts the round' +
        (S.settings ? ' — ' + S.settings.difficulty + ' · best of ' + S.settings.rounds + '.' : '.');
    }
    renderScoreboard();
    renderPlayers();
  }

  /* ---------- boot ---------- */

  function boot() {
    if (!$('arena-lobby')) return;
    paintModeGrid();
    fillPoolPicker();
    wire();
    paintAdmin();   /* v7: the strip starts hidden in the lobby */
    /* v7: one delegation handles room kick buttons + admin strip actions */
    document.addEventListener('click', function (e) {
      var el = e.target && e.target.closest ? e.target.closest('[data-kick]') : null;
      if (el) {
        if (S.phase === 'room' && canModerate()) kickPlayer(el.getAttribute('data-kick'));
        return;
      }
      el = e.target && e.target.closest ? e.target.closest('[data-adm-act]') : null;
      if (!el) return;
      var act = el.getAttribute('data-adm-act');
      if (act === 'takeover') adminTakeover();
      else if (act === 'close') adminCloseRoom();
    });
    upgradeLobbySelects();   /* v5 — themed dropdowns replace the raw OS ones */
    wireVisCards();          /* v5 — visibility radios as selectable cards */
    var authed = cloudStateBanner();
    pollRooms();
    if (S.pollInt) clearInterval(S.pollInt);
    S.pollInt = setInterval(pollRooms, 6000);

    $('ar-source').addEventListener('change', function () {
      $('ar-pool-row').hidden = $('ar-source').value !== 'pool';
      syncLobbySelects();    /* the pool picker just became visible/hidden */
    });
    $('ar-create').addEventListener('click', createRoom);
    var demoBtn = $('ar-demo');
    if (demoBtn) demoBtn.addEventListener('click', startDemo);
    /* v6: persist the demo bot difficulty */
    var botSel = $('ar-bot-level');
    if (botSel) {
      botSel.value = botLevelId();
      botSel.addEventListener('change', function () {
        setBotLevel(botSel.value);
        var L = AC.BOT_LEVELS[botLevelId()] || AC.BOT_LEVELS.normal;
        U.toast('Demo bots: ' + L.label + '.', 'info');
      });
      if (N.themePicker && N.themePicker.enhance) {
        try { N.themePicker.enhance(botSel); } catch (e) { /* native select still works */ }
      }
      syncLobbySelects();
    }
    $('ar-join').addEventListener('click', function () { joinRoom(); });
    $('ar-join-code').addEventListener('keydown', function (e) { if (e.key === 'Enter') joinRoom(); });
    $('ar-lobby-refresh').addEventListener('click', pollRooms);
    paintSoundBtn();   /* v5 — restore the saved sound preference */
    $('ar-sound').addEventListener('click', toggleSound);
    $('ar-leave').addEventListener('click', leaveRoom);
    $('ar-room-code').addEventListener('click', function () {
      var done = function () { U.toast('Room ID copied: ' + S.code, 'ok'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(S.code).then(done, done);
      else done();
    });
    $('ar-copy-link').addEventListener('click', function () {
      var link = location.origin + location.pathname.replace(/[^/]*$/, '') + 'multiplayer.html?room=' + S.code;
      var done = function () { U.toast('Invite link copied!', 'ok'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(done, done);
      else done();
    });
    $('ar-start').addEventListener('click', function () {
      if (!S.isHost) return;
      if (S.matchOver) { rematch(); return; }
      startRound(null);            /* no-ops while a round is live (guarded) */
    });
    /* v5: host backstop — end a stalled round early (silent player, engine
       slow to boot, untimed round that would otherwise never decide). */
    $('ar-endround').addEventListener('click', function () {
      if (!S.isHost || !S.roundLive) return;
      chatSystem('⏹ ' + myName() + ' ended the round early.');
      hostCheckRoundEnd(true);
    });
    $('ar-forge').addEventListener('click', function () {
      if (!S.isHost || S.roundLive || S.forgeBusy) return;
      S.forgeBusy = true;
      var fbtn = $('ar-forge');
      fbtn.disabled = true;
      U.toast('Forging + self-testing a fresh challenge…', 'info');
      forgeWithFallback({ difficulty: S.settings.difficulty, topic: S.settings.topic }).then(function (res) {
        S.forgeBusy = false;
        fbtn.disabled = S.roundLive;   /* round may have started while forging */
        if (!res.ok) { U.toast(res.error, 'warn'); return; }
        S.challenge = res.challenge;
        paintHostPrep();
        chatSystem('New challenge forged + verified: ' + S.challenge.title);
      }).catch(function () {
        S.forgeBusy = false;
        fbtn.disabled = S.roundLive;
        U.toast('The forge could not be reached — try again.', 'warn');
      });
    });
    $('ar-hint-btn').addEventListener('click', function () {
      var btn = $('ar-hint-btn');
      if (btn.dataset.open === '1') { btn.dataset.open = ''; $('ar-ch-brief').textContent = S.challenge.brief; btn.textContent = 'Show hint'; return; }
      btn.dataset.open = '1';
      $('ar-ch-brief').textContent = S.challenge.brief + '\n\nHint: ' + S.challenge.hint;
      btn.textContent = 'Hide hint';
    });
    wireArenaIde();          /* v5.8: full IDE chrome (themes, terminal, stop, fonts) — one-time */
    $('ar-submit').addEventListener('click', submitSolution);
    $('ar-chat-send').addEventListener('click', sendChat);
    $('ar-chat-input').addEventListener('keydown', function (e) { if (e.key === 'Enter') sendChat(); });
    $('ar-emoji-btn').addEventListener('click', function (e) {
      e.stopPropagation();
      toggleEmojiPicker();
    });
    document.addEventListener('click', function (e) {
      var pick = $('ar-emoji-picker');
      if (!pick || pick.hidden) return;
      if (pick.contains(e.target) || (e.target && e.target.closest && e.target.closest('#ar-emoji-btn'))) return;
      toggleEmojiPicker(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') toggleEmojiPicker(false);
    });
    $('ar-emotes').querySelectorAll('.ar-emote').forEach(function (b) {
      b.addEventListener('click', function () { sendEmote(b.getAttribute('data-emote')); });
    });
    window.addEventListener('beforeunload', function () {
      if (S.code) {
        /* v7: a HOST closing the tab closes the room for everyone; guests
           just say goodbye (a silent tab-kill still falls back to migration) */
        if (S.isHost && !S.demo) T.send('room-close', { reason: 'The host closed the room.' });
        T.send('bye', {});
        setFair(false);
        if (S.isHost) closeRoomRow();
      }
    });
    window.addEventListener('online', function () {
      if (S.phase === 'room') U.toast('Back online — the Arena reconnects automatically.', 'ok');
    });
    window.addEventListener('offline', function () {
      if (S.phase === 'room') U.toast('You are offline — the match pauses until the internet returns.', 'warn');
    });

    /* deep link: multiplayer.html?room=CODE */
    var wanted = new URLSearchParams(location.search).get('room');
    if (wanted) {
      $('ar-join-code').value = AC.normalizeCode(wanted);
      joinRoom(wanted);
    }
    void authed;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window.NERDLYY = window.NERDLYY || {});
