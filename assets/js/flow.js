// Homepage header graphic: strands of data fan in from above and below and meet at a few points,
// in the site's teal and tan. They draw in on load, then sway slowly while small pulses of light
// travel along them into the meeting points. Pauses when off screen; still for reduced motion.
(function () {
    var c = document.querySelector('.flow');
    if (!c || !c.getContext) return;
    var ctx = c.getContext('2d');
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var colors = ['124,194,181', '150,210,196', '206,214,190', '217,185,143', '192,140,96'];
    var N = 28, strands = [], t0 = null, running = false, visible = true;

    function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

    function build() {
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var W = c.clientWidth, H = c.clientHeight;
        c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var narrow = W < 760, r = rng(7), mid = narrow ? H - 105 : H * 0.6, gap = narrow ? 18 : 24;
        var x0 = narrow ? 0.12 : 0.6, x1 = narrow ? 0.88 : 0.92, per = narrow ? 16 : 26;
        strands = [];
        colors.forEach(function (col, i) {
            var hx = W * (x0 + (x1 - x0) * i / (colors.length - 1));
            [-1, 1].forEach(function (side) {
                var hy = mid + side * gap;
                for (var k = 0; k < per; k++) {
                    var sx = hx + (r() - 0.5) * W * (narrow ? 1.4 : 1.1);
                    var sy = side < 0 ? -20 + r() * H * 0.3 : H + 20 - r() * H * 0.3;
                    strands.push({
                        sx: sx, sy: sy, hx: hx, hy: hy, side: side, col: col,
                        p1y: sy + (hy - sy) * (0.45 + r() * 0.25), k2: 0.08 + r() * 0.12, d2: 20 + r() * 30,
                        a: 0.3 + r() * 0.4, w: 0.6 + r() * 0.7, dot: 1.2 + r() * 1.5, mid: r() < 0.25, delay: r() * 0.25,
                        ph: r() * 6.28, amp: 6 + r() * 16, sp: 0.05 + r() * 0.07, off: r(), pulse: r() < 0.45
                    });
                }
            });
        });
    }

    function path(s, time) { // points from the meeting point outward, with a slow sway
        var sw = Math.sin(time * 0.00045 + s.ph), sx = s.sx + sw * s.amp * 0.6, sy = s.sy;
        var p1x = sx + sw * s.amp, p1y = s.p1y;
        var p2x = s.hx + (sx - s.hx) * s.k2 + sw * s.amp * 0.3, p2y = s.hy - s.side * s.d2;
        var pts = [];
        for (var j = 0; j <= N; j++) {
            var t = 1 - j / N, u = 1 - t;
            pts.push([u*u*u*sx + 3*u*u*t*p1x + 3*u*t*t*p2x + t*t*t*s.hx, u*u*u*sy + 3*u*u*t*p1y + 3*u*t*t*p2y + t*t*t*s.hy]);
        }
        return pts;
    }

    function draw(p, time) {
        ctx.clearRect(0, 0, c.width, c.height);
        strands.forEach(function (s) {
            var q = Math.max(0, Math.min(1, (p - s.delay) / (1 - s.delay)));
            if (!q) return;
            var pts = path(s, time), n = Math.max(1, Math.round(q * N)), end = pts[n];
            ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
            for (var j = 1; j <= n; j++) ctx.lineTo(pts[j][0], pts[j][1]);
            ctx.strokeStyle = 'rgba(' + s.col + ',' + s.a * 0.55 + ')'; ctx.lineWidth = s.w; ctx.stroke();
            ctx.fillStyle = 'rgba(' + s.col + ',' + Math.min(1, s.a + 0.2) + ')';
            if (s.mid && n >= N / 2) { ctx.beginPath(); ctx.arc(pts[N / 2][0], pts[N / 2][1], s.dot * 0.8, 0, 6.3); ctx.fill(); }
            if (q === 1) { ctx.beginPath(); ctx.arc(end[0], end[1], s.dot, 0, 6.3); ctx.fill(); }
            if (q === 1 && s.pulse && time) { // a short bright segment travelling inward
                var f = 1 - ((time * 0.001 * s.sp + s.off) % 1), i = Math.floor(f * (N - 3));
                ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]);
                ctx.lineTo(pts[i + 1][0], pts[i + 1][1]); ctx.lineTo(pts[i + 2][0], pts[i + 2][1]);
                ctx.strokeStyle = 'rgba(' + s.col + ',' + Math.min(1, s.a + 0.45) + ')'; ctx.lineWidth = s.w + 0.8; ctx.stroke();
            }
        });
    }

    function frame(ts) {
        if (!visible || document.hidden) { running = false; return; }
        if (t0 === null) t0 = ts;
        var t = Math.min(1, (ts - t0) / 2200);
        draw(1 - Math.pow(1 - t, 3), ts - t0);
        requestAnimationFrame(frame);
    }
    function go() { if (!running && !still) { running = true; requestAnimationFrame(frame); } }

    build();
    if (still) draw(1, 0); else go();
    var lastW = c.clientWidth, lastH = c.clientHeight;
    var flowResize = new ResizeObserver(function () {
        if (c.clientWidth === lastW && c.clientHeight === lastH) return;
        lastW = c.clientWidth; lastH = c.clientHeight;
        build(); if (still) draw(1, 0);
    });
    flowResize.observe(c);
    if ('IntersectionObserver' in window) {
        var flowSeen = new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) go(); });
        flowSeen.observe(c);
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) go(); });
})();
