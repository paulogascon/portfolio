/* ==========================================================================
   "Ask Paulo's AI": the on-site assistant.

   It runs entirely in the browser: no server, no API key, nothing sent
   anywhere. Everything it knows lives in js/assistant-kb.js, written only
   from facts already published on this site. It never invents prices.

   What it does:
   - Understands typos, shorthand and Taglish ("magkano video edit?",
     "hw long 4 a deck") by mapping words to its vocabulary.
   - Combines a service with a question about it ("how long for a resume?").
   - Remembers the service you were just talking about, so "how long?"
     after a deck question answers for decks.
   - Suggests the next likely questions as chips after every answer.
   - Has a quote helper that collects the scope and writes a ready message
     for Messenger or email.

   Include on a page with:
   <script src="js/assistant.js" data-base="" defer></script>
   (data-base="../" from /freelance/)
   The script loads css/assistant.css itself and shows the launcher once the
   styles are in. The knowledge base loads when the browser is idle or when
   the visitor reaches for the launcher, whichever comes first.
   ========================================================================== */
(function () {
    'use strict';

    var doc = document;
    var me = doc.currentScript;
    var BASE = (me && me.getAttribute('data-base')) || '';
    var MESSENGER = 'https://m.me/61593941011028';
    var FACEBOOK = 'https://www.facebook.com/share/1DtC2w4aD1/';
    var GITHUB = 'https://github.com/paulogascon';
    var EMAIL = 'jhonpaulosolsona12@gmail.com';
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var onStudio = /\/freelance\/?/.test(location.pathname);

    /* ------------------------------------------------------------------
       Links: answers use [[tokens]] so the same text works on both pages
       ------------------------------------------------------------------ */
    function home(hash) { return onStudio ? BASE + hash : hash; }
    function studio(hash) { return onStudio ? (hash || './') : BASE + 'freelance/' + hash; }
    function a(href, label, ext, extra) {
        return '<a href="' + href + '"' + (ext ? ' target="_blank" rel="noopener noreferrer"' : '') + (extra || '') + '>' + label + '</a>';
    }
    var LINKS = {
        services: function () { return a(home('#services'), 'Services'); },
        work: function () { return a(home('#work'), 'Selected work'); },
        reels: function () { return a(home('#videos'), 'Reels'); },
        workflows: function () { return a(home('#proof'), 'Workflows'); },
        about: function () { return a(home('#about'), 'About'); },
        contact: function () { return a(home('#contact'), 'contact section'); },
        studio: function () { return a(studio(''), 'Creative Studio'); },
        packages: function () { return a(studio('#packages'), 'studio packages'); },
        samples: function () { return a(studio('#samples'), 'Studio samples'); },
        process: function () { return a(studio('#process'), 'studio process'); },
        inquire: function () { return onStudio ? a('#inquire', 'inquiry builder') : a('#contact', 'inquiry builder'); },
        faq: function () { return a(studio('#faq'), 'studio FAQ'); },
        policy: function () { return a(studio('#policy'), 'studio policy'); },
        resume: function () { return a(BASE + 'assets/resume.pdf', 'one-page résumé (PDF)', true); },
        email: function () { return a('mailto:' + EMAIL, EMAIL); },
        messenger: function () { return a(MESSENGER, 'Messenger', true); },
        facebook: function () { return a(FACEBOOK, 'Facebook', true); },
        github: function () { return a(GITHUB, 'GitHub', true); },
        booking: function () { var u = SITE() && SITE().booking(); return u ? a(u, 'booking page', true, ' data-booking') : a(MESSENGER, 'Messenger', true); }
    };
    // Settings from js/site-config.js (rates, booking link), read through js/site-extras.js
    function SITE() { return window.JP_SITE || null; }
    // KB answers can be plain text or a function that reads the live settings
    function val(x, arg) { return typeof x === 'function' ? x(SITE(), arg) : x; }
    function bacolodTime() {
        try {
            return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila' }).format(new Date());
        } catch (e) { return 'daytime'; }
    }
    function expand(html) {
        return String(html)
            .replace(/\{\{time\}\}/g, bacolodTime)
            .replace(/\[\[(file|case):([^|\]]+)\|([^\]]+)\]\]/g, function (m, kind, target, label) {
                if (kind === 'file') return a(BASE + target, label, true);
                // Case studies are dialogs on the homepage
                return onStudio ? a(BASE + '#work', label) : a('#work', label, false, ' data-pa-case="' + target + '"');
            })
            .replace(/\[\[(\w+)\]\]/g, function (m, key) { return LINKS[key] ? LINKS[key]() : m; });
    }

    /* ------------------------------------------------------------------
       Knowledge base loading
       ------------------------------------------------------------------ */
    var KB = null, kbWaiting = [], kbRequested = false;
    function withKB(fn) {
        if (KB) { fn(); return; }
        kbWaiting.push(fn);
        loadKB();
    }
    function loadKB() {
        if (kbRequested) return;
        kbRequested = true;
        if (window.PAULO_KB) { prepare(window.PAULO_KB); return; }
        var s = doc.createElement('script');
        s.src = BASE + 'js/assistant-kb.js';
        s.async = true;
        s.onload = function () { if (window.PAULO_KB) prepare(window.PAULO_KB); };
        doc.head.appendChild(s);
    }

    /* ------------------------------------------------------------------
       Understanding a question
       ------------------------------------------------------------------ */
    var VOCAB = {}, FUZZY = [], PHRASES = [], SYN = {}, STOP = {}, SVC = {}, ASP = {}, INT = {};

    function prepare(kb) {
        KB = kb;
        SYN = kb.synonyms || {};
        (kb.stopwords || []).forEach(function (w) { STOP[w] = 1; });
        Object.keys(kb.phrases || {}).sort(function (x, y) { return y.length - x.length; }).forEach(function (p) {
            PHRASES.push([new RegExp('(^| )' + p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?= |$)', 'g'), '$1' + kb.phrases[p]]);
        });
        function addVocab(item) { Object.keys(item.k || {}).forEach(function (w) { VOCAB[w] = 1; }); }
        kb.services.forEach(function (s) { SVC[s.id] = s; s.kind = 'service'; addVocab(s); });
        kb.aspects.forEach(function (x) { ASP[x.id] = x; x.kind = 'aspect'; addVocab(x); });
        kb.intents.forEach(function (x) { INT[x.id] = x; x.kind = 'intent'; addVocab(x); });
        Object.keys(SYN).forEach(function (w) { VOCAB[SYN[w]] = 1; });
        // Words the typo corrector may land on: known keywords and known shorthand
        var seen = {};
        Object.keys(VOCAB).concat(Object.keys(SYN)).forEach(function (w) {
            if (w.length >= 4 && !seen[w]) { seen[w] = 1; FUZZY.push(w); }
        });
        kbWaiting.splice(0).forEach(function (fn) { fn(); });
    }

    function clean(s) {
        return String(s).toLowerCase()
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')       // résumé → resume
            .replace(/[’'`]/g, '')
            .replace(/(\d+)\s*(hrs?|hours?)/g, '$1 hours')
            .replace(/[^a-z0-9ñ\s]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }
    function applyPhrases(text) {
        PHRASES.forEach(function (p) { text = text.replace(p[0], p[1]); });
        return text;
    }
    // Damerau–Levenshtein distance with an early exit past `max`
    function dist(x, y, max) {
        var n = x.length, m = y.length;
        if (Math.abs(n - m) > max) return max + 1;
        var d = [];
        for (var i = 0; i <= n; i++) { d[i] = [i]; }
        for (var j = 1; j <= m; j++) d[0][j] = j;
        for (i = 1; i <= n; i++) {
            var rowMin = Infinity;
            for (j = 1; j <= m; j++) {
                var c = x[i - 1] === y[j - 1] ? 0 : 1;
                var v = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
                if (i > 1 && j > 1 && x[i - 1] === y[j - 2] && x[i - 2] === y[j - 1]) v = Math.min(v, d[i - 2][j - 2] + 1);
                d[i][j] = v;
                if (v < rowMin) rowMin = v;
            }
            if (rowMin > max) return max + 1;
        }
        return d[n][m];
    }
    function stem(w) {
        var tries = [];
        if (/ies$/.test(w)) tries.push(w.slice(0, -3) + 'y');
        if (/es$/.test(w)) tries.push(w.slice(0, -2));
        if (/s$/.test(w)) tries.push(w.slice(0, -1));
        if (/ing$/.test(w)) tries.push(w.slice(0, -3), w.slice(0, -3) + 'e');
        if (/ed$/.test(w)) tries.push(w.slice(0, -2), w.slice(0, -1));
        for (var i = 0; i < tries.length; i++) if (VOCAB[tries[i]]) return tries[i];
        return null;
    }
    // One word in → one known word out (or the word itself), plus how sure we are
    function resolveWord(w) {
        if (SYN[w]) return { w: SYN[w], f: 1 };
        if (VOCAB[w] || STOP[w] || w.length < 4 || /^\d+$/.test(w)) return { w: w, f: 1 };
        var st = stem(w);
        if (st) return { w: st, f: 1 };
        var max = w.length >= 7 ? 2 : 1, best = null, bestD = max + 1;
        for (var i = 0; i < FUZZY.length; i++) {
            var d = dist(w, FUZZY[i], max);
            if (d < bestD) { bestD = d; best = FUZZY[i]; if (d === 1 && max === 1) break; }
        }
        if (!best) return { w: w, f: 1 };
        return { w: SYN[best] || best, f: bestD === 1 ? 0.85 : 0.7 };
    }
    function understand(q) {
        var raw = clean(q);
        var text = applyPhrases(raw);
        var weights = {};
        text.split(' ').forEach(function (t) {
            if (!t) return;
            // a synonym can expand to two words ("video edit")
            (SYN[t] || t).split(' ').forEach(function (part) {
                var r = resolveWord(part);
                r.w.split(' ').forEach(function (w) { weights[w] = Math.max(weights[w] || 0, r.f); });
            });
        });
        return { raw: ' ' + raw + ' ', text: ' ' + text + ' ', words: weights };
    }
    function meaningful(u) {
        return Object.keys(u.words).filter(function (w) { return !STOP[w]; }).length;
    }
    function scoreItem(item, u) {
        var s = 0, k = item.k || {};
        for (var w in u.words) if (k[w] != null) s += k[w] * u.words[w];
        (item.p || []).forEach(function (ph) {
            if (u.raw.indexOf(' ' + ph + ' ') !== -1 || u.text.indexOf(' ' + ph + ' ') !== -1) s += 4;
        });
        return s;
    }
    function top(list, u) {
        var best = null, score = 0;
        list.forEach(function (it) { var s = scoreItem(it, u); if (s > score) { score = s; best = it; } });
        return { item: best, score: score };
    }

    /* ------------------------------------------------------------------
       Building answers
       ------------------------------------------------------------------ */
    var ctx = { service: null, serviceTurn: -10, turn: 0, done: {} };
    var MIN = 1.5;

    function pkgList(s, withItems) {
        return '<ul>' + s.packages.map(function (p) {
            return '<li><b>' + p.name + '</b>: ' + p.days + ' working days' +
                (withItems ? '. ' + p.items.join(', ') : '') + '</li>';
        }).join('') + '</ul>';
    }
    function serviceOverview(s, yes) {
        var html = (yes ? 'Yes! ' : '') + s.overview;
        if (s.packages) html += '<br><br>Packages: ' + s.packages.map(function (p) { return '<b>' + p.name + '</b> (' + p.days + ' working days)'; }).join(' or ') + '.';
        return { html: html, svc: s, next: ['quote:' + s.id, (s.packages ? 'packages:' : 'turnaround:') + s.id, 'samples:' + s.id, 'rates:' + s.id] };
    }
    var COMPOSE = {
        rates: function (s) {
            var J = SITE(), rows = [];
            if (J && s.packages) s.packages.forEach(function (p) {
                var r = J.studioRate(s.id, p.name);
                if (r) rows.push('<li><b>' + p.name + '</b>: from ' + J.fmt(r) + '</li>');
            });
            var home = J && !rows.length && J.homeRate(s.studio && s.id !== 'video' ? 'docs' : s.id);
            if (rows.length || home) {
                return 'Starting prices for <b>' + s.name.toLowerCase() + '</b>:' +
                    (rows.length ? '<ul>' + rows.join('') + '</ul>' : '<ul><li>From <b>' + J.fmt(home) + '</b>' + (home.unit ? ' ' + home.unit : '') + '</li></ul>') +
                    'Your exact price depends on ' + s.drivers + ', and comes in your quote with the scope and date before any work starts.' +
                    '<br><br>Tap <b>Get a quote</b> and I\'ll write the request for you.';
            }
            return 'Paulo doesn\'t publish fixed prices for this yet. For <b>' + s.name.toLowerCase() + '</b>, the quote depends on ' + s.drivers +
                '. You get a scope, a price and a delivery date before any work starts.' +
                (s.engagement ? ' For full-time or part-time roles, the rate is agreed directly with him.' : '') +
                '<br><br>Tap <b>Get a quote</b> and I\'ll write the request for you.';
        },
        turnaround: function (s) {
            if (!s.packages) return s.timing;
            return 'Typical turnaround for <b>' + s.name.toLowerCase() + '</b>, counted from when your content is complete and the quote is confirmed:' +
                pkgList(s) + 'A 24-hour rush is available on request, depending on scope.';
        },
        revisions: function (s) {
            if (!s.packages) return s.revisions;
            return 'Revision rounds for <b>' + s.name.toLowerCase() + '</b>:<ul>' + s.packages.map(function (p) {
                return '<li><b>' + p.name + '</b>: ' + p.rounds + ' revision round' + (p.rounds > 1 ? 's' : '') + '</li>';
            }).join('') + '</ul>You can comment on the PDF or send a short list.';
        },
        files: function (s) { return s.files; },
        samples: function (s) { return s.samples; },
        packages: function (s) {
            if (!s.packages) return '<b>' + s.name + '</b> isn\'t sold as a fixed package. ' + s.timing;
            return '<b>' + s.name + '</b> packages:' + pkgList(s, true);
        }
    };
    function composed(aspect, s, note) {
        var html = (note ? '<span class="pa-ctx">' + note + '</span>' : '') + COMPOSE[aspect.id](s);
        var next = ['quote:' + s.id];
        ['packages', 'turnaround', 'samples', 'rates', 'files', 'revisions'].forEach(function (id) {
            if (id !== aspect.id && !(id === 'packages' && !s.packages)) next.push(id + ':' + s.id);
        });
        return { html: html, svc: s, next: next.slice(0, 5), quote: aspect.quote };
    }

    function answer(q) {
        var u = understand(q);
        var I = top(KB.intents, u), A = top(KB.aspects, u), S = top(KB.services, u);
        var recent = ctx.service && ctx.turn - ctx.serviceTurn <= 3;
        ctx.turn++;

        // Strong policy words always win, so "write my essay" never becomes a quote
        if (I.item && I.item.id === 'policy' && I.score >= 4) {
            var fmt = SVC.word && scoreItem(SVC.word, u) >= 3 && !/\b(write|gawa|make|do)\b/.test(u.raw);
            return { html: fmt ? I.item.aFormat : I.item.a, next: I.item.next, id: 'policy' };
        }

        var both = A.score >= MIN && S.score >= MIN ? A.score + S.score : 0;
        var best = Math.max(I.score, A.score, S.score, both);
        if (best < MIN) return fallback(u);

        if (both && both >= I.score) return finish(composed(A.item, S.item));
        if (I.score >= best) {
            var it = I.item;
            if (it.action === 'quote') return { action: 'quote', svc: S.score >= MIN ? S.item.id : null };
            // "contact" plus a service ("message about a website") still deserves the service answer
            if (S.score > I.score) return finish(serviceOverview(S.item, /\b(can|do|does|pwede)\b/.test(u.raw)));
            return { html: val(it.a), next: it.next, handoff: it.handoff, id: it.id };
        }
        if (A.score >= best) {
            // Short follow-ups ("how long?", "samples?") are about the service we just discussed
            if (recent && meaningful(u) <= 3) return finish(composed(A.item, ctx.service, 'For ' + ctx.service.name.toLowerCase() + ':'));
            return { html: val(A.item.a), next: aspectNext(A.item), quote: A.item.quote, id: A.item.id };
        }
        return finish(serviceOverview(S.item, /^ ?(can|do|does|pwede|are) /.test(u.raw)));
    }
    function finish(r) {
        if (r.svc) { ctx.service = r.svc; ctx.serviceTurn = ctx.turn; }
        return r;
    }
    function aspectNext(asp) {
        var map = { rates: ['quote', 'turnaround', 'process', 'payment'], turnaround: ['quote', 'packages', 'rush', 'requirements'],
            revisions: ['files', 'process', 'quote'], files: ['revisions', 'samples', 'quote'], samples: ['casestudies', 'workflows', 'quote'],
            packages: ['svc:decks', 'svc:pdfs', 'svc:word', 'svc:resume', 'svc:video'] };
        return map[asp.id] || ['quote'];
    }
    function fallback(u) {
        // Offer the closest topics we do know as "Did you mean" chips
        var scored = [];
        KB.intents.concat(KB.aspects, KB.services).forEach(function (it) {
            var s = scoreItem(it, u);
            if (s > 0.4 && it.id !== 'greet' && it.id !== 'thanks') scored.push([s, it]);
        });
        scored.sort(function (x, y) { return y[0] - x[0]; });
        var next = scored.slice(0, 3).map(function (x) {
            return x[1].kind === 'service' ? 'svc:' + x[1].id : x[1].id;
        }).filter(function (id) { return id === 'unlisted' ? false : true; });
        return {
            html: next.length
                ? 'I\'m not completely sure what you mean. Is it one of these? If not, Paulo can answer directly: tap <b>Message Paulo</b> and your question is copied for you.'
                : 'I don\'t have a sure answer for that, and I\'d rather not guess. Paulo can answer it directly: tap <b>Message Paulo</b> and your question is copied for you.',
            handoff: true,
            next: next.concat(next.length < 3 ? ['services', 'quote'] : ['quote']),
            miss: true
        };
    }

    /* ------------------------------------------------------------------
       Chips: "svc:id", "aspect:svcId", "quote:svcId", or a general chip id
       ------------------------------------------------------------------ */
    function chipFor(id) {
        var parts = id.split(':');
        if (parts[0] === 'svc' && SVC[parts[1]]) {
            var s = SVC[parts[1]];
            return { label: s.name, run: function () { return finish(serviceOverview(s)); } };
        }
        if (parts[0] === 'quote') {
            return { label: 'Get a quote', action: 'quote', svc: parts[1] || null };
        }
        if (parts.length === 2 && ASP[parts[0]] && SVC[parts[1]]) {
            var asp = ASP[parts[0]], sv = SVC[parts[1]];
            var label = asp.chip.replace('{noun}', sv.noun);
            // Short chip text (the service is already clear from the answer); the full question shows in the chat
            return { label: asp.label, said: label, run: function () { ctx.turn++; return finish(composed(asp, sv)); } };
        }
        var c = KB.chips[id];
        if (c) return c;
        if (INT[id] && KB.chips[id]) return KB.chips[id];
        return null;
    }

    /* ------------------------------------------------------------------
       UI
       ------------------------------------------------------------------ */
    var asked = [], draftText = null;
    var root, panel, log, form, input, launcher, chips, handoffLink, quoteBtn;

    var ICON_CHAT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.2 3.6c-.5.4-1.3.1-1.3-.6V16A2.5 2.5 0 0 1 4 13.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.5 9.5h.01M12 9.5h.01M15.5 9.5h.01" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
    var ICON_CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    var ICON_SEND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12 20 4l-6 16-3-7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
    var ICON_MSG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 0C5.24 0 0 4.95 0 11.64c0 3.5 1.43 6.52 3.77 8.61.2.18.31.42.32.68l.07 2.14a.96.96 0 0 0 1.35.85l2.39-1.05a.96.96 0 0 1 .64-.05c1.1.3 2.26.46 3.46.46 6.76 0 12-4.95 12-11.64S18.76 0 12 0Zm7.2 8.95-3.52 5.6a1.8 1.8 0 0 1-2.6.48l-2.8-2.1a.72.72 0 0 0-.87 0l-3.79 2.87c-.5.39-1.17-.22-.82-.75l3.52-5.6a1.8 1.8 0 0 1 2.6-.48l2.8 2.1c.26.2.61.2.87 0l3.79-2.87c.5-.39 1.17.22.82.75Z"/></svg>';
    var ICON_QUOTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h7l4.5 4.5v11A1.5 1.5 0 0 1 17 20.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M13.5 3.5V8.5h5M8.5 12.5h7M8.5 16h4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
    var ICON_MAIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
    var ICON_COPY = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';

    function el(tag, cls, html) {
        var e = doc.createElement(tag);
        if (cls) e.className = cls;
        if (html != null) e.innerHTML = html;
        return e;
    }
    function txt(tag, cls, text) {
        var e = el(tag, cls);
        e.textContent = text;
        return e;
    }

    function build() {
        root = el('div', 'pa');
        root.setAttribute('data-open', 'false');

        launcher = el('button', 'pa-launcher', ICON_CHAT + '<span class="pa-launcher-label">Ask Paulo\'s AI</span>');
        launcher.type = 'button';
        launcher.setAttribute('aria-expanded', 'false');
        launcher.setAttribute('aria-controls', 'paPanel');
        launcher.setAttribute('aria-label', 'Ask Paulo\'s AI: answers about services, turnaround and availability, plus a quote helper');

        panel = el('section', 'pa-panel');
        panel.id = 'paPanel';
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-labelledby', 'paTitle');
        panel.hidden = true;
        panel.innerHTML =
            '<header class="pa-head">' +
                '<span class="pa-avatar" aria-hidden="true">JP<span class="pa-dot"></span></span>' +
                '<div class="pa-titles"><h2 class="pa-title" id="paTitle">Ask Paulo\'s AI</h2>' +
                '<p class="pa-sub">Instant answers from Paulo\'s site</p></div>' +
                '<button class="pa-close" type="button" aria-label="Close chat">' + ICON_CLOSE + '</button>' +
            '</header>' +
            '<div class="pa-log" role="log" aria-live="polite" aria-relevant="additions"></div>' +
            '<div class="pa-chips" role="group" aria-label="Suggested questions"></div>' +
            '<div class="pa-foot">' +
                '<form class="pa-form" autocomplete="off">' +
                    '<label class="pa-visually-hidden" for="paInput">Your question</label>' +
                    '<input class="pa-input" id="paInput" type="text" maxlength="300" placeholder="Ask anything, even in Taglish…" enterkeyhint="send">' +
                    '<button class="pa-send" type="submit" aria-label="Send">' + ICON_SEND + '</button>' +
                '</form>' +
                '<div class="pa-actions">' +
                    '<button class="pa-quote" type="button">' + ICON_QUOTE + '<span>Get a quote</span></button>' +
                    '<a class="pa-handoff" href="' + MESSENGER + '" target="_blank" rel="noopener noreferrer">' + ICON_MSG + '<span>Message Paulo</span></a>' +
                '</div>' +
                '<p class="pa-note">Answers come only from this site. Nothing leaves your browser unless you message Paulo.</p>' +
            '</div>';

        root.appendChild(panel);
        root.appendChild(launcher);
        whenStyled(function () { doc.body.appendChild(root); });

        log = panel.querySelector('.pa-log');
        chips = panel.querySelector('.pa-chips');
        form = panel.querySelector('.pa-form');
        input = panel.querySelector('.pa-input');
        handoffLink = panel.querySelector('.pa-handoff');
        quoteBtn = panel.querySelector('.pa-quote');

        launcher.addEventListener('click', function () { setOpen(root.getAttribute('data-open') !== 'true'); });
        ['pointerenter', 'focus', 'touchstart'].forEach(function (ev) { launcher.addEventListener(ev, loadKB, { passive: true, once: true }); });
        panel.querySelector('.pa-close').addEventListener('click', function () { setOpen(false); launcher.focus(); });
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            var q = input.value.trim();
            if (!q) return;
            input.value = '';
            if (Q && Q.step === 'details') { quoteDetails(q); return; }
            ask(q);
        });
        quoteBtn.addEventListener('click', function () { withKB(function () { startQuote(ctx.service ? ctx.service.id : null); }); });
        handoffLink.addEventListener('click', handoff);
        log.addEventListener('click', function (e) {
            var c = e.target.closest && e.target.closest('[data-pa-case]');
            if (!c) return;
            var opener = doc.querySelector('[data-case="' + c.getAttribute('data-pa-case') + '"]');
            if (opener) { e.preventDefault(); opener.click(); }
        });
        doc.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && root.getAttribute('data-open') === 'true' && !doc.querySelector('dialog[open]')) { setOpen(false); launcher.focus(); }
        });
    }

    var greeted = false;
    function setOpen(open) {
        root.setAttribute('data-open', open ? 'true' : 'false');
        launcher.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open) {
            panel.hidden = false;
            requestAnimationFrame(function () { panel.classList.add('is-open'); });
            if (!greeted) {
                greeted = true;
                bot('Hi! I\'m Paulo\'s site assistant. Ask me anything about his services, turnaround, samples, payment or availability, or tap <b>Get a quote</b> and I\'ll write your request for you.' +
                    (onStudio ? ' You\'re on the Creative Studio page, so packages are a good place to start.' : ''), { instant: true });
                withKB(function () { setChips(KB.starters[onStudio ? 'studio' : 'home'], 6); });
            }
            setTimeout(function () { input.focus({ preventScroll: true }); }, reduceMotion ? 0 : 180);
        } else {
            panel.classList.remove('is-open');
            setTimeout(function () { if (root.getAttribute('data-open') !== 'true') panel.hidden = true; }, reduceMotion ? 0 : 220);
        }
    }

    function scrollLog() { log.scrollTop = log.scrollHeight; }

    function userMsg(text) {
        log.appendChild(txt('div', 'pa-msg pa-msg--user', text));
        scrollLog();
    }

    // Shows a bot message after a short "typing" beat. opts: instant, handoff, then(node)
    function bot(html, opts) {
        opts = opts || {};
        var typing = el('div', 'pa-msg pa-msg--bot pa-typing', '<span></span><span></span><span></span>');
        typing.setAttribute('aria-hidden', 'true');
        var delay = opts.instant || reduceMotion ? 0 : Math.min(800, 320 + String(html).length * 0.8);
        if (delay) { log.appendChild(typing); scrollLog(); }
        setTimeout(function () {
            if (typing.parentNode) typing.parentNode.removeChild(typing);
            var m = typeof html === 'string' ? el('div', 'pa-msg pa-msg--bot', expand(html)) : html;
            log.appendChild(m);
            if (opts.handoff) {
                var b = el('button', 'pa-inline-handoff', ICON_MSG + '<span>Message Paulo</span>');
                b.type = 'button';
                b.addEventListener('click', function () { handoffLink.click(); });
                log.appendChild(b);
            }
            if (opts.then) opts.then(m);
            if (!opts.keepScroll) scrollLog();
        }, delay);
    }

    function setChips(ids, max) {
        chips.innerHTML = '';
        var seen = {};
        var list = (ids || []).map(chipFor).filter(function (c) {
            if (!c || seen[c.label] || (Q && c.action === 'quote')) return false;
            seen[c.label] = 1;
            return true;
        });
        if (Q && Q.step !== 'done') list.unshift({ label: 'Back to my quote', resume: true });
        list.slice(0, max || 5).forEach(function (c) {
            var b = el('button', 'pa-chip' + (c.action === 'quote' ? ' pa-chip--accent' : ''));
            b.type = 'button';
            b.textContent = c.label;
            b.addEventListener('click', function () { runChip(c); });
            chips.appendChild(b);
        });
        chips.hidden = !chips.children.length;
    }
    function runChip(c) {
        if (c.resume) { promptStep(); return; }
        if (c.action === 'quote') { startQuote(c.svc); return; }
        if (c.run) {
            asked.push(c.said || c.label);
            userMsg(c.said || c.label);
            show(c.run());
            return;
        }
        if (c.q) ask(c.q, c.label);
    }

    function ask(q, label) {
        asked.push(q);
        userMsg(label || q);
        withKB(function () { show(answer(q)); });
    }
    function show(r) {
        if (r.action === 'quote') { startQuote(r.svc, true); return; }
        bot(r.html, { handoff: r.handoff });
        setChips(r.next || ['quote']);
    }

    /* ------------------------------------------------------------------
       Quote helper: a few taps, then a ready message. No prices.
       ------------------------------------------------------------------ */
    var Q = null;

    function startQuote(svcId, fromQuestion) {
        if (!fromQuestion) userMsg('Get a quote');
        Q = { step: svcId && SVC[svcId] ? 'scope' : 'service', svc: svcId ? SVC[svcId] : null };
        bot('Let\'s write your quote request. A few taps and you\'ll have a message ready to send to Paulo.' +
            (Q.svc ? ' Service: <b>' + Q.svc.name + '</b>.' : ''), { instant: !fromQuestion, then: function () { promptStep(); } });
        chips.hidden = true;
    }
    function needsOwnership(s) { return s && /^(decks|pdfs|word|resume)$/.test(s.id); }
    function nextStep() {
        var order = ['service', 'scope', 'when', 'ready', 'own', 'details', 'done'];
        var i = order.indexOf(Q.step) + 1;
        for (; i < order.length; i++) {
            var st = order[i];
            if (st === 'scope' && !Q.svc) continue;
            if (st === 'ready' && !(Q.svc && Q.svc.studio)) continue;
            if (st === 'own' && !needsOwnership(Q.svc)) continue;
            break;
        }
        Q.step = order[i];
        promptStep();
    }
    function promptStep() {
        if (!Q) return;
        var s = Q.svc;
        if (Q.step === 'service') {
            options('What do you need?', KB.services.map(function (sv) { return { label: sv.short || sv.name, value: sv.id }; })
                .concat([{ label: 'Not sure yet', value: '' }]), function (o) { Q.svc = o.value ? SVC[o.value] : null; Q.svcLabel = o.label; nextStep(); });
        } else if (Q.step === 'scope') {
            if (s.packages) {
                options('Which package fits?', s.packages.map(function (p) {
                    return { label: p.name + ' · ' + p.days + ' days', value: p, hint: p.items[0] };
                }).concat([{ label: 'Help me choose', value: null }]), function (o) { Q.pkg = o.value; nextStep(); });
            } else {
                options('How would you like to work together?', KB.quote.engagement.map(function (x) { return { label: x, value: x }; }),
                    function (o) { Q.engagement = o.value; nextStep(); });
            }
        } else if (Q.step === 'when') {
            options(Q.engagement === 'Full-time' || Q.engagement === 'Part-time' ? 'When would you like Paulo to start?' : 'When do you need it?',
                KB.quote.when.map(function (x) { return { label: x, value: x }; }), function (o) { Q.when = o.value; nextStep(); });
        } else if (Q.step === 'ready') {
            options(s.id === 'video' ? 'Is your footage ready?' : 'Is your content ready?',
                KB.quote.ready.map(function (x) { return { label: x, value: x }; }), function (o) { Q.ready = o.value; nextStep(); });
        } else if (Q.step === 'own') {
            options('One check: is this your own (or your organisation\'s) content, and not graded schoolwork for someone to submit?', [
                { label: 'Yes, it\'s my own content', value: true },
                { label: 'It\'s for a school assignment', value: false }
            ], function (o) {
                if (o.value) { Q.own = true; nextStep(); return; }
                Q = null;
                bot('Thanks for being upfront. Paulo can format and proofread a paper <b>you wrote yourself</b> (APA 7 or your school\'s guide), but he doesn\'t write or rewrite graded work. If your school limits outside editing, check with your instructor first.');
                setChips(['svc:word', 'students', 'policy']);
            });
        } else if (Q.step === 'details') {
            options('Last step: type details below, like size (' + (s && s.packages ? 'pages, slides or minutes' : 'hours or tasks') + '), topic or your name. Or skip it.',
                [{ label: 'Skip', value: '' }], function (o) { quoteDetails(o.value, true); });
            input.placeholder = 'Add details (optional)…';
            input.focus({ preventScroll: true });
        } else if (Q.step === 'done') {
            summary();
        }
    }
    function options(question, opts, onPick) {
        bot(question, {
            then: function (m) {
                var group = el('div', 'pa-options');
                group.setAttribute('role', 'group');
                group.setAttribute('aria-label', question);
                opts.forEach(function (o) {
                    var b = el('button', 'pa-option');
                    b.type = 'button';
                    b.textContent = o.label;
                    if (o.hint) b.title = o.hint;
                    b.addEventListener('click', function () {
                        if (group.getAttribute('data-done')) return;
                        group.setAttribute('data-done', '1');
                        Array.prototype.forEach.call(group.children, function (x) { x.disabled = true; });
                        b.classList.add('is-picked');
                        b.setAttribute('aria-pressed', 'true');
                        if (o.label !== 'Skip') userMsg(o.label);
                        onPick(o);
                    });
                    group.appendChild(b);
                });
                m.appendChild(group);
                scrollLog();
                var first = group.querySelector('button');
                if (first && doc.activeElement === quoteBtn) first.focus({ preventScroll: true });
            }
        });
    }
    function quoteDetails(text, skipped) {
        if (!Q) return;
        if (!skipped) userMsg(text);
        Q.details = text;
        input.placeholder = 'Ask anything, even in Taglish…';
        // Disable the Skip button if the visitor typed instead
        var groups = log.querySelectorAll('.pa-options:not([data-done])');
        Array.prototype.forEach.call(groups, function (g) { g.setAttribute('data-done', '1'); Array.prototype.forEach.call(g.children, function (x) { x.disabled = true; }); });
        Q.step = 'done';
        promptStep();
    }
    function draft() {
        var s = Q.svc, L = [];
        L.push('Hi Paulo!');
        L.push('');
        L.push('I\'d like a quote. I found you through your portfolio.');
        L.push('');
        L.push('Service: ' + (s ? s.name : 'Not sure yet, happy to talk it through'));
        if (Q.pkg) L.push('Package: ' + Q.pkg.name + ' (typically ' + Q.pkg.days + ' working days)');
        else if (s && s.packages) L.push('Package: Please help me choose');
        if (Q.engagement) L.push('Engagement: ' + Q.engagement);
        if (Q.when) L.push((Q.engagement && Q.engagement !== 'One-off project' ? 'Start: ' : 'Needed: ') + Q.when);
        if (Q.ready) L.push('Content ready: ' + Q.ready);
        if (Q.details) { L.push(''); L.push('Details: ' + Q.details); }
        if (Q.own) { L.push(''); L.push('The content is mine (or my organisation\'s) to share, and this is not a request to write graded coursework.'); }
        L.push('');
        L.push('Thanks!');
        return L.join('\n');
    }
    function summary() {
        var s = Q.svc, text = draft();
        draftText = text;

        var card = el('div', 'pa-msg pa-msg--bot pa-sum');
        card.appendChild(txt('p', 'pa-sum-title', 'Your quote request'));
        var dl = el('dl', 'pa-sum-list');
        function row(k, v) { if (!v) return; dl.appendChild(txt('dt', null, k)); dl.appendChild(txt('dd', null, v)); }
        row('Service', s ? s.name : 'Not sure yet');
        row('Package', Q.pkg ? Q.pkg.name : (s && s.packages ? 'Paulo will suggest one' : null));
        row('Engagement', Q.engagement);
        row('Typical turnaround', Q.pkg ? Q.pkg.days + ' working days' : (s && s.packages ? s.packages.map(function (p) { return p.days; }).join(' or ') + ' working days' : 'Set in your quote'));
        row(Q.engagement && Q.engagement !== 'One-off project' ? 'Start' : 'Needed', Q.when);
        row('Content ready', Q.ready);
        row('Details', Q.details);
        card.appendChild(dl);
        var notes = [val(KB.quote.priceNote, Q)];
        if (Q.when === 'As soon as possible' || (Q.when === 'Within a week' && Q.pkg && parseInt(Q.pkg.days.split('–')[1], 10) >= 6)) notes.push(KB.quote.rushNote);
        notes.push(KB.quote.payNote);
        notes.forEach(function (n) { card.appendChild(txt('p', 'pa-sum-note', n)); });

        var box = el('div', 'pa-msg pa-msg--bot pa-draft');
        box.appendChild(txt('p', 'pa-sum-title', 'Ready-to-send message'));
        box.appendChild(txt('pre', 'pa-draft-text', text));
        var acts = el('div', 'pa-draft-actions');
        var toM = el('a', 'pa-draft-btn pa-draft-btn--main', ICON_MSG + '<span>Copy &amp; open Messenger</span>');
        toM.href = MESSENGER; toM.target = '_blank'; toM.rel = 'noopener noreferrer';
        toM.addEventListener('click', function () { copy(text); status.textContent = 'Copied. Paste it into the Messenger chat and send.'; });
        var toE = el('a', 'pa-draft-btn', ICON_MAIL + '<span>Email</span>');
        toE.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Quote request' + (s ? ': ' + s.name : '')) + '&body=' + encodeURIComponent(text);
        var cp = el('button', 'pa-draft-btn', ICON_COPY + '<span>Copy</span>');
        cp.type = 'button';
        cp.addEventListener('click', function () { copy(text); status.textContent = 'Copied to your clipboard.'; });
        acts.appendChild(toM); acts.appendChild(toE); acts.appendChild(cp);
        box.appendChild(acts);
        var status = txt('p', 'pa-draft-status', '');
        status.setAttribute('role', 'status');
        box.appendChild(status);

        // Land on the top of the summary; the message and send buttons follow below it
        bot(card, { then: function () { log.appendChild(box); log.scrollTop = Math.max(0, card.offsetTop - log.offsetTop - 8); }, keepScroll: true });
        Q = null;
        setChips(s ? ['turnaround:' + s.id, 'samples:' + s.id, 'payment', 'process'] : ['services', 'samples', 'payment']);
    }

    // Messenger can't be pre-filled, so copy the visitor's quote or questions first.
    function handoff() {
        var text = draftText || ('Hi Paulo! I came from your portfolio.' + (asked.length ? '\n\nMy questions:\n- ' + asked.slice(-5).join('\n- ') : ''));
        copy(text);
        bot(draftText ? 'Opening Messenger. Your quote request is copied: paste it into the chat and send.'
            : asked.length ? 'Opening Messenger. Your questions are copied: just paste them into the chat and send.'
            : 'Opening Messenger. Say hi and tell Paulo what you need.', { instant: true });
    }
    function copy(text) {
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).catch(fallbackCopy); return; }
        } catch (e) {}
        fallbackCopy();
        function fallbackCopy() {
            try {
                var ta = el('textarea');
                ta.value = text;
                ta.setAttribute('readonly', '');
                ta.style.position = 'fixed'; ta.style.opacity = '0';
                doc.body.appendChild(ta); ta.select(); doc.execCommand('copy'); doc.body.removeChild(ta);
            } catch (e) {}
        }
    }

    // For testing in the console: PauloAI.answer('magkano video edit?')
    window.PauloAI = {
        answer: function (q) {
            if (!KB) return { pending: true, note: 'Knowledge base is still loading; try again in a moment.' };
            var r = answer(q);
            return { id: r.id || (r.svc && r.svc.id) || r.action, html: r.html && expand(r.html), next: r.next, svc: r.svc && r.svc.id };
        },
        understand: function (q) { return KB ? understand(q) : null; },
        reset: function () { ctx = { service: null, serviceTurn: -10, turn: 0, done: {} }; }
    };

    // Styles load in parallel with the page; the launcher appears when they're ready.
    var styled = false, styledQueue = [];
    function whenStyled(fn) { if (styled) fn(); else styledQueue.push(fn); }
    (function loadStyles() {
        function ready() {
            if (styled) return;
            styled = true;
            styledQueue.splice(0).forEach(function (fn) { fn(); });
        }
        var existing = doc.querySelector('link[href$="css/assistant.css"]');
        if (existing) {
            if (existing.sheet) ready();
            else existing.addEventListener('load', ready);
            return;
        }
        var css = doc.createElement('link');
        css.rel = 'stylesheet';
        css.href = BASE + 'css/assistant.css';
        css.addEventListener('load', ready);
        doc.head.appendChild(css);
    })();

    // Fetch the knowledge base once the page has settled, so answers are instant
    function idleLoad() {
        if ('requestIdleCallback' in window) requestIdleCallback(loadKB, { timeout: 6000 });
        else setTimeout(loadKB, 2500);
    }
    if (doc.readyState === 'complete') idleLoad();
    else window.addEventListener('load', idleLoad);

    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', build);
    else build();
})();
