/* Selah's pause, for real: dim the page, drop the notch, one verse, one breath, Amen.
   Opened by the "try the notch" button in the Selah row of the apps list. */
(function () {
  var pauseGo = document.getElementById('pauseGo');
  var island = document.getElementById('selahIsland');
  if (!pauseGo || !island) return;

  var verses = [
    ['“Be still, and know that I am God.”', 'Psalm 46:10'],
    ['“Pray without ceasing.”', '1 Thessalonians 5:17'],
    ['“The Lord is my shepherd; I shall not want.”', 'Psalm 23:1']
  ];
  var vi = 0;
  var dim = document.getElementById('selahDim');
  var hint = document.getElementById('selahHint');
  var cue = document.getElementById('prayCue');
  var measure = document.getElementById('verseMeasure');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var timers = [];
  var later = function (fn, ms) { timers.push(setTimeout(fn, reduce ? Math.min(ms, 300) : ms)); };
  var clearTimers = function () { timers.forEach(clearTimeout); timers = []; };
  var setState = function (st) { island.setAttribute('data-state', st); };
  var outside = [document.querySelector('.controls'), document.querySelector('.mark'), document.querySelector('main')];
  var open = false;

  var openPause = function () {
    if (open) return;
    open = true; clearTimers();
    var v = verses[vi++ % verses.length];
    document.getElementById('islandVerse').textContent = v[0];
    document.getElementById('islandCite').textContent = v[1];
    measure.textContent = v[0];
    var lines = Math.max(1, Math.round(measure.getBoundingClientRect().height / parseFloat(getComputedStyle(measure).lineHeight)));
    island.style.setProperty('--dh', 128 + lines * 22);
    island.classList.remove('can-amen');
    dim.hidden = false; hint.hidden = false; island.hidden = false;
    outside.forEach(function (el) { if (el) el.inert = true; });
    void island.offsetWidth;
    document.body.classList.add('selah-on');
    later(function () { setState('closed'); }, 700);
    later(function () { document.getElementById('nudgeText').textContent = 'now'; setState('nudge'); }, 1500);
    later(function () { setState('due'); }, 2900);
    later(function () { document.getElementById('islandBegin').focus({ preventScroll: true }); }, 3500);
  };

  var closePause = function () {
    if (!open) return;
    clearTimers();
    island.classList.remove('can-amen');
    setState('closed');
    later(function () { setState('off'); document.body.classList.remove('selah-on'); }, 650);
    later(function () {
      dim.hidden = true; hint.hidden = true; island.hidden = true; open = false;
      outside.forEach(function (el) { if (el) el.inert = false; });
      pauseGo.focus({ preventScroll: true });
    }, 1600);
  };

  pauseGo.addEventListener('click', openPause);
  document.getElementById('islandBegin').addEventListener('click', function () {
    clearTimers();
    setState('praying');
    cue.textContent = 'breathe in';
    // the arc's 8s cycle: 4s in, 4s out; Amen arrives after one full breath
    later(function () { cue.textContent = 'breathe out'; }, 4000);
    later(function () { cue.textContent = 'breathe in'; island.classList.add('can-amen'); document.getElementById('islandAmen').focus({ preventScroll: true }); }, 8000);
    later(function () { cue.textContent = 'breathe out'; }, 12000);
    later(function () { cue.textContent = 'breathe in'; }, 16000);
  });
  document.getElementById('islandAmen').addEventListener('click', function () {
    clearTimers();
    setState('amen');
    later(closePause, 2200);
  });
  document.getElementById('islandLater').addEventListener('click', function () {
    clearTimers();
    document.getElementById('nudgeText').textContent = '5 min';
    document.getElementById('nudgeArc').setAttribute('stroke-dasharray', '17 100');
    setState('snooze');
    later(function () { document.getElementById('nudgeArc').setAttribute('stroke-dasharray', '4 100'); closePause(); }, 1800);
  });
  dim.addEventListener('click', closePause);
  document.addEventListener('keydown', function (e) {
    if (!open) return;
    if (e.key === 'Escape') { closePause(); return; }
    if (e.key === 'Tab') {
      var btns = [].slice.call(island.querySelectorAll('.panel button')).filter(function (b) { return b.offsetParent && getComputedStyle(b).pointerEvents !== 'none'; });
      if (!btns.length) { e.preventDefault(); return; }
      var i = btns.indexOf(document.activeElement);
      e.preventDefault();
      btns[(i + (e.shiftKey ? -1 : 1) + btns.length) % btns.length].focus();
    }
  });
})();
