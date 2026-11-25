/* The speech bubble: one line at a time, tucks itself away.
 * Hovering keeps it open; clicking it (or anywhere else) dismisses it. An
 * offer line gets a small button that opens its ritual. Exposes
 * window.FloffBubble.
 */
(function () {
  'use strict';

  // ------------------------------------------------------------ settings
  var BASE_MS = 2600;        // every line stays at least this long...
  var PER_CHAR_MS = 55;      // ...plus this per character...
  var MAX_MS = 9000;         // ...up to this
  var OFFER_EXTRA_MS = 5000; // offers linger a little, to be considered
  var BRIEF_MS = 2400;       // sign-offs (e.g. after a ritual) don't hang about
  var EXIT_MS = 200;

  var el = document.getElementById('bubble');
  var textEl = document.getElementById('bubbleText');
  var offerEl = document.getElementById('bubbleOffer');
  var timer = null;
  var hovering = false;
  var onOffer = null;
  var onChange = null;
  var current = null;

  function changed() { if (onChange) onChange(); }

  function show(line, opts) {
    opts = opts || {};
    clearTimeout(timer);
    current = line;
    textEl.textContent = line.text;
    var offerLabel = line.format === 'offer' && line.action ? (opts.offerLabel || 'Go on then') : null;
    offerEl.hidden = !offerLabel;
    if (offerLabel) offerEl.textContent = offerLabel;
    el.hidden = false;
    el.classList.remove('is-open');
    fit();
    void el.offsetWidth;   // replay the pop
    el.classList.add('is-open');
    changed();
    var ms = Math.min(MAX_MS, BASE_MS + line.text.length * PER_CHAR_MS) + (offerLabel ? OFFER_EXTRA_MS : 0);
    if (opts.stay) ms = opts.stay;
    if (opts.brief) ms = BRIEF_MS;
    schedule(ms, !opts.brief);
  }

  /* Hug the words. The text is balanced across its lines, which leaves the
   * box as wide as the longest line *could* have been; this narrows it to
   * the longest line there is. Then tell the tail how big the bubble is, so
   * it can carry on the bubble's own gradient. Measured in the bubble's own
   * px, whatever it's scaled to mid-animation. */
  function fit() {
    el.style.width = '';
    var box = el.getBoundingClientRect();
    if (!box.width) return;
    var k = el.offsetWidth / box.width;
    var range = document.createRange();
    range.selectNodeContents(textEl);
    var words = range.getBoundingClientRect().width * k;
    var offer = offerEl.hidden ? 0 : offerEl.getBoundingClientRect().width * k;
    var cs = getComputedStyle(el);
    var pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    var w = Math.ceil(Math.max(words, offer) + pad + 1);
    if (w < el.offsetWidth) el.style.width = w + 'px';
    el.style.setProperty('--bw', el.offsetWidth + 'px');
    el.style.setProperty('--bh', el.offsetHeight + 'px');
  }

  // Hovering holds a line open, except a brief one, which goes regardless.
  function schedule(ms, holdOnHover) {
    clearTimeout(timer);
    timer = setTimeout(function () { if (hovering && holdOnHover) schedule(1500, true); else hide(); }, ms);
  }

  /** Tuck the bubble away. Returns how long until it's gone (0 if it
   *  already was), so whatever comes next can wait its turn. */
  function hide() {
    clearTimeout(timer);
    if (el.hidden) return 0;
    var wasOpen = el.classList.contains('is-open');
    el.classList.remove('is-open');
    current = null;
    setTimeout(function () { if (!el.classList.contains('is-open')) { el.hidden = true; changed(); } }, EXIT_MS);
    return wasOpen ? EXIT_MS : 0;
  }

  el.addEventListener('mouseenter', function () { hovering = true; });
  el.addEventListener('mouseleave', function () { hovering = false; });
  // Anywhere on the bubble dismisses it, not just the words.
  el.addEventListener('click', function (e) { if (e.target !== offerEl) hide(); });
  offerEl.addEventListener('click', function () {
    var line = current;
    hide();
    if (onOffer && line) onOffer(line);
  });

  window.FloffBubble = {
    show: show,
    hide: hide,
    isOpen: function () { return !el.hidden; },
    setHovering: function (h) { hovering = h; },
    onOffer: function (f) { onOffer = f; },
    onChange: function (f) { onChange = f; }
  };
})();
