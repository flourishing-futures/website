/* ------------------------------------------------------------------ *
 * Essay page (morethanmachines.html)
 *
 *  - Reading progress: the strip at the top of the window fills as you
 *    read, in the colour of the chapter you're in.
 *  - Nav mark (desktop): once the headline scrolls away, the nav's spare
 *    right-hand column names the chapter you're reading. Click it to go
 *    back to the top.
 *  - Read time: counted from the essay text, so it stays right as the
 *    copy is edited.
 *  - Copy link / Copy citation buttons.
 *  - The end mark's dots hop once when you reach the last line.
 * ------------------------------------------------------------------ */
(function () {
  'use strict';

  /* ---------- Settings ---------- */
  var WORDS_PER_MINUTE = 230;   // a comfortable long-form reading pace
  var INTRO_COLOUR = '#E42600'; // progress colour before chapter I (About red)
  var DONE_MS = 1800;           // how long "Copied" shows before resetting
  var CHAPTER_LINE = 0.35;      // a chapter becomes "current" when its top passes 35% down the window

  var bar = document.getElementById('essayProgress');
  var mark = document.getElementById('essayNavmark');
  var label = mark && mark.querySelector('.essay-navmark__label');
  var head = document.querySelector('.essay-head');
  var article = document.querySelector('.essay');
  var lastLine = document.querySelector('.essay-last');
  var chapters = Array.prototype.slice.call(document.querySelectorAll('.chapter'));
  var root = document.documentElement;

  /* ---------- Read time ---------- */
  var readEl = document.getElementById('essayReadTime');
  if (readEl) {
    var text = Array.prototype.map.call(
      document.querySelectorAll('.essay-head h1, .essay > .essay-body > p, .chapter .essay-body > p, .chapter__title'),
      function (el) { return el.textContent; }
    ).join(' ');
    var words = (text.match(/\S+/g) || []).length;
    readEl.textContent = Math.max(1, Math.round(words / WORDS_PER_MINUTE)) + ' min read';
  }

  /* ---------- Chapter colour (resolves var(--yellow) etc. to a value) ---------- */
  function chapterColour(ch) {
    return getComputedStyle(ch).getPropertyValue('--ch').trim() || INTRO_COLOUR;
  }

  /* ---------- Scroll: progress + current chapter ---------- */
  var lastP = -1, lastChapter = null, lastOn = null, ticking = false;

  function update() {
    ticking = false;
    var vh = window.innerHeight;

    // Progress runs from the top of the article to the last line of the essay
    // (not the credits underneath), so the bar is full as you finish reading.
    if (bar && article) {
      var start = article.getBoundingClientRect().top + window.scrollY;
      var endEl = lastLine || article;
      var end = endEl.getBoundingClientRect().bottom + window.scrollY - vh * 0.85;
      var p = (window.scrollY - start) / Math.max(1, end - start);
      p = Math.min(1, Math.max(0, p));
      if (Math.abs(p - lastP) > 0.0005) {
        bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
        lastP = p;
      }
    }

    // Current chapter = the last one whose top has passed the chapter line.
    var current = null;
    for (var i = 0; i < chapters.length; i++) {
      if (chapters[i].getBoundingClientRect().top < vh * CHAPTER_LINE) current = chapters[i];
    }
    if (current !== lastChapter) {
      lastChapter = current;
      root.style.setProperty('--progress', current ? chapterColour(current) : INTRO_COLOUR);
      if (label) {
        label.textContent = current
          ? current.getAttribute('data-chapter') + ' · ' + current.getAttribute('data-label')
          : 'More Than Machines';
      }
    }

    // Nav mark shows once the headline is out of view.
    if (mark && head) {
      var on = head.getBoundingClientRect().bottom < 0;
      if (on !== lastOn) { mark.classList.toggle('is-on', on); lastOn = on; }
    }
  }

  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('load', onScroll);
  update();

  if (mark) {
    mark.addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---------- Copy buttons ---------- */
  function copyText(str) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(str);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = str;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy') ? resolve() : reject(); } catch (err) { reject(err); }
      document.body.removeChild(ta);
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-copy]'), function (btn) {
    var original = btn.textContent;
    btn.addEventListener('click', function () {
      var what = btn.getAttribute('data-copy');
      var str = what === 'cite'
        ? (document.getElementById('essayCite') || {}).textContent || ''
        : location.href.split('#')[0];
      copyText(str.replace(/\s+/g, ' ').trim()).then(function () {
        btn.textContent = 'Copied';
        btn.classList.add('is-done');
        setTimeout(function () { btn.textContent = original; btn.classList.remove('is-done'); }, DONE_MS);
      }, function () {
        btn.textContent = 'Couldn’t copy';
        setTimeout(function () { btn.textContent = original; }, DONE_MS);
      });
    });
  });

  /* ---------- End mark hop ---------- */
  var endmark = document.querySelector('.endmark');
  if (endmark && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { endmark.classList.add('is-reached'); io.disconnect(); }
      });
    }, { rootMargin: '0px 0px -15% 0px' });
    io.observe(endmark);
  }
})();
