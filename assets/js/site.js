/* Blaise Sebagabo, portfolio: vertical scroll drives the roll on the home page, the rest is garnish.
   Plain JS, no library. Reads top to bottom: helpers, theme, the roll, then (in later sections) input and chrome. */
(function () {
  'use strict';
  var d = document, root = d.documentElement, body = d.body;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || d).querySelectorAll(s)); };
  var on = function (el, ev, fn, o) { if (el) el.addEventListener(ev, fn, o); };
  var clamp = function (v, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return Math.min(b, Math.max(a, v)); };
  var still = matchMedia('(prefers-reduced-motion: reduce)');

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

  /* the roll ---------------------------------------------------------------
     Desktop: the stage is sticky for as long as the strip is wide, so one pixel of
     scroll is one pixel of travel. The strip is moved by a transform that chases the
     scroll position a little every frame, which is what gives it its weight.
     Phone and touch: nothing is pinned, the strip is a native scroller. */
  var track = $('.track'), stage = $('.stage'), reel = $('.reel'), strip = $('.strip');
  if (!reel) return;
  var shots = $$('.shot', strip);
  var count = $('.count b'), star = $('.star svg');
  var pin = matchMedia('(min-width: 721px) and (min-height: 560px) and (hover: hover) and (pointer: fine)');

  var mode = 'strip';       // 'strip' | 'grid'
  var dist = 0;             // how far the strip travels while pinned
  var top = 0;              // page y where the pinned stretch starts
  var cur = 0;              // where the strip is now (chases the scroll target)
  var raf = 0;
  var centers = [];         // frame centres along the strip
  var lastWheel = -1e4;     // time of the last mouse-wheel notch, for a softer ease
  var drag = null;          // set while the roll is being dragged (section: drag)

  var pinned = function () { return mode === 'strip' && pin.matches; };

  function measure() {
    if (pinned()) {
      dist = Math.max(0, strip.offsetWidth - reel.clientWidth);
      track.style.height = dist + innerHeight + 'px';
      top = track.getBoundingClientRect().top + scrollY;
    } else {
      track.style.height = strip.style.transform = '';
      dist = cur = 0;
    }
    centers = shots.map(function (s) { return s.offsetLeft + s.offsetWidth / 2; });
    frame(true);
  }

  function frame(force) {
    cancelAnimationFrame(raf);
    raf = 0;
    if (pinned()) {
      var target = clamp(scrollY - top, 0, dist);
      // chase the target: 14% of the gap per frame, 7% right after a wheel notch
      var k = force === true || drag || still.matches ? 1 : performance.now() - lastWheel < 700 ? 0.07 : 0.14;
      cur += (target - cur) * k;
      if (Math.abs(target - cur) < 0.3) cur = target; else raf = requestAnimationFrame(frame);
      strip.style.transform = 'translate3d(' + (-cur) + 'px,0,0)';
      paint(cur, dist, reel.clientWidth);
    } else if (mode === 'strip') {
      paint(strip.scrollLeft, strip.scrollWidth - strip.clientWidth, strip.clientWidth);
    }
    if (!still.matches && star) star.style.setProperty('--spin', (pinned() ? cur : scrollY + strip.scrollLeft) * 0.3 + 'deg');
    body.classList.toggle('is-float', pinned() ? scrollY > top + dist + 8 : scrollY > 8);
  }
  var kick = function () { if (!raf) raf = requestAnimationFrame(frame); };

  // the counter: the focus point sits mid-screen, but ramps to the first frame at the very
  // start of the roll and to the last frame at its very end, so every frame can be "the one"
  function paint(x, max, width) {
    var n = centers.length, half = width / 2, fx = x + half;
    if (n > 2 && max > 0) {
      var a = centers[1] - half, b = centers[n - 2] - half;
      if (x < a) fx = x + centers[0] + (half - centers[0]) * clamp(x / a);
      else if (x > b) fx = x + half + (centers[n - 1] - max - half) * clamp((x - b) / ((max - b) || 1));
    }
    var best = 0;
    centers.forEach(function (c, i) { if (Math.abs(c - fx) < Math.abs(centers[best] - fx)) best = i; });
    var label = String(best + 1);
    if (label.length < 2) label = '0' + label;
    if (count.textContent !== label) count.textContent = label;
    if (x > 24) body.classList.add('is-moved');
  }

  /* input */
  on(window, 'scroll', kick, { passive: true });
  on(strip, 'scroll', kick, { passive: true });
  // a mouse wheel moves in whole notches (a trackpad streams small deltas and brings its own
  // momentum): the page scrolls natively and the strip just eases out more gently behind it.
  // Sideways swipes drive the roll too.
  on(stage, 'wheel', function (e) {
    if (!pinned()) return;
    var sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    var w = sideways ? e.wheelDeltaX : e.wheelDeltaY;
    if (e.deltaMode !== 0 || (w && Math.abs(w) >= 120 && w % 120 === 0)) lastWheel = performance.now();
    if (sideways) {
      e.preventDefault();
      scrollBy(0, e.deltaX * (e.deltaMode === 1 ? 16 : 1));
    }
  }, { passive: false });

  on(window, 'resize', function () { requestAnimationFrame(measure); });
  on(pin, 'change', measure);
  if ('ResizeObserver' in window) new ResizeObserver(function () { measure(); }).observe(reel);
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(measure);
  on(window, 'load', measure);
  measure();
})();
