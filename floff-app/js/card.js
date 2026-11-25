/* The card: Floff's launcher, the three mode menus, and the seven tools.
 *
 * Not a chatbot, not a dashboard, not a form (FRAMEWORK.md §8, brief v0.2).
 * Every tool asks one question at a time and you answer in your head, or in
 * your own work. The exceptions are Where's the Human? and Find the Point,
 * whose sentences you may finish in the card and copy out; even those are
 * never saved.
 *
 *   launcher → mode menu → tool (one screen at a time) → closing card
 *   Back: tool → its mode menu → launcher. × (or Escape): straight back to
 *   ordinary Floff. Reopening a tool always starts it fresh.
 *
 *   The header follows you: Floff on the launcher, the mode's label on its
 *   menu (Help me think), the tool's own eyebrow on every screen inside it
 *   (What's the point?, Human standards), and the mode's label again on the
 *   closing card, as you're handed back.
 *
 * Words live in content/activities.js. Exposes window.FloffCard; js/shell.js
 * supplies the hooks (greeting, keyboard, snooze, release lines, the body).
 */
(function () {
  'use strict';

  var A = window.FLOFF_ACTIVITIES;
  var el = document.getElementById('card');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hooks = {};
  var view = null;       // 'launcher' | 'mode' | 'tool' | 'about'
  var run = null;        // the open tool: { id, def, mode, ... }
  var timers = [];
  var frame = null;
  var decks = {};        // Flip It: one shuffle bag per deck, for the session
  var shown = false;     // the card is up (and not on its way out)
  var depth = -1;        // how deep the current screen is: Back goes shallower
  var pending = null;    // the screen being left, for the transition
  var closing = null;    // the exit animation, while it runs

  var ICON_BACK = '<svg viewBox="182 372 331 176" aria-hidden="true"><path fill="currentColor" d="M246 467C268 430 308 405 354 405C423 405 479 461 479 530C479 540 486 547 495 547C505 547 512 540 512 530C512 443 441 372 354 372C301 372 254 398 225 438L216 387C214 378 206 372 197 374C188 375 182 384 183 393L201 492C201 496 204 500 207 502C212 506 218 506 224 504L318 488C327 486 334 477 332 468C330 459 322 453 313 455L246 467Z"/></svg>';
  var ICON_CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 5.5l13 13M18.5 5.5l-13 13" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg>';
  // Drawn on the same grid, stroke and height as the ×, so the two match.
  var ICON_COPY = '<svg class="btn__icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="7.5" width="11" height="14" rx="2.6" stroke="currentColor" stroke-width="2.2" fill="none"/><path d="M5.2 16.8V5.6a2.6 2.6 0 0 1 2.6-2.6h8.4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>';
  var ICON_ABOUT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.4 9.1a3.6 3.6 0 1 1 5.15 3.25c-.95.45-1.55 1.2-1.55 2.2v.45" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/><circle cx="12" cy="18.6" r="1.45" fill="currentColor"/></svg>';

  // Moving between screens (brief §E7: animation expresses, never distracts).
  var MORPH_MS = 440;    // the bubble resizes from its tail...
  var OUT_MS = 140;      // ...the old words slip away first...
  var IN_MS = 320;       // ...then the new ones arrive...
  var SLIDE_PX = 22;     // ...sliding this far, forward or back
  var SPRING = 'cubic-bezier(0.34, 1.22, 0.5, 1)';
  // A screen's pieces arrive one after another, unhurried but never slow:
  // the whole of the longest screen is in within about half a second.
  var STAGGER_MS = 70;
  var STAGGER_MAX = 6;   // pieces after this many arrive with the last
  var SETTLE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  // Each piece fades in on an even curve (so it never snaps to visible),
  // while it drifts up and grows a touch on a slower, settling one.
  var PIECE_FADE_MS = 520;
  var PIECE_MOVE_MS = 640;
  var PIECE_RISE_PX = 10;
  var PIECE_SCALE = 0.97;
  var FADE = 'cubic-bezier(0.4, 0, 0.2, 1)';

  function modeOf(id) { return A.MODES.filter(function (m) { return m.id === id; })[0]; }

  function clearTimers() {
    timers.forEach(clearTimeout); timers.forEach(clearInterval); timers = [];
    if (frame) { cancelAnimationFrame(frame); frame = null; }
  }

  function h(tag, attrs, children) {
    var n = document.createElement(tag);
    for (var k in (attrs || {})) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'html') n.innerHTML = attrs[k];
      else if (k === 'on') for (var ev in attrs.on) n.addEventListener(ev, attrs.on[ev]);
      else if (attrs[k] !== false && attrs[k] != null) n.setAttribute(k, attrs[k]);
    }
    (children || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }

  // "*really*" in content becomes emphasis.
  function rich(text) {
    var frag = document.createDocumentFragment();
    text.split(/(\*[^*]+\*)/).forEach(function (part) {
      if (/^\*[^*]+\*$/.test(part)) frag.appendChild(h('em', { text: part.slice(1, -1) }));
      else if (part) frag.appendChild(document.createTextNode(part));
    });
    return frag;
  }

  function btn(label, onClick, kind) {
    return h('button', { class: 'btn' + (kind ? ' btn--' + kind : ''), type: 'button', text: label, on: { click: onClick } });
  }

  // ------------------------------------------------------------ the frame

  /* Every view: a top bar (back + where you are, and ×), then a body that
   * scrolls if it has to. The card's tint is its mode's colour family.
   * `d` is how deep the screen is (launcher 0, a mode 1, a tool 2+), so the
   * transition knows whether you're going forward or back. */
  function frameFor(tint, eyebrow, back, d) {
    clearTimers();
    if (closing) finishClose();
    pending = null;
    if (shown) {
      // Keep a copy of the screen being left, to slide it away.
      var oldTop = el.querySelector('.card__top');
      var oldBody = el.querySelector('.card__body');
      pending = {
        fromH: el.getBoundingClientRect().height,
        dir: d >= depth ? 1 : -1,
        topChanged: !oldTop || el.getAttribute('aria-label') !== eyebrow,
        ghosts: [oldBody && ghostOf(oldBody, 'body'), oldTop && el.getAttribute('aria-label') !== eyebrow && ghostOf(oldTop, 'top')].filter(Boolean)
      };
    }
    depth = d;
    el.innerHTML = '';
    // A closing card's bigger words go with it (screens that end set it again).
    el.classList.remove('is-looking', 'is-ending');
    el.setAttribute('data-tint', tint);
    el.setAttribute('aria-label', eyebrow);
    var left = back
      ? h('button', { class: 'card__back', type: 'button', 'aria-label': 'Back', on: { click: back } }, [
          h('span', { class: 'card__icon', html: ICON_BACK }), h('span', { class: 'card__eyebrow', text: eyebrow })
        ])
      : h('span', { class: 'card__eyebrow', text: eyebrow });
    var right = h('span', { class: 'card__tools' });
    if (eyebrow !== 'About Floff') {
      right.appendChild(h('button', { class: 'card__about', type: 'button', 'aria-label': 'What is Floff?', html: ICON_ABOUT, on: { click: function () { showAbout(); } } }));
    }
    right.appendChild(h('button', { class: 'card__close', type: 'button', 'aria-label': 'Close', html: ICON_CLOSE, on: { click: function () { close(); } } }));
    el.appendChild(h('div', { class: 'card__top' }, [left, right]));
    var body = h('div', { class: 'card__body' });
    el.appendChild(body);
    return body;
  }

  function heading(body, text, cls) {
    var n = h('h2', { class: cls || 'card__heading', tabindex: '-1' }, [rich(text)]);
    body.appendChild(n);
    return n;
  }

  function open(focusEl) {
    el.hidden = false;
    if (!shown) {
      shown = true;
      el.classList.remove('is-open');
      void el.offsetWidth;   // replay the pop
      el.classList.add('is-open');
      if (hooks.wantKeyboard) hooks.wantKeyboard();
      reveal(140);
    } else if (pending) {
      morph(pending);
    }
    pending = null;
    // Keep keyboard and screen-reader users oriented on the new screen.
    if (focusEl) setTimeout(function () { try { focusEl.focus({ preventScroll: true }); } catch (e) { /* old engines */ } }, 30);
    changed();
  }

  function changed() { if (hooks.changed) hooks.changed(); }

  // ------------------------------------------------------- transitions

  /** A frozen, inert copy of part of the screen being left, laid exactly
   *  where it was, so it can slide away while the new screen comes in. */
  function ghostOf(node, part) {
    var g = node.cloneNode(true);
    g.classList.add('card__ghost', 'card__ghost--' + part);
    g.setAttribute('aria-hidden', 'true');
    g.setAttribute('inert', '');
    g.style.top = node.offsetTop + 'px';
    // The words being left run to the card's (moving) bottom edge and are
    // cut off there, so they never spill out below a shrinking card.
    if (part === 'top') g.style.height = node.offsetHeight + 'px';
    g._scroll = node.scrollTop;
    return g;
  }

  /* The card stays put and changes its mind: it resizes from the tail (so
   * the bubble seems to breathe in or out), the old words slide off one way
   * and the new ones come in from the other. Forward slides left, Back
   * slides right. The mode colours blend across (see --p1 in floff.css). */
  function morph(p) {
    var top = el.querySelector('.card__top');
    var body = el.querySelector('.card__body');
    p.ghosts.forEach(function (g) {
      el.appendChild(g);
      g.scrollTop = g._scroll;
    });
    var clear = function (g) { if (g.parentNode) g.remove(); };
    if (reduce || !el.animate) {
      // Reduced motion: a quick cross-fade, nothing moves.
      if (el.animate) body.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
      p.ghosts.forEach(function (g) {
        if (!el.animate) return clear(g);
        g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' }).onfinish = function () { clear(g); };
      });
      return;
    }
    var toH = el.getBoundingClientRect().height;
    if (Math.abs(toH - p.fromH) > 1) {
      el.classList.add('is-morphing');
      el.animate([{ height: p.fromH + 'px' }, { height: toH + 'px' }], { duration: MORPH_MS, easing: SPRING })
        .onfinish = function () { el.classList.remove('is-morphing'); };
    }
    // One after the other, never both at once: two screens overlapping
    // just reads as a muddle.
    var gap = OUT_MS - 20;
    body.animate([
      { transform: 'translateX(' + (p.dir * SLIDE_PX) + 'px)' },
      { transform: 'none' }
    ], { duration: IN_MS + 120, delay: gap, easing: SETTLE, fill: 'backwards' });
    reveal(gap);
    if (p.topChanged) top.animate([{ opacity: 0 }, { opacity: 1 }], { duration: IN_MS - 60, delay: gap, easing: 'ease-out', fill: 'backwards' });
    p.ghosts.forEach(function (g) {
      var slide = g.classList.contains('card__ghost--body');
      g.animate([
        { opacity: 1, transform: 'none' },
        { opacity: 0, transform: slide ? 'translateX(' + (-p.dir * SLIDE_PX * 0.6) + 'px)' : 'none' }
      ], { duration: OUT_MS, easing: 'cubic-bezier(0.55, 0, 1, 0.45)', fill: 'forwards' }).onfinish = function () { clear(g); };
    });
  }

  /* The new screen's pieces (heading, each option, each row of buttons)
   * fade up one at a time, a breath apart. Nothing waits on it: every
   * piece can be clicked straight away. */
  function reveal(start) {
    if (reduce || !el.animate) return;
    var body = el.querySelector('.card__body');
    if (!body) return;
    var pieces = [];
    [].forEach.call(body.children, function (c) {
      // A list of options counts piece by piece.
      if (c.classList.contains('tiles')) pieces.push.apply(pieces, c.children);
      else pieces.push(c);
    });
    pieces.forEach(function (n, i) { arrive(n, start + Math.min(i, STAGGER_MAX) * STAGGER_MS); });
  }

  /** One piece of a screen arriving: a gentle fade, rise and settle. */
  function arrive(n, delay) {
    n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: PIECE_FADE_MS, delay: delay, easing: FADE, fill: 'backwards' });
    n.animate([
      { transform: 'translateY(' + PIECE_RISE_PX + 'px) scale(' + PIECE_SCALE + ')' },
      { transform: 'none' }
    ], { duration: PIECE_MOVE_MS, delay: delay, easing: SETTLE, fill: 'backwards' });
  }

  function finishClose() {
    var a = closing;
    closing = null;
    if (a) a.cancel();   // drop its end state, or the next open starts invisible
    el.classList.remove('is-open', 'is-looking', 'is-closing', 'is-morphing');
    el.hidden = true;
    el.innerHTML = '';
    changed();
  }

  function close(reason) {
    clearTimers();
    var was = run;
    view = null;
    run = null;
    pending = null;
    depth = -1;
    if (hooks.setBreathing) hooks.setBreathing(false);
    if (hooks.lookAway) hooks.lookAway(false);
    if (hooks.releaseKeyboard) hooks.releaseKeyboard();
    if (shown && !reduce && el.animate) {
      // Out the way it came in: shrinking back toward the tail.
      shown = false;
      el.classList.add('is-closing');
      var a = el.animate([
        { opacity: 1, transform: 'none' },
        { opacity: 0, transform: 'translateY(8px) scale(0.92)' }
      ], { duration: 170, easing: 'ease-in', fill: 'forwards' });
      closing = a;
      a.onfinish = function () { if (closing === a) finishClose(); };
    } else {
      shown = false;
      finishClose();
    }
    changed();
    // Leaving a tool part-way is fine. Floff only occasionally remarks on it.
    if (was && !was.ended && reason !== 'done' && hooks.toolLeft) hooks.toolLeft(was.id);
    return !!was;
  }

  // ---------------------------------------------------------- launcher

  function showMenu() {
    view = 'launcher';
    run = null;
    var body = frameFor('launcher', 'Floff', null, 0);
    var greeting = hooks.greeting ? hooks.greeting() : 'Hello :3 How can I help you be more human today?';
    var first = heading(body, greeting);
    var list = h('div', { class: 'tiles tiles--modes' });
    A.MODES.forEach(function (m) {
      // Two faces: the title at rest; the title and blurb wiped in on hover,
      // as the tile grows to fit them (Frame 6). The title and the category
      // are read out only once.
      list.appendChild(h('button', { class: 'tile tile--mode', type: 'button', 'data-mode': m.id, on: { click: function () { showMode(m.id); } } }, [
        h('span', { class: 'tile__bg', 'aria-hidden': 'true' }),
        h('span', { class: 'tile__face' }, [
          h('span', { class: 'tile__title', text: m.title }),
          h('span', { class: 'tile__tag', text: m.category })
        ]),
        h('span', { class: 'tile__wipe' }, [
          h('span', { class: 'tile__face tile__face--hover' }, [
            h('span', { class: 'tile__title', 'aria-hidden': 'true', text: m.title }),
            h('span', { class: 'tile__blurb', text: m.blurb }),
            h('span', { class: 'tile__tag', 'aria-hidden': 'true', text: m.category })
          ])
        ])
      ]));
    });
    body.appendChild(list);
    body.appendChild(h('p', { class: 'card__footer' }, [
      'I can also ',
      h('button', { class: 'link', type: 'button', text: 'give you a prompt', on: { click: function () { close(); if (hooks.justSay) hooks.justSay(); } } }),
      ', or ',
      h('button', { class: 'link', type: 'button', text: 'hush for an hour', on: { click: function () { close(); if (hooks.snooze) hooks.snooze(); } } }),
      '.'
    ]));
    open(first);
  }

  // About opens from any screen's ?, and Back returns to that menu (from a
  // tool, to the tool's mode: tools always start fresh).
  function showAbout() {
    var from = view === 'mode' || view === 'tool' ? (run ? run.def.mode : el.getAttribute('data-tint')) : null;
    var back = from && modeOf(from) ? function () { showMode(from); } : showMenu;
    view = 'about';
    run = null;
    if (hooks.setBreathing) hooks.setBreathing(false);
    if (hooks.lookAway) hooks.lookAway(false);
    var body = frameFor('launcher', 'About Floff', back, depth + 1);
    var first = heading(body, 'Technology is getting better at doing things for us.');
    body.appendChild(h('p', { class: 'card__text', text: "Floff is here to remind us of everything that's still worth doing ourselves: choosing, questioning, learning, imagining, caring, resting and acting with purpose." }));
    body.appendChild(h('p', { class: 'card__text', text: 'Not anti-AI. Definitely anti-autopilot. Floff runs entirely on this computer: no accounts, no tracking, no AI, and nothing you type is kept. Drag Floff anywhere; the tray icon has the settings.' }));
    body.appendChild(h('p', { class: 'card__text card__text--small', text: 'From Flourishing Futures, GovTech Innovation Office · flourishingfutures.io' }));
    open(first);
  }

  // ---------------------------------------------------------- mode menus

  function showMode(modeId) {
    var m = modeOf(modeId);
    if (!m) return;
    view = 'mode';
    run = null;
    if (hooks.setBreathing) hooks.setBreathing(false);
    if (hooks.lookAway) hooks.lookAway(false);
    var body = frameFor(m.id, m.label, showMenu, 1);
    var first = heading(body, m.heading);
    var list = h('div', { class: 'tiles' });
    m.tools.forEach(function (id) {
      var t = A.TOOLS[id];
      list.appendChild(h('button', { class: 'tile tile--tool', type: 'button', 'data-tool': id, on: { click: function () { startTool(id); } } }, [
        h('span', { class: 'tile__tag', text: m.tag }),
        h('span', { class: 'tile__title', text: t.title }),
        h('span', { class: 'tile__blurb', text: t.blurb })
      ]));
    });
    body.appendChild(list);
    open(first);
  }

  // --------------------------------------------------------------- tools

  /** Open a tool from the top. `opts.step` jumps to a step (previews only). */
  function startTool(id, opts) {
    var def = A.TOOLS[id];
    if (!def) return;
    opts = opts || {};
    view = 'tool';
    run = { id: id, def: def, mode: modeOf(def.mode) };
    if (def.kind === 'situation') situationAt(opts.step);
    else if (def.kind === 'deck') deck(opts.step);
    else if (def.endOnCard && opts.step === 'end') endCard();
    else if (def.kind === 'pacer') pacerOpen(opts.step);
    else if (def.kind === 'notice') noticeAt(opts.step);
    else step(opts.step || def.steps[0].id);
  }

  /** A tool's screen, headed with the tool's own name. Each screen in a
   *  tool counts one deeper, so moving on slides forward; `at` says how far
   *  in this screen is. */
  function toolFrame(at, back) {
    var r = run;
    return frameFor(r.def.mode, r.def.eyebrow || r.def.name, back || function () { showMode(r.def.mode); }, 2 + (at || 0));
  }

  function row(items) { return h('div', { class: 'row' }, items); }

  // -- Find the Point: pick where you've just come from, then that
  //    situation's own few questions, one a screen, with Back and Next.
  //    Its sentences to finish are optional (as in Where's the Human), and
  //    the closing card's Copy Thoughts hands them back as one statement.

  /** Previews only: "meeting", "meeting.air", "plan.fail", "article.end"... */
  function situationAt(at) {
    var parts = (at || '').split('.');
    var scene = run.def.scenarios[parts[0]];
    if (!scene) return situation();
    run.scene = parts[0];
    if (parts[1] === 'end') return endCard();
    var i = scene.steps.map(function (s) { return s.id; }).indexOf(parts[1]);
    situationStep(Math.max(0, i));
  }

  // The choice. Coming back to it, the situation you picked stays marked.
  function situation() {
    var d = run.def;
    var body = toolFrame(0);
    var first = heading(body, d.intro.text, 'card__question');
    var list = h('div', { class: 'tiles choices' });
    d.intro.choices.forEach(function (c) {
      list.appendChild(h('button', {
        class: 'choice', type: 'button', 'data-scene': c.id, 'aria-pressed': String(run.scene === c.id),
        text: c.label,
        on: { click: function () { run.scene = c.id; situationStep(0); } }
      }));
    });
    body.appendChild(list);
    el.classList.remove('is-ending');
    if (hooks.stepChanged) hooks.stepChanged(d.mode, 'open');
    open(first);
  }

  // One question a screen: Floff's aside over the first, then Back and Next.
  // A question with nothing to finish leaves its support line as the prompt.
  // The arrow at the top goes back to the choice; Next from the last
  // question is the closing card.
  function situationStep(i) {
    var d = run.def, steps = d.scenarios[run.scene].steps, s = steps[i];
    var body = toolFrame(1 + i, situation);
    if (s.aside) body.appendChild(h('p', { class: 'card__lead card__lead--aside', text: s.aside }));
    var first = heading(body, s.text, 'card__question');
    if (s.support) body.appendChild(h('p', { class: 'card__support' + (s.fields ? '' : ' card__support--prompt') }, [rich(s.support)]));
    var goOn = function () { if (steps[i + 1]) situationStep(i + 1); else endCard(); };
    if (s.fields) body.appendChild(fields(s.fields, goOn));
    var next = btn('Next', goOn, 'another');
    body.appendChild(h('div', { class: 'row row--split' }, i ? [btn('Back', function () { situationStep(i - 1); }, 'outline'), next] : [next]));
    el.classList.remove('is-ending');
    if (hooks.stepChanged) hooks.stepChanged(d.mode, 'ask');
    open(first);
  }

  // -- Scripted tools: Set a Human Standard, Second Thoughts, Where's the
  //    Human? An opening, then one question a screen with Back and Next
  //    (Next only, with `noBack`), each with optional sentences to finish.
  //    Next from the last question is the closing card.

  function stepById(id) { return run.def.steps.filter(function (s) { return s.id === id; })[0]; }

  function step(id) {
    var d = run.def, s = stepById(id);
    if (!s) return;
    var i = d.steps.indexOf(s);
    var after = d.steps[i + 1];
    var goOn = function () { if (after) step(after.id); else endCard(); };
    var body = toolFrame(i);
    var first = heading(body, s.text, 'card__question');
    if (s.kind === 'open') {
      body.appendChild(row([btn(s.go, goOn, 'another')]));
    } else {
      if (s.support) body.appendChild(h('p', { class: 'card__support' }, [rich(s.support)]));
      if (s.fields) body.appendChild(fields(s.fields, goOn));
      var prev = d.steps[i - 1];
      var next = btn('Next', goOn, 'another');
      body.appendChild(h('div', { class: 'row row--split' }, d.noBack || !prev ? [next] : [btn('Back', function () { step(prev.id); }, 'outline'), next]));
    }
    el.classList.remove('is-ending');
    if (hooks.stepChanged) hooks.stepChanged(d.mode, s.kind);
    open(first);
  }

  /* Sentences to finish (Where's the Human, Find the Point, Set a Human
   * Standard, Second Thoughts), each optional. What's typed
   * lives on the open tool only (run.answers), so Back and Next keep it and
   * closing the card forgets it: nothing is saved, sent or read by Floff.
   * Enter moves on to the next line, and from the last one, to Next. */
  function fields(list, goOn) {
    var answers = run.answers = run.answers || {};
    var wrap = h('div', { class: 'fields' });
    var boxes = [];
    list.forEach(function (f, i) {
      var id = 'field-' + f.id;
      var box = h('textarea', {
        class: 'field__input' + (f.ruled ? ' field__input--ruled' : ''),
        id: id,
        rows: String(f.rows || 1),
        placeholder: f.placeholder,
        spellcheck: 'true',
        autocomplete: 'off',
        on: {
          input: function () { answers[f.id] = box.value; grow(box); },
          keydown: function (e) {
            if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
              e.preventDefault();
              if (boxes[i + 1]) boxes[i + 1].focus();
              else goOn();
            } else if (e.key === 'Escape') {
              // Out of the box first; a second Escape closes the card.
              e.preventDefault();
              e.stopPropagation();
              box.blur();
            }
          }
        }
      });
      box.value = answers[f.id] || '';
      boxes.push(box);
      wrap.appendChild(h('label', { class: 'field', for: id }, [h('span', { class: 'field__label', text: f.label })]));
      wrap.lastChild.appendChild(box);
      if (f.note) wrap.lastChild.appendChild(h('span', { class: 'field__note', text: f.note }));
    });
    // Sized once they're on screen, then as you type.
    requestAnimationFrame(function () { boxes.forEach(grow); });
    return wrap;
  }

  function grow(box) {
    var min = box._min || (box._min = box.offsetHeight);
    box.style.height = 'auto';
    box.style.height = Math.max(min, box.scrollHeight + box.offsetHeight - box.clientHeight) + 'px';
    if (box.style.height !== box._was) { box._was = box.style.height; changed(); }
  }

  // A generic, blank prompt for the clipboard, unless the tool says what
  // to copy (`c.text` may be a function: Where's the Human's playback of
  // what you typed, made at the moment you ask for it).
  function copyButton(c, kind, onCopied) {
    var b = btn(c.label, function () {
      copyText(typeof c.text === 'function' ? c.text() : c.text);
      setLabel(c.done);
      b.disabled = true;
      if (onCopied) onCopied();
    }, kind || 'quiet');
    function setLabel(t) {
      if (c.icon) { b.innerHTML = c.icon; b.appendChild(h('span', { text: t })); }
      else b.textContent = t;
    }
    setLabel(c.label);
    return b;
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).catch(function () { fallbackCopy(text); });
    else fallbackCopy(text);
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) { /* nothing more to try */ }
    ta.remove();
  }

  // -- What If...?: a stack of cards. Pull the top one (click it, or
  //    Another!) and it flips away while the next comes forward. "That's
  //    enough." ends on a card of its own: one line, which stays a while and
  //    then tucks away.

  // Where each card in the stack sits: the top card centred with a slight
  // tilt, the next two peeking out behind it to either side, softer and
  // shorter, and one more waiting out of sight. x is a share of a card's
  // width; r its tilt in degrees.
  var STACK = [
    { x: 0, s: 1, r: 1.6, blur: 0, o: 1 },
    { x: 9, s: 0.9, r: 0, blur: 3.5, o: 0.95 },
    { x: -9, s: 0.86, r: 0, blur: 4, o: 0.95 },
    { x: 0, s: 0.8, r: 0, blur: 5, o: 0 }
  ];
  var DEPTH = 'perspective(900px) ';
  var PULL_MS = 640;        // the next card's trip to the top...
  var FLING_MS = 560;       // ...while the old one flips off to the left
  var STEP_MS = 55;         // each card further back sets off this much later
  var CARD_TEXT_PX = [36, 18];  // a card's words: this big, shrinking to fit
  var CARD_SHARE = 0.8;         // the top card's share of the panel's width

  function tf(x, y, rx, ry, rz, sc) {
    return DEPTH + 'translate(' + x + '%, ' + y + '%) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg) rotateZ(' + rz + 'deg) scale(' + sc + ')';
  }
  function slot(i) { var p = STACK[i]; return { transform: tf(p.x, 0, 0, 0, p.r, p.s), filter: 'blur(' + p.blur + 'px)', opacity: p.o }; }

  function deck(at) {
    var d = run.def;
    if (at === 'end') { endCard(); return; }
    if (at !== 'cards') { deckOpen(); return; }
    var body = toolFrame(1, deckOpen);
    body.classList.add('card__body--deck');
    var first = h('p', { class: 'card__lead card__lead--deck', tabindex: '-1', text: d.lead });
    body.appendChild(first);
    var stack = h('div', { class: 'wi-stack' });
    var live = h('p', { class: 'sr-only', 'aria-live': 'polite' });
    body.appendChild(stack);
    body.appendChild(live);
    var bag = decks[run.id] = decks[run.id] || A.shuffleBag(d.deck, null, 'color');
    var cards = [];      // front first
    var moving = [];     // animations still running

    function make(c, i) {
      var tag = h('span', { class: 'wi-card__tag', text: c.tag });
      var words = h('span', { class: 'wi-card__text' }, [rich(c.text)]);
      var n = h('button', { class: 'wi-card', type: 'button', 'data-color': c.color, 'aria-label': c.tag + '. ' + c.text.replace(/\*/g, '') + ' (Another card)' }, [
        h('span', { class: 'wi-card__inner' }, [tag, words])
      ]);
      n.addEventListener('click', function () { if (n === cards[0]) pull(); });
      n.addEventListener('pointerdown', function () { if (n === cards[0] && !reduce) n.classList.add('is-pressed'); });
      ['pointerup', 'pointerleave'].forEach(function (e) { n.addEventListener(e, function () { n.classList.remove('is-pressed'); }); });
      place(n, i);
      stack.appendChild(n);
      fitWords(n);
      return n;
    }

    function place(n, i) {
      var p = slot(i);
      n.style.transform = p.transform;
      n.style.filter = p.filter;
      n.style.opacity = p.o;
      n.style.zIndex = String(10 - i);
      n.tabIndex = i === 0 ? 0 : -1;
      n.toggleAttribute('aria-hidden', i !== 0);
      n.classList.toggle('is-top', i === 0);
    }

    // The words on a card are as big as they can be and still fit.
    function fitWords(n) {
      var inner = n.firstChild, words = inner.lastChild;
      var px = CARD_TEXT_PX[0];
      words.style.fontSize = px + 'px';
      while (inner.scrollHeight > inner.clientHeight + 1 && px > CARD_TEXT_PX[1]) {
        px -= 1;
        words.style.fontSize = px + 'px';
      }
    }

    // The top card is CARD_SHARE of the stack's width, unless the screen is
    // short: then it shrinks until the whole panel, buttons and
    // all, fits above Floff.
    function size() {
      var w = stack.clientWidth;
      if (!w) return;
      var cw = w * CARD_SHARE;
      stack.style.setProperty('--wi-w-px', Math.round(cw) + 'px');
      var home = el.offsetParent;
      var floffEl = document.getElementById('floff');
      if (!home || !floffEl) return;
      var room = home.clientHeight - floffEl.offsetHeight - CARD_TAIL_PX - 6;
      var top = el.querySelector('.card__top');
      var used = (top ? top.offsetHeight : 0) + body.scrollHeight;
      var over = used - room;
      if (over > 0) {
        var h = Math.max(STACK_MIN_PX, cw / 0.7235 - over);
        stack.style.setProperty('--wi-w-px', Math.round(h * 0.7235) + 'px');
      }
    }
    for (var i = 0; i < 3; i++) cards.push(make(bag.next(), i));
    live.textContent = '';

    // Pointing at the top card tips it toward you a touch, and the card
    // behind edges out, ready to be pulled.
    stack.addEventListener('pointermove', function (e) {
      if (reduce || moving.length || !cards[0]) return;
      var r = cards[0].getBoundingClientRect();
      var u = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      var v = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      stack.classList.add('is-hover');
      cards[0].style.transform = tf(0, -0.8, -v * 4, u * 5, STACK[0].r * 0.4, 1.012);
      if (cards[1]) cards[1].style.transform = tf(STACK[1].x + 2.6, 0, 0, 0, STACK[1].r + 1, STACK[1].s);
    });
    stack.addEventListener('pointerleave', function () {
      stack.classList.remove('is-hover');
      if (moving.length) return;
      cards.forEach(function (n, i) { n.style.transform = slot(i).transform; });
    });

    function pull() {
      // Pulling again before the last pull has landed hurries it along.
      moving.slice().forEach(function (a) { a.finish(); });
      var front = cards.shift();
      if (!front) return;
      // Keyboard users who pulled with the card keep their place on the new one.
      var refocus = document.activeElement === front;
      cards.push(make(bag.next(), 3));
      live.textContent = cards[0].getAttribute('aria-label').replace(/ \(Another card\)$/, '');
      if (hooks.shuffled) setTimeout(hooks.shuffled, 120);
      if (reduce || !front.animate) {
        front.remove();
        cards.forEach(function (n, i) { place(n, i); });
        if (refocus && cards[0]) cards[0].focus({ preventScroll: true });
        return;
      }
      stack.classList.add('is-pulling');
      var from = getComputedStyle(front).transform;
      front.classList.remove('is-top', 'is-pressed');
      front.classList.add('is-gone');
      front.setAttribute('aria-hidden', 'true');
      front.tabIndex = -1;
      front.style.zIndex = '20';
      // The old card: a little lift (it's been picked up), then it flips
      // away to the left like a page in a cover-flow, and fades.
      track(front.animate([
        { transform: from === 'none' ? slot(0).transform : from, opacity: 1, filter: 'blur(0px)', easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' },
        { transform: tf(-2.5, -3, 3, -6, -1.5, 1.035), opacity: 1, filter: 'blur(0px)', offset: 0.18, easing: 'cubic-bezier(0.55, 0, 0.8, 0.3)' },
        { transform: tf(-38, 1, 1, -48, -6, 0.95), opacity: 0.35, filter: 'blur(1px)', offset: 0.6 },
        { transform: tf(-66, 4, 0, -66, -10, 0.88), opacity: 0, filter: 'blur(3px)' }
      ], { duration: FLING_MS, fill: 'forwards' }), function () { front.remove(); });
      // Everyone else moves up one. The new top card overshoots a hair,
      // tilting like a card swung round on a carousel, then settles.
      cards.forEach(function (n, i) {
        var a = STACK[i + 1], b = STACK[i];
        var frames = i === 0 ? [
          { transform: tf(a.x, 0, 0, 0, a.r, a.s), filter: 'blur(' + a.blur + 'px)', opacity: a.o },
          { transform: tf(b.x - 3.2, -1.2, 0, 9, b.r + 1.6, 1.03), filter: 'blur(0.4px)', opacity: 1, offset: 0.52 },
          { transform: tf(b.x + 0.8, 0.2, 0, -2.2, b.r - 0.5, 0.994), filter: 'blur(0px)', opacity: 1, offset: 0.8 },
          { transform: tf(b.x, 0, 0, 0, b.r, b.s), filter: 'blur(0px)', opacity: 1 }
        ] : [
          { transform: tf(a.x, 0, 0, 0, a.r, a.s), filter: 'blur(' + a.blur + 'px)', opacity: a.o },
          { transform: tf((a.x + b.x) / 2, 0, 0, 5, (a.r + b.r) / 2, b.s * 1.012), offset: 0.6 },
          { transform: tf(b.x, 0, 0, 0, b.r, b.s), filter: 'blur(' + b.blur + 'px)', opacity: b.o }
        ];
        place(n, i);
        track(n.animate(frames, { duration: PULL_MS + i * 40, delay: 70 + i * STEP_MS, easing: 'cubic-bezier(0.3, 0.75, 0.3, 1)', fill: 'backwards' }));
      });
      if (refocus && cards[0]) cards[0].focus({ preventScroll: true });
    }

    function track(a, done) {
      moving.push(a);
      a.onfinish = function () {
        moving.splice(moving.indexOf(a), 1);
        if (done) done();
        if (!moving.length) stack.classList.remove('is-pulling');
      };
    }

    var another = btn(d.again, pull, 'another');
    body.appendChild(h('div', { class: 'row row--deck' }, [btn(d.enough, endCard, 'plain'), another]));
    el.classList.remove('is-ending');
    open(first);
    // Measured once the card is up (it's hidden until then).
    size();
    cards.forEach(fitWords);
    requestAnimationFrame(function () { size(); cards.forEach(fitWords); });
  }

  // The opening screen: hold one thing in mind, then Got One.
  function deckOpen() {
    var o = run.def.open;
    var body = toolFrame(0);
    var first = heading(body, o.text, 'card__question');
    body.appendChild(row([btn(o.go, function () { deck('cards'); }, 'another')]));
    el.classList.remove('is-ending');
    if (hooks.stepChanged) hooks.stepChanged(run.def.mode, 'open');
    open(first);
  }

  /* Every tool ends on a card of its own, headed with its mode again (the
   * tool hands you back), and the line is all there is: no Done, no bubble
   * after. It stays a while (longer while you're pointing at it) and then
   * tucks itself away, like a speech bubble. With a copy button, it waits
   * until you've copied. */
  function endCard() {
    var d = run.def, m = run.mode, scene = run.scene;
    var line = A.releaseLine(run.id, null, scene);
    // Tools with sentences to finish: Back from the end returns to the last
    // question, with what you typed still there.
    var steps = scene ? d.scenarios[scene].steps : d.steps;
    var last = steps && steps[steps.length - 1];
    var back = function () { showMode(d.mode); };
    if (scene) back = function () { run.ended = false; situationStep(steps.length - 1); };
    else if (last && last.fields) back = function () { run.ended = false; step(last.id); };
    var body = frameFor(d.mode, m.label, back, 2 + (steps ? steps.length : 2));
    var first = heading(body, line);
    if (d.endNote) body.appendChild(h('p', { class: 'card__support', text: d.endNote }));
    el.classList.remove('is-paused');
    if (hooks.setBreathing) hooks.setBreathing(false);
    if (hooks.lookAway) hooks.lookAway(false);
    run.ended = true;
    el.classList.add('is-ending');
    if (hooks.stepChanged) hooks.stepChanged(d.mode, 'end');
    var stay = Math.max(END_STAY_MS[0], END_STAY_MS[1] + line.length * 60);
    var check = function () {
      if (el.matches(':hover')) timers.push(setTimeout(check, 1200));
      else close('done');
    };
    var linger = function () { timers.push(setTimeout(check, stay)); };
    if (d.copy) {
      // Copy Thoughts waits for you; once it's copied, the card tucks
      // itself away as usual.
      var id = run.id, answers = run.answers || {};
      body.appendChild(row([copyButton({
        label: d.copy.label, done: d.copy.done, icon: ICON_COPY,
        text: function () { return A.playback(id, answers, scene); }
      }, 'another', linger)]));
      open(first);
      return;
    }
    open(first);
    linger();
  }
  var END_STAY_MS = [5500, 2800];   // at least this long; else this plus a little per character
  var CARD_TAIL_PX = 30;   // --card-tail in floff.css
  var STACK_MIN_PX = 200;  // a card never gets shorter than this

  // -- Take a Breath: an optional pacer, timed from the clock. Begin paces
  //    one minute (eight rounds, with a bar); Free & Easy breathes the same
  //    way with no count, until you finish. Either ends on a card of its own.

  var ICON_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 5.5v13M15.4 5.5v13" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/></svg>';
  var ICON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.8v12.4a.9.9 0 0 0 1.38.76l9.5-6.2a.9.9 0 0 0 0-1.52l-9.5-6.2A.9.9 0 0 0 8.5 5.8Z" fill="currentColor"/></svg>';

  function pacerOpen(at) {
    var d = run.def;
    if (hooks.setBreathing) hooks.setBreathing(false);
    if (at === 'run') { pacer(false); return; }
    if (at === 'free') { pacer(true); return; }
    var body = toolFrame(0);
    var first = heading(body, d.open.text, 'card__question');
    body.appendChild(h('div', { class: 'row row--pair' }, [
      btn(d.open.go, function () { pacer(false); }, 'another'),
      btn(d.open.free, function () { pacer(true); }, 'outline')
    ]));
    el.classList.remove('is-ending');
    if (hooks.stepChanged) hooks.stepChanged(d.mode, 'open');
    open(first);
  }

  /** The shape you breathe with: a soft disc with a hand-drawn rim and a
   *  fine ring inside, drawn once and scaled by --breath (floff.css). */
  function orbShape() {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 200 200');
    svg.setAttribute('class', 'breath__orb');
    svg.innerHTML =
      '<defs><radialGradient id="breath-fill" cx="50%" cy="50%" r="50%" fx="62%" fy="36%">' +
      '<stop offset="0" class="breath__core"/><stop offset="0.45" class="breath__core"/><stop offset="1" class="breath__edge"/>' +
      '</radialGradient></defs>' +
      '<path class="breath__disc" d="' + wobblyCircle(100, 100, 96) + '"/>' +
      '<circle class="breath__ring" cx="100" cy="100" r="64"/>';
    return svg;
  }

  // A circle drawn by hand: its radius wanders a little, never quite even.
  function wobblyCircle(cx, cy, r) {
    var waves = [[7, 0.55, 0.4], [13, 0.4, 2.1], [23, 0.3, 4.3], [37, 0.22, 1.2]];
    var pts = [];
    for (var i = 0; i < 180; i++) {
      var t = i / 180 * Math.PI * 2;
      var rr = r;
      waves.forEach(function (w) { rr += w[1] * Math.sin(w[0] * t + w[2]); });
      pts.push((cx + rr * Math.cos(t)).toFixed(2) + ' ' + (cy + rr * Math.sin(t)).toFixed(2));
    }
    return 'M' + pts.join('L') + 'Z';
  }

  function pacer(free) {
    var d = run.def;
    var body = toolFrame(1, pacerOpen);
    var word = h('p', { class: 'breath__word', 'aria-live': 'polite', tabindex: '-1', text: 'In' });
    var stage = h('div', { class: 'breath' }, [h('div', { class: 'breath__shape', 'aria-hidden': 'true' }, [orbShape()]), word]);
    body.appendChild(stage);
    body.appendChild(h('p', { class: 'breath__note', text: d.note }));
    var bar, count, progress;
    if (!free) {
      bar = h('i');
      count = h('span', { class: 'breath__count' });
      progress = h('div', { class: 'breath__progress', role: 'progressbar', 'aria-label': 'Breathing minute', 'aria-valuemin': '0', 'aria-valuemax': String(d.rounds) }, [h('span', { class: 'breath__bar' }, [bar]), count]);
      body.appendChild(progress);
    }

    var startedAt = performance.now();
    var pausedAt = null;
    var pausedFor = 0;
    var lastPhase = null;
    var pause = h('button', { class: 'btn btn--round', type: 'button', 'aria-label': 'Pause', html: ICON_PAUSE, on: { click: function () {
      if (pausedAt == null) { pausedAt = performance.now(); el.classList.add('is-paused'); pause.innerHTML = ICON_PLAY; pause.setAttribute('aria-label', 'Resume'); }
      else { pausedFor += performance.now() - pausedAt; pausedAt = null; el.classList.remove('is-paused'); pause.innerHTML = ICON_PAUSE; pause.setAttribute('aria-label', 'Pause'); tick(); }
    } } });
    body.appendChild(h('div', { class: 'row row--split' }, [pause, btn('Finish', endCard, 'another')]));
    if (hooks.setBreathing) hooks.setBreathing(true);

    function tick() {
      frame = null;
      if (pausedAt != null || view !== 'tool') return;
      var p = A.breathPhase(performance.now() - startedAt - pausedFor, d, free);
      if (p.done) { endCard(); return; }
      el.style.setProperty('--breath', p.level.toFixed(3));
      if (hooks.breath) hooks.breath(p.level);
      if (p.phase !== lastPhase) {
        lastPhase = p.phase;
        word.textContent = p.phase === 'in' ? 'In' : 'Out';
        if (!free) {
          count.textContent = (p.round + 1) + ' of ' + d.rounds;
          progress.setAttribute('aria-valuenow', String(p.round));
        }
      }
      if (!free) bar.style.transform = 'scaleX(' + p.progress.toFixed(4) + ')';
      // Reduced motion: the words and the count change; nothing moves.
      if (reduce) timers.push(setTimeout(tick, 250));
      else frame = requestAnimationFrame(tick);
    }
    el.classList.remove('is-ending', 'is-paused');
    if (hooks.stepChanged) hooks.stepChanged(d.mode, 'ask');
    tick();
    open(word);
  }

  // -- Recalibrate, Human-Style: an opening, then one way of looking up from
  //    the screen, picked at random. Another One? swaps it for the next;
  //    I'm Back ends on a card of its own.

  var LOOK_AWAY_MS = 4500;   // time to read the prompt before the card steps back

  function noticeOpen() {
    var d = run.def;
    var body = toolFrame(0);
    var first = heading(body, d.open.text, 'card__question');
    body.appendChild(h('div', { class: 'row row--pair' }, [btn(d.open.go, function () { notice(); }, 'another')]));
    el.classList.remove('is-ending');
    if (hooks.stepChanged) hooks.stepChanged(d.mode, 'open');
    open(first);
  }

  /** Previews only: a prompt's id ("look", "listen", "light"). */
  function noticeAt(at) {
    var ids = run.def.prompts.map(function (p) { return p.id; });
    if (ids.indexOf(at) >= 0) notice(ids.indexOf(at));
    else noticeOpen();
  }

  /** One prompt: `index` picks it (previews and Another One?); otherwise
   *  it's chosen at random. */
  function notice(index) {
    var d = run.def, n = d.prompts.length;
    if (index == null) index = Math.floor(Math.random() * n);
    var p = d.prompts[index];
    var body = toolFrame(1, noticeOpen);
    var first = heading(body, p.text, 'card__question');
    body.appendChild(h('p', { class: 'card__support', text: p.support }));
    body.appendChild(h('div', { class: 'row row--split' }, [
      btn(d.swap, function () { notice((index + 1) % n); }, 'plain'),
      btn(d.done, endCard, 'another')
    ]));
    // Once there's been time to read it, the screen steps back while you
    // look at the world (pointing at it brings it back).
    timers.push(setTimeout(function () {
      el.classList.add('is-looking');
      if (hooks.lookAway) hooks.lookAway(true);
    }, LOOK_AWAY_MS));
    el.classList.remove('is-ending');
    if (hooks.stepChanged) hooks.stepChanged(d.mode, 'ask');
    open(first);
  }

  // ------------------------------------------------------------ keyboard

  document.addEventListener('keydown', function (e) {
    if (!view) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
  });

  window.FloffCard = {
    showMenu: showMenu,
    showMode: showMode,
    startTool: startTool,
    close: function () { return close(); },
    isOpen: function () { return view != null; },
    view: function () { return view; },
    tool: function () { return run && run.id; },
    setHooks: function (hk) { hooks = hk; }
  };
})();
