/* theme.js — light / dark switch. Two states only. The start state is the saved choice, else the OS preference; the tiny inline script in
   <head> applies it before first paint. A click sets html[data-theme], saves it, and fires 'themechange' (the canvases repaint).
   Until the visitor clicks, OS changes are followed live. Phones also get a one-tap sun/moon key at the end of the nav row (.theme-key,
   made here, so every page has it without its own markup); the footer switch stays for wider screens. */
(function () {
  'use strict';

  // ═══════════════════════════ CONFIG — edit here ═══════════════════════════
  var STORE_KEY = 'portfolio-theme';
  var BAR = { light: '#f5f4ef', dark: '#141413' };   // <meta name="theme-color">, kept in step with the page
  // ═══════════════════════════════════════════════════════════════════════════

  var root = document.documentElement, btn = document.getElementById('theme-toggle');
  var bars = document.querySelectorAll('meta[name="theme-color"]');
  var os = window.matchMedia('(prefers-color-scheme: dark)'), chosen = false;
  if (!btn) return;
  var nav = document.querySelector('.keys'), key = null;
  if (nav) {
    key = document.createElement('button');
    key.type = 'button'; key.className = 'theme-key';
    key.innerHTML = '<svg class="sun" viewBox="0 0 10 10" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M4 0h2v2H4zM4 8h2v2H4zM0 4h2v2H0zM8 4h2v2H8zM3 3h4v4H3zM1 1h1v1H1zM8 1h1v1H8zM1 8h1v1H1zM8 8h1v1H8z"/></svg>' +
      '<svg class="moon" viewBox="0 0 10 10" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M3 0h4v1H3zM2 1h4v1H2zM1 2h4v1H1zM1 3h3v4H1zM1 7h4v1H1zM2 8h4v1H2zM3 9h4v1H3z"/></svg>';
    nav.appendChild(key);
  }
  try { chosen = !!localStorage.getItem(STORE_KEY); } catch (e) {}

  function isDark() { return root.dataset.theme === 'dark'; }
  function show() {
    btn.setAttribute('aria-checked', String(isDark()));
    btn.title = 'switch to ' + (isDark() ? 'light' : 'dark');
    if (key) { key.title = btn.title; key.setAttribute('aria-label', btn.title); }
    for (var i = 0; i < bars.length; i++) bars[i].content = BAR[isDark() ? 'dark' : 'light'];   // the forced colour beats the media-scoped pair
  }
  function set(t) {
    root.dataset.theme = t;
    show();
    window.dispatchEvent(new Event('themechange'));
  }
  function flip() {
    var t = isDark() ? 'light' : 'dark';
    chosen = true;
    try { localStorage.setItem(STORE_KEY, t); } catch (e) {}
    set(t);
  }
  btn.addEventListener('click', flip);
  if (key) key.addEventListener('click', flip);
  os.addEventListener('change', function () { if (!chosen) set(os.matches ? 'dark' : 'light'); });
  show();
})();
