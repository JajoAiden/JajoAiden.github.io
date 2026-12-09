// Homepage header: strands of data fan in from above and below and meet at points just above and
// below the name, in the site's teal and tan. They draw in on load, sway slowly and carry soft pulses
// inward. Scrolling away opens the gap and fades the header out. Pauses off screen; still for reduced motion.
(function () {
    var hero = document.querySelector('.hero'), c = hero && hero.querySelector('.flow'), core = hero && hero.querySelector('.hero-core');
    if (!c || !c.getContext) return;
    var ctx = c.getContext('2d');
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var colors = ['124,194,181', '150,210,196', '214,214,192', '217,185,143', '196,138,92'];
    var N = 72, strands = [], t0 = null, running = false, visible = true, W = 0, H = 0, coreTop = 0, coreBot = 0;

    function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

    function build() {
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = c.clientWidth; H = c.clientHeight;
        c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var hr = hero.getBoundingClientRect(), cr = core.getBoundingClientRect(), h1 = core.querySelector('h1').getBoundingClientRect();
        coreTop = cr.top - hr.top; coreBot = cr.bottom - hr.top;
        var narrow = W < 760, r = rng(11), cx = W / 2, span = Math.min(h1.width * 0.82, W * 0.8);
        var per = narrow ? 20 : 36;
        strands = [];
        colors.forEach(function (col, i) {
            var hx = cx - span / 2 + span * i / (colors.length - 1);
            [-1, 1].forEach(function (side) {
                for (var k = 0; k < per; k++) {
                    var spread = (r() - 0.5) * 2, sx = hx + spread * W * 0.62;
                    var depth = side < 0 ? coreTop : H - coreBot;
                    var sy = side < 0 ? -30 + r() * depth * 0.55 : H + 30 - r() * depth * 0.55;
                    strands.push({
                        sx: sx, sy: sy, hx: hx, side: side, col: col,
                        k1: 0.4 + r() * 0.3, k2: 0.06 + r() * 0.12, d2: 0.35 + r() * 0.35,
                        a: 0.28 + r() * 0.42, w: 0.55 + r() * 0.75, dot: 1.1 + r() * 1.6, mid: r() < 0.3, delay: r() * 0.3,
                        ph: r() * 6.283, amp: 8 + r() * 18, sp: 0.045 + r() * 0.06, off: r(), pulse: r() < 0.4
                    });
                }
            });
        });
    }

    function path(s, time, open) {
        var hy = s.side < 0 ? coreTop - 14 - open : coreBot + 14 + open;
        var sw = Math.sin(time * 0.0004 + s.ph), sx = s.sx + sw * s.amp * 0.6, sy = s.sy - s.side * open * 0.4;
        var p1x = sx + sw * s.amp, p1y = sy + (hy - sy) * s.k1;
        var p2x = s.hx + (sx - s.hx) * s.k2 + sw * s.amp * 0.25, p2y = hy + (sy - hy) * s.d2 * 0.5;
        var pts = new Array(N + 1);
        for (var j = 0; j <= N; j++) { // from the meeting point outward
            var t = 1 - j / N, u = 1 - t, a = u*u*u, b = 3*u*u*t, cc = 3*u*t*t, d = t*t*t;
            pts[j] = [a*sx + b*p1x + cc*p2x + d*s.hx, a*sy + b*p1y + cc*p2y + d*hy];
        }
        return pts;
    }

    function at(pts, f) { // a point a fraction f of the way along, interpolated so pulses glide
        var x = f * N, i = Math.min(N - 1, Math.floor(x)), k = x - i;
        return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
    }

    function draw(p, time, scroll) {
        ctx.clearRect(0, 0, W, H);
        var open = scroll * H * 0.22, fade = 1 - scroll * 0.75;
        ctx.lineCap = 'round';
        for (var n = 0; n < strands.length; n++) {
            var s = strands[n], q = Math.max(0, Math.min(1, (p - s.delay) / (1 - s.delay)));
            if (!q) continue;
            var pts = path(s, time, open), m = q * N, last = Math.floor(m), a = s.a * fade;
            ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
            for (var j = 1; j <= last; j++) ctx.lineTo(pts[j][0], pts[j][1]);
            var end = q < 1 ? at(pts, q) : pts[N];
            ctx.lineTo(end[0], end[1]);
            ctx.strokeStyle = 'rgba(' + s.col + ',' + a * 0.5 + ')'; ctx.lineWidth = s.w; ctx.stroke();
            ctx.fillStyle = 'rgba(' + s.col + ',' + Math.min(1, a + 0.2) + ')';
            if (s.mid && q > 0.5) { var mp = pts[N >> 1]; ctx.beginPath(); ctx.arc(mp[0], mp[1], s.dot * 0.75, 0, 6.283); ctx.fill(); }
            if (q === 1) { ctx.beginPath(); ctx.arc(end[0], end[1], s.dot, 0, 6.283); ctx.fill(); }
            if (q === 1 && s.pulse && time) { // a soft pulse gliding inward
                var f = 1 - ((time * 0.001 * s.sp + s.off) % 1), tail = Math.min(0.1, 1 - f);
                var h = at(pts, f), tl = at(pts, f + tail), g = ctx.createLinearGradient(tl[0], tl[1], h[0], h[1]);
                var edge = Math.min(1, f * 6, (1 - f) * 6);
                g.addColorStop(0, 'rgba(' + s.col + ',0)'); g.addColorStop(1, 'rgba(' + s.col + ',' + Math.min(1, a + 0.5) * edge + ')');
                ctx.beginPath(); ctx.moveTo(tl[0], tl[1]);
                var i0 = Math.ceil((f + tail) * N) - 1;
                for (var k = i0; k > f * N && k > 0; k--) ctx.lineTo(pts[k][0], pts[k][1]);
                ctx.lineTo(h[0], h[1]);
                ctx.strokeStyle = g; ctx.lineWidth = s.w + 0.9; ctx.stroke();
            }
        }
    }

    function scrollP() { return Math.max(0, Math.min(1, window.scrollY / (hero.offsetHeight || 1))); }
    function frame(ts) {
        if (!visible || document.hidden) { running = false; return; }
        if (t0 === null) t0 = ts;
        var t = Math.min(1, (ts - t0) / 2600), sp = scrollP();
        draw(1 - Math.pow(1 - t, 3), ts - t0, sp);
        core.style.transform = 'translateY(' + (sp * 90).toFixed(1) + 'px) scale(' + (1 - sp * 0.06).toFixed(4) + ')';
        core.style.opacity = Math.max(0, 1 - sp * 1.4).toFixed(3);
        requestAnimationFrame(frame);
    }
    function go() { if (!running && !still) { running = true; requestAnimationFrame(frame); } }

    function setup() { build(); if (still) draw(1, 0, 0); }
    setup();
    if (!still) go();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(setup); // the name's width changes once the serif loads
    var lastW = c.clientWidth, lastH = c.clientHeight;
    var flowResize = new ResizeObserver(function () {
        if (c.clientWidth === lastW && Math.abs(c.clientHeight - lastH) < 80) return; // ignore mobile toolbar wobble
        lastW = c.clientWidth; lastH = c.clientHeight; setup();
    });
    flowResize.observe(c);
    if ('IntersectionObserver' in window) {
        var flowSeen = new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) go(); });
        flowSeen.observe(hero);
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) go(); });
})();
