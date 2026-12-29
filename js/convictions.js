/*
 * Where we stand: seven convictions (DRAFT). Everything runs on one 120 BPM clock.
 *
 *   Clock    T0 + n * BEAT. Things that "land" wait for the next beat; the CSS
 *            beat animations (thump, blip, tapes) are pinned to the same T0.
 *   Fit      Knewave lines are sized so their ink runs edge to edge; hand-set
 *            breaks for wide (data-wide) and narrow (data-narrow) screens.
 *   Slams    each section plays once when it arrives: call lines stamp, then the
 *            conviction slams in line by line, one per beat, then the rest rises.
 *   Intro    a beat-cut chant ("AI / is getting / more / capable. / Are / we?")
 *            and then the title slams.
 *   Boil     the ink filters' warp seed changes on the beat while a headline
 *            is on screen, so the ink never quite sits still.
 *   Ripples  once a headline has landed, every beat sends an echo of its
 *            outline out from the letters (WebGL2, behind the section).
 *   Sound    optional drum line (kick, snare, hats) synthesised in WebAudio,
 *            scheduled against the same clock; hits on every slam.
 *   Stand    hold for four beats (eight for all seven). Remembered on this
 *            device; counted publicly once FF_CONVICTIONS.tallyEndpoint is set.
 *   Posters  drawn on canvas with the same spray treatment done by hand
 *            (warp, blur, grain threshold). Tear a tab off a notice to take one,
 *            or take any from the wall.
 * Reduced motion: no cuts, slams, boil, shake or moving tapes; all of it still works.
 */
(function () {
  'use strict';

  var BEAT = 500;
  var T0 = performance.now();
  var html = document.documentElement;
  html.classList.add('cv-ready');
  var MOTION = html.classList.contains('cv-motion');
  var CFG = window.FF_CONVICTIONS || {};
  var URL_BASE = 'flourishingfutures.io/convictions';

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function now() { return performance.now(); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function msToBeat(k) {
    var t = now();
    var n = Math.ceil((t - T0) / BEAT + 0.04);
    return T0 + (n + (k || 0)) * BEAT - t;
  }
  function onBeat(k, fn) { return setTimeout(fn, Math.max(0, msToBeat(k))); }
  function once(el, fn, margin) {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); fn(); } });
    }, { rootMargin: margin || '0px 0px -30% 0px' });
    io.observe(el);
  }
  var live = $('#cvLive');
  function say(msg) { if (live) { live.textContent = ''; setTimeout(function () { live.textContent = msg; }, 30); } }

  // Pin the CSS beat animations to the clock.
  var BEAT_ANIMS = { 'cv-thump': 1, 'cv-blip': 1, 'cv-drop': 1, 'cv-run': 1 };
  function lockBeat() {
    if (!document.getAnimations) return;
    document.getAnimations().forEach(function (a) { if (BEAT_ANIMS[a.animationName]) a.startTime = T0; });
  }

  // ---------------------------------------------------------------- Fit
  var mctx = document.createElement('canvas').getContext('2d');
  function inkBox(text, font) {
    mctx.font = font || '100px Knewave';
    var m = mctx.measureText(text);
    return { w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, l: m.actualBoundingBoxLeft, asc: m.actualBoundingBoxAscent, desc: m.actualBoundingBoxDescent };
  }
  function narrow() { return innerWidth < 760 || innerWidth / innerHeight < 0.95; }
  function sprayClass(fs) { return fs >= 200 ? 'is-l' : fs >= 105 ? 'is-m' : 'is-s'; }

  // Roughing: every line leans, skews forward and slips sideways; every letter
  // tilts, drops and swells on its own. Seeded by the text, so a line always
  // roughs the same way, and the posters match the page.
  function rng(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    return function () {
      h += 0x6D2B79F5; var t = h;
      t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function rough(text, i) {
    var R = rng(i + '|' + text.toUpperCase());
    return {
      r: 0.5 - R() * 2.9, sk: -(3 + R() * 8), x: (R() - 0.5) * 0.06,
      chars: Array.prototype.map.call(text, function (c) {
        return c === ' ' ? { c: c } : { c: c, r: (R() - 0.5) * 11, y: (R() - 0.5) * 0.075, s: 0.92 + R() * 0.17, x: (R() - 0.5) * 0.035 };
      })
    };
  }
  function roughInto(inner, text, i) {
    var g = rough(text, i);
    inner._g = g;
    inner.textContent = '';
    inner.style.transform = 'translateX(' + g.x.toFixed(3) + 'em) rotate(' + g.r.toFixed(2) + 'deg) skewX(' + g.sk.toFixed(2) + 'deg)';
    g.chars.forEach(function (ch) {
      if (ch.c === ' ') { inner.appendChild(document.createTextNode(' ')); return; }
      var s = document.createElement('span');
      s.className = 'cv-ch';
      s.textContent = ch.c;
      s.style.transform = 'translate(' + ch.x.toFixed(3) + 'em,' + ch.y.toFixed(3) + 'em) rotate(' + ch.r.toFixed(2) + 'deg) scale(' + ch.s.toFixed(3) + ')';
      inner.appendChild(s);
    });
  }

  var FITS = [];
  function setupFit(el, opts) {
    el.classList.add('cv-fit');
    el.setAttribute('aria-label', el.textContent.trim());
    FITS.push({ el: el, opts: opts || {} });
  }
  function buildLines(f) {
    var spec = narrow() ? f.el.dataset.narrow : f.el.dataset.wide;
    if (f.spec === spec) return;
    var played = f.el.querySelector('.cv-line.is-on');
    f.spec = spec;
    f.el.innerHTML = '';
    spec.split('|').forEach(function (t, i) {
      if (i) f.el.appendChild(document.createTextNode(' '));
      var line = document.createElement('span');
      line.className = 'cv-line';
      line.setAttribute('aria-hidden', 'true');
      line.setAttribute('data-slam', '');
      if (played || !MOTION) line.classList.add('is-on');
      line.style.setProperty('--rot', (i % 2 ? 2.5 : -2.5) + 'deg');
      var inner = document.createElement('span');
      inner.className = 'cv-line__in';
      roughInto(inner, t, i);
      line.appendChild(inner);
      f.el.appendChild(line);
    });
  }
  function sizeLines(f) {
    var avail = f.el.clientWidth;
    var maxFs = (f.opts.maxVh || 0.44) * innerHeight;
    // One size per headline: the longest line runs edge to edge, the rest rag right.
    var ls = $$('.cv-line', f.el);
    var boxes = ls.map(function (line) { return inkBox(line.firstChild.textContent.toUpperCase()); });
    var fs = maxFs;
    boxes.forEach(function (b) { fs = Math.min(fs, avail / b.w * 100 * 0.965); });
    if (f.opts.fitH) fs = Math.min(fs, f.opts.fitH() / (ls.length * 0.88 + 0.16));
    ls.forEach(function (line, i) {
      var inner = line.firstChild, b = boxes[i];
      line.style.fontSize = fs.toFixed(2) + 'px';
      inner.style.marginLeft = (b.l / 100 * fs).toFixed(2) + 'px';
      line.classList.remove('is-l', 'is-m', 'is-s');
      line.classList.add(sprayClass(fs));
    });
  }
  var callMode = null;
  function fitAll() {
    FITS.forEach(function (f) { buildLines(f); sizeLines(f); });
    fitCut();
    Ripple.refit();
    var mode = narrow();
    if (callMode !== null && mode !== callMode) SECTS.forEach(function (s) { s.calls = buildCall($('.cv-c__call', s.el)); });
    callMode = mode;
  }

  // ---------------------------------------------------------------- Sound
  // The bed is drums, nothing else: chopped breakbeats on 16ths (kick, cracking
  // snare, ghost notes, rolls into every phrase) through a distorted drum bus.
  // Everything melodic comes from the page: lines slamming in, the line-up
  // wiping on, the question, hovering and pressing, holding a stand. All of it
  // is in one key (E minor pentatonic) through one pluck voice with a dotted-
  // eighth echo, so whatever lands together sits together. Same 120 BPM clock
  // as the visuals.
  var Sound = (function () {
    var ctx = null, out = null, drums = null, music = null, duck = null, verb = null, noise = null, mf = null, fx = null, mel = null, melIn = null, wob = null, boom = null;
    var on = false, step = 0, timer = null;
    // 16-step bars. K kick, S snare, g ghost snare. Two bars that alternate, Amen-ish.
    var BREAKS = [
      { K: [0, 2, 10, 11], S: [4, 7, 9, 12, 15], g: [6, 14] },
      { K: [0, 2, 10], S: [4, 7, 9, 12, 14], g: [1, 6, 11, 15] }
    ];
    function curve(k) {
      var n = 2048, c = new Float32Array(n);
      for (var i = 0; i < n; i++) { var x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); }
      return c;
    }
    function init() {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      var lim = ctx.createDynamicsCompressor();
      lim.threshold.value = -10; lim.knee.value = 3; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.15;
      out = ctx.createGain(); out.gain.value = 0.0001;
      mf = ctx.createBiquadFilter(); mf.type = 'lowpass'; mf.frequency.value = 20000; mf.Q.value = 2;
      out.connect(mf); mf.connect(lim); lim.connect(ctx.destination);
      fx = ctx.createGain(); fx.gain.value = 0.0001; fx.connect(lim);
      mel = ctx.createGain(); mel.gain.value = 0.55; mel.connect(out);
      melIn = ctx.createGain();
      var last = melIn;
      if (V.drive) { var dr = ctx.createWaveShaper(); dr.curve = curve(V.drive); dr.oversample = '2x'; last.connect(dr); last = dr; }
      if (V.crush) {
        var cr = ctx.createWaveShaper(), lv = Math.pow(2, V.crush) / 2, cc = new Float32Array(4096);
        for (var ci = 0; ci < cc.length; ci++) { var cx = ci / (cc.length - 1) * 2 - 1; cc[ci] = Math.round(cx * lv) / lv; }
        cr.curve = cc; last.connect(cr); last = cr;
      }
      if (DARK) { var tl = ctx.createBiquadFilter(); tl.type = 'lowpass'; tl.frequency.value = 4200; last.connect(tl); last = tl; }
      last.connect(mel);
      if (V.wobble) {
        var lfo = ctx.createOscillator(); lfo.frequency.value = 0.55; wob = ctx.createGain(); wob.gain.value = V.wobble;
        lfo.connect(wob); lfo.start();
      }
      boom = ctx.createGain(); boom.gain.value = 0.75;
      var bs = ctx.createWaveShaper(); bs.curve = curve(2.6); bs.oversample = '2x';
      boom.connect(bs); bs.connect(out);
      var dl = ctx.createDelay(1), fb = ctx.createGain(), dlp = ctx.createBiquadFilter(), dwet = ctx.createGain();
      dl.delayTime.value = BEAT * 0.75 / 1000; fb.gain.value = V.echo[0]; dlp.type = 'lowpass'; dlp.frequency.value = V.echo[1]; dwet.gain.value = V.echo[2];
      mel.connect(dl); dl.connect(dlp); dlp.connect(fb); fb.connect(dl); dlp.connect(dwet); dwet.connect(out);
      var grit = ctx.createWaveShaper(); grit.curve = curve(2.8); grit.oversample = '2x';
      var dhp = ctx.createBiquadFilter(); dhp.type = 'highpass'; dhp.frequency.value = 28;
      drums = ctx.createGain(); drums.gain.value = 0.8;
      drums.connect(grit); grit.connect(dhp); dhp.connect(out);
      duck = ctx.createGain(); duck.connect(out);
      music = ctx.createGain(); music.gain.value = 0.75; music.connect(duck);
      var len = ctx.sampleRate * 1.1, ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (var ch = 0; ch < 2; ch++) { var dd = ir.getChannelData(ch); for (var j = 0; j < len; j++) dd[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / len, 4); }
      var conv = ctx.createConvolver(); conv.buffer = ir;
      verb = ctx.createGain(); verb.gain.value = 0.5; verb.connect(conv);
      var wet = ctx.createGain(); wet.gain.value = 0.22; conv.connect(wet); wet.connect(out);
      var ms = ctx.createGain(); ms.gain.value = 0.25; mel.connect(ms); ms.connect(verb);
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      var d = noise.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return true;
    }
    function at(tp) { return ctx.currentTime + (tp - now()) / 1000; }
    function env(g, t, peak, dur, attack) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + (attack || 0.003));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    }
    function hiss(t, type, freq, peak, dur, q, send, dest) {
      var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noise; f.type = type; f.frequency.value = freq; if (q) f.Q.value = q;
      env(g, t, peak, dur); s.connect(f); f.connect(g); g.connect(dest || drums);
      if (send) { var sg = ctx.createGain(); sg.gain.value = send; g.connect(sg); sg.connect(verb); }
      s.start(t, Math.random() * 1.2); s.stop(t + dur + 0.05);
    }
    function tone(t, type, f0, f1, peak, dur, dest) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.6);
      env(g, t, peak, dur); o.connect(g); g.connect(dest || drums); o.start(t); o.stop(t + dur + 0.03);
    }
    function pump(t, depth, rel) {
      duck.gain.cancelScheduledValues(t);
      duck.gain.setValueAtTime(depth, t);
      duck.gain.linearRampToValueAtTime(1, t + (rel || 0.2));
    }
    function kick(t, v) {
      tone(t, 'sine', 190, 44, 1.15 * v, 0.34);
      hiss(t, 'highpass', 2600, 0.4 * v, 0.012);
      pump(t, 0.25, 0.18);
    }
    function snare(t, v, verbAmt) {
      tone(t, 'triangle', 260, 170, 0.5 * v, 0.11);
      hiss(t, 'bandpass', 1900, 0.85 * v, 0.17, 0.8, verbAmt == null ? 0.35 : verbAmt);
      hiss(t, 'highpass', 5500, 0.3 * v, 0.07);
    }
    function hat(t, v, open) { hiss(t, 'highpass', open ? 6800 : 9200, v, open ? 0.12 : 0.025); }
    // Optional bass bed (?beat=dnb), off by default: no tune. One root (E) all the way: a
    // sub and a Reese (detuned saws through a growl) gated on 16ths in a rolling
    // pattern. The filter opens across each 4-bar phrase and the pitch dives an
    // octave into the next one; that's all the movement there is. First 2 bars
    // are sub only. ?beat=wobble = the earlier wobble riffs.
    var MODE = (location.search.match(/[?&]beat=(\w+)/) || [])[1] || 'drums';
    var DRUMS_ONLY = MODE === 'drums';
    var ROLL = ['x--.x-.x--.x.x-.', 'x--.x--.x.xx-...', 'x--.x-.x--.x.x-.', 'x-.x-.x-x--.xxxx'];
    var reese = null;
    function reeseOn(t) {
      var R = 41.2, gate = ctx.createGain(), lp = ctx.createBiquadFilter(), ws = ctx.createWaveShaper();
      var tame = ctx.createBiquadFilter(), rg = ctx.createGain(), sg = ctx.createGain(), oscs = [];
      gate.gain.setValueAtTime(0.0001, t);
      lp.type = 'lowpass'; lp.Q.value = 7; lp.frequency.setValueAtTime(260, t);
      ws.curve = curve(3.4); ws.oversample = '2x';
      tame.type = 'lowpass'; tame.frequency.value = 3400;
      rg.gain.setValueAtTime(0.0001, t); sg.gain.value = 0.75;
      [[2, -16, 'sawtooth'], [2, 16, 'sawtooth'], [1, 7, 'sawtooth']].forEach(function (d) {
        var o = ctx.createOscillator(); o.type = d[2]; o._f = R * d[0]; o.frequency.setValueAtTime(o._f, t); o.detune.value = d[1];
        o.connect(lp); o.start(t); oscs.push(o);
      });
      var sub = ctx.createOscillator(); sub.type = 'sine'; sub._f = R; sub.frequency.setValueAtTime(R, t);
      sub.connect(sg); sub.start(t); oscs.push(sub);
      lp.connect(ws); ws.connect(tame); tame.connect(rg); rg.connect(gate); sg.connect(gate); gate.connect(music);
      reese = { gate: gate, lp: lp, rg: rg, oscs: oscs };
    }
    function reeseOff(t) {
      if (!reese) return;
      var r = reese; reese = null;
      r.gate.gain.cancelScheduledValues(t); r.gate.gain.setTargetAtTime(0.0001, t, 0.03);
      r.oscs.forEach(function (o) { try { o.stop(t + 0.3); } catch (e) {} });
    }
    function rollStep(s, t) {
      if (!reese) return;
      var k = s - bassFrom, bar = Math.floor(k / 16), i = k % 16, ph = bar % 4, c = ROLL[ph].charAt(i), st = BEAT / 4000;
      var u = (ph * 16 + i) / 64, base = 240 + 1700 * u * u, g = reese.gate.gain, f = reese.lp.frequency;
      if (i === 0) {
        reese.rg.gain.setTargetAtTime(bar < 2 ? 0.0001 : 0.24, t, 0.01);
        reese.oscs.forEach(function (o) { o.frequency.cancelScheduledValues(t); o.frequency.setValueAtTime(o._f, t); });
      }
      if (c === 'x') {
        g.setTargetAtTime(0.2, t, 0.002); g.setTargetAtTime(1, t + 0.008, 0.004);
        f.setTargetAtTime(base + 1100, t, 0.003); f.setTargetAtTime(base, t + 0.012, 0.05);
      } else if (c === '.') g.setTargetAtTime(0.0001, t, 0.012);
      if (ph === 3 && i === 13) reese.oscs.forEach(function (o) { o.frequency.setValueAtTime(o._f, t); o.frequency.exponentialRampToValueAtTime(o._f / 2, t + 3 * st); });
    }
    var NOTE = { E: 82.41, F: 87.31, G: 98, Bb: 116.54, D: 73.42, E2: 164.81 };
    var RISE = 'rise', SUB = 'sub';
    var INTRO = [[0, 0, 3.5, 'E', SUB], [1, 0, 3.5, 'E', SUB], [2, 0, 3.5, 'E', SUB], [3, 0, 2, 'E', SUB], [3, 3, 1, 'E', RISE]];
    var RIFF_A = [
      [0, 0, 1, 'E', 2], [0, 1.5, 0.5, 'E', 4], [0, 2, 1.25, 'E', 1],
      [1, 0, 0.75, 'F', 4], [1, 0.75, 0.75, 'E', 4], [1, 2, 2, 'E', 3],
      [2, 0, 1, 'E', 2], [2, 1.5, 0.5, 'G', 4], [2, 2, 1.25, 'E', 1],
      [3, 0, 0.5, 'Bb', 4], [3, 0.5, 0.5, 'G', 4], [3, 1, 1, 'E', 8], [3, 3, 1, 'E2', RISE]
    ];
    var RIFF_B = [
      [0, 0, 0.5, 'E', 4], [0, 0.5, 0.5, 'E', 4], [0, 1, 1, 'E', 6], [0, 2.5, 1.5, 'E', 2],
      [1, 0, 1, 'F', 3], [1, 1, 0.75, 'E', 1], [1, 2.5, 0.5, 'E', 8], [1, 3, 1, 'G', 4],
      [2, 0, 2, 'E', RISE], [2, 2.5, 0.5, 'E', 4], [2, 3, 1, 'Bb', 2],
      [3, 0, 0.5, 'E', 4], [3, 0.5, 0.5, 'F', 4], [3, 1, 0.5, 'E', 4]
    ];
    var RIFF_B2 = RIFF_B.slice(0, 11).concat([[3, 0, 0.5, 'D', 4], [3, 0.5, 0.5, 'E', 4], [3, 1, 1, 'E', 6], [3, 2.5, 1.5, 'E2', RISE]]);
    function indexBars(rows, barOffset, into) {
      rows.forEach(function (r) {
        var st = (barOffset + r[0]) * 16 + Math.round(r[1] * 4);
        (into[st] = into[st] || []).push({ len: r[2], f: NOTE[r[3]], rate: r[4] });
      });
      return into;
    }
    var INTRO_MAP = indexBars(INTRO, 0, {});
    var CYCLE = {};
    indexBars(RIFF_A, 0, CYCLE); indexBars(RIFF_B, 4, CYCLE); indexBars(RIFF_A, 8, CYCLE); indexBars(RIFF_B2, 12, CYCLE);
    var bassFrom = 0;
    function wobbleCurve(rate, dur) {
      var n = Math.max(32, Math.round(dur * 220)), c = new Float32Array(n), beat = BEAT / 1000, ph = 0;
      for (var i = 0; i < n; i++) {
        var u = i / (n - 1), r = rate === RISE ? 1 + 7 * u * u : rate;
        ph += (r / beat) * (dur / n);
        var w = 0.5 - 0.5 * Math.cos(2 * Math.PI * ph);
        c[i] = 70 + 2100 * Math.pow(w, 1.6);
      }
      return c;
    }
    var growl = null;
    function wobble(t, ev) {
      var dur = ev.len * BEAT / 1000;
      var sub = ctx.createOscillator(), sg = ctx.createGain();
      sub.type = 'sine'; sub.frequency.value = ev.f / 2;
      sg.gain.setValueAtTime(0.0001, t); sg.gain.exponentialRampToValueAtTime(0.6, t + 0.008);
      sg.gain.setValueAtTime(0.6, t + Math.max(0.01, dur - 0.03)); sg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      sub.connect(sg); sg.connect(music); sub.start(t); sub.stop(t + dur + 0.02);
      if (ev.rate === SUB) return;
      if (!growl) growl = curve(4.5);
      var lp = ctx.createBiquadFilter(), ws = ctx.createWaveShaper(), tame = ctx.createBiquadFilter(), g = ctx.createGain();
      lp.type = 'lowpass'; lp.Q.value = 9;
      lp.frequency.setValueCurveAtTime(wobbleCurve(ev.rate, dur), t, dur);
      ws.curve = growl; ws.oversample = '2x';
      tame.type = 'lowpass'; tame.frequency.value = 3800;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.006);
      g.gain.setValueAtTime(0.2, t + Math.max(0.01, dur - 0.03)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      [['sawtooth', 0], ['sawtooth', 8], ['square', -8]].forEach(function (o_) {
        var o = ctx.createOscillator(); o.type = o_[0]; o.frequency.value = ev.f; o.detune.value = o_[1];
        o.connect(lp); o.start(t); o.stop(t + dur + 0.02);
      });
      lp.connect(ws); ws.connect(tame); tame.connect(g); g.connect(music);
    }
    function bassStep(s, t) {
      if (DRUMS_ONLY || s < bassFrom) return;
      if (MODE !== 'wobble') { rollStep(s, t); return; }
      var k = s - bassFrom, evs = k < 64 ? INTRO_MAP[k] : CYCLE[(k - 64) % 256];
      if (evs) evs.forEach(function (ev) { wobble(t, ev); });
    }
    function crash(t) { hiss(t, 'highpass', 4200, 0.45, 1.6, 0, 0.5); }
    function playStep(s, t) {
      var i = s % 16, bar = Math.floor(s / 16), phrase = bar % 4, p = BREAKS[bar % 2], sixteenth = BEAT / 4000;
      var fill = phrase === 3 && i >= 12;
      bassStep(s, t);
      if (i === 0 && bar % 8 === 0) crash(t);
      if (fill) {
        for (var r = 0; r < 2; r++) snare(t + r * sixteenth / 2, 0.45 + (i - 12) * 0.16 + r * 0.05, 0.15);
        if (i === 12) kick(t, 0.9);
        return;
      }
      if (p.K.indexOf(i) > -1) kick(t, i === 0 ? 1 : 0.85);
      if (p.S.indexOf(i) > -1) snare(t, i === 4 || i === 12 ? 1 : 0.8);
      if (p.g.indexOf(i) > -1) snare(t, 0.28, 0);
      hat(t, i % 4 === 2 ? 0.2 : 0.09, i % 4 === 2);
    }
    function tick() {
      var horizon = now() + 160;
      while (T0 + step * BEAT / 4 < horizon) {
        var t = at(T0 + step * BEAT / 4);
        if (t >= ctx.currentTime - 0.005) playStep(step, Math.max(t, ctx.currentTime));
        step++;
      }
    }
    // Build-up for holding a stand: a noise riser and a rising saw sweep, a snare
    // roll that doubles every quarter of the hold (1, 2, 4, 8 hits), and the
    // whole beat filtered down underneath. Standing snaps it open into the hit;
    // letting go early powers it down.
    // The voice. Degrees index a 5-note scale up from E2 (5 = E3, 10 = E4).
    // Palettes (?voice=): drill (default) = low FM bells over sliding 808s,
    // Phrygian (flat 2); street = 808s under the hits, dark driven plucks,
    // brass-style stabs, muted taps, E minor with a flat 6; tape = crushed,
    // wobbling electric piano, minor pentatonic; bright = the earlier pluck.
    var VOICES = {
      street: { scale: [0, 3, 5, 7, 8], drive: 4, crush: 7, wobble: 5, echo: [0.2, 1100, 0.18] },
      drill: { scale: [0, 1, 3, 7, 8], drive: 2.5, crush: 0, wobble: 0, echo: [0.16, 1300, 0.14] },
      tape: { scale: [0, 3, 5, 7, 10], drive: 1.8, crush: 5, wobble: 16, echo: [0.3, 900, 0.24] },
      bright: { scale: [0, 3, 5, 7, 10], drive: 0, crush: 0, wobble: 0, echo: [0.34, 2600, 0.32] }
    };
    var VOICE = (location.search.match(/[?&]voice=(\w+)/) || [])[1];
    if (!VOICES[VOICE]) VOICE = 'drill';
    var V = VOICES[VOICE], DARK = VOICE !== 'bright';
    function hz(d) { var o = Math.floor(d / 5), i = ((d % 5) + 5) % 5; return 82.41 * Math.pow(2, o + V.scale[i] / 12); }
    function osc(type, f, t, end, dest, detune) {
      var o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune || 0;
      if (wob) wob.connect(o.detune);
      o.connect(dest); o.start(t); o.stop(end); return o;
    }
    function envG(t, peak, L, attack, dest) {
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + (attack || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + L);
      g.connect(dest); return g;
    }
    // 808: a driven sine with a punchy drop, or in drill a slide from the last one.
    var last808 = 0;
    function eight(t, f, v, L) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      if (VOICE === 'drill' && last808) { o.frequency.setValueAtTime(last808, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.09); }
      else { o.frequency.setValueAtTime(f * 1.9, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.035); }
      last808 = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9 * v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + (L || 1.1));
      o.connect(g); g.connect(boom); o.start(t); o.stop(t + (L || 1.1) + 0.05);
    }
    function pluck(t, d, v, dest, len) {
      var f = hz(d), L = len || 0.55, out_ = dest || melIn, lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      if (VOICE === 'bright') {
        lp.Q.value = 4; lp.frequency.setValueAtTime(700 + 5200 * v, t); lp.frequency.exponentialRampToValueAtTime(280, t + L * 0.55);
        lp.connect(envG(t, 0.32 * v + 0.02, L, 0.004, out_));
        osc('sawtooth', f, t, t + L + 0.05, lp); osc('square', f, t, t + L + 0.05, lp, 7);
      } else if (VOICE === 'street') {
        lp.Q.value = 6; lp.frequency.setValueAtTime(260 + 1500 * v, t); lp.frequency.exponentialRampToValueAtTime(160, t + L * 0.5);
        lp.connect(envG(t, 0.34 * v + 0.02, L * 1.1, 0.006, out_));
        osc('sawtooth', f, t, t + L + 0.1, lp, -11); osc('sawtooth', f, t, t + L + 0.1, lp, 11); osc('square', f / 2, t, t + L + 0.1, lp);
      } else if (VOICE === 'drill') {
        var car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain();
        car.type = 'sine'; car.frequency.value = f; mod.type = 'sine'; mod.frequency.value = f * 3.5;
        mg.gain.setValueAtTime(f * 2.2 * (0.4 + v), t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + 0.3);
        mod.connect(mg); mg.connect(car.frequency);
        lp.Q.value = 1; lp.frequency.value = 2600;
        car.connect(lp); lp.connect(envG(t, 0.36 * v + 0.02, L * 1.8, 0.003, out_));
        car.start(t); mod.start(t); car.stop(t + L * 1.8 + 0.05); mod.stop(t + L * 1.8 + 0.05);
      } else {
        lp.Q.value = 0.7; lp.frequency.value = 1500 + 900 * v;
        var g = envG(t, 0.34 * v + 0.02, L * 1.7, 0.01, out_);
        lp.connect(g);
        osc('sine', f, t, t + L * 1.7 + 0.05, lp); osc('triangle', f * 2, t, t + L * 1.7 + 0.05, envG(t, 0.25, 0.25, 0.003, lp));
        osc('sine', f * 7, t, t + 0.1, envG(t, 0.05, 0.08, 0.001, lp));
      }
    }
    // Chord hit. Street: a brass-style swell-hit an octave down over an 808.
    function stab(t, degs, v) {
      if (VOICE === 'bright') {
        degs.forEach(function (d) { pluck(t, d, v, melIn, 0.9); });
        tone(t, 'sine', hz(degs[0] - 5), hz(degs[0] - 5), 0.5 * v, 0.6, melIn);
        return;
      }
      eight(t, hz(degs[0] - 10), v, VOICE === 'drill' ? 1.6 : 1.1);
      if (VOICE === 'street') {
        var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2.5;
        lp.frequency.setValueAtTime(500, t); lp.frequency.exponentialRampToValueAtTime(1900 + 900 * v, t + 0.03); lp.frequency.exponentialRampToValueAtTime(380, t + 0.5);
        lp.connect(envG(t, 0.22 * v, 0.75, 0.012, melIn));
        degs.forEach(function (d) { [-13, 13].forEach(function (dt) { osc('sawtooth', hz(d - 5), t, t + 0.8, lp, dt); }); });
      } else degs.forEach(function (d) { pluck(t, d - 5, v * 0.8, melIn, 0.9); });
    }
    function swell(t, degs, dur) {
      var lp = ctx.createBiquadFilter(), g = ctx.createGain(), top = DARK ? 900 : 2400, k = DARK ? 5 : 0;
      lp.type = 'lowpass'; lp.Q.value = 3;
      lp.frequency.setValueAtTime(200, t); lp.frequency.exponentialRampToValueAtTime(top, t + dur * 0.5); lp.frequency.exponentialRampToValueAtTime(260, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(DARK ? 0.09 : 0.07, t + dur * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      degs.forEach(function (d) { [-9, 9].forEach(function (dt) { osc('sawtooth', hz(d - k), t, t + dur + 0.05, lp, dt); }); });
      lp.connect(g); g.connect(melIn);
    }
    // Hover and press. Street-side: a muted thock and a tick, not a ping.
    var lastTap = 0;
    function tap(d, v, press) {
      var t = ctx.currentTime;
      if (t - lastTap < 0.04) return;
      lastTap = t;
      if (VOICE === 'bright') { pluck(t, press ? d + 5 : d, v, melIn, 0.4); return; }
      var f = hz(d), o = ctx.createOscillator(), g = envG(t, 0.42 * v, press ? 0.22 : 0.13, 0.002, melIn);
      o.type = 'sine'; o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.025);
      o.connect(g); o.start(t); o.stop(t + 0.3);
      hiss(t, 'bandpass', press ? 2600 : 1700, (press ? 0.5 : 0.22) * v, press ? 0.03 : 0.018, 2.5, 0, melIn);
      if (press) pluck(t, d, v * 0.7, melIn, 0.3);
    }

    // Risers: noise sweep + rising saw, into dest; returns the sources.
    function riser(t, dur, dest, from, to) {
      var srcs = [];
      var n = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), ng = ctx.createGain();
      n.buffer = noise; n.loop = true; bp.type = 'bandpass'; bp.Q.value = 1.3;
      bp.frequency.setValueAtTime(350, t); bp.frequency.exponentialRampToValueAtTime(8500, t + dur);
      ng.gain.value = 0.55; n.connect(bp); bp.connect(ng); ng.connect(dest); n.start(t); n.stop(t + dur + 0.2); srcs.push(n);
      var o = ctx.createOscillator(), olp = ctx.createBiquadFilter(), og = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(from || (DARK ? 41.2 : 55), t); o.frequency.exponentialRampToValueAtTime(to || (DARK ? 330 : 880), t + dur);
      olp.type = 'lowpass'; olp.frequency.setValueAtTime(900, t); olp.frequency.exponentialRampToValueAtTime(7000, t + dur);
      og.gain.value = 0.1; o.connect(olp); olp.connect(og); og.connect(dest); o.start(t); o.stop(t + dur + 0.2); srcs.push(o);
      return srcs;
    }
    // A held breath before an earned line: the drums drop out, a short riser
    // and a snare roll fill the gap, then the line slams back with the beat.
    function drop(dur) {
      var t = ctx.currentTime, end = t + dur, g = ctx.createGain();
      drums.gain.cancelScheduledValues(t); drums.gain.setTargetAtTime(0.0001, t + 0.02, 0.03); drums.gain.setValueAtTime(0.8, end);
      g.gain.setValueAtTime(0.03, t); g.gain.exponentialRampToValueAtTime(0.6, end - 0.02); g.gain.setTargetAtTime(0.0001, end, 0.02); g.connect(fx);
      riser(t, dur, g, DARK ? 41.2 : 82.41, DARK ? 247 : 659.25);
      if (DARK) slide(t, dur, g);
      for (var tt = t + dur / 2; tt < end - 0.02; tt += dur / 16) rollHit(tt, 0.3 + 0.7 * (tt - t) / dur, g);
      setTimeout(function () { g.disconnect(); }, dur * 1000 + 500);
    }

    // A driven sub that slides up an octave underneath a build.
    function slide(t, dur, dest) {
      var o = ctx.createOscillator(), g = ctx.createGain(), ws = ctx.createWaveShaper();
      o.type = 'sine'; o.frequency.setValueAtTime(41.2, t); o.frequency.exponentialRampToValueAtTime(82.41, t + dur);
      ws.curve = curve(3); g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.5, t + dur);
      o.connect(ws); ws.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.2);
      return o;
    }

    var build = null;
    function rollHit(t, v, dest) {
      tone(t, 'triangle', 250, 170, 0.45 * v, 0.09, dest);
      hiss(t, 'bandpass', 2100, 0.8 * v, 0.12, 0.8, 0, dest);
    }
    function charge(dur) {
      if (!on) return;
      release(true);
      var t = ctx.currentTime, end = t + dur;
      var g = ctx.createGain(); g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.85, end); g.connect(fx);
      var srcs = riser(t, dur, g);
      if (DARK) srcs.push(slide(t, dur, g));
      // The roll doubles every quarter (1, 2, 4, 8 hits) and climbs the scale.
      for (var tt = t, n = 0; tt < end - 0.012; n++) {
        var q = Math.min(3, Math.floor((tt - t) / dur * 4 + 1e-6)), u = (tt - t) / dur;
        rollHit(tt, 0.35 + 0.65 * u, g);
        pluck(tt, (DARK ? 0 : 5) + n, 0.25 + 0.6 * u, g, 0.3);
        tt += dur / 4 / Math.pow(2, q);
      }
      mf.frequency.cancelScheduledValues(t); mf.frequency.setValueAtTime(Math.min(20000, mf.frequency.value), t);
      mf.frequency.exponentialRampToValueAtTime(650, end);
      build = { g: g, srcs: srcs };
    }
    function release(quiet, snap) {
      var t = ctx ? ctx.currentTime : 0;
      if (mf) {
        mf.frequency.cancelScheduledValues(t);
        if (snap) mf.frequency.setValueAtTime(20000, t);
        else { mf.frequency.setValueAtTime(Math.max(40, mf.frequency.value), t); mf.frequency.exponentialRampToValueAtTime(20000, t + 0.3); }
      }
      if (!build) return;
      var b = build; build = null;
      b.g.gain.cancelScheduledValues(t); b.g.gain.setTargetAtTime(0.0001, t, quiet ? 0.015 : 0.06);
      b.srcs.forEach(function (x) { try { x.stop(t + 0.4); } catch (e) {} });
      setTimeout(function () { b.g.disconnect(); }, 600);
      if (!quiet) tone(t, 'sawtooth', 260, 45, 0.22, 0.32, fx);
    }
    function start() {
      if (!ctx && !init()) return false;
      if (on) return true;
      on = true;
      ctx.resume();
      out.gain.cancelScheduledValues(ctx.currentTime);
      out.gain.setTargetAtTime(0.9, ctx.currentTime, 0.03);
      step = Math.ceil((now() - T0) / (BEAT / 4));
      bassFrom = Math.ceil(step / 16) * 16;
      fx.gain.cancelScheduledValues(ctx.currentTime); fx.gain.setTargetAtTime(0.9, ctx.currentTime, 0.03);
      if (!DRUMS_ONLY && MODE !== 'wobble') reeseOn(Math.max(ctx.currentTime, at(T0 + bassFrom * BEAT / 4)));
      timer = setInterval(tick, 25); tick();
      return true;
    }
    function stop() {
      if (!on) return false;
      on = false;
      clearInterval(timer);
      release(true);
      reeseOff(ctx.currentTime);
      out.gain.cancelScheduledValues(ctx.currentTime);
      out.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
      fx.gain.cancelScheduledValues(ctx.currentTime); fx.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
      setTimeout(function () { if (!on) ctx.suspend(); }, 300);
      return false;
    }
    return {
      get on() { return on; },
      start: start,
      stop: stop,
      toggle: function () { return on ? stop() : start(); },
      // A headline line landing: the boom, plus a stab on its degree. Big = the
      // earned line after a drop: crash, and the octave on top.
      slam: function (d, big) {
        if (!on) return; var t = ctx.currentTime;
        tone(t, 'sine', 120, 28, 1.2, 0.9);
        hiss(t, 'lowpass', 2800, 0.65, 0.5, 0, 0.6);
        if (d != null) stab(t, big ? [d, d + 2, d + 5] : [d, d + 2], big ? 0.95 : 0.7);
        if (big) { crash(t); kick(t, 1); }
      },
      stamp: function (d) { if (!on) return; var t = ctx.currentTime; snare(t, 0.9); if (d != null) pluck(t, d, 0.7); },
      note: function (d, v) { if (!on) return; var t = ctx.currentTime; pluck(t, d, v == null ? 0.6 : v); if (VOICE === 'drill') eight(t, hz(d - 10), 0.45, 0.7); },
      tap: function (d, v, press) { if (on) tap(d, v == null ? 0.3 : v, press); },
      swell: function (degs, beats) { if (on) swell(ctx.currentTime, degs, (beats || 2) * BEAT / 1000); },
      drop: function (beats) { if (on) drop(beats * BEAT / 1000); },
      charge: charge,
      release: function () { if (on) release(false); },
      stood: function () {
        if (!on) return; var t = ctx.currentTime;
        release(true, true);
        crash(t); kick(t, 1); snare(t, 1.1, 0.6);
        tone(t, 'sine', 90, 24, 1.1, 1.2);
        stab(t, DARK ? [10, 12, 15] : [10, 12, 15], 1);
        if (DARK) eight(t, 41.2, 1, 1.8);
      }
    };
  })();

  // Sound is on by default: "Let's go" gives the browser its first click. The
  // bar button is then the way to turn it off (and back up again).
  var soundBtn = $('#cvSound');
  var soundWanted = true;
  function renderSound() {
    var on = Sound.on || (soundWanted && html.classList.contains('cv-gated'));
    soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    $('.cv-bar__soundlbl', soundBtn).textContent = on ? 'Turn it off' : 'Turn it up';
  }
  soundBtn.addEventListener('click', function () {
    if (html.classList.contains('cv-gated')) { soundWanted = !soundWanted; renderSound(); return; }
    soundWanted = !Sound.on;
    if (soundWanted) Sound.start(); else Sound.stop();
    renderSound();
  });
  renderSound();

  // ---------------------------------------------------------------- Shake
  function shake(el) {
    if (!MOTION || !el) return;
    el.classList.remove('is-shake'); void el.offsetWidth; el.classList.add('is-shake');
    setTimeout(function () { el.classList.remove('is-shake'); }, 260);
  }
  function slamIn(el, shakeEl, d, big) {
    el.classList.add('is-on');
    Sound.slam(d, big);
    setTimeout(function () { shake(shakeEl); }, BEAT * 0.42);
  }

  // ---------------------------------------------------------------- Pacing
  // Each headline gets its own little phrase: one degree per line (degrees
  // are E minor pentatonic, 5 = E3, 10 = E4), with the last line resolving.
  // A sentence that ends before the last line earns a breath: two beats with
  // the drums out, then the rest lands big ("...the final say. / Have the first.").
  var MOTIFS = { title: [5, 7, 8, 10], all: [7, 8, 10],
    1: [7, 8, 9, 8, 7], 2: [5, 7, 6, 8, 7], 3: [8, 7, 9], 4: [5, 6, 7, 8, 9, 7], 5: [9, 8, 7, 8], 6: [7, 9, 8], 7: [6, 7, 5, 8, 7] };
  var BREATH = 2;
  function slamPlan(fitEl, key, k0) {
    var lines = $$('.cv-line', fitEl), m = MOTIFS[key] || MOTIFS.title, k = k0 || 0, plan = [], earnedSeen = false;
    lines.forEach(function (l, i) {
      var prev = i ? lines[i - 1].textContent.trim() : '';
      var earned = i > 0 && /[.?!]$/.test(prev);
      if (earned) { plan.push({ k: k, drop: true }); k += BREATH; earnedSeen = true; }
      var last = i === lines.length - 1, d = last ? m[m.length - 1] : m[i % Math.max(1, m.length - 1)];
      plan.push({ k: k++, line: l, d: d, big: earned });
    });
    return { plan: plan, end: k, earned: earnedSeen };
  }
  function playPlan(pl, fitEl, timers) {
    pl.plan.forEach(function (p) {
      var id = onBeat(p.k, function () {
        if (p.drop) Sound.drop(BREATH);
        else slamIn(p.line, fitEl, p.d, p.big);
      });
      if (timers) timers.push(id);
    });
  }

  // ---------------------------------------------------------------- Intro
  var intro = $('.cv-intro');
  var cut = $('#cvCut'), cutWord = $('.cv-intro__word', cut);
  var titleFit;
  var CHANT = [5, 7, 8, 9, 10, 12, 12];
  var CUTS = [
    ['AI', 'var(--c1)', 'var(--k1)'],
    ['is getting', 'var(--c2)', 'var(--k2)'],
    ['more', 'var(--c3)', 'var(--k3)'],
    ['capable.', 'var(--c4)', 'var(--k4)'],
    ['Are', 'var(--c5)', 'var(--k5)'],
    ['we?', '#F3F3F3', '#111'],
    ['we?', '#F3F3F3', '#111']
  ];
  var introTimers = [];
  function fitCut() {
    if (!cut.classList.contains('is-on')) return;
    var b = inkBox(cutWord.textContent.toUpperCase());
    var avail = cut.clientWidth - 2 * parseFloat(getComputedStyle(cut).paddingLeft);
    var fs = Math.min(avail / b.w * 100 * 0.98, innerHeight * 0.62);
    cutWord.style.fontSize = fs + 'px';
    cutWord.className = 'cv-intro__word cv-line ' + sprayClass(fs);
    cutWord.innerHTML = '<span class="cv-line__in"></span>';
    roughInto(cutWord.firstChild, cutWord.dataset.t, cutWord.dataset.t.length);
  }
  function showCut(c, i) {
    cutWord.dataset.t = c[0];
    cutWord.textContent = c[0];
    cut.style.setProperty('--cut-bg', c[1]);
    cut.style.setProperty('--cut-ink', c[2]);
    cut.classList.add('is-on');
    fitCut();
    Sound.stamp(CHANT[i]);
  }
  // Gate: on a fresh visit the title slams in silently, then "Let's go" lands
  // over it. That click is the browser's first gesture, so it starts the sound,
  // runs the chant and drops you into the page. Deep links (#no-alibi) skip it.
  var gate = $('#cvGate');
  function gated() { return html.classList.contains('cv-gated'); }
  function setInert(v) {
    $$('main > :not(.cv-intro), .cv-foot').forEach(function (el) { if (v) el.setAttribute('inert', ''); else el.removeAttribute('inert'); });
  }
  function slamTitle(then) {
    var lines = $$('.cv-line', titleFit.el), k = 0;
    if (!MOTION) { lines.forEach(function (l) { l.classList.add('is-on'); }); Ripple.live(titleFit.el, true); if (then) then(); return; }
    lines.forEach(function (l) { l.classList.remove('is-on'); });
    Ripple.live(titleFit.el, false);
    var pl = slamPlan(titleFit.el, 'title', 0);
    playPlan(pl, titleFit.el, introTimers);
    k = pl.end;
    introTimers.push(onBeat(k, function () { lockBeat(); Ripple.live(titleFit.el, true); if (then) then(); }));
  }
  function playCuts(then) {
    var k = 0;
    if (MOTION) CUTS.forEach(function (c, i) { introTimers.push(onBeat(k++, function () { if (i === 0 || CUTS[i - 1][0] !== c[0]) showCut(c, i); })); });
    introTimers.push(onBeat(MOTION ? k : 0, function () { cut.classList.remove('is-on'); if (then) then(); }));
  }
  function launch(to) {
    if (!gated() || gate.classList.contains('is-gone')) return;
    if (soundWanted) Sound.start();
    gate.classList.add('is-gone');
    var land = function () {
      html.classList.remove('cv-gated');
      setInert(false);
      intro.classList.add('is-done');
      renderSound();
      lockBeat();
      document.getElementById(to || 'stand').scrollIntoView({ behavior: MOTION ? 'smooth' : 'auto' });
    };
    if (to) land(); else playCuts(land);
  }
  $('#cvGo').addEventListener('click', function () { launch(); });
  document.addEventListener('keydown', function (e) {
    if (!gated() || !gate.classList.contains('is-ready') || e.repeat) return;
    if ((e.key === 'Enter' || e.key === ' ') && (document.activeElement === document.body || !document.activeElement)) { e.preventDefault(); launch(); }
  });
  $$('.cv-bar__seven a').forEach(function (a) {
    a.addEventListener('click', function (e) { if (gated()) { e.preventDefault(); launch(a.getAttribute('href').slice(1)); } });
  });
  $('#cvAgain').addEventListener('click', function () {
    introTimers.forEach(clearTimeout); introTimers = [];
    intro.classList.remove('is-done');
    $$('.cv-line', titleFit.el).forEach(function (l) { l.classList.remove('is-on'); });
    Ripple.live(titleFit.el, false);
    playCuts(function () { slamTitle(function () { intro.classList.add('is-done'); }); });
  });

  // ---------------------------------------------------------------- Sections
  function buildCall(p) {
    var parts = narrow() || p.dataset.lines.length > 38 ? p.dataset.lines.split('|') : [p.dataset.lines.replace('|', ' ')];
    var played = p.querySelector('.cv-callline.is-on');
    if (!p.hasAttribute('aria-label')) p.setAttribute('aria-label', p.textContent.trim());
    p.innerHTML = '';
    return parts.map(function (t, i) {
      if (i) p.appendChild(document.createTextNode(' '));
      var s = document.createElement('span');
      s.className = 'cv-callline';
      s.setAttribute('aria-hidden', 'true');
      s.setAttribute('data-slam', '');
      if (!MOTION || played) s.classList.add('is-on');
      s.textContent = t;
      p.appendChild(s);
      return s;
    });
  }

  var SECTS = $$('.cv-c').map(function (el) {
    var head = $('.cv-c__head', el);
    var belief = $('.cv-c__belief', el);
    var words = [];
    Array.prototype.forEach.call(belief.childNodes, function (n) {
      var hi = n.nodeType === 1;
      n.textContent.split(/\s+/).forEach(function (w) { if (w) words.push({ t: w, hi: hi }); });
    });
    var cs = getComputedStyle(el);
    var s = {
      el: el, id: el.id, n: +el.dataset.n, tag: el.dataset.tag,
      bg: cs.getPropertyValue('--bg').trim(), ink: cs.getPropertyValue('--ink').trim(), paper: cs.getPropertyValue('--paper').trim(),
      headText: head.textContent.trim(), narrowLines: head.dataset.narrow.split('|'),
      call: $('.cv-c__call', el).dataset.lines.replace('|', ' '),
      words: words, question: $('.cv-c__ask p', el).textContent.trim()
    };
    setupFit(head);
    s.calls = buildCall($('.cv-c__call', el));
    return s;
  });

  function playSection(s) {
    var head = $('.cv-c__head', s.el);
    if (!MOTION) { s.el.classList.add('is-open'); Ripple.live(head, true); return; }
    var k = 0;
    s.calls.forEach(function (c, i) { onBeat(k++, function () { c.classList.add('is-on'); Sound.stamp(12 + i * 2); }); });
    var pl = slamPlan(head, s.n, k);
    playPlan(pl, head);
    onBeat(pl.end, function () { s.el.classList.add('is-open'); Ripple.live(head, true); Sound.swell([5, 7, 9], 3); });
  }

  // Line-up: each row opens smoothly on hover / focus to show its call and tag.
  $$('.cv-lineup a').forEach(function (a) {
    var s = SECTS.filter(function (x) { return '#' + x.id === a.getAttribute('href'); })[0];
    if (!s) return;
    var num = a.querySelector('i').outerHTML;
    var text = a.textContent.replace(/^\d+/, '').trim();
    a.innerHTML = num + '<span class="cv-lineup__t">' + text + '</span><span class="cv-lineup__more"><span>' + s.call + ' <b>' + s.tag + '</b></span></span>';
  });

  // Preamble: slam the stand.
  var pre = $('.cv-pre');
  var now_ = $('.cv-pre__now', pre);
  now_.setAttribute('data-slam', '');
  if (!MOTION) now_.classList.add('is-on');
  once(pre, function () { if (MOTION) onBeat(0, function () { slamIn(now_, now_, 5); }); });

  // The question: words come in on 16ths, a note on the ones that carry it,
  // the last one left hanging. Three beats of nothing. Then the trade-off
  // slams in and the red wipes across it.
  var ask = $('.cv-pre__ask', pre), askMark = $('mark', ask);
  var ASK_NOTES = { protecting: 7, nurturing: 8, expanding: 9, ourselves: 10, capable: 8 };
  var askWords = [];
  (function () {
    var tn = ask.firstChild;
    if (!tn || tn.nodeType !== 3) return;
    var frag = document.createDocumentFragment();
    tn.textContent.split(/(\s+)/).forEach(function (w) {
      if (!w) return;
      if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
      var sp = document.createElement('span'); sp.className = 'cv-w'; sp.textContent = w;
      frag.appendChild(sp); askWords.push(sp);
    });
    ask.replaceChild(frag, tn);
  })();
  if (!MOTION) { ask.classList.add('is-in'); askMark.classList.add('is-on'); }
  once(ask, function () {
    if (!MOTION) return;
    ask.classList.add('is-in');
    var lead = Math.max(0, msToBeat(1));
    askWords.forEach(function (w, i) {
      setTimeout(function () {
        w.classList.add('is-on');
        var key = w.textContent.toLowerCase().replace(/[^a-z]/g, '');
        if (key in ASK_NOTES) Sound.note(ASK_NOTES[key], 0.55);
      }, lead + i * BEAT / 4);
    });
    var beatsIn = 1 + Math.ceil(askWords.length / 4);
    onBeat(beatsIn + 3, function () { askMark.classList.add('is-on'); Sound.slam(5); shake(ask); });
  });

  // The line-up wipes on, a row every eighth, and plays its own little tune.
  var lineup = $('.cv-lineup'), LINEUP_TUNE = [5, 7, 6, 8, 7, 9, 10];
  var rows = $$('li', lineup);
  if (!MOTION) lineup.classList.add('is-in');
  once(lineup, function () {
    if (!MOTION) return;
    lineup.classList.add('is-in');
    var lead = Math.max(0, msToBeat(0));
    rows.forEach(function (li, i) {
      setTimeout(function () { li.classList.add('is-on'); Sound.note(LINEUP_TUNE[i], 0.6); }, lead + i * BEAT / 2);
    });
  }, '0px 0px -20% 0px');

  // Hover and press: little single notes. Each kind of thing has its own
  // degree; rows of things (the seven, the line-up, tabs, posters) play up
  // the scale by position.
  function idx(el) { return Array.prototype.indexOf.call(el.parentNode.children, el); }
  var TAPS = [
    ['.cv-bar__seven a', function (el) { return 5 + idx(el); }],
    ['.cv-lineup li a', function (el) { return 5 + idx(el.parentNode); }],
    ['.cv-wall__grid button', function (el) { return 5 + idx(el); }],
    ['.cv-tab', function (el) { return 8 + idx(el) % 5; }],
    ['.cv-c__why summary', function () { return 9; }],
    ['.cv-c__tag', function () { return 11; }],
    ['.cv-pass', function () { return 9; }],
    ['.cv-btn--ghost', function () { return 7; }],
    ['.cv-btn', function () { return 8; }],
    ['.cv-wall__all', function () { return 10; }],
    ['.cv-enter', function () { return 7; }],
    ['.cv-intro__again', function () { return 6; }],
    ['.cv-bar__sound', function () { return 5; }],
    ['.cv-hold', function () { return 5; }]
  ];
  function tapFor(target) {
    if (!target || !target.closest) return null;
    for (var i = 0; i < TAPS.length; i++) { var el = target.closest(TAPS[i][0]); if (el) return { el: el, d: TAPS[i][1](el) }; }
    return null;
  }
  var fine = matchMedia('(hover: hover) and (pointer: fine)');
  document.addEventListener('pointerover', function (e) {
    if (!fine.matches) return;
    var t = tapFor(e.target);
    if (t && !(e.relatedTarget && t.el.contains(e.relatedTarget))) Sound.tap(t.d, 0.22);
  });
  document.addEventListener('pointerdown', function (e) {
    var t = tapFor(e.target);
    if (!t || t.el.classList.contains('cv-hold')) return;
    if (t.el.matches('.cv-c__why summary')) Sound.tap(t.el.parentNode.open ? 7 : 10, 0.6, true);
    else Sound.tap(t.d, 0.55, true);
  });

  // All seven + what's next.
  var allHead = $('.cv-all__head');
  setupFit(allHead, { maxVh: 0.4 });
  var fronts = $$('.cv-next__fronts li');
  fronts.forEach(function (li) { li.setAttribute('data-slam', ''); if (!MOTION) li.classList.add('is-on'); });
  once($('.cv-next'), function () { fronts.forEach(function (li, i) { onBeat(i, function () { li.classList.add('is-on'); Sound.stamp([7, 8, 9, 10][i]); }); }); });

  // ---------------------------------------------------------------- Boil
  var warps = $$('.cv-warp');
  var seen = new Set();
  if (MOTION && 'IntersectionObserver' in window) {
    var bio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); });
    });
    FITS.forEach(function (f) { bio.observe(f.el); });
    bio.observe(cut);
  }
  var lastBeat = -1, seed = 1;
  function frame() {
    var b = Math.floor((now() - T0) / BEAT);
    if (b !== lastBeat) {
      lastBeat = b;
      if (seen.size && document.visibilityState === 'visible') {
        seed = seed % 4 + 1;
        warps.forEach(function (w) { w.setAttribute('seed', seed); });
      }
    }
    requestAnimationFrame(frame);
  }
  if (MOTION) requestAnimationFrame(frame);

  // ---------------------------------------------------------------- Ripples
  // Sonic ripples. Each headline's letters are redrawn (same roughing, no ink
  // filter) into a small mask, turned into a distance field, and handed to one
  // shared WebGL2 context. A pulse goes out when a headline lands, then only on
  // some odd beats (the snare): a train of three rings that leaves the letters
  // and keeps travelling, loosening as it goes, until it has faded right out.
  // The DOM letters sit on top, so wherever the mask and the inked letters
  // disagree, a ring just tucks behind them. Reduced motion: one still frame.
  // No WebGL2: no ripples.
  var Ripple = (function () {
    var K = 0.5, LIFE = 6, CHANCE = 0.4, MAXP = 4;
    var DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    var T = [], vis = new Set(), gl = null, glc, U = {}, running = false;
    var VS = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    var FS = [
      '#version 300 es',
      'precision highp float;',
      'uniform sampler2D D;uniform vec2 S;uniform float H,dpr,beat,r0,reach,drift,life,fade;uniform vec3 col;',
      'uniform vec2 PU[' + MAXP + '];uniform int NP;',
      'out vec4 o;',
      'const float EO[3]=float[3](0.,.24,.5);const float EA[3]=float[3](1.,.55,.3);',
      'float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
      'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
      ' return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}',
      'vec2 wv(vec2 p,float s){return vec2(vn(p+s*7.13),vn(p+vec2(31.7,11.3)+s*3.31))*2.-1.;}',
      'void main(){',
      ' vec2 p=vec2(gl_FragCoord.x,H-gl_FragCoord.y)/dpr;',
      ' float a=0.;',
      ' for(int k=0;k<' + MAXP + ';k++){ if(k>=NP) break;',
      '  for(int j=0;j<3;j++){',
      '   float u=(PU[k].x-EO[j])/life; if(u<=0.||u>=1.) continue;',
      '   float r=r0+reach*(1.-pow(1.-u,1.7)),sd=PU[k].y+float(j)*.31,amp=3.+drift*u;',
      '   vec2 q=p+(wv(p/340.+vec2(beat*.02,0.),sd)+.3*wv(p/95.,sd+.5))*amp;',
      '   float d=texture(D,q/S).r,w=.75+.003*r;',
      '   float l=1.-smoothstep(w,w+1./dpr,abs(d-r));',
      '   float pt=smoothstep(.15,.7,vn(p/170.+vec2(sd*1.37,sd*.71)));',
      '   a=max(a,l*pow(1.-u,1.3)*smoothstep(0.,.03,u)*EA[j]*mix(.4,1.,pt));',
      '  }',
      ' }',
      ' a*=mix(.55,1.,step(.22,h21(floor(p*dpr)+vec2(floor(beat)*.37,0.))))*fade;',
      ' o=vec4(col*a,a);',
      '}'
    ].join('\n');

    function initGL() {
      if (gl !== null) return !!gl;
      gl = false;
      glc = document.createElement('canvas');
      var g = glc.getContext('webgl2', { premultipliedAlpha: true, antialias: false, alpha: true });
      if (!g) return false;
      function sh(type, src) {
        var o = g.createShader(type); g.shaderSource(o, src); g.compileShader(o);
        if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o));
        return o;
      }
      try {
        var pr = g.createProgram();
        g.attachShader(pr, sh(g.VERTEX_SHADER, VS)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS));
        g.linkProgram(pr);
        if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(pr));
        g.useProgram(pr);
        ['D', 'S', 'H', 'dpr', 'beat', 'r0', 'reach', 'drift', 'life', 'fade', 'col', 'PU', 'NP'].forEach(function (n) { U[n] = g.getUniformLocation(pr, n); });
        var buf = g.createBuffer();
        g.bindBuffer(g.ARRAY_BUFFER, buf);
        g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
        var loc = g.getAttribLocation(pr, 'p');
        g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
        g.uniform1i(U.D, 0);
        g.enable(g.SCISSOR_TEST);
      } catch (err) { if (window.console) console.warn('ripples off:', err.message); return false; }
      gl = g;
      return true;
    }

    // Felzenszwalb & Huttenlocher: exact squared Euclidean distance, two 1-D passes.
    function edt1(f, n, d, v, z) {
      var k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
      for (var q = 1; q < n; q++) {
        var s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
        while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
        k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
      }
      k = 0;
      for (var q2 = 0; q2 < n; q2++) { while (z[k + 1] < q2) k++; var dq = q2 - v[k]; d[q2] = dq * dq + f[v[k]]; }
    }
    function distance(alpha, w, h) {
      var g = new Float32Array(w * h), m = Math.max(w, h);
      var f = new Float32Array(m), d = new Float32Array(m), v = new Int32Array(m), z = new Float32Array(m + 1);
      for (var i = 0; i < w * h; i++) g[i] = alpha[i * 4 + 3] > 110 ? 0 : 1e20;
      for (var x = 0; x < w; x++) {
        for (var y = 0; y < h; y++) f[y] = g[y * w + x];
        edt1(f, h, d, v, z);
        for (y = 0; y < h; y++) g[y * w + x] = d[y];
      }
      for (y = 0; y < h; y++) {
        for (x = 0; x < w; x++) f[x] = g[y * w + x];
        edt1(f, w, d, v, z);
        for (x = 0; x < w; x++) g[y * w + x] = Math.min(Math.sqrt(d[x]) / K, 60000);
      }
      return g;
    }

    // Redraw the headline's letters exactly where the DOM put them (offset*
    // ignores transforms, so slams and shakes in flight don't matter).
    function drawLetters(x, t) {
      $$('.cv-line', t.el).forEach(function (line) {
        var inner = line.firstChild, g = inner._g;
        if (!g) return;
        var fs = parseFloat(line.style.fontSize) || 100;
        x.font = fs + 'px Knewave';
        var m = x.measureText('H'), a = m.fontBoundingBoxAscent || fs * 0.9, dsc = m.fontBoundingBoxDescent || fs * 0.25;
        var ix = t.ex + line.offsetLeft + inner.offsetLeft, iy = t.ey + line.offsetTop + inner.offsetTop, ih = inner.offsetHeight;
        x.save();
        x.translate(ix, iy + ih / 2);
        x.translate(g.x * fs, 0);
        x.rotate(g.r * Math.PI / 180);
        x.transform(1, 0, Math.tan(g.sk * Math.PI / 180), 1, 0, 0);
        x.translate(0, -ih / 2);
        var chars = $$('.cv-ch', inner), j = 0;
        g.chars.forEach(function (ch) {
          if (ch.c === ' ') return;
          var c = chars[j++];
          if (!c) return;
          var rel = c.offsetParent === inner, cx = c.offsetLeft - (rel ? 0 : inner.offsetLeft), cy = c.offsetTop - (rel ? 0 : inner.offsetTop), cw = c.offsetWidth, chh = c.offsetHeight;
          x.save();
          x.translate(cx + cw / 2, cy + chh * 0.6);
          x.translate(ch.x * fs, ch.y * fs);
          x.rotate(ch.r * Math.PI / 180);
          x.scale(ch.s, ch.s);
          x.fillText(ch.c.toUpperCase(), 0, chh / 2 + (a - dsc) / 2 - chh * 0.6);
          x.restore();
        });
        x.restore();
      });
    }

    function place(t) {
      var lines = $$('.cv-line', t.el);
      t.fs = lines.length ? parseFloat(lines[0].style.fontSize) || 100 : 100;
      t.r0 = t.fs * 0.03; t.reach = t.fs * 0.6; t.drift = t.fs * 0.32;
      var M = Math.round(t.r0 + t.reach + t.drift * 0.8);
      if (t.full) {
        t.x = 0; t.y = 0; t.w = t.host.clientWidth; t.h = t.host.clientHeight;
      } else {
        t.x = t.el.offsetLeft - M; t.y = t.el.offsetTop - M;
        t.w = t.el.offsetWidth + 2 * M; t.h = t.el.offsetHeight + 2 * M;
      }
      t.ex = t.el.offsetLeft - t.x; t.ey = t.el.offsetTop - t.y;
      var cv = t.cv;
      cv.style.left = t.x + 'px'; cv.style.top = t.y + 'px';
      cv.style.width = t.w + 'px'; cv.style.height = t.h + 'px';
      cv.width = Math.round(t.w * DPR); cv.height = Math.round(t.h * DPR);
      var c = getComputedStyle(t.el).color.match(/[\d.]+/g) || [255, 255, 255];
      t.col = [c[0] / 255, c[1] / 255, c[2] / 255];
    }
    function build(t) {
      if (!initGL()) return;
      place(t);
      var mw = Math.max(8, Math.ceil(t.w * K)), mh = Math.max(8, Math.ceil(t.h * K));
      var mc = document.createElement('canvas'); mc.width = mw; mc.height = mh;
      var x = mc.getContext('2d', { willReadFrequently: true });
      x.scale(K, K); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
      drawLetters(x, t);
      var dist = distance(x.getImageData(0, 0, mw, mh).data, mw, mh);
      if (!t.tex) t.tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, mw, mh, 0, gl.RED, gl.FLOAT, dist);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      t.dirty = false;
    }

    // Which pulses are in the air: every odd beat has a seeded CHANCE of one,
    // plus the one each headline sends out as it lands.
    var oddCache = {};
    function pulseOn(b) {
      if (b % 2 !== 1) return false;
      if (!(b in oddCache)) oddCache[b] = rng('ripple|' + b)() < CHANCE;
      return oddCache[b];
    }
    function pulses(t, beat) {
      var out = [], b = Math.floor(beat);
      for (var k = b; k > beat - LIFE - 1 && out.length < MAXP; k--) if (pulseOn(k) || k === t.landed) out.push(beat - k, k);
      return out;
    }
    function draw(t, beat, still) {
      if (t.dirty) build(t);
      if (!gl || !t.tex) return;
      var P = still || pulses(t, beat), W = t.cv.width, Hh = t.cv.height;
      if (!P.length) { if (!t.blank) { t.x2d.clearRect(0, 0, W, Hh); t.blank = true; } return; }
      t.blank = false;
      if (glc.width < W || glc.height < Hh) { glc.width = Math.max(glc.width, W); glc.height = Math.max(glc.height, Hh); }
      var y0 = glc.height - Hh;
      gl.viewport(0, y0, W, Hh); gl.scissor(0, y0, W, Hh);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.tex);
      gl.uniform2f(U.S, t.w, t.h); gl.uniform1f(U.H, glc.height); gl.uniform1f(U.dpr, DPR);
      gl.uniform1f(U.beat, beat); gl.uniform1f(U.r0, t.r0); gl.uniform1f(U.reach, t.reach); gl.uniform1f(U.drift, t.drift);
      gl.uniform1f(U.life, LIFE); gl.uniform1f(U.fade, t.fade); gl.uniform3f(U.col, t.col[0], t.col[1], t.col[2]);
      var arr = new Float32Array(MAXP * 2); arr.set(P.slice(0, MAXP * 2));
      gl.uniform2fv(U.PU, arr); gl.uniform1i(U.NP, P.length / 2);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      t.x2d.clearRect(0, 0, W, Hh);
      t.x2d.drawImage(glc, 0, 0, W, Hh, 0, 0, W, Hh);
    }

    function loop() {
      var b = (now() - T0) / BEAT, any = false;
      if (document.visibilityState === 'visible') vis.forEach(function (t) {
        if (!t.on && t.fade <= 0) return;
        t.fade = t.on ? 1 : Math.max(0, t.fade - 0.08);
        draw(t, b); any = true;
        if (!t.on && t.fade <= 0) { t.x2d.clearRect(0, 0, t.cv.width, t.cv.height); t.blank = true; }
      });
      if (any) requestAnimationFrame(loop);
      else running = false;
    }
    function kick() {
      if (!MOTION) { vis.forEach(function (t) { if (t.on) { t.fade = 1; draw(t, 0, [2.1, 3, 0.9, 7]); } }); return; }
      if (!running) { running = true; requestAnimationFrame(loop); }
    }

    var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
      es.forEach(function (e) { var t = e.target._rip; if (e.isIntersecting) vis.add(t); else vis.delete(t); });
      kick();
    }, { rootMargin: '120px 0px' }) : null;
    document.addEventListener('visibilitychange', kick);

    function find(el) { for (var i = 0; i < T.length; i++) if (T[i].el === el) return T[i]; return null; }
    return {
      add: function (el, host, o) {
        if (!el || !host || !window.WebGL2RenderingContext) return;
        var cv = document.createElement('canvas');
        cv.className = 'cv-rip'; cv.setAttribute('aria-hidden', 'true');
        host.insertBefore(cv, host.firstChild);
        var t = { el: el, host: host, cv: cv, x2d: cv.getContext('2d'), full: !!(o && o.full), dirty: true, on: false, fade: 0 };
        cv._rip = t;
        T.push(t);
        if (io) io.observe(cv); else vis.add(t);
      },
      live: function (el, v) {
        var t = find(el); if (!t) return;
        if (v && !t.on) t.landed = Math.floor((now() - T0) / BEAT);
        t.on = v; if (v && !MOTION) t.fade = 1; kick();
      },
      refit: function () { T.forEach(function (t) { t.dirty = true; if (t.cv.width) place(t); }); kick(); }
    };
  })();

  // ---------------------------------------------------------------- Tally
  var STORE = 'ff-cv-stood';
  // DEV: forget every stand on reload while we're building, so the hold can be retested. Remove before launch.
  try { localStorage.removeItem(STORE); } catch (e) {}
  function stoodSet() { try { return new Set(JSON.parse(localStorage.getItem(STORE) || '[]')); } catch (e) { return new Set(); } }
  function saveStood(set) { try { localStorage.setItem(STORE, JSON.stringify(Array.from(set))); } catch (e) {} }
  var counts = {};
  // Tally contract (any small serverless function will do):
  //   GET  {endpoint}            -> { "1": 1234, ..., "7": 99, "all": 321 }
  //   POST {endpoint} {"id":"3"} -> the same shape, updated
  var Tally = {
    live: !!CFG.tallyEndpoint,
    load: function () {
      if (!this.live) return Promise.resolve();
      return fetch(CFG.tallyEndpoint).then(function (r) { return r.json(); }).then(function (j) { counts = j || {}; }).catch(function () {});
    },
    add: function (ids) {
      if (!this.live) return Promise.resolve();
      return Promise.all(ids.map(function (id) {
        return fetch(CFG.tallyEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: id }) })
          .then(function (r) { return r.json(); }).then(function (j) { if (j) counts = j; }).catch(function () {});
      }));
    }
  };
  function countText(id, stood) {
    var n = counts[id];
    if (Tally.live && typeof n === 'number') {
      var f = n.toLocaleString('en-GB');
      return stood ? 'You and ' + (n - 1).toLocaleString('en-GB') + ' others stand by ' + (id === 'all' ? 'all seven' : 'this') + '.' : f + ' people stand by this. Join them.';
    }
    return stood ? 'On the record (on this device). Public count goes live at launch.' : '';
  }

  // ---------------------------------------------------------------- Stand
  var HOLDS = [];
  function face(label, small) { return '<span class="cv-hold__face"><span>' + label + '</span><small>' + small + '</small></span>'; }
  function setupHold(btn) {
    var id = btn.dataset.id, all = id === 'all', beats = all ? 8 : 4;
    var label = all ? 'Hold to stand by all seven' : 'Hold to stand by this';
    var small = 'Hold for<br>' + beats + ' beats';
    var sect = all ? null : SECTS[+id - 1];
    btn.innerHTML = face(label, small) + '<span class="cv-hold__fill" aria-hidden="true">' + face(label, small) + '</span>';
    btn.setAttribute('aria-label', (all ? 'Stand by all seven convictions' : 'Stand by: ' + sect.headText) + '. Press and hold for ' + beats + ' beats.');

    var wrap = document.createElement('div');
    wrap.className = 'cv-holdwrap';
    btn.parentNode.insertBefore(wrap, btn);
    wrap.appendChild(btn);
    var row = document.createElement('div');
    row.className = 'cv-stood';
    row.innerHTML = '<p class="cv-count"></p>';
    wrap.appendChild(row);
    var countEl = row.firstChild, pass = null;

    var holding = false, t0 = 0, raf = 0;
    function render() {
      var stood = stoodSet().has(id);
      btn.classList.toggle('is-stood', stood);
      if (stood) {
        btn.innerHTML = face(all ? 'You stand by all seven' : 'You stand by this', 'On the<br>record');
        btn.setAttribute('aria-label', all ? 'You stand by all seven convictions' : 'You stand by: ' + sect.headText);
        if (!pass) {
          pass = document.createElement('button');
          pass.type = 'button'; pass.className = 'cv-pass'; pass.textContent = 'Pass it on';
          pass.addEventListener('click', function () { passItOn(sect, pass); });
          row.appendChild(pass);
        }
      }
      countEl.textContent = countText(id, stood);
    }
    function loop() {
      if (!holding) return;
      var p = Math.min(1, (now() - t0) / (beats * BEAT));
      btn.style.setProperty('--p', p);
      if (p >= 1) { holding = false; btn.classList.remove('is-holding'); commit(); return; }
      raf = requestAnimationFrame(loop);
    }
    function start(e) {
      if (holding || stoodSet().has(id)) return;
      if (e && e.pointerId != null && btn.setPointerCapture) { try { btn.setPointerCapture(e.pointerId); } catch (x) {} }
      holding = true; t0 = now();
      btn.classList.add('is-holding');
      if (soundWanted && !Sound.on) { Sound.start(); renderSound(); }
      Sound.charge(beats * BEAT / 1000);
      raf = requestAnimationFrame(loop);
    }
    function stop() {
      if (!holding) return;
      holding = false; cancelAnimationFrame(raf);
      btn.classList.remove('is-holding');
      btn.style.setProperty('--p', 0);
      Sound.release();
      btn.classList.remove('is-nope'); void btn.offsetWidth; btn.classList.add('is-nope');
      say('Keep holding. It takes ' + beats + ' beats.');
    }
    function commit() {
      var set = stoodSet(), added = [];
      (all ? ['1', '2', '3', '4', '5', '6', '7', 'all'] : [id]).forEach(function (x) { if (!set.has(x)) { set.add(x); added.push(x); } });
      saveStood(set);
      Sound.stood();
      shake(btn.closest('section'));
      say(all ? 'You stand by all seven.' : 'You stand by: ' + sect.headText);
      HOLDS.forEach(function (h) { h.render(); });
      Tally.add(added).then(function () { HOLDS.forEach(function (h) { h.render(); }); });
    }
    btn.addEventListener('pointerdown', function (e) { if (e.button === 0) start(e); });
    btn.addEventListener('pointerup', stop);
    btn.addEventListener('pointercancel', stop);
    btn.addEventListener('lostpointercapture', stop);
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    btn.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); } });
    btn.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); stop(); } });
    btn.addEventListener('click', function (e) { e.preventDefault(); });
    var h = { render: render };
    HOLDS.push(h);
    render();
  }

  function shareUrl(sect) { return 'https://' + URL_BASE + (sect ? '#' + sect.id : ''); }
  function passItOn(sect, btn) {
    var text = sect ? 'I stand by this: “' + sect.headText + '” ' + sect.tag : 'I stand by all seven convictions for a more human future with AI.';
    var url = shareUrl(sect);
    if (navigator.share) { navigator.share({ title: 'Where we stand', text: text, url: url }).catch(function () {}); return; }
    copy(text + ' ' + url, btn, 'Copied. Go post it.');
  }
  function copy(str, btn, done) {
    var old = btn.textContent;
    var ok = function () { btn.textContent = done; setTimeout(function () { btn.textContent = old; }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(str).then(ok, function () {});
  }
  $$('.cv-c__tag').forEach(function (b) {
    b.setAttribute('aria-label', 'Copy link to ' + b.textContent);
    b.addEventListener('click', function () { copy(shareUrl(SECTS[+b.closest('.cv-c').dataset.n - 1]), b, 'Link copied'); });
  });

  // ---------------------------------------------------------------- Posters
  function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function rgb(hex) { var n = parseInt(hex.replace('#', ''), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  var RAND = new Float32Array(65536);
  for (var ri = 0; ri < RAND.length; ri++) RAND[ri] = Math.random();

  function boxBlur(src, dst, w, h, r, horiz) {
    var len = horiz ? w : h, lines = horiz ? h : w, inv = 1 / (2 * r + 1);
    for (var j = 0; j < lines; j++) {
      var base = horiz ? j * w : j, stride = horiz ? 1 : w, acc = 0, i;
      for (i = -r; i <= r; i++) acc += src[base + Math.min(len - 1, Math.max(0, i)) * stride];
      for (i = 0; i < len; i++) {
        dst[base + i * stride] = acc * inv;
        acc += src[base + Math.min(len - 1, i + r + 1) * stride] - src[base + Math.max(0, i - r) * stride];
      }
    }
  }
  // The spray treatment by hand, matching the SVG filters: warp, soften, grain-threshold.
  function fuzz(cv, ink, k) {
    var w = cv.width, h = cv.height, x = cv.getContext('2d');
    var img = x.getImageData(0, 0, w, h), d = img.data, n = w * h, i, px, py;
    var A = new Float32Array(n), B = new Float32Array(n), C = new Float32Array(n);
    for (i = 0; i < n; i++) A[i] = d[i * 4 + 3] / 255;
    function grid(cell, amp) {
      var gw = Math.ceil(w / cell) + 2, gh = Math.ceil(h / cell) + 2, gx = new Float32Array(gw * gh), gy = new Float32Array(gw * gh);
      for (var q = 0; q < gx.length; q++) { gx[q] = (Math.random() * 2 - 1) * amp; gy[q] = (Math.random() * 2 - 1) * amp; }
      return { c: cell, gw: gw, gx: gx, gy: gy };
    }
    var G0 = grid(Math.max(40, Math.round(460 * k)), 30 * k + 2);
    var G1 = grid(Math.max(10, Math.round(78 * k)), 10 * k + 0.8), G2 = grid(Math.max(4, Math.round(20 * k)), 2.6 * k + 0.4);
    function sample(G, X, Y, out) {
      var fx = X / G.c, fy = Y / G.c, ix = fx | 0, iy = fy | 0, tx = fx - ix, ty = fy - iy, o = iy * G.gw + ix;
      var a = G.gx, b = G.gy;
      out[0] += (a[o] * (1 - tx) + a[o + 1] * tx) * (1 - ty) + (a[o + G.gw] * (1 - tx) + a[o + G.gw + 1] * tx) * ty;
      out[1] += (b[o] * (1 - tx) + b[o + 1] * tx) * (1 - ty) + (b[o + G.gw] * (1 - tx) + b[o + G.gw + 1] * tx) * ty;
    }
    var off = [0, 0];
    for (py = 0; py < h; py++) for (px = 0; px < w; px++) {
      off[0] = 0; off[1] = 0; sample(G0, px, py, off); sample(G1, px, py, off); sample(G2, px, py, off);
      var sx = Math.min(w - 1, Math.max(0, Math.round(px + off[0]))), sy = Math.min(h - 1, Math.max(0, Math.round(py + off[1])));
      B[py * w + px] = A[sy * w + sx];
    }
    var r = Math.max(1, Math.round(4.2 * k));
    boxBlur(B, C, w, h, r, true); boxBlur(C, B, w, h, r, false);
    boxBlur(B, C, w, h, r, true); boxBlur(C, B, w, h, r, false);
    var gs = Math.max(1, Math.round(1.6 * k)), c = rgb(ink);
    for (py = 0; py < h; py++) for (px = 0; px < w; px++) {
      i = py * w + px;
      var g = RAND[(((px / gs) | 0) * 73856093 ^ ((py / gs) | 0) * 19349663) & 65535];
      var v = (B[i] + 0.7 * g - 0.5) * 4.2 - 1;
      v = v < 0 ? 0 : v > 1 ? 1 : v;
      d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = v * 255;
    }
    x.putImageData(img, 0, 0);
  }
  // Canvas twin of roughInto: same seeded lean, skew and letter jitter.
  function drawRough(x, text, i, x0, base, fs, asc) {
    var g = rough(text, i);
    x.save();
    x.translate(x0 + g.x * fs, base - asc / 2);
    x.rotate(g.r * Math.PI / 180);
    x.transform(1, 0, Math.tan(g.sk * Math.PI / 180), 1, 0, 0);
    x.translate(0, asc / 2);
    g.chars.forEach(function (ch, j) {
      if (ch.c === ' ') return;
      var px = x.measureText(text.slice(0, j)).width, w = x.measureText(ch.c).width;
      x.save();
      x.translate(px + ch.x * fs + w / 2, ch.y * fs - asc / 2);
      x.rotate(ch.r * Math.PI / 180);
      x.scale(ch.s, ch.s);
      x.fillText(ch.c, -w / 2, asc / 2);
      x.restore();
    });
    x.restore();
  }
  function font(x, weight, size, stretch, italic) {
    x.font = (italic ? 'italic ' : '') + weight + ' ' + size.toFixed(1) + 'px Archivo, sans-serif';
    if ('fontStretch' in x) x.fontStretch = stretch || 'normal';
  }
  function wrapWords(x, words, maxW) {
    var lines = [[]], lw = 0, sp = x.measureText(' ').width;
    words.forEach(function (wd) {
      var ww = x.measureText(wd.t).width;
      if (lw && lw + sp + ww > maxW) { lines.push([]); lw = 0; }
      lines[lines.length - 1].push({ t: wd.t, hi: wd.hi, w: ww });
      lw += (lw ? sp : 0) + ww;
    });
    return { lines: lines, sp: sp };
  }
  var logoImg = null;
  function logo() {
    if (logoImg) return logoImg;
    logoImg = new Promise(function (res) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = 'img/logo-wordmark.svg'; });
    return logoImg;
  }
  var fontsReady = Promise.all([
    document.fonts.load('100px Knewave'), document.fonts.load('800 40px Archivo'), document.fonts.load('italic 800 40px Archivo')
  ]).catch(function () {});

  function renderPoster(s, W) {
    return Promise.all([fontsReady, logo()]).then(function (res) {
      var im = res[1];
      var H = Math.round(W * Math.SQRT2), k = W / 2000, m = 120 * k, cw = W - 2 * m;
      var cv = mk(W, H), x = cv.getContext('2d');
      x.fillStyle = s.bg; x.fillRect(0, 0, W, H);
      x.textBaseline = 'alphabetic';

      // Masthead
      x.fillStyle = s.ink; font(x, 800, 30 * k, 'expanded');
      x.fillText('SEVEN CONVICTIONS FOR A MORE HUMAN FUTURE WITH AI', m, m + 22 * k);
      x.textAlign = 'right'; x.fillText(pad2(s.n) + ' / 07', W - m, m + 22 * k); x.textAlign = 'left';

      // The conviction, sprayed
      var lines = s.narrowLines.map(function (t) { return t.toUpperCase(); });
      var boxes = lines.map(function (t) { return inkBox(t); });
      var one = Math.min.apply(null, boxes.map(function (b) { return cw * 0.95 / b.w * 100; }));
      var sizes = boxes.map(function () { return one; });
      var gapK = 0.01;
      var total = 0;
      boxes.forEach(function (b, i) { total += (b.asc + b.desc) / 100 * sizes[i] + (i ? gapK * sizes[i] : 0); });
      var maxH = H * 0.5;
      if (total > maxH) { var f = maxH / total; sizes = sizes.map(function (v) { return v * f; }); total = maxH; }
      var lp = Math.round(100 * k);
      var layer = mk(W, Math.ceil(total + 2 * lp)), lx = layer.getContext('2d');
      lx.fillStyle = '#000';
      var y = lp;
      boxes.forEach(function (b, i) {
        var fs = sizes[i];
        if (i) y += gapK * fs;
        lx.font = fs.toFixed(1) + 'px Knewave';
        drawRough(lx, lines[i], i, m + b.l / 100 * fs, y + b.asc / 100 * fs, fs, b.asc / 100 * fs);
        y += (b.asc + b.desc) / 100 * fs;
      });
      fuzz(layer, s.ink, k);
      var top = m + 90 * k;
      x.drawImage(layer, 0, top - lp);
      y = top + total + 80 * k;

      // We believe…, trade-off taped
      var bs = 58 * k;
      font(x, 750, bs, 'semi-condensed');
      var wr = wrapWords(x, s.words, cw * 0.94), lh = bs * 1.22;
      wr.lines.forEach(function (ln) {
        var xx = m;
        ln.forEach(function (wd, j) {
          var next = ln[j + 1];
          if (wd.hi) {
            x.fillStyle = s.ink;
            x.fillRect(xx - 6 * k, y - bs * 0.86, wd.w + (next && next.hi ? wr.sp : 0) + 12 * k, bs * 1.12);
          }
          x.fillStyle = wd.hi ? s.bg : s.paper;
          x.fillText(wd.t, xx, y);
          xx += wd.w + wr.sp;
        });
        y += lh;
      });

      // Footer
      var fy = H - m;
      x.fillStyle = s.ink; font(x, 900, 54 * k, 'normal');
      x.fillText(s.tag, m, fy - 40 * k);
      font(x, 700, 26 * k, 'expanded');
      x.fillText(URL_BASE.toUpperCase(), m, fy);
      if (im) {
        var lw = 460 * k, lhh = lw * (69 / 467), t = mk(Math.ceil(lw), Math.ceil(lhh)), tx = t.getContext('2d');
        tx.drawImage(im, 0, 0, lw, lhh); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = s.ink; tx.fillRect(0, 0, lw, lhh);
        x.drawImage(t, W - m - lw, fy - lhh);
      }
      x.fillRect(m, fy - 130 * k, cw, 5 * k);

      // The question, bottom up from the footer rule
      var qs = 62 * k;
      font(x, 800, qs, 'condensed', true);
      var qw = wrapWords(x, ('“' + s.question + '”').split(' ').map(function (t) { return { t: t }; }), cw * 0.9);
      var qy = fy - 130 * k - 50 * k - (qw.lines.length - 1) * qs * 1.08;
      qw.lines.forEach(function (ln) { x.fillText(ln.map(function (w) { return w.t; }).join(' '), m, qy); qy += qs * 1.08; });
      var labelY = fy - 130 * k - 50 * k - (qw.lines.length - 1) * qs * 1.08 - qs - 34 * k;
      font(x, 900, 24 * k, 'expanded');
      var lbl = 'ASK IT OUT LOUD', lbw = x.measureText(lbl).width;
      x.lineWidth = 4 * k; x.strokeStyle = s.ink;
      x.beginPath();
      if (x.roundRect) x.roundRect(m, labelY - 30 * k, lbw + 40 * k, 44 * k, 22 * k); else x.rect(m, labelY - 30 * k, lbw + 40 * k, 44 * k);
      x.stroke();
      x.fillText(lbl, m + 20 * k, labelY);
      return cv;
    });
  }

  function slug(s) { return 'ff-conviction-' + pad2(s.n) + '-' + s.id + '.png'; }
  function takePoster(s) {
    say('Printing your poster: ' + s.headText);
    return new Promise(function (res) { setTimeout(res, 40); }).then(function () { return renderPoster(s, 2000); }).then(function (cv) {
      return new Promise(function (res) { cv.toBlob(res, 'image/png'); });
    }).then(function (blob) {
      var file = null;
      try { file = new File([blob], slug(s), { type: 'image/png' }); } catch (e) {}
      if (file && navigator.canShare && matchMedia('(hover: none)').matches && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], title: s.headText, text: s.headText + ' ' + s.tag + ' ' + shareUrl(s) }).catch(function () {});
      }
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = slug(s);
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    });
  }
  function thumb(s, W, into) {
    renderPoster(s, W).then(function (cv) { cv.setAttribute('aria-hidden', 'true'); into.insertBefore(cv, into.firstChild); });
  }

  // Tear-off notices
  $$('.cv-tear').forEach(function (box) {
    var s = SECTS[+box.dataset.id - 1];
    box.innerHTML = '<div class="cv-tear__sheet"><div class="cv-tear__img"></div><p>Free poster. Take one. Put it up.<small>Tear a tab to download a print-ready poster.</small></p></div><div class="cv-tear__tabs"></div>';
    var tabs = $('.cv-tear__tabs', box);
    for (var i = 0; i < 7; i++) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'cv-tab';
      b.textContent = s.tag + ' · ' + URL_BASE;
      b.setAttribute('aria-label', 'Tear off a tab: download the poster for ' + s.headText);
      b.addEventListener('click', function (e) {
        var t = e.currentTarget;
        t.classList.add('is-torn'); Sound.stamp(8 + (Array.prototype.indexOf.call(t.parentNode.children, t) % 5));
        setTimeout(function () { t.classList.add('is-gone'); }, MOTION ? 900 : 0);
        takePoster(s);
        if (!$$('.cv-tab:not(.is-torn)', tabs).length) setTimeout(function () {
          $$('.cv-tab', tabs).forEach(function (x) { x.classList.remove('is-torn', 'is-gone'); });
        }, 2400);
      });
      tabs.appendChild(b);
    }
    once(s.el, function () { thumb(s, 240, $('.cv-tear__img', box)); }, '600px 0px');
  });

  // The wall
  var wall = $('#cvWall');
  SECTS.forEach(function (s) {
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', 'Download poster ' + s.n + ': ' + s.headText);
    b.innerHTML = '<span>' + pad2(s.n) + ' ' + s.tag + ' ↓</span>';
    b.addEventListener('click', function () { takePoster(s); });
    wall.appendChild(b);
  });
  once(wall, function () { SECTS.forEach(function (s, i) { thumb(s, 560, wall.children[i]); }); }, '800px 0px');
  $('#cvWallAll').addEventListener('click', function () {
    SECTS.reduce(function (p, s) { return p.then(function () { return takePoster(s); }).then(function () { return new Promise(function (r) { setTimeout(r, 650); }); }); }, Promise.resolve());
  });

  // ---------------------------------------------------------------- Bar
  var dots = $$('.cv-bar__seven a');
  if ('IntersectionObserver' in window) {
    var nio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var i = +e.target.dataset.n - 1;
        if (e.isIntersecting) dots.forEach(function (d, j) { d.classList.toggle('is-on', i === j); });
        else if (dots[i].classList.contains('is-on')) dots[i].classList.remove('is-on');
      });
    }, { rootMargin: '-45% 0px -54% 0px' });
    SECTS.forEach(function (s) { nio.observe(s.el); });
  }

  if (/[?&]debug\b/.test(location.search)) {
    window.__cvPoster = function (n, W) { return renderPoster(SECTS[n - 1], W || 1000).then(function (cv) { return cv.toDataURL('image/png'); }); };
  }

  // ---------------------------------------------------------------- Go
  titleFit = { el: $('#cvTitle') };
  setupFit(titleFit.el, { maxVh: 1, fitH: function () {
    var cs = getComputedStyle(intro);
    return intro.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  } });
  titleFit = FITS[FITS.length - 1];
  Ripple.add(titleFit.el, intro, { full: true });
  SECTS.forEach(function (s) { Ripple.add($('.cv-c__head', s.el), s.el); });
  Ripple.add(allHead, $('.cv-all'));

  var rt = 0;
  addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(fitAll, 120); });

  var started = false;
  function start() {
    if (started) return; started = true;
    fitAll();
    lockBeat();
    if (gated() && window.scrollY > innerHeight * 0.5) html.classList.remove('cv-gated');
    if (gated()) {
      setInert(true); slamTitle();
      introTimers.push(onBeat(MOTION ? 2 : 0, function () { gate.classList.add('is-ready'); }));
    }
    else { $$('.cv-line', titleFit.el).forEach(function (l) { l.classList.add('is-on'); }); intro.classList.add('is-done'); Ripple.live(titleFit.el, true); }
    renderSound();
    SECTS.forEach(function (s) { once(s.el, function () { playSection(s); }); });
    once(allHead, function () {
      var ls = $$('.cv-line', allHead);
      if (!MOTION) { Ripple.live(allHead, true); return; }
      var pl = slamPlan(allHead, 'all', 0);
      playPlan(pl, allHead);
      onBeat(pl.end, function () { Ripple.live(allHead, true); });
    });
    Tally.load().then(function () { HOLDS.forEach(function (h) { h.render(); }); });
  }
  $$('.cv-hold').forEach(function (b) {
    if (b.dataset.id !== 'all') setupHold(b);
  });
  setupHold($('.cv-hold--all'));
  Promise.race([fontsReady, new Promise(function (r) { setTimeout(r, 2500); })]).then(start);
})();
