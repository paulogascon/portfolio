/* ==========================================================================
   Site settings: the ONE file to edit for stats, booking and rates.
   Used by both pages (homepage and /freelance/) and by "Ask Paulo's AI".

   Anything left empty ('' or null) simply stays hidden on the site, so you
   can fill these in one at a time.
   ========================================================================== */
window.JP_CONFIG = {

    /* 1. Visitor stats (GoatCounter, free, no cookies, no cookie banner).
          Paste only your site code. If your dashboard is
          https://jpgascon.goatcounter.com, the code is 'jpgascon'. */
    goatcounter: '',

    /* 2. "Book a call" button. Paste your Calendly or Google Calendar
          booking-page link, e.g. 'https://calendly.com/your-name/15min'. */
    bookingUrl: '',
    bookingNote: 'Free 15-minute intro call',

    /* 3. Starting rates ("From ..." prices).
          Numbers only, no commas or symbols: php: 1500, usd: 30.
          Fill php, usd or both. Leave null to keep "quoted per project". */
    rates: {
        // Homepage service cards
        home: {
            va:         { php: null, usd: null, unit: 'per hour' },
            web:        { php: null, usd: null, unit: 'per project' },
            video:      { php: null, usd: null, unit: 'per video' },
            automation: { php: null, usd: null, unit: 'per workflow' },
            docs:       { php: null, usd: null, unit: 'per project' }
        },
        // Creative Studio package cards (names must match the page)
        studio: {
            decks:  { 'Essential': { php: null, usd: null }, 'Signature': { php: null, usd: null } },
            pdfs:   { 'Essential': { php: null, usd: null }, 'Signature': { php: null, usd: null } },
            word:   { 'Format': { php: null, usd: null }, 'Format + proofread': { php: null, usd: null } },
            resume: { 'Resume': { php: null, usd: null }, 'Resume + cover letter': { php: null, usd: null } },
            video:  { 'Short': { php: null, usd: null }, 'Series': { php: null, usd: null } }
        }
    }
};
