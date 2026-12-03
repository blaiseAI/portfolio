/* Blaise Sebagabo, portfolio: vertical scroll drives the roll on the home page, the rest is garnish.
   Plain JS, no library. */
(function () {
  'use strict';
  var d = document, root = d.documentElement, body = d.body;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || d).querySelectorAll(s)); };
  var on = function (el, ev, fn, o) { if (el) el.addEventListener(ev, fn, o); };

  /* theme: an explicit choice is remembered; otherwise follow the system */
  var toggle = $('#themeToggle');
  var syncTheme = function () {
    var dark = root.getAttribute('data-theme') === 'dark';
    toggle.textContent = dark ? 'light' : 'dark';
    toggle.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  };
  syncTheme();
  on(toggle, 'click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    syncTheme();
  });
  var mq = matchMedia('(prefers-color-scheme: dark)');
  var onSystem = function (e) {
    var saved = null;
    try { saved = localStorage.getItem('theme'); } catch (err) {}
    if (saved) return;
    root.setAttribute('data-theme', e.matches ? 'dark' : 'light');
    syncTheme();
  };
  if (mq.addEventListener) mq.addEventListener('change', onSystem); else if (mq.addListener) mq.addListener(onSystem);
})();
