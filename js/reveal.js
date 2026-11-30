/* reveal.js — project pages: each block rises in as it scrolls into view, and the numbers in "results" roll into place on
   reels like the footer clock (window.Reels, js/site.js). Off under prefers-reduced-motion: the page is simply there. */
(function () {
  'use strict';
  if (!window.IntersectionObserver || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;

  // a number standing on its own: "98.6%", "2,400x", "9.2k", "@50" — not the digit inside a name like YOLOv8 or 10M-point
  var NUMBER = /(?<![A-Za-z\d.,])\d(?:[\d.,]*\d)?(?=[kx%]?(?![A-Za-z\d]))/g;

  function reelify(li) {   // the visible copy gets reels; screen readers read the plain sentence
    var text = li.textContent, strips = [];
    if (!NUMBER.test(text) || !window.Reels) return strips;
    NUMBER.lastIndex = 0;
    var sr = document.createElement('span'), vis = document.createElement('span'), at = 0, m;
    sr.className = 'sr-only'; sr.textContent = text; vis.setAttribute('aria-hidden', 'true');
    while ((m = NUMBER.exec(text))) {
      vis.appendChild(document.createTextNode(text.slice(at, m.index)));
      var num = document.createElement('span');   // one number never breaks across lines
      num.style.whiteSpace = 'nowrap';
      m[0].split('').forEach(function (ch) {
        if (!/\d/.test(ch)) { num.appendChild(document.createTextNode(ch)); return; }
        var r = window.Reels.make(); num.appendChild(r.el); strips.push({ strip: r.strip, d: +ch });
      });
      vis.appendChild(num);
      at = m.index + m[0].length;
    }
    vis.appendChild(document.createTextNode(text.slice(at)));
    li.textContent = ''; li.appendChild(sr); li.appendChild(vis);
    return strips;
  }

  var blocks = Array.prototype.slice.call(document.querySelectorAll('.proj-mypart, .proj-hero, .proj-grid > section, .proj-figs figure, .proj-pdf, .proj-link'));
  var rolls = [];
  document.querySelectorAll('.proj-results li').forEach(function (li) { rolls = rolls.concat(reelify(li)); });
  blocks.forEach(function (el, i) { el.classList.add('rise'); el.style.transitionDelay = Math.min(i, 4) * 70 + 'ms'; });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
      if (e.target.classList.contains('proj-results')) rolls.forEach(function (r, k) { window.Reels.set(r.strip, r.d, 250 + k * 45); });
    });
  }, { rootMargin: '0px 0px -6% 0px' });
  blocks.forEach(function (el) { io.observe(el); });
})();
