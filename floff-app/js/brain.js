/* Floff's brain: decides whether to say anything, and what.
 *
 * Pure logic, no DOM. The shell (js/shell.js) feeds it what Floff can sense
 * (idle time, the app in front, Claude Code moments) and asks it, every few
 * seconds, whether there's anything worth saying. It answers with at most one
 * line, or nothing. Most of the time: nothing.
 *
 * The rules come from FRAMEWORK.md:
 *  - Honesty (§6): a line may only fire from a moment that knows at least as
 *    much as the line claims (`knows`: none < cue < event).
 *  - Interruption ladder (§5): winks have a gentle ambient budget, nudges a
 *    few a day, offers (which invite an activity) only at natural breaks.
 *  - Snooze, a call in progress and an open card always mean silence; so do
 *    quiet apps, except for moments marked `quietOk`. Nothing queues up: a
 *    moment that can't be used soon is simply forgotten.
 *
 * Runs in the app and in Node (tools/test-brain.js checks the library and
 * simulates days of use). Content lives in content/library.js.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FloffBrain = api;
})(this, function () {
  'use strict';

  // ------------------------------------------------------------ settings
  // Tune the feel here. Times in minutes unless they say otherwise.

  var CHATTINESS = {
    //        least gap between   gap between ambient   nudges   offers   moment cooldowns
    //        unprompted lines    winks (random range)  per day  per day  multiplied by
    introverted: { minGap: 20,    ambient: [30, 45],    nudges: 3, offers: 2, cooldown: 1 },
    extroverted: { minGap: 8,     ambient: [12, 20],    nudges: 6, offers: 4, cooldown: 0.5 }
  };

  var SETTLE_IN_S = 90;        // say nothing unprompted for this long after launch (except "hello, new day")
  var GREET_CHANCE = 0.9;      // how often Floff says hello as it arrives (each launch)
  var HELLO_AFTER_S = 20;      // a new day while Floff is running: the hello waits this long
  var ACTIVE_IDLE_S = 60;      // idle less than this = you're at the computer
  var BREAK_IDLE_S = 300;      // idle this long = a break; the work stretch starts again
  var AWAY_IDLE_S = 600;       // idle this long = away; coming back is a moment
  var LONG_STRETCH = [50, 90]; // minutes of unbroken work that earn a remark (once each per stretch)
  var AI_APP_DWELL_S = 120;    // seconds in an AI app before Floff mentions it
  var QUICK_YES_MS = 1500;     // Claude permission approved this fast = a quick yes
  var SLOW_YES_MS = 4000;      // ...this slow resets the streak
  var QUICK_YES_STREAK = 6;    // this many quick yeses in a row is a moment
  var PROMPT_WAIT_MS = 12000;  // Claude still working this long after a prompt = "while you wait"
  var LONG_SESSION_MIN = 120;  // a Claude Code session this long is a moment
  var SESSION_END_MIN = 15;    // only sessions at least this long get a goodbye
  var DEFAULT_LINE_COOLDOWN = 240; // a line can't come back (unprompted) for this long
  var CANDIDATE_TTL = 2;       // a moment that can't be used within this long is forgotten
  var LUNCH = [12, 14];        // local hours
  var LATE_NIGHT = [22.5, 4];  // from 22:30 until 04:00
  var LATE_NIGHT_AFTER = 15;   // ...and only after this many minutes of work
  var CALL_MIN = 20;           // a call this long earns a remark when it ends
  var CALL_GONE_S = 30;        // the mic must be free this long before a call counts as over
  var COPY_LAND_S = 15;        // copied from an AI app: this long to land in a chat or document app

  var TIERS = { none: 0, cue: 1, event: 2 };

  // Every moment Floff can respond to.
  //   tier      the most a line from here may claim (FRAMEWORK §6)
  //   supplies  fill-ins a line may use, e.g. {files_changed}
  //   natural   a natural break, where offering an activity is fair (§5)
  //   user      the person asked (clicked, petted...), so no budget applies
  //   pool      borrow another moment's lines
  //   cooldown  minutes before this moment may speak again (× chattiness)
  //   chance    how often the moment speaks at all, so Floff isn't predictable
  //   ttl       minutes the moment stays usable (default CANDIDATE_TTL)
  //   quietOk   may speak while a quiet app (Keynote, Zoom...) is in front.
  //             Quiet apps are there for presenting and calls; these moments
  //             only happen when you're doing neither
  var MOMENTS = {
    ambient:             { tier: 'none' },
    menu_greeting:       { tier: 'none', user: true },
    just_say:            { tier: 'none', user: true, pool: 'ambient' },
    pet:                 { tier: 'none', user: true },
    hover:               { tier: 'none', user: true },
    already_here:        { tier: 'none', user: true },
    claude_connected:    { tier: 'none', user: true },
    snooze_start:        { tier: 'none', user: true },

    first_open_day:      { tier: 'cue', ttl: 15 },
    lunch:               { tier: 'cue', chance: 0.6 },
    late_night:          { tier: 'cue', ttl: 10 },
    long_session:        { tier: 'cue', supplies: ['minutes_active'], cooldown: 120, ttl: 10 },
    idle_return:         { tier: 'cue', supplies: ['idle_minutes'], natural: true, ttl: 3 },
    ai_app:              { tier: 'cue', supplies: ['app'], cooldown: 180, chance: 0.6 },
    claude_nearby:       { tier: 'cue', cooldown: 240, chance: 0.5 },
    call_end:            { tier: 'cue', supplies: ['call_minutes'], natural: true, cooldown: 45, ttl: 6, quietOk: true },
    ai_copy:             { tier: 'cue', supplies: ['app'], cooldown: 40, ttl: 1, quietOk: true },
    ai_copy_message:     { tier: 'cue', supplies: ['app'], cooldown: 40, ttl: 1, quietOk: true },
    ai_copy_doc:         { tier: 'cue', supplies: ['app'], cooldown: 40, ttl: 1, quietOk: true },

    claude_session_start: { tier: 'event', cooldown: 120, chance: 0.6 },
    claude_prompt:        { tier: 'event', natural: true, cooldown: 90, chance: 0.3, ttl: 1.5 },
    claude_turn_end:      { tier: 'event', supplies: ['files_changed', 'tools', 'turn_minutes'], natural: true, cooldown: 50, ttl: 3 },
    claude_quick_yes:     { tier: 'event', supplies: ['streak'], cooldown: 120 },
    claude_long_session:  { tier: 'event', supplies: ['hours_session'], cooldown: 120 },
    claude_session_end:   { tier: 'event', supplies: ['session_minutes'], natural: true, cooldown: 60, ttl: 5 },
    claude_commit:        { tier: 'event', supplies: ['commit_files'], natural: true, cooldown: 60, chance: 0.7, ttl: 3 },
    claude_push:          { tier: 'event', natural: true, cooldown: 90, ttl: 3 }
  };

  // Conditions a line can put on its moment's context.
  var CONDITIONS = {
    files_changed_gte:  function (c, v) { return (c.files_changed || 0) >= v; },
    files_changed_lte:  function (c, v) { return (c.files_changed || 0) <= v; },
    tools_gte:          function (c, v) { return (c.tools || 0) >= v; },
    turn_minutes_gte:   function (c, v) { return (c.turn_minutes || 0) >= v; },
    idle_minutes_gte:   function (c, v) { return (c.idle_minutes || 0) >= v; },
    minutes_active_gte: function (c, v) { return (c.minutes_active || 0) >= v; },
    streak_gte:         function (c, v) { return (c.streak || 0) >= v; },
    call_minutes_gte:   function (c, v) { return (c.call_minutes || 0) >= v; },
    commit_files_gte:   function (c, v) { return (c.commit_files || 0) >= v; },
    hour_gte:           function (c, v) { return c.hour >= v; },
    hour_lt:            function (c, v) { return c.hour < v; }
  };

  var MIN = 60000;

  function dayKey(t) {
    var d = new Date(t);
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function hourOf(t) {
    var d = new Date(t);
    return d.getHours() + d.getMinutes() / 60;
  }

  function memoryStore() {
    var m = {};
    return { get: function (k) { return m[k] === undefined ? null : m[k]; }, set: function (k, v) { m[k] = v; } };
  }

  function fill(text, ctx) {
    return text.replace(/\{(\w+)\}/g, function (all, key) {
      return ctx[key] === undefined ? all : String(ctx[key]);
    });
  }

  function create(opts) {
    opts = opts || {};
    var library = opts.library || [];
    var now = opts.now || function () { return Date.now(); };
    var random = opts.random || Math.random;
    var store = opts.storage || memoryStore();
    var STORE_KEY = 'floff.brain.v1';

    var startedAt = now();
    var state = { chattiness: 'extroverted', snoozeUntil: 0, connected: false, busy: false };
    var sense = { idle: 0, quiet: false, onCall: false, app: null, seen: false };

    // Rhythm: the current unbroken stretch of work, and being away.
    var stretchStart = startedAt;
    var stretchMarks = {};
    var awayStart = null;
    var aiSince = null;
    var aiMentioned = false;
    var call = null;          // { start, lastHeard } while a call app has the mic
    var callEnded = 0;
    var copied = null;        // { app, at }: something copied in an AI app

    // Claude Code: one record per (hashed) session.
    var sessions = {};
    var pendingPrompt = null;

    var candidates = [];
    var momentLast = {};
    var lastUnsolicitedAt = 0;
    var nextAmbientAt = startedAt + pickGap() * MIN;

    // The only thing remembered between launches: which lines were used
    // recently (so they don't repeat), today's nudge/offer counts, and which
    // once-a-day moments already happened. No history of you.
    var mem = load();

    function load() {
      var m = store.get(STORE_KEY) || {};
      m.used = m.used || {};
      m.shown = m.shown || {};
      m.day = m.day || '';
      m.nudges = m.nudges || 0;
      m.offers = m.offers || 0;
      m.once = m.once || {};
      return m;
    }
    function save() { store.set(STORE_KEY, mem); }

    function profile() { return CHATTINESS[state.chattiness] || CHATTINESS.extroverted; }
    function pickGap() {
      var g = (CHATTINESS[state && state.chattiness] || CHATTINESS.extroverted).ambient;
      return g[0] + random() * (g[1] - g[0]);
    }

    function rollDay(t) {
      var k = dayKey(t);
      if (mem.day !== k) {
        mem.day = k;
        mem.nudges = 0;
        mem.offers = 0;
        save();
      }
    }

    function snoozed(t) { return t < state.snoozeUntil * 1000; }

    // ------------------------------------------------------ choosing a line

    function eligible(line, ctx, unprompted, t) {
      for (var k in (line.conditions || {})) {
        var test = CONDITIONS[k];
        if (!test || !test(ctx, line.conditions[k])) return false;
      }
      if (unprompted) {
        var p = profile();
        if (line.format === 'nudge' && mem.nudges >= p.nudges) return false;
        if (line.format === 'offer' && mem.offers >= p.offers) return false;
        // A line shows itself at most once a day, unprompted, and then rests.
        var last = mem.shown[line.id] || 0;
        if (last && dayKey(last) === dayKey(t)) return false;
        var cd = line.cooldown_minutes != null ? line.cooldown_minutes : DEFAULT_LINE_COOLDOWN;
        if (t - last < cd * MIN) return false;
      }
      return true;
    }

    function pickLine(moment, ctx, unprompted) {
      var m = MOMENTS[moment];
      if (!m) return null;
      var poolName = m.pool || moment;
      var t = now();
      var c = Object.assign({ hour: hourOf(t) }, ctx || {});
      var pool = library.filter(function (l) { return l.moment === poolName && eligible(l, c, unprompted, t); });
      if (!pool.length) return null;
      // A shuffle bag: no repeats until the pool has been used up.
      var used = mem.used[poolName] || [];
      var fresh = pool.filter(function (l) { return used.indexOf(l.id) < 0; });
      if (!fresh.length) { used = []; fresh = pool; }
      var line = fresh[Math.floor(random() * fresh.length)];
      used.push(line.id);
      mem.used[poolName] = used;
      mem.shown[line.id] = t;
      save();
      return {
        id: line.id,
        moment: moment,
        text: fill(line.text, c),
        format: line.format,
        outcome: line.outcome,
        action: line.action || null,
        anim: line.anim || null
      };
    }

    // --------------------------------------------------------- candidates

    function enqueue(moment, ctx, force) {
      var m = MOMENTS[moment];
      if (!m) return;
      var t = now();
      if (!force) {
        var cd = (m.cooldown || 0) * profile().cooldown * MIN;
        if (momentLast[moment] && t - momentLast[moment] < cd) return;
        if (m.chance != null && random() > m.chance) return;
      }
      candidates = candidates.filter(function (c) { return c.moment !== moment; });
      candidates.push({ moment: moment, ctx: ctx || {}, at: t, until: t + (m.ttl || CANDIDATE_TTL) * MIN });
    }

    function active() { return !sense.seen || sense.idle < ACTIVE_IDLE_S; }

    function timeCandidates(t) {
      if (!active()) return;
      var h = hourOf(t);
      var day = dayKey(t);
      var uptime = (t - startedAt) / 1000;
      var worked = (t - stretchStart) / MIN;

      if (mem.once.hello !== day && uptime >= HELLO_AFTER_S) {
        mem.once.hello = day; save();
        enqueue('first_open_day');
      }
      if (h >= LUNCH[0] && h < LUNCH[1] && mem.once.lunch !== day && worked >= 20) {
        mem.once.lunch = day; save();
        enqueue('lunch');
      }
      var late = h >= LATE_NIGHT[0] || h < LATE_NIGHT[1];
      var night = dayKey(t - 6 * 60 * MIN); // 01:00 belongs to the evening before
      if (late && mem.once.night !== night && worked >= LATE_NIGHT_AFTER) {
        mem.once.night = night; save();
        enqueue('late_night');
      }
      LONG_STRETCH.forEach(function (mark) {
        if (worked >= mark && !stretchMarks[mark]) {
          stretchMarks[mark] = true;
          enqueue('long_session', { minutes_active: Math.round(worked) });
        }
      });
      if (t >= nextAmbientAt) {
        nextAmbientAt = t + pickGap() * MIN;
        enqueue('ambient');
      }
    }

    function claudeTimers(t) {
      if (pendingPrompt && t - pendingPrompt.at >= PROMPT_WAIT_MS) {
        var s = sessions[pendingPrompt.session];
        if (s && !s.stopped) enqueue('claude_prompt');
        pendingPrompt = null;
      }
    }

    function canSpeak(t) {
      return !snoozed(t) && !sense.onCall && !state.busy && t - lastUnsolicitedAt >= profile().minGap * MIN;
    }

    // ------------------------------------------------------------- public

    function tick() {
      var t = now();
      rollDay(t);
      candidates = candidates.filter(function (c) { return c.until > t; });
      timeCandidates(t);
      claudeTimers(t);
      if (!canSpeak(t)) return null;
      var settling = (t - startedAt) / 1000 < SETTLE_IN_S;
      var order = candidates.slice().sort(function (a, b) {
        var pa = TIERS[MOMENTS[a.moment].tier], pb = TIERS[MOMENTS[b.moment].tier];
        return pb - pa || b.at - a.at;
      });
      for (var i = 0; i < order.length; i++) {
        var c = order[i];
        if (settling && c.moment !== 'first_open_day') continue;
        if (sense.quiet && !MOMENTS[c.moment].quietOk) continue;
        candidates.splice(candidates.indexOf(c), 1);
        var pick = pickLine(c.moment, c.ctx, true);
        if (!pick) continue;
        lastUnsolicitedAt = t;
        momentLast[c.moment] = t;
        nextAmbientAt = Math.max(nextAmbientAt, t + pickGap() * MIN);
        if (pick.format === 'nudge') mem.nudges++;
        if (pick.format === 'offer') mem.offers++;
        save();
        return pick;
      }
      return null;
    }

    /** Launch: Floff says hello as it rises out of its den, most times it
     *  starts (not while snoozed, on a call or presenting). Saying it counts
     *  as today's hello, so the new-day hello in tick() only comes if Floff
     *  is still running when the next day starts. */
    function greet() {
      var t = now();
      rollDay(t);
      if (snoozed(t) || sense.onCall || sense.quiet) return null;
      // Skipped or said, this launch's hello is today's: no second try later.
      mem.once.hello = dayKey(t);
      save();
      if (random() > GREET_CHANCE) return null;
      var pick = pickLine('first_open_day', {}, false);
      if (!pick) return null;
      lastUnsolicitedAt = t;
      momentLast.first_open_day = t;
      nextAmbientAt = Math.max(nextAmbientAt, t + pickGap() * MIN);
      save();
      return pick;
    }

    /** The person asked for something (clicked, petted...). */
    function say(moment, ctx) {
      var t = now();
      rollDay(t);
      var pick = pickLine(moment, ctx, false);
      // Having just talked, there's no need for an ambient remark soon.
      nextAmbientAt = Math.max(nextAmbientAt, t + 10 * MIN);
      return pick;
    }

    /** For the preview panel and demos: any moment, now, no budgets. */
    function preview(moment, ctx) {
      var defaults = { minutes_active: 55, idle_minutes: 14, app: 'ChatGPT', files_changed: 12, tools: 20, turn_minutes: 6, streak: 7, hours_session: 2, session_minutes: 48, call_minutes: 52, commit_files: 6 };
      return pickLine(moment, Object.assign(defaults, ctx || {}), false);
    }

    function setState(s) {
      var before = state.chattiness;
      state = Object.assign({}, state, s);
      if (state.chattiness !== before) nextAmbientAt = now() + pickGap() * MIN;
    }

    function observeSenses(s) {
      var t = now();
      var idle = Math.max(0, s.idle || 0);
      sense.seen = true;
      sense.idle = idle;
      sense.quiet = !!s.quietApp;
      sense.app = s.app || null;

      // A call: a call app has the microphone. Floff stays silent throughout
      // (you may be sharing your screen), and speaks, maybe, once it's over.
      if (s.callApp) {
        if (!call) call = { start: t };
        call.lastHeard = t;
      } else if (call && t - call.lastHeard >= CALL_GONE_S * 1000) {
        var callMins = Math.round((call.lastHeard - call.start) / MIN);
        call = null;
        callEnded = t;
        if (callMins >= CALL_MIN) enqueue('call_end', { call_minutes: callMins });
      }
      sense.onCall = !!call;

      // Away and back. Sitting still on a call isn't being away, or a break.
      if (call) awayStart = null;
      else {
        if (idle >= AWAY_IDLE_S && awayStart == null) awayStart = Math.max(t - idle * 1000, callEnded);
        if (awayStart != null && idle < 10) {
          var mins = Math.round((t - awayStart) / MIN);
          awayStart = null;
          enqueue('idle_return', { idle_minutes: mins });
        }
        if (idle >= BREAK_IDLE_S && t - callEnded >= BREAK_IDLE_S * 1000) {
          stretchStart = t;
          stretchMarks = {};
        }
      }

      // Copied something in an AI app. Landing in a chat/email or document
      // app soon after gets a line about where it's going; otherwise, once
      // the moment has passed, a general one. One remark per copy at most.
      // Floff never knows what was copied.
      if (s.copiedFrom) copied = { app: s.copiedFrom, at: t };
      if (copied && s.writingTo && !s.aiApp) {
        enqueue(s.writingTo === 'message' ? 'ai_copy_message' : 'ai_copy_doc', { app: copied.app });
        copied = null;
      } else if (copied && t - copied.at >= COPY_LAND_S * 1000) {
        enqueue('ai_copy', { app: copied.app });
        copied = null;
      }
      // Lingering in an AI app.
      if (s.aiApp) {
        if (aiSince == null) { aiSince = t; aiMentioned = false; }
        if (!aiMentioned && t - aiSince >= AI_APP_DWELL_S * 1000 && idle < ACTIVE_IDLE_S) {
          aiMentioned = true;
          enqueue('ai_app', { app: s.app || 'that' });
        }
      } else {
        aiSince = null;
      }
      // Claude Code running in a terminal, but not connected.
      if (s.terminal && s.claudeRunning && !state.connected && idle < ACTIVE_IDLE_S) enqueue('claude_nearby');
    }

    function session(id) {
      var key = id || 'default';
      if (!sessions[key]) sessions[key] = { start: now(), files: {}, fileCount: 0, tools: 0, promptAt: null, stopped: true, quick: 0, perm: {}, longDone: false, sinceCommit: {} };
      return sessions[key];
    }

    /** A summary of a Claude Code moment, from the hook forwarder. */
    function observeClaude(e) {
      if (!e || !e.event) return;
      var t = now();
      var s = session(e.session);
      switch (e.event) {
        case 'SessionStart':
          if (e.source === 'startup') {
            s.start = t;
            enqueue('claude_session_start');
          }
          break;
        case 'UserPromptSubmit':
          s.promptAt = t;
          s.files = {};
          s.fileCount = 0;
          s.tools = 0;
          s.stopped = false;
          pendingPrompt = { session: e.session || 'default', at: t };
          break;
        case 'PermissionRequest':
          if (e.tool) s.perm[e.tool] = t;
          break;
        case 'PostToolUse':
          s.tools++;
          if (e.file && !s.files[e.file]) { s.files[e.file] = true; s.fileCount++; }
          if (e.file) s.sinceCommit[e.file] = true;
          if (e.git === 'commit') {
            enqueue('claude_commit', { commit_files: Object.keys(s.sinceCommit).length });
            s.sinceCommit = {};
          }
          if (e.git === 'push') enqueue('claude_push');
          if (e.tool && s.perm[e.tool]) {
            var gap = t - s.perm[e.tool];
            delete s.perm[e.tool];
            if (gap <= QUICK_YES_MS) s.quick++;
            else if (gap >= SLOW_YES_MS) s.quick = 0;
            if (s.quick >= QUICK_YES_STREAK) {
              enqueue('claude_quick_yes', { streak: s.quick });
              s.quick = 0;
            }
          }
          break;
        case 'Stop':
          s.stopped = true;
          if (pendingPrompt && pendingPrompt.session === (e.session || 'default')) pendingPrompt = null;
          var files = s.fileCount;
          // Turns with no file changes are usually just conversation: rarely worth a remark.
          if (files > 0 || random() < 0.25) {
            enqueue('claude_turn_end', {
              files_changed: files,
              tools: s.tools,
              turn_minutes: s.promptAt ? Math.round((t - s.promptAt) / MIN) : 0
            });
          }
          if (!s.longDone && t - s.start >= LONG_SESSION_MIN * MIN) {
            s.longDone = true;
            enqueue('claude_long_session', { hours_session: Math.floor((t - s.start) / (60 * MIN)) });
          }
          break;
        case 'SessionEnd':
          var mins = Math.round((t - s.start) / MIN);
          if (mins >= SESSION_END_MIN) enqueue('claude_session_end', { session_minutes: mins });
          delete sessions[e.session || 'default'];
          break;
      }
    }

    function debug() {
      return {
        state: state,
        sense: sense,
        onCallMinutes: call ? Math.round((now() - call.start) / MIN) : null,
        minutesWorked: Math.round((now() - stretchStart) / MIN),
        nextAmbientIn: Math.round((nextAmbientAt - now()) / 1000),
        candidates: candidates.map(function (c) { return c.moment; }),
        today: { nudges: mem.nudges, offers: mem.offers }
      };
    }

    return {
      tick: tick,
      greet: greet,
      say: say,
      preview: preview,
      setState: setState,
      observeSenses: observeSenses,
      observeClaude: observeClaude,
      enqueue: enqueue,
      debug: debug
    };
  }

  return { create: create, MOMENTS: MOMENTS, CHATTINESS: CHATTINESS, CONDITIONS: CONDITIONS, TIERS: TIERS, dayKey: dayKey };
});
