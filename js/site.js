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
  var px = null, py = null, realMove = false;   // did the cursor itself move? (set before any row hears the event)
  document.addEventListener('pointermove', function (e) { realMove = e.clientX !== px || e.clientY !== py; px = e.clientX; py = e.clientY; }, true);
  var links = !list ? [] : PROJECTS.slice(0, HOME_PROJECTS).map(function (p, i) {
    var li = document.createElement('li'), a = document.createElement('a'), meta = document.createElement('span'), arrow = document.createElement('span');
    a.className = 'row';
    a.textContent = p.title;
    a.href = 'projects/' + p.slug + '.html';
    meta.className = 'row-meta';   // what a recruiter scans for: when, and what kind of work (shown in the index layout)
    meta.textContent = p.year + ' · ' + p.tags.slice(0, 2).join(' · ');
    arrow.className = 'row-arrow';
    arrow.textContent = '→';   // an internal page, not an outside link
    arrow.setAttribute('aria-hidden', 'true');
    a.appendChild(meta);
    a.appendChild(arrow);
    // only a real move of the mouse onto a row selects it: when the page scrolls under a still mouse, the browser reports the rows
    // passing under it as hovers too (at the same cursor position), and the selection used to jump while you scrolled
    a.addEventListener('pointermove', function () { if (realMove && i !== cur) show(i); });
    a.addEventListener('focus', function () { show(i); });
    li.appendChild(a);
    list.appendChild(li);
    return a;
  });

  var emblem = list && window.Emblem && $('emblem') ? window.Emblem.attach($('emblem')) : null;
  if (emblem) $('emblem').addEventListener('click', function (e) {   // the shape opens its project; the empty stage round it does nothing
    var r = e.currentTarget.getBoundingClientRect();
    if ($('preview-go') && emblem.hit(e.clientX - r.left, e.clientY - r.top)) location.href = $('preview-go').href;
  });
  // phones: a dot per project under the emblem (the current one long), so it is plain there is more to swipe to; each is a button
  var dots = !$('preview-dots') ? [] : links.map(function (a, k) {
    var d = document.createElement('button');
    d.type = 'button'; d.className = 'dot'; d.setAttribute('aria-label', 'project ' + (k + 1) + ': ' + PROJECTS[k].title);
    d.addEventListener('click', function () { show(k); });
    $('preview-dots').appendChild(d);
    return d;
  });
  var cur = 0;
  function show(i, instant) {
    var p = PROJECTS[i];
    cur = i;
    if ($('preview-pos')) $('preview-pos').textContent = (i + 1) + ' of ' + links.length;
    if (dots.length) dots.forEach(function (d, k) { d.setAttribute('aria-current', String(k === i)); });
    links.forEach(function (a, k) { a.classList.toggle('is-active', k === i); });
    preview.querySelector('.preview-title').textContent = p.title;
    preview.querySelector('.preview-desc').textContent = p.oneLiner;
    preview.querySelector('.preview-tags').textContent = p.tags.join(' · ');
    if ($('preview-go')) $('preview-go').href = 'projects/' + p.slug + '.html';
    if (emblem) emblem.show(p.slug, instant);   // its voxel emblem rains into place (js/emblem.js)
  }
  // browse without hunting: prev / next under the label, and the arrow keys in the list
  function step(d) { show((cur + d + links.length) % links.length); }
  if ($('preview-prev')) { $('preview-prev').addEventListener('click', function () { step(-1); }); $('preview-next').addEventListener('click', function () { step(1); }); }
  // phones: swipe the emblem (or its label) left for the next project, right for the previous one
  if (preview && links.length) {
    var sx = 0, sy = 0, swiping = false;
    preview.addEventListener('touchstart', function (e) { var t = e.touches[0]; sx = t.clientX; sy = t.clientY; swiping = true; }, { passive: true });
    preview.addEventListener('touchend', function (e) {
      if (!swiping) return; swiping = false;
      var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
    }, { passive: true });
  }
  if (list) list.addEventListener('keydown', function (e) {
    var d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    links[(cur + d + links.length) % links.length].focus();   // focusing a row shows it
  });
  if (list && PROJECTS.length > HOME_PROJECTS) {             // the heading links to the full list, with the count
    $('work-all').textContent = 'all ' + PROJECTS.length + ' →';
    $('work-all').hidden = false;
  }
  // the panel is never empty; it keeps the last project you pointed at. Back from a project page, it opens on that project, already built.
  var cameFrom = (document.referrer.match(/\/projects\/([\w-]+)\.html/) || [])[1], back = -1;
  PROJECTS.slice(0, HOME_PROJECTS).forEach(function (p, k) { if (p.slug === cameFrom) back = k; });
  if (list && PROJECTS.length) show(Math.max(back, 0), back >= 0);

  // footer clock, hours and minutes: each digit is a reel of 0-9 that rolls to its value (like beui.dev's number ticker): in from 0 when
  // a page opens, then the digits that change when the minute turns. The only rolling numbers on the site (project numbers stay
  // plain). The time is also plain text for screen readers.
  var clock = $('clock');
  var fmt = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, hour: 'numeric', minute: '2-digit' });
  // a reel: a hidden digit holds the width and baseline, a 0-9 strip rolls over it in a clipped window
  window.Reels = {
    make: function () {
      var reel = document.createElement('span'), hold = document.createElement('span'), win = document.createElement('span'), strip = document.createElement('span');
      reel.className = 'reel'; hold.className = 'reel-hold'; hold.textContent = '0'; win.className = 'reel-win'; strip.className = 'reel-strip';
      for (var d = 0; d < 10; d++) { var n = document.createElement('span'); n.textContent = d; strip.appendChild(n); }
      win.appendChild(strip); reel.appendChild(hold); reel.appendChild(win);
      return { el: reel, strip: strip };
    },
    set: function (strip, digit, delayMs) { strip.style.transitionDelay = (delayMs || 0) + 'ms'; strip.style.transform = 'translateY(' + (-digit * 10) + '%)'; }
  };
  var clockText, ticker, reels = [], shape = '';
  function buildReels(s) {
    ticker.textContent = ''; reels = [];
    s.split('').forEach(function (ch) {
      if (!/\d/.test(ch)) { ticker.appendChild(document.createTextNode(ch)); return; }
      var r = window.Reels.make(); ticker.appendChild(r.el); reels.push(r.strip);
    });
  }
  function roll(s) {
    s.replace(/\D/g, '').split('').forEach(function (d, i) { window.Reels.set(reels[i], +d, i * 40); });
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
    setInterval(tick, 5000);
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
