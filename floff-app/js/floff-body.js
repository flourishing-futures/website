/* Floff's body: the eye that follows you, blinking, bobbing, dozing, the
 * odd stretch or very small dance, and tucking down into its den. Mode A of
 * FRAMEWORK.md §5 ("just existing"): free, generous, never needs a reason.
 *
 * Like a garden eel, Floff stands tall when there's something going on (you
 * hover over it, it's talking, a card is open) and, left alone for a bit,
 * sinks most of the way into its den. It never flips: whichever side of the
 * screen it's on, it reads as the Flourishing Futures "ff".
 *
 * Exposes window.FloffBody. js/shell.js tells it where the cursor is and
 * what Floff is up to; this file only animates.
 */
(function () {
  'use strict';

  // ------------------------------------------------------------ settings
  var BLINK_EVERY = [2800, 7000];  // ms between blinks (random in range)
  var BLINK_MS = 150;              // how long the eye stays shut
  var DOUBLE_BLINK = 0.2;          // chance a blink comes as a pair
  var DOZE_AFTER_S = 150;          // you've been away this long: Floff nods off
  var FIDGET_EVERY = [7, 16];      // minutes between unprompted stretches/dances
  var EYE_REST_AFTER_MS = 4000;    // cursor still for this long: eye drifts back to rest
  // Hovering is resting the cursor on Floff; petting is playing with it:
  // rubbing back and forth, or round in circles. Judged on the movement
  // itself, so simply passing over Floff (or from one eel to the other) is
  // never a pat.
  var LINGER_MS = 1000;            // the cursor on Floff this long is a hover...
  var PET_WINDOW_MS = 1600;        // ...petting is judged over this much movement:
  var PET_PATH_PX = 240;           // at least this far,
  var PET_REVERSALS = 4;           // changing direction this many times,
  var PET_TURN = Math.PI * 2;      // or going round this far (a full circle)
  var PET_REST_MS = 6000;          // after a pat, this long before another counts
  var TUCK_AFTER_MS = 2000;        // nothing going on for this long: tuck into the den
  var FIRST_TUCK_MS = 9000;        // ...a little longer after arriving, to say hello
  var NEAR_PX = 14;                // the cursor this close to Floff counts as hovering

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var stage = document.getElementById('stage');
  var floff = document.getElementById('floff');
  var art = document.getElementById('art');
  var hit = document.getElementById('floffHit');
  var eyeHost = document.getElementById('eye');
  var props = document.getElementById('props');
  var eels = {
    yellow: art.querySelector('.eel--yellow'),
    blue: art.querySelector('.eel--blue')
  };

  var pupil = null;
  var socket = null;    // { cx, cy, px, py, max } in the art's own units
  var VIEW_W = 2428;    // the art's viewBox (tools/extract-art.py)
  var dozing = false;
  var busyAnim = false;
  var lastCursor = null;
  var lastCursorAt = 0;
  var gazeOverride = null;
  var trail = [];       // recent cursor positions over Floff: [t, x, y]
  var lastPet = 0;
  var lingerTimer = null;
  var lingered = false;
  var onFloff = false;  // the cursor is over Floff right now
  var onPet = null;
  var onLinger = null;
  var onTuck = null;

  // --- The eye: inline its SVG so the pupil can move ---------------------
  function loadEye() {
    var inline = window.FLOFF_EYE_SVG
      ? Promise.resolve(window.FLOFF_EYE_SVG)
      : fetch('art/eye.svg').then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); });
    return inline
      .then(function (svg) {
        eyeHost.innerHTML = svg;
        pupil = eyeHost.querySelector('.pupil');
        if (pupil) {
          socket = {
            cx: +pupil.getAttribute('data-cx'), cy: +pupil.getAttribute('data-cy'),
            px: +pupil.getAttribute('data-px'), py: +pupil.getAttribute('data-py'),
            max: +pupil.getAttribute('data-max')
          };
        }
      })
      .catch(function () {
        // Opened straight from disk in a browser: no fetch, so a still eye.
        eyeHost.innerHTML = '<img class="layer" src="art/eye.svg" alt="">';
      });
  }

  // Where the eye socket sits in window px. The eye layer keeps the art's
  // aspect ratio and moves with the eel, so the mapping is a straight scale.
  var box = null, boxAt = 0;
  function eyeBox() {
    var now = performance.now();
    if (!box || now - boxAt > 300) { box = eyeHost.getBoundingClientRect(); boxAt = now; }
    return box;
  }

  /* Ported from the site's placePupil(): slide toward the cursor, clamped
   * within data-max of the socket centre so the pupil never leaves the eye. */
  function look(x, y) {
    if (!pupil || !socket) return;
    var b = eyeBox();
    if (!b.width) return;
    var scale = b.width / VIEW_W;   // px per art unit
    var restx = socket.px - socket.cx, resty = socket.py - socket.cy;
    var offx = restx, offy = resty;
    if (gazeOverride) {
      offx = gazeOverride[0] * socket.max;
      offy = gazeOverride[1] * socket.max;
    } else if (x != null && !dozing) {
      var dx = x - (b.left + socket.cx * scale);
      var dy = y - (b.top + socket.cy * scale);
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 0.001) {
        var reach = Math.min(dist / scale, socket.max);
        offx = (dx / dist) * reach;
        offy = (dy / dist) * reach;
      }
    }
    var ol = Math.sqrt(offx * offx + offy * offy);
    if (ol > socket.max) { offx = offx / ol * socket.max; offy = offy / ol * socket.max; }
    var tf = 'translate(' + Math.round(offx - restx) + ' ' + Math.round(offy - resty) + ')';
    if (tf !== pupil._tf) { pupil.setAttribute('transform', tf); pupil._tf = tf; }
  }

  function cursor(x, y) {
    lastCursor = [x, y];
    lastCursorAt = performance.now();
    look(x, y);
  }

  // Drift back to the rest pose when the cursor has been still for a while,
  // so Floff isn't fixed in a stare. (Also catches the eye up after a rise.)
  setInterval(function () {
    box = null;
    if (lastCursor && performance.now() - lastCursorAt > EYE_REST_AFTER_MS) {
      lastCursor = null;
      look(null, null);
    } else if (lastCursor) look(lastCursor[0], lastCursor[1]);
  }, 1000);

  /** Look somewhere on purpose ([-1..1, -1..1]), e.g. away at the world. */
  function gaze(dir) {
    gazeOverride = dir || null;
    if (lastCursor) look(lastCursor[0], lastCursor[1]); else look(null, null);
  }

  // --- Blinking: the lids come down, as in the Blink design ---------------
  function rand(range) { return range[0] + Math.random() * (range[1] - range[0]); }

  function shut(ms) {
    stage.classList.add('is-blinking');
    setTimeout(function () { stage.classList.remove('is-blinking'); }, ms);
  }

  function blink() {
    if (!dozing && !document.hidden) {
      shut(BLINK_MS);
      if (Math.random() < DOUBLE_BLINK) setTimeout(function () { shut(BLINK_MS); }, BLINK_MS + 160);
    }
    setTimeout(blink, rand(BLINK_EVERY));
  }

  // --- Standing tall, or tucked into the den -----------------------------
  // Floff stands whenever any reason to is active, and tucks itself away a
  // while after the last one ends.
  var reasons = {};
  var tuckTimer = null;
  var tucked = false;

  var wanted = false;
  function engage(reason, on) {
    var had = reason in reasons;
    if (on) reasons[reason] = true; else delete reasons[reason];
    var now = Object.keys(reasons).length > 0;
    // Only a change counts: the cursor reports in many times a second, and
    // that mustn't keep restarting the countdown.
    if (now === wanted && (on || !had)) return;
    wanted = now;
    clearTimeout(tuckTimer);
    if (wanted) setTucked(false);
    else if (!tucked) tuckTimer = setTimeout(function () { setTucked(true); }, dozing ? 600 : TUCK_AFTER_MS);
  }

  function setTucked(on) {
    if (on === tucked) return;
    tucked = on;
    stage.classList.toggle('is-tucked', on);
    box = null;
    if (onTuck) onTuck(on);
  }

  /** Stand up for a moment (e.g. to say something), then tuck again later. */
  function rise() {
    engage('nudge', true);
    engage('nudge', false);
  }

  // --- Bobs (from the site: pet an eel and it ducks) ----------------------
  function replay(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;   // reflow so the animation replays
    el.classList.add(cls);
  }

  function bob(which) {
    if (reduce) return;
    var parts = which === 'blue' ? [eels.blue] : which === 'yellow' ? [eels.yellow] : [eels.yellow, eels.blue];
    parts.forEach(function (p) {
      replay(p, 'is-bobbing');
      p.addEventListener('animationend', function done(e) {
        if (e.animationName !== 'bob') return;
        p.classList.remove('is-bobbing');
        p.removeEventListener('animationend', done);
      });
    });
  }

  /* How the cursor has been moving over Floff lately: how far, how often
   * it doubled back, and how far round it has turned. */
  function motion() {
    var path = 0, reversals = 0, turn = 0;
    var sx = 0, sy = 0, prevAngle = null;
    for (var i = 1; i < trail.length; i++) {
      var dx = trail[i][1] - trail[i - 1][1], dy = trail[i][2] - trail[i - 1][2];
      var len = Math.sqrt(dx * dx + dy * dy);
      if (len < 3) continue;   // jitter
      path += len;
      if (Math.abs(dx) >= 3) { var nx = dx > 0 ? 1 : -1; if (sx && nx !== sx) reversals++; sx = nx; }
      if (Math.abs(dy) >= 3) { var ny = dy > 0 ? 1 : -1; if (sy && ny !== sy) reversals++; sy = ny; }
      var a = Math.atan2(dy, dx);
      if (prevAngle != null) {
        var d = a - prevAngle;
        while (d > Math.PI) d -= 2 * Math.PI;
        while (d < -Math.PI) d += 2 * Math.PI;
        turn += d;
      }
      prevAngle = a;
    }
    return { path: path, reversals: reversals, turn: Math.abs(turn) };
  }

  // Resting on Floff a moment (not rubbing it) is a hover. The cursor may
  // be perfectly still, so this runs on a timer, not on movement.
  function armLinger(ms) {
    clearTimeout(lingerTimer);
    lingerTimer = setTimeout(function () {
      lingerTimer = null;
      if (lingered || !onFloff) return;
      var now = performance.now();
      trail = trail.filter(function (p) { return now - p[0] < PET_WINDOW_MS; });
      if (motion().path > PET_PATH_PX * 0.5) { armLinger(500); return; }
      lingered = true;
      if (onLinger) onLinger();
    }, ms);
  }

  /* Hovering an eel bobs it, and keeps Floff standing. Resting there is a
   * hover; rubbing it is a pat. */
  var lastHoverEel = null;
  function hover(x, y) {
    var eel = null;
    var near = false;
    if (x != null) {
      var v = hit.getBoundingClientRect();
      near = x >= v.left - NEAR_PX && x <= v.right + NEAR_PX && y >= v.top - NEAR_PX && y <= v.bottom + NEAR_PX;
      var b = art.getBoundingClientRect();
      if (near && x >= b.left && x <= b.right && y >= v.top && y <= b.bottom) {
        var u = (x - b.left) / b.width;
        var w = (y - b.top) / b.height;
        // The blue eel's head leans right over the yellow eel's neck.
        eel = u > (w < 0.42 ? 0.52 : 0.4) ? 'yellow' : 'blue';
      }
    }
    engage('hover', near);
    if (eel && eel !== lastHoverEel) bob(eel);
    lastHoverEel = eel;
    if (!near) {
      if (onFloff) { onFloff = false; trail = []; lingered = false; clearTimeout(lingerTimer); lingerTimer = null; }
      return;
    }
    var now = performance.now();
    if (!onFloff) { onFloff = true; armLinger(LINGER_MS); }
    var last = trail[trail.length - 1];
    if (!last || last[1] !== x || last[2] !== y) trail.push([now, x, y]);
    trail = trail.filter(function (p) { return now - p[0] < PET_WINDOW_MS; });
    var m = motion();
    if (m.path >= PET_PATH_PX && (m.reversals >= PET_REVERSALS || m.turn >= PET_TURN) && now - lastPet >= PET_REST_MS) {
      lastPet = now;
      trail = [[now, x, y]];
      lingered = true;   // a pat is its own answer; no hover line on top
      bob();
      if (onPet) onPet();
    }
  }

  // --- Bigger moves -------------------------------------------------------
  // dance, stretch: unprompted fidgets. ponder (a curious tilt, Think),
  // hop (a quick shuffle, Imagine): small moves that go with the modes.
  var MOVES = { dance: 1900, stretch: 1900, ponder: 1300, hop: 700 };
  function play(anim) {
    if (reduce || busyAnim || dozing) return;
    if (!MOVES[anim]) { bob(); return; }
    busyAnim = true;
    rise();
    var cls = { dance: 'is-dancing', stretch: 'is-stretching', ponder: 'is-pondering', hop: 'is-hopping' }[anim];
    replay(stage, cls);
    setTimeout(function () { stage.classList.remove(cls); busyAnim = false; }, MOVES[anim]);
  }

  function setDozing(on) {
    if (on === dozing) return;
    dozing = on;
    stage.classList.toggle('is-dozing', on);
    if (on) {
      props.innerHTML = '<span class="zzz">z</span><span class="zzz">z</span><span class="zzz">z</span>';
      look(null, null);
      engage('awake', false);
    } else {
      props.innerHTML = '';
      engage('awake', true);
      engage('awake', false);
      play('stretch');
    }
  }

  /** The breathing pacer: Floff rises as you breathe in and sinks as you
   *  breathe out. `level` (0–1) comes from the pacer's clock. */
  function setBreathing(on) {
    stage.classList.toggle('is-breathing', !!on);
    engage('breathing', !!on);
    if (!on) stage.style.removeProperty('--breath');
  }
  function breath(level) { stage.style.setProperty('--breath', level.toFixed(3)); }

  function setSnoozed(on) { stage.classList.toggle('is-snoozed', !!on); }

  /** Which half of the screen Floff is on. Only the bubble and card move to
   *  suit; Floff itself never turns around. */
  function setSide(side) {
    stage.setAttribute('data-side', side === 'left' ? 'left' : 'right');
    box = null;
  }

  /* Senses tick (every ~5s): doze while you're away. */
  function senses(s) {
    setDozing((s.idle || 0) >= DOZE_AFTER_S);
  }

  function fidget() {
    if (!document.hidden && !dozing && Math.random() < 0.7) play(Math.random() < 0.65 ? 'stretch' : 'dance');
    setTimeout(fidget, rand(FIDGET_EVERY) * 60000);
  }

  /* Arrival: the den appears, then Floff rises slowly out of it (the
   * slower first rise is .is-arriving in floff.css). The hello itself is
   * js/shell.js's to say, once Floff is up: ARRIVE_MS after this. */
  var ARRIVE_MS = 2500;
  function arrive() {
    stage.classList.add('is-ready', 'is-arriving');
    engage('hello', true);
    setTimeout(function () { stage.classList.remove('is-arriving'); }, ARRIVE_MS + 400);
    setTimeout(function () { engage('hello', false); }, FIRST_TUCK_MS - TUCK_AFTER_MS);
  }

  window.FloffBody = {
    ready: loadEye().then(function () { setSide('right'); }),
    arrive: arrive,
    ARRIVE_MS: ARRIVE_MS,
    cursor: cursor,
    hover: hover,
    bob: bob,
    play: play,
    rise: rise,
    engage: engage,
    gaze: gaze,
    senses: senses,
    setSide: setSide,
    setBreathing: setBreathing,
    breath: breath,
    setSnoozed: setSnoozed,
    onPet: function (f) { onPet = f; },
    onLinger: function (f) { onLinger = f; },
    /** Still resting on Floff once the last line has gone? Then the next
     *  hover line comes LINGER_MS later. */
    relinger: function () {
      if (!onFloff || lingerTimer) return;
      lingered = false;
      armLinger(LINGER_MS);
    },
    onTuck: function (f) { onTuck = f; },
    isDozing: function () { return dozing; },
    isTucked: function () { return tucked; }
  };

  setTimeout(blink, rand(BLINK_EVERY));
  setTimeout(fidget, rand(FIDGET_EVERY) * 60000);
})();
