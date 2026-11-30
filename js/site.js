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
  // A row of keys whose selected ink is one piece that slides to the key you pick: the demo tabs, and the home / projects / demos
  // keys (there the ink starts on the key you came from and slides to this page's). placeAt(key) moves it; animate after ready().
  function keyInk(row) {
    var ink = document.createElement('span');
    ink.className = 'key-ink'; ink.setAttribute('aria-hidden', 'true');
    row.appendChild(ink);
    row.classList.add('has-ink');
    return {
      placeAt: function (k) {
        ink.style.cssText = 'width:' + k.offsetWidth + 'px;height:' + k.offsetHeight + 'px;transform:translate(' + k.offsetLeft + 'px,' + k.offsetTop + 'px);border-radius:' + getComputedStyle(k).borderRadius;
      },
      ready: function () { ink.getBoundingClientRect(); row.classList.add('ink-ready'); }   // the placement so far is committed without motion
    };
  }
  if (tabBar) {
    var tabInk = keyInk(tabBar), placeTab = function () { tabInk.placeAt($('tab-' + current)); };
    placeTab();
    tabs.forEach(function (b) { b.addEventListener('click', placeTab); });
    tabBar.addEventListener('keydown', placeTab);
    window.addEventListener('hashchange', placeTab);
    if (window.ResizeObserver) new ResizeObserver(placeTab).observe(tabBar);   // tab widths change with the font and the touch padding
    requestAnimationFrame(tabInk.ready);
  }
  var nav = document.querySelector('.keys'), navKeys = nav ? Array.prototype.slice.call(nav.querySelectorAll('.key')) : [],
      here = navKeys.filter(function (k) { return k.getAttribute('aria-current') === 'page'; })[0];
  if (here) {
    var navInk = keyInk(nav), from = null, still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try { from = navKeys[+sessionStorage.getItem('nav-from')]; sessionStorage.removeItem('nav-from'); } catch (e) {}
    navInk.placeAt(from && !still ? from : here);
    navInk.ready();
    navInk.placeAt(here);
    if (window.ResizeObserver) new ResizeObserver(function () { navInk.placeAt(here); }).observe(nav);
    navKeys.forEach(function (k) {
      if (k !== here) k.addEventListener('click', function () { try { sessionStorage.setItem('nav-from', navKeys.indexOf(here)); } catch (e) {} });
    });
  }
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

  // footer clock: each digit is a reel of 0-9 that rolls to its value, a few ms after the one before it (like beui.dev's number
  // ticker); the reels roll in from 0 when the page opens. The time is also plain text for screen readers.
  var clock = $('clock');
  var fmt = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, hour: 'numeric', minute: '2-digit', second: '2-digit' });
  var clockText, ticker, reels = [], shape = '';
  function buildReels(s) {
    ticker.textContent = ''; reels = [];
    s.split('').forEach(function (ch) {
      if (!/\d/.test(ch)) { ticker.appendChild(document.createTextNode(ch)); return; }
      var reel = document.createElement('span'), strip = document.createElement('span');
      reel.className = 'reel'; strip.className = 'reel-strip';
      for (var d = 0; d < 10; d++) { var n = document.createElement('span'); n.textContent = d; strip.appendChild(n); }
      var hold = document.createElement('span'); hold.className = 'reel-hold'; hold.textContent = '0';
      var win = document.createElement('span'); win.className = 'reel-win'; win.appendChild(strip);
      reel.appendChild(hold); reel.appendChild(win); ticker.appendChild(reel); reels.push(strip);
    });
  }
  function roll(s) {
    s.replace(/\D/g, '').split('').forEach(function (d, i) {
      reels[i].style.transitionDelay = i * 40 + 'ms';
      reels[i].style.transform = 'translateY(' + (-d * 1.6) + 'em)';
    });
  }
  function tick() {
    if (document.hidden) return;
    var s = fmt.format(new Date()).toLowerCase().replace(/\s+/g, ' '), sh = s.replace(/\d/g, '0');
    clockText.textContent = s;
    if (sh === shape) { roll(s); return; }
    shape = sh; buildReels(s);   // first draw, or 12:59 → 1:00: fresh reels at 0 that roll to the time
    requestAnimationFrame(function () { requestAnimationFrame(function () { roll(s); }); });
  }
  if (clock) {
    clock.textContent = '';
    clockText = document.createElement('span'); clockText.className = 'sr-only';
    ticker = document.createElement('span'); ticker.className = 'ticker'; ticker.setAttribute('aria-hidden', 'true');
    clock.appendChild(clockText); clock.appendChild(ticker);
    tick();
    setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);   // catch up the moment the tab is visible again
  }

  // the role line under the name decodes in once per visit (mono, so nothing shifts; spaces and dots stay put)
  var role = document.querySelector('.masthead .role'), seen = false;
  try { seen = sessionStorage.getItem('role-decoded') === '1'; sessionStorage.setItem('role-decoded', '1'); } catch (e) {}
  if (role && !seen && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var finalRole = role.textContent, GLYPHS = 'abcdefghijklmnopqrstuvwxyz0123456789#%&', t0 = 0, last = 0, DECODE_MS = 1800, SHUFFLE_MS = 90;
    var done = document.createElement('span'), rest = document.createElement('span');
    rest.className = 'decoding';
    role.setAttribute('aria-label', finalRole);
    role.textContent = '';
    role.appendChild(done); role.appendChild(rest);
    requestAnimationFrame(function step(now) {
      if (!t0) t0 = now;
      var k = Math.min(finalRole.length, Math.floor((now - t0) / DECODE_MS * finalRole.length));
      if (now - last >= SHUFFLE_MS || k !== done.textContent.length) {   // new random letters a few times a second, not every frame
        last = now;
        rest.textContent = finalRole.slice(k).replace(/[^ ·]/g, function () { return GLYPHS[Math.floor(Math.random() * GLYPHS.length)]; });
      }
      done.textContent = finalRole.slice(0, k);
      if (k < finalRole.length) requestAnimationFrame(step);
      else { role.textContent = finalRole; role.removeAttribute('aria-label'); }
    });
  }

  // cursor coordinates
  var coords = $('coords');
  if (coords) window.addEventListener('pointermove', function (e) {
    coords.textContent = 'x ' + Math.round(e.clientX) + '  y ' + Math.round(e.clientY);
  }, { passive: true });
})();
