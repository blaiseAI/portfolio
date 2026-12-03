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
    toggle.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    // the browser bar follows the page, not just the system
    $$('meta[name="theme-color"]').forEach(function (m) { m.setAttribute('content', dark ? '#0e0e0e' : '#ffffff'); });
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
  var edgeL = $('.edge-l'), edgeR = $('.edge-r');
  var pin = matchMedia('(min-width: 721px) and (min-height: 560px) and (hover: hover) and (pointer: fine)');

  var mode = 'strip';       // 'strip' | 'grid'
  var dist = 0;             // how far the strip travels while pinned
  var top = 0;              // page y where the pinned stretch starts
  var cur = 0;              // where the strip is now (chases the scroll target)
  var raf = 0;
  var centers = [];         // frame centres along the strip
  var lastWheel = -1e4;     // time of the last mouse-wheel notch, for a softer ease
  var drag = null;          // set while the roll is being dragged
  var active = 0;           // the frame the counter names
  var aim = 0, aimAt = 0;   // the frame an arrow key last asked for, and when
  var glide = null;         // a fling in progress
  var hop = null;           // a nav jump in progress (the strip holds still while the page glides past it)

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
    if (pinned() && hop) {
      // a nav jump is passing the roll: the strip holds still
    } else if (pinned()) {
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
    spy();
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
    fade(edgeL, x / 140);
    fade(edgeR, (max - x) / 140);
    var best = 0;
    centers.forEach(function (c, i) { if (Math.abs(c - fx) < Math.abs(centers[best] - fx)) best = i; });
    active = best;
    var label = String(best + 1);
    if (label.length < 2) label = '0' + label;
    if (count.textContent !== label) count.textContent = label;
    if (x > 24) body.classList.add('is-moved');
  }

  // the side edges fade in over the first and last 140px of the roll, so the first and last frames sit clean
  function fade(el, o) {
    o = clamp(o);
    el.style.setProperty('--o', o.toFixed(3));
    el.style.visibility = o < 0.01 ? 'hidden' : '';
  }

  /* nav: it lights the section you are in, and a hairline under that word fills as you move through it
     (the roll counts as "work") */
  var links = $$('.controls a[href^="#"]');
  var sections = links.map(function (a) { return $(a.getAttribute('href')); });
  var fills = links.map(function (a) { return $('.fill', a); });
  var here = -1, chosen = -1;   // chosen: the item just clicked, kept lit until you scroll by hand
  var chosenY = 0, chosenAt = 0;
  var starts = function () {
    return sections.map(function (sec, j) { return j === 0 ? 0 : sec.getBoundingClientRect().top + scrollY - innerHeight * 0.45; });
  };
  function spy() {
    // dragging the scrollbar sends no wheel or touch event: once the page has left the spot the click led to, let go
    if (chosen >= 0 && !hop && performance.now() - chosenAt > 1200 && Math.abs(scrollY - chosenY) > 8) chosen = -1;
    // a short last section may never reach the line: the end of the page counts as arriving
    var end = Math.max(1, root.scrollHeight - innerHeight);
    var b = starts().map(function (y) { return Math.min(y, end - 1); });
    var i = 0;
    b.forEach(function (y, j) { if (scrollY >= y) i = j; });
    if (chosen >= 0) i = chosen;   // the last sections can share the page's last scroll position, so a click decides
    fills.forEach(function (f, j) {
      var from = b[j], to = j < b.length - 1 ? b[j + 1] : end;
      if (f) f.style.setProperty('--p', j === i ? clamp((scrollY - from) / ((to - from) || 1)).toFixed(4) : 0);
    });
    if (i === here) return;
    here = i;
    links.forEach(function (a, j) { if (j === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }

  // nav jumps skip the roll: the page glides as if the work were one screen tall, so the
  // sections after it are a short trip. Scrolling by hand still rolls.
  var ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  function leap(y) {
    stopGlide();
    if (hop) cancelAnimationFrame(hop.raf);
    y = clamp(y, 0, root.scrollHeight - innerHeight);
    if (still.matches || d.hidden) { hop = null; scrollTo(0, y); frame(true); return; }
    if (!pinned()) { hop = null; scrollTo({ top: y, behavior: 'smooth' }); return; }
    var lo = top, hi = top + dist;   // the pinned stretch, folded away
    var fold = function (v) { return v <= lo ? v : v >= hi ? v - dist : lo; };
    var real = function (v) { return v <= lo ? v : v + dist; };
    var v0 = fold(scrollY), v1 = fold(y), t0 = performance.now();
    var ms = clamp(380 + Math.abs(v1 - v0) * 0.28, 450, 950);
    if (v0 === v1) { scrollTo(0, y); return; }
    var r = stage.getBoundingClientRect();
    if (r.bottom <= 0 || r.top >= innerHeight) {   // the roll is off screen: set it where this jump will land
      cur = clamp(y - top, 0, dist);
      strip.style.transform = 'translate3d(' + (-cur) + 'px,0,0)';
      paint(cur, dist, reel.clientWidth);
    }
    hop = { raf: 0 };
    var step = function (now) {
      var t = clamp((now - t0) / ms);
      scrollTo(0, real(v0 + (v1 - v0) * ease(t)));
      if (t < 1) { hop.raf = requestAnimationFrame(step); return; }
      hop = null;
      var rr = stage.getBoundingClientRect();   // landed: if the roll is off screen, snap it to where the scroll says
      frame(rr.bottom <= 0 || rr.top >= innerHeight);
    };
    hop.raf = requestAnimationFrame(step);
  }
  var unhop = function () { if (hop) { cancelAnimationFrame(hop.raf); hop = null; kick(); } };
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (ev) { on(window, ev, unhop, { passive: true }); });
  ['wheel', 'touchstart', 'keydown'].forEach(function (ev) {
    on(window, ev, function (e) { if (chosen >= 0 && !(ev === 'keydown' && links.indexOf(e.target) >= 0)) { chosen = -1; kick(); } }, { passive: true });
  });

  // the browser moved us (back/forward, the skip link): whatever was lit by a click no longer applies
  ['hashchange', 'popstate'].forEach(function (ev) { on(window, ev, function () { chosen = -1; kick(); }); });

  links.forEach(function (a, i) {
    on(a, 'click', function (e) {
      e.preventDefault();
      var y = i === 0 ? 0 : sections[i].getBoundingClientRect().top + scrollY;
      chosen = i; chosenAt = performance.now(); chosenY = clamp(y, 0, root.scrollHeight - innerHeight);
      spy();
      leap(y);
      var to = i === 0 ? $('h1') : sections[i];
      to.tabIndex = -1;
      to.focus({ preventScroll: true });
      history.replaceState(null, '', i === 0 ? location.pathname : a.getAttribute('href'));
    });
  });

  // the mark: BS takes over top left once the intro's name has scrolled off the top
  // (on desktop that is after the roll, when the page itself moves on), and it leads back up
  var mark = $('.mark'), name = $('.corner h1');
  if (mark && name && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      var e = en[0];
      body.classList.toggle('is-gone', !e.isIntersecting && e.boundingClientRect.top < 0);
    }, { rootMargin: '-16px 0px 0px 0px' }).observe(name);
    on(mark, 'click', function (e) { e.preventDefault(); links[0].click(); });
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

  /* drag the roll with a mouse (touch scrolls natively); let go mid-swipe and it keeps gliding */
  var swallow = false;
  var stopGlide = function () { if (glide) { cancelAnimationFrame(glide.raf); glide = null; } };
  function fling(v) { // v: px per ms down the page, which is along the roll
    stopGlide();
    if (still.matches || d.hidden || Math.abs(v) < 0.05) return;
    glide = { v: v, t: performance.now(), y: scrollY, raf: 0 };
    var step = function (now) {
      var dt = Math.min(32, now - glide.t), max = root.scrollHeight - innerHeight;
      glide.t = now;
      glide.y += glide.v * dt;
      glide.v *= Math.exp(-dt / 325);   // the decay of an iOS flick
      if (glide.y <= 0 || glide.y >= max) { glide.y = clamp(glide.y, 0, max); glide.v = 0; }
      scrollTo(0, glide.y);
      if (Math.abs(glide.v) > 0.01) glide.raf = requestAnimationFrame(step); else glide = null;
    };
    glide.raf = requestAnimationFrame(step);
  }
  ['touchstart', 'keydown', 'pointerdown'].forEach(function (ev) { on(window, ev, stopGlide, { passive: true }); }); // any new input wins

  on(reel, 'pointerdown', function (e) {
    if (!pinned() || e.pointerType !== 'mouse' || e.button !== 0) return;
    e.preventDefault();
    stopGlide();
    drag = { x: e.clientX, y: scrollY, id: e.pointerId, moved: false, trail: [] };
  });
  on(window, 'pointermove', function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 5) {
      drag.moved = true;
      reel.classList.add('is-dragging');
      try { reel.setPointerCapture(drag.id); } catch (err) {}
    }
    if (drag.moved) {
      scrollTo(0, drag.y - dx);
      drag.trail.push([performance.now(), e.clientX]);
      if (drag.trail.length > 6) drag.trail.shift();
    }
  });
  var drop = function () {
    if (!drag) return;
    swallow = drag.moved;
    // let go while still moving and the roll carries on; let go after holding still and it stays put
    var now = performance.now(), recent = drag.trail.filter(function (p) { return now - p[0] < 100; });
    if (drag.moved && recent.length > 1 && now - recent[recent.length - 1][0] < 60) {
      var a = recent[0], b = recent[recent.length - 1];
      fling(clamp(-(b[1] - a[1]) / ((b[0] - a[0]) || 1), -6, 6));
    }
    drag = null;
    reel.classList.remove('is-dragging');
    setTimeout(function () { swallow = false; });
  };
  on(window, 'pointerup', drop);
  on(window, 'pointercancel', drop);
  on(reel, 'click', function (e) { if (swallow) { e.preventDefault(); e.stopPropagation(); } }, true);
  on(reel, 'dragstart', function (e) { e.preventDefault(); });

  /* arrow keys step frame by frame */
  var behavior = function (instant) { return instant || still.matches ? 'auto' : 'smooth'; };
  function go(i, instant) {   // centre frame i (never quite at the ends, so it stays a frame and not "the start")
    aim = i = clamp(i, 0, shots.length - 1);
    aimAt = Date.now();
    if (pinned()) scrollTo({ top: top + clamp(centers[i] - reel.clientWidth / 2, 9, dist - 9), behavior: behavior(instant) });
    else strip.scrollTo({ left: clamp(centers[i] - strip.clientWidth / 2, 9, strip.scrollWidth - strip.clientWidth - 9), behavior: behavior(instant) });
  }
  var rewind = function () { if (pinned()) scrollTo({ top: 0, behavior: behavior() }); else strip.scrollTo({ left: 0, behavior: behavior() }); };
  var toEnd = function () { if (pinned()) scrollTo({ top: top + dist, behavior: behavior() }); else strip.scrollTo({ left: strip.scrollWidth, behavior: behavior() }); };

  on(window, 'keydown', function (e) {
    var dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!dir || mode !== 'strip' || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || body.classList.contains('selah-on')) return;
    var rr = reel.getBoundingClientRect();
    if (pinned() ? scrollY > top + dist + innerHeight / 2 : rr.bottom < 0 || rr.top > innerHeight) return;   // roll is off screen
    e.preventDefault();
    var x = pinned() ? cur : strip.scrollLeft, max = pinned() ? dist : strip.scrollWidth - strip.clientWidth;
    var base = x < 8 ? -1 : max > 0 && x > max - 8 ? shots.length : active;
    var n = (Date.now() - aimAt < 600 ? aim : base) + dir;   // keys pressed in quick succession build on each other
    aimAt = Date.now();
    if (n < 0) { aim = -1; return rewind(); }
    if (n >= shots.length) { aim = shots.length; return toEnd(); }
    go(n);
  });

  // tabbing keeps the focused frame on screen
  on(strip, 'focusin', function (e) {
    reel.scrollLeft = 0;
    if (!pinned()) return;
    var s = e.target.closest('.shot');
    if (s) go(shots.indexOf(s), true); else scrollTo(0, top + dist);
  });

  /* strip / grid: the frames glide to their new places (View Transitions, where they can really run) */
  var shotFrames = shots.map(function (sh) { return $('.frame', sh); });
  var toggles = $$('.views button');
  var morph = function (fn, done) {
    if (!d.startViewTransition || still.matches || d.hidden) { fn(); if (done) done(); return; }
    var t = d.startViewTransition(fn);
    t.ready.catch(function () {});
    if (done) t.finished.then(done, done);
  };
  toggles.forEach(function (b) {
    on(b, 'click', function () {
      var v = b.getAttribute('data-view');
      if (v === mode) return;
      stopGlide(); unhop();
      shotFrames.forEach(function (f, i) { f.style.viewTransitionName = 'shot-' + i; });
      morph(function () {
        mode = v;
        body.setAttribute('data-view', v);
        toggles.forEach(function (t) { t.setAttribute('aria-pressed', String(t === b)); });
        measure();
        scrollTo(0, 0);
        strip.scrollLeft = 0;
        frame(true);
      }, function () { shotFrames.forEach(function (f) { f.style.viewTransitionName = ''; }); });
    });
  });

  on(window, 'resize', function () { requestAnimationFrame(measure); });
  on(pin, 'change', measure);
  if ('ResizeObserver' in window) new ResizeObserver(function () { measure(); }).observe(reel);
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(measure);
  on(window, 'load', function () {
    measure();
    // arriving at /#apps or /#contact: the roll's height is only known now
    var t = location.hash && sections.filter(function (sec) { return sec && '#' + sec.id === location.hash; })[0];
    if (t) {
      chosen = sections.indexOf(t); chosenAt = performance.now();
      scrollTo(0, t.getBoundingClientRect().top + scrollY);
      chosenY = scrollY;
      spy();
    }
  });
  measure();
})();
