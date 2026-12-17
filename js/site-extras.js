/* ==========================================================================
   Site extras for both pages, driven by js/site-config.js:
   - privacy-friendly visitor stats (GoatCounter, no cookies)
   - click events for the buttons that matter (Messenger, email, booking, files)
   - "Book a call" buttons
   - "From ..." starting rates on service and package cards
   Nothing shows or loads until its setting is filled in.
   ========================================================================== */
(function () {
    'use strict';
    var doc = document;
    var C = window.JP_CONFIG || {};
    var R = C.rates || {};

    /* ---------------- Helpers shared with Ask Paulo's AI ---------------- */
    function num(n) { return typeof n === 'number' && isFinite(n) && n > 0; }
    function fmt(r) {
        if (!r) return '';
        var parts = [];
        if (num(r.php)) parts.push('₱' + Math.round(r.php).toLocaleString('en-US'));
        if (num(r.usd)) parts.push('US$' + (Math.round(r.usd * 100) / 100).toLocaleString('en-US'));
        return parts.join(' / ');
    }
    function homeRate(id) { var r = R.home && R.home[id]; return fmt(r) ? r : null; }
    function studioRate(svc, pkg) { var r = R.studio && R.studio[svc] && R.studio[svc][pkg]; return fmt(r) ? r : null; }
    function anyStudio(svc) {
        var s = R.studio || {};
        return Object.keys(s).some(function (k) {
            return (!svc || k === svc) && Object.keys(s[k]).some(function (p) { return !!fmt(s[k][p]); });
        });
    }
    function anyHome() { return Object.keys(R.home || {}).some(function (k) { return !!homeRate(k); }); }
    function booking() {
        var u = String(C.bookingUrl || '').trim();
        return /^https:\/\/[^\s"'<>]+$/.test(u) ? u : '';
    }

    /* ---------------- Visitor stats ---------------- */
    var code = String(C.goatcounter || '').trim().toLowerCase();
    var local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:';
    if (/^[a-z0-9-]{2,50}$/.test(code) && !local) {
        var s = doc.createElement('script');
        s.async = true;
        s.src = 'https://gc.zgo.at/count.js';
        s.setAttribute('data-goatcounter', 'https://' + code + '.goatcounter.com/count');
        doc.head.appendChild(s);
    }
    function track(name, title) {
        var gc = window.goatcounter;
        if (!gc || typeof gc.count !== 'function' || !name) return;
        try { gc.count({ path: 'click/' + name, title: title || name, event: true }); } catch (e) { /* stats never break the page */ }
    }
    function eventName(a) {
        var t = a.getAttribute('data-track');
        if (t) return t;
        var h = a.getAttribute('href') || '';
        if (/m\.me\//.test(h)) return 'messenger';
        if (/^mailto:/.test(h)) return 'email';
        if (a.hasAttribute('data-booking')) return 'book-call';
        if (/facebook\.com/.test(h)) return 'facebook';
        if (/github\.com/.test(h)) return 'github';
        var f = h.match(/([^\/?#]+)\.(pdf|pptx|docx)(?:[?#]|$)/i);
        if (f) return 'file/' + f[1] + '.' + f[2].toLowerCase();
        return '';
    }
    doc.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a[href], button[data-track]');
        if (!a) return;
        var name = eventName(a);
        if (name) track(name, (a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80));
    }, true);

    /* ---------------- Book a call ---------------- */
    function setupBooking() {
        var url = booking();
        if (!url) return;
        doc.querySelectorAll('[data-booking]').forEach(function (a) {
            a.href = url;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
        });
        doc.querySelectorAll('[data-booking-note]').forEach(function (n) { if (C.bookingNote) n.textContent = C.bookingNote; });
        doc.querySelectorAll('[data-booking-item]').forEach(function (el) { el.hidden = false; });
    }

    /* ---------------- Starting rates ---------------- */
    function setupRates() {
        doc.querySelectorAll('[data-rate]').forEach(function (el) {
            var key = el.getAttribute('data-rate').split(':');
            var r = key[0] === 'home' ? homeRate(key[1]) : studioRate(key[1], key.slice(2).join(':'));
            if (!r) return;
            var b = el.querySelector('[data-rate-amount]');
            var u = el.querySelector('[data-rate-unit]');
            if (b) b.textContent = fmt(r);
            if (u) u.textContent = r.unit || '';
            el.hidden = false;
        });
        // Swap "quoted per project" wording once any price is shown
        var on = { home: anyHome(), studio: anyStudio() };
        doc.querySelectorAll('[data-if-rates]').forEach(function (el) { el.hidden = !on[el.getAttribute('data-if-rates')]; });
        doc.querySelectorAll('[data-unless-rates]').forEach(function (el) { el.hidden = !!on[el.getAttribute('data-unless-rates')]; });
    }

    window.JP_SITE = {
        fmt: fmt, homeRate: homeRate, studioRate: studioRate, anyStudio: anyStudio, anyHome: anyHome,
        booking: booking, track: track
    };

    function init() { setupBooking(); setupRates(); }
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
    else init();
})();
