/* =========================================================
   Hero: "Moon haze", a soft gradient with film grain.

   1. A small offscreen field holds the gradient: slate at the
      top, a warm cream haze through the middle, deep navy below.
      The haze slowly drifts and breathes, and a cool silver
      light wanders beside it.
   2. The field is scaled up, which keeps every edge soft.
   3. Film grain is laid over the top from a few prepared noise
      tiles, swapped about twelve times a second like real film.

   Pauses when off screen or the tab is hidden, and draws one
   still frame for visitors who turn off motion.
   ========================================================= */
(function () {
    const canvas = document.querySelector('.hero-glass');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const field = document.createElement('canvas');
    const fctx = field.getContext('2d');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const PALETTES = {
        dark: {
            top: [58, 64, 78],      // #3A404E
            stone: [161, 157, 152], // #A19D98
            cream: [226, 216, 199], // #E2D8C7
            steel: [116, 120, 131], // #747883
            bottom: [35, 40, 54],   // #232836
            haze: 0.74,
            grain: 0.06
        },
        light: {
            top: [178, 178, 180],
            stone: [205, 201, 195],
            cream: [246, 240, 228],
            steel: [190, 192, 199],
            bottom: [233, 229, 221],
            haze: 1,
            grain: 0.05
        }
    };
    const pick = () => PALETTES[document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'];
    let P = pick();

    let W = 0, H = 0, FW = 0, FH = 0;
    let t = Math.random() * 100;
    let last = 0, lastGrain = 0, grainIndex = 0, running = false, raf = null;
    const rgba = (c, a) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;

    // film grain: a few tiles of random speckle, light and dark
    const TILE = 200, grains = [];
    function makeGrain() {
        grains.length = 0;
        for (let k = 0; k < 4; k++) {
            const g = document.createElement('canvas');
            g.width = g.height = TILE;
            const gc = g.getContext('2d');
            const img = gc.createImageData(TILE, TILE);
            for (let i = 0; i < img.data.length; i += 4) {
                const v = Math.random() < 0.5 ? 0 : 255;
                img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
                img.data[i + 3] = Math.random() * 255 * P.grain * 2.2;
            }
            gc.putImageData(img, 0, 0);
            grains.push(ctx.createPattern(g, 'repeat'));
        }
    }

    function setup() {
        const rect = canvas.getBoundingClientRect();
        W = Math.max(1, Math.round(rect.width));
        H = Math.max(1, Math.round(rect.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        FW = Math.max(48, Math.round(W / 8));
        FH = Math.max(48, Math.round(H / 8));
        field.width = FW; field.height = FH;
        makeGrain();
    }

    function paintField(time) {
        const s = Math.sin, c = Math.cos;
        // the base: slate at the top, stone, then deep navy
        const mid = 0.5 + 0.06 * s(time * 0.045);
        let g = fctx.createLinearGradient(0, 0, 0, FH);
        g.addColorStop(0, rgba(P.top, 1));
        g.addColorStop(Math.max(0.05, mid - 0.28), rgba(P.stone, 1));
        g.addColorStop(Math.min(0.95, mid + 0.26), rgba(P.steel, 1));
        g.addColorStop(1, rgba(P.bottom, 1));
        fctx.fillStyle = g; fctx.fillRect(0, 0, FW, FH);

        // the warm cream haze, a wide soft glow that drifts and breathes
        const narrow = W < 700;
        const hx = FW * ((narrow ? 0.55 : 0.66) + 0.16 * s(time * 0.03)), hy = FH * ((narrow ? mid + 0.12 : mid - 0.02) + 0.05 * c(time * 0.04));
        const hr = Math.max(FW, FH) * (0.55 + 0.08 * s(time * 0.06));
        fctx.save();
        fctx.translate(hx, hy); fctx.scale(1.6, 0.55);
        g = fctx.createRadialGradient(0, 0, 0, 0, 0, hr);
        g.addColorStop(0, rgba(P.cream, P.haze));
        g.addColorStop(0.45, rgba(P.cream, P.haze * 0.45));
        g.addColorStop(1, rgba(P.cream, 0));
        fctx.fillStyle = g; fctx.fillRect(-hr * 2, -hr * 2, hr * 4, hr * 4);
        fctx.restore();

        // a cool silver light wandering on the other side
        const sx = FW * (0.22 + 0.12 * c(time * 0.025)), sy = FH * (0.7 + 0.08 * s(time * 0.035));
        const sr = Math.max(FW, FH) * 0.4;
        g = fctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
        g.addColorStop(0, rgba(P.stone, 0.55));
        g.addColorStop(1, rgba(P.stone, 0));
        fctx.fillStyle = g; fctx.fillRect(0, 0, FW, FH);

        // darker slate settling in at the top edge
        g = fctx.createLinearGradient(0, 0, 0, FH * 0.3);
        g.addColorStop(0, rgba(P.top, 0.85));
        g.addColorStop(1, rgba(P.top, 0));
        fctx.fillStyle = g; fctx.fillRect(0, 0, FW, FH * 0.3);
    }

    let fade = null, fadeFor = '';
    function makeFade() {
        const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#232836';
        const hex = bg.replace('#', '');
        const rgb = [0, 2, 4].map(i => parseInt(hex.length === 3 ? hex[i / 2] + hex[i / 2] : hex.slice(i, i + 2), 16));
        fade = ctx.createLinearGradient(0, H * 0.55, 0, H);
        for (let k = 0; k <= 16; k++) {
            const x = k / 16, a = x * x * (3 - 2 * x);
            fade.addColorStop(x, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${a.toFixed(3)})`);
        }
        fadeFor = W + 'x' + H + bg;
    }

    function draw() {
        paintField(t);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(field, 0, 0, W, H);
        // grain on the haze, then the fade softens it away into the page
        ctx.save();
        ctx.fillStyle = grains[grainIndex];
        ctx.translate((grainIndex * 37) % TILE, (grainIndex * 71) % TILE);
        ctx.fillRect(-TILE, -TILE, W + TILE * 2, H + TILE * 2);
        ctx.restore();
        const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
        if (!fade || fadeFor !== W + 'x' + H + bg) makeFade();
        ctx.fillStyle = fade;
        ctx.fillRect(0, H * 0.55, W, H * 0.45 + 1);
    }

    function frame(now) {
        if (running) raf = requestAnimationFrame(frame);
        if (now - last < 32) return;
        const dt = Math.min(0.1, (now - last) / 1000 || 0);
        last = now;
        t += dt * 4.5;
        if (now - lastGrain > 80) { grainIndex = (grainIndex + 1) % grains.length; lastGrain = now; }
        draw();
    }
    function start() {
        if (running || reduceMotion) return;
        running = true; last = performance.now();
        raf = requestAnimationFrame(frame);
    }
    function stop() { running = false; if (raf) cancelAnimationFrame(raf); }

    setup();
    draw();

    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => { setup(); draw(); }, 150);
    });
    document.addEventListener('themechange', () => { P = pick(); makeGrain(); fade = null; draw(); });

    if (!reduceMotion) {
        new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop())).observe(canvas);
        document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    }
})();

/* "Live from Mizavo" line under the buttons: today's numbers from
   Mizavo's public, read-only stats function (daily totals only). */
(function () {
    const live = document.querySelector('.hero-live');
    const liveStats = document.querySelector('.hero-live-stats');
    if (!live || !liveStats) return;
    const API = 'https://puhnuwstlujkvevsromj.supabase.co/rest/v1/rpc/get_portfolio_stats';
    const KEY = 'sb_publishable_hu0RB8qzJWkgLMXkVh7tgg_GrV5EpA9'; // Supabase publishable key: public by design
    const fmt = n => Number(n).toLocaleString('en-US');
    const plural = (n, one, many) => `${fmt(n)} ${n === 1 ? one : many}`;

    async function load() {
        try {
            const res = await fetch(API, {
                method: 'POST',
                headers: { apikey: KEY, 'Content-Type': 'application/json' },
                body: JSON.stringify({ p_days: 30 })
            });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const data = await res.json();
            const today = data.days[data.days.length - 1] || { answers: 0, solo: 0 };
            const sum = key => data.days.reduce((a, d) => a + (d[key] || 0), 0);
            const quiet = !today.answers && !today.solo;
            const items = quiet
                ? [['k-chat', `${plural(sum('answers'), 'chat answer', 'chat answers')} in ${data.days.length} days`],
                   ['k-solo', plural(sum('solo'), 'daily challenge', 'daily challenges')]]
                : [['k-chat', `${plural(today.answers, 'chat answer', 'chat answers')} today`],
                   ['k-solo', plural(today.solo, 'daily challenge', 'daily challenges')]];
            if (data.totals && data.totals.questions) items.push([null, `${fmt(data.totals.questions)} questions in the bank`]);
            liveStats.replaceChildren(...items.map(([dot, text]) => {
                const span = document.createElement('span');
                if (dot) { const k = document.createElement('i'); k.className = 'k ' + dot; span.appendChild(k); }
                span.appendChild(document.createTextNode(text));
                return span;
            }));
            live.hidden = false;
        } catch (e) { /* no data: the line stays hidden */ }
    }
    load();
    setInterval(() => { if (!document.hidden) load(); }, 5 * 60 * 1000);
})();

/* Typewriter tagline: types once, then the cursor keeps blinking */
(function () {
    const el = document.querySelector('.hero-typed');
    if (!el) return;
    const full = el.getAttribute('data-text') || '';
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = full; return; }
    el.textContent = '';
    let i = 0;
    setTimeout(function type() {
        el.textContent = full.slice(0, ++i);
        if (i < full.length) setTimeout(type, full[i - 1] === '/' ? 140 : 42 + Math.random() * 40);
    }, 900);
})();
