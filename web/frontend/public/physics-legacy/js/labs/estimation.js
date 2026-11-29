/* Nerdlyy — Estimation Lab (Fermi Problems) UI: per-factor sliders + verdict chart. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.fermi, K = N.labkit;
  var LAB = 'estimation';

  var S = { pid: 'classroom-air', values: {} };
  var G = {};

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'sliders-box', 'fixed-box', 'q-title', 'q-text',
     'm-estimate', 'm-accepted', 'm-order', 'verdict-line', 'partials-box',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    P.PROBLEMS.forEach(function (p) {
      var b = document.getElementById('prob-' + p.id);
      if (b) b.addEventListener('click', function () {
        S.pid = p.id;
        P.PROBLEMS.forEach(function (q) {
          var bb = document.getElementById('prob-' + q.id);
          if (bb) bb.className = 'btn ' + (q.id === p.id ? 'btn-primary' : 'btn-ghost');
        });
        buildProblem();
      });
    });

    var rs = document.getElementById('reset-factors');
    if (rs) rs.addEventListener('click', function () { buildProblem(); U.toast('Factors reset to defaults.', 'info'); });

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return { actual: 288, unit: 'kg', digits: 0, note: 'V = 10 \u00d7 8 \u00d7 3 = 240 m\u00b3, then m = \u03c1V = 1.2 \u00d7 240 = 288 kg \u2014 the air in a classroom outweighs three adults.' };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Estimation \u2014 check your understanding',
        questions: [
          {
            q: 'A Fermi estimate is judged successful when it lands',
            options: ['within 1% of the accepted value', 'within a factor of 10 of the accepted value', 'within a factor of 1000', 'exactly on a power of ten'],
            answer: 1,
            explain: 'Fermi estimates round every factor to one digit, so the honest claim is the order of magnitude: a factor-of-10 bracket on either side. Better agreement is welcome but not the standard.'
          },
          {
            q: 'Your careful calculation says a cyclist outputs 3\u00d710\u2074 W; your estimate says 3\u00d710\u00b2 W. You should',
            options: ['trust the calculation', 'audit the calculation \u2014 two orders of magnitude disagreement signals an error', 'average the two', 'trust the estimate'],
            answer: 1,
            explain: 'A factor of 100 gap is almost certainly a slipped exponent or unit in the detailed work. Elite cyclists sustain about 400 W; the estimate\u2019s job is exactly this audit.'
          },
          {
            q: 'Which chain correctly estimates the mass of air in a room?',
            options: ['room volume \u00d7 air density', 'room area \u00d7 air density', 'room volume \u00f7 air density', 'room volume \u00d7 air pressure'],
            answer: 0,
            explain: 'Units draw the factorization: kg = m\u00b3 \u00d7 kg/m\u00b3. Volume times density \u2014 the units literally assemble the estimate.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('resize', draw);
    buildProblem();
  });

  function buildProblem() {
    var p = P.problemById(S.pid);
    S.values = P.defaults(S.pid);
    if (G['q-title']) G['q-title'].textContent = p.title;
    if (G['q-text']) G['q-text'].textContent = p.question;

    // build sliders
    if (G['sliders-box']) {
      G['sliders-box'].innerHTML = '';
      p.factors.forEach(function (f) {
        var lab = U.el('label', { 'class': 'field', 'for': 'sl-' + f.id });
        lab.innerHTML =
          '<span class="field-label"><span class="name">' + U.esc(f.label) + '</span><span class="val" id="sl-' + f.id + '-val"></span></span>' +
          '<input type="range" id="sl-' + f.id + '" min="' + f.min + '" max="' + f.max + '" step="' + f.step + '" value="' + f.def + '">';
        G['sliders-box'].appendChild(lab);
        K.bindSlider('sl-' + f.id, function (v) {
          S.values[f.id] = v;
          update();
        }, function (v) { return U.fmt(v, 2) + ' ' + f.unit; });
      });
    }

    // fixed factors
    if (G['fixed-box']) {
      G['fixed-box'].innerHTML = (p.fixed || []).map(function (fx) {
        return '<span class="badge badge-info">' + U.esc(fx.label) + ' = ' + U.fmt(fx.value, 0) + ' (' + U.esc(fx.note) + ')</span>';
      }).join(' ');
      G['fixed-box'].style.display = (p.fixed || []).length ? '' : 'none';
    }
    update();
  }

  function update() {
    var p = P.problemById(S.pid);
    var est = p.compute(S.values);
    var acc = P.accepted(S.pid);
    var v = P.verdict(est, acc);

    if (G['m-estimate']) G['m-estimate'].innerHTML = U.fmt(est, est >= 1e5 ? 0 : 1) + ' <span class="unit">' + p.unit + '</span>';
    if (G['m-accepted']) G['m-accepted'].innerHTML = U.fmt(acc, acc >= 1e5 ? 0 : 1) + ' <span class="unit">' + p.unit + '</span>';
    if (G['m-order']) G['m-order'].innerHTML = '10<sup>' + P.order(est) + '</sup> ' + p.unit;
    if (G['verdict-line']) {
      var cls = v.tier === 'spot' ? 'badge-ok' : v.tier === 'good' ? 'badge-info' : 'badge-plan';
      G['verdict-line'].innerHTML = '<span class="badge ' + cls + '">' + (v.tier === 'spot' ? 'Spot on' : v.tier === 'good' ? 'Within factor of 10' : 'Outside bracket') + '</span> ' +
        '<span class="small">' + v.message + '</span>';
    }

    // partial products
    if (G['partials-box']) {
      var rows = [];
      p.factors.forEach(function (f, i) {
        var vv = S.values[f.id];
        if (!isFinite(vv)) return;
        if (p.id === 'moon-steps') {
          if (i === 0) { rows.push(f.label + ' = ' + U.fmt(vv, 2) + ' ' + f.unit); }
          else rows.push('\u00f7 ' + f.label + ' = ' + U.fmt(vv, 2) + ' ' + f.unit);
        } else {
          rows.push((rows.length ? '\u00d7 ' : '') + f.label + ' = ' + U.fmt(vv, 2) + ' ' + f.unit);
        }
      });
      (p.fixed || []).forEach(function (fx) {
        rows.push('\u00d7 ' + fx.label + ' = ' + U.fmt(fx.value, 0));
      });
      var finalEst = est;
      var chainStr = rows.join('  ');
      G['partials-box'].innerHTML =
        '<div class="kv"><div class="k">Factor chain</div><div class="v" style="font-size:13.5px">' + U.esc(chainStr) + '</div></div>' +
        '<div class="kv hl"><div class="k">Running estimate</div><div class="v">' + U.fmt(finalEst, finalEst >= 1e5 ? 0 : 1) + ' <span class="unit">' + p.unit + '</span></div></div>' +
        '<div class="kv"><div class="k">Accepted estimate</div><div class="v">' + U.fmt(acc, acc >= 1e5 ? 0 : 1) + ' ' + p.unit + ' <span class="muted small">(' + U.esc(p.acceptedNote) + ')</span></div></div>';
    }

    if (G['sim-badge']) {
      G['sim-badge'].textContent = p.title + ' \u00b7 ' + U.fmt(est, est >= 1e5 ? 0 : 1) + ' ' + p.unit + ' vs accepted ' + U.fmt(acc, acc >= 1e5 ? 0 : 1);
    }
    draw(est, acc, v);
  }

  /* ---------------- canvas: estimate vs accepted on a log scale ---------------- */
  var INK = '#172747', CORAL = '#FF6B50', MUT = '#3E4F6D', LINE = '#E7E1D5', MINT = '#9DD9C7';

  function draw(est, acc, v) {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var p = P.problemById(S.pid);
    if (est == null) { est = p.compute(S.values); acc = P.accepted(S.pid); v = P.verdict(est, acc); }
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, 8, 8, W - 16, H - 16, 14); ctx.fill();
    ctx.strokeStyle = LINE; ctx.lineWidth = 1.5; roundRect(ctx, 8, 8, W - 16, H - 16, 14); ctx.stroke();

    var c = Math.log10(acc);
    var LO = c - 2.2, HI = c + 2.2;
    var padL = 70, padR = 40;
    var axisY = H * 0.58;
    function X(lg) { return padL + (lg - LO) / (HI - LO) * (W - padL - padR); }

    // factor-of-10 band around accepted
    ctx.fillStyle = 'rgba(157, 217, 199, 0.35)';
    var bx1 = X(c - 1), bx2 = X(c + 1);
    ctx.fillRect(bx1, 42, bx2 - bx1, axisY - 42);
    ctx.strokeStyle = MINT; ctx.lineWidth = 1.2;
    ctx.strokeRect(bx1, 42, bx2 - bx1, axisY - 42);
    ctx.fillStyle = '#1E9E7B'; ctx.font = '600 11.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('factor-of-10 bracket (accepted \u00f710 \u2026 \u00d710)', (bx1 + bx2) / 2, 56);

    // axis
    ctx.strokeStyle = '#C6CEDC'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(padL - 20, axisY); ctx.lineTo(W - 20, axisY); ctx.stroke();
    ctx.font = '10.5px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (var e = Math.ceil(LO); e <= Math.floor(HI); e++) {
      var x = X(e);
      ctx.strokeStyle = 'rgba(23,39,71,.18)';
      ctx.beginPath(); ctx.moveTo(x, axisY - 4); ctx.lineTo(x, axisY + 4); ctx.stroke();
      ctx.fillStyle = MUT;
      ctx.fillText('10' + supTxt(e), x, axisY + 8);
    }
    ctx.fillStyle = MUT; ctx.font = '600 11.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(p.unit + ' (log scale)', padL - 14, axisY - 46);

    // accepted marker (ink line + label)
    var xa = X(c);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(xa, axisY - 22); ctx.lineTo(xa, axisY + 2); ctx.stroke();
    ctx.fillStyle = INK; ctx.font = '600 12.5px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('accepted', xa, axisY + 44);
    ctx.fillText(fmtL(acc), xa, axisY + 60);

    // estimate marker (coral triangle)
    var lg = Math.log10(Math.max(est, 1e-12));
    var xe = U.clamp(X(lg), padL - 20, W - 20);
    var off = lg < LO || lg > HI;
    ctx.fillStyle = CORAL;
    ctx.beginPath();
    ctx.moveTo(xe, axisY - 10); ctx.lineTo(xe - 7, axisY - 24); ctx.lineTo(xe + 7, axisY - 24); ctx.closePath();
    ctx.fill();
    ctx.font = '700 13px ui-monospace, Consolas, monospace';
    ctx.fillText(off ? 'your estimate (off scale)' : 'your estimate', xe, axisY - 32);
    ctx.font = '700 12.5px ui-monospace, Consolas, monospace';
    if (!off) ctx.fillText(fmtL(est), xe, axisY - 46 > 66 ? axisY - 46 : 66);

    // verdict strip
    ctx.textAlign = 'left';
    ctx.fillStyle = v.tier === 'out' ? '#D63A3A' : '#1E9E7B';
    ctx.font = '700 14px Segoe UI, system-ui, sans-serif';
    ctx.fillText(v.tier === 'spot' ? 'Spot on' : v.tier === 'good' ? 'Good Fermi estimate' : 'Outside the bracket', 28, H - 40);
    ctx.fillStyle = MUT; ctx.font = '12.5px Segoe UI, system-ui, sans-serif';
    ctx.fillText('ratio to accepted: ' + (isFinite(v.ratio) ? U.fmt(v.ratio, 2) : '—') + ' \u00b7 order of magnitude: 10' + supTxt(P.order(est) == null ? 0 : P.order(est)), 28, H - 22);
  }

  function fmtL(v) {
    return P.fmtNum(v);
  }
  var SUPC = { '-': '\u207b', 0: '\u2070', 1: '\u00b9', 2: '\u00b2', 3: '\u00b3', 4: '\u2074', 5: '\u2075', 6: '\u2076', 7: '\u2077', 8: '\u2078', 9: '\u2079' };
  function supTxt(n) {
    var neg = n < 0 ? SUPC['-'] : '';
    return neg + String(Math.abs(n)).split('').map(function (c) { return SUPC[c]; }).join('');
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
})(window.NERDLYY = window.NERDLYY || {});
