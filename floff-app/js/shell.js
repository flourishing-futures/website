/* The shell: connects Floff's brain, body, bubble and card to the desktop
 * app (Rust side, via Tauri) or, when opened in a plain browser, to a
 * preview harness so Floff can be tried without building anything.
 *
 * Desktop events in:  floff://cursor   [x, y, overFloff]  (window px)
 *                     floff://senses   idle, app, aiApp, terminal, writingTo, copiedFrom, claudeRunning, quietApp
 *                     floff://claude   a Claude Code moment (kind + counts only)
 *                     floff://state    chattiness, snoozeUntil, connected, layout
 *                     floff://layout   where Floff sits in the window: x, y, side, below
 *                     floff://say      a user-ish moment ("already_here"...)
 *                     floff://tray     tray actions that need local time
 *                     floff://drag-end moved?
 *                     floff://click-away  a click landed outside Floff
 * Commands out:       ready, set_hit_rects, drag_start, set_snooze,
 *                     want_keyboard, release_keyboard
 *
 * A third host: embedded in a web page (index.html?embed, in an iframe on
 * the FF site's Floff page). The page plays the desktop's part over
 * postMessage: it sends the cursor, unlocks what Floff may do as the reader
 * scrolls, and cues lines; Floff sends back its hit rects so the page can
 * let clicks fall through everywhere else. See embedHost() below.
 */
(function () {
  'use strict';

  // ------------------------------------------------------------ settings
  var THINK_EVERY_MS = 5000;   // how often the brain is asked whether to speak
  var HIT_PAD = 4;             // px of slack around clickable shapes

  var TAURI = window.__TAURI__;
  var desktop = !!(TAURI && TAURI.core);
  var embed = !desktop && /[?&]embed(?=[&=]|$)/.test(location.search);
  var invoke = desktop ? TAURI.core.invoke : embed ? toPage : function () { return Promise.resolve(null); };

  function toPage(cmd, args) {
    window.parent.postMessage({ floff: cmd, args: args || null }, '*');
    return Promise.resolve(null);
  }

  // Embedded, the page decides when Floff may chat and open its menus (as
  // the reader reaches those parts of the page). Elsewhere nothing is locked.
  var locked = embed ? { quips: true, menu: true } : {};
  function can(what) { return !locked[what]; }
  var listen = desktop ? TAURI.event.listen : function () {};

  var Body = window.FloffBody;
  var Bubble = window.FloffBubble;
  var Card = window.FloffCard;
  var ACT = window.FLOFF_ACTIVITIES;
  var TOOLS = ACT.TOOLS;

  var stage = document.getElementById('stage');
  var floffEl = document.getElementById('floff');
  var bubbleEl = document.getElementById('bubble');
  var cardEl = document.getElementById('card');

  var storage = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };
  var brain = window.FloffBrain.create({ library: window.FLOFF_LIBRARY, storage: storage });
  var state = { chattiness: 'extroverted', snoozeUntil: 0, connected: false, side: 'right' };

  // ---------------------------------------------------------- hit rects
  // Tell the Rust side which parts of the window are "solid", so clicks
  // anywhere else fall through to whatever is underneath.
  var lastRects = '';
  var hitRects = [];
  var floffHit = document.getElementById('floffHit');
  function reportHitRects() {
    var rects = [];
    // Floff's own hit area shrinks when it tucks into its den.
    [floffHit, bubbleEl, cardEl].forEach(function (el) {
      if (el.hidden || (el !== floffHit && !el.offsetParent)) return;
      var r = el.getBoundingClientRect();
      if (r.width && r.height) rects.push([r.left - HIT_PAD, r.top - HIT_PAD, r.width + HIT_PAD * 2, r.height + HIT_PAD * 2].map(Math.round));
    });
    var key = JSON.stringify(rects);
    if (key === lastRects) return;
    lastRects = key;
    hitRects = rects;
    invoke('set_hit_rects', { rects: rects });
  }
  function inRects(x, y) {
    return hitRects.some(function (r) { return x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3]; });
  }
  // Rects move with animations (pops, card growth), so keep them current
  // while anything is open, and re-check on changes.
  setInterval(reportHitRects, 400);
  window.addEventListener('resize', reportHitRects);
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(reportHitRects);
    ro.observe(cardEl); ro.observe(bubbleEl);
  }

  // -------------------------------------------------------------- speech

  function snoozed() { return Date.now() < state.snoozeUntil * 1000; }

  function speak(line, opts) {
    if (!line) return;
    if (Card.isOpen()) return;   // never talk over an open card
    // An offer opens a tool, so it waits until the tools are unlocked.
    if (line.action && !can('menu')) line = Object.assign({}, line, { action: null });
    var offerLabel = line.action && TOOLS[line.action] ? (TOOLS[line.action].name + ' →') : null;
    Body.engage('talking', true);   // up out of the den to say it
    Bubble.show(line, Object.assign({ offerLabel: offerLabel }, opts));
    Body.bob();
    if (line.anim) setTimeout(function () { Body.play(line.anim); }, 350);
  }

  /** Say a line of Floff's own (an activity's release line, say). */
  function sayText(text, opts) {
    if (text) speak({ id: null, text: text, format: 'wink' }, opts);
  }

  function sayMoment(moment, ctx, opts) { speak(brain.say(moment, ctx), opts); }

  // Clicking anywhere else tucks the bubble away, and closes the menus. An
  // activity stays open: you may well be clicking away to do what it asked.
  function clickedAway() {
    Bubble.hide();
    var v = Card.view();
    if (v === 'launcher' || v === 'mode' || v === 'about') Card.close();
  }

  Bubble.onOffer(function (line) { if (line.action) Card.startTool(line.action); });
  Bubble.onChange(function () {
    Body.engage('talking', Bubble.isOpen());
    if (!Bubble.isOpen() && !Card.isOpen()) Body.relinger();
    reportHitRects();
  });
  Body.onTuck(function () { requestAnimationFrame(reportHitRects); setTimeout(reportHitRects, 350); });

  function think() {
    if (embed) return;   // on a web page Floff only speaks when the page cues it
    brain.setState({ busy: Card.isOpen() || Bubble.isOpen() || Body.isDozing() });
    var line = brain.tick();
    if (line) speak(line);
  }
  setInterval(think, THINK_EVERY_MS);

  // --------------------------------------------------------------- card

  // The tools' small moves: Floff is the actor (brief §E7). A curious tilt
  // for Think, a hop for each new Imagine card, slow breath for Reset.
  var lastScreen = null;
  Card.setHooks({
    greeting: function () {
      var l = brain.say('menu_greeting');
      return l ? l.text : 'Hello :3 How can I help you be more human today?';
    },
    justSay: function () { sayMoment('just_say'); },
    snooze: function () { snoozeFor(60 * 60, '1h'); },
    // Finished: the end screen was the release, and Floff almost always
    // signs off with a line from the tool's own pool (long enough to read,
    // and hovering holds it). Tools that end on a card said it there.
    toolDone: function (id) {
      if (TOOLS[id] && TOOLS[id].endOnCard) return;   // its last card already said it
      if (Math.random() >= ACT.RELEASE_CHANCE) return;
      setTimeout(function () { sayText(ACT.releaseLine(id)); }, 250);
    },
    // Left part-way: usually silence; now and then a reassurance.
    toolLeft: function () {
      if (Math.random() < ACT.EARLY_LEAVE.chance) {
        var lines = ACT.EARLY_LEAVE.lines;
        setTimeout(function () { sayText(lines[Math.floor(Math.random() * lines.length)], { brief: true }); }, 250);
      }
    },
    stepChanged: function (mode, kind) {
      var key = mode + kind;
      if (mode === 'think' && kind === 'ask' && key !== lastScreen) Body.play('ponder');
      lastScreen = key;
    },
    shuffled: function () { Body.play('hop'); },
    setBreathing: function (on) { Body.setBreathing(on); },
    breath: function (level) { Body.breath(level); },
    lookAway: function (on) { Body.gaze(on ? [0.7, -0.7] : null); },
    wantKeyboard: function () { return invoke('want_keyboard'); },
    releaseKeyboard: function () { return invoke('release_keyboard'); },
    changed: function () {
      // A card coming up clears any bubble. A card going away leaves it be:
      // "give you a prompt" and "hush" speak as the card closes.
      if (Card.isOpen()) Bubble.hide();
      Body.engage('card', Card.isOpen());
      if (!Card.isOpen()) { lastScreen = null; Body.relinger(); }
      requestAnimationFrame(reportHitRects);
    }
  });

  function snoozeFor(seconds, kind) {
    var until = Math.floor(Date.now() / 1000) + seconds;
    applyState({ snoozeUntil: until });
    invoke('set_snooze', { until: until, kind: kind });
    sayMoment('snooze_start');
  }

  function snoozeUntilTomorrow() {
    var t = new Date();
    t.setDate(t.getDate() + 1);
    t.setHours(8, 0, 0, 0);
    snoozeFor(Math.round((t.getTime() - Date.now()) / 1000), 'tomorrow');
  }

  // ------------------------------------------------------- the character
  // A click opens the menu; a drag moves Floff (the Rust side follows the
  // cursor until release, then tells us whether it was a drag).
  var pressed = false;
  floffEl.addEventListener('mousedown', function (e) {
    if (e.button !== 0) return;
    pressed = true;
    if (desktop) invoke('drag_start');
  });
  // A bubble that's still up goes first; the menu opens once it's gone, so
  // the two never overlap in a crossfade.
  var menuTimer = null;
  function clicked() {
    clearTimeout(menuTimer);
    if (!can('menu')) { Body.bob(); toPage('locked', { what: 'menu' }); return; }
    if (Card.isOpen()) { Card.close(); return; }
    Body.bob();
    var wait = Bubble.hide();
    if (wait) menuTimer = setTimeout(Card.showMenu, wait + 30);
    else Card.showMenu();
  }
  if (!desktop) {
    floffEl.addEventListener('click', clicked);
    // No drag-end from a desktop here, so a press ends with the button.
    document.addEventListener('mouseup', function () { pressed = false; });
  }
  floffEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); clicked(); }
  });

  // Playing with Floff (rubbing it) gets a pat line. Simply resting the
  // cursor on it for a second gets a little truth, a trick or a question;
  // rest there still and the next comes once that one has gone.
  Body.onPet(function () {
    if (Card.isOpen() || !can('quips')) return;
    sayMoment('pet');
    if (embed) toPage('used', { what: 'pet' });
  });
  Body.onLinger(function () {
    if (Card.isOpen() || Bubble.isOpen() || pressed || snoozed() || !can('quips')) return;
    sayMoment('hover');
    if (embed) toPage('used', { what: 'hover' });
  });

  // In a browser preview (or embedded, while the cursor is over Floff's
  // shapes) the page gets mouse events directly.
  if (!desktop) {
    document.addEventListener('mousemove', function (e) {
      Body.cursor(e.clientX, e.clientY);
      Body.hover(e.clientX, e.clientY);
      // Embedded, off Floff's shapes again: hand the mouse back to the page.
      if (embed && !inRects(e.clientX, e.clientY)) toPage('pass');
    });
    if (embed) document.documentElement.addEventListener('mouseleave', function () { toPage('pass'); });
    document.addEventListener('mousedown', function (e) {
      if (!e.target.closest('#floff, #bubble, #card, .preview')) clickedAway();
    });
  }

  // -------------------------------------------------------------- state

  function applyState(s) {
    for (var k in s) if (k in state || k === 'side') state[k] = s[k];
    brain.setState({ chattiness: state.chattiness, snoozeUntil: state.snoozeUntil, connected: state.connected });
    Body.setSnoozed(snoozed());
    if (s.layout) applyLayout(s.layout);
    else if (s.side) Body.setSide(s.side);
  }

  /* Where Floff sits in its window (from the Rust side, which moves the
   * window around Floff so it can go anywhere on screen). The "home" box's
   * edges are set so Floff lands at (x, y), its card on the open side. */
  var FLOFF_INSET = 10;   // --edge in css/floff.css
  function applyLayout(l) {
    var home = document.getElementById('home');
    var fw = floffEl.offsetWidth, fh = floffEl.offsetHeight;
    var W = window.innerWidth, H = window.innerHeight;
    var left = l.side === 'left';
    home.style.setProperty('--home-l', (left ? l.x - FLOFF_INSET : 0) + 'px');
    home.style.setProperty('--home-r', (left ? 0 : W - l.x - fw - FLOFF_INSET) + 'px');
    home.style.setProperty('--home-t', (l.below ? l.y : 0) + 'px');
    home.style.setProperty('--home-b', (l.below ? 0 : H - l.y - fh) + 'px');
    stage.toggleAttribute('data-below', !!l.below);
    Body.setSide(l.side);
    requestAnimationFrame(reportHitRects);
  }

  /* The den: black holes on light screens; on a dark screen it turns to
   * warm sand, a sandbar Floff lives in, so it doesn't vanish. Floff can't
   * see what's behind it (that would need screen recording, and Floff never
   * looks at your screen), so it follows the system's light or dark mode. */
  var darkMode = window.matchMedia('(prefers-color-scheme: dark)');
  var denOverride = embed ? 'ink' : null;   // embedded: the page's theme decides
  function applyDen() {
    var sand = denOverride ? denOverride === 'sand' : darkMode.matches;
    stage.setAttribute('data-den', sand ? 'sand' : 'ink');
  }
  if (darkMode.addEventListener) darkMode.addEventListener('change', applyDen);
  applyDen();
  setInterval(function () { Body.setSnoozed(snoozed()); }, 30000);

  // ------------------------------------------------------------ desktop

  if (desktop) {
    listen('floff://cursor', function (e) {
      var p = e.payload;
      Body.cursor(p[0], p[1]);
      Body.hover(p[2] ? p[0] : null, p[1]);
    });
    listen('floff://senses', function (e) {
      brain.observeSenses(e.payload);
      Body.senses(e.payload);
    });
    listen('floff://claude', function (e) { brain.observeClaude(e.payload); });
    listen('floff://state', function (e) { applyState(e.payload); });
    listen('floff://layout', function (e) { applyLayout(e.payload); });
    listen('floff://say', function (e) { sayMoment(e.payload); });
    listen('floff://tray', function (e) { if (e.payload === 'snooze_tomorrow') snoozeUntilTomorrow(); });
    listen('floff://click-away', clickedAway);
    listen('floff://drag-end', function (e) {
      pressed = false;
      if (!e.payload) clicked();   // didn't move: it was a click
      else Body.bob();
    });
  }

  // ------------------------------------------------------ browser preview
  // Opening src/index.html in a browser shows Floff with a small panel for
  // poking it: fire any moment, play animations, simulate Claude Code.

  function previewPanel() {
    document.documentElement.classList.add('is-preview');
    var css = document.createElement('style');
    css.textContent =
      'html.is-preview, html.is-preview body { background: #d9dde3; overflow: auto; }' +
      'html.is-preview .stage { position: absolute; left: auto; right: 24px; top: auto; bottom: 24px; width: 360px; height: 800px; outline: 1.5px dashed #9aa3ad; border-radius: 6px; inset: auto 24px 24px auto; }' +
      '.preview { position: fixed; left: 16px; top: 16px; width: 380px; max-height: calc(100vh - 32px); overflow: auto; background: #fff; border: 1.5px solid #1B1B1B; border-radius: 16px; padding: 14px 16px; font: 13px/1.4 "GT Maru", sans-serif; user-select: text; }' +
      '.preview h1 { font: 600 18px "Newsreader", serif; margin: 0 0 4px; } .preview h2 { font: 900 11px "GT Maru", sans-serif; margin: 12px 0 6px; color: #1934BE; }' +
      '.preview p { margin: 0 0 8px; color: #444; } .preview button { font: 400 12px "GT Maru", sans-serif; margin: 0 4px 4px 0; padding: 4px 9px; border-radius: 999px; border: 1.5px solid #1B1B1B; background: #fff; cursor: pointer; }' +
      '.preview button:hover { background: #5FFF84; } .preview select { font: inherit; } .preview code { font-size: 11px; }';
    document.head.appendChild(css);
    var M = window.FloffBrain.MOMENTS;
    var groups = { 'Asked for': [], 'Ambient & cues (no permissions)': [], 'Claude Code (connected)': [] };
    Object.keys(M).forEach(function (k) {
      var g = M[k].user ? 'Asked for' : M[k].tier === 'event' ? 'Claude Code (connected)' : 'Ambient & cues (no permissions)';
      groups[g].push(k);
    });
    var html = '<h1>Floff preview</h1><p>This is the desktop app’s face, running in a browser. Click Floff for the menu, wave the cursor at the eels (leave them alone and they tuck into their den), or fire moments below. In the real app Floff floats over everything; this box is its window.</p>';
    Object.keys(groups).forEach(function (g) {
      html += '<h2>' + g + '</h2>' + groups[g].map(function (k) { return '<button data-moment="' + k + '">' + k.replace(/_/g, ' ') + '</button>'; }).join('');
    });
    html += '<h2>Menus</h2><button data-menu="launcher">Launcher</button>' + ACT.MODES.map(function (m) { return '<button data-menu="' + m.id + '">' + m.label + '</button>'; }).join('');
    html += '<h2>Activities</h2>' + Object.keys(TOOLS).map(function (k) { return '<button data-tool="' + k + '">' + TOOLS[k].name + '</button>'; }).join('');
    html += '<h2>Body</h2><button data-anim="dance">dance</button><button data-anim="stretch">stretch</button><button data-anim="ponder">ponder</button><button data-anim="hop">hop</button><button data-anim="bob">bob</button><button data-blink>blink</button><button data-tuck="1">tuck</button><button data-tuck="0">stand</button><button data-doze="1">doze</button><button data-doze="0">wake</button><button data-side="left">park left</button><button data-side="right">park right</button><button data-below="1">near top</button><button data-below="0">near bottom</button><button data-den="sand">sand den</button><button data-den="ink">ink den</button>';
    html += '<h2>Brain</h2><p>Chattiness <select data-chat><option>introverted</option><option selected>extroverted</option></select> · <button data-fast>Fast-forward 30 min</button></p><p><code data-debug></code></p>';
    var panel = document.createElement('aside');
    panel.className = 'preview';
    panel.innerHTML = html;
    document.body.appendChild(panel);
    panel.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.moment) { Card.close(); speak(brain.preview(b.dataset.moment)); }
      if (b.dataset.menu) b.dataset.menu === 'launcher' ? Card.showMenu() : Card.showMode(b.dataset.menu);
      if (b.dataset.tool) Card.startTool(b.dataset.tool);
      if (b.dataset.anim) b.dataset.anim === 'bob' ? Body.bob() : Body.play(b.dataset.anim);
      if (b.hasAttribute('data-blink')) { stage.classList.add('is-blinking'); setTimeout(function () { stage.classList.remove('is-blinking'); }, 600); }
      if (b.dataset.tuck) Body.engage('preview', b.dataset.tuck === '0');
      if (b.dataset.doze) Body.senses({ idle: b.dataset.doze === '1' ? 9999 : 0 });
      if (b.dataset.side) { state.side = b.dataset.side; Body.setSide(b.dataset.side); }
      if (b.dataset.below) stage.toggleAttribute('data-below', b.dataset.below === '1');
      if (b.dataset.den) { denOverride = b.dataset.den; applyDen(); }
      if (b.hasAttribute('data-fast')) fastForward(30);
    });
    panel.querySelector('[data-chat]').addEventListener('change', function (e) { applyState({ chattiness: e.target.value }); });
    var dbg = panel.querySelector('[data-debug]');
    setInterval(function () { dbg.textContent = JSON.stringify(brain.debug()); }, 1000);

    // Deep links for demos and screenshots: #menu, #mode=think,
    // #tool=think.check_claim (&step=q2), #say=claude_turn_end, #side=left,
    // #below (Floff near the top of a screen), #den=sand, #tuck, #blink,
    // #bare (no panel).
    var q = {};
    location.hash.slice(1).split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) q[p[0]] = decodeURIComponent(p[1] || ''); });
    if ('bare' in q) panel.remove();
    if (q.side) { state.side = q.side; Body.setSide(q.side); }
    if ('below' in q) stage.setAttribute('data-below', '');
    if (q.den) { denOverride = q.den; applyDen(); }
    setTimeout(function () {
      if ('menu' in q) Card.showMenu();
      if (q.mode) Card.showMode(q.mode);
      if (q.tool) Card.startTool(q.tool, { step: q.step });
      if (q.say) speak(brain.preview(q.say));
      if ('tuck' in q) { Body.engage('hello', false); Body.engage('preview', false); setTimeout(function () { stage.classList.add('is-tucked'); }, 50); }
      if ('blink' in q) stage.classList.add('is-blinking');
    }, 900);
  }

  // ------------------------------------------------------- embedded host
  // The FF site's Floff page. Messages in (from the parent page):
  //   cursor {x, y}          the cursor, in this frame's px (null x = gone)
  //   unlock {what}          'quips' (hover and pat lines) · 'menu' (the tools)
  //   say {moment, ctx}      a line from a moment, ignoring budgets
  //   line {id, ctx}         one line from the library, by id
  //   sayText {text}         one exact line
  //   ending {tool, i}       a tool's own closing line (activities.js)
  //   menu · mode {id} · tool {id} · close · click (a tap on Floff)
  //   doze {on} · anim {name} · den {den} · clickAway
  // Messages out: ready · set_hit_rects {rects} · pass (the mouse has left
  //   Floff's shapes) · locked {what} · used {what} · card {open, view, tool}
  //   · want_keyboard · release_keyboard

  // A library line by id, its fill-ins ({streak}...) taken from ctx.
  function libraryLine(id, ctx) {
    var l = window.FLOFF_LIBRARY.filter(function (x) { return x.id === id; })[0];
    if (!l) return null;
    var text = l.text.replace(/\{(\w+)\}/g, function (all, k) { return ctx && ctx[k] != null ? ctx[k] : all; });
    return { id: l.id, text: text, format: l.format, action: l.action || null, anim: l.anim || null };
  }

  function embedHost() {
    document.documentElement.classList.add('is-embed');
    window.addEventListener('message', function (e) {
      if (e.source !== window.parent || !e.data || !e.data.floff) return;
      var m = e.data, a = m.args || {};
      switch (m.floff) {
        case 'cursor':
          // The cursor is over the page, not this frame: the frame's own
          // events cover the rest.
          if (a.x == null) { Body.hover(null, null); break; }
          Body.cursor(a.x, a.y);
          Body.hover(a.x, a.y);
          break;
        case 'unlock': delete locked[a.what]; break;
        case 'say': if (!Card.isOpen()) { Bubble.hide(); speak(brain.preview(a.moment, a.ctx)); } break;
        case 'sayText': if (!Card.isOpen()) { Bubble.hide(); sayText(a.text); } break;
        case 'line': if (!Card.isOpen()) { Bubble.hide(); speak(libraryLine(a.id, a.ctx)); } break;
        case 'ending': {
          var t = TOOLS[a.tool], lines = t ? ACT.endingsOf(t) : [];
          if (lines[a.i || 0] && !Card.isOpen()) { Bubble.hide(); sayText(lines[a.i || 0]); }
          break;
        }
        case 'menu': if (can('menu')) { Bubble.hide(); Card.showMenu(); } break;
        case 'mode': if (can('menu')) { Bubble.hide(); Card.showMode(a.id); } break;
        case 'tool': if (can('menu')) { Bubble.hide(); Card.startTool(a.id); } break;
        case 'close': Bubble.hide(); if (Card.isOpen()) Card.close(); break;
        case 'doze':
          if (a.on) { Bubble.hide(); if (Card.isOpen()) Card.close(); }
          Body.senses({ idle: a.on ? 9999 : 0 });
          break;
        case 'anim': a.name === 'bob' ? Body.bob() : Body.play(a.name); break;
        case 'den': denOverride = a.den; applyDen(); break;
        case 'clickAway': clickedAway(); break;
        case 'click': clicked(); break;   // a tap on Floff (touch screens)
      }
    });
    var lastCard = '';
    setInterval(function () {
      var c = JSON.stringify({ open: Card.isOpen(), view: Card.view(), tool: Card.tool() });
      if (c !== lastCard) { lastCard = c; toPage('card', JSON.parse(c)); }
    }, 250);
    toPage('ready');
  }

  // Preview only: pretend time passes, to see what Floff says unprompted.
  var skew = 0;
  function fastForward(minutes) {
    var realNow = Date.now;
    for (var i = 0; i < minutes * 12; i++) {
      skew += 5000;
      Date.now = function () { return realNow.call(Date) + skew; };
      brain.observeSenses({ idle: 3 });
      var l = brain.tick();
      Date.now = realNow;
      if (l) { speak(l); break; }
    }
  }

  // --------------------------------------------------------------- start

  // Floff rises out of its den and, most times it starts, says hello once
  // it's up (the brain decides: not while snoozed or on a call).
  function arrive() {
    Body.arrive();
    setTimeout(function () {
      // Already talking, or the menu's open: the hello can wait for tomorrow.
      // On a web page, every visit is the first: Floff always says hello.
      if (!Bubble.isOpen() && !Card.isOpen()) speak(embed ? brain.say('first_open_day') : brain.greet());
    }, Body.ARRIVE_MS);
  }

  Body.ready.then(function () {
    if (embed) {
      embedHost();
      arrive();
      requestAnimationFrame(reportHitRects);
    } else if (desktop) {
      invoke('ready').then(function (s) {
        if (s) applyState(s);
        requestAnimationFrame(function () { arrive(); reportHitRects(); });
      });
    } else {
      previewPanel();
      arrive();
    }
  });
})();
