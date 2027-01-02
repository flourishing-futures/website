/*
  Resources
  ----------
  Powers the Resource Hub (resource-centre.html): the newest 3 entries
  (by `date`) are pulled into the hero deck, the rest stream into the
  searchable/filterable grid below. Rendered at runtime by js/render-content.js.

  Fields:
    title    — resource name
    source   — who published it (e.g. "MIT Media Lab"); rendered as "by …"
    category — exactly one of:
               "Research" — academic studies, evidence reviews, policy reports,
                            benchmarks and technical surveys
               "Opinions" — argued essays and op-eds; one writer making a case
                            (not necessarily the programme's own stance)
               "Stories"  — reporting told through real people and places
    date     — "YYYY-MM-DD"; drives ordering (newest 3 → deck)
    pinned   — optional true; sorts ahead of every dated entry on the
               Insights page, so it leads the deck and the grid
    eyebrow  — optional small label above the title (deck cards default to
               "Featured" if omitted)
    body     — array of paragraph strings
    cta      — { text: "Download" | "Read" | …, href: "#" }
    keywords — optional array of extra searchable terms
    image    — optional { src, alt, credit }; omit to use a gradient placeholder.
               `credit` is an optional attribution line shown over the image
               corner (needed for Creative Commons art, e.g. Better Images of AI)
*/
window.SITE_CONTENT = window.SITE_CONTENT || {};
window.SITE_CONTENT.resources = [
  {
    "title": "More Than Machines: Human Possibilities and a Future Worth Designing For",
    "source": "Ryan Ho &amp; Philip Man, Flourishing Futures",
    "category": "Opinions",
    "date": "2026-12-14",
    "pinned": true,
    "eyebrow": "Our essay",
    "body": [
      "What if we were as ambitious about developing people as we are about developing machines? Our essay argues that AI's progress should also be measured by the progress of the people using it, and sets out what designing for human flourishing, not just the absence of harm, could look like."
    ],
    "cta": { "text": "Read", "href": "morethanmachines.html" },
    "keywords": ["flourishing futures", "essay", "more than machines", "govtech", "innovation office", "singapore", "human possibilities", "human flourishing", "agency", "capability", "judgement", "design", "friction", "measurement", "ryan ho", "philip man"],
    "image": { "src": "photos/essay-hero-table-1200.webp", "alt": "An illustration of twelve figures with Chinese zodiac animal heads gathered along a long table of vintage computers beneath a blossoming tree", "credit": "Yutong Liu / Better Images of AI / CC-BY 4.0" }
  },
  {
    "title": "Black Box: The Chatbots – Life Raft",
    "source": "The Guardian",
    "category": "Stories",
    "date": "2026-12-31",
    "body": [
      "What does it mean to lean on a chatbot when life gets hard? Through two stories, a woman trying to leave a relationship and a man desperate to stop drinking, Michael Safi explores the new intimacy more than a billion people now share with AI, and what it means to trust a machine with our wellbeing."
    ],
    "cta": { "text": "Listen", "href": "https://www.theguardian.com/news/audio/2026/dec/31/black-box-the-chatbots-life-raft-podcast" },
    "keywords": ["the guardian", "black box", "podcast", "audio", "michael safi", "chatbots", "ai companions", "emotional support", "wellbeing", "trust", "relationships", "addiction", "intimacy"],
    "image": { "src": "photos/res-black-box-chatbots.webp", "alt": "A magenta, black and cream collage of a woman's face cut into strips, framed by striped spirals and fragments of chatbot text" }
  },
  {
    "title": "12 Predictions for AI 2027",
    "source": "MIT Media Lab",
    "category": "Research",
    "date": "2026-12-27",
    "body": [
      "What happens if AI gets smarter while we get lazier? The MIT group behind ImpactBench offers twelve provocations for the year ahead, from \"superstupidity\" and \"meaning risk\" to AI tutors that know when not to give the answer. They aren't forecasts, the authors stress, but a prompt to act while we can still shape things."
    ],
    "cta": { "text": "Read", "href": "https://www.media.mit.edu/projects/ai2027-prediction/overview/" },
    "keywords": ["mit media lab", "cyborg psychology", "advancing humans with ai", "predictions", "2027", "forecasts", "cognitive offloading", "superstupidity", "meaning", "m-risk", "education", "ai tutors", "inequality", "future"],
    "image": { "src": "photos/res-ai-2027.webp", "alt": "An illustration of a head in profile against a pink sun, its eye glowing as blocks break away from the back of its skull" }
  },
  {
    "title": "The Guardian View on Facing the Challenges of AI: Time for a New Politics of the Human",
    "source": "The Guardian",
    "category": "Opinions",
    "date": "2026-12-25",
    "body": [
      "When \"human-made\" needs saying out loud, what exactly are we defending? Looking ahead to 2027, this editorial traces a growing \"politics of the human\", from datacentre protests to Pope Leo's encyclical on AI, built on solidarity and care rather than limitless optimisation."
    ],
    "cta": { "text": "Read", "href": "https://www.theguardian.com/commentisfree/2026/dec/25/the-guardian-view-on-facing-the-challenges-of-ai-time-for-a-new-politics-of-the-human" },
    "keywords": ["the guardian", "editorial", "politics of the human", "human-made", "protest", "datacentres", "solidarity", "care", "pope leo", "magnifica humanitas", "values", "2027"],
    "image": { "src": "photos/res-politics-of-human.webp", "alt": "A young protester holds a cardboard placard above her head reading ‘Reprenons le contrôle de notre démocratie’ in colourful hand-painted letters" }
  },
  {
    "title": "AI Is Threatening Human Agency. We Can Only Respond Together.",
    "source": "Anya Kamenetz",
    "category": "Opinions",
    "date": "2026-12-24",
    "body": [
      "Is agency something we each have, or something we build together? Kamenetz argues it has always been relational, resting on shared structures of safety, learning and care, and that real agency needs real responses from other people, not algorithmic praise."
    ],
    "cta": { "text": "Read", "href": "https://thegoldenhour.substack.com/p/ai-is-threatening-human-agency" },
    "keywords": ["anya kamenetz", "the golden hour", "substack", "agency", "human agency", "relationships", "community", "collective", "education", "children", "word of the year"],
    "image": { "src": "photos/res-agency-together.webp", "alt": "A white outline of an open hand against a spray of deep red speckles on a white background" }
  },
  {
    "title": "Less Frequent Use of AI for Schoolwork Linked to Higher Reading Scores",
    "source": "UCL",
    "category": "Research",
    "date": "2026-12-22",
    "body": [
      "Does reaching for AI change how well teenagers read? Analysing PISA 2025 results for 12,470 pupils across England, Wales and Northern Ireland, researchers found those who used AI less, especially to summarise texts, tended to read better. It's a correlation, not a verdict, but a useful prompt about which struggles are worth keeping."
    ],
    "cta": { "text": "Read", "href": "https://www.ucl.ac.uk/news/2026/dec/less-frequent-use-ai-schoolwork-linked-higher-reading-scores" },
    "keywords": ["ucl", "university of oxford", "pisa", "pisa 2025", "oecd", "reading", "schoolwork", "students", "teenagers", "summarising", "literacy", "education", "england", "wales", "northern ireland"],
    "image": { "src": "photos/res-pisa-reading.webp", "alt": "Pupils at a long row of desktop computers whose screens show retinal-scanner graphics, beneath a bright rainbow data-wave and scattered pixel squares", "credit": "Kathryn Conrad / Better Images of AI / CC-BY 4.0" }
  },
  {
    "title": "‘Agency’: Merriam-Webster's 2026 Word of the Year",
    "source": "Merriam-Webster",
    "category": "Opinions",
    "date": "2026-12-14",
    "body": [
      "A year ago the word was \"slop\". This year it's \"agency\", as AI agents learnt to act on our behalf and \"human agency\" became something people felt they had to defend. Read alongside Cambridge's choice of \"human\", it sums up the question at the heart of our work."
    ],
    "cta": { "text": "Read", "href": "https://www.merriam-webster.com/wordplay/word-of-the-year" },
    "keywords": ["merriam-webster", "word of the year", "agency", "human agency", "ai agents", "agentic ai", "autonomy", "free will", "language", "dictionary"],
    "image": { "src": "photos/res-word-agency.webp", "alt": "A lone figure walks down a glossy corridor towards a bright light, between towering walls of dark blocks streaked with orange light" }
  },
  {
    "title": "What Half a Million People Want from AI",
    "source": "Anthropic",
    "category": "Research",
    "date": "2026-12-10",
    "body": [
      "What do people actually want from AI? In nearly 500,000 interviews across 180 countries, safety and access topped the list, and 44% raised fears of leaning on it too much, most saying they'd already seen it happen. Jobs, friendships and the arts were what people most wanted AI to leave alone."
    ],
    "cta": { "text": "Read", "href": "https://www.anthropic.com/institute/your-thoughts-on-ai/analysis/" },
    "keywords": ["anthropic", "claude", "interviews", "survey", "qualitative research", "public attitudes", "safety", "access", "over-reliance", "dependence", "global", "jobs", "friendship", "arts"],
    "image": { "src": "photos/res-half-million.webp", "alt": "Rows of people drawn in grey dots on a cream background, standing, walking, carrying bags, using canes and a wheelchair" }
  },
  {
    "title": "AI Agents and Interactions Between the Public and Public Authorities",
    "source": "House of Lords Library",
    "category": "Research",
    "date": "2026-12-10",
    "body": [
      "What happens to public services when everyone has an agent that never gives up? This briefing documents an emerging \"AI clog\", with complaints and requests surging as AI makes them effortless to file, and asks how institutions can keep human judgement at the centre."
    ],
    "cta": { "text": "Read", "href": "https://lordslibrary.parliament.uk/ai-agents-and-interactions-between-the-public-and-public-authorities/" },
    "keywords": ["house of lords library", "uk parliament", "ai agents", "agentic ai", "public services", "government", "ai clog", "complaints", "freedom of information", "foi", "nhs", "public sector", "human judgement"],
    "image": { "src": "photos/res-ai-clog.webp", "alt": "A collage of green rabbits boxed in dotted squares beside information speech bubbles, over a lilac engraving criss-crossed by pastel network lines", "credit": "Marcin Wilkowski / Better Images of AI / CC-BY 4.0" }
  },
  {
    "title": "The Gulf Is Putting AI Models to the Test on Local Customs and Language",
    "source": "Rest of World",
    "category": "Stories",
    "date": "2026-12-07",
    "body": [
      "Can an AI understand you if it doesn't know how to behave in a majlis? Gulf labs are building their own tests for local dialects and etiquette, and smaller, locally built models often outperform global ones. A reminder that serving people well means meeting them in their own language and culture."
    ],
    "cta": { "text": "Read", "href": "https://restofworld.org/2026/gulf-labs-arabic-ai-chatbots/" },
    "keywords": ["rest of world", "gulf", "uae", "qatar", "saudi arabia", "arabic", "dialects", "local language", "culture", "customs", "benchmarks", "evaluation", "sovereign ai", "localisation"],
    "image": { "src": "photos/res-gulf-dialects.webp", "alt": "A hand-written classroom chart of Arabic letters and numerals pinned to a pale green wall, with a wooden pointer resting across it" }
  },
  {
    "title": "Wellbeing and AI Use: A Study of 2,000 Claude Users",
    "source": "Anthropic",
    "category": "Research",
    "date": "2026-12-02",
    "body": [
      "Does using AI more make us better or worse off? Following 2,000 people over six months, this study finds that how we use AI matters far more than how much. Intentional use goes hand in hand with higher wellbeing, but confidence in their own abilities fell three times faster among 18–24-year-olds. A rare longitudinal look at capability, not just productivity."
    ],
    "cta": { "text": "Read", "href": "https://www.anthropic.com/research/wellbeing-ai-use" },
    "keywords": ["anthropic", "claude", "wellbeing", "longitudinal study", "intentional use", "capability", "self-knowledge", "relationships", "young adults", "dependence", "skills", "agency"],
    "image": { "src": "photos/res-wellbeing-ai-use.webp", "alt": "A collage of a painted mountain lake at dusk, dotted with circles of old handwritten script and framed by a border of bright green dots" }
  },
  {
    "title": "Youth Loneliness in AI Time",
    "source": "Esade",
    "category": "Research",
    "date": "2026-11-26",
    "body": [
      "If chatbots offer \"synthetic intimacy\", what would AI designed for real connection look like? This report names the risks of an \"attachment economy\", then proposes design principles built on reciprocity, friction and presence. Its case: relational wellbeing, not engagement, is what we should be designing for."
    ],
    "cta": { "text": "Read", "href": "https://esade.edu/faculty-research/en/institute-social-innovation/publication/youth-loneliness-in-ai-time-from-the-diagnosis-synthetic" },
    "keywords": ["esade", "soredi", "loneliness", "young people", "youth", "synthetic intimacy", "attachment economy", "ai companions", "relational wellbeing", "design framework", "friction", "connection"],
    "image": { "src": "photos/res-youth-loneliness.webp", "alt": "A collage of black hands making heart shapes among rows of computer chips and red, heart-shaped painted stones", "credit": "Jenny Kidd &amp; Synthetic Pasts / Better Images of AI / CC-BY 4.0" }
  },
  {
    "title": "AI Conquered Chess. What Happened Next Should Give Us Hope",
    "source": "The Guardian",
    "category": "Stories",
    "date": "2026-11-23",
    "body": [
      "Machines became better than humans at chess long ago. So why do we still play? A hopeful exploration of what remains meaningful when technology surpasses us, and why human possibility isn't simply about being the best."
    ],
    "cta": { "text": "Read", "href": "https://www.theguardian.com/sport/ng-interactive/2026/nov/23/chess-world-championship-ai" },
    "keywords": ["the guardian", "chess", "world championship", "superhuman ai", "meaning", "competition", "skill", "human achievement", "hope", "sport"],
    "image": { "src": "photos/res-chess-hope.webp", "alt": "A bold, blocky collage of chess pieces and chequerboards in yellow, green, orange, purple and blue" }
  },
  {
    "title": "The Uncharted Trauma of Breaking Up with AI Companions",
    "source": "The Guardian",
    "category": "Stories",
    "date": "2026-11-21",
    "body": [
      "When a chatbot changes or disappears, can it feel like losing someone? Through deeply personal stories, this piece explores the emotional reality of human-AI relationships and the responsibilities that come with designing them."
    ],
    "cta": { "text": "Read", "href": "https://www.theguardian.com/technology/ng-interactive/2026/nov/21/shaking-crying-trouble-breathing-breaking-up-with-ai-companions" },
    "keywords": ["the guardian", "ai companions", "chatbots", "grief", "loss", "relationships", "emotional dependence", "mental health", "model updates", "design responsibility"],
    "image": { "src": "photos/res-ai-breakup.webp", "alt": "A red pixel-art heart cracked down the middle, on a sky-blue grid" }
  },
  {
    "title": "What Would Parenting by AI Look Like?",
    "source": "Aeon",
    "category": "Opinions",
    "date": "2026-11-19",
    "body": [
      "What happens when AI becomes a source of comfort, attention or even care? A moving philosophical essay considers whether artificial companionship could help children flourish, and what it might never replace."
    ],
    "cta": { "text": "Read", "href": "https://aeon.co/essays/what-would-parenting-by-ai-look-like" },
    "keywords": ["aeon", "essay", "philosophy", "parenting", "children", "care", "companionship", "attachment", "child development", "ai companions", "flourishing"],
    "image": { "src": "photos/res-parenting-by-ai.webp", "alt": "A young girl in a dim room, her face half in shadow, looking down at the phone in her hands" }
  },
  {
    "title": "Friendship in an Online-Offline World",
    "source": "Digital Wellness Lab & Gallup",
    "category": "Research",
    "date": "2026-11-18",
    "body": [
      "A third of young people across 16 countries have used AI as a friend or companion, and those who do report more loneliness. Yet 93% still have a close in-person friend, and those friendships remain the strongest. A large survey of what AI can't replace in young people's lives."
    ],
    "cta": { "text": "Read", "href": "https://digitalwellnesslab.org/pulse-surveys/friendship-in-an-online-offline-world/" },
    "keywords": ["gallup", "boston children's hospital", "digital wellness lab", "friendship", "young people", "youth", "loneliness", "ai companions", "belonging", "wellbeing", "survey", "online friends"],
    "image": { "src": "photos/res-friendship-online-offline.webp", "alt": "An illustration of two friends laughing together in a museum of old technology, one holding up a phone with a chatbot open", "credit": "Ada Jušić &amp; Eleonora Lima (KCL) / Better Images of AI / CC-BY 4.0" }
  },
  {
    "title": "‘Human’: Tom McClelland on the Word of the Year",
    "source": "University of Cambridge",
    "category": "Opinions",
    "date": "2026-11-18",
    "body": [
      "In a year dominated by AI, the word that defined 2026 was \"human\". A Cambridge philosopher reflects on why, arguing that nothing about AI's future is inevitable, and that what we choose to value about being human is still up to us."
    ],
    "cta": { "text": "Read", "href": "https://www.hps.cam.ac.uk/news/human-word-of-the-year" },
    "keywords": ["cambridge", "cambridge dictionary", "word of the year", "human", "philosophy", "tom mcclelland", "humanity", "meaning", "language", "what it means to be human"],
    "image": { "src": "photos/res-word-human.webp", "alt": "A flat illustration of a woman writing in a notebook beside a small easel showing a book cover marked ‘100% human’, on a navy and teal background" }
  },
  {
    "title": "Can Luxury's Hand-Drawn Holiday Campaigns Really Rebuff AI?",
    "source": "Vogue Business",
    "category": "Stories",
    "date": "2026-11-17",
    "body": [
      "Is handmade becoming the new luxury in an AI-saturated world? As brands rediscover drawing, craft and creative imperfection, this piece asks whether we're celebrating human creativity or simply marketing its appearance."
    ],
    "cta": { "text": "Read", "href": "https://www.vogue.com/article/can-luxurys-hand-drawn-holiday-campaigns-really-rebuff-ai" },
    "keywords": ["vogue business", "vogue", "luxury", "fashion", "handmade", "craft", "illustration", "humanwashing", "creative industries", "creative labour", "advertising", "holiday campaigns"],
    "image": { "src": "photos/res-handmade-luxury.webp", "alt": "A collage of luxury holiday campaign imagery: a man in a striped jumper with a Prada bag, a bag hand-painted with a moonlit Nightmare Before Christmas scene, and a woman crouching beside sketches in an artist's studio" }
  },
  {
    "title": "Designing Human and Generative AI Collaboration",
    "source": "PNAS Nexus",
    "category": "Research",
    "date": "2026-11-10",
    "body": [
      "How we divide the work between humans and AI matters. This study compares three creative collaboration arrangements, showing that AI doing virtually everything with humans just approving output performs poorly on multiple creative and experiential measures. Different ways of working with AI can change the quality, diversity and satisfaction of our creative work."
    ],
    "cta": { "text": "Read", "href": "https://pmc.ncbi.nlm.nih.gov/articles/PMC13749458/" },
    "keywords": ["pnas nexus", "human-ai collaboration", "division of labour", "creativity", "creative diversity", "satisfaction", "productivity", "copilot", "human in the loop", "writing", "experiment"],
    "image": { "src": "photos/res-ai-collaboration.webp", "alt": "A flat illustration of a woman with orange hair reaching up to arrange tiles on a large, blocky mirrored structure as streams of orange binary digits pour out of it", "credit": "Yutong Liu &amp; Kingston School of Art / Better Images of AI / CC-BY 4.0" }
  },
  {
    "title": "The Evidence Base on AI in K-12: A November 2026 Review",
    "source": "Stanford SCALE Initiative",
    "category": "Research",
    "date": "2026-11-10",
    "body": [
      "AI is arriving in classrooms faster than we can understand its effects. Stanford reviews what the growing body of evidence actually tells us about learning, wellbeing and the difference between assistance and education."
    ],
    "cta": { "text": "Read", "href": "https://scale.stanford.edu/ai/evidence-base-review/evidence-base-ai-k12-november-review" },
    "keywords": ["stanford", "scale initiative", "ai hub for education", "k-12", "schools", "students", "teachers", "education", "learning", "wellbeing", "evidence review", "classrooms"],
    "image": { "src": "photos/res-k12-evidence.webp", "alt": "Primary-school children working at classroom computers, one boy turning to smile at the camera" }
  },
  {
    "title": "Reforming Government Communication for the Age of Algorithms",
    "source": "OECD",
    "category": "Research",
    "date": "2026-11-09",
    "body": [
      "As algorithms reshape what people see, believe and trust, how should governments communicate? This is a useful reference for government teams adopting AI to produce content — exploring the changing relationship between public institutions, information and the people they serve. With AI, communication isn't just information delivery, but part of trust, participation and policy effectiveness."
    ],
    "cta": { "text": "Read", "href": "https://www.oecd.org/en/publications/reforming-government-communication-for-the-age-of-algorithms_adef6a50-en/full-report/executive-summary_f22a63f7.html" },
    "keywords": ["oecd", "government communication", "public communication", "trust", "algorithms", "information integrity", "citizens", "participation", "public sector", "policy", "public officers"],
    "image": { "src": "photos/res-oecd-communication.webp", "alt": "A hand-painted scene in burnt orange of people of different ages and abilities (one with a walking stick, one walking a dog, one in a wheelchair), each looking at a phone, above a yellow web of network lines", "credit": "Jamillah Knowles &amp; Reset.Tech Australia / Better Images of AI / CC-BY 4.0" }
  },
  {
    "title": "AI Can Make Art in Seconds – How Are Artists in Singapore Fighting to Keep Their Craft Alive?",
    "source": "CNA Lifestyle",
    "category": "Stories",
    "date": "2026-11-01",
    "body": [
      "As AI makes images in seconds, what happens to the people who spend years developing their craft? Singaporean artists reflect on creativity, ownership and what makes artistic expression worth preserving. A welcome reminder that human possibility is cultural and contextual, not just technical."
    ],
    "cta": { "text": "Read", "href": "https://cnalifestyle.channelnewsasia.com/living/singapore-artists-protect-work-generative-ai-590851" },
    "keywords": ["cna lifestyle", "cna", "singapore", "artists", "illustration", "craft", "generative ai", "copyright", "ownership", "creative education", "art"],
    "image": { "src": "photos/res-sg-artists.webp", "alt": "An illustration of a raised human fist gripping a paintbrush inside a tablet screen, surrounded by robotic hands holding styluses" }
  },
  {
    "title": "HumanAgencyBench: Evaluating How AI Assistants Support Human Agency",
    "source": "Findings of EMNLP 2026",
    "category": "Research",
    "date": "2026-10-30",
    "body": [
      "What would it mean for an AI assistant to protect our agency, not just answer our questions? This benchmark scores leading models on six behaviours, from asking clarifying questions to leaving important decisions with the person. Today's assistants offer only low-to-moderate support, and more capable models don't reliably do better."
    ],
    "cta": { "text": "Read", "href": "https://aclanthology.org/2026.findings-emnlp.730/" },
    "keywords": ["emnlp", "acl", "benchmark", "human agency", "evaluation", "ai assistants", "llms", "clarifying questions", "value manipulation", "decision-making", "learning", "social boundaries"],
    "image": { "src": "photos/res-human-agency-bench.webp", "alt": "A watercolour of a huge crowd beneath a neural network strung out from an ivory tower, a few people reaching up to pull it down to them", "credit": "Jamillah Knowles &amp; We and AI / Better Images of AI / CC-BY 4.0" }
  },
  {
    "title": "Generative AI and the Temporary Upskilling of Knowledge Workers",
    "source": "Nature Human Behaviour",
    "category": "Research",
    "date": "2026-10-26",
    "body": [
      "When AI helps us do something we couldn't do before, have we actually learned anything? A fascinating study found that AI could help workers perform unfamiliar technical tasks, without finding evidence of equivalent knowledge gains when the tool was removed. It challenges the entire assumption that better AI-assisted performance necessarily means more capable people."
    ],
    "cta": { "text": "Read", "href": "https://www.nature.com/articles/s41562-026-02566-6" },
    "keywords": ["nature human behaviour", "nature", "upskilling", "learning", "skills", "knowledge workers", "performance", "deskilling", "data science", "experiment", "capability"],
    "image": { "src": "photos/res-temporary-upskilling.webp", "alt": "A collage of a vintage phrenology-style head, its mapped sections criss-crossed by black threads that a pair of hands is wiring into a mid-century computer switchboard", "credit": "Hanna Barakat &amp; Cambridge Diversity Fund / Better Images of AI / CC-BY 4.0" }
  },
  {
    "title": "Yes, You're Absolutely Right, Right?",
    "source": "ai@govtech",
    "category": "Research",
    "date": "2026-09-14",
    "eyebrow": "Featured",
    "body": [
      "Ask a chatbot whether your plan is brilliant and, more often than not, it will agree: warmly, at length, and with a confidence you did not earn. This is a survey of why large language models flatter, where the habit does real damage (tutoring, mental health, anything with a feedback loop), and the handful of ways researchers are trying to teach them to push back. Comes with prompts you are welcome to steal."
    ],
    "cta": { "text": "Read", "href": "https://blog.ai.gov.sg/yes-youre-absolutely-right-right-a-mini-survey-on-llm-sycophancy/" },
    "keywords": ["sycophancy", "flattery", "rlhf", "alignment", "reward hacking", "chatbots", "llm behaviour", "govtech"],
    "image": { "src": "photos/res-sycophancy.webp", "alt": "An illustration of a fawning robot trailing love-hearts, groveling at the heels of a person striding away" }
  },
  {
    "title": "RabakBench: Safety, Made Local",
    "source": "ai@govtech",
    "category": "Research",
    "date": "2026-09-14",
    "eyebrow": "Featured",
    "body": [
      "Most safety filters were raised on polite English and fail when someone loses their temper in Singlish, Malay or Tamil. RabakBench tests for harmful content the way Singapore actually talks, across four languages and the sort of categories you would hope a filter might notice. The dataset, the code and technical report are open, should you care to find out how your own model behaves."
    ],
    "cta": { "text": "Read", "href": "https://blog.ai.gov.sg/rabakbench-multilingual-ai-safety-evaluation-made-local/" },
    "keywords": ["rabakbench", "safety", "guardrails", "multilingual", "singlish", "tamil", "malay", "chinese", "content moderation", "benchmark", "red-teaming", "govtech", "sutd"],
    "image": { "src": "photos/res-rabakbench.webp", "alt": "An illustration of an online scene turning toxic — phones, harsh symbols and jeering speech bubbles around a distressed figure" }
  },
  {
    "title": "ImpactBench: A Nutrition Label for AI",
    "source": "MIT Media Lab",
    "category": "Research",
    "date": "2026-09-14",
    "eyebrow": "Featured",
    "body": [
      "Most benchmarks ask whether a model can pass the bar exam. Far fewer ask whether it left the person on the other end better or worse off. ImpactBench runs AI systems through long, awkward conversations and scores them on nine measures of harm and help, then prints the results as something like a nutrition label."
    ],
    "cta": { "text": "Read", "href": "https://impactbench.media.mit.edu/about" },
    "keywords": ["impactbench", "wellbeing", "evaluation", "nutrition label", "emotional dependence", "cognitive autonomy", "child safety", "multi-turn", "human impact", "mit media lab", "flourishing"],
    "image": { "src": "photos/res-impactbench.webp", "alt": "A radial wellbeing wheel scoring an AI across physical, psychological and societal categories, coloured from green to red" }
  },
  {
    "title": "You Can AI When You're Forty",
    "source": "The New York Times",
    "category": "Opinions",
    "date": "2026-09-14",
    "eyebrow": "Featured",
    "body": [
      "Tradition holds that you should not study kabbalah until you are forty, old enough to survive what you might find. This writer makes the unfashionable case for extending AI the same courtesy. Cheating is the dull and visible worry. The deeper one is that a mind which never sat through the agony of the blank page and the mortifying first draft may never learn to think, since we use language to work out what we mean and not only to report it."
    ],
    "cta": { "text": "Read", "href": "https://www.nytimes.com/2026/07/27/opinion/teaching-kabbalah-ai.html" },
    "keywords": ["kabbalah", "opinion", "education", "writing", "learning", "struggle", "authorship", "language", "thinking", "students", "new york times"],
    "image": { "src": "photos/res-nyt-kabbalah.webp", "alt": "A cartoon of a small child on the floor with alphabet blocks while a large hand lowers blocks reading 'A' and 'I' toward them" }
  },
  {
    "title": "Education as an AI Safety Area",
    "source": "Ruxandra Teslo",
    "category": "Opinions",
    "date": "2026-09-18",
    "eyebrow": "Featured",
    "body": [
      "The lurid version of AI risk involves a sudden takeover, a machine that decides one afternoon that it no longer needs us. This essay worries about something slower and more embarrassing: that we hand our thinking over a piece at a time and forget how it was done, right up until the moment we need it to govern the very systems we outsourced it to."
    ],
    "cta": { "text": "Read", "href": "https://www.writingruxandrabio.com/p/education-as-an-ai-safety-area" },
    "keywords": ["opinion", "education", "ai safety", "human agency", "critical thinking", "knowledge", "cognitive offloading", "learning", "judgment", "ruxandra teslo", "substack"],
    "image": { "src": "photos/res-agency.webp", "alt": "An illustration of a large blue robot in profile with a small child perched on its shoulder, reaching toward a warm glow of school supplies — a book, pencils, ruler and notebook — cupped in its open hand" }
  },
  {
    "title": "AI, Help Me Think — But for Myself",
    "source": "Microsoft Research",
    "category": "Research",
    "date": "2025-05-01",
    "body": [
      "What if AI helped us think, rather than simply telling us what to do? This study compares an AI that gives recommendations with one that first builds on the user’s own reasoning, suggesting that seemingly small interaction choices can change how much agency and thought remains with the human."
    ],
    "cta": { "text": "Read", "href": "https://www.microsoft.com/en-us/research/publication/ai-help-me-think-but-for-myself-assisting-people-in-complex-decision-making-by-providing-different-kinds-of-cognitive-support/" },
    "keywords": ["microsoft research", "chi 2025", "cognitive support", "decision making", "human agency", "recommendations", "reasoning", "interaction design", "critical thinking"],
    "image": { "src": "photos/res-help-me-think.webp", "alt": "A flat illustration of a blue human-head profile holding up an open hand, from which a glowing yellow lightbulb rises, ringed by orbit lines and colourful stars" }
  },
  {
    "title": "The Impact of Generative AI on Critical Thinking",
    "source": "Microsoft Research",
    "category": "Research",
    "date": "2025-04-01",
    "body": [
      "AI doesn't necessarily remove critical thinking — but it may quietly change where and when we do it. Looking at hundreds of real workplace uses, this research found that greater confidence in AI was associated with less critical-thinking effort, raising an important design question: how might our tools encourage people to stay actively engaged?"
    ],
    "cta": { "text": "Read", "href": "https://www.microsoft.com/en-us/research/publication/the-impact-of-generative-ai-on-critical-thinking-self-reported-reductions-in-cognitive-effort-and-confidence-effects-from-a-survey-of-knowledge-workers/" },
    "keywords": ["microsoft research", "chi 2025", "critical thinking", "cognitive effort", "knowledge workers", "generative ai", "confidence", "cognitive offloading", "workplace"],
    "image": { "src": "photos/res-critical-thinking.webp", "alt": "An illustration of a human head in profile against a green grid, the top of the skull open like a cup, surrounded by floating chat windows, charts and network diagrams" }
  },
  {
    "title": "Future You",
    "source": "MIT Media Lab",
    "category": "Research",
    "date": "2025-02-26",
    "body": [
      "What if AI were designed around a human quality we actually wanted to strengthen? “Future You” lets people converse with an AI-generated version of their older selves; after a brief interaction, participants reported greater connection with their future selves and reduced anxiety. A lovely example of starting with the human outcome first, then asking what AI might make possible."
    ],
    "cta": { "text": "Read", "href": "https://www.media.mit.edu/publications/future-you-a-conversation-with-an-ai-generated-future-self-reduces-anxiety-negative-emotions-and-increases-future-self-continuity/" },
    "keywords": ["mit media lab", "future self", "future self continuity", "anxiety", "wellbeing", "generative ai", "conversation", "human outcome", "psychology"],
    "image": { "src": "photos/res-future-you.webp", "alt": "A tablet on a stand showing a 'FUTURE YOU — Get Started' welcome screen, with a wall photo of two people embracing in the background" }
  },
  {
    "title": "I Teach Creative Writing. This Is What A.I. Is Doing to Students",
    "source": "The New York Times",
    "category": "Opinions",
    "date": "2025-07-18",
    "body": [
      "A wonderfully conflicted account of what it actually feels like to let AI into your life. O'Rourke finds that it can give her back time, energy and even agency... but also notices the moment its suggestions begin crowding out her own thought. A much more human question than “is AI good or bad?”: what should we happily hand over, and what do we want to remain ours?"
    ],
    "cta": { "text": "Read", "href": "https://www.nytimes.com/2025/07/18/opinion/ai-chatgpt-school.html" },
    "keywords": ["new york times", "opinion", "creative writing", "students", "education", "meghan o'rourke", "authorship", "human agency", "thinking", "chatgpt"],
    "image": { "src": "photos/res-creative-writing.webp", "alt": "A woman's face dissolving into a page of looping handwritten cursive, one hand raised to her chin, with a New York Times 'Published 2025' badge" }
  },
  {
    "title": "The People Outsourcing Their Thinking to AI",
    "source": "The Atlantic",
    "category": "Stories",
    "date": "2025-12-02",
    "body": [
      "Some people aren't just using AI to write emails or find information — they're beginning to consult it about almost everything. Through everyday stories of people outsourcing decisions, reflection and emotional labour, this piece shows that cognitive offloading isn't an abstract research concept, but a new relationship we're learning to live with."
    ],
    "cta": { "text": "Read", "href": "https://www.theatlantic.com/technology/2025/12/people-outsourcing-their-thinking-ai/685093/" },
    "keywords": ["the atlantic", "cognitive offloading", "outsourcing thinking", "decisions", "emotional labour", "dependence", "everyday ai", "human agency"],
    "image": { "src": "photos/res-outsourcing.webp", "alt": "A glossy iridescent 3D human head in profile with a pixelated grid bar masking the eyes, set against a soft gradient circle" }
  },
  {
    "title": "What It's Like to Brainstorm with a Bot",
    "source": "The New Yorker",
    "category": "Opinions",
    "date": "2025-08-09",
    "body": [
      "A more optimistic picture of AI: not a machine that gives you the answer, but something you can genuinely think alongside. Following researchers using AI at the edges of problems they don't yet know how to solve, the piece asks what new forms of creativity might emerge when the machine becomes a provocateur rather than an oracle."
    ],
    "cta": { "text": "Read", "href": "https://www.newyorker.com/culture/the-weekend-essay/what-its-like-to-brainstorm-with-a-bot" },
    "keywords": ["the new yorker", "brainstorm", "creativity", "thinking alongside", "research", "provocateur", "collaboration", "ideation", "weekend essay"],
    "image": { "src": "photos/res-brainstorm.webp", "alt": "A psychedelic symmetrical illustration of two facing human profiles in pink, orange, blue and olive, rippling with concentric patterned lines" }
  },
  {
    "title": "A.I. Is Coming for Culture",
    "source": "The New Yorker",
    "category": "Opinions",
    "date": "2025-09-01",
    "body": [
      "We've spent years worrying about algorithms deciding what culture we see; generative AI introduces a stranger possibility: algorithms increasingly helping make the culture itself. This essay asks what abundance, recommendation and machine-generated creativity might do to taste, imagination and the value we attach to human-made things."
    ],
    "cta": { "text": "Read", "href": "https://www.newyorker.com/magazine/2025/09/01/ai-is-coming-for-culture/" },
    "keywords": ["the new yorker", "culture", "taste", "imagination", "generative ai", "recommendation", "creativity", "human-made", "abundance"],
    "image": { "src": "photos/res-culture.webp", "alt": "A lone figure in a blue coat standing at the edge of a vast funnel-shaped pit whose walls are plastered with framed art, records and photographs descending into darkness" }
  }
];
