/* Nerdlyy — Centripetal Force Lab: choose what supplies mv²/r — string tension,
   tyre friction on a flat curve, or gravity-assisted tension in a vertical circle.
   Live force meter, break-the-string speed, skid detection, v_min warning. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.centripetalForce, K = N.labkit;
  var LAB = 'centripetal-force';

  var S = {
    scenario: 'string',                 /* string | car | vertical */
    params: { m: 2, v: 5, r: 0.5, mu: 0.8, fMax: 200 },
    theta: 0,                           /* visual angle for the animation */
    t: 0,
    running: false,
    broken: false,                      /* string snapped / car skidding */
    free: null,                         /* straight-line (tangent) motion after break */
    brokenAt: null
  };
  var G = {}, loop;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'run', 'pause', 'reset', 'scenario',
     'grp-string', 'grp-car', 'grp-shared',
     'm-fc', 'm-omega', 'm-period', 'm-x1', 'm-x2', 'm-x3', 'm-status',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('m', function (v) { S.params.m = v; onChange(); }, function (v) { return U.fmt(v, 1) + ' kg'; });
    K.bindSlider('v', function (v) { S.params.v = v; onChange(); }, function (v) { return U.fmt(v, 1) + ' m/s'; });
    K.bindSlider('r', function (v) { S.params.r = v; onChange(); }, function (v) { return U.fmt(v, 2) + ' m'; });
    K.bindSlider('mu', function (v) { S.params.mu = v; onChange(); }, function (v) { return U.fmt(v, 2); });
    K.bindSlider('fmax', function (v) { S.params.fMax = v; onChange(); }, function (v) { return U.fmt(v, 0) + ' N'; });

    if (G['scenario']) G['scenario'].addEventListener('change', function () {
      S.scenario = G['scenario'].value;
      updateScenarioUI();
      resetSim();
      draw();
    });

    loop = K.makeLoop({
      subDt: 1 / 120,
      step: function (dt) {
        S.t += dt;
        if (S.broken && S.free) {           /* tangent flight after snap/skid */
          S.free.x += S.free.vx * dt;
          S.free.y += S.free.vy * dt;
          S.t += 0;                          /* flight time in visual seconds */
          if (S.t - S.brokenAt > 2.2) return false;
          return true;
        }
        /* cosmetic rotation rate: real ω slowed for visibility */
        var wReal = S.params.v / S.params.r;
        var wVis = U.clamp(wReal * 0.22, 0.18, 2.2);
        S.theta += wVis * dt;
        checkBreak();
        return true;
      },
      draw: draw,
      onDone: function () {
        S.running = false; setBtns('done');
        if (G['sim-badge']) G['sim-badge'].textContent = statusText();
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
        var p = S.params;
        return {
          actual: P.fCentripetal(p.m, p.v, p.r), unit: 'N', digits: 1,
          note: 'F_c = mv²/r = ' + U.fmt(p.m, 1) + ' × ' + U.fmt(p.v, 1) + '² / ' + U.fmt(p.r, 2) + '. This is the net inward force the circle demands — supplied by tension, friction or gravity+normal.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Centripetal force — check your understanding',
        questions: [
          {
            q: 'A 2.0 kg ball on a 0.50 m string moves at 5.0 m/s in a horizontal circle. The string tension is:',
            options: ['20 N', '50 N', '100 N', '196 N'],
            answer: 2,
            explain: 'T = mv²/r = 2.0 × 25 / 0.50 = 100 N — the default setting of this lab. On a horizontal circle, tension supplies the whole inward demand.'
          },
          {
            q: 'Dry asphalt offers μ = 0.80. The fastest any car can round a flat 25 m bend is about:',
            options: ['11 m/s', '14 m/s', '20 m/s', 'depends on the car’s mass'],
            answer: 1,
            explain: 'v_max = √(μgr) = √(0.80 × 9.8 × 25) = √196 = 14 m/s. The mass cancels: friction available (μmg) and force required (mv²/r) scale together.'
          },
          {
            q: 'At the top of a vertical circle, the minimum speed that keeps the motion circular is:',
            options: ['√(gr)', '√(2gr)', '2√(gr)', '√(gr/2)'],
            answer: 0,
            explain: 'With the string at its slack limit (T = 0), gravity alone must supply mv²/r, so v_min = √(gr). Slower, and the object leaves the circle as a projectile.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); });
    updateScenarioUI();
    draw();
  });

  function onChange() {
    if (S.broken) resetSim();      /* re-arm the string/tyres when settings change */
    draw();
  }

  function updateScenarioUI() {
    if (G['grp-string']) G['grp-string'].style.display = S.scenario === 'string' ? '' : 'none';
    if (G['grp-car']) G['grp-car'].style.display = S.scenario === 'car' ? '' : 'none';
  }

  function resetSim() {
    loop.stop(); S.running = false;
    S.theta = 0; S.t = 0; S.broken = false; S.free = null; S.brokenAt = null;
  }

  function checkBreak() {
    if (S.broken) return;
    var p = S.params;
    var demand = P.fCentripetal(p.m, p.v, p.r);
    if (S.scenario === 'string' && demand > p.fMax) {
      S.broken = true; S.brokenAt = S.t;
      S.free = { x: 0, y: 0, vx: -Math.sin(S.theta), vy: Math.cos(S.theta) };  /* unit tangent (visual space) */
      U.toast('String snapped! Tension demand ' + U.fmt(demand, 0) + ' N > strength ' + U.fmt(p.fMax, 0) + ' N. The ball leaves along the tangent.', 'warn');
    } else if (S.scenario === 'car' && p.v > P.vMaxFlat(p.mu, p.r)) {
      S.broken = true; S.brokenAt = S.t;
      S.free = { x: 0, y: 0, vx: -Math.sin(S.theta), vy: Math.cos(S.theta) };
      U.toast('Skidding! ' + U.fmt(p.v, 1) + ' m/s exceeds v_max = √(μgr) = ' + U.fmt(P.vMaxFlat(p.mu, p.r), 1) + ' m/s.', 'warn');
    }
  }

  function statusText() {
    var p = S.params;
    if (S.broken) {
      if (S.scenario === 'car') return 'Skidding — friction limit exceeded';
      return 'String snapped — ball flying along the tangent';
    }
    if (S.scenario === 'string') {
      var vB = P.breakSpeed(p.fMax, p.m, p.r);
      return 'v = ' + U.fmt(p.v, 1) + ' of break speed ' + U.fmt(vB, 1) + ' m/s';
    }
    if (S.scenario === 'car') {
      return p.v > P.vMaxFlat(p.mu, p.r) ? 'Beyond v_max — skid!' : 'Within friction limit';
    }
    return p.v < P.vMinTop(p.r) ? 'Below v_min — string goes slack at the top' : 'Taut all the way round';
  }

  function draw() {
    var p = S.params;
    var demand = P.fCentripetal(p.m, p.v, p.r);
    var wReal = p.v / p.r;

    if (G['m-fc']) {
      G['m-fc'].innerHTML = U.fmt(demand, 1) + ' <span class="unit">N</span>';
      G['m-omega'].innerHTML = U.fmt(wReal, 2) + ' <span class="unit">rad/s</span>';
      G['m-period'].innerHTML = U.fmt(2 * Math.PI * p.r / p.v, 2) + ' <span class="unit">s</span>';
      G['m-status'].textContent = statusText();
      var x1 = '', x2 = '', x3 = '';
      if (S.scenario === 'string') {
        x1 = 'String strength: <strong>' + U.fmt(p.fMax, 0) + ' N</strong>';
        x2 = 'Break speed v = √(F·r/m) = <strong>' + U.fmt(P.breakSpeed(p.fMax, p.m, p.r), 2) + ' m/s</strong>';
        x3 = 'Tension now: <strong>' + U.fmt(demand, 1) + ' N</strong>';
      } else if (S.scenario === 'car') {
        var vmax = P.vMaxFlat(p.mu, p.r);
        x1 = 'Friction available μmg = <strong>' + U.fmt(p.mu * p.m * P.G, 0) + ' N</strong>';
        x2 = 'v_max = √(μgr) = <strong>' + U.fmt(vmax, 2) + ' m/s</strong>';
        x3 = 'μ required at this speed: <strong>' + U.fmt(P.muRequired(p.v, p.r), 2) + '</strong>';
      } else {
        x1 = 'v_min at top = √(gr) = <strong>' + U.fmt(P.vMinTop(p.r), 2) + ' m/s</strong>';
        x2 = 'Tension at top: <strong>' + U.fmt(Math.max(0, P.tensionTop(p.m, p.v, p.r)), 1) + ' N</strong>';
        x3 = 'Tension at bottom: <strong>' + U.fmt(P.tensionBottom(p.m, p.v, p.r), 1) + ' N</strong>';
      }
      G['m-x1'].innerHTML = x1; G['m-x2'].innerHTML = x2; G['m-x3'].innerHTML = x3;
    }

    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var cx = W / 2, cy = H / 2;
    var R = Math.min(W, H) * 0.34;

    if (S.scenario === 'vertical') {
      drawVertical(ctx, W, H, cx, cy, R, demand);
    } else {
      drawTop(ctx, W, H, cx, cy, R, demand);
    }

    if (G['sim-badge']) G['sim-badge'].textContent = S.running ? statusText() : (S.broken ? statusText() : 'Paused · press Run');
  }

  /* horizontal-circle scenarios: string (tension) or car (friction), top view */
  function drawTop(ctx, W, H, cx, cy, R, demand) {
    var p = S.params;
    var isCar = S.scenario === 'car';

    /* path */
    ctx.strokeStyle = isCar ? '#9FB0C8' : '#C3CDDD';
    ctx.lineWidth = isCar ? 26 : 2;
    if (isCar) { ctx.fillStyle = '#EDF3FC'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill(); }
    ctx.setLineDash(isCar ? [] : []);
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    if (isCar) {
      ctx.strokeStyle = '#4A5A75'; ctx.lineWidth = 1.6; ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }

    /* centre */
    if (!isCar) {
      ctx.fillStyle = '#172747';
      ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3E4F6D'; ctx.font = '10.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('hand', cx, cy + 20);
    } else {
      ctx.fillStyle = '#4A5A75';
      ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3E4F6D'; ctx.font = '10.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('centre of curve', cx, cy + 16);
    }

    /* object position (on circle, or flying off after break) */
    var bx, by;
    if (S.broken && S.free) {
      var d = Math.min((S.t - S.brokenAt) / 2.2, 1) * R * 1.9;
      bx = cx + R * Math.cos(S.theta) + S.free.vx * d;
      by = cy + R * Math.sin(S.theta) + S.free.vy * d;
      /* dashed tangent showing where it left */
      ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(cx + R * Math.cos(S.theta), cy + R * Math.sin(S.theta));
      ctx.lineTo(cx + R * Math.cos(S.theta) + S.free.vx * R * 1.9, cy + R * Math.sin(S.theta) + S.free.vy * R * 1.9);
      ctx.stroke(); ctx.setLineDash([]);
    } else {
      bx = cx + R * Math.cos(S.theta);
      by = cy + R * Math.sin(S.theta);
    }

    /* string to the object */
    if (!isCar && !S.broken) {
      ctx.strokeStyle = '#3E4F6D'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(bx, by); ctx.stroke();
    }

    /* the object: ball or car */
    if (isCar) {
      var ang = Math.atan2(by - cy, bx - cx) + Math.PI / 2;
      ctx.save(); ctx.translate(bx, by); ctx.rotate(ang);
      ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2;
      roundRect(ctx, -13, -8, 26, 16, 4); ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#3E4F6D'; ctx.font = '10.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('car (top view)', bx, by - 16);
    } else {
      var bobR = 7 + 5 * Math.cbrt(p.m / 5);
      ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(bx, by, bobR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    /* inward force arrow: tension or friction */
    if (!S.broken) {
      var ux = (cx - bx) / Math.hypot(cx - bx, cy - by) || 0;
      var uy = (cy - by) / Math.hypot(cx - bx, cy - by) || 0;
      var fScale = 0.75;
      var label = isCar ? 'friction f = ' + U.fmt(Math.min(demand, p.mu * p.m * P.G), 0) + ' N' : 'tension T = ' + U.fmt(demand, 0) + ' N';
      arrow(ctx, bx, by, ux * demand * fScale, uy * demand * fScale, '#FF6B50', label);
    } else {
      ctx.fillStyle = '#B3402F'; ctx.font = '600 12px Segoe UI, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(isCar ? 'skidding straight!' : 'string snapped!', bx, by - 18);
    }

    /* radius label */
    if (!S.broken) {
      ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(bx, by); ctx.stroke();
    }

    ctx.font = '11.5px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillStyle = '#FF6B50';
    ctx.fillText(isCar ? 'inward force: tyre friction' : 'inward force: string tension', 14, 22);
    ctx.fillStyle = '#3E4F6D'; ctx.font = '10.5px ui-monospace, monospace';
    ctx.fillText('animation slowed for visibility · readouts exact', 14, H - 14);
  }

  /* vertical circle, front view */
  function drawVertical(ctx, W, H, cx, cy, R, demand) {
    var p = S.params;
    ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);

    ctx.fillStyle = '#172747';
    ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3E4F6D'; ctx.font = '10.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('hand', cx, cy + 20);

    /* φ measured from the top; ball position */
    var phi = S.theta;                                    /* visual angle from top */
    var bx = cx + R * Math.sin(phi);
    var by = cy - R * Math.cos(phi);

    ctx.strokeStyle = '#3E4F6D'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(bx, by); ctx.stroke();

    var bobR = 7 + 5 * Math.cbrt(p.m / 5);
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(bx, by, bobR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    /* labels for top/bottom */
    ctx.fillStyle = '#4A5A75'; ctx.font = '10.5px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText('top', cx, cy - R - 8);
    ctx.fillText('bottom', cx, cy + R + 16);

    /* weight arrow (always down) */
    var mg = p.m * P.G;
    arrow(ctx, bx, by, 0, mg * 0.8, '#172747', 'mg = ' + U.fmt(mg, 0) + ' N');

    /* tension arrow along the string, toward centre: T = mv²/r − mg cos φ */
    var Tnow = P.tensionAt(p.m, p.v, p.r, phi);
    var ux = (cx - bx) / R, uy = (cy - by) / R;
    if (Tnow >= 0) {
      arrow(ctx, bx, by, ux * Tnow * 0.75, uy * Tnow * 0.75, '#FF6B50', 'T = ' + U.fmt(Tnow, 0) + ' N');
    } else {
      ctx.fillStyle = '#B3402F'; ctx.font = '600 12px Segoe UI, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('slack here!', bx + 20, by);
    }

    ctx.font = '11.5px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillStyle = '#FF6B50'; ctx.fillText('tension (toward centre)', 14, 22);
    ctx.fillStyle = '#172747'; ctx.fillText('weight mg (down)', 14, 40);
    ctx.fillStyle = '#3E4F6D'; ctx.font = '10.5px ui-monospace, monospace';
    ctx.fillText('idealized: speed kept constant round the loop · animation slowed', 14, H - 14);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function arrow(ctx, x, y, dx, dy, color, label) {
    var len = Math.hypot(dx, dy);
    if (len < 2) return;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke();
    var ang = Math.atan2(dy, dx);
    ctx.beginPath();
    ctx.moveTo(x + dx, y + dy);
    ctx.lineTo(x + dx - 9 * Math.cos(ang - 0.42), y + dy - 9 * Math.sin(ang - 0.42));
    ctx.lineTo(x + dx - 9 * Math.cos(ang + 0.42), y + dy - 9 * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fill();
    if (label) {
      ctx.font = '10.5px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + dx + Math.cos(ang) * 14, y + dy + Math.sin(ang) * 14 + 3);
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
