/* Paulo Creative Studio — page behaviour (no dependencies). */
(function () {
  'use strict';

  var MESSENGER_URL = 'https://m.me/61593941011028';
  var EMAIL = 'jhonpaulosolsona12@gmail.com';
  var THEME_KEY = 'jp-portfolio-theme';

  var doc = document.documentElement;
  doc.classList.add('js');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------------------------------------------------------------- Theme */
  var themeBtn = $('#themeToggle');
  function syncThemeButton() {
    var dark = doc.getAttribute('data-theme') === 'dark';
    themeBtn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    themeBtn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    var meta = document.querySelectorAll('meta[name="theme-color"]');
    meta.forEach(function (m) { m.setAttribute('content', dark ? '#12100E' : '#F7F3EC'); m.removeAttribute('media'); });
  }
  if (themeBtn) {
    syncThemeButton();
    themeBtn.addEventListener('click', function () {
      var next = doc.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      doc.setAttribute('data-theme', next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* storage unavailable */ }
      syncThemeButton();
    });
  }

  /* ----------------------------------------------------------- Header/nav */
  var header = $('.site-header');
  var nav = $('#siteNav');
  var menuBtn = $('#menuToggle');
  function onScroll() { header.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function setMenu(open) {
    nav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
    $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 880) setMenu(false); });
  }

  /* --------------------------------------------------------------- Reveal */
  var reveals = $$('.reveal');
  // Touch screens skip the fade-in: a quick flick outruns it and shows empty screens.
  var touchOnly = !!(window.matchMedia && window.matchMedia('(hover: none)').matches);
  if ('IntersectionObserver' in window && !reduceMotion && !touchOnly) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  // Anchor jumps: show the target section at once instead of waiting for the observer.
  function revealTarget(hash) {
    if (!hash || hash === '#' || hash === '#top') return;
    var target;
    try { target = document.querySelector(hash); } catch (e) { return; }
    if (!target) return;
    var section = target.closest('section') || target;
    if (section.classList.contains('reveal')) section.classList.add('in');
    $$('.reveal', section).forEach(function (el) { el.classList.add('in'); });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a) revealTarget(a.getAttribute('href'));
  }, true);
  window.addEventListener('hashchange', function () { revealTarget(location.hash); });
  revealTarget(location.hash);

  /* --------------------------------------------------------- Package tabs */
  var tabs = $$('.tab');
  function selectTab(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      var panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) panel.hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { selectTab(tab); });
    tab.addEventListener('keydown', function (e) {
      var n = null;
      if (e.key === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
      if (e.key === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
      if (e.key === 'Home') n = tabs[0];
      if (e.key === 'End') n = tabs[tabs.length - 1];
      if (n) { e.preventDefault(); selectTab(n, true); }
    });
  });

  // Links that land on one package tab, such as the before/after section's.
  $$('a[data-tab]').forEach(function (a) {
    a.addEventListener('click', function () { selectTab(document.getElementById(a.getAttribute('data-tab'))); });
  });

  /* -------------------------------------------------- Before/after slider */
  // The range input carries keyboard and screen reader use. Pointer drags work
  // on the whole page; vertical swipes still scroll (touch-action: pan-y).
  var ba = $('#ba');
  if (ba) {
    var baStage = $('#baStage');
    var baRange = $('#baRange');
    var baDrag = null;

    var setBa = function (pct, ease) {
      pct = Math.max(0, Math.min(100, pct));
      ba.classList.remove('is-sweeping');
      ba.classList.toggle('is-easing', !!ease);
      ba.style.setProperty('--pos', pct + '%');
      baRange.value = pct;
      var shown = Math.round(pct);
      baRange.setAttribute('aria-valuetext', shown + '% messy draft, ' + (100 - shown) + '% studio page');
    };
    var baAt = function (e) {
      var r = baStage.getBoundingClientRect();
      return (e.clientX - r.left) / r.width * 100;
    };
    var endBa = function () { baDrag = null; baStage.classList.remove('is-dragging'); };

    baRange.addEventListener('input', function () { setBa(+baRange.value, true); });
    baStage.addEventListener('mousedown', function (e) { e.preventDefault(); });
    baStage.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || !e.isPrimary) return;
      baDrag = { x: e.clientX, moved: e.pointerType !== 'touch' };
      baStage.setPointerCapture(e.pointerId);
      // A finger may be about to scroll, so touch waits for a sideways move or a tap.
      if (baDrag.moved) { baStage.classList.add('is-dragging'); setBa(baAt(e), true); }
    });
    baStage.addEventListener('pointermove', function (e) {
      if (!baDrag) return;
      if (!baDrag.moved && Math.abs(e.clientX - baDrag.x) < 6) return;
      if (baDrag.moved && e.clientX === baDrag.x) return;
      baDrag.moved = true;
      baStage.classList.add('is-dragging');
      setBa(baAt(e));
    });
    baStage.addEventListener('pointerup', function (e) {
      if (baDrag && !baDrag.moved) setBa(baAt(e), true);
      endBa();
    });
    baStage.addEventListener('pointercancel', endBa);
    $$('.ba-end', ba).forEach(function (b) {
      b.addEventListener('click', function () { setBa(+b.getAttribute('data-pos'), true); });
    });
    setBa(50);

    // First time on screen, the handle sweeps in to show that it moves.
    if ('IntersectionObserver' in window && !reduceMotion) {
      setBa(92);
      var baSeen = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        baSeen.disconnect();
        if (baDrag || ba.style.getPropertyValue('--pos') !== '92%') return;
        setBa(50);
        ba.classList.add('is-sweeping');
      }, { threshold: 0.45 });
      baSeen.observe(baStage);
    }
  }

  /* ----------------------------------------------------- Process timeline */
  var flow = $('#flow');
  if (flow) {
    var stops = $$('.flow-stop', flow);
    var goStep = function (n, focus) {
      stops.forEach(function (s, i) {
        var on = i === n;
        s.setAttribute('aria-selected', on ? 'true' : 'false');
        s.tabIndex = on ? 0 : -1;
        s.classList.toggle('is-done', i < n);
        document.getElementById(s.getAttribute('aria-controls')).classList.toggle('is-active', on);
      });
      flow.style.setProperty('--step', n + 1);
      if (focus) stops[n].focus({ preventScroll: true });
    };
    stops.forEach(function (stop, i) {
      stop.addEventListener('click', function () { goStep(i); });
      stop.addEventListener('keydown', function (e) {
        var n = { ArrowRight: (i + 1) % stops.length, ArrowLeft: (i - 1 + stops.length) % stops.length, Home: 0, End: stops.length - 1 }[e.key];
        if (n === undefined) return;
        e.preventDefault();
        goStep(n, true);
      });
    });
    $$('.flow-next', flow).forEach(function (btn, i) {
      btn.addEventListener('click', function () { goStep(i + 1, true); });
    });
  }

  /* ------------------------------------------------------- Sample filters */
  var filters = $$('.filter');
  var samples = $$('.sample');
  filters.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = btn.getAttribute('data-filter');
      filters.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      samples.forEach(function (s) {
        var show = f === 'all' || s.getAttribute('data-type') === f;
        s.hidden = !show;
        if (show) s.classList.add('in');
      });
    });
  });

  /* ------------------------------------------------------- Preview dialog */
  // Every page of a sample, flipped inside the page: arrows, keys or a swipe.
  var viewer = $('#viewer');
  var viewerImg = $('#viewerImg');
  var viewerTitle = $('#viewerTitle');
  var viewerOpen = $('#viewerOpen');
  var viewerDownload = $('#viewerDownload');
  var viewerPrev = $('#viewerPrev');
  var viewerNext = $('#viewerNext');
  var viewerCount = $('#viewerCount');
  var viewerStage = $('#viewerStage');
  var lastTrigger = null;
  var pageBase = '', pageTotal = 1, pageNow = 1, pageTitle = '';

  function pageSrc(n) { return pageBase + (n < 10 ? '0' : '') + n + '.webp'; }

  function showPage(n) {
    if (!pageBase) return;
    pageNow = Math.max(1, Math.min(pageTotal, n));
    viewerImg.classList.add('is-loading');
    viewerImg.onload = function () { viewerImg.classList.remove('is-loading'); };
    viewerImg.src = pageSrc(pageNow);
    viewerImg.alt = pageTitle + ', page ' + pageNow + ' of ' + pageTotal;
    viewerCount.textContent = 'Page ' + pageNow + ' of ' + pageTotal;
    viewerPrev.disabled = pageNow <= 1;
    viewerNext.disabled = pageNow >= pageTotal;
    // Warm up the neighbours so flipping feels instant.
    [pageNow + 1, pageNow - 1].forEach(function (k) {
      if (k >= 1 && k <= pageTotal) { var im = new Image(); im.src = pageSrc(k); }
    });
  }

  function openViewer(card, trigger) {
    var title = card.getAttribute('data-title');
    var file = card.getAttribute('data-file');
    var open = card.getAttribute('data-open');
    var pages = card.getAttribute('data-pages');
    pageTitle = title;
    viewerTitle.textContent = title;
    viewerDownload.href = file;
    viewerDownload.setAttribute('download', file.split('/').pop());
    viewerDownload.lastChild.textContent = /\.pptx$/.test(file) ? 'Download PPTX' : /\.docx$/.test(file) ? 'Download DOCX' : 'Download PDF';
    // Decks have no PDF: hide the button and clear the old link, so it can
    // never open the previous sample's file.
    if (open) { viewerOpen.href = open; viewerOpen.hidden = false; }
    else { viewerOpen.removeAttribute('href'); viewerOpen.hidden = true; }
    if (pages) {
      pageBase = pages;
      pageTotal = parseInt(card.getAttribute('data-count'), 10) || 1;
      viewer.classList.toggle('is-single', pageTotal < 2);
      showPage(1);
    } else {
      pageBase = ''; pageTotal = 1;
      viewer.classList.add('is-single');
      viewerImg.src = card.getAttribute('data-preview');
      viewerImg.alt = 'Preview pages of ' + title;
      viewerCount.textContent = '';
    }
    lastTrigger = trigger;
    if (typeof viewer.showModal === 'function') {
      viewer.showModal();
    } else {
      window.open(open || file, '_blank', 'noopener');
    }
  }
  function closeViewer() { if (viewer.open) viewer.close(); }
  if (viewer) {
    $$('.sample').forEach(function (card) {
      $$('.sample-thumb, .preview', card).forEach(function (el) {
        if (el.tagName === 'BUTTON') el.addEventListener('click', function () { openViewer(card, el); });
      });
    });
    $('#viewerClose').addEventListener('click', closeViewer);
    viewerPrev.addEventListener('click', function () { showPage(pageNow - 1); });
    viewerNext.addEventListener('click', function () { showPage(pageNow + 1); });
    viewer.addEventListener('keydown', function (e) {
      if (!pageBase) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); showPage(pageNow + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); showPage(pageNow - 1); }
      else if (e.key === 'Home') { e.preventDefault(); showPage(1); }
      else if (e.key === 'End') { e.preventDefault(); showPage(pageTotal); }
    });
    // Swipe left or right on touch screens.
    var sx = null, sy = 0;
    viewerStage.addEventListener('touchstart', function (e) { var t = e.touches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
    viewerStage.addEventListener('touchend', function (e) {
      if (sx === null || !pageBase) return;
      var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      sx = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) showPage(pageNow + (dx < 0 ? 1 : -1));
    }, { passive: true });
    viewer.addEventListener('click', function (e) { if (e.target === viewer) closeViewer(); });
    viewer.addEventListener('close', function () { if (lastTrigger) lastTrigger.focus(); });
  }

  /* ------------------------------------------------------ Inquiry builder */
  var PACKAGES = {
    'Presentation deck': ['Essential (up to 12 slides, 2–3 days)', 'Signature (up to 25 slides, 4–6 days)'],
    'Studio PDF or guide': ['Essential (up to 8 pages, 3–4 days)', 'Signature (up to 24 pages, 5–8 days)'],
    'Word formatting and proofreading': ['Format (1–2 days)', 'Format + proofread (2–4 days)'],
    'Resume': ['Resume (1–2 days)', 'Resume + cover letter (2–3 days)'],
    'Video edit': ['Short (one reel up to 60 s, 2–3 days)', 'Series (up to 4 reels, 4–6 days)']
  };

  var form = $('#inquiryForm');
  var fName = $('#fName');
  var fService = $('#fService');
  var fPackage = $('#fPackage');
  var fSize = $('#fSize');
  var fDeadline = $('#fDeadline');
  var fNotes = $('#fNotes');
  var fConfirm = $('#fConfirm');
  var formError = $('#formError');
  var previewBody = $('#previewBody');
  var previewCount = $('#previewCount');
  var sendNote = $('#sendNote');
  var defaultNote = sendNote ? sendNote.textContent : '';

  function fillPackages(service, pick) {
    var opts = PACKAGES[service] || [];
    fPackage.innerHTML = '';
    var first = document.createElement('option');
    first.value = '';
    first.textContent = 'Help me choose';
    fPackage.appendChild(first);
    opts.forEach(function (label) {
      var o = document.createElement('option');
      o.value = label;
      o.textContent = label;
      if (pick && label.indexOf(pick + ' (') === 0) o.selected = true;
      fPackage.appendChild(o);
    });
    fPackage.disabled = !opts.length;
  }

  function formatDate(v) {
    if (!v) return '';
    var d = new Date(v + 'T00:00:00');
    if (isNaN(d)) return v;
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' });
  }

  // Timing words from the quote helper ("within 2 weeks"), shown under the date
  // until the visitor picks their own.
  var timing = null;
  function setTiming(t) {
    timing = t;
    $('#timingNote').hidden = !t;
    $('#timingText').textContent = t ? (t.label === 'Start' ? 'Start: ' + t.text.toLowerCase() : t.text) : '';
  }
  function deadlineLine() {
    var date = formatDate(fDeadline.value);
    if (!timing) return 'Deadline: ' + (date || 'flexible');
    return timing.label + ': ' + (date ? date + ' (' + timing.text.toLowerCase() + ')' : timing.text);
  }

  function buildMessage() {
    var ready = (form.querySelector('input[name="ready"]:checked') || {}).value || '';
    var name = fName.value.trim();
    var lines = [];
    lines.push('Hi Paulo,');
    lines.push('');
    lines.push("I'd like a quote from Paulo Creative Studio.");
    lines.push('');
    lines.push('Service: ' + (fService.value || '(not chosen yet)'));
    if (fPackage.value) lines.push('Package: ' + fPackage.value);
    if (fSize.value.trim()) lines.push('Size: ' + fSize.value.trim());
    lines.push(deadlineLine());
    lines.push('Content ready: ' + ready);
    if (fNotes.value.trim()) {
      lines.push('');
      lines.push('About the project:');
      lines.push(fNotes.value.trim());
    }
    lines.push('');
    lines.push('The content is mine to share, and this is not a request to write graded coursework.');
    lines.push('');
    lines.push('Thanks,');
    lines.push(name || '(your name)');
    return lines.join('\n');
  }

  function render() {
    var msg = buildMessage();
    previewBody.textContent = msg;
    previewCount.textContent = msg.length + ' characters';
  }

  function validate() {
    var problems = [];
    [fName, fService].forEach(function (el) { el.removeAttribute('aria-invalid'); });
    if (!fName.value.trim()) { problems.push('your name'); fName.setAttribute('aria-invalid', 'true'); }
    if (!fService.value) { problems.push('a service'); fService.setAttribute('aria-invalid', 'true'); }
    if (!fConfirm.checked) problems.push('the confirmation box');
    if (problems.length) {
      formError.textContent = 'Please add ' + problems.join(', ').replace(/, ([^,]*)$/, ' and $1') + ' before sending.';
      formError.hidden = false;
      var firstBad = !fName.value.trim() ? fName : !fService.value ? fService : fConfirm;
      firstBad.focus({ preventScroll: false });
      return false;
    }
    formError.hidden = true;
    return true;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
  function note(text, ok) {
    sendNote.textContent = text;
    sendNote.classList.toggle('ok', !!ok);
    clearTimeout(note.t);
    note.t = setTimeout(function () { sendNote.textContent = defaultNote; sendNote.classList.remove('ok'); }, 7000);
  }

  if (form) {
    fillPackages('');
    render();
    form.addEventListener('input', render);
    form.addEventListener('change', function (e) {
      if (e.target === fService) fillPackages(fService.value);
      if (e.target === fDeadline) setTiming(null);
      if (!formError.hidden) validate();
      render();
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); });

    // Today or later for the deadline picker.
    try { fDeadline.min = new Date().toISOString().slice(0, 10); } catch (e) { /* ignore */ }

    $('#sendMessenger').addEventListener('click', function () {
      if (!validate()) return;
      var msg = buildMessage();
      // Open synchronously so mobile browsers don't block the new tab, then copy.
      var w = window.open(MESSENGER_URL, '_blank');
      if (w) { try { w.opener = null; } catch (e) { /* ignore */ } }
      copyText(msg).then(function (ok) {
        note(ok ? 'Message copied. Paste it into the Messenger chat that just opened.' : 'Messenger opened. Copy the message above and paste it into the chat.', ok);
        if (!w) window.location.href = MESSENGER_URL;
      });
    });

    $('#sendEmail').addEventListener('click', function () {
      if (!validate()) return;
      var subject = 'Studio inquiry: ' + (fService.value || 'project') + (fName.value.trim() ? ' (' + fName.value.trim() + ')' : '');
      window.location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(buildMessage());
      note('Your email app should open with the message filled in.', true);
    });

    $('#copyOnly').addEventListener('click', function () {
      copyText(buildMessage()).then(function (ok) {
        note(ok ? 'Message copied to your clipboard.' : 'Copy did not work here. Select the message above and copy it.', ok);
      });
    });

    // "Inquire about …" buttons on package cards preselect the builder.
    $$('.pkg .pick').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var card = btn.closest('.pkg');
        var service = card.getAttribute('data-service');
        fService.value = service;
        fillPackages(service, card.getAttribute('data-package'));
        render();
        revealTarget('#inquire');
        var target = document.getElementById('inquire');
        target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        setTimeout(function () { fName.focus({ preventScroll: true }); }, reduceMotion ? 0 : 450);
      });
    });

    /* Filled from "Ask Paulo's AI": the quote helper sends its answers here. On
       this page they arrive as an event; from the homepage, through sessionStorage. */
    var SERVICE_BY_ID = { decks: 'Presentation deck', pdfs: 'Studio PDF or guide', word: 'Word formatting and proofreading', resume: 'Resume', video: 'Video edit' };
    var fillNote = $('#fillNote');
    var lastFill = '';

    $('#timingClear').addEventListener('click', function () { setTiming(null); fDeadline.value = ''; render(); fDeadline.focus(); });

    // "Within a week" and friends become the last day that still fits.
    var dateFor = function (when) {
      var d = new Date();
      if (when === 'Within a week') d.setDate(d.getDate() + 7);
      else if (when === 'Within 2 weeks') d.setDate(d.getDate() + 14);
      else if (when === 'This month') d.setMonth(d.getMonth() + 1, 0);
      else return '';
      var two = function (n) { return (n < 10 ? '0' : '') + n; };
      return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
    };

    var fillFromQuote = function (q) {
      // Homepage services (VA work, websites, automation) aren't in the studio list, so add the one picked.
      var service = SERVICE_BY_ID[q.serviceId] || q.serviceName || 'Not sure yet';
      fService.value = service;
      if (fService.value !== service) { fService.add(new Option(service, service)); fService.value = service; }
      fillPackages(service, q.pkg);

      var isStart = q.engagement === 'Full-time' || q.engagement === 'Part-time';
      fDeadline.value = isStart ? '' : dateFor(q.when);
      setTiming(q.when && q.when !== 'Flexible' ? { label: isStart ? 'Start' : 'Deadline', text: q.when } : null);

      $$('input[name="ready"]', form).forEach(function (r) { if (r.value === q.ready) r.checked = true; });

      // Replace an earlier fill, but never text the visitor typed.
      var brief = [q.engagement ? 'Engagement: ' + q.engagement : '', q.details || ''].filter(Boolean).join('\n');
      var typed = (lastFill ? fNotes.value.replace(lastFill, '') : fNotes.value).trim();
      fNotes.value = [typed, brief].filter(Boolean).join('\n');
      lastFill = brief;

      formError.hidden = true;
      [fName, fService].forEach(function (el) { el.removeAttribute('aria-invalid'); });
      render();

      fillNote.textContent = 'Filled in from your quote. Check the details, ' + (fName.value.trim() ? '' : 'add your name, ') + 'then tick the box at the bottom.';
      [fService, fPackage, fDeadline, fNotes].forEach(function (el) {
        el.classList.remove('is-filled');
        if (!el.value) return;
        void el.offsetWidth; // restart the highlight on a second fill
        el.classList.add('is-filled');
      });
      revealTarget('#inquire');
      // The wrapper, not the form: the form is still sliding into place as it reveals.
      form.parentNode.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      setTimeout(function () { fName.focus({ preventScroll: true }); }, reduceMotion ? 0 : 450);
    };

    document.addEventListener('studio:fill-inquiry', function (e) { e.preventDefault(); fillFromQuote(e.detail); });
    try {
      var saved = sessionStorage.getItem('studio-quote');
      if (saved) {
        sessionStorage.removeItem('studio-quote');
        fillFromQuote(JSON.parse(saved));
      }
    } catch (e) { /* storage unavailable */ }
  }
})();
