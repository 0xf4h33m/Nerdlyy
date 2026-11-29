/* Nerdlyy — Orbital Motion Lab: Newtonian satellite with numerical
   integration of F = GMm/r². Launch at any altitude and speed; find the
   circular speed, trace ellipses, measure the period, chase geostationary. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.orbitalMotion, K = N.labkit;
  var LAB = 'orbital-motion';
  var GM = P.GM_EARTH, RE = P.R_EARTH;
  var DT_PHYS = 0.5;                 /* s of simulated time per physics step */
  var ESCAPE_R = 1.5e8;              /* stop drawing beyond this (m) */

  var S = {
    params: { altKm: 400, vLaunch: 7670, tscale: 1500 },
    sat: null,
    t: 0,                            /* simulated seconds since launch */
    acc: 0,                          /* leftover simulated time within a frame */
    trail: [],
    laps: 0,
    angleAccum: 0,
    lastAngle: 0,
    maxR: 0, minR: Infinity,
    outcome: 'ready',                /* ready | orbiting | crashed | escaped */
    running: false,
    geoToast: false,
    scale: null
  };
  /* loop starts as a no-op stub: labkit.bindSlider invokes its callback once at
     bind time, and slider handlers here call resetSim() → loop.stop() before the
     real loop exists. Replaced by K.makeLoop(...) during DOMContentLoaded. */
  var IDLE_LOOP = { start: function () {}, stop: function () {}, isRunning: function () { return false; }, drawOnce: function () {} };
  var G = {}, loop = IDLE_LOOP;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'run', 'pause', 'reset',
     'm-alt', 'm-speed', 'm-g', 'm-vcirc', 'm-ecc', 'm-tper', 'm-tmeas', 'm-status', 'm-geo',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('alt', function (v) { S.params.altKm = v; resetSim(); draw(); }, function (v) { return U.fmt(v, 0) + ' km'; });
    K.bindSlider('speed', function (v) { S.params.vLaunch = v; resetSim(); draw(); }, function (v) { return U.fmt(v, 0) + ' m/s'; });
    K.bindSlider('tscale', function (v) { S.params.tscale = v; draw(); }, function (v) { return U.fmt(v, 0) + '× real time'; });

    loop = K.makeLoop({
      subDt: 1 / 120,
      step: function (dt) {
        S.acc += dt * S.params.tscale;
        var guard = 0;
        while (S.acc >= DT_PHYS && guard < 4000) {
          S.acc -= DT_PHYS;
          advance(DT_PHYS);
          guard++;
        }
        return S.outcome !== 'crashed' && S.outcome !== 'escaped';
      },
      draw: draw,
      onDone: function () {
        S.running = false; setBtns('done');
        draw();
      }
    });

    var btnRef;
    var btns = K.runButtons({
      onRun: function () { S.running = true; loop.start(); setBtns('running'); },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else { S.running = true; loop.start(); }
        setBtns(S.running ? 'running' : 'paused'); draw();
      },
      onReset: function () { resetSim(); setBtns('idle'); draw(); }
    });
    function setBtns(st) { btnRef.set(st); }
    btnRef = btns;
    btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var r = RE + S.params.altKm * 1000;
        return {
          actual: P.vCirc(GM, r), unit: 'm/s', digits: 0,
          note: 'v = √(GM/r) with r = R_Earth + ' + U.fmt(S.params.altKm, 0) + ' km = ' + U.sci(r, 3) + ' m. Set the altitude slider to 400 km to get the ISS-speed answer ≈ 7673 m/s.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Satellite motion — check your understanding',
        questions: [
          {
            q: 'Compared with a low orbit like the ISS, a satellite in a much higher circular orbit moves:',
            options: ['faster — it has further to fall', 'slower — v = √(GM/r) falls with r', 'at the same speed', 'faster only if it is heavier'],
            answer: 1,
            explain: 'Gravity weakens with r, and setting GMm/r² = mv²/r leaves v = √(GM/r). The ISS races at 7.7 km/s; geostationary craft manage only 3.1 km/s.'
          },
          {
            q: 'A satellite is launched slightly faster than the circular-orbit speed at that altitude. Its path becomes:',
            options: ['a larger circle', 'an ellipse with the launch point as its lowest point', 'a spiral that slowly rises', 'a parabola escaping Earth'],
            answer: 1,
            explain: 'Between circular and escape speed, the orbit is an ellipse — the launch point becomes perigee and the far side rises to apogee, exactly as Kepler’s first law demands. Try it with the speed slider.'
          },
          {
            q: 'For a geostationary satellite, the orbital radius must be about:',
            options: ['400 km above the surface', '4.22 × 10⁷ m from Earth’s centre', '3.84 × 10⁸ m (the Moon’s distance)', 'any radius, if the speed is right'],
            answer: 1,
            explain: 'Matching Earth’s rotation (T = 86 164 s sidereal) through T² = 4π²r³/GM gives r ≈ 42 164 km from the centre — about 35 800 km of altitude, the only hovering spot.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); });
    resetSim();
    draw();
  });

  function resetSim() {
    loop.stop(); S.running = false;
    var r0 = RE + S.params.altKm * 1000;
    S.sat = { x: r0, y: 0, vx: 0, vy: S.params.vLaunch };
    S.t = 0; S.acc = 0;
    S.trail = [];
    S.laps = 0; S.angleAccum = 0; S.lastAngle = 0;
    S.maxR = r0; S.minR = r0;
    S.outcome = 'ready';
    S.geoToast = false;
    S.scale = null;
  }

  function advance(dt) {
    var s = S.sat;
    if (!s) return;
    S.sat = P.step(GM, s, dt);
    S.t += dt;
    var s2 = S.sat;
    var r = Math.hypot(s2.x, s2.y);
    if (r > S.maxR) S.maxR = r;
    if (r < S.minR) S.minR = r;

    /* period measurement: net swept angle */
    var ang = Math.atan2(s2.y, s2.x);
    var d = ang - S.lastAngle;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    S.lastAngle = ang;
    S.angleAccum += d;
    if (Math.abs(S.angleAccum) >= 2 * Math.PI) {
      S.laps++;
      S.angleAccum -= Math.sign(S.angleAccum) * 2 * Math.PI;
    }

    /* trail (decimated) */
    if (!S.trail.length || Math.hypot(s2.x - S.trail[S.trail.length - 1].x, s2.y - S.trail[S.trail.length - 1].y) > S.maxR * 0.004) {
      S.trail.push({ x: s2.x, y: s2.y });
      if (S.trail.length > 1400) S.trail.shift();
    }

    /* outcomes */
    if (S.outcome !== 'crashed' && r <= RE) {
      S.outcome = 'crashed';
      U.toast('Impact! The orbit dipped to Earth’s surface. More speed (or a higher perigee) is needed.', 'warn');
    } else if (r > ESCAPE_R) {
      S.outcome = 'escaped';
    } else if (S.outcome === 'ready' || S.outcome === 'orbiting') {
      S.outcome = 'orbiting';
    }

    /* geostationary challenge */
    if (!S.geoToast && S.laps >= 1 && S.sat) {
      var e = P.eccentricity(GM, S.sat);
      var Tm = S.t / S.laps;
      if (Math.abs(Tm - P.SIDEREAL_DAY) < 900 && isFinite(e) && e < 0.02) {
        S.geoToast = true;
        U.toast('Geostationary orbit achieved! T = ' + U.fmt(Tm, 0) + ' s, hovering over one equatorial point.', 'ok');
      }
    }
  }

  function draw() {
    var p = S.params;
    var r0 = RE + p.altKm * 1000;
    var vc = P.vCirc(GM, r0);
    var s = S.sat || { x: r0, y: 0, vx: 0, vy: p.vLaunch };
    var r = Math.hypot(s.x, s.y);
    var v = Math.hypot(s.vx, s.vy);
    var e = P.eccentricity(GM, s);
    var Tper = P.periodFromState(GM, s);
    var Tmeas = S.laps > 0 ? S.t / S.laps : null;

    if (G['m-alt']) {
      G['m-alt'].innerHTML = U.fmt((r - RE) / 1000, 0) + ' <span class="unit">km</span>';
      G['m-speed'].innerHTML = U.fmt(v, 0) + ' <span class="unit">m/s</span>';
      G['m-g'].innerHTML = U.fmt(P.gravityAt(GM, r), 2) + ' <span class="unit">m/s²</span>';
      G['m-vcirc'].innerHTML = U.fmt(vc, 0) + ' <span class="unit">m/s</span>';
      G['m-ecc'].innerHTML = (isFinite(e) ? U.fmt(e, 3) : '—') + (isFinite(e) ? '' : ' <span class="unit">(unbound)</span>');
      G['m-tper'].innerHTML = isFinite(Tper) ? fmtTime(Tper) : '∞';
      G['m-tmeas'].innerHTML = Tmeas ? fmtTime(Tmeas) + ' <span class="unit">(' + S.laps + ' lap' + (S.laps > 1 ? 's' : '') + ')</span>' : '—';
      G['m-status'].textContent = statusText();
      if (G['m-geo']) {
        var geoOk = Tmeas && Math.abs(Tmeas - P.SIDEREAL_DAY) < 900 && isFinite(e) && e < 0.02;
        G['m-geo'].innerHTML = geoOk
          ? '<span class="badge badge-ok"><span class="dot"></span>Geostationary — hovering over one point</span>'
          : 'Target: T = ' + U.fmt(P.SIDEREAL_DAY, 0) + ' s ≈ 23.93 h, near-circular';
      }
    }

    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var cx = W / 2, cy = H / 2;

    /* auto scale: fit the whole orbit so far */
    var viewR = Math.max(S.maxR * 1.12, r0 * 1.35);
    var target = Math.min(W, H) * 0.44 / viewR;
    if (S.scale == null) S.scale = target;
    else S.scale += (target - S.scale) * 0.08;
    var sc = S.scale;

    function X(wx) { return cx + wx * sc; }
    function Y(wy) { return cy - wy * sc; }      /* canvas y down */

    /* reference circle: the circular orbit this altitude would give */
    ctx.strokeStyle = 'rgba(141, 181, 244, .55)'; ctx.lineWidth = 1.2; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.arc(cx, cy, r0 * sc, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    /* Earth */
    var g = ctx.createRadialGradient(cx - RE * sc * 0.35, cy - RE * sc * 0.35, RE * sc * 0.2, cx, cy, RE * sc);
    g.addColorStop(0, '#3D5A8A'); g.addColorStop(1, '#172747');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, Math.max(RE * sc, 3), 0, Math.PI * 2); ctx.fill();
    if (RE * sc > 14) {
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '600 11px Segoe UI, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Earth', cx, cy + 4);
    }

    /* trail */
    if (S.trail.length > 1) {
      ctx.strokeStyle = 'rgba(255, 107, 80, .65)'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(X(S.trail[0].x), Y(S.trail[0].y));
      for (var i = 1; i < S.trail.length; i++) ctx.lineTo(X(S.trail[i].x), Y(S.trail[i].y));
      ctx.stroke();
    }

    /* satellite + velocity arrow */
    var sx = X(s.x), sy = Y(s.y);
    var vScale = 1 / 60;
    var vxpx = s.vx * vScale, vypx = -s.vy * vScale;
    arrow(ctx, sx, sy, vxpx, vypx, '#1E9E7B', 'v = ' + U.fmt(v, 0) + ' m/s');
    ctx.fillStyle = '#FF6B50'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(sx, sy, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#B3402F'; ctx.font = '10.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('satellite', sx, sy - 12);

    /* launch point tick */
    ctx.fillStyle = '#3E4F6D';
    ctx.beginPath(); ctx.arc(X(r0), Y(0), 3, 0, Math.PI * 2); ctx.fill();

    /* scale legend */
    ctx.fillStyle = '#3E4F6D'; ctx.font = '10.5px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('view radius: ' + U.fmt(viewR / 1000, 0) + ' km · time ×' + U.fmt(p.tscale, 0), 14, H - 14);
    ctx.fillText('dashed blue: circular orbit at launch altitude (v = ' + U.fmt(vc, 0) + ' m/s)', 14, 22);

    if (G['sim-badge']) G['sim-badge'].textContent = statusText();
  }

  function statusText() {
    if (S.outcome === 'crashed') return 'Crashed into Earth';
    if (S.outcome === 'escaped') return 'Escaped Earth (unbound orbit)';
    if (S.outcome === 'ready') return 'Ready to launch · press Run';
    var s = S.sat;
    var e = P.eccentricity(GM, s);
    if (isFinite(e) && e < 0.02) return 'Near-circular orbit';
    if (isFinite(e)) return 'Elliptical orbit · e = ' + U.fmt(e, 3);
    return 'Unbound trajectory (escape speed exceeded)';
  }

  function fmtTime(T) {
    if (T >= 3600) return U.fmt(T / 3600, 2) + ' <span class="unit">h</span>';
    return U.fmt(T, 0) + ' <span class="unit">s</span>';
  }

  function arrow(ctx, x, y, dx, dy, color, label) {
    var len = Math.hypot(dx, dy);
    if (len < 2) return;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke();
    var ang = Math.atan2(dy, dx);
    ctx.beginPath();
    ctx.moveTo(x + dx, y + dy);
    ctx.lineTo(x + dx - 8 * Math.cos(ang - 0.42), y + dy - 8 * Math.sin(ang - 0.42));
    ctx.lineTo(x + dx - 8 * Math.cos(ang + 0.42), y + dy - 8 * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fill();
    if (label) {
      ctx.font = '10.5px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + dx + Math.cos(ang) * 12, y + dy + Math.sin(ang) * 12 + 3);
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
