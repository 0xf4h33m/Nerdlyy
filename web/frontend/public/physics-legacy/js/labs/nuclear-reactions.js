/* Nerdlyy — Nuclear Reaction Balancer Lab. Choose projectile, target and
   products; A and Z conservation is checked live; the Q value is settled
   from the mass table (1 u = 931.5 MeV); Run animates the collision and
   shares the released energy among the products. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.nuclearReactions, K = N.labkit;
  var LAB = 'nuclear-reactions';
  var SP = P.SPECIES;
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var S = {
    preset: 'fission', proj: 'n', target: 'u235',
    products: ['ba144', 'kr89', 'n', 'n', 'n'], ke: 0.1,
    phase: 'idle',            /* idle | approach | flash | products | scatter | done */
    t: 0, running: false,
    bodies: []                 /* animated bodies: {sym, Z, A, x, y, vx, vy, r, label} */
  };
  var G = {}, loop;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'preset-sel', 'proj-sel', 'target-sel', 'product-rows', 'add-product',
     'ke', 'ke-val', 'run', 'pause', 'reset', 'm-eq', 'm-ia', 'm-fa', 'm-iz', 'm-fz', 'm-bal',
     'm-dm', 'm-q', 'm-th', 'm-av', 'share-list', 'preset-note',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    buildSelect(G['proj-sel'], S.proj);
    buildSelect(G['target-sel'], S.target);
    loadPreset('fission', true);

    if (G['preset-sel']) G['preset-sel'].addEventListener('change', function () {
      loadPreset(G['preset-sel'].value, false);
    });
    if (G['proj-sel']) G['proj-sel'].addEventListener('change', function () { S.proj = G['proj-sel'].value; markCustom(); refresh(); });
    if (G['target-sel']) G['target-sel'].addEventListener('change', function () { S.target = G['target-sel'].value; markCustom(); refresh(); });
    if (G['add-product']) G['add-product'].addEventListener('click', function () {
      if (S.products.length >= 5) { U.toast('Five products is the limit for this bench.', 'info'); return; }
      S.products.push('n'); markCustom(); refresh();
    });

    K.bindSlider('ke', function (v) { S.ke = v; refresh(); }, function (v) { return U.fmt(v, 2) + ' MeV'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) { stepAnim(dt); return S.phase !== 'done'; },
      draw: draw,
      onDone: function () { S.running = false; setBtns('done'); draw(); }
    });

    var btns = K.runButtons({
      onRun: function () { startAnim(); },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else if (S.phase !== 'done' && S.phase !== 'idle') { S.running = true; loop.start(); }
        setBtns(S.running ? 'running' : 'paused');
      },
      onReset: function () { resetAnim(); }
    });
    function setBtns(st) {
      if (G['run']) G['run'].disabled = (st === 'running');
      if (G['pause']) {
        G['pause'].disabled = !(st === 'running' || st === 'paused');
        G['pause'].innerHTML = (st === 'paused' ? 'Resume ' : 'Pause ') + U.icon(st === 'paused' ? 'play' : 'pause');
      }
      if (G['reset']) G['reset'].disabled = (st === 'idle');
    }
    S.setBtns = setBtns;
    setBtns('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var st = P.reactionState({ proj: 'h2', target: 'h3', products: ['he4', 'n'], ke: 0 });
        return {
          actual: st.Q, unit: 'MeV', digits: 1,
          note: '\u0394m = 2.0141 + 3.0161 \u2212 4.0026 \u2212 1.0087 = 0.0189 u, and Q = 0.0189 u \u00d7 931.5 MeV/u \u2248 17.6 MeV. ' +
            'The lab\u2019s six-digit mass table gives 17.59 MeV \u2014 the textbook\u2019s rounded masses land within 0.02 MeV of it.'
        };
      }
    });

    if (G['quiz-box']) renderQuiz();
    window.addEventListener('pagehide', function () { loop.stop(); });
    window.addEventListener('resize', draw);
    refresh();
  });

  /* ---------------- reaction editing ---------------- */

  function buildSelect(sel, value) {
    if (!sel) return;
    var opts = Object.keys(SP).map(function (k) {
      var s = SP[k];
      return '<option value="' + k + '">' + s.sym + ' \u00b7 ' + U.esc(s.name) + ' (A=' + s.A + ', Z=' + s.Z + ')</option>';
    }).join('');
    sel.innerHTML = opts;
    sel.value = value;
  }

  function loadPreset(id, initial) {
    var pr = P.PRESETS.find(function (p) { return p.id === id; });
    if (!pr) return;
    S.preset = id;
    S.proj = pr.proj; S.target = pr.target;
    S.products = pr.products.slice();
    S.ke = pr.ke;
    if (!initial) { /* keep user KE unless preset defines the physics story */ }
    if (G['preset-sel']) G['preset-sel'].value = id;
    if (G['proj-sel']) G['proj-sel'].value = S.proj;
    if (G['target-sel']) G['target-sel'].value = S.target;
    if (G['preset-note'] && pr.note) G['preset-note'].textContent = pr.note;
    var sl = document.getElementById('ke');
    if (sl) { sl.value = String(S.ke); if (sl.oninput !== null) sl.dispatchEvent(new Event('input')); }
    rebuildProductRows();
    resetAnim();
  }

  function markCustom() {
    S.preset = 'custom';
    if (G['preset-sel']) G['preset-sel'].value = 'custom';
    if (G['preset-note']) G['preset-note'].textContent = P.PRESETS.find(function (p) { return p.id === 'custom'; }).note;
  }

  function rebuildProductRows() {
    var host = G['product-rows'];
    if (!host) return;
    host.innerHTML = '';
    S.products.forEach(function (key, i) {
      var row = U.el('div', { 'class': 'field-input', style: 'margin:4px 0' });
      var sel = U.el('select', { 'class': 'select-input', style: 'flex:1;min-width:0' });
      sel.innerHTML = Object.keys(SP).map(function (k) {
        return '<option value="' + k + '">' + SP[k].sym + ' \u00b7 ' + U.esc(SP[k].name) + '</option>';
      }).join('');
      sel.value = key;
      sel.addEventListener('change', function () { S.products[i] = sel.value; markCustom(); refresh(); });
      var rm = U.el('button', { 'class': 'btn btn-ghost btn-sm', type: 'button', title: 'Remove this product' }, '\u00d7');
      rm.addEventListener('click', function () {
        if (S.products.length <= 1) { U.toast('A reaction needs at least one product.', 'info'); return; }
        S.products.splice(i, 1); markCustom(); refresh();
      });
      row.appendChild(sel); row.appendChild(rm);
      host.appendChild(row);
    });
    if (G['add-product']) G['add-product'].disabled = S.products.length >= 5;
  }

  function state() {
    return P.reactionState({ proj: S.proj, target: S.target, products: S.products, ke: S.ke });
  }

  function refresh() {
    var st = state();
    if (G['m-eq']) {
      G['m-eq'].innerHTML = eqHTML(st);
      G['m-eq'].style.color = st.balanced ? 'var(--ok, #1E9E7B)' : 'var(--err, #C0392B)';
    }
    if (G['m-ia']) {
      G['m-ia'].innerHTML = st.initA + ' <span class="unit">u\u207b\u00b9</span>';
      G['m-fa'].innerHTML = st.finalA + ' <span class="unit">u\u207b\u00b9</span>';
      G['m-ia'].parentNode.className = 'kv' + (st.balanced ? ' ok' : (st.dA !== 0 ? ' warn' : ''));
      G['m-fa'].parentNode.className = 'kv' + (st.balanced ? ' ok' : (st.dA !== 0 ? ' warn' : ''));
      G['m-iz'].innerHTML = st.initZ + ' <span class="unit">e</span>';
      G['m-fz'].innerHTML = st.finalZ + ' <span class="unit">e</span>';
      G['m-iz'].parentNode.className = 'kv' + (st.balanced ? ' ok' : (st.dZ !== 0 ? ' warn' : ''));
      G['m-fz'].parentNode.className = 'kv' + (st.balanced ? ' ok' : (st.dZ !== 0 ? ' warn' : ''));
      G['m-bal'].innerHTML = st.balanced
        ? '<span style="color:var(--ok,#1E9E7B);font-weight:700">Balanced \u2014 A and Z conserved</span>'
        : '<span style="color:var(--err,#C0392B);font-weight:700">Off by \u0394A = ' + st.dA + ', \u0394Z = ' + st.dZ + '</span>';
      G['m-dm'].innerHTML = U.fmt(st.dm, 6) + ' <span class="unit">u</span>';
      G['m-q'].innerHTML = (st.Q >= 0 ? '+' : '') + U.fmt(st.Q, 2) + ' <span class="unit">MeV</span>';
      G['m-q'].parentNode.className = 'kv ' + (st.Q > 0 ? 'ok' : st.Q < 0 ? 'warn' : '');
      G['m-th'].innerHTML = st.threshold > 0 ? U.fmt(st.threshold, 2) + ' <span class="unit">MeV</span>' : '0 <span class="unit">MeV</span>';
      G['m-av'].innerHTML = st.balanced
        ? (st.canRun ? U.fmt(st.available, 2) + ' <span class="unit">MeV</span>' : 'not enough KE')
        : '\u2014';
    }
    if (G['share-list']) {
      if (st.shares) {
        G['share-list'].innerHTML = '<p class="tiny muted" style="margin:0 0 6px">Kinetic energy of each product (equal-momentum split):</p>' +
          st.shares.map(function (x) {
            return '<span class="badge badge-dim" style="margin:2px 2px 2px 0">' + x.sym + ': ' +
              U.fmt(x.E, 2) + ' MeV \u00b7 ' + U.fmt(x.vOverC, 3) + 'c</span>';
          }).join('');
      } else if (!st.balanced) {
        G['share-list'].innerHTML = '<p class="tiny muted" style="margin:0">Balance A and Z first \u2014 energy books only open for a legal reaction.</p>';
      } else {
        G['share-list'].innerHTML = '<p class="tiny muted" style="margin:0">This reaction absorbs ' + U.fmt(st.threshold, 2) +
          ' MeV before it can run \u2014 raise the projectile KE above the threshold.</p>';
      }
    }
    if (G['run']) G['run'].disabled = S.phase === 'approach' || S.phase === 'flash' || S.phase === 'products' || S.phase === 'scatter';
    updateBadge(st);
    if (S.phase === 'idle') drawIdle(st);
    else draw(st);
  }

  function groupedProducts(st) {
    var order = [], seen = {};
    (st.products || []).forEach(function (k) {
      if (!seen[k]) { seen[k] = 0; order.push(k); }
      seen[k]++;
    });
    return order.map(function (k) {
      return (seen[k] > 1 ? seen[k] : '') + SP[k].sym;
    });
  }

  function eqHTML(st) {
    return SP[st.proj].sym + ' + ' + SP[st.target].sym + ' \u2192 ' + groupedProducts(st).join(' + ');
  }

  function updateBadge(st) {
    if (!G['sim-badge']) return;
    var txt = st.balanced
      ? (st.canRun ? 'Balanced \u00b7 Q = ' + (st.Q >= 0 ? '+' : '') + U.fmt(st.Q, 1) + ' MeV' +
          (st.exothermic ? ' \u00b7 exothermic' : ' \u00b7 endothermic')
        : 'Balanced but endothermic \u00b7 needs ' + U.fmt(st.threshold, 2) + ' MeV')
      : 'Unbalanced \u00b7 \u0394A = ' + st.dA + ', \u0394Z = ' + st.dZ;
    if (S.running) txt += ' \u00b7 running';
    else if (S.phase === 'done') txt += ' \u00b7 finished';
    G['sim-badge'].textContent = txt;
  }

  /* ---------------- animation ---------------- */

  function startAnim() {
    var st = state();
    if (!st.balanced) {
      U.toast('Balance A and Z first \u2014 the books refuse to open.', 'warn');
      return;
    }
    if (!st.canRun) {
      U.toast('Below threshold: this reaction needs at least ' + U.fmt(st.threshold, 2) + ' MeV of projectile KE.', 'warn');
      S.phase = 'scatter'; S.t = 0; makeScatterBodies(st);
      S.running = true; loop.start(); S.setBtns('running');
      return;
    }
    S.phase = 'approach'; S.t = 0; S.bodies = [];
    S.running = true; loop.start(); S.setBtns('running');
    if (G['reset']) G['reset'].disabled = false;
  }

  function resetAnim() {
    if (loop) loop.stop();
    S.phase = 'idle'; S.t = 0; S.running = false; S.bodies = [];
    if (S.setBtns) S.setBtns('idle');
    refresh();
  }

  function stageBox() {
    var cv = G['sim-canvas'];
    var F = U.fitCanvas(cv);
    return {
      F: F, W: F.w, H: F.h,
      top: 0, h: Math.max(160, F.h - 78),       /* collision stage */
      barY: Math.max(160, F.h - 78), barH: F.h - Math.max(160, F.h - 78)
    };
  }

  function nucleusR(A) {
    return Math.max(7, Math.min(30, 2.2 + 3.4 * Math.pow(A, 1 / 3)));
  }

  function makeScatterBodies(st) {
    var b = stageBox();
    var tx = b.W * 0.62, ty = b.h * 0.45;
    var pr = SP[st.proj], tg = SP[st.target];
    S.bodies = [
      { sym: pr.sym, Z: pr.Z, x: tx - 90, y: ty, vx: -70, vy: -34, r: nucleusR(pr.A), label: pr.sym },
      { sym: tg.sym, Z: tg.Z, x: tx, y: ty, vx: 16, vy: 8, r: nucleusR(tg.A), label: tg.sym }
    ];
  }

  function spawnProducts(st) {
    var b = stageBox();
    var cx = b.W * 0.62, cy = b.h * 0.45;
    var n = st.shares.length;
    var base = -0.35;
    var bodies = [];
    st.shares.forEach(function (x, i) {
      var s = SP[x.key];
      var ang = base + (i * 2 * Math.PI / n) + 0.4;
      var v = 60 + 380 * Math.pow(x.vOverC, 0.7);   /* px/s, compress the speed range for legibility */
      bodies.push({
        sym: s.sym, Z: s.Z, A: s.A,
        x: cx, y: cy,
        vx: Math.cos(ang) * v, vy: Math.sin(ang) * v,
        r: nucleusR(s.A), label: s.sym, ke: x.E, vc: x.vOverC
      });
    });
    S.bodies = bodies;
  }

  function stepAnim(dt) {
    S.t += dt;
    var st = state();
    var b = stageBox();
    var tx = b.W * 0.62, ty = b.h * 0.45;

    if (S.phase === 'approach') {
      var pr = SP[st.proj];
      var v = 90 + 30 * Math.log10(1 + st.ke);
      S.projX = (S.projX == null ? tx - (b.W * 0.45) : S.projX) + v * dt;
      if (S.projX >= tx - nucleusR(SP[st.target].A) - nucleusR(pr.A) * 0.4) {
        S.phase = 'flash'; S.t = 0;
        if (st.canRun) spawnProducts(st); else makeScatterBodies(st);
      }
    } else if (S.phase === 'flash') {
      if (S.t > 0.45) { S.phase = 'products'; S.t = 0; }
    } else if (S.phase === 'products' || S.phase === 'scatter') {
      S.bodies.forEach(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; });
      if (S.t > (REDUCED ? 1.2 : 2.8)) { S.phase = 'done'; }
    }
    updateBadge(st);
  }

  /* ---------------- drawing ---------------- */

  function drawIdle(st) { S.projX = null; draw(st); }

  function draw(st) {
    if (!st) st = state();
    var b = stageBox(), ctx = b.F.ctx;
    ctx.clearRect(0, 0, b.W, b.H);
    drawStage(st, b);
    drawEnergyBar(st, b);
  }

  function drawStage(st, b) {
    var ctx = b.F.ctx;
    var tx = b.W * 0.62, ty = b.h * 0.45;
    var pr = SP[st.proj], tg = SP[st.target];

    /* title equation */
    ctx.font = '600 13px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillStyle = st.balanced ? '#1E9E7B' : '#C0392B';
    ctx.fillText(eqHTML(st), b.W / 2, 8);
    ctx.font = '11px Segoe UI, sans-serif'; ctx.fillStyle = '#3E4F6D';
    ctx.fillText(st.balanced
      ? (st.exothermic ? 'nucleon number and charge conserved \u2014 reaction is legal' : 'legal but endothermic: it must borrow kinetic energy')
      : 'nucleon number and charge are NOT conserved \u2014 this reaction is forbidden', b.W / 2, 27);

    if (S.phase === 'idle' || S.phase === 'approach') {
      /* target at rest */
      drawNucleus(ctx, tx, ty, tg, '#8DB5F4', '#FF6B50');
      /* projectile incoming */
      var px = S.phase === 'approach' ? S.projX : tx - b.W * 0.45;
      if (S.phase === 'idle') S.projX = null;
      drawNucleus(ctx, px, ty, pr, '#8DB5F4', '#FF6B50');
      /* velocity arrow */
      ctx.strokeStyle = '#172747'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(px - nucleusR(pr.A) - 26, ty); ctx.lineTo(px - nucleusR(pr.A) - 6, ty); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px - nucleusR(pr.A) - 6, ty); ctx.lineTo(px - nucleusR(pr.A) - 13, ty - 4); ctx.lineTo(px - nucleusR(pr.A) - 13, ty + 4); ctx.closePath();
      ctx.fillStyle = '#172747'; ctx.fill();
      ctx.font = '600 10.5px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#3E4F6D';
      ctx.fillText('KE = ' + U.fmt(st.ke, 2) + ' MeV', px - nucleusR(pr.A) - 14, ty + 10);
    }

    if (S.phase === 'flash') {
      drawNucleus(ctx, tx, ty, tg, '#8DB5F4', '#FF6B50');
      var rr = 12 + S.t * 160;
      ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 3; ctx.globalAlpha = Math.max(0, 1 - S.t / 0.45);
      ctx.beginPath(); ctx.arc(tx, ty, rr, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.font = '700 13px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillStyle = st.canRun ? '#FF6B50' : '#5B8DEF';
      ctx.fillText(st.canRun ? 'Q = ' + (st.Q >= 0 ? '+' : '') + U.fmt(st.Q, 1) + ' MeV' : 'below threshold', tx, ty + 46);
    }

    if (S.phase === 'products' || S.phase === 'done') {
      S.bodies.forEach(function (p) {
        drawNucleus(ctx, p.x, p.y, { sym: p.label, Z: p.Z, A: p.A }, '#8DB5F4', '#FF6B50');
        ctx.font = '600 10.5px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#172747';
        var lbl = p.label + (p.ke != null ? '  ' + U.fmt(p.ke, 1) + ' MeV' : '');
        ctx.fillText(lbl, p.x, p.y + p.r + 12);
      });
      ctx.font = '10.5px Segoe UI, sans-serif'; ctx.fillStyle = '#3E4F6D'; ctx.textAlign = 'center';
      ctx.fillText('products share the released energy \u2014 lighter products fly faster (equal momenta)', b.W / 2, b.h - 12);
    }

    if (S.phase === 'scatter') {
      S.bodies.forEach(function (p) {
        drawNucleus(ctx, p.x, p.y, { sym: p.label, Z: p.Z, A: p.A }, '#8DB5F4', '#FF6B50');
      });
      ctx.font = '700 12px Segoe UI, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#5B8DEF';
      ctx.fillText('elastic scatter \u2014 the collision lacked the ' + U.fmt(st.threshold, 2) + ' MeV the reaction demands', b.W / 2, b.h - 12);
    }
  }

  function drawNucleus(ctx, x, y, spec, neutronCol, protonCol) {
    var r = nucleusR(spec.A);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = spec.Z > 0 ? '#FFE3DC' : '#DCE9FB';
    ctx.fill();
    ctx.strokeStyle = spec.Z > 0 ? '#FF6B50' : '#8DB5F4'; ctx.lineWidth = 2;
    ctx.stroke();
    /* nucleon dots: protons coral, neutrons blue */
    var dots = Math.min(14, spec.A), i;
    for (i = 0; i < dots; i++) {
      var a = i * 2.39996, rr = r * 0.55 * Math.sqrt((i + 0.5) / dots);
      ctx.beginPath(); ctx.arc(x + rr * Math.cos(a), y + rr * Math.sin(a), Math.max(1.4, r * 0.13), 0, Math.PI * 2);
      ctx.fillStyle = (i % Math.max(1, Math.round(dots * spec.Z / Math.max(spec.A, 1)))) === 0 && spec.Z > 0 ? protonCol : neutronCol;
      ctx.fill();
    }
    ctx.font = '700 11px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#172747';
    ctx.fillText(spec.sym, x, y - r - 9);
    ctx.textBaseline = 'alphabetic';
  }

  function drawEnergyBar(st, b) {
    var ctx = b.F.ctx;
    var pad = 16;
    var y0 = b.barY + 26;
    var full = b.W - 2 * pad;
    var x0 = pad + full * 0.34;               /* zero mark at 34% so endo bars fit left */
    var maxMeV = Math.max(20, Math.abs(st.Q) * 1.15, st.balanced && st.canRun ? st.available * 1.1 : 0);

    ctx.strokeStyle = '#4A5A75'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(pad, y0); ctx.lineTo(pad + full, y0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x0, y0 - 6); ctx.lineTo(x0, y0 + 6); ctx.stroke();
    ctx.font = '600 10px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#3E4F6D';
    ctx.fillText('0', x0, y0 + 18);

    if (!st.balanced) {
      ctx.font = '600 11px Segoe UI, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#C0392B';
      ctx.fillText('energy bar locked \u2014 balance the equation first', pad + full / 2, y0 - 14);
      return;
    }

    var scale = (full * 0.64) / maxMeV;
    if (st.Q !== 0) {
      var w = Math.min(Math.abs(st.Q) * scale, full * 0.64);
      ctx.fillStyle = st.Q > 0 ? '#FF6B50' : '#4A5A75';
      if (st.Q > 0) ctx.fillRect(x0, y0 - 10, w, 10);
      else ctx.fillRect(x0 - w, y0 - 10, w, 10);
      ctx.font = '700 11px ui-monospace, monospace'; ctx.textBaseline = 'bottom';
      ctx.textAlign = st.Q > 0 ? 'left' : 'right';
      ctx.fillStyle = st.Q > 0 ? '#D94F38' : '#3E4F6D';
      ctx.fillText('Q = ' + (st.Q > 0 ? '+' : '') + U.fmt(st.Q, 1) + ' MeV ' + (st.Q > 0 ? 'released' : 'absorbed'),
        st.Q > 0 ? x0 + w + 6 : x0 - w - 6, y0 - 3);
      ctx.textBaseline = 'alphabetic';
    }
    /* available KE as mint segment */
    if (st.canRun && st.shares) {
      var avail = st.available;
      var wa = Math.min(avail * scale, full * 0.66);
      ctx.fillStyle = '#9DD9C7';
      ctx.fillRect(x0, y0 + 2, wa, 6);
      ctx.font = '600 10px ui-monospace, monospace'; ctx.textAlign = 'left'; ctx.fillStyle = '#1E9E7B';
      ctx.fillText('kinetic energy shared by products: ' + U.fmt(avail, 1) + ' MeV', x0, y0 + 26);
    } else if (st.balanced && !st.canRun) {
      ctx.font = '600 10.5px Segoe UI, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#B07E00';
      ctx.fillText('raise projectile KE above ' + U.fmt(st.threshold, 2) + ' MeV to unlock this reaction', x0 + 6, y0 + 16);
    }
  }

  /* ---------------- quiz ---------------- */

  function renderQuiz() {
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Nuclear reactions — check your understanding',
      questions: [
        {
          q: 'In the reaction n + \u00b2\u00b3\u2075U \u2192 \u00b9\u2074\u2074Ba + \u2078\u2079Kr + 3n, the neutrons on the right',
          options: ['violate charge conservation because they are neutral', 'are required to balance the nucleon number: 1 + 235 = 144 + 89 + 3', 'carry no kinetic energy', 'are electrons in disguise'],
          answer: 1,
          explain: 'A is conserved: 236 = 236. Charge also balances (0 + 92 = 56 + 36 + 0). Those extra neutrons are the chain-reaction fuel \u2014 each can split another uranium-235 nucleus, which is what makes a reactor (or bomb) run.'
        },
        {
          q: 'A reaction has Q = \u22121.19 MeV (the Rutherford transmutation). This means',
          options: ['it releases 1.19 MeV', 'the products weigh less than the reactants', 'the reaction absorbs energy: the products weigh MORE, so the projectile must supply at least 1.19 MeV', 'the reaction is forbidden by charge conservation'],
          answer: 2,
          explain: 'Q = (m_initial \u2212 m_final)c\u00b2. Negative Q means the final rest mass is larger, so kinetic energy must be converted into mass. Rutherford\u2019s 5 MeV radium alphas had plenty to spare \u2014 try running the preset with the KE slider below 1.19 MeV and watch the alpha merely scatter.'
        },
        {
          q: 'Fusion of D + T releases about 17.6 MeV from 5 nucleons, while one fission releases about 200 MeV from 236 nucleons. Per nucleon,',
          options: ['fission wins by a factor of 20', 'fusion wins by a factor of about 4', 'they are equal', 'neither comparison is meaningful'],
          answer: 1,
          explain: 'Fusion: 17.6/5 \u2248 3.5 MeV per nucleon. Fission: 200/236 \u2248 0.85 MeV per nucleon. That is why stars fuse \u2014 light nuclei sit low on the B/A curve, so climbing toward iron pays far better per nucleon.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }
})(window.NERDLYY = window.NERDLYY || {});
