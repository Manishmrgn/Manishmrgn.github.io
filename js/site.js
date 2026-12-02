/* site.js — nav-key ink, project carousel, demo-page fit, journey hover, footer clock, cursor coordinates. Every page loads it; each part skips itself when its elements are missing. */
(function () {
  'use strict';

  // ═══════════════════════════ CONTENT — edit here ═══════════════════════════
  // resume, github, linkedin and email live in the page header (topRight() in tools/build.js; index.html, demos.html and demos/*.html carry a copy)
  var HOME_PROJECTS = 6;                                 // projects in the home carousel's tabs (8 don't fit one screen at 1280x800; the link list is screen-reader only); the rest are on projects/index.html
  var TIME_ZONE = 'America/Los_Angeles';                 // the footer clock's time zone

  // one screen when it fits; when it doesn't (e.g. 1024x768), html.no-fit lets the page scroll like a document
  // instead of pinning the footer over the last rows. Measured in the pinned layout, after every size change.
  // Home: .stage and its projects (.work; the demos moved off home, 2026-12-01). A demo's own page (demos/<name>.html): .demo-page, with the demo and its text as two columns.
  var stage = document.querySelector('.stage, .demo-page'), cols = Array.prototype.slice.call(document.querySelectorAll('.stage .work, .stage .journey, .demo-cols > *')),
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
  if (demo && demoCols) {                                    // the demo's text waits (css: html.demo-wait) until the demo has sized its column, so it never jumps sideways
    document.documentElement.classList.add('demo-wait');
    setTimeout(function () { document.documentElement.classList.remove('demo-wait'); }, 2500);   // (a demo that never starts must not hide its page)
  }
  function fit() {
    var d = document.documentElement;
    d.classList.remove('no-fit');
    if (demo && demoCols) { fitDemo(); if (demo.classList.contains('js-ready')) d.classList.remove('demo-wait'); }
    var f = foot.getBoundingClientRect().top + 1;
    var over = !!(cols.some(function (c) { return c.getBoundingClientRect().bottom > f; }) || (list && list.clientHeight > 2 && list.scrollHeight > list.clientHeight + 1));   // (the list is hidden, for screen readers, beside the carousel)
    d.classList.toggle('no-fit', over);   // (!! above: `list` is still undefined on the very first call, and toggle(x, undefined) flips the class instead of clearing it: the page flashed no-fit once at load)
  }
  if (stage && cols.length && foot && window.ResizeObserver) {
    var fitRaf = 0, ro = new ResizeObserver(function () {   // a frame later: never inside the observer's own layout pass
      if (!fitRaf) fitRaf = requestAnimationFrame(function () { fitRaf = 0; fit(); });
    });
    [stage, document.documentElement].concat(cols).forEach(function (el) { ro.observe(el); });
    fit();
  }

  // ═══════════════════════════════════════════════════════════════════════════

  var $ = function (id) { return document.getElementById(id); };

  // A row of keys whose selected ink is one piece that slides to the key you pick: the home / projects / demos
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
  // a demo's own page: its one demo is simply shown (it starts and sizes itself on this)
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
    a.tabIndex = -1;   // the list is sr-only (read by screen readers); keyboard users go through the visible arrows and tabs
    a.textContent = p.title;
    a.href = 'projects/' + p.slug + '.html';
    meta.className = 'row-meta';   // when, and what kind of work (hidden by the css for now)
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
  // the scene, with a mouse or a trackpad: click the shape to open its project; hold and drag it left or right (it follows the
  // pointer, and past 60px it carries on into the next / previous project from where it was let go), or swipe sideways with two
  // fingers. Touch has its own swipe below.
  var grab = null;
  if (emblem) {
    var ecv = $('emblem');
    ecv.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      grab = { x: e.clientX, dx: 0 };
      ecv.setPointerCapture(e.pointerId);
      e.preventDefault();                                     // no text selection while dragging
    });
    ecv.addEventListener('pointermove', function (e) {
      if (!grab) return;
      grab.dx = e.clientX - grab.x;
      if (Math.abs(grab.dx) > 4) { emblem.drag(grab.dx * 0.8); ecv.style.cursor = 'grabbing'; }
    });
    ['pointerup', 'pointercancel'].forEach(function (ev) {
      ecv.addEventListener(ev, function (e) {
        if (!grab) return;
        var dx = grab.dx; grab = null;
        ecv.style.cursor = '';
        if (Math.abs(dx) > 60) { stopAuto(); step(dx < 0 ? 1 : -1); return; }   // the morph starts from where the drag left the shape
        emblem.drag(null);                                    // a short drag springs back
        if (ev === 'pointerup' && Math.abs(dx) < 6) {         // a click: on the shape, open it
          if ($('preview-go') && emblem.hitClient(e.clientX, e.clientY)) location.href = $('preview-go').href;
        }
      });
    });
    var swipeX = 0, swipeAt = 0;                              // a trackpad's two-finger sideways swipe arrives as wheel deltaX
    ecv.parentElement.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;   // vertical: let the page scroll
      e.preventDefault();                                     // (and keep the browser's back / forward swipe out of it)
      var now = performance.now();
      if (now - swipeAt < 700) return;                        // one swipe, one project
      swipeX += e.deltaX;
      if (Math.abs(swipeX) > 50) { stopAuto(); step(swipeX > 0 ? 1 : -1); swipeX = 0; swipeAt = now; }
    }, { passive: false });
  }
  // phones: a dot per project under the emblem (the current one long), so it is plain there is more to swipe to; each is a button
  var dots = !$('preview-dots') ? [] : links.map(function (a, k) {
    var d = document.createElement('button');
    d.type = 'button'; d.className = 'dot'; d.setAttribute('aria-label', 'project ' + (k + 1) + ': ' + PROJECTS[k].title);
    d.addEventListener('click', function () { stopAuto(); show(k); });
    $('preview-dots').appendChild(d);
    return d;
  });
  // the carousel's named tabs (desktop; plain toggle buttons in a group): click one to show it; ← → move between them
  var ptabs = !$('preview-tabs') ? [] : links.map(function (a, k) {
    var t = document.createElement('button');
    t.type = 'button'; t.className = 'ptab'; t.textContent = PROJECTS[k].short || PROJECTS[k].title;
    t.addEventListener('click', function () { stopAuto(); show(k); });
    $('preview-tabs').appendChild(t);
    return t;
  });
  if ($('preview-tabs')) $('preview-tabs').addEventListener('keydown', function (e) {
    var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault(); stopAuto();
    var k = (cur + d + links.length) % links.length; show(k); ptabs[k].focus();
  });
  var cur = 0;
  function show(i, instant, dir) {
    var p = PROJECTS[i], was = cur;
    cur = i;
    if ($('preview-pos')) $('preview-pos').textContent = (i + 1) + ' of ' + links.length;
    if (dots.length) dots.forEach(function (d, k) { d.setAttribute('aria-current', String(k === i)); });
    if (ptabs.length) ptabs.forEach(function (t, k) { t.setAttribute('aria-pressed', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    links.forEach(function (a, k) { a.classList.toggle('is-active', k === i); });
    preview.querySelector('.preview-title').textContent = p.title;
    preview.querySelector('.preview-desc').textContent = p.oneLiner;
    preview.querySelector('.preview-tags').textContent = p.tags.join(' · ');
    if ($('preview-go')) $('preview-go').href = 'projects/' + p.slug + '.html';
    if (emblem) emblem.show(p.slug, instant, dir || (i >= was ? 1 : -1));   // its voxel emblem morphs in from the last one (js/emblem.js)
  }
  // browse: the arrows beside the scene, the tabs, swipe on phones; the list itself is for screen readers (and the arrow keys)
  function step(d) { show((cur + d + links.length) % links.length, false, d); }   // wrapping round still sweeps the way you moved
  // the journey: pointing at a stop turns the carousel to that stop's project (the autoplay stops: the visitor is reading)
  Array.prototype.forEach.call(document.querySelectorAll('.timeline [data-show]'), function (el) {
    var go = function () {
      var i = PROJECTS.slice(0, links.length).map(function (p) { return p.slug; }).indexOf(el.getAttribute('data-show'));
      if (i >= 0 && i !== cur) { stopAuto(); show(i, false, i > cur ? 1 : -1); }
    };
    el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') go(); });
    el.addEventListener('focusin', go);
  });
  if ($('preview-prev')) { $('preview-prev').addEventListener('click', function () { stopAuto(); step(-1); }); $('preview-next').addEventListener('click', function () { stopAuto(); step(1); }); }
  // it plays on its own (every 6s) so a first-time visitor sees it is a slideshow, until they touch anything in it; never under
  // reduced motion, and only while it is on screen and the tab is visible
  var auto = 0, stillPref = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches, previewSeen = true;
  function stopAuto() { if (auto) { clearInterval(auto); auto = 0; } }
  if (preview && links.length > 1 && !stillPref) {
    auto = setInterval(function () { if (!document.hidden && previewSeen && preview.offsetParent) step(1); }, 6000);
    // any interaction anywhere on the page ends it: once the visitor is busy (a demo, a link), it stops competing for attention and speed
    ['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(function (ev) { document.addEventListener(ev, stopAuto, { passive: true, capture: true }); });
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { previewSeen = es[0].isIntersecting; }).observe(preview);
  }
  // phones: swipe the emblem (or its label) left for the next project, right for the previous one. The scene follows the finger
  // (emblem.drag) and carries on from there; a short swipe springs back. A tap on the shape dips it, then opens the project.
  if (preview && links.length) {
    var sx = 0, sy = 0, swiping = false, sideways = false;
    preview.addEventListener('touchstart', function (e) { var t = e.touches[0]; sx = t.clientX; sy = t.clientY; swiping = true; sideways = false; }, { passive: true });
    preview.addEventListener('touchmove', function (e) {
      if (!swiping || !emblem) return;
      var t = e.touches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (!sideways && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) sideways = true;
      if (sideways) emblem.drag(dx);
    }, { passive: true });
    preview.addEventListener('touchend', function (e) {
      if (!swiping) return; swiping = false;
      var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) { stopAuto(); step(dx < 0 ? 1 : -1); return; }
      if (emblem) emblem.drag(null);                          // short: spring back
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && emblem && $('preview-go') && emblem.hitClient(t.clientX, t.clientY)) {
        e.preventDefault();                                   // (no ghost click)
        var box = $('emblem').parentElement, go = $('preview-go').href;
        box.classList.add('is-press');
        if (navigator.vibrate) navigator.vibrate(8);
        setTimeout(function () { box.classList.remove('is-press'); box.classList.add('is-hot'); }, 120);
        setTimeout(function () { location.href = go; }, 260);
      }
    });
    preview.addEventListener('touchcancel', function () { swiping = false; if (emblem) emblem.drag(null); }, { passive: true });
    window.addEventListener('pageshow', function () { if (emblem) $('emblem').parentElement.classList.remove('is-hot', 'is-press'); });   // back from the project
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
  // scroll down from home (it snaps, css) to every project as a voxel tile, side by side on one screen (4 x 2; a phone 2 x 4); "all 8 →" goes there
  var allCards = $('all-cards');
  if (allCards && window.Emblem) {
    PROJECTS.forEach(function (p) {
      var li = document.createElement('li'), a = document.createElement('a'), cv = document.createElement('canvas');
      li.className = 'card';
      a.className = 'card-stage'; a.href = 'projects/' + p.slug + '.html'; a.tabIndex = -1; a.setAttribute('aria-hidden', 'true');
      cv.className = 'emblem card-emblem'; a.appendChild(cv); li.appendChild(a);
      var tx = document.createElement('div'); tx.className = 'card-text';
      tx.innerHTML = '<h2><a></a></h2><p class="card-year" aria-hidden="true"></p><p class="card-line"></p>';
      var t = tx.querySelector('h2 a'); t.href = a.href; t.textContent = p.short || p.title; t.setAttribute('aria-label', p.title);
      tx.querySelector('.card-year').textContent = p.year;
      tx.querySelector('.card-line').textContent = p.oneLiner;
      li.appendChild(tx); allCards.appendChild(li);
      window.Emblem.attach(cv).show(p.slug, true);
    });
  }
  if (allCards && $('work-all')) $('work-all').addEventListener('click', function (e) {
    if (!allCards.childElementCount) return;
    e.preventDefault();
    $('all-projects').scrollIntoView({ behavior: 'smooth' });
  });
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
    rest.textContent = finalRole.replace(/[^ ·]/g, function () { return GLYPHS[Math.floor(Math.random() * GLYPHS.length)]; });   // scrambled from the first frame: an empty line would collapse and the header would flicker 6px shorter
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
