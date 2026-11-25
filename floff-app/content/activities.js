/* Floff's activities: three modes, seven small tools for thinking.
 * Copy follows the Editorial & Experience Handoff v2
 * (refs/Floff_v2_handoff); edit the words here, not in js/card.js.
 *
 * Rules every tool keeps (brief §A):
 *  - Nothing to say, record or log. You think in your head or in your own
 *    work; Floff never collects an answer it would do nothing with. The
 *    exceptions: Where's the Human?, Find the Point, Set a Human Standard
 *    and Second Thoughts have optional sentences to finish (`fields` on
 *    their steps), so that the closing card's copy button can hand them
 *    back (as one statement, or as a tiny brief). They're held only while
 *    the tool is open, never saved.
 *  - Self-paced. Only the breathing pacer runs on a clock, and Free & Easy
 *    drops even its count.
 *  - Back, Close and "That's enough" are always there. Leaving is never failure,
 *    and there are no scores, streaks or badges.
 *  - Two registers: Floff's own observations may be wry; anything that asks
 *    you to do something stays plain.
 *
 * A tool is a list of steps, shown one at a time. Step kinds:
 *   open     a short opening. `go` and `leave` label its two buttons
 *   ask      one strong question (`text`) and one support line (`support`);
 *            `fields` (the tools above): `label` is the lead-in,
 *            `placeholder` the prompt, `rows` its height, `ruled` a line
 *            under every row; the rest tell playback() how to join it up
 * Find the Point, Flip It, Take a Breath and Recalibrate have their
 * own mechanics (`kind: 'situation' | 'deck' | 'pacer' | 'notice'`) and
 * their own fields. Find the Point (`situation`): pick what you've just come
 * from, then that situation's own steps (ask, with optional fields), each in
 * turn. It keeps the id `think.check_claim` so saved state and links still
 * work.
 *
 * Every tool ends on a card of its own (`endOnCard`): a line from its
 * `endings` pool (the design's line first), with `endNote` beneath it if
 * the design has one, and nothing said after it. Find the Point keeps one
 * pool per situation (`scenarios[...].endings`). `outcomes` are internal
 * tags for editorial review; they never appear in the interface.
 *
 * Headers (the small label at the top of the card): the launcher says
 * Floff, a mode's menu its `label` (Help me think...), every screen inside
 * a tool its `eyebrow` (What's the point?, Human standards...), and the
 * closing card goes back to the mode's `label`.
 */
(function (root) {
  'use strict';

  // Both Imagine tools open the same way: one thing held in mind, then go.
  var PICTURE = 'Picture something you are making, changing or deciding.';
  var GOT_ONE = 'Got One';
  // Under Find the Point's first sentence to finish, in two of its situations.
  var CANT_ANSWER = '*If you can’t answer, that’s a useful insight too.';

  // On the launcher, a mode's tile shows `title` and `category`, and wipes
  // to `blurb` on hover (the Floff Options designs). `tag` is the small
  // label on every tool tile inside that mode.
  var MODES = [
    {
      id: 'think',
      title: 'Help me think through something.',
      label: 'Help me think',
      blurb: 'Give something ‘obvious’ a second (human) look. Untangle what you heard. See if you missed something.',
      category: 'HUMAN JUDGEMENT',
      tag: 'HUMAN JUDGEMENT',
      heading: 'A lot to take in? Let’s see what we *really* know...',
      tools: ['think.check_claim', 'think.set_standard', 'think.explain_back']
    },
    {
      id: 'imagine',
      title: 'Help me imagine something.',
      label: 'Help me imagine',
      blurb: 'No generative ideas here. See through someone else’s lens, flip familiar assumptions and discover an unexpected possibility!',
      category: 'HUMAN CREATIVITY',
      tag: 'HUMAN CREATIVITY',
      heading: 'Time to flex those creative muscles!',
      tools: ['imagine.flip_it', 'imagine.through_their_eyes']
    },
    {
      id: 'reset',
      title: 'Help me reset and recalibrate.',
      label: 'Help me reset',
      blurb: 'Slow down, reconnect with your senses, and find your way back to the present. Maybe you’ll notice something new?',
      category: 'HUMAN AWARENESS',
      tag: 'HUMAN WELLBEING',
      heading: 'Time to remember your inner human :)',
      tools: ['reset.breathe', 'reset.notice']
    }
  ];

  var TOOLS = {
    'think.check_claim': {
      mode: 'think',
      name: 'Find the Point',
      eyebrow: 'What’s the point?',
      title: 'What’s the point?',
      blurb: 'Make sense of a meeting, an article or a plan – in your own words.',
      need: 'I have taken in a lot. What was the point?',
      outcomes: ['judgement', 'capability', 'agency'],
      kind: 'situation',
      // The Find the Point design: pick where you've just come from, then
      // that situation's own short run of questions (Back and Next, each
      // with optional sentences to finish, as in Where's the Human), then a
      // closing card. Copy Thoughts strings what you typed into one
      // statement (playback below); nothing is kept once the card closes.
      endOnCard: true,
      copy: { label: 'Copy Thoughts', done: 'Copied' },
      intro: {
        text: 'A lot of words can pass without settling anywhere. Where have you just come from?',
        choices: [
          { id: 'meeting', label: 'A meeting' },
          { id: 'article', label: 'An article or document' },
          { id: 'plan', label: 'A pitch, plan or proposal' }
        ]
      },
      // Each situation's steps take the same fields as Where's the Human's,
      // plus `aside` (Floff's observation above the first question) and a
      // field's `note` (a small line beneath it). A step with no fields
      // asks you to think it through: its support line is the prompt.
      // `endings` is the closing card's pool: the design's line first, then
      // a draft awaiting editorial review.
      scenarios: {
        meeting: {
          steps: [
            {
              id: 'agreed',
              kind: 'ask',
              aside: 'The meeting has ended. You have the minutes. Whether you have clarity is a separate matter.',
              text: 'What, if anything, did you *agree* to?',
              fields: [{ id: 'agreed', label: 'I agreed that...', placeholder: 'a goal, a decision, a next step?', note: CANT_ANSWER }]
            },
            {
              id: 'air',
              kind: 'ask',
              text: 'What’s still up in the air?',
              fields: [{ id: 'unaddressed', label: 'I don’t feel like we addressed...', placeholder: 'an owner, a date, a big question' }]
            },
            {
              id: 'who',
              kind: 'ask',
              text: 'Who could clear that up?',
              support: 'One short message to another human may be enough. They may be feeling the same thing!'
            }
          ],
          endings: [
            'There.\nA little less fog.\nBack to your day.',
            'Fewer loose ends. Or at least, you know where they are.'
          ]
        },
        article: {
          steps: [
            {
              id: 'gist',
              kind: 'ask',
              aside: 'We have acquired several paragraphs. What survived in your mind?',
              text: 'What was it actually saying, in your own words?',
              fields: [{ id: 'gist', label: 'I think the main point was...', note: CANT_ANSWER }]
            },
            {
              id: 'trust',
              kind: 'ask',
              text: 'Where are you actually taking on trust?',
              support: 'Was there a confidently stated fact, number, claim, assumption or recommendation that you’re not actually sure about?',
              fields: [{ id: 'unsure', label: 'Tbh I’m not very sure if...' }]
            },
            {
              id: 'check',
              kind: 'ask',
              text: 'What would you check before relying on it?',
              support: 'One other source, evidence, or human with first-hand knowledge?'
            }
          ],
          endings: [
            'There.\nA little less noise.\nBack to your day.',
            'Several paragraphs in. One thought of your own out.'
          ]
        },
        plan: {
          steps: [
            {
              id: 'better',
              kind: 'ask',
              aside: 'A plan is a lovely thing. Until it meets people on a busy Thursday.',
              text: 'Outside of what gets built, shipped or handed over... what will be better for a *human*?',
              fields: [
                { id: 'now', label: 'Right now, someone...' },
                { id: 'after', label: 'After this, they...', own: true }
              ]
            },
            {
              id: 'helped',
              kind: 'ask',
              text: 'How will you know it actually helped?',
              support: 'The plan probably has listed targets. Would hitting them mean things got better for people?',
              fields: [{ id: 'succeeds', label: 'To me, this only succeeds when...' }]
            },
            {
              id: 'fail',
              kind: 'ask',
              text: 'Could this hit every target and still fail?',
              support: 'What simple human thing might all the dates, timelines, tables and numbers in this plan be missing?'
            }
          ],
          endings: [
            'The proposal has made its case. You still get to make up your mind.',
            'A plan, now with humans in it.'
          ]
        }
      },
      interaction: {
        type: 'situation_then_questions',
        collect_user_text: 'optional',
        save_answers: false,
        time_limit_seconds: 0,
        copy_content: 'own_answers_only'
      }
    },
    'think.set_standard': {
      mode: 'think',
      name: 'Set a Human Standard',
      eyebrow: 'Human standards',
      title: 'Set a human standard.',
      blurb: 'Keep hold of your insight and intentions, before you hand over the work.',
      need: 'I am about to hand something over. What do I need to say first?',
      outcomes: ['agency', 'judgement', 'responsibility'],
      // The Set a Human Standard design: an opening, two questions with Back
      // and Next and a sentence to finish, then a closing card. Copy a tiny
      // brief turns what you typed into a brief to hand over with the work
      // (brief() below); left blank, it copies the blank brief.
      endOnCard: true,
      endNote: 'The work can travel, but your standards go with it.',
      copy: { label: 'Copy a tiny brief', done: 'Copied', as: 'brief' },
      steps: [
        {
          id: 'open',
          kind: 'open',
          text: 'About to hand work to AI, a colleague, or a system? A quick inspection before it leaves your hands.',
          go: 'Next'
        },
        {
          id: 'q1',
          kind: 'ask',
          text: 'When it comes back, what would make you say *“Yes, that’s it.”*?',
          fields: [{ id: 'good', label: 'To me, a good response would...', brief: 'A good result will:' }]
        },
        {
          id: 'q2',
          kind: 'ask',
          text: 'What must not get lost?',
          fields: [{ id: 'keep', label: 'One fact, promise, voice or need I’ll make sure is still there is...', brief: 'Please do not lose:' }]
        }
      ],
      // The design's line first; the second is the old release line, kept
      // as an alternative pending editorial review.
      endings: [
        'Tell them both before work begins.',
        'A brief need not be long to be clear.'
      ]
    },
    'think.explain_back': {
      mode: 'think',
      name: 'Second Thoughts',
      eyebrow: 'Second thoughts',
      title: 'Have second thoughts.',
      blurb: 'Find the part you can (and can’t) explain. What does that tell you?',
      need: 'Did I understand it, or did it only sound clear?',
      outcomes: ['capability', 'judgement'],
      // The Second Thoughts design (file: Help Me Think — Explain This): an
      // opening, three questions with Next only (no Back), each with a
      // sentence to finish, then a closing card with Copy Thoughts.
      endOnCard: true,
      noBack: true,
      copy: { label: 'Copy Thoughts', done: 'Copied' },
      steps: [
        {
          id: 'open',
          kind: 'open',
          text: 'Something you read, heard or agreed with made perfect sense before. *Does it still?*',
          go: 'Next'
        },
        {
          id: 'core',
          kind: 'ask',
          text: 'Can you explain the thought / idea in your own words, without referring back?',
          fields: [{ id: 'core', label: 'I think the core argument is...', note: CANT_ANSWER }]
        },
        {
          id: 'clear',
          kind: 'ask',
          text: 'What part is clearest and most intuitive to you?',
          fields: [{ id: 'clear', label: 'I totally get the bit about...', note: CANT_ANSWER }]
        },
        {
          id: 'sketchy',
          kind: 'ask',
          text: 'Which part actually feels a bit sketchy to you?',
          fields: [{ id: 'sketchy', label: 'I’m actually not very sure...', note: CANT_ANSWER }]
        }
      ],
      // The design's line first; the others are this tool's earlier closing
      // lines, kept as alternatives pending editorial review.
      endings: [
        'Could be worth a revisit, on your own terms this time.',
        'There’s the bit to revisit.',
        'The missing piece has made itself known.'
      ]
    },
    'imagine.flip_it': {
      mode: 'imagine',
      name: 'What If...?',
      eyebrow: 'What if...?',
      title: 'What if...?',
      blurb: 'Give a familiar problem some unexpected energy.',
      need: 'I need another way of looking at this.',
      outcomes: ['imagination'],
      kind: 'deck',
      // First its own screen (open, Got One), then the line above the cards.
      open: { text: PICTURE, go: GOT_ONE },
      lead: PICTURE,
      again: 'Another!',
      enough: 'That’s enough.',
      // The What-if cards: `tag` is the mechanism printed on the card,
      // `color` its colour (pink, yellow, blue, brown). *Asterisks* are italic.
      deck: [
        { id: 'not_exist', color: 'pink', tag: 'Reverse the assumption', text: 'What would happen if this product / program / platform didn’t exist at all?' },
        { id: 'no_screen', color: 'pink', tag: 'Remove the medium', text: 'What if it had to work without a screen?' },
        { id: 'felt', color: 'pink', tag: 'Change the goal', text: 'What if success was how it *felt*, not how many steps it took?' },
        { id: 'friday', color: 'pink', tag: 'Change the horizon', text: 'What version would you use to try this by Friday?' },
        { id: 'real_problem', color: 'yellow', tag: 'Challenge the assumption', text: 'What if the problem you’re solving isn’t the real problem?' },
        { id: 'their_rules', color: 'blue', tag: 'Shift the power', text: 'What if the person this is for could make all the rules?' },
        { id: 'no_words', color: 'brown', tag: 'Remove the medium', text: 'What if you couldn’t use any words?' },
        { id: 'already_know', color: 'brown', tag: 'Borrow another brain', text: 'What does who you’re building for already know or do? What can you borrow?' },
        { id: 'terrible_day', color: 'brown', tag: 'Inhabit a different world', text: 'How would you write/ create for someone having a terrible day?' },
        { id: 'look_forward', color: 'brown', tag: 'Add some delight', text: 'What if someone had to *look forward* to doing / reading / seeing it?' },
        { id: 'pen_paper', color: 'blue', tag: 'Remove the medium', text: 'What if your solution had to involve the use of pen and paper?' },
        { id: 'braver', color: 'blue', tag: 'Change the goal', text: 'What if what you’re creating didn’t just make us more equipped, but *braver?*' },
        { id: 'critic', color: 'blue', tag: 'Borrow another brain', text: 'What would your biggest critic do differently? What can you steal from that?' },
        { id: 'not_in_room', color: 'yellow', tag: 'Notice exclusion', text: 'Who’s currently not in your creative process, and what would they do?' },
        { id: 'five_year_old', color: 'yellow', tag: 'Wear a different hat', text: 'How would a 5-year old think about this? What would they do?' },
        { id: 'laugh', color: 'yellow', tag: 'Introduce play', text: 'What if the thing you’re working on also had to make someone laugh?' }
      ],
      // The ending is a card of its own: one of these, which stays a while
      // and then tucks away (no Done button, and no bubble after it).
      endOnCard: true,
      endings: [
        'You can put the rules back now. Unless you found better ones.',
        'Right. Back to the original plan. Unless it looks different now.',
        'Not every idea deserves to survive. But it’s good to meet a few.',
        'The usual rules will still be there if you want them.'
      ]
    },
    'imagine.through_their_eyes': {
      mode: 'imagine',
      name: 'Where’s the Human?',
      eyebrow: 'Where’s the human?',
      title: 'Where’s the human?',
      blurb: 'We don’t mean ‘users’.',
      need: 'Who else has to live with this?',
      outcomes: ['connection', 'responsibility', 'imagination'],
      // The Where's the Human design: one opening, four questions with Back
      // and Next, then a closing card from `endings`. Each question has
      // optional sentences to finish (`fields`); the closing card's Copy
      // Thoughts strings them into one statement (see playback below).
      endOnCard: true,
      copy: { label: 'Copy Thoughts', done: 'Copied' },
      steps: [
        { id: 'open', kind: 'open', text: PICTURE, go: GOT_ONE },
        {
          id: 'q1',
          kind: 'ask',
          text: 'Who will live with the result?',
          support: "Not 'users' in general. Think of one person your work will touch directly or further down the line.",
          fields: [
            { id: 'making', label: 'I’m creating a', placeholder: 'product, service that...' },
            { id: 'who', label: 'for a', placeholder: 'parent, teacher, nurse...', lead: 'It’s for a' },
            { id: 'name', label: 'whose name is', placeholder: 'Jen', lead: 'Their name is' }
          ]
        },
        {
          id: 'q2',
          kind: 'ask',
          text: 'What are they trying to do?',
          support: 'Not what you want them to do. What did *they* come to do?',
          fields: [
            { id: 'care', label: 'They really care about', placeholder: 'what gets them out of bed?', rows: 2, ruled: true },
            { id: 'worry', label: '...and worry a lot about', placeholder: 'what keeps them up?', rows: 2, ruled: true, join: ', ', say: 'and worry a lot about', lead: 'They worry a lot about' }
          ]
        },
        {
          id: 'q3',
          kind: 'ask',
          text: 'What could help, or hurt?',
          support: 'Optimised, but with less choice? Faster, but more trust asked? Where might you be creating a dependency, or replacing a human relationship with a machine?',
          fields: [
            { id: 'helping', label: 'Right now, we’re focused on helping them', placeholder: 'what are you making easier, faster, more frictionless or enjoyable?', rows: 3 },
            { id: 'risk', label: 'but we could be accidentally...', placeholder: 'where might you be creating dependency, removing agency, or over-optimising?', rows: 3, join: ', ', say: 'but we could be accidentally', lead: 'We could be accidentally' }
          ]
        },
        {
          id: 'q4',
          kind: 'ask',
          text: 'What do you wish you knew?',
          support: 'If they were next to you, what insight would you most love to have?',
          fields: [
            { id: 'question', label: 'One very honest question I would ask them is...', placeholder: 'what do you wish you knew?', own: true, say: 'One very honest question I would ask them is:' },
            { id: 'change', label: 'That would change my work because', placeholder: 'what would you change, do or try different?', rows: 2, own: true }
          ]
        }
      ],
      endings: [
        'A guess is valid. A conversation is better ;)',
        'The view is rather different from another human!'
      ]
    },
    'reset.breathe': {
      mode: 'reset',
      name: 'Take a Breath',
      eyebrow: 'Take a breath',
      title: 'Take a breath.',
      blurb: 'In and out. A structured breathing exercise to keep the stress at bay.',
      need: 'I want a minute of quiet.',
      outcomes: ['wellbeing'],
      kind: 'pacer',
      // The Take a Breath design: Begin paces the minute (eight rounds, with
      // a bar); Free & Easy is the same breathing with no count, until you
      // finish it.
      open: { text: 'Take a minute for yourself.', go: 'Begin', free: 'Free & Easy' },
      note: 'Breathe normally if that suits you better.',
      inSeconds: 4,
      outSeconds: 4,
      rounds: 8,
      // It ends on a card of its own, as the Imagine tools do: one of these,
      // which stays a while and then tucks away (no Done, no bubble after).
      endOnCard: true,
      endings: [
        'Alright. Back when you’re ready.',
        'Welcome back. No rush.',
        'Nothing to report. That was the point.',
        'That’s enough. Nothing else required.'
      ]
    },
    'reset.notice': {
      mode: 'reset',
      name: 'Recalibrate, Human-Style',
      eyebrow: 'Reconnect',
      title: 'Recalibrate, human-style.',
      blurb: 'Screen fatigue? This draws on sensory grounding techniques to shift attention back to your present.',
      need: 'I want to pay attention to something else.',
      outcomes: ['wellbeing', 'attention'],
      kind: 'notice',
      // The Recalibrate design: an opening, then one of these at random (not
      // a sequence). Another One? swaps it for the next; I'm Back ends.
      open: { text: 'Time to touch some grass?', go: 'Begin' },
      prompts: [
        { id: 'look', text: 'Find something ordinary that you’ve never looked at properly. A cup, the view outside, the office plant, or your colleague’s new nails. Then, look properly.', support: 'Go on, get off your chair. Take your time.' },
        { id: 'listen', text: 'Close your eyes and listen. Can you hear something that you’d normally miss?', support: 'Go on, no one’s looking.' },
        { id: 'light', text: 'Look for an odd shape or shadow the light has made somewhere in your surroundings.', support: 'Go on, give your eyes a change of scene.' }
      ],
      swap: 'Another One?',
      done: 'I’m Back',
      // Ends on a card of its own: one of these, at random.
      endOnCard: true,
      endings: [
        'There’s a lot of world beyond this glass rectangle.',
        'A very small expedition. Quite a large world.',
        'There. Back from a journey of about two feet.'
      ]
    }
  };

  // Finishing a tool: the end screen is the release, and a line from
  // `endings` almost always follows it as Floff's sign-off. (Tools that end
  // on a card have already said it there.)
  var RELEASE_CHANCE = 0.9;

  // Leaving early, from any tool. Said only now and then; often Floff just
  // lets you go.
  var EARLY_LEAVE = { chance: 0.1, lines: ['You owe me precisely nothing.'] };

  /** What If's deck: a shuffle bag, so every card comes up once before any
   *  repeats, and a new round never starts with the card just shown. With
   *  `apart` (a field name, e.g. 'color'), cards that share it are kept from
   *  coming up back to back wherever the shuffle allows. */
  function shuffleBag(cards, random, apart) {
    random = random || Math.random;
    var bag = [];
    var last = null;
    var same = function (a, b) { return !!(apart && a && b && a[apart] === b[apart]); };
    function swap(i, j) { var t = bag[i]; bag[i] = bag[j]; bag[j] = t; }
    return {
      next: function () {
        if (!bag.length) {
          bag = cards.slice();
          for (var i = bag.length - 1; i > 0; i--) swap(i, Math.floor(random() * (i + 1)));
          // Cards come off the end, so bag[n - 1] is next and bag[0] last.
          var n = bag.length;
          if (n > 1 && last && (bag[n - 1] === last || same(bag[n - 1], last))) {
            for (var k = n - 2; k >= 0; k--) if (bag[k] !== last && !same(bag[k], last)) { swap(k, n - 1); break; }
          }
          for (var a = n - 1; a > 0; a--) {
            if (!same(bag[a], bag[a - 1])) continue;
            for (var b = a - 2; b >= 0; b--) if (!same(bag[a], bag[b])) { swap(a - 1, b); break; }
          }
        }
        last = bag.pop();
        return last;
      }
    };
  }

  /** Where the breathing pacer is, from elapsed time alone (never frame
   *  counts): which round, breathing in or out, how full (0–1, eased), and
   *  overall progress. `open` (Free & Easy) never finishes: it just keeps
   *  breathing, round after round, until you stop it. */
  function breathPhase(elapsedMs, def, open) {
    var inMs = def.inSeconds * 1000, outMs = def.outSeconds * 1000;
    var cycle = inMs + outMs, total = cycle * def.rounds;
    var t = Math.max(0, elapsedMs);
    if (!open && t >= total) return { done: true, round: def.rounds - 1, phase: 'out', level: 0, progress: 1 };
    var round = Math.floor(t / cycle);
    var within = t - round * cycle;
    var ease = function (x) { return 0.5 - Math.cos(Math.PI * x) / 2; };
    var breathingIn = within < inMs;
    return {
      done: false,
      round: round,
      phase: breathingIn ? 'in' : 'out',
      level: breathingIn ? ease(within / inMs) : 1 - ease((within - inMs) / outMs),
      progress: open ? null : t / total
    };
  }

  /** A tool's closing lines: its own, or (Find the Point) the situation's,
   *  or with no situation given, all of them. */
  function endingsOf(t, scene) {
    if (!t.scenarios) return t.endings || [];
    if (t.scenarios[scene]) return t.scenarios[scene].endings;
    return Object.keys(t.scenarios).reduce(function (all, k) { return all.concat(t.scenarios[k].endings); }, []);
  }

  /** The release line after a tool closes: from its own pool (for Find the
   *  Point, the situation's), skipping any line its last screen has just
   *  said. */
  function releaseLine(toolId, random, scene) {
    var t = TOOLS[toolId];
    if (!t) return null;
    var said = [];
    (t.steps || []).forEach(function (s) { if (s.kind === 'end') said.push(s.text, s.small || ''); });
    if (t.end) said.push(t.end.text);
    var endings = endingsOf(t, scene);
    var norm = function (s) { return s.toLowerCase().replace(/[^a-z ]/g, '').trim(); };
    var pool = endings.filter(function (l) {
      return !said.some(function (s) { return s && (norm(s).indexOf(norm(l)) >= 0 || norm(l).indexOf(norm(s)) >= 0); });
    });
    if (!pool.length) pool = endings;
    if (!pool.length) return null;
    return pool[Math.floor((random || Math.random)() * pool.length)];
  }

  /** Copy a tiny brief (Set a Human Standard): one line per field, its
   *  `brief` then what was typed, or a blank to fill in. */
  function brief(t, answers) {
    var lines = [];
    t.steps.forEach(function (s) {
      (s.fields || []).forEach(function (f) {
        var a = String(answers[f.id] || '').replace(/\s+/g, ' ').trim();
        lines.push(f.brief + ' ' + (a || '____'));
      });
    });
    return lines.join('\n') + '\n';
  }

  /** Copy Thoughts (Where's the Human, Find the Point, Second Thoughts): everything typed,
   *  strung back into one statement, in the words of the field labels. A field carries on
   *  the sentence before it (after `join`, ' ' by default, and `say`, its
   *  label without the trailing dots) when that one was filled in; otherwise
   *  it starts a new one with `lead` (or `say`, for a step's first field and
   *  for `own` fields, which always stand alone). Blank fields drop out.
   *  With nothing typed at all, the whole statement comes back with blanks
   *  to fill. `answers` is { fieldId: text }; nothing here keeps it. For
   *  Find the Point, `scene` says which situation's steps to read. */
  function playback(toolId, answers, scene) {
    var t = TOOLS[toolId];
    var steps = t && (t.scenarios ? t.scenarios[scene] && t.scenarios[scene].steps : t.steps);
    if (!steps) return '';
    answers = answers || {};
    if (t.copy && t.copy.as === 'brief') return brief(t, answers);
    var clean = function (s) { return String(s || '').replace(/\s+/g, ' ').trim().replace(/[\s,;:]+$/, ''); };
    var all = [];
    steps.forEach(function (s) { all.push.apply(all, s.fields || []); });
    var blank = !all.some(function (f) { return clean(answers[f.id]); });
    var sentences = [];
    var cur = null;
    var flush = function () {
      if (cur) sentences.push(/[.!?…]$/.test(cur) ? cur : cur + '.');
      cur = null;
    };
    steps.forEach(function (s) {
      var prevFilled = false;
      (s.fields || []).forEach(function (f, i) {
        var a = blank ? '____' : clean(answers[f.id]);
        var say = f.say || f.label.replace(/\s*(\.\.\.|…)$/, '');
        var lead = f.lead || say;
        if (!a) { prevFilled = false; return; }
        // "I'm creating a" + "an app" reads "I'm creating an app".
        if (/^(a|an|the|my|our)\s/i.test(a)) { say = say.replace(/ an?$/, ''); lead = lead.replace(/ an?$/, ''); }
        if (cur && prevFilled && !f.own) cur += (f.join || ' ') + say + ' ' + a;
        else { flush(); cur = (i === 0 || f.own ? say : lead) + ' ' + a; }
        prevFilled = true;
      });
      flush();
    });
    return sentences.length ? sentences.join(' ') + '\n' : '';
  }

  // Content-model records, one per screen, for editorial review and tests:
  // { tool_id, step_id, mode, kind, text, support }.
  function records() {
    var out = [];
    Object.keys(TOOLS).forEach(function (id) {
      var t = TOOLS[id];
      var add = function (stepId, kind, text, support) {
        out.push({ tool_id: id, step_id: stepId, mode: t.mode, kind: kind, text: text, support: support || null });
      };
      (t.steps || []).forEach(function (s) {
        add(s.id, s.kind, s.text, s.support || s.small);
        (s.fields || []).forEach(function (f) { add(s.id + '.' + f.id, 'field', f.label, f.placeholder || f.note); });
      });
      if (t.steps && t.endOnCard) (t.endings || []).forEach(function (l, i) { add('end' + i, 'end', l, t.endNote); });
      if (t.kind === 'situation') {
        add('intro', 'open', t.intro.text);
        Object.keys(t.scenarios || {}).forEach(function (key) {
          t.scenarios[key].steps.forEach(function (s) {
            var at = 'scene.' + key + '.' + s.id;
            if (s.aside) add(at + '.aside', 'open', s.aside);
            add(at, s.kind, s.text, s.support);
            (s.fields || []).forEach(function (f) { add(at + '.' + f.id, 'field', f.label, f.placeholder || f.note); });
          });
          t.scenarios[key].endings.forEach(function (l, i) { add('scene.' + key + '.end' + i, 'end', l); });
        });
      }
      if (t.kind === 'deck') {
        add('open', 'open', t.open.text);
        t.deck.forEach(function (c) { add('card.' + c.id, 'card', c.text); });
      }
      if (t.kind === 'pacer') {
        add('open', 'open', t.open.text);
        add('run', 'ask', t.note);
      }
      if (t.kind === 'notice') {
        add('open', 'open', t.open.text);
        t.prompts.forEach(function (p) { add(p.id, 'ask', p.text, p.support); });
      }
    });
    return out;
  }

  var api = { MODES: MODES, TOOLS: TOOLS, RELEASE_CHANCE: RELEASE_CHANCE, EARLY_LEAVE: EARLY_LEAVE, records: records, endingsOf: endingsOf, playback: playback, shuffleBag: shuffleBag, breathPhase: breathPhase, releaseLine: releaseLine };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FLOFF_ACTIVITIES = api;
})(this);
