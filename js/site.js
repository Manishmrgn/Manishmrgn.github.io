/* site.js — showcase tabs, projects, hover previews, footer clock, cursor coordinates. Every page loads it; each part skips itself when its elements are missing. */
(function () {
  'use strict';

  // ═══════════════════════════ CONTENT — edit here ═══════════════════════════
  // resume, github, linkedin and email live in the page header (topRight() in tools/build.js; index.html, demos.html and demos/*.html carry a copy)
  var HOME_PROJECTS = 6;                                 // rows on the home list (one screen at 1280x800); the rest are on projects/index.html
  var TIME_ZONE = 'America/Los_Angeles';               // one screen when it fits; when it doesn't (e.g. 1024x768), html.no-fit lets the page scroll like a document
  // instead of pinning the footer over the last rows. Measured in the pinned layout, after every size change.
  // Home: .stage and its .showcases column. A demo's own page (demos/<name>.html): .demo-page, with the demo and its text as two columns.
  var stage = document.querySelector('.stage, .demo-page'), cols = Array.prototype.slice.call(document.querySelectorAll('.stage .showcases, .demo-cols > *')),
      foot = document.querySelector('.foot');
  // A demo's own page: the demo sizes itself to the one-screen layout before it is measured (else a demo sized for a scrolling page keeps
  // the page scrolling), then its column narrows to the demo's width so the text sits beside it, not across a gap.
  var demo = document.querySelector('.demo-page section.dog'), demoCols = document.querySelector('.demo-cols');
  function fitDemo() {
    demoCols.style.gridTemplateColumns = '';                 // the full column back, so the demo can grow again
    demo.dispatchEvent(new CustomEvent('showcase:fit'));
    var w = Math.ceil(+demo.dataset.usedWidth || 0);
    if (w && getComputedStyle(demoCols).display === 'grid') demoCols.style.gridTemplateColumns = w + 'px minmax(16em, 34em)';
  }
  function fit() {
    var d = document.documentElement;
    d.classList.remove('no-fit');
    if (demo && demoCols) fitDemo();
    var f = foot.getBoundingClientRect().top + 1;
    var over = cols.some(function (c) { return c.getBoundingClientRect().bottom > f; }) || (list && list.scrollHeight > list.clientHeight + 1);
    d.classList.toggle('no-fit', over);
  }
  if (stage && cols.length && foot && window.ResizeObserver) {
    var fitRaf = 0, ro = new ResizeObserver(function () {   // a frame later: never inside the observer's own layout pass
      if (!fitRaf) fitRaf = requestAnimationFrame(function () { fitRaf = 0; fit(); });
    });
    [stage, document.documentElement].concat(cols).forEach(function (el) { ro.observe(el); });
    fit();
  }

  // footer clock

  // showcase tabs: id = the tabpanel <section id> in index.html. See README, "Adding a showcase".
  var SHOWCASES = [
    { id: 'sfm', label: 'sfm in a box' },   // the first one is shown when the page opens
    { id: 'dog-lab', label: 'dog lab' },
    { id: 'golf', label: 'gradient golf' }
  ];

  // ═══════════════════════════════════════════════════════════════════════════

  var $ = function (id) { return document.getElementById(id); };

  // showcase tabs: one panel visible; the others get 'showcase:hide' so they stop running
  var tabBar = $('showcase-tabs'), current = null;
  var tabs = !tabBar ? [] : SHOWCASES.map(function (sc) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'tab'; b.id = 'tab-' + sc.id; b.textContent = sc.label;
    b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', sc.id);
    b.addEventListener('click', function () { select(sc.id, true); });
    tabBar.appendChild(b);
    $(sc.id).setAttribute('aria-labelledby', b.id);
    return b;
  });
  function select(id, writeHash) {
    if (id !== current) {
      SHOWCASES.forEach(function (sc, i) {
        var on = sc.id === id, panel = $(sc.id);
        tabs[i].setAttribute('aria-selected', String(on));
        tabs[i].tabIndex = on ? 0 : -1;
        if (panel.hidden !== !on || current === null) {
          panel.hidden = !on;
          panel.dispatchEvent(new CustomEvent(on ? 'showcase:show' : 'showcase:hide'));
        }
      });
      current = id;
    }
    if (writeHash) history.replaceState(null, '', '#' + id);
  }
  function fromHash() {
    var id = location.hash.slice(1);
    return SHOWCASES.some(function (sc) { return sc.id === id; }) ? id : null;
  }
  if (tabBar) tabBar.addEventListener('keydown', function (e) {
    var i = tabs.indexOf(document.activeElement), n = tabs.length, to;
    if (i < 0) return;
    if (e.key === 'ArrowRight') to = (i + 1) % n;
    else if (e.key === 'ArrowLeft') to = (i + n - 1) % n;
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = n - 1;
    else return;
    e.preventDefault();
    tabs[to].focus();
    select(SHOWCASES[to].id, true);
  });
  if (tabBar) window.addEventListener('hashchange', function () { var id = fromHash(); if (id) select(id, false); });
  if (tabBar) select(fromHash() || SHOWCASES[0].id, false);
  // a demo's own page has no tabs: its one showcase is simply shown (it starts its teaching lines and sizes itself on this)
  Array.prototype.forEach.call(document.querySelectorAll('.demo-page section.dog'), function (panel) {
    panel.dispatchEvent(new CustomEvent('showcase:show'));
  });

  // projects + preview
  var list = $('project-list'), preview = $('project-preview');
  var PROJECTS = window.PROJECTS || [];   // js/projects.js
  var links = !list ? [] : PROJECTS.slice(0, HOME_PROJECTS).map(function (p, i) {
    var li = document.createElement('li'), a = document.createElement('a'), arrow = document.createElement('span');
    a.className = 'row';
    a.textContent = p.title;
    a.href = 'projects/' + p.slug + '.html';
    arrow.textContent = '→';   // an internal page, not an outside link
    arrow.setAttribute('aria-hidden', 'true');
    a.appendChild(arrow);
    a.addEventListener('mouseenter', function () { show(i); });
    a.addEventListener('focus', function () { show(i); });
    li.appendChild(a);
    list.appendChild(li);
    return a;
  });

  function show(i) {
    var p = PROJECTS[i];
    links.forEach(function (a, k) { a.classList.toggle('is-active', k === i); });
    preview.querySelector('.preview-title').textContent = p.title;
    preview.querySelector('.preview-desc').textContent = p.oneLiner;
    preview.querySelector('.preview-tags').textContent = p.tags.join(' · ');
    var media = preview.querySelector('.preview-media');
    var src = p.media || (p.figures[0] && p.figures[0].src);   // the project's own picture unless it names one
    media.hidden = !src;
    media.style.cssText = src ? 'background-image:url("' + encodeURI(src) + '")' : '';
  }
  if (list && PROJECTS.length > HOME_PROJECTS) {             // the heading links to the full list, with the count
    $('work-all').textContent = 'all ' + PROJECTS.length + ' →';
    $('work-all').hidden = false;
  }
  if (list && PROJECTS.length) show(0);   // the panel is never empty; it keeps the last project you pointed at

  // footer clock
  var clock = $('clock');
  var fmt = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, hour: 'numeric', minute: '2-digit' });
  function tick() { if (!document.hidden) clock.textContent = fmt.format(new Date()).toLowerCase(); }
  if (clock) {
    tick();
    setInterval(tick, 5000);
    document.addEventListener('visibilitychange', tick);   // catch up the moment the tab is visible again
  }

  // cursor coordinates
  var coords = $('coords');
  if (coords) window.addEventListener('pointermove', function (e) {
    coords.textContent = 'x ' + Math.round(e.clientX) + '  y ' + Math.round(e.clientY);
  }, { passive: true });
})();
