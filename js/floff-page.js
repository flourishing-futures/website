/* ------------------------------------------------------------------ *
 * The Floff page (flofffordesktop.html, at /flofffordesktop): a desktop that stays on screen
 * while the chapters scroll over it, with the real Floff in the corner.
 *
 * Floff runs in an iframe (floff-app/index.html?embed, copied from the
 * Floff project by its tools/sync-site.sh), so its CSS never meets the
 * site's. This file plays the desktop app's part for it:
 *   - click-through: the iframe ignores the mouse except over Floff's own
 *     shapes (its hit rects), like the app's transparent window;
 *   - the cursor: forwarded so Floff's eye follows it across the page;
 *   - chapters: as each one comes into view Floff gets a cue, and unlocks
 *     what it may do from then on (quips and pats, then its tools). An
 *     unlock is never taken back, and jumping ahead with the dock unlocks
 *     everything up to there.
 * It also runs the wallpaper, the dock, the menu-bar clock and tray menu,
 * and the notification banners.
 *
 * Messages to Floff are documented in floff-app/js/shell.js (embedHost).
 * ------------------------------------------------------------------ */
(function () {
  'use strict';

  // ------------------------------------------------------------ settings
  var FOCUS_AT = 0.55;        // a chapter is "current" once its top passes this far down the screen
  var CUE_FOCUS_AT = 0.62;    // a window's cue fires once its middle is above this line...
  var CUE_SETTLE_MS = 700;    // ...and has stayed there this long (scrolling past fast says nothing)
  var CUE_GAP_MS = 3200;      // at least this long between two cued lines
  var NOTE_MS = 6500;         // a notification banner stays this long
  var HINT_MS = 9000;         // "hover me" hints fade after this long, if unused

  var CHAPTERS = ['wake', 'challenge', 'meet', 'moments', 'modes', 'privacy', 'principles', 'defunct', 'beyond'];
  // What each chapter unlocks (for itself and every chapter after it).
  var UNLOCKS = { moments: 'quips', modes: 'menu' };
  // The banner that announces an unlock. Page copy, not Floff's lines.
  var UNLOCK_NOTES = {
    quips: { title: 'Floff can chat now', body: 'Rest your cursor on it for a thought, or give it a pat.' },
    menu: { title: 'Floff’s tools are open', body: 'Click Floff for its menu, or try a tool from the page.' }
  };
  var HINTS = { quips: 'Hover me', menu: 'Click me' };

  var root = document.documentElement;
  var desk = document.getElementById('desktop');
  var frame = document.getElementById('ffdFloff');
  if (!desk || !frame) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var touch = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  // On touch there's no hover: a tap on Floff is the way in, and the
  // "chat" banner says so.
  if (touch) {
    HINTS.quips = HINTS.menu = 'Tap me';
    UNLOCK_NOTES.quips.body = 'Give it a pat: rub it back and forth.';
    UNLOCK_NOTES.menu.body = 'Tap Floff for its menu, or try a tool from the page.';
  }

  // --------------------------------------------------- talking to Floff
  var ready = false, outbox = [];
  function send(cmd, args) {
    if (!ready) { outbox.push([cmd, args]); return; }
    frame.contentWindow.postMessage({ floff: cmd, args: args || null }, '*');
  }

  var rects = [];            // Floff's solid shapes, in the iframe's px
  var cardOpen = false;
  var live = false;          // the iframe is taking the mouse right now
  function setLive(on) {
    if (on === live) return;
    live = on;
    frame.classList.toggle('is-live', on);
  }

  window.addEventListener('message', function (e) {
    if (e.source !== frame.contentWindow || !e.data || !e.data.floff) return;
    var a = e.data.args || {};
    switch (e.data.floff) {
      case 'ready':
        ready = true;
        outbox.splice(0).forEach(function (m) { send(m[0], m[1]); });
        applyDen();
        break;
      case 'set_hit_rects': rects = a.rects || []; break;
      case 'pass': if (!(touch && cardOpen)) setLive(false); break;
      case 'card':
        cardOpen = !!a.open;
        // On a touch screen an open card keeps the frame live, so its
        // buttons take taps; it hands back once the card closes.
        if (touch) setLive(cardOpen);
        if (a.open) hideHint('menu');
        break;
      case 'locked': hint('Keep scrolling', true); break;
      case 'used': hideHint(a.what === 'pet' || a.what === 'hover' ? 'quips' : a.what); break;
      case 'want_keyboard': break;
      case 'release_keyboard': break;
    }
  });

  function inRects(x, y) {
    return rects.some(function (r) { return x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3]; });
  }
  function local(e) {
    var b = frame.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  }

  // The cursor over the page: Floff's eye follows it. Over one of Floff's
  // shapes, the iframe takes the mouse itself until it says "pass".
  var lastMove = 0;
  document.addEventListener('mousemove', function (e) {
    var p = local(e);
    if (inRects(p.x, p.y)) { setLive(true); send('cursor', p); return; }
    var now = performance.now();
    if (now - lastMove < 32) return;   // ~30 a second is plenty for an eye
    lastMove = now;
    send('cursor', p);
  }, { passive: true });
  document.addEventListener('mouseleave', function () { send('cursor', { x: null }); });

  // A press anywhere else on the page closes Floff's menus (an activity
  // stays open). On touch, a tap on Floff opens its menu.
  document.addEventListener('pointerdown', function (e) {
    if (e.target === frame) return;
    var p = local(e);
    if (e.pointerType !== 'mouse' && !cardOpen && inRects(p.x, p.y)) {
      e.preventDefault();
      send('click');
      return;
    }
    send('clickAway');
  });

  // ------------------------------------------------------------- unlocks
  var unlocked = {};
  function unlock(what, quiet) {
    if (unlocked[what]) return;
    unlocked[what] = true;
    send('unlock', { what: what });
    desk.classList.add('can-' + what);
    if (quiet) return;
    var n = UNLOCK_NOTES[what];
    if (n) note(n.title, n.body);
    hint(HINTS[what], false, what);
  }

  // ------------------------------------------------------------ chapters
  var chapterEls = CHAPTERS.map(function (id) {
    return id === 'beyond' ? document.getElementById('beyond') : desk.querySelector('.ffp-chap[data-chapter="' + id + '"]');
  });
  var current = null, seen = {};
  var dockApps = Array.prototype.slice.call(document.querySelectorAll('.ffd-dock__app'));

  function enter(id) {
    if (id === current) return;
    var was = current;
    current = id;
    desk.setAttribute('data-chapter', id);
    dockApps.forEach(function (a) { a.classList.toggle('is-current', a.getAttribute('data-chapter') === id); });

    // Everything up to here is unlocked.
    var at = CHAPTERS.indexOf(id);
    CHAPTERS.slice(0, at + 1).forEach(function (c) { if (UNLOCKS[c]) unlock(UNLOCKS[c]); });

    // Lights out (and beyond): the desktop sleeps, Floff dozes.
    var asleep = id === 'defunct' || id === 'beyond';
    var wasAsleep = was === 'defunct' || was === 'beyond';
    if (asleep !== wasAsleep) { send('doze', { on: asleep }); applyDen(); }
    desk.classList.toggle('is-asleep', asleep);

    // The tray menu drops open by itself for its chapter, unless one of
    // Floff's cards is up (an activity you're in the middle of wins).
    tray(id === 'privacy' && !cardOpen);
    if (id !== 'modes') setWall(null);

    if (!seen[id]) {
      seen[id] = true;
      if (id === 'meet') send('anim', { name: 'bob' });
    }
  }

  // Which chapter is current, and which cued window is in focus.
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var vh = window.innerHeight, id = CHAPTERS[0];
      chapterEls.forEach(function (el, i) {
        if (el && el.getBoundingClientRect().top < vh * FOCUS_AT) id = CHAPTERS[i];
      });
      enter(id);
      if (id === 'modes') setWall(focused(modeEls));
      cueFocus(focused(cueEls));
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  /** The last of `els` whose middle has come above the focus line. */
  function focused(els) {
    var line = window.innerHeight * CUE_FOCUS_AT, pick = null;
    els.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top + r.height / 2 < line && r.bottom > 0) pick = el;
    });
    return pick;
  }

  // ---------------------------------------------------------------- cues
  // Elements with data-cue-line (a library line id), data-cue-anim (a
  // move) or data-cue-ending ("tool:index", a tool's closing line) give
  // Floff a cue once each per visit, when they settle into focus.
  var cueEls = Array.prototype.slice.call(desk.querySelectorAll('[data-cue-line], [data-cue-anim], [data-cue-ending]'));
  var cued = [], cueTimer = null, cueCandidate = null, lastCueAt = 0;

  function cueFocus(el) {
    if (el === cueCandidate) return;
    cueCandidate = el;
    clearTimeout(cueTimer);
    if (!el || cued.indexOf(el) >= 0) return;
    var wait = Math.max(CUE_SETTLE_MS, lastCueAt + CUE_GAP_MS - Date.now());
    cueTimer = setTimeout(function () { fireCue(el); }, wait);
  }

  function fireCue(el) {
    if (el !== cueCandidate || cued.indexOf(el) >= 0 || cardOpen) return;
    // Lines need Floff to be allowed to chat (they all sit after that unlock).
    if (el.hasAttribute('data-cue-line') && !unlocked.quips) return;
    cued.push(el);
    lastCueAt = Date.now();
    el.classList.add('is-cued');
    if (el.hasAttribute('data-cue-line')) {
      var ctx = null;
      try { ctx = JSON.parse(el.getAttribute('data-cue-ctx') || 'null'); } catch (_) {}
      send('line', { id: el.getAttribute('data-cue-line'), ctx: ctx });
    } else if (el.hasAttribute('data-cue-ending')) {
      var p = el.getAttribute('data-cue-ending').split(':');
      send('ending', { tool: p[0], i: +p[1] || 0 });
    } else {
      send('anim', { name: el.getAttribute('data-cue-anim') });
    }
  }

  // ------------------------------------------------- wallpaper by mode
  var modeEls = Array.prototype.slice.call(desk.querySelectorAll('[data-wall]'));
  function setWall(el) {
    var wall = el ? el.getAttribute('data-wall') : null;
    if (wall) desk.setAttribute('data-wall', wall); else desk.removeAttribute('data-wall');
  }

  // ------------------------------------------------------- "Try it"
  desk.addEventListener('click', function (e) {
    var b = e.target.closest('[data-try-tool]');
    if (!b) return;
    unlock('menu', true);
    send('tool', { id: b.getAttribute('data-try-tool') });
  });

  // ------------------------------------------------------- notifications
  var notes = document.getElementById('ffdNotes');
  function note(title, body) {
    if (!notes) return;
    var n = document.createElement('div');
    n.className = 'ffd-note';
    n.innerHTML = '<img src="img/floff/app-icon.png?v=20261101mvp" width="34" height="34" alt="">' +
      '<p><b></b><span></span></p>';
    n.querySelector('b').textContent = title;
    n.querySelector('span').textContent = body;
    notes.appendChild(n);
    requestAnimationFrame(function () { n.classList.add('is-in'); });
    setTimeout(function () {
      n.classList.remove('is-in');
      setTimeout(function () { n.remove(); }, 400);
    }, NOTE_MS);
  }

  // The little label pointing at Floff ("Hover me").
  var hintEl = document.getElementById('ffdHint'), hintFor = null, hintTimer = null;
  function hint(text, brief, what) {
    if (!hintEl || !text) return;
    hintFor = what || null;
    hintEl.textContent = text;
    hintEl.classList.add('is-in');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(function () { hintEl.classList.remove('is-in'); }, brief ? 3200 : HINT_MS);
  }
  function hideHint(what) {
    if (hintEl && what && hintFor === what) hintEl.classList.remove('is-in');
  }

  // ------------------------------------------------- menu bar: tray, clock
  var trayBtn = document.getElementById('ffdTray');
  var trayMenu = document.getElementById('ffdTrayMenu');
  var trayPinned = false;
  function tray(open) {
    if (!trayMenu) return;
    open = open || trayPinned;
    trayMenu.hidden = !open;
    desk.classList.toggle('is-tray-open', open);   // banners step aside
    trayBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  if (trayBtn) trayBtn.addEventListener('click', function () {
    trayPinned = trayMenu.hidden;
    tray(trayPinned);
  });

  var clock = document.getElementById('ffdClock');
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function tick() {
    var d = new Date();
    var h = d.getHours(), m = d.getMinutes();
    clock.textContent = DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + '  ' +
      (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }
  if (clock) { tick(); setInterval(tick, 15000); }

  // ------------------------------------------------- layout and themes
  // The desktop is one screen tall under the nav (on phones the nav is a
  // bar along the bottom instead).
  var nav = document.getElementById('siteNav');
  function sizeDesk() {
    var h = nav ? nav.offsetHeight : 0;
    var bottomBar = nav && getComputedStyle(nav).position === 'fixed';
    root.style.setProperty('--ffd-top', bottomBar ? '0px' : h + 'px');
    root.style.setProperty('--ffd-h', (window.innerHeight - h) + 'px');
  }
  sizeDesk();
  window.addEventListener('resize', sizeDesk);
  window.addEventListener('load', sizeDesk);

  // A dark wallpaper (Very Dark, or lights out) turns the den to sand, as
  // the app does on a dark screen.
  function applyDen() {
    var dark = root.getAttribute('data-theme') === 'dark' || desk.classList.contains('is-asleep') || current === 'defunct' || current === 'beyond';
    send('den', { den: dark ? 'sand' : 'ink' });
  }
  document.addEventListener('ff:themechange', function () { setTimeout(applyDen, 50); });

  // ------------------------------------------------------- reveals
  // One-way: things rise in once and stay (as on the other pages).
  var revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    Array.prototype.forEach.call(revealEls, function (el) { io.observe(el); });
  } else {
    Array.prototype.forEach.call(revealEls, function (el) { el.classList.add('is-in'); });
  }

  onScroll();
})();
