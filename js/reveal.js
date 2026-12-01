/* reveal.js — project pages: each block fades in as it scrolls into view (the numbers in it stay plain: Manish didn't want every
   number animating). Off under prefers-reduced-motion: the page is simply there. */
(function () {
  'use strict';
  if (!window.IntersectionObserver || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;

  var blocks = Array.prototype.slice.call(document.querySelectorAll('.proj-mypart, .proj-hero, .proj-grid > section, .proj-figs figure, .proj-pdf, .proj-link'));
  blocks.forEach(function (el, i) { el.classList.add('rise'); el.style.transitionDelay = Math.min(i, 4) * 70 + 'ms'; });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -6% 0px' });
  blocks.forEach(function (el) { io.observe(el); });
})();
