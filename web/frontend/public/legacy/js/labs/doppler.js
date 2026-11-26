/* Nerdlyy — Doppler Effect Lab: moving source emitting circular wavefronts
   (compression ahead, stretching behind), stationary/moving observer toggle,
   apparent-frequency meter f' = f v/(v -/+ vs) with a live formula breakdown,
   and a clearly labelled shock (Mach) cone when vs > v. */
(function (N) {
  'use strict';
  var U = N.utils, D = N.physics.doppler, K = N.labkit;
  var LAB = 'doppler';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var V = 340;             // m/s speed of sound (model air)
  var WORLD_W = 160;       // m of scene width
  var SPEED = 0.5;         // sim seconds per real second (slow-motion x2)
  var EMIT_INT = 0.04;     // s of sim time between drawn wavefronts
  var X_SRC0 = 24;         // m, source start (moving-source scenario)
  var X_SRC_STILL = 80;    // m, stationary source (moving-observer scenario)
  var X_OBS0 = 16;         // m, observer start (moving-observer scenario)

  var S = {
    scenario: 'source', f: 400, vs: 20, vo: 20, obsPos: 'ahead',
    t: 0, running: false, fronts: [], nextEmit: 0
  };
  var G = {}, loop;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'scenario', 'obs-pos', 'vs-field', 'vo-field', 'run', 'pause', 'reset',
     'm-fp', 'm-f', 'm-la', 'm-lb', 'm-mach', 'm-mach-kv', 'formula-line',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (G['scenario']) G['scenario'].addEventListener('change', function () {
      S.scenario = G['scenario'].value; resetMotion(); update();
    });
    if (G['obs-pos']) G['obs-pos'].addEventListener('change', function () {
      S.obsPos = G['obs-pos'].value; resetMotion(); update();
    });
    K.bindSlider('f', function (v) { S.f = v; update(); }, function (v) { return U.fmt(v, 0) + ' Hz'; });
    K.bindSlider('vs', function (v) { S.vs = v; update(); }, function (v) { return U.fmt(v, 0) + ' m/s'; });
    K.bindSlider('vo', function (v) { S.vo = v; update(); }, function (v) { return U.fmt(v, 0) + ' m/s'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        S.t += dt;
        var ts = S.t * SPEED;
        while (S.nextEmit <= ts) {
          S.fronts.push({ x: sourceX(S.nextEmit), t: S.nextEmit });
          S.nextEmit += EMIT_INT;
          if (S.fronts.length > 160) S.fronts.shift();
        }
        // drop wavefronts that have left the scene
        S.fronts = S.fronts.filter(function (fr) {
          return V * (ts - fr.t) < 260;
        });
        return true;
      },
      draw: draw
    });

    var btns = K.runButtons({
      onRun: function () { S.running = true; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else { S.running = true; loop.start(); }
        btns.set(S.running ? 'running' : 'paused'); draw();
      },
      onReset: function () {
        loop.stop(); S.running = false; resetMotion();
        btns.set('idle'); update();
      }
    });

    if (!REDUCED) { S.running = true; loop.start(); btns.set('running'); }

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var fp = D.sourceFrequency(S.f, V, S.vs, true);
        return {
          actual: fp, unit: 'Hz', digits: 1,
          note: 'Approaching source: f′ = f·v/(v − v_s) = ' + U.fmt(S.f, 0) + ' × ' + V + '/(' + V + ' − ' +
            U.fmt(S.vs, 0) + ') = ' + U.fmt(S.f, 0) + ' × ' + V + '/' + U.fmt(V - S.vs, 0) +
            (S.vs >= V ? ' — supersonic, no steady frequency exists!' : ' = ' + U.fmt(fp, 1) + ' Hz.') +
            ' (With the defaults: 400 × 340/320 = 425 Hz.)'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Doppler effect — check your understanding',
        questions: [
          {
            q: 'A 400 Hz siren approaches you at 20 m/s (v = 340 m/s). You hear',
            options: ['400 Hz — motion of the source cannot change the frequency', '425 Hz', '377.8 Hz', '423.5 Hz'],
            answer: 1,
            explain: 'f′ = f v/(v − v_s) = 400 × 340/320 = 425 Hz. The source chases its forward wavefronts, shortening the wavelength to (340 − 20)/400 = 0.8 m, so more of them reach you each second.'
          },
          {
            q: 'Same 20 m/s, but now YOU run toward the stationary 400 Hz source. Now you hear',
            options: ['425 Hz, exactly as before', '423.5 Hz', '400 Hz', '376.5 Hz'],
            answer: 1,
            explain: 'f′ = f(v + v_o)/v = 400 × 360/340 = 423.5 Hz. Moving observer changes how fast you sweep through wavefronts, not the wavelength itself — a subtly different (smaller) shift than a moving source at the same speed.'
          },
          {
            q: 'A source moving faster than sound (v_s > v) produces',
            options: ['an infinitely high frequency everywhere', 'wavefronts that overtake each other and cancel', 'a shock cone with half-angle μ where sin μ = v/v_s', 'no sound at all'],
            answer: 2,
            explain: 'The source outruns its wavefronts, which pile up along a cone trailing behind it — the sonic boom. As v_s grows, sin μ = v/v_s shrinks and the cone narrows: μ = 30° at twice the speed of sound.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); });
    window.addEventListener('resize', draw);
    update();
  });

  function resetMotion() {
    S.t = 0; S.fronts = []; S.nextEmit = 0;
  }

  function sourceX(ts) {
    if (S.scenario === 'observer') return X_SRC_STILL;
    var span = WORLD_W - 6 - X_SRC0;
    return X_SRC0 + ((S.vs * ts) % span + span) % span;
  }
  function observerX(ts) {
    if (S.scenario === 'source') return S.obsPos === 'ahead' ? 132 : 8;
    var span = WORLD_W - 6 - X_OBS0;
    return X_OBS0 + ((S.vo * ts) % span + span) % span;
  }

  function geometry() {
    var ts = S.t * SPEED;
    var sx = sourceX(ts), ox = observerX(ts);
    var approaching;
    if (S.scenario === 'source') {
      approaching = (ox - sx) * S.vs > 0;   // source heading toward observer
    } else {
      approaching = (sx - ox) * S.vo > 0;   // observer heading toward source
    }
    return { ts: ts, sx: sx, ox: ox, approaching: approaching };
  }

  function update() {
    // control visibility
    var srcMode = S.scenario === 'source';
    if (G['vs-field']) G['vs-field'].style.display = srcMode ? '' : 'none';
    if (G['vo-field']) G['vo-field'].style.display = srcMode ? 'none' : '';
    if (G['obs-pos'] && G['obs-pos'].parentNode) G['obs-pos'].parentNode.style.display = srcMode ? '' : 'none';
    refreshMeter();
    draw();
  }

  /* text readouts only (no canvas work) — safe to call every frame */
  function refreshMeter() {
    var srcMode = S.scenario === 'source';
    var geo = geometry();
    var fp, supersonic = false;
    if (srcMode) {
      supersonic = geo.approaching && S.vs >= V;
      fp = D.sourceFrequency(S.f, V, S.vs, geo.approaching);
    } else {
      fp = D.observerFrequency(S.f, V, S.vo, geo.approaching);
    }
    if (G['m-fp']) {
      G['m-f'].innerHTML = U.fmt(S.f, 0) + ' <span class="unit">Hz</span>';
      G['m-fp'].innerHTML = supersonic ? 'shock wave' :
        (isFinite(fp) ? U.fmt(fp, 1) + ' <span class="unit">Hz</span>' : '—');
      var vsEff = srcMode ? S.vs : 0;
      G['m-la'].innerHTML = (V - vsEff) > 0 ? U.fmt(D.wavelengthAhead(S.f, V, vsEff), 3) + ' <span class="unit">m</span>' : '0 m';
      G['m-lb'].innerHTML = U.fmt(D.wavelengthBehind(S.f, V, vsEff), 3) + ' <span class="unit">m</span>';
      var mach = D.machAngleDeg(srcMode ? S.vs : 0, V);
      G['m-mach'].innerHTML = mach == null ? '—' : U.fmt(mach, 1) + ' <span class="unit">°</span>';
      G['m-mach-kv'].className = 'kv ' + (mach == null ? '' : 'hl');
    }
    if (G['formula-line']) {
      if (supersonic) {
        G['formula-line'].innerHTML = 'v<sub>s</sub> = ' + U.fmt(S.vs, 0) + ' m/s &ge; v = ' + V +
          ' m/s — the source outruns its wavefronts: they pile into a Mach cone (sin &mu; = v/v<sub>s</sub> = ' +
          U.fmt(V / S.vs, 3) + '). No single apparent frequency exists.';
      } else if (srcMode) {
        var denom = geo.approaching ? V - S.vs : V + S.vs;
        G['formula-line'].innerHTML = 'f&prime; = f&middot;v/(v ' + (geo.approaching ? '&minus;' : '+') +
          ' v<sub>s</sub>) = ' + U.fmt(S.f, 0) + ' &times; ' + V + '/' + U.fmt(denom, 0) + ' = ' +
          U.fmt(fp, 1) + ' Hz &nbsp;<span class="muted">(' + (geo.approaching ? 'approaching' : 'receding') + ')</span>';
      } else {
        G['formula-line'].innerHTML = 'f&prime; = f(v ' + (geo.approaching ? '+' : '&minus;') +
          ' v<sub>o</sub>)/v = ' + U.fmt(S.f, 0) + ' &times; (' + V + (geo.approaching ? ' + ' : ' &minus; ') +
          U.fmt(S.vo, 0) + ')/' + V + ' = ' + U.fmt(fp, 1) + ' Hz &nbsp;<span class="muted">(' +
          (geo.approaching ? 'approaching' : 'receding') + ')</span>';
      }
    }
  }

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var geo = geometry();
    var srcMode = S.scenario === 'source';
    var margin = 26;
    var scale = (W - 2 * margin) / WORLD_W;
    var cy = H * 0.5;
    function PX(xm) { return margin + xm * scale; }

    // ground line
    ctx.strokeStyle = '#E3E8F0'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(margin, H - 34); ctx.lineTo(W - margin, H - 34); ctx.stroke();
    ctx.fillStyle = '#4A5A75'; ctx.font = '10.5px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('scene width ' + WORLD_W + ' m · v = ' + V + ' m/s · slow-motion ×' + U.fmt(1 / SPEED, 1), margin, H - 18);

    // wavefronts (circles centred on past source positions)
    ctx.strokeStyle = '#5B8DEF'; ctx.lineWidth = 1.5;
    S.fronts.forEach(function (fr) {
      var r = V * (geo.ts - fr.t) * scale;
      if (r < 1) return;
      ctx.beginPath();
      ctx.arc(PX(fr.x), cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Mach cone when the source is supersonic
    var mach = srcMode ? D.machAngleDeg(S.vs, V) : null;
    if (mach != null) {
      var mu = mach * Math.PI / 180;
      var sxp = PX(geo.sx), L = 320 * scale;
      ctx.fillStyle = 'rgba(255,107,80,.10)';
      ctx.beginPath();
      ctx.moveTo(sxp, cy);
      ctx.lineTo(sxp - L * Math.cos(mu), cy - L * Math.sin(mu));
      ctx.lineTo(sxp - L * Math.cos(mu), cy + L * Math.sin(mu));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#D94F38'; ctx.lineWidth = 2.4;
      [1, -1].forEach(function (sgn) {
        ctx.beginPath();
        ctx.moveTo(sxp, cy);
        ctx.lineTo(sxp - L * Math.cos(mu), cy + sgn * L * Math.sin(mu));
        ctx.stroke();
      });
      ctx.fillStyle = '#D94F38'; ctx.font = '600 12px ui-monospace, monospace'; ctx.textAlign = 'left';
      ctx.fillText('MACH CONE — sonic boom · sin \u03bc = v/v\u209b · \u03bc = ' + U.fmt(mach, 1) + '\u00b0',
        Math.max(margin + 4, sxp - L * Math.cos(mu) * 0.72), cy - L * Math.sin(mu) * 0.62);
    }

    // source
    var sx = PX(geo.sx);
    ctx.fillStyle = '#FF6B50';
    ctx.beginPath(); ctx.arc(sx, cy, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2; ctx.stroke();
    // little horn
    ctx.strokeStyle = '#D94F38'; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(sx + 8, cy - 6); ctx.lineTo(sx + 16, cy - 12); ctx.lineTo(sx + 16, cy - 2); ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#D94F38'; ctx.font = '600 11px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText('source · ' + U.fmt(S.f, 0) + ' Hz' + (srcMode ? ' · v\u209b = ' + U.fmt(S.vs, 0) + ' m/s' : ''), sx, cy + 26);
    // motion arrow
    if ((srcMode && S.vs > 0) || (!srcMode && false)) {
      arrow(ctx, sx + 12, cy + 40, 40, 0, '#172747');
    }
    if (!srcMode) {
      ctx.fillStyle = '#3E4F6D'; ctx.font = '11px ui-monospace, monospace';
      ctx.fillText('stationary', sx, cy - 18);
    }

    // observer (little person)
    var ox = PX(geo.ox);
    ctx.fillStyle = '#172747';
    ctx.beginPath(); ctx.arc(ox, cy - 14, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#172747'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(ox, cy - 7); ctx.lineTo(ox, cy + 6); ctx.stroke();
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(ox - 8, cy); ctx.lineTo(ox + 8, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ox, cy + 6); ctx.lineTo(ox - 6, cy + 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ox, cy + 6); ctx.lineTo(ox + 6, cy + 16); ctx.stroke();
    ctx.fillStyle = '#172747'; ctx.font = '600 11px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText('observer' + (srcMode ? '' : ' · v\u2092 = ' + U.fmt(S.vo, 0) + ' m/s'), ox, cy + 32);
    if (!srcMode && S.vo > 0) {
      arrow(ctx, ox + 12, cy - 20, 34, 0, '#172747');
    }

    // meter follows geometry — update text every frame is cheap enough via badge only
    if (G['sim-badge']) {
      var fp = srcMode ? D.sourceFrequency(S.f, V, S.vs, geo.approaching)
                       : D.observerFrequency(S.f, V, S.vo, geo.approaching);
      var sup = srcMode && geo.approaching && S.vs >= V;
      G['sim-badge'].textContent = (S.running ? 'Running' : 'Paused') +
        ' · ' + (geo.approaching ? 'approaching' : 'receding') +
        ' · wavefronts drawn every ' + Math.max(1, Math.round(S.f * EMIT_INT)) + 'th' +
        (sup ? ' · SUPERSONIC — shock cone' : ' · f\u2032 = ' + U.fmt(fp, 1) + ' Hz');
    }
    // live formula while animating (geometry flips as the source passes)
    if (S.running) refreshMeter();
  }

  function arrow(ctx, x, y, len, ang, color) {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len * Math.cos(ang), y + len * Math.sin(ang));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + len * Math.cos(ang), y + len * Math.sin(ang));
    ctx.lineTo(x + (len - 9) * Math.cos(ang - 0.42), y + (len - 9) * Math.sin(ang - 0.42));
    ctx.lineTo(x + (len - 9) * Math.cos(ang + 0.42), y + (len - 9) * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
  }
})(window.NERDLYY = window.NERDLYY || {});
