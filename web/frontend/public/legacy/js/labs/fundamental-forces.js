/* Nerdlyy — Fundamental Forces Lab. Compare the four interactions by
   strength (log scale), range (log-distance axis with an animated range
   probe) and mediator; then play "which force rules this?" over everyday
   and nuclear phenomena. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.fundamentalForces, K = N.labkit;
  var LAB = 'fundamental-forces';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var ORDER = ['strong', 'em', 'weak', 'gravity'];
  var S = {
    selected: 'strong',
    phase: 'idle', running: false, probe: 0, t: 0,   /* probe: 0..1 along the range axis */
    deck: [], phenIndex: -1, phen: null, phenAnswered: false,
    score: { asked: 0, right: 0 }
  };
  var G = {}, loop;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'force-row', 'm-name', 'm-strength', 'm-range', 'm-mediator', 'm-acts', 'm-story',
     'run', 'pause', 'reset', 'phen-start', 'phen-q', 'phen-buttons', 'phen-result', 'phen-next',
     'm-asked', 'm-right', 'predict-input', 'predict-btn', 'predict-result',
     'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    buildForceButtons();
    selectForce('strong');

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        S.t += dt;
        S.probe = Math.min(1, S.probe + dt / (REDUCED ? 1.5 : 4));
        if (S.probe >= 1) { S.phase = 'done'; return false; }
        return true;
      },
      draw: draw,
      onDone: function () { S.running = false; setBtns('done'); draw(); }
    });

    var btns = K.runButtons({
      onRun: function () {
        S.phase = 'running'; S.running = true; S.probe = 0; S.t = 0;
        loop.start(); setBtns('running');
      },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else if (S.phase === 'running') { S.running = true; loop.start(); }
        setBtns(S.running ? 'running' : 'paused');
      },
      onReset: function () {
        loop.stop(); S.phase = 'idle'; S.running = false; S.probe = 0; S.t = 0;
        setBtns('idle'); draw();
      }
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

    if (G['phen-start']) G['phen-start'].addEventListener('click', function () {
      if (!S.deck.length) S.deck = shuffled(P.phenomenonDeck());
      nextPhenomenon();
    });
    if (G['phen-next']) G['phen-next'].addEventListener('click', nextPhenomenon);
    updatePhenScore();

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: P.ordersOfMagnitude('strong', 'gravity'), unit: 'orders of magnitude', digits: 0,
          note: 'strong/gravity = 1 / 10\u207b\u00b3\u2078 = 10\u00b3\u2078. Electromagnetism sits 2 orders below the strong force, the weak force 4 more below that \u2014 and gravity another 32 orders below the weak one. The weakest and strongest forces in nature differ by 38 factors of ten.'
        };
      }
    });

    if (G['quiz-box']) renderQuiz();
    window.addEventListener('pagehide', function () { loop.stop(); });
    window.addEventListener('resize', draw);
    draw();
  });

  /* ---------------- force selector ---------------- */

  function buildForceButtons() {
    if (!G['force-row']) return;
    G['force-row'].innerHTML = '';
    ORDER.forEach(function (id) {
      var f = P.FORCES[id];
      var b = U.el('button', { 'class': 'btn btn-ghost btn-sm', type: 'button', 'data-force': id },
        '<span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:' + f.color + ';margin-right:6px"></span>' + f.name);
      b.addEventListener('click', function () { selectForce(id); });
      G['force-row'].appendChild(b);
    });
  }

  function selectForce(id) {
    S.selected = id;
    var f = P.FORCES[id];
    Array.prototype.forEach.call(G['force-row'].querySelectorAll('button'), function (b) {
      b.className = 'btn ' + (b.getAttribute('data-force') === id ? 'btn-ink' : 'btn-ghost') + ' btn-sm';
    });
    if (G['m-name']) {
      G['m-name'].textContent = f.name;
      G['m-strength'].innerHTML = strengthLabel(f.strength) + ' <span class="unit">of the strong force</span>';
      G['m-range'].innerHTML = f.range === Infinity ? '\u221e <span class="unit">(falls as 1/r\u00b2)</span>' : U.sci(f.range, 0) + ' <span class="unit">m</span>';
      G['m-mediator'].textContent = f.mediator;
      G['m-acts'].textContent = f.actsOn;
      G['m-story'].textContent = f.story;
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = f.name + ' \u00b7 ' + strengthLabel(f.strength) +
        ' \u00b7 range ' + f.rangeLabel + (S.running ? ' \u00b7 probe running' : '');
    }
    draw();
  }

  function strengthLabel(s) {
    if (s === 1) return '1';
    var exp = Math.abs(Math.round(Math.log10(s)));
    var sup = String(exp).split('').map(function (d) {
      return { '0': '\u2070', '1': '\u00b9', '2': '\u00b2', '3': '\u00b3', '4': '\u2074', '5': '\u2075', '6': '\u2076', '7': '\u2077', '8': '\u2078', '9': '\u2079' }[d];
    }).join('');
    return '10\u207b' + sup;
  }

  /* ---------------- phenomenon quiz mode ---------------- */

  function shuffled(a) {
    var arr = a.slice(), i, j, t;
    for (i = arr.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    return arr;
  }

  function nextPhenomenon() {
    if (!S.deck.length) {
      S.deck = shuffled(P.phenomenonDeck());
      if (G['phen-result']) G['phen-result'].innerHTML = '<span class="badge badge-ok">Deck finished</span> Re-shuffling the phenomena.';
    }
    var id = S.deck.pop();
    S.phen = P.governs(id);
    S.phenAnswered = false;
    if (G['phen-q']) G['phen-q'].textContent = S.phen.q;
    if (G['phen-result']) G['phen-result'].innerHTML = '<span class="muted">Pick the force that does the ruling.</span>';
    if (G['phen-next']) G['phen-next'].style.display = 'none';
    buildPhenButtons();
    if (G['phen-start']) G['phen-start'].style.display = 'none';
  }

  function buildPhenButtons() {
    if (!G['phen-buttons']) return;
    G['phen-buttons'].innerHTML = '';
    ORDER.forEach(function (id) {
      var f = P.FORCES[id];
      var b = U.el('button', { 'class': 'btn btn-ghost btn-sm', type: 'button' }, f.name);
      b.addEventListener('click', function () { answerPhen(id); });
      G['phen-buttons'].appendChild(b);
    });
  }

  function answerPhen(id) {
    if (!S.phen || S.phenAnswered) return;
    S.phenAnswered = true;
    S.score.asked++;
    var right = id === S.phen.force;
    if (right) S.score.right++;
    if (G['phen-result']) {
      G['phen-result'].innerHTML =
        (right
          ? '<span class="badge badge-ok">Correct</span> '
          : '<span class="badge badge-plan">Not this one</span> It is <strong>' + S.phen.name + '</strong>. ') +
        '<span class="muted small">' + S.phen.why + '</span>';
    }
    Array.prototype.forEach.call(G['phen-buttons'].querySelectorAll('button'), function (b, i) {
      b.disabled = true;
      if (ORDER[i] === S.phen.force) b.className = 'btn btn-ink btn-sm';
    });
    if (G['phen-next']) G['phen-next'].style.display = '';
    updatePhenScore();
    U.toast(right ? 'Ruled by the ' + S.phen.name + '.' : 'Ruled by the ' + S.phen.name + ' — read why.', right ? 'ok' : 'info');
  }

  function updatePhenScore() {
    if (G['m-asked']) {
      G['m-asked'].innerHTML = S.score.asked + ' <span class="unit">asked</span>';
      G['m-right'].innerHTML = S.score.right + ' <span class="unit">correct</span>' +
        (S.score.asked ? ' <span class="unit">(' + Math.round(100 * S.score.right / S.score.asked) + '%)</span>' : '');
    }
  }

  /* ---------------- drawing ---------------- */

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var padL = 118, padR = 14;
    var strengthTop = 34, strengthH = (H * 0.5 - strengthTop - 10);
    var rangeTop = H * 0.5 + 16, rangeH = H - rangeTop - 34;

    /* ---- strength panel ---- */
    ctx.font = '700 12px Segoe UI, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#172747';
    ctx.fillText('Relative strength (log scale, proton\u2013proton at ~1 fm)', padL, 20);

    var rowH = strengthH / 4;
    ORDER.forEach(function (id, i) {
      var f = P.FORCES[id];
      var y = strengthTop + i * rowH + rowH / 2;
      var dim = S.selected !== id;
      ctx.globalAlpha = dim ? 0.32 : 1;
      ctx.font = '600 11.5px Segoe UI, sans-serif'; ctx.textAlign = 'right'; ctx.fillStyle = '#172747';
      ctx.fillText(f.name, padL - 10, y + 4);
      var orders = (Math.log10(f.strength) + 38) / 38;   /* fraction of the 38-decade ladder */
      var barW = Math.max(3, orders * (W - padL - padR - 64));
      ctx.fillStyle = f.color;
      ctx.fillRect(padL, y - 7, barW, 14);
      ctx.font = '700 11px ui-monospace, monospace'; ctx.textAlign = 'left'; ctx.fillStyle = '#172747';
      ctx.fillText(strengthLabel(f.strength), padL + barW + 8, y + 4);
      ctx.globalAlpha = 1;
    });
    ctx.font = '10px Segoe UI, sans-serif'; ctx.fillStyle = '#4A5A75'; ctx.textAlign = 'left';
    ctx.fillText('full bar = the strong force; each tick of length is one order of magnitude', padL, strengthTop + strengthH + 2);

    /* ---- range panel ---- */
    ctx.font = '700 12px Segoe UI, sans-serif'; ctx.fillStyle = '#172747';
    ctx.fillText('Reach of each force (log distance scale)', padL, rangeTop - 16);

    var axY = rangeTop + 6;
    var axW = W - padL - padR;
    function X(exp) { return padL + (exp + 18) / 18 * axW; }   /* 10^-18 m .. 10^0 m */
    /* axis */
    ctx.strokeStyle = '#4A5A75'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(padL, axY); ctx.lineTo(padL + axW, axY); ctx.stroke();
    [[-18, '10\u207b\u00b9\u2078 m'], [-15, '10\u207b\u00b9\u2075 m'], [-10, '10\u207b\u00b9\u2070 m'], [-5, '10\u207b\u2075 m'], [0, '1 m']].forEach(function (t) {
      ctx.beginPath(); ctx.moveTo(X(t[0]), axY); ctx.lineTo(X(t[0]), axY + 4); ctx.stroke();
      ctx.font = '9.5px ui-monospace, monospace'; ctx.fillStyle = '#4A5A75'; ctx.textAlign = 'center';
      ctx.fillText(t[1], X(t[0]), axY + 15);
    });
    /* scale references */
    ctx.font = '9.5px Segoe UI, sans-serif'; ctx.fillStyle = '#B0B8C6'; ctx.textAlign = 'center';
    ctx.fillText('proton', X(-15), axY - 8); ctx.fillText('atom', X(-10), axY - 8);

    /* probe position in exponent units */
    var probeExp = -18 + S.probe * 18;
    ORDER.forEach(function (id, i) {
      var f = P.FORCES[id];
      var y = axY + 30 + i * ((rangeH - 30) / 4) + 8;
      var dim = S.selected !== id;
      var dead = false;
      if (S.phase !== 'idle' && f.range !== Infinity && f.range > 0) {
        dead = Math.log10(f.range) < probeExp;
      }
      ctx.globalAlpha = dim ? 0.32 : (dead ? 0.25 : 1);
      ctx.font = '600 11px Segoe UI, sans-serif'; ctx.textAlign = 'right'; ctx.fillStyle = '#172747';
      ctx.fillText(f.name, padL - 10, y + 4);
      var xEnd;
      if (f.range === Infinity) {
        xEnd = padL + axW - 8;
        ctx.strokeStyle = f.color; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(xEnd, y); ctx.stroke();
        /* arrowhead for the infinite reach */
        ctx.fillStyle = f.color;
        ctx.beginPath(); ctx.moveTo(xEnd + 8, y); ctx.lineTo(xEnd, y - 5); ctx.lineTo(xEnd, y + 5); ctx.closePath(); ctx.fill();
        ctx.font = '700 12px ui-monospace, monospace'; ctx.textAlign = 'left';
        ctx.fillText('\u221e', Math.min(xEnd + 12, W - 14), y + 4);
      } else {
        xEnd = X(Math.log10(f.range));
        ctx.strokeStyle = f.color; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(Math.max(padL + 2, xEnd), y); ctx.stroke();
        ctx.beginPath(); ctx.arc(Math.max(padL + 2, xEnd), y, 3.5, 0, Math.PI * 2); ctx.fillStyle = f.color; ctx.fill();
        ctx.font = '600 10px ui-monospace, monospace'; ctx.textAlign = 'left'; ctx.fillStyle = '#3E4F6D';
        ctx.fillText(f.rangeLabel, Math.max(padL + 2, xEnd) + 8, y + 4);
      }
      ctx.globalAlpha = 1;
    });

    /* the range probe */
    if (S.phase !== 'idle') {
      var px = X(probeExp);
      ctx.strokeStyle = '#B07E00'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(px, rangeTop - 8); ctx.lineTo(px, H - 30); ctx.stroke();
      ctx.font = '600 10px ui-monospace, monospace'; ctx.textAlign = 'left'; ctx.fillStyle = '#B07E00';
      ctx.fillText('probe at ' + U.sci(Math.pow(10, probeExp), 1) + ' m', Math.min(px + 6, W - 120), rangeTop - 12);
      ctx.font = '10px Segoe UI, sans-serif'; ctx.fillStyle = '#3E4F6D'; ctx.textAlign = 'center';
      ctx.fillText('forces fade to nothing once the probe passes their range', padL + axW / 2, H - 14);
    }

    if (G['sim-badge'] && S.phase === 'idle') selectBadgeOnly();
  }

  function selectBadgeOnly() {
    var f = P.FORCES[S.selected];
    if (G['sim-badge']) {
      G['sim-badge'].textContent = f.name + ' \u00b7 ' + strengthLabel(f.strength) +
        ' \u00b7 range ' + f.rangeLabel + (S.running ? ' \u00b7 probe running' : '');
    }
  }

  /* ---------------- quiz ---------------- */

  function renderQuiz() {
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Fundamental forces — check your understanding',
      questions: [
        {
          q: 'Beta decay (n \u2192 p + e\u207b + \u03bd\u0304) is ruled by which force?',
          options: ['the strong force, because it lives in the nucleus', 'the weak force, the only one that can change quark flavour', 'electromagnetism, because an electron is emitted', 'gravity, because mass is lost'],
          answer: 1,
          explain: 'Turning a down quark into an up quark \u2014 which is what converts a neutron into a proton \u2014 requires the weak interaction. The strong force binds quarks but never changes their flavour; that flavour-changing monopoly is why the weak force exists in the story of matter.'
        },
        {
          q: 'Gravity is 10\u207b\u00b3\u2078 of the strong force, yet it rules planets and galaxies because',
          options: ['it switches off the other forces at large distances', 'mass comes in one sign, so gravity never cancels and always adds up', 'it is the fastest force', 'planets have no electric charge or nuclear matter'],
          answer: 1,
          explain: 'Positive and negative charges cancel to neutrality, and color confines itself inside nucleons \u2014 but mass has only one sign. Between two protons gravity is absurdly outmatched; between two planets it is essentially the only force left standing.'
        },
        {
          q: 'Which statement about ranges is correct?',
          options: ['all four forces have unlimited range', 'the weak force has the shortest reach, about 10\u207b\u00b9\u2078 m \u2014 a thousandth of a proton', 'the strong force reaches across an entire atom', 'electromagnetism stops at about 10\u207b\u00b9\u2075 m'],
          answer: 1,
          explain: 'The weak force\u2019s W and Z mediators are massive (~80\u201391 GeV/c\u00b2), so the force dies within ~10\u207b\u00b9\u2078 m. The strong force reaches ~10\u207b\u00b9\u2075 m (about one proton). Electromagnetism and gravity, with massless mediators, fall off as 1/r\u00b2 but never reach zero.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }
})(window.NERDLYY = window.NERDLYY || {});
