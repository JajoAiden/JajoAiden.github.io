/* =========================================================
   Hero: "Autumn ridge", a warm gradient drawn as diamond dots.

   1. A small offscreen field holds the gradient: near-black
      brown at the top, rust and copper through the middle and a
      warm sand glow rising from below. The glow drifts slowly.
   2. The canvas is cut into 13px cells. Each cell draws one
      diamond, coloured by the field and sized by how bright the
      field is there, so the light reads as a halftone print.
   3. A slow ripple passes through the dot sizes, so the pattern
      breathes even where the colour is steady.

   Pauses when off screen or the tab is hidden, and draws one
   still frame for visitors who turn off motion.
   ========================================================= */
(function () {
    const canvas = document.querySelector('.hero-glass');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const field = document.createElement('canvas');
    const fctx = field.getContext('2d', { willReadFrequently: true });
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const PALETTES = {
        dark: {
            ground: '#1C110B',
            stops: [[36, 22, 15], [93, 46, 28], [164, 86, 49], [211, 141, 92], [234, 192, 140]],
            glow: 1, minDot: 0.12
        },
        light: {
            ground: '#F6EBDD',
            stops: [[236, 214, 190], [226, 178, 132], [211, 141, 92], [190, 112, 70], [164, 86, 49]],
            glow: 0.9, minDot: 0.1
        }
    };
    const pick = () => PALETTES[document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'];
    let P = pick();

    const CELL = 13;
    let W = 0, H = 0, COLS = 0, ROWS = 0;
    let t = Math.random() * 100;
    let last = 0, running = false, raf = null;
    const rgb = c => `rgb(${c[0]}, ${c[1]}, ${c[2]})`;

    function setup() {
        const rect = canvas.getBoundingClientRect();
        W = Math.max(1, Math.round(rect.width));
        H = Math.max(1, Math.round(rect.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        COLS = Math.ceil(W / CELL) + 1;
        ROWS = Math.ceil(H / CELL) + 1;
        field.width = COLS; field.height = ROWS;   // one field pixel per dot
    }

    // the light: a dark top, a copper body and a sand glow rising from below
    function paintField(time) {
        const s = Math.sin, c = Math.cos, S = P.stops;
        const lift = 0.04 * s(time * 0.05);
        let g = fctx.createLinearGradient(0, 0, 0, ROWS);
        g.addColorStop(0, rgb(S[0]));
        g.addColorStop(0.28 + lift, rgb(S[1]));
        g.addColorStop(0.55 + lift, rgb(S[2]));
        g.addColorStop(0.78 + lift, rgb(S[3]));
        g.addColorStop(1, rgb(S[4]));
        fctx.fillStyle = g; fctx.fillRect(0, 0, COLS, ROWS);

        // a warm glow that wanders along the lower half
        const narrow = W < 700;
        const gx = COLS * ((narrow ? 0.6 : 0.7) + 0.18 * s(time * 0.03));
        const gy = ROWS * ((narrow ? 0.84 : 0.72) + 0.08 * c(time * 0.04));
        const gr = Math.max(COLS, ROWS) * (0.45 + 0.06 * s(time * 0.07));
        g = fctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
        g.addColorStop(0, `rgba(${S[4][0]}, ${S[4][1]}, ${S[4][2]}, ${0.85 * P.glow})`);
        g.addColorStop(0.5, `rgba(${S[3][0]}, ${S[3][1]}, ${S[3][2]}, ${0.35 * P.glow})`);
        g.addColorStop(1, `rgba(${S[3][0]}, ${S[3][1]}, ${S[3][2]}, 0)`);
        fctx.fillStyle = g; fctx.fillRect(0, 0, COLS, ROWS);

        // keep the top left dark so the name stays easy to read
        const dx = COLS * (narrow ? 0.35 : 0.15), dy = ROWS * (narrow ? 0.45 : 0.35);
        g = fctx.createRadialGradient(dx, dy, 0, dx, dy, COLS * (narrow ? 0.75 : 0.55));
        g.addColorStop(0, `rgba(${S[0][0]}, ${S[0][1]}, ${S[0][2]}, ${narrow ? 0.5 : 0.55})`);
        g.addColorStop(1, `rgba(${S[0][0]}, ${S[0][1]}, ${S[0][2]}, 0)`);
        fctx.fillStyle = g; fctx.fillRect(0, 0, COLS, ROWS);
    }

    // the bottom fades into the page: dots shrink and take on the page colour
    function bgColour() {
        const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || P.ground;
        const h = bg.replace('#', '');
        return [0, 2, 4].map(i => parseInt(h.length === 3 ? h[i / 2] + h[i / 2] : h.slice(i, i + 2), 16));
    }
    let BG = null;

    function draw() {
        paintField(t);
        const px = fctx.getImageData(0, 0, COLS, ROWS).data;
        if (!BG) BG = bgColour();
        ctx.fillStyle = `rgb(${BG[0]}, ${BG[1]}, ${BG[2]})`;
        ctx.fillRect(0, 0, W, H);
        const lightMode = document.documentElement.getAttribute('data-theme') === 'light';
        const half = CELL / 2;
        // on wide screens the text sits on the left, so dots there stay small and quiet
        const wide = W >= 700;
        const shield = new Float32Array(COLS);
        for (let col = 0; col < COLS; col++) {
            let k = ((col * CELL) / W - 0.3) / 0.45; k = k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
            shield[col] = wide ? 0.4 + 0.6 * k : 1;
        }
        for (let r = 0; r < ROWS; r++) {
            const y = r * CELL + half;
            const yf = y / H;
            // fade: smoothstep over the bottom 40%
            let f = (yf - 0.6) / 0.4; f = f <= 0 ? 0 : f >= 1 ? 1 : f * f * (3 - 2 * f);
            for (let col = 0; col < COLS; col++) {
                const i = (r * COLS + col) * 4;
                let R = px[i], G = px[i + 1], B = px[i + 2];
                const lum = (0.299 * R + 0.587 * G + 0.114 * B) / 255;
                const tone = lightMode ? 1 - lum : lum;   // light mode: darker ink makes bigger dots
                const ripple = 0.08 * Math.sin(col * 0.22 + r * 0.31 - t * 0.9);
                let size = P.minDot + (0.98 - P.minDot) * Math.min(1, Math.max(0, tone * 1.05 + ripple));
                size *= (1 - f) * shield[col];
                if (size < 0.06) continue;
                R = R + (BG[0] - R) * f; G = G + (BG[1] - G) * f; B = B + (BG[2] - B) * f;
                const x = col * CELL + half, d = half * size;
                ctx.fillStyle = `rgb(${R | 0}, ${G | 0}, ${B | 0})`;
                ctx.beginPath();
                ctx.moveTo(x, y - d); ctx.lineTo(x + d, y); ctx.lineTo(x, y + d); ctx.lineTo(x - d, y);
                ctx.closePath(); ctx.fill();
            }
        }
    }

    function frame(now) {
        if (running) raf = requestAnimationFrame(frame);
        if (now - last < 40) return;   // ~25 fps
        const dt = Math.min(0.1, (now - last) / 1000 || 0);
        last = now;
        t += dt * 4.5;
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
    document.addEventListener('themechange', () => { P = pick(); BG = null; draw(); });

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
