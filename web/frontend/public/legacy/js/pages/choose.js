/* Nerdlyy — choose page: real counts + remembered-choice highlight. */
(function (N) {
  'use strict';
  document.addEventListener('DOMContentLoaded', function () {
    /* live counts */
    var csCount = (N.csChallenges && N.csChallenges.count) || 0;
    var ch = document.querySelector('[data-stat="cs-challenges"]');
    if (ch && csCount) ch.textContent = csCount + '+';

    var chapters = document.querySelector('[data-stat="cs-chapters"]');
    if (chapters && N.csData) chapters.textContent = String(N.csData.MODULES.length);

    /* highlight the remembered subject */
    var remembered = null;
    try { remembered = localStorage.getItem('nerdlyy-subject'); } catch (e) { /* ignore */ }
    if (remembered === 'physics' || remembered === 'computer') {
      var card = document.querySelector('[data-choose="' + remembered + '"]');
      if (card) {
        card.classList.add('choose-last');
        var tag = document.createElement('span');
        tag.className = 'badge badge-ok';
        tag.innerHTML = '<span class="dot"></span>Your last subject';
        var top = card.querySelector('.choose-head');
        if (top) top.appendChild(tag);
      }
    }
  });
})(window.NERDLYY = window.NERDLYY || {});
