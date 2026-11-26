/* Nerdlyy — Flashcards page: spaced repetition (SM-2 lite).
   Decks come from js/data/flashcards.js; scheduling state lives in the
   progress document (flashcards: {id: {ease, interval, reps, due}}) and
   syncs to the cloud for signed-in students. Each review earns XP. */
(function (N) {
  'use strict';
  var U = N.utils;

  var deck = 'all';
  var queue = [];
  var current = null;
  var flipped = false;

  document.addEventListener('DOMContentLoaded', function () {
    var D = N.flashcards;
    if (!D) return;
    var sel = document.getElementById('fc-deck');
    var stage = document.getElementById('fc-stage');
    var actions = document.getElementById('fc-actions');
    var nextBtn = document.getElementById('fc-next');
    if (!sel || !stage) return;

    /* deck picker */
    var optAll = U.el('option', { value: 'all', text: 'All chapters (due first)' });
    sel.appendChild(optAll);
    N.data.MODULES.forEach(function (m) {
      if (!D.decks[m.id]) return;
      sel.appendChild(U.el('option', { value: m.id, text: 'Ch ' + m.num + ' · ' + m.name }));
    });
    var tot = document.getElementById('fc-total');
    if (tot) tot.textContent = String(D.count);

    sel.addEventListener('change', function () { deck = sel.value; buildQueue(); nextCard(); });

    function allCards() {
      var out = [];
      Object.keys(D.decks).forEach(function (ch) {
        D.decks[ch].forEach(function (c) { out.push(Object.assign({ ch: ch }, c)); });
      });
      return out;
    }

    function dueFilter(cards) {
      var dueIds = {};
      var d = N.progress.get();
      var now = Date.now();
      cards.forEach(function (c) {
        var st = d.flashcards[c.id];
        dueIds[c.id] = !st || !st.due || st.due <= now;
      });
      return dueIds;
    }

    function buildQueue() {
      var cards = allCards().filter(function (c) { return deck === 'all' || c.ch === deck; });
      var due = dueFilter(cards);
      /* due first, then unseen, then the rest — interleaved across chapters */
      var dueNow = cards.filter(function (c) { return due[c.id]; });
      var later = cards.filter(function (c) { return !due[c.id]; });
      queue = dueNow.concat(later);
      var dueCount = document.getElementById('fc-due');
      if (dueCount) dueCount.textContent = String(dueNow.length);
      var info = document.getElementById('fc-deck-info');
      if (info) info.textContent = dueNow.length ? (dueNow.length + ' card(s) to review right now') : 'All caught up — previewing upcoming cards';
      renderCount();
    }

    function renderCount() {
      var el = document.getElementById('fc-count');
      if (!el) return;
      el.textContent = queue.length
        ? (queue.length + ' card(s) in this session · position ' + (current ? allCards().length - queue.length : 0) + ' onward')
        : 'No cards in this deck.';
    }

    function nextCard() {
      flipped = false;
      if (!queue.length) {
        stage.innerHTML = '<div class="fc-card"><div class="fc-face"><div class="fc-kicker">All done</div>' +
          '<div class="fc-main">Every card in this deck is scheduled for later. Come back tomorrow, or switch decks.</div>' +
          '<div class="fc-hint">Tip: 10 minutes daily is the whole trick.</div></div></div>';
        actions.hidden = true;
        nextBtn.hidden = true;
        return;
      }
      current = queue.shift();
      var isNew = !N.progress.cardState(current.id);
      stage.innerHTML =
        '<div class="fc-card" id="fc-card" tabindex="0" role="button" aria-label="Flashcard — press Space to flip">' +
          '<div class="fc-face fc-face-front">' +
            '<div class="fc-kicker">' + U.esc(deckLabel(current.ch)) + (isNew ? ' · NEW' : ' · REVIEW') + '</div>' +
            '<div class="' + (current.kind === 'formula' ? 'fc-math' : 'fc-main') + '">' + U.esc(current.front) + '</div>' +
            '<div class="fc-hint">Click or press Space to reveal</div>' +
          '</div>' +
          '<div class="fc-face fc-face-back">' +
            '<div class="fc-kicker">ANSWER</div>' +
            '<div class="fc-main">' + U.esc(current.back) + '</div>' +
            '<div class="fc-hint">How well did you know it?</div>' +
          '</div>' +
        '</div>';
      var card = document.getElementById('fc-card');
      function flip() {
        flipped = !flipped;
        card.classList.toggle('is-flipped', flipped);
        actions.hidden = !flipped;
        nextBtn.hidden = true;
      }
      card.addEventListener('click', flip);
      card.addEventListener('keydown', function (e) {
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); }
      });
      actions.hidden = true;
      nextBtn.hidden = true;
      renderCount();
    }

    function deckLabel(ch) {
      var m = N.data.MODULES.filter(function (x) { return x.id === ch; })[0];
      return m ? ('Ch ' + m.num) : 'Card';
    }

    function rate(quality) {
      if (!current || !flipped) return;
      N.progress.reviewCard(current.id, quality);
      N.achievements.evaluate();
      /* show the next button so the student sees the scheduling happened */
      actions.hidden = true;
      nextBtn.hidden = false;
      nextBtn.focus();
      var saved = N.progress.cardState(current.id);
      var days = saved && saved.interval ? ('next review in ' + (saved.interval === 1 ? '1 day' : saved.interval + ' days')) : 'back in 10 minutes';
      U.toast(quality === 0 ? 'Noted — ' + days + '.' : 'Scheduled — ' + days + '. +2 XP', 'ok');
    }

    actions.querySelectorAll('button[data-q]').forEach(function (b) {
      b.addEventListener('click', function () { rate(Number(b.dataset.q)); });
    });
    nextBtn.addEventListener('click', nextCard);
    document.addEventListener('keydown', function (e) {
      if (document.hidden) return;
      if (e.key === '1' && flipped) rate(0);
      if (e.key === '2' && flipped) rate(1);
      if (e.key === '3' && flipped) rate(2);
    });

    buildQueue();
    nextCard();
  });
})(window.NERDLYY = window.NERDLYY || {});
