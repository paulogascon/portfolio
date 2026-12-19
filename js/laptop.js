/* ==========================================================================
   The 3D notebook in "Sample client sites".
   - js/laptop3d.js (the 3D part) loads only when a visitor comes near it.
   - The lid follows the scroll. Dragging turns it left and right, like a
     turntable. It never tips over.
   - A tap closes it: it glides back to its own angle, the window on the screen
     closes, then the lid. A second tap opens it again.
   - Every movement follows elapsed time, so it runs at the screen's own
     refresh rate. When only the key lights move, phones draw 30 times a second.
   - No WebGL, Data Saver or a very small device: the still picture stays.
   ========================================================================== */
(function () {
    'use strict';

    var root = document.documentElement;
    var box = document.getElementById('laptop');
    if (!box || !window.IntersectionObserver || !window.Promise || !window.WebGL2RenderingContext) return;

    var stage = box.querySelector('.laptop-stage');
    var canvas = box.querySelector('canvas');
    var hint = box.querySelector('.laptop-hint');
    var playBtn = box.querySelector('.laptop-play');
    var turnBtn = box.querySelector('.laptop-turn');
    var lidBtn = box.querySelector('.laptop-lid');
    var picks = [].slice.call(box.querySelectorAll('.laptop-pick'));
    var conn = navigator.connection || {};
    if (conn.saveData || /2g/.test(conn.effectiveType || '') || (navigator.deviceMemory && navigator.deviceMemory < 2)) return;

    var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    var touch = window.matchMedia('(pointer: coarse)');

    var REST = -0.38, PITCH = 0.2, TAU = Math.PI * 2;
    var STAY = 6.5, SLIDE = 0.75;              // seconds each site stays, seconds to slide to the next
    var CLOSE = 2.3, WINDOW = 0.3;             // seconds to close, the part of it used by the window

    var L = null, live = false, loading = false, near = false, raf = 0, last = 0, lastDraw = 0, dirty = true;
    var open = 0, yaw = REST, vel = 0, goal = null, clock = 0;
    var playing = !calm.matches, auto = playing, shots = {}, now = 0, next = -1, slide = 0, stay = 0, scrollY = 0, shown = 0;
    var shut = false, fold = 0, want = 0;      // fold: 0 open, 1 closed by a tap
    var dpr = 1, slow = 0, frames = 0, moved = false;

    // the key lights: pattern, speed and direction change at random, and always blend
    var keys = { hue: 0, beat: 0, a: 0, b: 0, mix: 0, x: 0, y: 10 };
    var hueSpeed = 0.1, beatSpeed = 2, hueTo = 0.1, beatTo = 2, keysLeft = 4;
    function rand(a, b) { return a + Math.random() * (b - a); }
    function dance(dt) {
        keysLeft -= dt;
        if (keysLeft <= 0) {
            keys.a = keys.mix ? keys.b : keys.a;
            keys.b = (keys.a + 1 + Math.floor(Math.random() * 4)) % 5;      // never the same one twice
            keys.mix = 0.0001;
            if (keys.b === 1) { keys.x = rand(-14, 14); keys.y = rand(6, 14); }
            hueTo = rand(0.05, 0.24) * (Math.random() < 0.5 ? -1 : 1);
            beatTo = rand(1.2, 4.6);                                        // at most 0.75 beats a second: no flashing
            keysLeft = rand(3.5, 7.5);
        }
        if (keys.mix) {
            keys.mix += dt / 1.5;
            if (keys.mix >= 1) { keys.a = keys.b; keys.mix = 0; }
        }
        var k = 1 - Math.exp(-dt / 0.9);
        hueSpeed += (hueTo - hueSpeed) * k; beatSpeed += (beatTo - beatSpeed) * k;
        keys.hue = (keys.hue + hueSpeed * dt + 1) % 1; keys.beat += beatSpeed * dt;
    }

    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
    function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

    /* ---------------- Start ---------------- */
    function start() {
        if (loading) return;
        loading = true;
        import('./laptop3d.js').then(function (m) {
            return m.createLaptop(canvas, {
                model: box.getAttribute('data-model'), ao: box.getAttribute('data-shadow'), light: box.getAttribute('data-light'),
                keys: box.getAttribute('data-keys'), glow: box.getAttribute('data-glow')
            });
        }).then(function (lap) {
            L = lap;
            return shot(0);
        }).then(function () {
            paper(); size(); pose(wanted());
            L.show(shots[0].s, 0, null, 0, 0);
            return L.ready();
        }).then(function () {
            open = wanted();
            pose(open); L.draw();
            live = true;                       // drawing earlier would stop the page while the parts are prepared
            box.classList.add('is-live');
            shot(1);
            wake();
        }).catch(fallback);
    }
    function fallback() {
        box.classList.remove('is-live');
        if (L) { try { L.drop(); } catch (e) { /* already gone */ } }
        L = null; live = false;
        cancelAnimationFrame(raf); raf = 0;
    }
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); fallback(); });

    function shot(i) {
        if (!shots[i]) {
            shots[i] = { s: null, p: null };
            shots[i].p = L.load(picks[i].getAttribute('data-shot')).then(function (s) { shots[i].s = s; wake(); return s; });
            shots[i].p.catch(function () { delete shots[i]; });
        }
        return shots[i].p;
    }

    /* ---------------- Size and colours ---------------- */
    function size() {
        var w = canvas.clientWidth, h = canvas.clientHeight;
        if (!L || !w || !h) return;
        dpr = dpr && slow ? dpr : Math.min(window.devicePixelRatio || 1, touch.matches ? 1.75 : 2);
        L.size(w, h, dpr);
        dirty = true;
    }
    function paper() {
        if (!L) return;
        var light = root.getAttribute('data-theme') === 'light';
        L.paper(light ? '#fbfaf6' : '#181a1e', light ? '#ffffff' : '#2c2f36');
        L.shade(light ? 0.42 : 0.6);
        dirty = true; wake();
    }
    new MutationObserver(paper).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    if (window.ResizeObserver) new ResizeObserver(function () { size(); wake(); }).observe(stage);
    else window.addEventListener('resize', function () { size(); wake(); });

    /* ---------------- The lid follows the scroll ---------------- */
    function wanted() {
        if (calm.matches) return 1;
        var r = stage.getBoundingClientRect(), vh = window.innerHeight || 1;
        return clamp((vh * 1.02 - (r.top + r.height / 2)) / (vh * 0.44), 0, 1);
    }
    function glide(t) { t = clamp(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); }    // starts and stops softly
    function pose(o) {
        var e = o * o * (3 - 2 * o);
        L.window(1 - glide(fold / WINDOW));
        e *= 1 - glide((fold - WINDOW * 0.8) / (1 - WINDOW * 0.8));
        L.pose(e, yaw - (1 - e) * 0.45, PITCH + (1 - e) * 0.16);
    }
    window.addEventListener('scroll', function () { if (near) wake(); }, { passive: true });

    /* ---------------- Turning: left and right only ---------------- */
    var held = null, px = 0, pt = 0, sx = 0, sy = 0, st = 0, far = false;
    stage.addEventListener('pointerdown', function (e) {
        if (!L || (e.button && e.button !== 0) || e.target.closest('button')) return;
        held = e.pointerId; px = sx = e.clientX; sy = e.clientY; pt = st = e.timeStamp; far = false; vel = 0; goal = null;
        try { stage.setPointerCapture(held); } catch (err) { /* pointer already gone */ }
        stage.classList.add('is-held');
        wake();
    });
    stage.addEventListener('pointermove', function (e) {
        if (e.pointerId !== held) return;
        if (!far) {                             // a shaky finger is still a tap
            if (Math.abs(e.clientX - sx) < 7) return;
            far = true; px = e.clientX; pt = e.timeStamp;
            return;
        }
        var dx = e.clientX - px, dt = Math.max(1, e.timeStamp - pt) / 1000;
        if (!dx) return;
        var turn = dx / Math.max(320, stage.clientWidth) * 5.2;
        yaw += turn;
        vel = vel * 0.6 + clamp(turn / dt, -9, 9) * 0.4;
        px = e.clientX; pt = e.timeStamp;
        dirty = true;
        if (!moved) { moved = true; hint.classList.add('is-hidden'); }
        wake();
    });
    function drop(e) {
        if (e.pointerId !== held) return;
        if (e.timeStamp - pt > 90 || calm.matches) vel = 0;    // stopped before letting go
        held = null;
        stage.classList.remove('is-held');
        if (e.type === 'pointerup' && !far && e.timeStamp - st < 600 && Math.abs(e.clientY - sy) < 10) lid(!shut);
        label(); wake();
    }
    /* ---------------- Tap: close the window, then the lid ---------------- */
    function lid(close) {
        if (!L) return;
        shut = close;
        turnTo(REST);
        if (calm.matches) fold = shut ? 1 : 0;
        hint.classList.add('is-hidden'); moved = true;
        lidBtn.textContent = shut ? 'Open' : 'Close';
        lidBtn.setAttribute('aria-label', shut ? 'Open the laptop' : 'Close the laptop');
        dirty = true; wake();
    }
    lidBtn.addEventListener('click', function () { lid(!shut); });
    stage.addEventListener('pointerup', drop);
    stage.addEventListener('pointercancel', drop);

    function showsBack() { return Math.cos((goal === null ? yaw : goal) - REST) < 0; }
    function label() {
        var t = showsBack() ? 'See the front' : 'See the back';
        if (turnBtn.textContent !== t) turnBtn.textContent = t;
    }
    turnBtn.addEventListener('click', function () { if (L) turnTo(showsBack() ? REST : Math.PI - 0.42); });
    function turnTo(target) {
        goal = yaw + ((target - yaw) % TAU + TAU + Math.PI) % TAU - Math.PI;    // the short way round
        if (calm.matches) { yaw = goal; goal = null; vel = 0; }
        dirty = true;
        moved = true; hint.classList.add('is-hidden');
        label(); wake();
    }

    /* ---------------- Sites on the screen ---------------- */
    function mark(i) {
        picks.forEach(function (b, k) { b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
    }
    function go(i) {
        want = i;
        mark(i);
        if (!L) return;
        shot(i).then(function () {
            if (want !== i) return;                    // another site was picked meanwhile
            if (next >= 0) { now = next; }             // a slide is still running: finish it at once
            if (i === now) { next = -1; slide = 0; dirty = true; wake(); return; }
            next = i; slide = 0;
            if (calm.matches) { now = i; next = -1; stay = 0; scrollY = 0; }
            dirty = true; wake();
        }, function () { mark(now); });
    }
    picks.forEach(function (b, i) {
        b.addEventListener('click', function () {
            auto = false;
            var poster = box.querySelector('.laptop-poster');
            if (!L && poster) poster.src = b.getAttribute('data-poster');
            if (L && shut) lid(false);
            if (L && Math.cos((goal === null ? yaw : goal) - REST) < 0.6) turnTo(REST);
            go(i);
        });
    });
    function playLabel() {
        playBtn.setAttribute('aria-label', playing ? 'Pause the laptop animation' : 'Play the laptop animation');
        playBtn.classList.toggle('is-paused', !playing);
    }
    playBtn.addEventListener('click', function () {
        playing = !playing;
        if (playing && shown >= picks.length) { shown = 0; auto = true; }
        playLabel(); wake();
    });
    playLabel();

    /* ---------------- Drawing ---------------- */
    function wake() { if (live && near && !raf && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } }

    function frame(t) {
        raf = 0;
        if (!L || !near || document.hidden) return;
        var dt = last ? Math.min(0.1, (t - last) / 1000) : 0.016;
        last = t;
        var busy = dirty, w = wanted();

        if (Math.abs(w - open) > 0.0005) { open += (w - open) * (1 - Math.exp(-dt / 0.11)); busy = true; } else if (open !== w) { open = w; busy = true; }

        if (held === null) {
            if (goal !== null) {
                // a soft spring: starts gently, stops without a bump
                var x = yaw - goal, f = 5.2, k = Math.exp(-f * dt), q = (vel + f * x) * dt;
                vel = (vel - f * q) * k; yaw = goal + (x + q) * k; busy = true;
                if (Math.abs(yaw - goal) < 0.0008 && Math.abs(vel) < 0.004) { yaw = goal; goal = null; vel = 0; }
            } else if (vel) {
                yaw += vel * dt; vel *= Math.exp(-dt / 0.34); busy = true;
                if (Math.abs(vel) < 0.02) vel = 0;
                label();
            }
        }
        if (fold !== (shut ? 1 : 0)) {
            var to = clamp(fold + (shut ? dt : -dt) / CLOSE, 0, 1);
            // closing: the lid waits until the laptop has turned back to its own angle
            if (shut && goal !== null && Math.abs(goal - yaw) > 0.3) to = Math.min(to, Math.max(fold, WINDOW * 0.8));
            fold = to; busy = true;
        }

        if (next >= 0) {
            slide += dt / SLIDE; busy = true;
            if (slide >= 1) { now = next; next = -1; slide = 0; stay = 0; scrollY = 0; }
        } else if (playing && open > 0.75 && !shut) {
            stay += dt;
            if (stay > 1.2 && scrollY < 1) scrollY = Math.min(1, scrollY + dt / 4.6);   // the page scrolls slowly
            if (auto && stay > STAY) {
                stay = 0; shown += 1;
                if (shown >= picks.length) auto = false;
                go((now + 1) % picks.length);
                if (auto) shot((now + 2) % picks.length);
            }
        }
        if (playing) { clock += dt; dance(dt); }

        // only the key lights are moving: 30 pictures a second are enough on phones
        if (busy || (playing && (!touch.matches || t - lastDraw > 30))) {
            var a = shots[now] && shots[now].s, b = next >= 0 && shots[next].s;
            if (a) L.show(a, ease(scrollY) * 0.42, b || null, 0, b ? ease(slide) : 0);
            L.rgb({ hue: keys.hue, beat: keys.beat, a: keys.a, b: keys.b, mix: ease(Math.min(1, keys.mix)), x: keys.x, y: keys.y });
            L.lift(calm.matches ? 0 : Math.sin(clock * 1.05) * 0.28);
            pose(open); L.draw();
            dirty = false;
            watch(t - lastDraw, busy);
            lastDraw = t;
        }
        if (busy || playing) raf = requestAnimationFrame(frame);
    }
    // a device that cannot keep up gets a slightly softer picture instead of stutter
    function watch(ms, busy) {
        if (!busy && touch.matches) return;
        frames = ms > 24 && ms < 200 ? frames + 1 : Math.max(0, frames - 0.5);
        if (frames > 24 && slow < 2 && dpr > 1) { slow += 1; frames = 0; dpr = Math.max(1, dpr * 0.75); size(); }
    }

    /* ---------------- Load when close, draw when visible ---------------- */
    new IntersectionObserver(function (en, ob) {
        if (en[en.length - 1].isIntersecting) { ob.disconnect(); start(); }
    }, { rootMargin: '900px 0px' }).observe(stage);
    new IntersectionObserver(function (en) {
        near = en[en.length - 1].isIntersecting;
        if (near) wake();
        else if (shut) { lid(false); fold = 0; }       // ready to open again on the next visit
    }, { rootMargin: '60px 0px' }).observe(stage);
    document.addEventListener('visibilitychange', wake);
})();
