/* ==========================================================================
   Knowledge base for "Ask Paulo's AI" (js/assistant.js loads this file).

   This is the assistant's only source of truth. Every fact here is already
   published on the homepage or the Creative Studio page. To teach the
   assistant something new, add it to the site first, then add it here.

   Rules this file follows:
   - Prices come ONLY from js/site-config.js (the same numbers the site
     shows). Until Paulo fills them in, every project is "quoted after a
     short brief". Answers that read settings are functions (J = JP_SITE).
   - Payment is PayMaya (Maya) for PH clients, other methods by arrangement.
   - Design and formatting only, never academic ghostwriting.
   - No invented clients, results or metrics.

   Link tokens inside answers (expanded by assistant.js for each page):
     [[services]] [[work]] [[reels]] [[workflows]] [[about]] [[contact]]
     [[studio]] [[packages]] [[samples]] [[process]] [[inquire]] [[faq]]
     [[policy]] [[resume]] [[email]] [[messenger]] [[facebook]] [[github]]
     [[file:freelance/samples/pdf/X.pdf|Label]]   a file, from the site root
     [[case:case-video|Label]]                    opens a homepage case study
   Text tokens: {{time}} (current time in Bacolod)

   Keyword weights (k): about 1 = hint, 2 = clear, 3 = strong, 4 = decisive.
   Phrases (p) are matched on the cleaned-up question and add 4 each.
   ========================================================================== */
window.PAULO_KB = {

    /* ---------------- Words people type, mapped to words we know ---------------- */
    // Multi-word phrases are joined first, so "how much" becomes one token.
    phrases: {
        'how much': 'price', 'hm po': 'price', 'magkano po': 'price', 'tag pila': 'price',
        'how long': 'turnaround', 'how fast': 'turnaround', 'how soon': 'turnaround', 'by when': 'turnaround',
        'ilang araw': 'turnaround', 'gaano katagal': 'turnaround', 'gaano kabilis': 'turnaround', 'pila ka adlaw': 'turnaround',
        'full time': 'fulltime', 'part time': 'parttime', 'time zone': 'timezone',
        'cover letter': 'coverletter', 'power point': 'powerpoint', 'web site': 'website', 'landing page': 'landingpage',
        'web app': 'webapp', 'one off': 'oneoff', 'one time': 'oneoff', 'pdf guide': 'guide',
        'pay maya': 'paymaya', 'virtual assistant': 'va', 'virtual assistance': 'va', 'video editing': 'video edit', 'motion graphics': 'mograph',
        'case study': 'casestudy', 'case studies': 'casestudy', 'second brain': 'obsidian',
        'real person': 'human', 'talk to paulo': 'human', 'speak to': 'human', 'get in touch': 'contact',
        'are you a bot': 'botself', 'are you real': 'botself', 'are you ai': 'botself', 'are you human': 'botself',
        'chat gpt': 'chatgpt', 'quote helper': 'quote', 'get a quote': 'quote', 'request a quote': 'quote',
        'what do you need': 'requirements', 'what do i need': 'requirements', 'what should i send': 'requirements',
        'thank you': 'thanks', 'thanks a lot': 'thanks', 'maraming salamat': 'thanks'
    },

    // Single words: shorthand, Taglish and Hiligaynon mapped to an English keyword.
    synonyms: {
        u: 'you', ur: 'your', r: 'are', pls: 'please', plz: 'please', wat: 'what', wht: 'what', hw: 'how', abt: 'about',
        thx: 'thanks', tnx: 'thanks', ty: 'thanks', tysm: 'thanks', salamat: 'thanks', slmt: 'thanks', dghang: 'thanks',
        hm: 'price', hmp: 'price', magkano: 'price', mgkano: 'price', magkanu: 'price', presyo: 'price', pila: 'price', tagpila: 'price',
        sweldo: 'salary', sahod: 'salary', singil: 'charge',
        bayad: 'payment', bayaran: 'payment', magbayad: 'payment',
        kailan: 'when', sano: 'when', tagal: 'long', katagal: 'long', mabilis: 'fast', madali: 'quick', agad: 'asap', dali: 'quick',
        bukas: 'tomorrow', ngayon: 'today', subong: 'today',
        pwede: 'can', puwede: 'can', pede: 'can', pwd: 'can', puede: 'can', mahimo: 'can',
        gawa: 'make', gumawa: 'make', gawin: 'make', magpagawa: 'make', himo: 'make',
        trabaho: 'work', oras: 'hours', libre: 'free',
        kumusta: 'hello', musta: 'hello', kamusta: 'hello', maayong: 'hello', hoy: 'hello',
        halimbawa: 'example', ehemplo: 'example',
        saan: 'where', asan: 'where', diin: 'where', taga: 'from',
        sino: 'who', ano: 'what', paano: 'how', pano: 'how',
        vid: 'video', vids: 'video', vidz: 'video', reels: 'reel', clip: 'video', clips: 'video',
        ppt: 'deck', pptx: 'deck', slides: 'deck', slide: 'deck', slideshow: 'deck', powerpoint: 'deck', presentation: 'deck', presentations: 'deck',
        docx: 'word', ms: 'word', msword: 'word',
        cv: 'resume', résumé: 'resume', resumé: 'resume',
        site: 'website', webpage: 'website', websites: 'website', landingpage: 'website', webapp: 'website',
        fb: 'facebook', messanger: 'messenger', msg: 'message', dm: 'message', pm: 'message',
        gpt: 'chatgpt', openai: 'chatgpt', bot: 'botself', robot: 'botself',
        maya: 'paymaya'
    },

    // Words ignored by the typo corrector (they are too short or too common).
    stopwords: ['the', 'a', 'an', 'is', 'are', 'am', 'be', 'do', 'does', 'did', 'you', 'your', 'i', 'me', 'my', 'to', 'for', 'of',
        'and', 'or', 'can', 'could', 'would', 'will', 'please', 'po', 'ba', 'naman', 'ng', 'na', 'ang', 'sa', 'mga', 'yung', 'lang',
        'din', 'rin', 'ko', 'si', 'kay', 'nga', 'gid', 'man', 'ka', 'mo', 'ikaw', 'ko', 'it', 'this', 'that', 'in', 'on', 'with',
        'if', 'so', 'we', 'us', 'our', 'have', 'has', 'any', 'some', 'there', 'he', 'his', 'him', 'paulo', 'paulos', 'jp', 'jhon',
        'hi', 'hey', 'hello', 'ok', 'okay', 'pa', 'na', 'ito', 'iyan', 'yan', 'yun', 'kag', 'sang', 'ni'],

    /* ---------------- Services (topics) ----------------
       Asking about a service together with an aspect ("how long for a deck?")
       builds the answer from these fields. */
    services: [
        {
            id: 'va', short: 'Virtual assistance', name: 'Virtual assistance', noun: 'VA work', studio: false,
            k: { va: 4, virtual: 2, assistant: 2, assistance: 2, admin: 3, inbox: 3, emails: 2, calendar: 3, scheduling: 3, schedule: 1.5,
                 meetings: 2, expense: 3, expenses: 3, bills: 2, tracker: 2, trackers: 2, sop: 2, sops: 2, gmail: 2, outlook: 2,
                 secretary: 3, executive: 2, data: 1, entry: 1, followups: 2, excel: 1.5, sheets: 1.5, spreadsheet: 3, spreadsheets: 3 },
            overview: 'As your virtual assistant, Paulo handles:<ul><li>Inbox triage, drafting and follow-ups</li><li>Calendar and meeting scheduling across US/UK hours</li><li>Expense and bill tracking in Sheets or Excel</li><li>SOPs, trackers and tidy file systems</li></ul>Tools: Gmail, Outlook, Google Workspace, Microsoft 365, Calendly, Notion and Slack.',
            timing: 'VA work is ongoing rather than a fixed package. Paulo is available <b>full-time, 40+ hours a week</b>, and open to US and UK shifts. Part-time and one-off admin projects work too. Hours and start date are agreed directly with him.',
            files: 'You get the working files in your own tools: trackers in Sheets or Excel, SOPs as documents, and a tidy folder system.',
            revisions: 'VA work is ongoing, so changes are part of the job. You agree the routine and reporting with Paulo at the start.',
            samples: 'Three VA samples you can open right now:<ul><li>[[file:freelance/samples/pdf/Virtual_Assistant_Client_Onboarding_Kit.pdf|Virtual Assistant Client Onboarding Kit]] (PDF)</li><li>[[file:freelance/samples/docx/Inbox_and_Calendar_Management_SOP.pdf|Inbox and Calendar Management SOP]] (Word, as PDF)</li><li>[[file:freelance/samples/pdf/Remote_Work_Security_Checklist.pdf|Remote Work Security Checklist]] (PDF)</li></ul>The [[case:case-ops|knowledge ops and admin case study]] shows how he sets up admin systems.',
            drivers: 'hours per week, which tasks, and which tools you use',
            engagement: true
        },
        {
            id: 'web', short: 'Website', name: 'Frontend web development', noun: 'a website', studio: false,
            k: { website: 4, web: 3, frontend: 4, developer: 2, html: 3, css: 3, javascript: 3, js: 2, webdev: 4, github: 1, pages: 1,
                 seo: 1.5, speed: 1.5, accessibility: 2, responsive: 2, portfolio: 1, microsite: 3, coding: 2, code: 2, programmer: 2 },
            overview: 'Paulo builds fast, accessible static sites and small web apps that work on a budget Android phone first:<ul><li>Landing pages, portfolios and microsites</li><li>Responsive layouts with dark and light themes</li><li>Offline-first web apps with local storage</li><li>Accessibility and page-speed fixes, GitHub Pages deploys</li></ul>Stack: HTML, CSS, JavaScript, IndexedDB, Git and GitHub Pages. This site is one example. He built it by hand.',
            timing: 'Web projects don\'t have a fixed package, so the delivery date comes with your quote after a short brief. You get a scope, a price and a date before any work starts.',
            files: 'You get the full source code (HTML, CSS and JavaScript), and he can deploy it to GitHub Pages for you.',
            revisions: 'Revision rounds for web projects are agreed in your quote, along with the scope and the date.',
            samples: 'The best web sample is the site you\'re on: read the [[case:case-site|"This portfolio" case study]] for how it was built, or see the code on [[github]].',
            drivers: 'number of pages or features, content readiness and deadline',
            engagement: true
        },
        {
            id: 'video', short: 'Video edit', name: 'Motion and video editing', noun: 'a video edit', studio: true,
            k: { video: 4, edit: 2, editing: 3, editor: 3, reel: 4, motion: 3, mograph: 3, graphics: 2, tiktok: 3, youtube: 3, shorts: 3,
                 caption: 3, captions: 3, subtitles: 3, footage: 3, kinetic: 2, typography: 1.5, animation: 2, intro: 1.5, vlog: 3, ads: 1.5,
                 lufs: 2, audio: 1, color: 1.5, colour: 1.5, grading: 2 },
            overview: 'Paulo edits short-form reels and simple long-form videos from your footage: kinetic titles, hand-checked captions, colour grading and audio mastered to −14 LUFS for social. He also does motion graphics and kinetic typography.',
            packages: [
                { name: 'Short', days: '2–3', items: ['One reel up to 60 seconds', 'Captions checked by hand', 'Music and −14 LUFS audio', '1 revision round'], rounds: 1 },
                { name: 'Series', days: '4–6', items: ['Up to 4 reels from one shoot, or one edit up to 5 minutes', 'Kinetic titles and captions', 'Vertical and horizontal exports', '2 revision rounds'], rounds: 2 }
            ],
            files: 'Video comes as <b>MP4 with SRT captions</b>, in vertical and/or horizontal exports, named and organised in one folder.',
            samples: 'Watch the [[reels]] on the homepage: a Google Search motion study, the "Are you ready, STI\'ers?" event hype edit, a personal motion reel and the City Memories cinematic piece. The [[case:case-video|AI short-form video case study]] shows the pipeline behind them.',
            drivers: 'number and length of videos, and how much motion work they need'
        },
        {
            id: 'automation', short: 'AI automation', name: 'AI workflow automation', noun: 'an automation', studio: false,
            k: { automation: 4, automate: 4, automations: 4, automating: 4, n8n: 4, workflow: 3, workflows: 3, ai: 1.5, python: 3, script: 2,
                 scripts: 2, pipeline: 3, pipelines: 3, obsidian: 3, whisper: 2, zapier: 2, integration: 2, integrations: 2, repetitive: 2, chatbot: 2 },
            overview: 'Paulo turns repetitive tasks into pipelines you can run again tomorrow:<ul><li>n8n workflows between your apps</li><li>AI-assisted content and video pipelines</li><li>Python scripts for batch documents and media</li><li>Searchable knowledge bases in Obsidian</li></ul>The [[workflows]] section shows three pipelines he built and uses.',
            timing: 'Automation projects don\'t have a fixed package, so the delivery date comes with your quote after a short brief. For an ongoing role it\'s part of his full-time hours.',
            files: 'You get the working workflow or script plus notes on how to run it again.',
            revisions: 'Changes and rounds for automation work are agreed in your quote.',
            samples: 'See the [[workflows]] section (short-form video, document and deck factory, knowledge and admin ops) and the [[case:case-ops|knowledge ops case study]].',
            drivers: 'which apps need to connect and how many steps the workflow has',
            engagement: true
        },
        {
            id: 'decks', short: 'Deck', name: 'Presentation decks', noun: 'a deck', studio: true,
            k: { deck: 4, decks: 4, pitch: 2, keynote: 2, training: 1.5, morph: 3, template: 1, templates: 1, speaker: 1.5, canva: 1 },
            overview: '16:9 PowerPoint decks for pitches, trainings, reports and events, built on slide masters so new slides stay on-brand. Charts from your data, Morph transitions, and you get PPTX + PDF.',
            packages: [
                { name: 'Essential', days: '2–3', items: ['Up to 12 slides from your outline', 'Clean theme with consistent layouts', 'Icons and simple charts', '1 revision round'], rounds: 1 },
                { name: 'Signature', days: '4–6', items: ['Up to 25 slides', 'Custom theme and slide masters', 'Charts built from your data, Morph transitions', 'Speaker-notes cleanup', '2 revision rounds'], rounds: 2 }
            ],
            files: 'Decks come as <b>PPTX and PDF</b>, named and organised in one folder.',
            samples: 'Four 10-slide sample business decks (16:9), all for fictional companies:<ul><li>[[file:freelance/samples/pptx/Tandem_Seed_Pitch_Deck.pptx|Tandem: Seed Pitch Deck]]</li><li>[[file:freelance/samples/pptx/Inbox_to_Zero_Team_Training.pptx|Inbox to Zero: Team Training]]</li><li>[[file:freelance/samples/pptx/Harbor_and_Pine_Q3_Operations_Review.pptx|Harbor and Pine: Q3 Operations Review]]</li><li>[[file:freelance/samples/pptx/Lumen_Notes_Launch_Night_Run_of_Show.pptx|Lumen Notes 2.0: Launch Night Run of Show]]</li></ul>Previews are in the [[samples]].',
            drivers: 'number of slides, charts and how custom the theme is'
        },
        {
            id: 'pdfs', short: 'PDF or guide', name: 'Studio PDFs and guides', noun: 'a PDF or guide', studio: true,
            k: { pdf: 4, pdfs: 4, guide: 3, guides: 3, handbook: 3, handbooks: 3, brochure: 3, brochures: 3, ebook: 3, checklist: 2,
                 onboarding: 1.5, program: 1.5, programs: 1.5, layout: 2, flyer: 2, kit: 1.5, print: 1.5, magazine: 2, newsletter: 2 },
            overview: 'Handbooks, onboarding kits, checklists, brochures and event programs with editorial layouts that read well on screen and in print: cover and interior layout, tables and diagrams, print and screen PDFs.',
            packages: [
                { name: 'Essential', days: '3–4', items: ['Up to 8 pages', 'Cover and interior layout', 'Screen-ready PDF plus source', '1 revision round'], rounds: 1 },
                { name: 'Signature', days: '5–8', items: ['Up to 24 pages', 'Diagrams, tables and callouts', 'Print and screen versions', '2 revision rounds'], rounds: 2 }
            ],
            files: 'Layouts come as <b>PDF plus the editable source</b>, with print and screen versions in Signature.',
            samples: 'PDF samples you can open:<ul><li>[[file:freelance/samples/pdf/Paulo_Creative_Studio_Services_Guide.pdf|Services and Process Guide]] (6-page brochure)</li><li>[[file:freelance/samples/pdf/APA_7_Formatting_Quick_Reference.pdf|APA 7 Formatting Quick Reference]]</li><li>[[file:freelance/samples/pdf/Virtual_Assistant_Client_Onboarding_Kit.pdf|VA Client Onboarding Kit]]</li><li>[[file:freelance/samples/pdf/Remote_Work_Security_Checklist.pdf|Remote Work Security Checklist]]</li></ul>',
            drivers: 'page count and how many tables or diagrams it needs'
        },
        {
            id: 'word', short: 'Word / APA / proofread', name: 'Word formatting, APA and proofreading', noun: 'Word formatting', studio: true,
            k: { word: 4, format: 3, formatting: 4, apa: 4, apa7: 4, proofread: 4, proofreading: 4, proofreader: 4, grammar: 3, spelling: 2,
                 toc: 3, contents: 1.5, citations: 2, references: 2, styles: 1.5, heading: 2, headings: 2, tracked: 3, editing: 0.5, report: 1.5, reports: 1.5, document: 1, documents: 1 },
            overview: 'Your document set up the way Word is meant to work: heading styles, an automatic table of contents, captions and references, APA 7 or your house style, plus a tracked-changes proofread so you approve every edit.',
            packages: [
                { name: 'Format', days: '1–2', items: ['Up to 40 pages', 'Heading styles and automatic table of contents', 'Page numbers, headers, captions, references', 'APA 7 or your house style'], rounds: 1 },
                { name: 'Format + proofread', days: '2–4', items: ['Everything in Format', 'Grammar, spelling, punctuation and consistency', 'Tracked changes so you approve every edit', 'Clean and tracked DOCX plus PDF'], rounds: 1 }
            ],
            files: 'Documents come as <b>DOCX and PDF</b>. With a proofread you get a clean DOCX and a tracked-changes DOCX.',
            samples: 'Open the [[file:freelance/samples/docx/Inbox_and_Calendar_Management_SOP.pdf|Inbox and Calendar Management SOP]] (a Word file built with styles, an automatic TOC and page-number fields) and the [[file:freelance/samples/pdf/APA_7_Formatting_Quick_Reference.pdf|APA 7 Formatting Quick Reference]].',
            drivers: 'page count and whether you want a proofread',
            ownContent: true
        },
        {
            id: 'resume', short: 'Resume', name: 'Resumes and cover letters', noun: 'a resume', studio: true,
            k: { resume: 4, resumes: 4, coverletter: 4, ats: 4, application: 1.5, applicant: 1.5, linkedin: 1 },
            overview: 'Clean, ATS-friendly resumes rebuilt from your real experience, with a matching cover letter layout. DOCX + PDF.',
            packages: [
                { name: 'Resume', days: '1–2', items: ['One- or two-page resume from your details', 'ATS-friendly structure', 'DOCX and PDF', '1 revision round'], rounds: 1 },
                { name: 'Resume + cover letter', days: '2–3', items: ['Everything in Resume', 'Matching cover letter layout', 'Proofread of your letter text', '2 revision rounds'], rounds: 2 }
            ],
            files: 'Resumes come as <b>DOCX and PDF</b>.',
            samples: 'Open the [[file:freelance/samples/pdf/Resume_and_Cover_Letter_Template_Pack.pdf|Resume and Cover Letter Template Pack]]: two ATS-friendly layouts and a matching letter, shown with clearly labelled sample details.',
            drivers: 'one or two pages, and whether you need a cover letter'
        }
    ],

    /* ---------------- Aspects ----------------
       Questions about one side of a service. Matched alone they give the
       general answer (a); matched with a service they use that service's data. */
    aspects: [
        { id: 'rates', label: 'Rates', chip: 'How much for {noun}?',
          k: { price: 4, prices: 4, pricing: 4, rate: 4, rates: 4, cost: 4, costs: 4, fee: 4, fees: 4, budget: 3, charge: 3, salary: 4,
               hourly: 4, expensive: 3, cheap: 3, affordable: 3, usd: 2, php: 2, peso: 2, pesos: 2, dollar: 2, dollars: 2, discount: 3, monthly: 1.5, month: 1.5, per: 0.5 },
          a: function (J) {
              var names = { va: 'Virtual assistance', web: 'Frontend web development', video: 'Motion and video editing', automation: 'AI workflow automation', docs: 'Document and deck design' };
              if (J && (J.anyHome() || J.anyStudio())) {
                  var rows = Object.keys(names).map(function (id) {
                      var r = J.homeRate(id);
                      return r ? '<li><b>' + names[id] + '</b>: from ' + J.fmt(r) + (r.unit ? ' ' + r.unit : '') + '</li>' : '';
                  }).join('');
                  return (rows ? 'Starting prices:<ul>' + rows + '</ul>' : '') +
                      (J.anyStudio() ? 'Studio packages show their own "From" prices in the [[packages]]. ' : '') +
                      'Your exact price comes in your quote, with the <b>scope and delivery date</b>, before any work starts.<br><br>Tap <b>Get a quote</b> and I\'ll write your quote request in under a minute.';
              }
              return 'Paulo doesn\'t publish fixed prices. Every project is quoted after a short brief, so you get a <b>scope, a price and a delivery date</b> before any work starts. For full-time or part-time roles, the rate is agreed directly with him.<br><br>Tap <b>Get a quote</b> and I\'ll write your quote request in under a minute.';
          },
          quote: true },
        { id: 'turnaround', label: 'Turnaround', chip: 'How long does {noun} take?',
          k: { turnaround: 4, fast: 2, quick: 2, quickly: 2, long: 1.5, deadline: 3, deadlines: 3, days: 2, day: 1.5, delivery: 3, deliver: 2,
               timeline: 3, when: 0.6, tomorrow: 2, today: 1.5, eta: 3, date: 2.5, dates: 2.5, week: 1 },
          a: 'Typical studio turnaround, in <b>working days</b> from when your content is complete and the quote is confirmed:<ul><li>Decks: 2–3 (Essential) or 4–6 (Signature)</li><li>PDFs and guides: 3–4 or 5–8</li><li>Word formatting: 1–2, or 2–4 with a proofread</li><li>Resumes: 1–2, or 2–3 with a cover letter</li><li>Video: 2–3 for a short reel, 4–6 for a series</li></ul>Web and automation projects get a date in their quote. A 24-hour rush is available on request.' },
        { id: 'revisions', label: 'Revisions', chip: 'How many revisions for {noun}?',
          k: { revision: 4, revisions: 4, changes: 1.4, change: 1, rounds: 3, round: 2, feedback: 2, redo: 3, fix: 1, unhappy: 2, satisfied: 2 },
          a: 'Revision rounds are set by the package. Most include 1 round, and the bigger ones (Signature decks and PDFs, Resume + cover letter, video Series) include 2. A tracked-changes proofread lets you approve every edit, and you can comment on the PDF or send a short list.' },
        { id: 'files', label: 'Files you get', chip: 'What files do I get for {noun}?',
          k: { files: 4, file: 2, editable: 4, source: 3, deliverables: 4, deliverable: 4, formats: 2.5, srt: 3, mp4: 2, receive: 2, own: 1, ownership: 3, export: 2, exports: 2 },
          a: 'You always get editable files: decks as <b>PPTX and PDF</b>, documents as <b>DOCX and PDF</b>, layouts as <b>PDF plus source</b>, and video as <b>MP4 with SRT captions</b>. Everything is named and organised in one folder.' },
        { id: 'samples', label: 'Samples', chip: 'Can I see samples for {noun}?',
          k: { sample: 4, samples: 4, example: 4, examples: 4, previous: 2, projects: 2, proof: 2, show: 1.5, see: 1, portfolio: 1.5, past: 2, works: 1.5, output: 1.5, outputs: 1.5 },
          a: 'Everything is real, with no invented clients or results:<ul><li>[[work]]: four case studies with the process behind them</li><li>[[reels]]: motion and video edits</li><li>[[samples]]: 11 decks, PDFs, Word, resume and video samples you can open or download</li></ul>Tell me a service (like "deck samples") and I\'ll list the exact files.' },
        { id: 'packages', label: 'What\'s included', chip: 'What\'s included in {noun}?',
          k: { package: 4, packages: 4, include: 3, included: 3, includes: 3, inclusions: 3, scope: 2.5, essential: 3, signature: 3, tier: 3, tiers: 3, plan: 1.5, plans: 2, options: 2 },
          a: 'Studio packages come in two sizes for each service:<ul><li><b>Decks</b>: Essential (up to 12 slides) or Signature (up to 25)</li><li><b>PDFs</b>: Essential (up to 8 pages) or Signature (up to 24)</li><li><b>Word</b>: Format (up to 40 pages) or Format + proofread</li><li><b>Resumes</b>: Resume, or Resume + cover letter</li><li><b>Video</b>: Short (one reel up to 60 s) or Series</li></ul>Ask about one (like "what\'s in Signature deck?") or see the [[packages]].' }
    ],

    /* ---------------- General questions ---------------- */
    intents: [
        { id: 'greet', k: { hello: 3, hi: 3, hey: 3, morning: 1.5, afternoon: 1.5, evening: 1.5, yo: 1.5, sup: 1, good: 0.5 },
          a: 'Hi! I can answer questions about Paulo\'s services, turnaround, samples, payment and availability, or write a quote request for you. What do you need?',
          next: ['services', 'quote', 'availability', 'samples'] },

        { id: 'services', k: { service: 3, services: 3, offer: 3, offers: 3, skills: 2.5, skill: 2.5, specialize: 2, specialty: 2, expertise: 2.5, help: 1, what: 0.3, make: 0.5, everything: 1 },
          p: ['what do you do', 'what can you do', 'what services', 'what you offer'],
          a: 'Paulo offers five services, alone or as a full-time mix:<ul><li><b>Virtual assistance</b>: inbox, calendar and admin</li><li><b>Frontend web development</b>: fast static sites and small web apps</li><li><b>Motion and video editing</b>: reels, motion graphics, captions</li><li><b>AI workflow automation</b>: n8n, Python, AI pipelines</li><li><b>Document and deck design</b>: decks, PDFs, Word, resumes</li></ul>Tap one below to learn more.',
          next: ['svc:va', 'svc:web', 'svc:video', 'svc:automation', 'docs'] },

        { id: 'docs', k: { design: 1.5, designer: 2, documents: 2, document: 2, docs: 3, doc: 2, studio: 3, creative: 1.5, layout: 1 },
          p: ['document design', 'creative studio', 'deck design'],
          a: 'Document work runs through Paulo\'s [[studio]]:<ul><li>Presentation decks (PPTX + PDF)</li><li>Studio PDFs and guides</li><li>Word formatting, APA 7 and tracked-changes proofreading</li><li>Resumes and cover letters</li><li>Video edits</li></ul>It\'s design and formatting of <b>your own content</b> only, never ghostwriting.',
          next: ['svc:decks', 'svc:pdfs', 'svc:word', 'svc:resume'] },

        { id: 'availability', k: { available: 4, availability: 4, hours: 2.5, fulltime: 4, parttime: 4, shift: 3, shifts: 3, timezone: 3, overlap: 3,
               start: 1.5, now: 1, open: 1.5, est: 2.5, pst: 2.5, cst: 2.5, gmt: 2.5, night: 2, nightshift: 3, graveyard: 3, us: 1.5, uk: 1.5, australia: 1.5, hire: 1, busy: 2, schedule: 1, weekly: 1 },
          p: ['are you available', 'when can you start', 'can you start', 'are you free', 'taking new projects'],
          a: 'Paulo is available <b>full-time, 40+ hours a week</b>, from Bacolod City, Philippines (UTC+8), and open to <b>US and UK shifts</b>. Right now it\'s {{time}} in Bacolod. You can hire him full-time, part-time or for a one-off project, and he has no class schedule.',
          next: ['quote', 'rates', 'services', 'contact'] },

        { id: 'payment', k: { pay: 4, payment: 4, payments: 4, paymaya: 5, gcash: 4, paypal: 4, wise: 3, bank: 3, invoice: 3, invoices: 3, method: 2, methods: 2,
               deposit: 3, downpayment: 4, upfront: 3, card: 2, credit: 1.5, transfer: 2, crypto: 2, remitly: 3, western: 2 },
          a: 'Paulo uses <b>PayMaya (Maya)</b> for clients in the Philippines. He doesn\'t use GCash. Other methods can be arranged for international clients. The amount, method and timing are written into your quote before any work starts.',
          next: ['quote', 'process', 'rates'] },

        { id: 'policy', k: { essay: 5, essays: 5, thesis: 5, research: 2.5, homework: 5, assignment: 5, assignments: 5, exam: 5, exams: 5, quiz: 5,
               quizzes: 5, coursework: 5, ghostwrite: 6, ghostwriting: 6, ghostwriter: 6, class: 2, classes: 2, capstone: 4, dissertation: 5,
               plagiarism: 4, paraphrase: 4, paraphrasing: 4, reaction: 2, reflection: 3, module: 2, modules: 2, graded: 4, chapter: 2 },
          p: ['write my', 'do my', 'take my', 'write the', 'write an essay', 'answer my'],
          // Used instead of (a) when the question is about formatting a paper, not writing it.
          aFormat: 'Formatting and proofreading a paper <b>you wrote yourself</b>: yes. Paulo can set it up to APA 7 or your school\'s guide with heading styles, an automatic table of contents and a tracked-changes proofread you approve. Writing or rewriting it: no, and if your school limits outside editing, check with your instructor first.',
          a: 'No. Paulo designs, formats and proofreads content <b>you wrote yourself</b>. He doesn\'t write theses, research papers, essays or graded coursework, take quizzes, exams or classes, or invent data, sources or credentials. See the [[policy]].',
          next: ['students', 'svc:word', 'svc:decks'] },

        { id: 'students', k: { student: 4, students: 4, school: 2.5, college: 2.5, university: 2.5, teacher: 2, instructor: 2, professor: 2, org: 1.5, organisation: 1.5, organization: 1.5 },
          a: 'Students are welcome for formatting work they wrote themselves to APA 7 or their school\'s guide, a tracked-changes proofread, a resume, or a deck for a non-graded event or organisation. If your school limits outside editing, check with your instructor first.',
          next: ['svc:word', 'svc:resume', 'policy'] },

        { id: 'rush', k: { rush: 5, urgent: 5, asap: 4, emergency: 4, express: 4, overnight: 4, tonight: 3 },
          p: ['24 hour', '24 hours', 'same day', 'right now', 'as soon as possible'],
          a: 'A <b>24-hour rush</b> is available on request, depending on scope and schedule. Ask before you book: message Paulo with your deadline, or tap <b>Get a quote</b> and choose "As soon as possible".',
          next: ['quote', 'turnaround', 'contact'] },

        { id: 'requirements', k: { requirements: 4, need: 1.5, prepare: 3, send: 1, provide: 2, materials: 3, content: 2, outline: 2, brief: 2 },
          p: ['what do you need', 'what to send', 'what to prepare'],
          a: 'To start, send:<ul><li>Your content (outline, draft, data or footage)</li><li>Who it\'s for</li><li>Any brand or style rules</li><li>Your deadline</li></ul>Turnaround counts from when your content is complete. The quote helper below collects all of this for you.',
          next: ['quote', 'process', 'turnaround'] },

        { id: 'process', k: { process: 4, steps: 3, step: 2, begin: 2.5, onboarding: 2, how: 0.5, works: 1, order: 2, book: 2.5, booking: 2.5, hire: 2, hiring: 2, procedure: 3 },
          p: ['how does it work', 'how do i start', 'get started', 'how to hire', 'how do i hire', 'how to order', 'how do i order'],
          a: 'Five steps:<ol><li><b>Brief</b>: what you need, your deadline and content</li><li><b>Quote</b>: scope, price and date. Work starts when you confirm</li><li><b>First draft</b>: a complete version, so feedback is concrete</li><li><b>Revisions</b>: rounds set by your package</li><li><b>Delivery</b>: editable source files plus exports</li></ol>',
          next: ['quote', 'requirements', 'payment'] },

        { id: 'quote', k: { quote: 5, quotation: 5, estimate: 4, inquiry: 4, inquire: 4, enquiry: 4, proposal: 3, avail: 2 },
          action: 'quote' },

        { id: 'tools', k: { tools: 4, tool: 3, software: 4, stack: 4, apps: 2, programs: 2.5, canva: 2, notion: 2, excel: 2, sheets: 2, ffmpeg: 3,
               premiere: 3, aftereffects: 3, capcut: 3, photoshop: 3, davinci: 3, slack: 2, calendly: 2, windows: 1.5, mac: 2, laptop: 1 },
          a: 'Paulo\'s toolbelt: Google Workspace, Microsoft 365 (Word, Excel, PowerPoint), n8n, Python, Obsidian, FFmpeg, Whisper, HTML/CSS/JavaScript, GitHub, Calendly, Notion and Slack. He works on Windows 11 and tests everything on Android. If you need a tool that isn\'t listed, ask him directly.',
          next: ['services', 'workflows', 'quote'] },

        { id: 'location', p: ['what time is it', 'time is it there', 'time there', 'oras na', 'your time now'], k: { where: 2.5, located: 4, location: 4, based: 4, country: 3, philippines: 3, bacolod: 3, city: 1, from: 1, live: 1.5, filipino: 3, pinoy: 3 },
          a: 'Paulo is based in <b>Bacolod City, Philippines</b> (UTC+8) and works remotely with clients anywhere, including on US and UK hours. Right now it\'s {{time}} there.',
          next: ['availability', 'payment', 'quote'] },

        { id: 'about', k: { who: 2, about: 2, experience: 3.5, background: 4, education: 4, degree: 4, studied: 3, study: 2, bsit: 4, qualifications: 4,
               qualified: 3, years: 1.5, age: 2, student: 1, yourself: 3, bio: 4, intro: 1, introduce: 3, credentials: 2, sti: 2 },
          p: ['who is', 'tell me about', 'about you', 'about yourself', 'are you a student', 'still a student', 'still studying', 'still in school'],
          a: 'Paulo started in motion graphics, then moved into frontend code and automating work with Python, n8n and AI tools. Today he works full-time for clients as a VA, web developer, video editor and document designer.<br><br><b>Education:</b> BS Information Technology (2nd-Year Coursework Completed), STI West Negros University, with a foundation in data structures and algorithms (Java), human-computer interaction and platform technologies. He has no class schedule. Here\'s his [[resume]].',
          next: ['services', 'samples', 'availability'] },

        { id: 'paulo-cv', k: {}, p: ['your resume', 'paulo resume', 'his resume', 'download resume', 'see resume', 'your cv', 'his cv', 'paulo cv'],
          a: 'Here\'s Paulo\'s [[resume]].', next: ['about', 'services', 'contact'] },

        { id: 'workflows', k: { workflows: 2, pipelines: 2, automations: 1.5, built: 1 },
          p: ['how the automations', 'which workflows', 'show workflows'],
          a: 'Three pipelines Paulo built and uses (see [[workflows]]):<ul><li><b>Short-form video</b>: script → AI scenes → Whisper captions → kinetic type → FFmpeg master at −14 LUFS</li><li><b>Document and deck factory</b>: client content → Python → HTML/CSS templates → DOCX, PDF and Morph-ready PPTX</li><li><b>Knowledge and admin ops</b>: notes → Obsidian → n8n triggers → Sheets and admin in Workspace or M365</li></ul>',
          next: ['svc:automation', 'casestudies', 'quote'] },

        { id: 'casestudies', k: { casestudy: 5, cases: 3, case: 3, project: 1 },
          a: 'Four case studies, each with the problem, process and result:<ul><li>[[case:case-video|AI short-form video pipeline]]</li><li>[[case:case-docs|Automated document and deck studio]]</li><li>[[case:case-ops|AI knowledge ops and admin automation]]</li><li>[[case:case-site|This portfolio]]</li></ul>',
          next: ['samples', 'workflows', 'quote'] },

        { id: 'this-site', p: ['this website', 'this site', 'this portfolio', 'built this', 'made this', 'how was this', 'who made', 'how did you make'],
          k: { webgl: 4, globe: 3, lanyard: 3, physics: 3, particles: 3 },
          a: 'Paulo hand-built this site in pure HTML, CSS and JavaScript on GitHub Pages, with no framework. The hanging ID card runs on a custom spring-physics simulation, and the particle globe is raw WebGL that adapts its quality to stay smooth on Android. Read the [[case:case-site|full case study]] or see the code on [[github]].',
          next: ['svc:web', 'quote', 'samples'] },

        { id: 'botself', k: { botself: 6, chatgpt: 5, claude: 3, gemini: 3, artificial: 2, llm: 4, assistant: 0.5 },
          p: ['who are you', 'what are you', 'is this ai', 'is this a bot', 'am i talking'],
          a: 'I\'m a small assistant built into Paulo\'s site. I answer only from information he has published here, I run entirely in your browser, and nothing you type is sent anywhere. For anything I can\'t answer, Paulo replies personally on Messenger.',
          next: ['services', 'quote', 'contact'] },

        { id: 'call', k: { call: 4.5, calls: 4.5, interview: 4, zoom: 4, gmeet: 4, meet: 3, videocall: 5, calendly: 4, appointment: 4, discovery: 2 },
          p: ['book a call', 'schedule a call', 'video call', 'quick call', 'set a meeting', 'book a meeting', 'schedule a meeting', 'can we talk', 'google meet', 'discovery call', 'intro call'],
          a: function (J) {
              var note = (window.JP_CONFIG && window.JP_CONFIG.bookingNote) || 'a short intro call';
              if (J && J.booking()) return 'Yes! Pick a time that suits you on Paulo\'s [[booking]] (' + note.charAt(0).toLowerCase() + note.slice(1) + '). Times are shown in your own time zone. Bacolod is on UTC+8, and right now it\'s {{time}} there.';
              return 'Yes, Paulo is happy to talk first. Message him on [[messenger]] with a few times that work for you and your time zone, and he\'ll set it up. Right now it\'s {{time}} in Bacolod (UTC+8).';
          },
          next: ['quote', 'availability', 'contact'] },

        { id: 'contact', k: { contact: 4, reach: 3, message: 2.5, messenger: 4, email: 3, talk: 3, chat: 1, human: 4, person: 2, call: 2.5,
               facebook: 3, interview: 3, meet: 2, meeting: 1, zoom: 2.5, phone: 2.5, number: 1.5, whatsapp: 3, viber: 3, telegram: 3, linkedin: 3, social: 2, reply: 1.5, respond: 1.5 },
          a: 'Messenger is the fastest way to reach Paulo ([[messenger]]). You can also email [[email]], find him on [[facebook]] or use the [[inquire]]. He replies with a plan.',
          handoff: true, next: ['call', 'quote', 'availability'] },

        { id: 'unlisted', k: { nda: 5, confidential: 4, confidentiality: 4, contract: 4, agreement: 3, trial: 4, test: 2.5, upwork: 5, onlinejobs: 5, fiverr: 5,
               freelancer: 2, internet: 4, wifi: 4, backup: 3, equipment: 4, refund: 5, refunds: 5, guarantee: 4, weekend: 4, weekends: 4, holiday: 4,
               holidays: 4, response: 3, sunday: 3, saturday: 3, language: 3, languages: 3, english: 3, tagalog: 3, hiligaynon: 3, references: 3, benefits: 3, insurance: 3, team: 2, agency: 2 },
          p: ['fast can you reply', 'fast do you reply', 'fast you reply', 'response time', 'reply time', 'fast to reply'],
          a: 'Good question, but that isn\'t covered on Paulo\'s site, so I won\'t guess. Message Paulo and he\'ll answer it directly. I\'ll copy your question so you can paste it.',
          handoff: true, next: ['contact', 'quote', 'availability'] },

        { id: 'other-service', k: { logo: 5, logos: 5, branding: 4, illustration: 4, illustrator: 4, wordpress: 4, shopify: 4, wix: 4, ios: 4,
               flutter: 4, kotlin: 4, swift: 3, photography: 4, photographer: 4, voiceover: 4, translation: 4, translate: 4, bookkeeping: 4,
               accounting: 4, accountant: 4, telemarketing: 5, coldcalling: 5, cold: 2, calling: 1.5, sales: 2, ecommerce: 3, mobileapp: 4, game: 3, games: 3 },
          p: ['mobile app', 'android app', 'social media manager', 'cold call'],
          a: 'That isn\'t one of the five services listed on Paulo\'s site, so I can\'t promise it. He offers virtual assistance, frontend web development, motion and video editing, AI workflow automation, and document and deck design. If your project is close to one of these, message him and ask.',
          handoff: true, next: ['services', 'contact', 'quote'] },

        { id: 'thanks', k: { thanks: 4, thank: 4, great: 1.5, awesome: 1.5, cool: 1.5, nice: 1.5, perfect: 1.5, bye: 2, goodbye: 2 },
          a: 'You\'re welcome! When you\'re ready, tap <b>Get a quote</b> and I\'ll write your request, or message Paulo directly.',
          handoff: true, next: ['quote', 'contact'] }
    ],

    /* ---------------- Starter chips per page ---------------- */
    starters: {
        home: ['services', 'rates', 'quote', 'turnaround', 'availability', 'samples'],
        studio: ['packages', 'turnaround', 'quote', 'samples', 'payment', 'policy']
    },

    // Chip labels for general topics. svc:<id> chips are built from services.
    chips: {
        services: { label: 'What do you offer?', q: 'What services do you offer?' },
        docs: { label: 'Document design', q: 'Tell me about document design' },
        rates: { label: 'Rates', q: 'How much do you charge?' },
        quote: { label: 'Get a quote', action: 'quote' },
        turnaround: { label: 'Turnaround', q: 'How long does a project take?' },
        availability: { label: 'Availability', q: 'Are you available full-time?' },
        samples: { label: 'Samples', q: 'Can I see examples of your work?' },
        packages: { label: 'Packages', q: 'What packages do you have?' },
        payment: { label: 'Payment', q: 'How do I pay?' },
        policy: { label: 'Do you write essays?', q: 'Will you write my essay?' },
        students: { label: 'Students?', q: 'Can students hire you?' },
        process: { label: 'How it works', q: 'How does it work?' },
        requirements: { label: 'What to send', q: 'What do you need from me to start?' },
        contact: { label: 'Talk to Paulo', q: 'How can I contact Paulo?' },
        call: { label: 'Book a call', q: 'Can we book a call?' },
        about: { label: 'About Paulo', q: 'Tell me about Paulo' },
        workflows: { label: 'Workflows', q: 'Show me the workflows you built' },
        casestudies: { label: 'Case studies', q: 'Show me your case studies' },
        files: { label: 'Files you get', q: 'What files do I get?' },
        revisions: { label: 'Revisions', q: 'How many revisions?' }
    },

    /* ---------------- Quote helper ----------------
       Collects the scope and writes an inquiry. It only shows a "starts
       from" price when Paulo has set one in js/site-config.js. */
    quote: {
        when: ['As soon as possible', 'Within a week', 'Within 2 weeks', 'This month', 'Flexible'],
        engagement: ['Full-time', 'Part-time', 'One-off project'],
        ready: ['Yes, all of it', 'Partly', 'Not yet'],
        priceNote: function (J, Q) {
            var r = J && Q && Q.svc && Q.pkg && J.studioRate(Q.svc.id, Q.pkg.name);
            if (!r && J && Q && Q.svc && !Q.pkg && !Q.svc.packages) r = J.homeRate(Q.svc.id);
            if (r) return 'Price: starts from ' + J.fmt(r) + (r.unit ? ' ' + r.unit : '') + '. Paulo confirms the exact price after he reads your brief.';
            return 'Price: quoted by Paulo after he reads your brief. I won\'t guess a number.';
        },
        payNote: 'Payment: PayMaya (Maya) for clients in the Philippines; other methods by arrangement.',
        rushNote: 'Tight deadline? A 24-hour rush is available on request, depending on scope.'
    }
};
