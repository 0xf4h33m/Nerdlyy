/* Nerdlyy — celebration overlay (v5).
   Full-screen "Challenge Solved!" and Arena champion moments:

     N.celebrate.trophy(xp, { tests: 4, subject: 'cs', title: 'Challenge Solved!' })
     N.celebrate.trophy(15, { epic: true, title: 'Victory!' })   // arena win
     N.celebrate.banner('Round 1 won!', 'gold')

   What plays (chosen style: confetti + trophy pop + XP roll-up):
     1. a THREE-WAVE confetti show — corner cannons, a top rain, and a
        final burst, mixing ribbons, discs and sparkle stars with a
        gold-weighted palette and flutter physics,
     2. a trophy star that pops in with a spring bounce (+ glow pulse),
     3. the XP counter rolling up from 0 to the award,
     4. a soft dark backdrop so everything reads on any theme.

   epic mode (arena match wins) adds:
     • radial firework bursts behind the card,
     • a sticker from the asset pack (achievement-unlocked) above the trophy,
     • a shine sweep across the title,
     • a louder, longer confetti show.

   Engineering notes:
     • Zero dependencies — the confetti engine is ~130 lines of canvas 2D.
     • prefers-reduced-motion: skips confetti + roll, shows a calm fade-in
       card instead (animation is a reward, never an accessibility hazard).
     • Auto-dismisses after ~3.6 s (epic: 5 s), or instantly on click / Esc.
       Safe to call repeatedly (the previous overlay is replaced, timers
       cancelled).
     • aria-live="polite" so screen readers announce the win once. */
(function (N) {
  'use strict';

  var active = null;        /* { root, canvas, ctx, raf, timers[], fx } */
  var COLORS = ['#ff6b50', '#ff6b50', '#ffd166', '#ffd166', '#9dd9c7', '#8db5f4', '#8db5f4', '#ffffff', '#ffffff'];
  var STICKER = 'assets/stickers/achievement-unlocked.svg';

  function reducedMotion() {
    return typeof matchMedia === 'function' &&
      matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  /* evaluated BEFORE the root exists (used while building the markup) */
  function calmEarly() { return reducedMotion(); }

  function dismiss() {
    if (!active) return;
    var a = active;
    active = null;
    if (a.raf) cancelAnimationFrame(a.raf);
    for (var i = 0; i < a.timers.length; i++) clearTimeout(a.timers[i]);
    if (document.removeEventListener) document.removeEventListener('keydown', a.onKey);
    if (a.root && a.root.parentNode) {
      a.root.classList.add('celebrate-out');
      setTimeout(function () {
        if (a.root && a.root.parentNode) a.root.parentNode.removeChild(a.root);
      }, 260);
    }
  }

  /* ---------- confetti engine (v5: shapes, waves, flutter) ---------- */

  /* shape: 0 = paper ribbon (long strip), 1 = disc, 2 = sparkle star,
     3 = streamer (long fluttering ribbon — epic mode only) */
  function makePiece(w, h, fromLeft, epic) {
    var speed = (epic ? 8 : 7) + Math.random() * (epic ? 10 : 8);
    var shapeRoll = Math.random();
    return {
      x: fromLeft ? -12 : w + 12,
      y: h * (0.5 + Math.random() * 0.45),
      vx: (fromLeft ? 1 : -1) * (3.5 + Math.random() * (epic ? 6.5 : 5)),
      vy: -(8 + Math.random() * (epic ? 11 : 9)),
      w: 5 + Math.random() * 6,
      h: 9 + Math.random() * 10,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.34,
      shape: epic && shapeRoll > 0.82 ? 3 : shapeRoll < 0.40 ? 0 : shapeRoll < 0.76 ? 1 : 2,
      color: COLORS[(Math.random() * COLORS.length) | 0],
      phase: Math.random() * Math.PI * 2,
      life: 0
    };
  }

  /* gentle top-down rain for wave two */
  function makeRain(w, h) {
    var shapeRoll = Math.random();
    return {
      x: Math.random() * w,
      y: -14 - Math.random() * h * 0.25,
      vx: (Math.random() - 0.5) * 1.4,
      vy: 2 + Math.random() * 3.2,
      w: 5 + Math.random() * 6,
      h: 8 + Math.random() * 9,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.3,
      shape: shapeRoll < 0.5 ? 0 : 1,
      color: COLORS[(Math.random() * COLORS.length) | 0],
      phase: Math.random() * Math.PI * 2,
      life: 0,
      rain: true
    };
  }

  /* radial firework burst for epic mode */
  function makeBurst(cx, cy, n) {
    var out = [];
    for (var i = 0; i < n; i++) {
      var ang = (Math.PI * 2 * i) / n + Math.random() * 0.3;
      var sp = 3 + Math.random() * 5.5;
      out.push({
        x: cx, y: cy,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        w: 4 + Math.random() * 4,
        h: 4 + Math.random() * 4,
        rot: ang, vr: 0,
        shape: 1,
        color: COLORS[(Math.random() * COLORS.length) | 0],
        phase: 0, life: 0, burst: true
      });
    }
    return out;
  }

  function drawPiece(ctx, p) {
    ctx.save();
    ctx.globalAlpha = p.alpha != null ? p.alpha : 1;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    if (p.shape === 0) {
      /* paper ribbon — drawn "edge-on" by squashing with its own spin */
      var squash = Math.abs(Math.cos(p.rot * 2));
      ctx.fillRect(-p.w / 2, -p.h / 2 * (0.35 + 0.65 * squash), p.w, p.h * (0.35 + 0.65 * squash));
    } else if (p.shape === 1) {
      ctx.beginPath();
      ctx.ellipse(0, 0, p.w * 0.6, p.h * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === 3) {
      /* streamer — a long ribbon that whips with its phase */
      var wave = Math.sin(p.life / 4 + p.phase) * 3;
      ctx.beginPath();
      ctx.moveTo(-p.w, -2);
      ctx.quadraticCurveTo(0, wave, p.w, -2);
      ctx.quadraticCurveTo(0, wave + 4, -p.w, 2);
      ctx.closePath();
      ctx.fill();
    } else {
      /* 4-point sparkle */
      var r = p.w * 0.9;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(0, 0, r, 0);
      ctx.quadraticCurveTo(0, 0, 0, r);
      ctx.quadraticCurveTo(0, 0, -r, 0);
      ctx.quadraticCurveTo(0, 0, 0, -r);
      ctx.fill();
    }
    ctx.restore();
  }

  function startShow(canvas, epic) {
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = window.innerWidth, h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    ctx.scale(dpr, dpr);

    var pieces = [];
    var waves = epic ? 200 : 90;                 /* v6: heavier opening volley */
    for (var i = 0; i < waves; i++) pieces.push(makePiece(w, h, i % 2 === 0, epic));

    var fx = { pieces: pieces, w: w, h: h, ctx: ctx, epic: !!epic, fired: {} };
    schedule(fx, 'rain', epic ? 240 : 380, function () {
      for (var j = 0; j < (epic ? 56 : 30); j++) fx.pieces.push(makeRain(w, h));
    });
    if (epic) {
      schedule(fx, 'burst1', 620, function () {
        fx.pieces = fx.pieces.concat(makeBurst(w * 0.5, h * 0.32, 30));
      });
      schedule(fx, 'burst1b', 860, function () {
        fx.pieces = fx.pieces.concat(makeBurst(w * 0.14, h * 0.52, 16), makeBurst(w * 0.86, h * 0.52, 16));
      });
      schedule(fx, 'burst2', 1150, function () {
        fx.pieces = fx.pieces.concat(makeBurst(w * 0.22, h * 0.4, 22), makeBurst(w * 0.78, h * 0.4, 22));
      });
      schedule(fx, 'burst3', 1650, function () {
        fx.pieces = fx.pieces.concat(makeBurst(w * 0.5, h * 0.24, 26));
      });
    }
    schedule(fx, 'final', epic ? 1500 : 950, function () {
      for (var k = 0; k < (epic ? 84 : 46); k++) fx.pieces.push(makePiece(w, h, k % 2 === 0, epic));
    });
    return fx;
  }

  function schedule(fx, key, delay, fn) {
    if (!active || active.fx !== fx) return;
    active.timers.push(setTimeout(function () {
      if (!active || active.fx !== fx) return;
      fn();
      fx.fired[key] = true;
    }, delay));
  }

  function tickShow() {
    if (!active || !active.fx) return;
    var fx = active.fx;
    var ctx = fx.ctx;
    fx.frame = (fx.frame || 0) + 1;
    ctx.clearRect(0, 0, fx.w, fx.h);
    var alive = 0;
    for (var j = 0; j < fx.pieces.length; j++) {
      var p = fx.pieces[j];
      if (p.dead) continue;
      p.life++;
      if (p.burst) {
        p.vy += 0.16; p.vx *= 0.972; p.vy *= 0.972;
        if (p.life > 90) p.dead = true;
      } else if (p.rain) {
        p.vy += 0.045;
        if (p.life > 260 || p.y > fx.h + 20) p.dead = true;
      } else {
        p.vy += 0.27;                       /* gravity */
        p.vx *= 0.985;                      /* air drag */
        if (p.life > 170) p.dead = true;
      }
      if (p.dead) continue;
      alive++;
      p.x += p.vx + (p.burst ? 0 : Math.sin((p.life + p.phase * 10) / 6.2) * 0.55);  /* flutter */
      p.y += p.vy;
      p.rot += p.vr;
      var fadeStart = p.burst ? 60 : 115;
      p.alpha = p.life > fadeStart ? Math.max(0, 1 - (p.life - fadeStart) / 42) : 1;
      drawPiece(ctx, p);
    }
    if (alive && fx.frame < 480) active.raf = requestAnimationFrame(tickShow);
  }

  /* ---------- XP roll-up ---------- */

  function rollXp(el, target) {
    var t0 = null, DUR = 900;
    function step(ts) {
      if (!active) return;
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / DUR);
      var eased = 1 - Math.pow(1 - k, 3);          /* easeOutCubic */
      el.textContent = '+' + Math.round(target * eased) + ' XP';
      if (k < 1) requestAnimationFrame(step);
      else el.classList.add('celebrate-xp-final');
    }
    requestAnimationFrame(step);
  }

  /* ---------- public API ---------- */

  function trophy(xp, opts) {
    opts = opts || {};
    dismiss();
    if (typeof document === 'undefined') return;

    var epic = !!opts.epic;
    var root = document.createElement('div');
    root.className = 'celebrate-root' + (epic ? ' celebrate-epic' : '');
    root.setAttribute('role', 'status');
    root.setAttribute('aria-live', 'polite');

    var title = opts.title || 'Challenge Solved!';
    var sub = opts.subtitle ||
      ((opts.tests ? 'All ' + opts.tests + ' tests passed' : 'Nice work') +
      (opts.detail ? ' · ' + opts.detail : ''));
    /* v6: a repeat champion grows a flame ribbon — inline SVG (no emoji) */
    var streakN = Math.max(0, Number(opts.streak) || 0);
    var streakHtml = epic && streakN >= 2
      ? '<div class="celebrate-streak" aria-label="' + streakN + ' round win streak">' +
        '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path fill="currentColor" d="M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67zM11.71 19c-1.78 0-3.22-1.4-3.22-3.14 0-1.62 1.05-2.76 2.81-3.12 1.77-.36 3.6-1.21 4.62-2.58.39 1.29.59 2.65.59 4.04 0 2.65-2.15 4.8-4.8 4.8z"/></svg>' +
        ' ×' + streakN + ' WIN STREAK</div>'
      : '';

    root.innerHTML =
      '<canvas class="celebrate-canvas" aria-hidden="true"></canvas>' +
      (epic ? '<div class="celebrate-rays" aria-hidden="true"></div>' : '') +
      (epic && !calmEarly() ? '<div class="celebrate-stars" aria-hidden="true">' +
        '<span></span><span></span><span></span><span></span></div>' : '') +
      '<div class="celebrate-card">' +
        (epic ? '<div class="celebrate-halo" aria-hidden="true"></div>' : '') +
        (epic ? '<div class="celebrate-crown" aria-hidden="true">♛</div>' : '') +
        (epic ? '<img class="celebrate-sticker" src="' + STICKER + '" alt="" aria-hidden="true">' : '') +
        '<div class="celebrate-trophy" aria-hidden="true">★</div>' +
        streakHtml +
        '<h2 class="celebrate-title">' + title + '</h2>' +
        '<div class="celebrate-xp" aria-hidden="true">+' + (Number(xp) || 0) + ' XP</div>' +
        '<div class="celebrate-sub"></div>' +
        '<div class="tiny celebrate-hint">click anywhere to continue</div>' +
      '</div>';

    root.querySelector('.celebrate-sub').textContent = sub;
    document.body.appendChild(root);
    active = { root: root, canvas: root.querySelector('.celebrate-canvas'), raf: 0, timers: [], fx: null };

    var calm = reducedMotion();
    if (calm) root.classList.add('celebrate-calm');
    else {
      active.fx = startShow(active.canvas, epic);
      tickShow();
      /* trophy + XP roll start slightly after the burst for a beat of drama;
         v6: the epic card takes a tiny shake exactly on the first burst */
      active.timers.push(setTimeout(function () {
        if (!active) return;
        root.classList.add('celebrate-in');
        var xpEl = root.querySelector('.celebrate-xp');
        if (xpEl && Number(xp) > 0) { xpEl.textContent = '+0 XP'; rollXp(xpEl, Number(xp) || 0); }
      }, 180));
      if (epic) {
        active.timers.push(setTimeout(function () {
          if (!active) return;
          var card = root.querySelector('.celebrate-card');
          if (card) {
            card.classList.add('celebrate-shake');
            setTimeout(function () { if (card) card.classList.remove('celebrate-shake'); }, 520);
          }
        }, 600));
      }
    }
    active.timers.push(setTimeout(dismiss, calm ? 4200 : epic ? 5800 : 3600));

    active.onKey = function (e) { if (e && e.key === 'Escape') dismiss(); };
    if (document.addEventListener) document.addEventListener('keydown', active.onKey);
    root.addEventListener('click', dismiss);
    return true;
  }

  /* Arena champion moment — bigger show + sticker + shine. */
  function victory(xp, opts) {
    opts = opts || {};
    opts.epic = true;
    if (!opts.title) opts.title = 'Arena Champion!';
    return trophy(xp, opts);
  }

  /* Lighter variant for round wins inside an Arena match (no confetti storm
     mid-match — a quick banner is enough to keep the game moving). */
  function banner(text, tone) {
    if (typeof document === 'undefined') return;
    var b = document.createElement('div');
    b.className = 'celebrate-banner' + (tone ? ' celebrate-banner-' + tone : '');
    b.setAttribute('role', 'status');
    b.textContent = text;
    document.body.appendChild(b);
    setTimeout(function () { b.classList.add('celebrate-banner-in'); }, 20);
    setTimeout(function () {
      b.classList.remove('celebrate-banner-in');
      setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 350);
    }, 2400);
  }

  /* v5.8 — one-shot confetti pop for Arena ROUND wins: a single radial
     burst + a short gold drizzle from the top, ~1.6 s total. Deliberately
     much smaller than the match-win trophy show so the game keeps moving. */
  function burst() {
    if (typeof document === 'undefined' || reducedMotion()) return;
    var w = window.innerWidth, h = window.innerHeight;
    var canvas = document.createElement('canvas');
    canvas.className = 'celebrate-canvas celebrate-canvas-pop';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = w; canvas.height = h;
    document.body.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    var pieces = makeBurst(w / 2, Math.max(120, h * 0.3), epicBurstCount());
    var drizzle = makeRainCount();
    for (var d = 0; d < drizzle; d++) pieces.push(makeRain(w, h));
    var frame = 0, raf = 0;
    (function tick() {
      frame++;
      ctx.clearRect(0, 0, w, h);
      var alive = 0;
      for (var i = 0; i < pieces.length; i++) {
        var p = pieces[i];
        if (p.dead) continue;
        p.life++;
        p.vy += p.burst ? 0.16 : 0.2;
        p.vx *= p.burst ? 0.972 : 0.995;
        p.vy *= p.burst ? 0.972 : 1;
        if (p.life > (p.burst ? 80 : 150)) p.dead = true;
        if (p.dead) continue;
        alive++;
        p.x += p.vx + (p.burst ? 0 : Math.sin((p.life + p.phase * 10) / 6.2) * 0.5);
        p.y += p.vy;
        p.rot += p.vr;
        p.alpha = p.life > 58 ? Math.max(0, 1 - (p.life - 58) / 38) : 1;
        drawPiece(ctx, p);
      }
      if (alive && frame < 240) raf = requestAnimationFrame(tick);
      else setTimeout(function () { if (canvas.parentNode) canvas.parentNode.removeChild(canvas); }, 60);
    })();
  }
  function epicBurstCount() {
    return typeof window !== 'undefined' && window.innerWidth < 560 ? 42 : 64;
  }
  function makeRainCount() {
    return typeof window !== 'undefined' && window.innerWidth < 560 ? 14 : 26;
  }

  N.celebrate = { trophy: trophy, victory: victory, banner: banner, burst: burst, dismiss: dismiss };
})(window.NERDLYY = window.NERDLYY || {});
