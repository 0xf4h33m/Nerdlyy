/* Nerdlyy — Unit Conversion Bench lab UI: factor-cancelling conversion visual. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.units, K = N.labkit;
  var LAB = 'unit-converter';

  var S = { cat: 'speed', value: 72, from: 'km/h', to: 'm/s' };
  var G = {};

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'cat', 'val', 'from', 'to', 'm-result', 'm-from', 'm-factor',
     'prefix-table', 'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    // category select
    if (G['cat']) {
      Object.keys(P.CATEGORIES).forEach(function (c) {
        var o = document.createElement('option');
        o.value = c; o.textContent = P.CATEGORIES[c].label + '  (base: ' + P.CATEGORIES[c].base + ')';
        G['cat'].appendChild(o);
      });
      G['cat'].value = S.cat;
      G['cat'].addEventListener('change', function () {
        S.cat = G['cat'].value;
        var us = P.CATEGORIES[S.cat].units;
        S.from = us[0].sym; S.to = us[Math.min(1, us.length - 1)].sym;
        fillUnits(); update();
      });
    }
    fillUnits();

    if (G['val']) {
      G['val'].addEventListener('input', function () {
        var v = parseFloat(G['val'].value);
        S.value = isFinite(v) ? v : 0;
        update();
      });
    }
    if (G['from']) G['from'].addEventListener('change', function () { S.from = G['from'].value; update(); });
    if (G['to']) G['to'].addEventListener('change', function () { S.to = G['to'].value; update(); });

    // trap buttons
    P.TRAPS.forEach(function (t, i) {
      var b = document.getElementById('trap-' + i);
      if (!b) return;
      b.addEventListener('click', function () {
        S.cat = t.cat; S.value = t.value; S.from = t.from; S.to = t.to;
        if (G['cat']) G['cat'].value = t.cat;
        fillUnits();
        if (G['val']) G['val'].value = String(t.value);
        update();
        U.toast('Trap loaded \u2014 watch the factors cancel.', 'info');
      });
    });

    // prefix table
    if (G['prefix-table']) {
      G['prefix-table'].innerHTML =
        '<tr><th class="txt">Prefix</th><th>Symbol</th><th>Multiplier</th><th>Example</th></tr>' +
        P.PREFIXES.map(function (p) {
          var ex = p.exp === 0 ? '1 m' :
            (p.exp > 0 ? '1 ' + p.sym + 'm = 10<sup>' + p.exp + '</sup> m' : '1 ' + p.sym + 'm = 10<sup>' + p.exp + '</sup> m');
          return '<tr><td class="txt">' + p.name + '</td><td>' + (p.sym || '—') + '</td><td>10<sup>' + p.exp + '</sup></td><td>' + ex + '</td></tr>';
        }).join('');
    }

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return { actual: 30, unit: 'm/s', digits: 1, note: '108 km/h \u00f7 3.6 = 30 m/s \u2014 or in full: 108 \u00d7 (1000 m / 1 km) \u00d7 (1 h / 3600 s).' };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Units & prefixes \u2014 check your understanding',
        questions: [
          {
            q: 'A car travels at 54 km/h. In m/s this is',
            options: ['15 m/s', '19.4 m/s', '5.4 m/s', '150 m/s'],
            answer: 0,
            explain: 'Divide by 3.6: 54/3.6 = 15 m/s. Writing (1000 m / 1 km)(1 h / 3600 s) shows why: the kilometres and hours cancel.'
          },
          {
            q: 'A solar panel is listed as 1.6 m\u00b2. Its area in cm\u00b2 is',
            options: ['160 cm\u00b2', '1.6\u00d710\u2074 cm\u00b2', '0.016 cm\u00b2', '1.6\u00d710\u00b2 cm\u00b2'],
            answer: 1,
            explain: '1 m\u00b2 = 10\u2074 cm\u00b2 (a metre is 100 cm, and the factor squares with the unit). So 1.6 m\u00b2 = 1.6\u00d710\u2074 cm\u00b2 \u2014 16,000 cm\u00b2.'
          },
          {
            q: 'Which prefix pair differs by a factor of 10\u2079?',
            options: ['mega and kilo', 'kilo and micro', 'giga and milli', 'pico and nano'],
            answer: 1,
            explain: 'kilo = 10\u00b3 and micro = 10\u207b\u2076, so the ratio is 10\u00b3\u207b\u207d\u207b\u2076\u207e = 10\u2079. Mega/kilo and pico/nano differ by 10\u00b3; giga/milli by 10\u00b9\u00b2.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('resize', draw);
    update();
  });

  function fillUnits() {
    [G['from'], G['to']].forEach(function (sel) {
      if (!sel) return;
      sel.innerHTML = '';
      P.CATEGORIES[S.cat].units.forEach(function (u) {
        var o = document.createElement('option');
        o.value = u.sym; o.textContent = u.sym + (u.name ? ' — ' + u.name : '');
        sel.appendChild(o);
      });
    });
    if (G['from']) G['from'].value = S.from;
    if (G['to']) G['to'].value = S.to;
  }

  function update() {
    var r = P.convert(S.cat, S.value, S.from, S.to);
    if (G['m-from']) G['m-from'].textContent = U.fmt(S.value, 4) + ' ' + S.from;
    if (G['m-result']) G['m-result'].innerHTML = r.ok ? U.fmt(r.value, 6) + ' <span class="unit">' + S.to + '</span>' : '—';
    if (G['m-factor']) {
      var prod = r.chain.length ? r.chain.reduce(function (a, s) { return a * s.factor; }, 1) : 1;
      G['m-factor'].textContent = r.trivial ? 'same unit' : '\u00d7 ' + U.fmt(prod, 6);
    }
    if (G['sim-badge']) G['sim-badge'].textContent = P.CATEGORIES[S.cat].label + ' \u00b7 ' + (r.ok ? U.fmt(r.value, 4) + ' ' + S.to : 'invalid');
    draw(r);
  }

  /* ---------------- canvas: the cancelling sentence ---------------- */
  var INK = '#172747', CORAL = '#FF6B50', MUT = '#3E4F6D', LINE = '#E7E1D5', MINT = '#9DD9C7';

  function draw(r) {
    var cv = G['sim-canvas'];
    if (!cv) return;
    if (!r) r = P.convert(S.cat, S.value, S.from, S.to);
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, 8, 8, W - 16, H - 16, 14); ctx.fill();
    ctx.strokeStyle = LINE; ctx.lineWidth = 1.5; roundRect(ctx, 8, 8, W - 16, H - 16, 14); ctx.stroke();

    ctx.textBaseline = 'middle';
    var fs = 17;
    ctx.font = '600 ' + fs + 'px ui-monospace, Consolas, monospace';

    // build token list: {kind:'text'|'frac'|'op', ...}
    var tokens = [];
    var eliminated = r.chain.map(function (st) { return st.cancel[0]; }); // from-side units that cancel
    tokens.push({ kind: 'text', text: fmtNum(S.value) + ' ' + S.from, strike: eliminated });
    r.chain.forEach(function (st) {
      tokens.push({ kind: 'op', text: '\u00d7' });
      var parts = st.text.replace(/^\(|\)$/g, '').split(' / ');
      // the eliminated unit sits in the fraction BOTTOM for numerator steps, TOP for denominator steps
      var elimInBottom = parts[1].indexOf(st.cancel[0]) >= 0;
      tokens.push({
        kind: 'frac', top: parts[0], bottom: parts[1],
        strikeTop: elimInBottom ? null : st.cancel[0],
        strikeBottom: elimInBottom ? st.cancel[0] : null
      });
    });
    tokens.push({ kind: 'op', text: '=' });
    tokens.push({ kind: 'text', text: (r.ok ? fmtNum(r.value) : '—') + ' ' + S.to, hl: true });

    // measure
    function wOf(t) {
      if (t.kind === 'op') return ctx.measureText(t.text).width + 14;
      if (t.kind === 'frac') return Math.max(ctx.measureText(t.top).width, ctx.measureText(t.bottom).width) + 18;
      return ctx.measureText(t.text).width + 8;
    }
    var total = tokens.reduce(function (a, t) { return a + wOf(t); }, 0);
    while (total > W - 60 && fs > 11) {
      fs -= 1;
      ctx.font = '600 ' + fs + 'px ui-monospace, Consolas, monospace';
      total = tokens.reduce(function (a, t) { return a + wOf(t); }, 0);
    }

    var x = (W - total) / 2;
    var cy = H / 2;
    tokens.forEach(function (t) {
      var w = wOf(t);
      if (t.kind === 'op') {
        ctx.fillStyle = MUT;
        ctx.textAlign = 'center';
        ctx.fillText(t.text, x + w / 2, cy);
      } else if (t.kind === 'frac') {
        ctx.fillStyle = INK;
        ctx.textAlign = 'center';
        ctx.fillText(t.top, x + w / 2, cy - fs * 0.75);
        ctx.fillText(t.bottom, x + w / 2, cy + fs * 0.75);
        ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(x + 3, cy); ctx.lineTo(x + w - 3, cy); ctx.stroke();
        // cancellation strikes on the eliminated units
        if (t.strikeTop) strikeUnit(ctx, t.top, x + w / 2, cy - fs * 0.75, fs, t.strikeTop);
        if (t.strikeBottom) strikeUnit(ctx, t.bottom, x + w / 2, cy + fs * 0.75, fs, t.strikeBottom);
      } else {
        ctx.fillStyle = t.hl ? CORAL : INK;
        ctx.textAlign = 'left';
        ctx.fillText(t.text, x + 4, cy);
        if (t.strike && t.strike.length) {
          // strike through the cancelled unit words inside the string
          t.strike.forEach(function (u) { strikeUnit(ctx, t.text, x + 4, cy, fs, u); });
        }
      }
      x += w;
    });

    // caption
    ctx.textAlign = 'center';
    ctx.fillStyle = MUT; ctx.font = '12.5px Segoe UI, system-ui, sans-serif';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(r.chain.length ? 'cancelled units struck through in coral' : 'same unit \u2014 nothing to cancel', W / 2, H - 20);
  }

  function unitsOf(sym) {
    // split a compound symbol into elementary units for striking
    return sym.split('/').map(function (s) { return s.trim(); });
  }

  /** draw a coral strike through the last occurrence of unit u inside text drawn at (x, y). */
  function strikeUnit(ctx, text, cx, cy, fs, u) {
    var idx = text.indexOf(u);
    if (idx < 0) return;
    var before = text.slice(0, idx);
    var wAll = ctx.measureText(text).width;
    var wBefore = ctx.measureText(before).width;
    var wU = ctx.measureText(text.slice(idx, idx + u.length)).width;
    var left = cx - wAll / 2 + wBefore;
    ctx.strokeStyle = CORAL; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(left - 1, cy);
    ctx.lineTo(left + wU + 1, cy);
    ctx.stroke();
  }

  function fmtNum(v) {
    if (Math.abs(v) >= 1e6 || (Math.abs(v) < 1e-3 && v !== 0)) {
      var e = Math.floor(Math.log10(Math.abs(v)));
      var m = v / Math.pow(10, e);
      return (Math.round(m * 100) / 100) + '\u00d710' + supText(e);
    }
    return String(Math.round(v * 1e6) / 1e6);
  }
  var SUPC = { '-': '\u207b', 0: '\u2070', 1: '\u00b9', 2: '\u00b2', 3: '\u00b3', 4: '\u2074', 5: '\u2075', 6: '\u2076', 7: '\u2077', 8: '\u2078', 9: '\u2079' };
  function supText(n) {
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
