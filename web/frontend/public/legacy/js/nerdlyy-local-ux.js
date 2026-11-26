/* Optional, restrained local UX enhancements using built-in browser features only. */
(function () {
  'use strict';

  function initReveal() {
    var targets = document.querySelectorAll('[data-ny-reveal]');
    if (!targets.length) return;
    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || !('IntersectionObserver' in window)) return;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('nyx-is-visible');
        observer.unobserve(entry.target);
      });
    }, { root: null, rootMargin: '0px 0px -32px 0px', threshold: 0.08 });

    Array.prototype.forEach.call(targets, function (element) {
      element.classList.add('nyx-reveal', 'nyx-reveal-ready');
      observer.observe(element);
    });
  }

  function initProgress() {
    document.querySelectorAll('[data-ny-progress]').forEach(function (element) {
      var value = Number(element.getAttribute('data-ny-progress'));
      if (!Number.isFinite(value)) return;
      value = Math.max(0, Math.min(100, value));
      element.style.setProperty('--nyx-progress', value + '%');
      element.setAttribute('role', 'progressbar');
      element.setAttribute('aria-valuemin', '0');
      element.setAttribute('aria-valuemax', '100');
      element.setAttribute('aria-valuenow', String(value));
      if (!element.hasAttribute('aria-label')) element.setAttribute('aria-label', 'Progress');
    });
  }

  function init() {
    initReveal();
    initProgress();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
