# Flourishing Futures
### AI for Human Possibilities

The website for **Flourishing Futures**, a programme run by the **GovTech Innovation Office**.

Most talk about AI is about speed, cost, and how much of it you can cram into a workflow. This programme is more interested in whether people come out of the deal better off: still able to think, decide, and do their jobs well. The site is where we try to explain that without sounding like a white paper.

## The look

It's colourful and hand-drawn on purpose. Big flat colour, wobbly brush doodles, serif headlines that act like they're mid-thought. There are a few small toys built in:

- Characters that bob a little when you hover them
- Two of them whose eyes follow your cursor around the green section
- An outcomes list on the About page that opens like an accordion
- Flofu, the creature in the corner, who watches your cursor and pops up now and then
- A style picker (the palette icon, top right) that re-dresses the whole site in one of three looks: Very Vibrant, Very Dark, and Very Official (Government mode. No doodles. Flofu takes the day off). This changes how things look, not what the pages say.
 
None of these quirks are strictly essential. That's sort of the point.

## The pages

| Page | What's on it |
|------|--------------|
| `index.html` | Home, and the rotating hero |
| `about.html` | Why the programme exists and what it's aiming for |
| `the-lab.html` | The Lab: experiments and prototypes |
| `resource-centre.html` | Insights (formerly the Resource Hub) |
| `community.html` | Community and events |
| `morethanmachines.html` | The essay *More Than Machines* (`/morethanmachines`), linked from About |
| `flofffordesktop.html` | Floff, the desktop companion (unlisted for now, `/flofffordesktop`). A mock desktop stays on screen while the chapters scroll over it, with the real Floff in the corner (`floff-app/`, copied from the Floff project by its `npm run site`; don't edit it here) |

## How it's built

Plainly. It's HTML, CSS, and vanilla JavaScript. No framework, no bundler, no build step, nothing to `npm install`.

- CSS lives in `css/`. `home.css` runs the home and about pages; `styles.css` covers the rest.
- The style picker lives in `js/theme.js`. Very Dark is a colour swap inside the two stylesheets. Very Official is its own page layout: `js/gov.js` builds it from the same copy as the normal pages, and `css/gov.css` styles it, so editing a page's text updates both.
- Each page's JavaScript sits in a `<script>` tag at the bottom, in small chunks that behave themselves and respect `prefers-reduced-motion`.
- Illustrations are SVGs in `img/`. A couple are pasted straight into the page so their eyes can move.

### Running it

Serve the folder:

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Open it through the server rather than double-clicking the file, or a couple of the moving parts will sulk.

### Search engines

- `sitemap.xml` lists every public page. Add a line when a page goes public, and bump its `lastmod` when it changes a lot.
- `robots.txt` leaves everything open (AI answer engines included) and only keeps these repo notes out of results.
- Every page has one `<link rel="canonical">`. The main pages use their `.html` address (that's what the nav links to); the essay, drops and Floff pages use their short address.
- Unlisted pages carry `<meta name="robots" content="noindex, nofollow">` and stay out of the sitemap.
- Home and the essay carry `application/ld+json` blocks that tell search engines who we are (a GovTech Singapore programme).
- Government mode prints the page description in its footer. Where the description was rewritten for search, `<meta name="ff-footer-blurb">` keeps the footer's original wording.
- Floff's inline SVG path data is written in compact relative form. It's the same drawing, just smaller. If you paste in a fresh export, it'll work as is, only heavier.

### Deploying

Push to `main` and Vercel takes it from there. It's a static site, so deploying mostly means putting the same files somewhere faster.

---

*A GovTech Innovation Office initiative, 2026.*
