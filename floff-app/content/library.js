/* Floff's quip library.
 *
 * Every line follows the content grammar in FRAMEWORK.md §7:
 *   outcome    agency · judgement · capability · imagination · connection ·
 *              wellbeing · responsibility · null (pure delight)
 *   intention  notice · question · choose · imagine · connect · rest · practise · delight
 *   format     wink (no demand) · nudge (a moment's thought) · offer (invites an activity)
 *   moment     when it may fire (see MOMENTS in js/brain.js)
 *   knows      the most the line claims to know: none · cue · event (§6).
 *              A line can only fire from a moment that knows at least that much.
 *   tone       whimsical · thoughtful · cheeky · practical · serious
 *   intensity  low · medium · high
 * Optional: conditions, action (the activity an offer opens: a tool id from
 *           content/activities.js), anim, cooldown_minutes.
 *
 * Activity release lines don't live here: each tool has its own pool
 * (`endings` in content/activities.js).
 *
 * Fill-ins like {files_changed} come from the moment (its `supplies` list).
 * `npm test` checks all of this, so edit freely and run it.
 *
 * Editorial v2: character lines may be wry; task instructions stay plain.
 * Golden rule: poke fun at technology and systems, never at people.
 */
(function (root) {
  'use strict';

  var LINES = [];

  // Lines in a block share their moment, knows tier and any other defaults.
  function block(defaults, lines) {
    lines.forEach(function (l) {
      var rec = {};
      for (var k in defaults) rec[k] = defaults[k];
      for (var j in l) rec[j] = l[j];
      if (!rec.intensity) rec.intensity = rec.format === 'wink' ? 'low' : 'medium';
      LINES.push(rec);
    });
  }

  /* ================================================================
     A. AMBIENT: Floff thinking out loud. Knows nothing about you.
     ================================================================ */

  // --- 01 Agency & Authorship -------------------------------------
  block({ moment: 'ambient', knows: 'none', outcome: 'agency', format: 'wink' }, [
    { id: 'agency_w01', intention: 'choose', tone: 'cheeky', text: 'Autocomplete is not a life philosophy.' },
    { id: 'agency_w04', intention: 'notice', tone: 'cheeky', text: "A default is a decision someone made before you arrived." }
  ]);

  // --- 02 Judgement & Discernment ---------------------------------
  block({ moment: 'ambient', knows: 'none', outcome: 'judgement', format: 'wink' }, [
    { id: 'judge_w02', intention: 'question', tone: 'cheeky', text: 'Confidence is a tone of voice, not a source.' },
    { id: 'judge_w05', intention: 'notice', tone: 'cheeky', text: 'Bullet points: excellent at looking finished.' },
    { id: 'judge_w06', intention: 'notice', tone: 'cheeky', text: 'Nothing lends uncertainty quite so much authority as a slide title.' }
  ]);
  block({ moment: 'ambient', knows: 'none', outcome: 'judgement', format: 'nudge' }, [
    { id: 'judge_n01', intention: 'question', tone: 'thoughtful', text: "The assumption is doing a great deal of work for something nobody has met." }
  ]);

  // --- 03 Capability & Growth -------------------------------------
  block({ moment: 'ambient', knows: 'none', outcome: 'capability', format: 'wink' }, [
    { id: 'grow_w04', intention: 'practise', tone: 'thoughtful', text: "Getting stuck is not the same as getting nowhere." }
  ]);
  block({ moment: 'ambient', knows: 'none', outcome: 'capability', format: 'nudge' }, [
    { id: 'grow_n01', intention: 'practise', tone: 'thoughtful', text: "An explanation is not quite the same thing as understanding it.", action: null }
  ]);

  // --- 04 Imagination & Possibility -------------------------------
  block({ moment: 'ambient', knows: 'none', outcome: 'imagination', format: 'wink' }, [
    { id: 'imag_w02', intention: 'imagine', tone: 'whimsical', text: "Imagination has escaped its designated department." },
    { id: 'imag_w07', intention: 'imagine', tone: 'whimsical', text: "Daydreaming: an idea before it has to wear shoes." },
    { id: 'imag_w10', intention: 'imagine', tone: 'thoughtful', text: "The void deck did not grow there. Someone had to imagine it." }
  ]);
  block({ moment: 'ambient', knows: 'none', outcome: 'imagination', format: 'nudge' }, [
    { id: 'imag_n01', intention: 'imagine', tone: 'thoughtful', text: "Are you solving the problem, or the part that fits neatly in a form?" }
  ]);

  // --- 05 Connection & Care ---------------------------------------
  block({ moment: 'ambient', knows: 'none', outcome: 'connection', format: 'wink' }, [
    { id: 'care_w01', intention: 'connect', tone: 'cheeky', text: 'A stakeholder is just a human in a spreadsheet costume.' },
    { id: 'care_w04', intention: 'connect', tone: 'thoughtful', text: "Behind every case number, somebody is having a day." },
    { id: 'care_w10', intention: 'connect', tone: 'thoughtful', text: 'There is a person at the far end of this workflow. They have a Tuesday to get through.' }
  ]);
  block({ moment: 'ambient', knows: 'none', outcome: 'connection', format: 'nudge' }, [
    { id: 'care_n01', intention: 'connect', tone: 'thoughtful', text: "A person can disappear surprisingly quickly into a well-made chart." }
  ]);

  // --- 06 Attention & Wellbeing -----------------------------------
  block({ moment: 'ambient', knows: 'none', outcome: 'wellbeing', format: 'wink' }, [
    { id: 'well_w01', intention: 'rest', tone: 'cheeky', text: 'Your eyeballs would like to speak to management.' },
    { id: 'well_w02', intention: 'rest', tone: 'whimsical', text: 'Somewhere, a tree is doing absolutely nothing productive.' },
    { id: 'well_w03', format: 'nudge', intention: 'rest', tone: 'whimsical', text: "Your shoulders have been rather ambitious. They may come down now." }
  ]);
  block({ moment: 'ambient', knows: 'none', outcome: 'wellbeing', format: 'nudge' }, [
    { id: 'well_n01', intention: 'rest', tone: 'thoughtful', text: "The world outside this screen remains scandalously three-dimensional." }
  ]);

  // --- 07 Responsibility & Purpose --------------------------------
  block({ moment: 'ambient', knows: 'none', outcome: 'responsibility', format: 'wink' }, [
    { id: 'resp_w01', intention: 'question', tone: 'whimsical', text: 'The future called. It would like to be consulted.' },
    { id: 'resp_w02', intention: 'question', tone: 'thoughtful', text: "The quickest way through a conversation is rarely the point of it." },
    { id: 'resp_w04', intention: 'question', tone: 'thoughtful', text: "Measure what matters. Then ask who chose the measure." },
    { id: 'resp_w05', intention: 'question', tone: 'cheeky', text: "A stopwatch is a poor judge of whether something was worth doing." },
    { id: 'resp_w06', intention: 'question', tone: 'thoughtful', text: "Faster for whom?" },
    { id: 'resp_w07', intention: 'question', tone: 'thoughtful', text: 'An excellent process, from this side of the counter.' }
  ]);
  block({ moment: 'ambient', knows: 'none', outcome: 'responsibility', format: 'nudge' }, [
    { id: 'resp_n01', intention: 'question', tone: 'thoughtful', text: "Someone, somewhere, will have to live with this excellent idea." }
  ]);

  // --- Added 2026-10-31 (chosen by the user from drafts; for editorial
  // review). More headroom so an Extroverted day doesn't run out of lines.
  block({ moment: 'ambient', knows: 'none', format: 'wink' }, [
    { id: 'agency_w20', outcome: 'agency', intention: 'question', tone: 'thoughtful', text: 'Did we build the For You Page, or is it building us?' },
    { id: 'grow_w20', outcome: 'capability', intention: 'practise', tone: 'thoughtful', text: 'The hard part is usually where the learning lives.' },
    { id: 'imag_w20', outcome: 'imagination', intention: 'imagine', tone: 'whimsical', text: 'First drafts are allowed to be strange.' },
    { id: 'well_w20', outcome: 'wellbeing', intention: 'rest', tone: 'whimsical', text: 'A walk to the pantry counts as a very small holiday.' },
    { id: 'well_w21', outcome: 'wellbeing', intention: 'rest', tone: 'cheeky', text: "Your shoulders have filed a quiet complaint. I said I'd pass it on." },
    { id: 'well_w22', outcome: 'wellbeing', intention: 'rest', tone: 'whimsical', text: 'Blinking remains free, and is highly rated by eyes everywhere.' }
  ]);
  block({ moment: 'ambient', knows: 'none', format: 'nudge' }, [
    { id: 'grow_n20', outcome: 'capability', intention: 'question', tone: 'thoughtful', text: "What can you do today that you couldn't do a year ago?" },
    { id: 'agency_n20', outcome: 'agency', intention: 'choose', tone: 'thoughtful', text: "Which part of what you're working on did you actually decide?" },
    { id: 'judge_n20', outcome: 'judgement', intention: 'question', tone: 'thoughtful', text: "What would change your mind about what you're doing?" },
    { id: 'grow_n21', outcome: 'capability', intention: 'practise', tone: 'thoughtful', text: 'Have you learned something new this week?' },
    { id: 'imag_n20', outcome: 'imagination', intention: 'imagine', tone: 'thoughtful', text: "Is there an idea you've dismissed too quickly?" },
    { id: 'care_n20', outcome: 'connection', intention: 'connect', tone: 'thoughtful', text: 'Have you asked a human about your work, lately?' },
    { id: 'well_n20', outcome: 'wellbeing', intention: 'rest', tone: 'whimsical', text: 'Psst, time for a break?' }
  ]);
  block({ moment: 'ambient', knows: 'none', format: 'wink', tone: 'thoughtful' }, [
    { id: 'care_w20', outcome: 'connection', intention: 'connect', text: 'Clarity is a kindness.' },
    { id: 'agency_w21', outcome: 'agency', intention: 'notice', text: 'The best tools leave room for you.' }
  ]);

  // Tips and jargon busters were retired in editorial v2: unprompted
  // definitions read as a lecture. A help the person asks for could carry
  // them later. Don't bring them back as ambient lines.

  // --- Pure delight (no outcome) ----------------------------------
  block({ moment: 'ambient', knows: 'none', outcome: null, intention: 'delight', format: 'wink', tone: 'whimsical' }, [
    { id: 'joy_02', text: 'I have no deadlines. This is my greatest achievement.' },
    { id: 'joy_03', text: 'Please appreciate this very small dance.', anim: 'dance' },
    { id: 'joy_10', text: 'No thoughts. Just seaweed.' },
    { id: 'joy_11', text: 'I have briefly mistaken a paperclip for a question mark.' }
  ]);

  /* ================================================================
     B. CUES: things Floff can honestly notice without any permission
        (time, how long you've been at it, being away, the app in front).
     ================================================================ */

  block({ moment: 'first_open_day', knows: 'cue', format: 'wink', tone: 'whimsical' }, [
    { id: 'hello_01', outcome: null, intention: 'delight', conditions: { hour_lt: 12 }, text: "Morning. The day has yet to form an opinion of you." },
    { id: 'hello_03', outcome: 'wellbeing', intention: 'rest', conditions: { hour_gte: 18 }, text: "Evening. I shall use my indoor voice." },
    // For editorial review: v2's own rewrite of hello_02, brought back so a
    // launch after midday has a hello too (Floff now greets on launch).
    { id: 'hello_02', outcome: null, intention: 'delight', conditions: { hour_gte: 12, hour_lt: 18 }, text: "Afternoon. I have been minding the corner." }
  ]);

  block({ moment: 'lunch', knows: 'cue', outcome: 'wellbeing', intention: 'rest', format: 'wink', tone: 'whimsical' }, [
    { id: 'lunch_03', text: "Makan time? The screen will keep." }
  ]);

  block({ moment: 'late_night', knows: 'cue', outcome: 'wellbeing', intention: 'rest', format: 'wink' }, [
    { id: 'night_03', tone: 'cheeky', text: "Late-night ideas can be magnificent. Let morning-you have a vote." }
  ]);

  // An unbroken stretch at the computer (no break of 5+ minutes).
  block({ moment: 'long_session', knows: 'cue', outcome: 'wellbeing', intention: 'rest' }, [
    { id: 'stretch_01', format: 'wink', tone: 'cheeky', text: "Your eyes have seen enough little lights. There are larger things." },
    { id: 'stretch_03', format: 'nudge', tone: 'whimsical', conditions: { minutes_active_gte: 85 }, text: "The work will survive a glass of water." }
  ]);

  // Back after 10+ minutes away. A natural break, so offers are fair.
  block({ moment: 'idle_return', knows: 'cue' }, [
    { id: 'back_05', outcome: 'wellbeing', intention: 'rest', format: 'wink', tone: 'thoughtful', conditions: { idle_minutes_gte: 45 }, text: "Welcome back. You need not arrive at full speed." }
  ]);

  // An AI app has been in front for a couple of minutes. Floff knows the
  // app's name, not what you're doing in it.
  block({ moment: 'ai_app', knows: 'cue' }, [
    { id: 'aiapp_02', outcome: 'capability', intention: 'practise', format: 'nudge', tone: 'whimsical', text: "Before asking {app}, make a guess of your own. The comparison is the interesting part." }
  ]);

  // A `claude` process is running and a terminal is in front, but Claude
  // Code isn't connected. Floff knows Claude is around, nothing more.
  block({ moment: 'claude_nearby', knows: 'cue', format: 'wink' }, [
    { id: 'nearby_02', outcome: 'agency', intention: 'choose', tone: 'thoughtful', text: "Claude can write the code. Taste is harder to outsource." }
  ]);

  // A call of 20+ minutes just ended (a call app let go of the microphone).
  // Floff knows a call happened and how long; not who, or what was said.
  // A natural break, so an offer is fair.
  block({ moment: 'call_end', knows: 'cue' }, [
    { id: 'call_01', outcome: 'wellbeing', intention: 'rest', format: 'wink', tone: 'whimsical', text: 'Call over. You may now make any face you like.' },
    { id: 'call_03', outcome: 'agency', intention: 'choose', format: 'nudge', tone: 'practical', text: "The call has ended. Did anything get decided?" },
    { id: 'call_05', outcome: 'wellbeing', intention: 'rest', format: 'offer', tone: 'thoughtful', action: 'reset.notice', text: "Call finished. Care for a minute away from the screen?" }
  ]);

  // Something was copied while an AI app was in front. Floff knows the AI
  // app's name, never what was copied, how much, or whether it was pasted.
  // If you land in a chat/email or document app within a few seconds, that
  // destination's lines are used; otherwise these.
  block({ moment: 'ai_copy', knows: 'cue' }, [
    { id: 'copy_10', outcome: 'agency', intention: 'choose', format: 'wink', tone: 'thoughtful', text: "Taking an AI answer? You're still the author." },
    { id: 'copy_06', outcome: 'judgement', intention: 'question', format: 'wink', tone: 'cheeky', text: 'Copy, paste, read, profit. Remember step three.' },
    { id: 'copy_01', outcome: 'judgement', intention: 'question', format: 'wink', tone: 'thoughtful', text: 'Something fresh from {app}? Read it once in your own voice first.' },
    { id: 'copy_09', outcome: 'agency', intention: 'choose', format: 'wink', tone: 'thoughtful', text: "You're the author." }
  ]);
  // ...then straight into a chat or email app (Slack, Teams, Mail, Outlook...).
  block({ moment: 'ai_copy_message', knows: 'cue' }, [
    { id: 'copy_07', outcome: 'connection', intention: 'connect', format: 'wink', tone: 'thoughtful', text: 'Whoever reads it next is a person. Worth a quick read as them?' },
    { id: 'copy_08', outcome: 'connection', intention: 'connect', format: 'nudge', tone: 'practical', text: 'Pasting machine text to a human? Give it a read.' }
  ]);
  // ...then straight into a document app (Word, PowerPoint, Pages, Notion...).
  block({ moment: 'ai_copy_doc', knows: 'cue' }, [
    { id: 'copy_02', outcome: 'agency', intention: 'choose', format: 'wink', tone: 'cheeky', text: 'Carrying something over from {app}? Your name goes on it, so you get the final edit.' },
    { id: 'copy_04', outcome: 'judgement', intention: 'question', format: 'nudge', tone: 'practical', text: "From {app} to here. Anything in it you haven't checked yourself?" }
  ]);

  /* ================================================================
     C. EVENTS: only when Claude Code is connected. Floff knows the kind
        of moment and a few counts. Never what was said or written.
     ================================================================ */

  block({ moment: 'claude_session_start', knows: 'event' }, [
    { id: 'cstart_02', outcome: 'judgement', intention: 'question', format: 'nudge', tone: 'thoughtful', text: "Before the code begins: what is the one thing it must get right?" }
  ]);

  // Claude has been working for a while since your prompt: you're waiting.
  block({ moment: 'claude_prompt', knows: 'event' }, [
    { id: 'cwait_01', outcome: 'capability', intention: 'practise', format: 'nudge', tone: 'whimsical', text: "There is time to form a theory of your own while Claude works." },
    { id: 'cwait_03', outcome: 'wellbeing', intention: 'rest', format: 'wink', tone: 'whimsical', text: "You can look out of the window. The machine will not mind." }
  ]);

  // Claude finished a turn.
  block({ moment: 'claude_turn_end', knows: 'event' }, [
    { id: 'cturn_01', outcome: 'judgement', intention: 'question', format: 'nudge', tone: 'thoughtful', conditions: { files_changed_gte: 10 }, text: "{files_changed} files changed. The diff is worth a look before calling it done." },
    { id: 'cturn_02', outcome: 'judgement', intention: 'question', format: 'nudge', tone: 'thoughtful', conditions: { files_changed_gte: 3 }, text: "{files_changed} files changed. Which one would you least want to be wrong?" },
    { id: 'cturn_07', outcome: 'capability', intention: 'practise', format: 'offer', tone: 'thoughtful', action: 'think.explain_back', conditions: { tools_gte: 15 }, text: "{tools} tool calls. Can you explain the result without reading the transcript?" }
  ]);

  // Several permission requests approved very quickly in a row.
  block({ moment: 'claude_quick_yes', knows: 'event', outcome: 'agency', intention: 'choose' }, [
    { id: 'cyes_01', format: 'nudge', tone: 'cheeky', text: "A run of {streak} quick approvals. Is the next one worth reading slowly?" }
  ]);

  block({ moment: 'claude_long_session', knows: 'event' }, [
    { id: 'clong_02', outcome: 'wellbeing', intention: 'rest', format: 'wink', tone: 'cheeky', text: "A long session. Your chair may be overly fond of you." }
  ]);

  // A session of 15+ minutes ended. A natural break.
  block({ moment: 'claude_session_end', knows: 'event' }, [
    { id: 'cend_01', outcome: 'capability', intention: 'practise', format: 'offer', tone: 'thoughtful', action: 'think.explain_back', text: "Session ended. Could you say what changed in one sentence?" }
  ]);

  // Claude ran a `git commit`. {commit_files} is how many distinct files
  // Claude edited since the last commit in this session (not the commit's
  // own size: Floff can't see that). A natural break.
  block({ moment: 'claude_commit', knows: 'event' }, [
    { id: 'commit_01', outcome: 'capability', intention: 'practise', format: 'nudge', tone: 'thoughtful', text: "A commit. Could you tell someone what changed and why?" },
    { id: 'commit_04', outcome: null, intention: 'delight', format: 'wink', tone: 'whimsical', text: "A commit. A small ceremony. A very small trumpet.", anim: 'dance' },
    { id: 'commit_06', outcome: 'connection', intention: 'connect', format: 'wink', tone: 'thoughtful', text: "Future-you will meet that commit message. Be kind." }
  ]);

  // Claude ran a `git push`. Intentionally empty (editorial v2): a push
  // isn't a deployment, and the commit has usually had its moment.
  block({ moment: 'claude_push', knows: 'event' }, []);

  /* ================================================================
     D. ASKED FOR: the person clicked, petted or finished something.
     ================================================================ */

  // The launcher's heading (brief v0.2 §B: one warm, fixed question), with
  // a hello that changes from one opening to the next.
  block({ moment: 'menu_greeting', knows: 'none', outcome: null, intention: 'delight', format: 'wink', tone: 'whimsical' }, [
    { id: 'menu_07', text: 'Hello :3 How can I help you be more human today?' },
    { id: 'menu_08', text: 'Hey! How can I help you be more human today?' },
    { id: 'menu_09', text: 'Hello! How can I help you be more human today?' },
    { id: 'menu_10', text: 'Hey :) How can I help you be more human today?' },
    { id: 'menu_11', text: 'Hi, you. How can I help you be more human today?' }
  ]);

  // Hovering: the cursor resting on Floff (not petting it). Human-First
  // Hover Library v2, word for word; the numbers are its own.
  // A. Little truths & observations
  block({ moment: 'hover', knows: 'none', format: 'wink', intention: 'notice' }, [
    { id: 'hover_01', outcome: 'judgement', tone: 'cheeky', text: 'Confidence is a tone of voice, not a source.' },
    { id: 'hover_02', outcome: 'agency', tone: 'cheeky', text: 'A default is a decision someone made before you arrived.' },
    { id: 'hover_03', outcome: 'judgement', tone: 'cheeky', text: 'Nothing lends uncertainty quite so much authority as a slide title.' },
    { id: 'hover_04', outcome: 'judgement', tone: 'cheeky', text: 'The answer arrived promptly. Its evidence may take longer.' },
    { id: 'hover_05', outcome: 'judgement', tone: 'thoughtful', text: 'A summary is what survived. Not necessarily what mattered.' },
    { id: 'hover_06', outcome: 'capability', tone: 'thoughtful', text: 'Getting stuck is not the same as getting nowhere.' },
    { id: 'hover_07', outcome: 'connection', tone: 'thoughtful', text: 'Behind every case number, someone is having a day.' },
    { id: 'hover_08', outcome: 'connection', tone: 'cheeky', text: 'A person can disappear surprisingly quickly into a well-made chart.' },
    { id: 'hover_09', outcome: 'responsibility', tone: 'thoughtful', text: 'The quickest way through a conversation is rarely the point of it.' },
    { id: 'hover_10', outcome: 'responsibility', tone: 'cheeky', text: 'A stopwatch is a poor judge of whether something was worth doing.' },
    { id: 'hover_11', outcome: 'agency', tone: 'thoughtful', text: 'Disagreement is allowed.' },
    { id: 'hover_12', outcome: 'responsibility', tone: 'thoughtful', text: 'Someone, somewhere, will have to live with your work.' },
    { id: 'hover_13', outcome: 'imagination', tone: 'cheeky', text: 'The first idea has the advantage of being first. Nothing more.' }
  ]);
  // B. Useful little tricks
  block({ moment: 'hover', knows: 'none', format: 'nudge', intention: 'practise', tone: 'practical' }, [
    { id: 'hover_17', outcome: 'agency', text: 'Before asking AI, form your own hunch.' },
    { id: 'hover_18', outcome: 'capability', text: 'Try explaining the answer without looking at it. Notice where you hesitate.' },
    { id: 'hover_19', outcome: 'agency', text: "Before handing a task over, name one thing you won't compromise." },
    { id: 'hover_20', outcome: 'capability', text: 'Explain the idea. No acronyms.' },
    { id: 'hover_23', outcome: 'judgement', text: 'Ask where the evidence comes from.' },
    { id: 'hover_24', outcome: 'judgement', text: "Read the summary for what's missing, not just what's there." },
    { id: 'hover_26', outcome: 'responsibility', text: 'Before automating a step, find out why it exists.' },
    { id: 'hover_27', outcome: 'imagination', text: "If answers aren't helping, try changing the question." }
  ]);
  // C. Good questions to carry around
  block({ moment: 'hover', knows: 'none', format: 'nudge', intention: 'question', tone: 'thoughtful' }, [
    { id: 'hover_28', outcome: 'connection', text: 'Make it easier, but for whom?' },
    { id: 'hover_30', outcome: 'judgement', text: 'Are you solving the right problem?' },
    { id: 'hover_33', outcome: 'responsibility', text: "Who decided what we're measuring here?" },
    { id: 'hover_34', outcome: 'responsibility', text: 'Could you explain this choice to someone who has to live with it?' }
  ]);

  // Petting: rubbing Floff back and forth, or round in circles.
  block({ moment: 'pet', knows: 'none', outcome: null, intention: 'delight', format: 'wink', tone: 'whimsical' }, [
    { id: 'pet_03', text: "Oh! I was in the middle of a very important thought.", anim: 'stretch' },
    { id: 'pet_06', text: 'An excellent use of your opposable thumbs.' },
    { id: 'pet_07', text: 'No agenda. Just a pat. Remarkable.' },
    { id: 'pet_08', text: 'A small kindness. No form required.' },
    { id: 'pet_09', text: 'I was trying to look mysterious. You have ruined it.' }
  ]);

  block({ moment: 'already_here', knows: 'none', outcome: null, intention: 'delight', format: 'wink', tone: 'whimsical' }, [
    { id: 'here_02', text: "Nothing urgent. A rare and lovely condition." }
  ]);

  block({ moment: 'claude_connected', knows: 'none', outcome: null, intention: 'delight', format: 'wink', tone: 'whimsical' }, [
    { id: 'conn_01', text: "Claude is connected. I hear the footsteps, not the conversation." }
  ]);

  block({ moment: 'snooze_start', knows: 'none', outcome: 'wellbeing', intention: 'rest', format: 'wink', tone: 'whimsical' }, [
    { id: 'shh_02', text: "Understood. A little silence." }
  ]);

  if (typeof module === 'object' && module.exports) module.exports = LINES;
  else root.FLOFF_LIBRARY = LINES;
})(this);
