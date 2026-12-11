/*
  Community page content
  ----------------------
  Powers community.html. Rendered at runtime by js/render-content.js
  (renderCommunity), which fills the "Upcoming" card and both ticker
  carousels, then wires the hero parallax, ticker auto-scroll/drag, and
  scroll reveals.

  Shape: window.SITE_CONTENT.community = { upcoming, gallery, experts }

  upcoming — the single "Upcoming..." event card (Lately-card style):
    title    — event name (HTML allowed, e.g. <br>)
    body     — array of paragraph strings
    when     — human date string (e.g. "21 Oct, 2026")
    where    — optional location string (e.g. "TBD"); omit to hide the line
    cta      — { text, href, label? } (renders a green RSVP-style button;
               label names the link row in the Government view, default
               "Registration")
    image    — optional { src, srcMobile?, fit?, alt }; OMIT to render the
               blue placeholder panel. srcMobile (e.g. a landscape cut) is
               swapped in on narrow screens where the image stacks above the
               text. fit: "contain" shows the whole image (for posters with
               text baked in) instead of cropping to fill.

  gallery — "What we've been up to..." ticker tiles (photos, coming later):
    Each item: { src?, alt, color? }
      src   — photo path (use photos/ folder); omit to show a colour placeholder
      alt   — description for accessibility (also used as placeholder label)
      color — placeholder tile colour (used only when src is omitted)

  experts — "Experts we work with..." ticker cards (portraits, coming later):
    Each item: { img?, name, title, org }
      img   — portrait path; omit to show a neutral placeholder
      name  — expert name (serif)
      title — role (e.g. "Assistant Professor")
      org   — institution (may include commas / long names)
*/
window.SITE_CONTENT = window.SITE_CONTENT || {};
window.SITE_CONTENT.community = {
  "upcoming": {
    // Showing the recap of our latest gathering (section labelled
    // "Recently..." in community.html) while the next activity is planned.
    // Recap post: Design Practice blog. No venue in the post, so "where" is
    // omitted and the meta line shows only the date.
    "title": "Conscious Builder Community #3:<br>The Design Edition, in recap",
    "body": [
      "Our third gathering with Design Practice and the NUS AI4SG Lab moved from study and measurement to design and action.",
      "Between an exhibition of provocations and new research from Asst Prof Lee Yi-Chieh on what conversational AI does to the people who use it, the room drafted our community's first human-first design commitments, one \u201cWe believe\u2026 even if\u2026\u201d at a time.",
      "Catch up on the six provocations, what came out of the Design Garage, and what's next."
    ],
    "when": "Wed, 2 Dec 2026",
    "cta": { "text": "Catch Up", "label": "Recap", "href": "https://public.practice.gto.tech.gov.sg/blog/conscious-builder-community-event-summary" },
    "image": {
      "src": "photos/session3-recap.webp",
      "alt": "Participants sit in a close circle at the Design Edition, chatting and reading their \u201cWrite a Commitment\u201d worksheets."
    }
  },

  // Event photos, shown at a fixed height with natural (aspect-preserving)
  // width in the auto-scrolling ticker. Resized copies live in photos/up-to/.
  "gallery": [
    { "src": "photos/up-to/up-01.webp", "alt": "Conscious Builders community session" },
    { "src": "photos/up-to/up-02.webp", "alt": "Conscious Builders community session" },
    { "src": "photos/up-to/up-03.webp", "alt": "Conscious Builders community session" },
    { "src": "photos/up-to/up-04.webp", "alt": "Conscious Builders community session" },
    { "src": "photos/up-to/up-06.webp", "alt": "Conscious Builders community session" },
    { "src": "photos/up-to/up-07.webp", "alt": "Conscious Builders community session" },
    { "src": "photos/up-to/up-08.webp", "alt": "Conscious Builders community session" },
    { "src": "photos/up-to/up-11.webp", "alt": "Conscious Builders community session" },
    { "src": "photos/up-to/up-12.webp", "alt": "Conscious Builders community session" },
    { "src": "photos/up-to/up-13.webp", "alt": "Conscious Builders community session" },
    { "src": "photos/up-to/up-14.webp", "alt": "Conscious Builders community session" },
    { "src": "photos/up-to/up-15.webp", "alt": "Conscious Builders community session" }
  ],

  // Placeholder cards until real portraits are supplied. Add `img` per expert
  // as portraits arrive.
  "experts": [
    { "img": "photos/experts/pat.webp", "name": "Pat Pataranutaporn", "title": "Assistant Professor", "org": "MIT Media Lab" },
    { "img": "photos/experts/kenny.webp", "name": "Kenny Choo", "title": "Assistant Professor", "org": "SUTD" },
    { "img": "photos/experts/renwen.webp", "name": "Zhang Renwen", "title": "Assistant Professor", "org": "NTU, Wee Kim Wee School of Communication and Information" },
    { "img": "photos/experts/rachel.webp", "name": "Rachel Poonsiriwong", "title": "Graduate Researcher", "org": "MIT Media Lab" },
    { "img": "photos/experts/yichieh.webp", "name": "Lee Yi-Chieh", "title": "Assistant Professor", "org": "NUS AI4SG Lab" }
  ]
};
