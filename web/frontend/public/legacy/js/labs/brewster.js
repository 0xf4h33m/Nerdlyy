/* Nerdlyy — Brewster's Angle Lab: unpolarized light strikes an air-to-dielectric
   interface at a variable angle. Reflected and refracted rays follow Snell;
   the polarization meter (Rs - Rp)/(Rs + Rp) peaks at exactly 1 at the
   polarizing angle, where reflected and refracted rays sit 90° apart.
   All physics lives in js/physics/brewster.js (pure). */
(function (N) {
  'use strict';
  var U = N.utils, K = N.labkit, P = N.physics.brewster;
  var LAB = 'brewster';

  var C = {
    ink: '#172747', body: '#2B3B5C', coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#5B8DEF', mint: '#1E9E7B', soft: '#3E4F6D', gray: '#4A5A75',
    axis: '#B9C4D6'
  };
  var MEDIA = [
    { id: 'glass', name: 'glass', n: 1.50 },
    { id: 'water', name: 'water', n: 1.33 },
    { id: 'diamond', name: 'diamond', n: 2.42 },
    { id: 'mystery', name: 'mystery medium', n: 0 }
  ];

  var S = { theta: 45, medium: 'glass', mysteryN: 1.45, revealed: false, t: 0, running: false };
  var G = {}, loop, btns, graph;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'graph-canvas', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result', 'run', 'pause', 'reset',
     'medium', 'new-n', 'm-n', 'm-tp', 'm-theta', 'm-tr', 'm-angle', 'm-pol', 'm-rint', 'm-rp'
    ].forEach(function (id) { G[id] = document.getElementById(id); });
    randomMystery();

    if (G['medium']) G['medium'].addEventListener('change', function () {
      S.medium = G['medium'].value;
      if (S.medium === 'mystery') randomMystery();
      var mv = document.getElementById('medium-val');
      if (mv) mv.textContent = mediumName();
      update();
    });
    if (G['new-n']) G['new-n'].addEventListener('click', function () {
      randomMystery();
      S.medium = 'mystery';
      if (G['medium']) G['medium'].value = 'mystery';
      var mv = document.getElementById('medium-val');
      if (mv) mv.textContent = mediumName();
      update();
      U.toast('New mystery medium prepared — find its polarizing angle.', 'info');
    });

    K.bindSlider('theta', function (v) { S.theta = v; update(); }, function (v) { return U.fmt(v, 1) + '°'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) { S.t += dt; return true; },
      draw: draw
    });
    btns = K.runButtons({
      onRun: function () { S.running = true; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else { S.running = true; loop.start(); }
        btns.set(S.running ? 'running' : 'paused'); draw();
      },
      onReset: function () {
        loop.stop(); S.running = false; S.t = 0; S.theta = 45;
        var sl = document.getElementById('theta');
        if (sl) { sl.value = 45; sl.dispatchEvent(new Event('input')); }
        btns.set('idle'); update();
      }
    });

    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var n = currentN();
        S.revealed = true;
        update();
        return {
          actual: P.brewsterAngle(n), unit: '°', digits: 2,
          note: S.medium === 'mystery'
            ? 'You just did a Brewster refractometer’s job: tune θ until the reflected–refracted angle reads 90.0° and the polarization meter peaks, read θp off the slider, then n = tan θp. (Hidden n was ' + U.fmt(n, 2) + '.)'
            : 'Brewster’s law: tan θp = n, so θp = arctan(' + U.fmt(n, 2) + ') = ' + U.fmt(P.brewsterAngle(n), 2) + '°. Glass 1.50 → 56.31°, water 1.33 → 53.06°.'
        };
      }
    });
    quiz();
    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { if (loop) loop.stop(); if (graph) graph.destroy(); });
    window.addEventListener('resize', draw);
    update();
  });

  function randomMystery() {
    S.mysteryN = Math.round((1.30 + Math.random() * 0.5) * 100) / 100;   // 1.30 .. 1.80
    S.revealed = false;
  }
  function currentN() {
    if (S.medium === 'mystery') return S.mysteryN;
    var m = MEDIA.filter(function (x) { return x.id === S.medium; })[0];
    return m ? m.n : 1.5;
  }
  function mediumName() {
    if (S.medium === 'mystery') return 'mystery medium';
    var m = MEDIA.filter(function (x) { return x.id === S.medium; })[0];
    return m ? m.name : '';
  }

  function update() {
    var n = currentN();
    var tr = P.refractionAngle(S.theta, 1, n);
    var ang = P.reflectedRefractedAngle(S.theta, tr);
    var pol = P.reflectedPolarization(S.theta, 1, n);
    var F = P.fresnelReflectances(S.theta, 1, n);
    var tp = P.brewsterAngle(n);
    var atBrewster = P.isBrewster(S.theta, n, 1, 0.5);
    if (G['m-n']) {
      G['m-n'].innerHTML = (S.medium === 'mystery' && !S.revealed)
        ? '<span class="muted">hidden — find θp</span>'
        : U.fmt(n, 2);
      G['m-tp'].innerHTML = (S.medium === 'mystery' && !S.revealed)
        ? '<span class="muted">hidden — find it!</span>'
        : U.fmt(tp, 2) + ' <span class="unit">°</span>';
      G['m-theta'].innerHTML = U.fmt(S.theta, 1) + ' <span class="unit">°</span>';
      G['m-tr'].innerHTML = tr != null ? U.fmt(tr, 2) + ' <span class="unit">°</span>' : 'total reflection';
      G['m-angle'].innerHTML = ang != null ? U.fmt(ang, 2) + ' <span class="unit">°</span>' : '—';
      G['m-pol'].innerHTML = U.fmt(pol * 100, 1) + ' <span class="unit">%</span>';
      G['m-rint'].innerHTML = U.fmt((F.Rs + F.Rp) / 2 * 100, 2) + ' <span class="unit">%</span>';
      G['m-rp'].innerHTML = 'Rs ' + U.fmt(F.Rs * 100, 2) + '% · Rp ' + U.fmt(F.Rp * 100, 2) + '%';
    }
    if (G['m-angle'] && atBrewster) {
      G['m-angle'].parentElement.className = 'kv hl';
    } else if (G['m-angle']) {
      G['m-angle'].parentElement.className = 'kv';
    }
    if (graph) {
      var pts = [];
      for (var d = 0; d <= 90; d += 1.5) {
        pts.push({ x: d, y: P.reflectedPolarization(d, 1, n) * 100 });
      }
      graph.setSeries([{ points: pts, color: C.coral, label: 'reflected-light polarization' }],
        { xLabel: 'Incidence angle θi (°)', yLabel: 'Polarization P (%)' });
      graph.setMarker(S.theta, pol * 100, C.ink);
      graph.draw();
    }
    draw();
  }

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var n = currentN();
    var tr = P.refractionAngle(S.theta, 1, n);
    var ang = P.reflectedRefractedAngle(S.theta, tr);
    var pol = P.reflectedPolarization(S.theta, 1, n);
    var F2 = P.fresnelReflectances(S.theta, 1, n);
    var tp = P.brewsterAngle(n);
    var atBrewster = P.isBrewster(S.theta, n, 1, 0.5);

    var iy = Math.round(H * 0.54);           // interface
    var ox = Math.round(W * 0.46);           // interaction point
    var R = Math.min(H * 0.40, W * 0.40);

    // media
    ctx.fillStyle = 'rgba(141,181,244,.10)';
    ctx.fillRect(0, iy, W, H - iy);
    ctx.strokeStyle = C.body; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, iy); ctx.lineTo(W, iy); ctx.stroke();
    // normal
    ctx.strokeStyle = 'rgba(91,107,132,.5)'; ctx.lineWidth = 1; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(ox, iy - R - 26); ctx.lineTo(ox, iy + R + 26); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = C.soft; ctx.font = '10.5px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('normal', ox + 6, iy - R - 18);
    ctx.fillText('air (n₁ = 1.00)', 14, 22);
    ctx.fillText((S.medium === 'mystery' && !S.revealed)
      ? 'mystery medium (n₂ hidden)' : mediumName() + ' (n₂ = ' + U.fmt(n, 2) + ')', 14, H - 14);

    var ti = S.theta * Math.PI / 180;
    var dash = S.running ? [10, 7] : [];
    var dashOff = S.running ? -(S.t * 60) % 17 : 0;
    function ray(x1, y1, x2, y2, color, width) {
      ctx.strokeStyle = color; ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.lineDashOffset = dashOff;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineDashOffset = 0;
    }

    // incident ray (from upper left)
    var ix = ox - R * Math.sin(ti), iyy = iy - R * Math.cos(ti);
    ray(ix, iyy, ox, iy, C.ink, 2.2);
    // arrowhead mid incident
    arrow(ctx, (ix + ox) / 2, (iyy + iy) / 2, Math.atan2(iy - iyy, ox - ix), C.ink);
    ctx.fillStyle = C.soft; ctx.font = '600 11px ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.fillText('unpolarized', ix - 8, iyy + 4);

    // reflected ray (to upper right), thickness follows reflected intensity
    if (tr != null) {
      var rInt = (F2.Rs + F2.Rp) / 2;
      var rx = ox + R * Math.sin(ti), ry = iy - R * Math.cos(ti);
      ray(ox, iy, rx, ry, C.ink, 1.2 + 3.4 * Math.sqrt(Math.max(0, rInt)));
      arrow(ctx, (ox + rx) / 2, (iy + ry) / 2, Math.atan2(ry - iy, rx - ox), C.ink);
      // s-polarization dots: density follows the polarization fraction
      var nd = Math.max(0, Math.round(pol * 12));
      for (var k = 1; k <= nd; k++) {
        var fx = k / (nd + 1);
        var dx = ox + (rx - ox) * fx, dy = iy + (ry - iy) * fx;
        ctx.fillStyle = C.coralDeep;
        ctx.beginPath(); ctx.arc(dx, dy, 2.3, 0, Math.PI * 2); ctx.fill();
      }
      if (pol > 0.05) {
        ctx.fillStyle = C.coralDeep; ctx.font = '600 10.5px ui-monospace, monospace';
        ctx.textAlign = 'left';
        ctx.fillText('reflected · ' + U.fmt(pol * 100, 0) + '% polarized', rx + 8, ry + 14);
      }

      // refracted ray into the medium
      var trR = tr * Math.PI / 180;
      var tx = ox + R * 0.9 * Math.sin(trR), ty = iy + R * 0.9 * Math.cos(trR);
      ray(ox, iy, tx, ty, C.blue, 2.2);
      arrow(ctx, (ox + tx) / 2, (iy + ty) / 2, Math.atan2(ty - iy, tx - ox), C.blue);
      ctx.fillStyle = C.soft;
      ctx.fillText('refracted', tx + 8, ty - 6);

      // angle arcs
      arcLabel(ctx, ox, iy, R * 0.42, -Math.PI / 2, -Math.PI / 2 + ti, 'θi = ' + U.fmt(S.theta, 1) + '°', C.coralDeep);
      arcLabel(ctx, ox, iy, R * 0.42, Math.PI / 2, Math.PI / 2 - trR, 'θr = ' + U.fmt(tr, 1) + '°', C.blue);

      // 90-degree marker between reflected and refracted at Brewster
      if (atBrewster) {
        var a1 = -Math.PI / 2 + ti;      // reflected direction (pointing away from O)
        var a2 = Math.PI / 2 - trR;      // refracted direction
        var bis = (a1 + a2) / 2;
        var mr = 26;
        ctx.strokeStyle = C.mint; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ox + Math.cos(bis - Math.PI / 2) * mr, iy + Math.sin(bis - Math.PI / 2) * mr);
        ctx.lineTo(ox + Math.cos(bis) * mr * Math.SQRT2, iy + Math.sin(bis) * mr * Math.SQRT2);
        ctx.lineTo(ox + Math.cos(bis + Math.PI / 2) * mr, iy + Math.sin(bis + Math.PI / 2) * mr);
        ctx.stroke();
        ctx.fillStyle = C.mint; ctx.font = '700 12px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('90° — θp!', ox + Math.cos(bis) * (mr + 30), iy + Math.sin(bis) * (mr + 30));
      }
    } else {
      // total internal reflection case cannot happen from air; guard anyway
      ctx.fillStyle = C.soft; ctx.textAlign = 'center';
      ctx.fillText('no refracted ray', ox, iy + 40);
    }

    // polarization meter (top right)
    var mx = W - 150, my = 26, mw = 120, mh = 14;
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('reflected-light polarization P', mx, my - 6);
    ctx.strokeStyle = C.gray; ctx.lineWidth = 1.2;
    ctx.strokeRect(mx, my, mw, mh);
    ctx.fillStyle = C.coral;
    ctx.fillRect(mx + 1, my + 1, (mw - 2) * Math.max(0, Math.min(1, pol)), mh - 2);
    ctx.strokeStyle = C.mint; ctx.lineWidth = 1.6; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(mx + mw, my - 4); ctx.lineTo(mx + mw, my + mh + 4); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = C.soft; ctx.font = '10px ui-monospace, monospace';
    ctx.fillText(U.fmt(pol * 100, 1) + '%  (100% at θp = ' +
      ((S.medium === 'mystery' && !S.revealed) ? '??)' : U.fmt(tp, 1) + '°)'), mx, my + mh + 14);

    if (G['sim-badge']) {
      G['sim-badge'].textContent = (S.running ? 'Beam on' : 'Paused') + ' · ' + mediumName() +
        ' · θi = ' + U.fmt(S.theta, 1) + '° · θr = ' + (tr != null ? U.fmt(tr, 1) + '°' : '—') +
        ' · reflected⊥refracted: ' + (ang != null ? U.fmt(ang, 1) + '°' : '—') +
        (atBrewster ? ' · polarizing angle!' : '');
    }
  }

  function arrow(ctx, x, y, ang, color) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(ang);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(8, 0); ctx.lineTo(-4, 4.4); ctx.lineTo(-4, -4.4); ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /** Arc between two canvas angles with a label at the mid-angle (used for θi / θr). */
  function arcLabel(ctx, cx, cy, r, a0, a1, label, color) {
    ctx.strokeStyle = color; ctx.lineWidth = 1.8;
    ctx.beginPath();
    var rev = a1 < a0;
    ctx.arc(cx, cy, r, Math.min(a0, a1), Math.max(a0, a1));
    ctx.stroke();
    var am = (a0 + a1) / 2;
    ctx.fillStyle = color; ctx.font = '600 11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx + Math.cos(am) * (r + 26), cy + Math.sin(am) * (r + 26));
  }

  function quiz() {
    if (!G['quiz-box']) return;
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Brewster’s law — check your understanding',
      questions: [
        {
          q: 'The polarizing angle for a medium with n = 1.33 is about',
          options: ['33.7°', '45.0°', '53.1°', '56.3°'],
          answer: 2,
          explain: 'θp = arctan(1.33) = 53.1°. (56.3° belongs to glass, n = 1.5, and 33.7° is the refraction angle that partners with it.)'
        },
        {
          q: 'At the polarizing angle, the angle between the reflected and refracted rays is',
          options: ['45°', '90°', '180°', 'equal to θp'],
          answer: 1,
          explain: 'θp + θr = 90° is the condition whose substitution into Snell’s law yields tan θp = n. The lab’s reflected⊥refracted readout shows 90.0° exactly at the polarization peak.'
        },
        {
          q: 'Polarizing sunglasses block lake glare because',
          options: ['the lake reflects only blue light', 'reflected glare near 53° is largely horizontally polarized, and the lenses’ vertical axes reject it', 'the lenses are crossed with each other', 'Brewster’s law makes all reflection disappear at 53°'],
          answer: 1,
          explain: 'Near the polarizing angle the reflected light is almost fully s-polarized (horizontal for a horizontal surface). Lenses with vertical transmission axes pass cos²90° = 0 of it, while the mostly unpolarized scene survives at about half brightness.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }
})(window.NERDLYY = window.NERDLYY || {});
