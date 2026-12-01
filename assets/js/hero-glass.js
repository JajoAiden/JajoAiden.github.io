/* =========================================================
   Hero: ribbed (fluted) glass over slowly moving color.

   1. A small offscreen "light field" is painted each frame:
      a deep teal glow, a soft gray glow at the top left and a
      diagonal copper band. Each drifts on its own slow cycle.
   2. The visible canvas is cut into vertical ribs. Every rib
      shows a wider slice of the field squeezed into its width
      and nudged sideways, which is what makes fluted glass
      smear and repeat the light behind it.
   3. A shading pattern gives each rib a dark edge and a soft
      highlight, like the curve of real glass.

   Pauses when the hero is off screen or the tab is hidden, and
   draws one still frame for visitors who turn off motion.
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
            base: '#141412',
            teal: [93, 90, 82],       // Dravit grey
            navy: [36, 35, 32],
            glow: [186, 180, 166],    // metallic highlight
            band: [132, 108, 58],     // muted gold
            core: [196, 166, 104],    // soft gold
            edgeA: 0.6,
            shine: 0.26
        },
        light: {
            base: '#EEECE7',
            teal: [176, 171, 160],
            navy: [226, 223, 216],
            glow: [255, 255, 255],
            band: [170, 140, 80],
            core: [214, 192, 140],
            edgeA: 0.16,
            shine: 0.55
        }
    };
    const pick = () => PALETTES[document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'];
    let P = pick();

    let W = 0, H = 0, FW = 0, FH = 0, RIB = 24;
    let ribPattern = null;
    let t = Math.random() * 100;   // start each visit at a different moment
    let last = 0, running = false, raf = null;

    const rgba = (c, a) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;

    function makeRibPattern() {
        // one flute in cross-section: dark curved edges, a crisp shine line,
        // a soft body highlight and a faint bounce light on the far side
        const r = document.createElement('canvas');
        r.width = RIB; r.height = 4;
        const g = r.getContext('2d');
        const grad = g.createLinearGradient(0, 0, RIB, 0);
        const S = P.shine;
        grad.addColorStop(0.00, `rgba(0, 0, 0, ${P.edgeA})`);
        grad.addColorStop(0.07, `rgba(255, 255, 255, ${S * 0.9})`);   // crisp rim highlight
        grad.addColorStop(0.12, `rgba(0, 0, 0, ${P.edgeA * 0.35})`);
        grad.addColorStop(0.30, 'rgba(255, 255, 255, 0)');
        grad.addColorStop(0.40, `rgba(255, 255, 255, ${S * 0.55})`);  // soft body shine
        grad.addColorStop(0.50, 'rgba(255, 255, 255, 0)');
        grad.addColorStop(0.78, 'rgba(0, 0, 0, 0)');
        grad.addColorStop(0.90, `rgba(0, 0, 0, ${P.edgeA * 0.55})`);
        grad.addColorStop(1.00, `rgba(0, 0, 0, ${P.edgeA})`);
        g.fillStyle = grad;
        g.fillRect(0, 0, RIB, 4);
        ribPattern = ctx.createPattern(r, 'repeat');
    }

    function setup() {
        const rect = canvas.getBoundingClientRect();
        W = Math.max(1, Math.round(rect.width));
        H = Math.max(1, Math.round(rect.height));
        canvas.width = W;          // the glass is soft by nature, so 1x is plenty and keeps it smooth
        canvas.height = H;
        RIB = W < 700 ? 16 : 24;
        FW = Math.max(64, Math.round(W / 6));
        FH = Math.max(64, Math.round(H / 6));
        field.width = FW;
        field.height = FH;
        makeRibPattern();
    }

    // the light behind the glass
    function paintField(time) {
        const s = Math.sin, c = Math.cos;
        fctx.globalCompositeOperation = 'source-over';
        fctx.fillStyle = P.base;
        fctx.fillRect(0, 0, FW, FH);

        // deep teal wash on the left, drifting
        let x = FW * (0.28 + 0.06 * s(time * 0.05)), y = FH * (0.45 + 0.08 * c(time * 0.04));
        let g = fctx.createRadialGradient(x, y, 0, x, y, FW * 0.62);
        g.addColorStop(0, rgba(P.teal, 0.95));
        g.addColorStop(0.55, rgba(P.teal, 0.45));
        g.addColorStop(1, rgba(P.teal, 0));
        fctx.fillStyle = g; fctx.fillRect(0, 0, FW, FH);

        // navy toward the top right
        x = FW * (0.8 + 0.05 * c(time * 0.03)); y = FH * 0.15;
        g = fctx.createRadialGradient(x, y, 0, x, y, FW * 0.45);
        g.addColorStop(0, rgba(P.navy, 0.8));
        g.addColorStop(1, rgba(P.navy, 0));
        fctx.fillStyle = g; fctx.fillRect(0, 0, FW, FH);

        // soft gray glow at the top left, breathing
        x = FW * (0.08 + 0.03 * s(time * 0.07)); y = FH * (0.12 + 0.04 * c(time * 0.06));
        g = fctx.createRadialGradient(x, y, 0, x, y, FW * (0.2 + 0.03 * s(time * 0.09)));
        g.addColorStop(0, rgba(P.glow, 0.85));
        g.addColorStop(1, rgba(P.glow, 0));
        fctx.fillStyle = g; fctx.fillRect(0, 0, FW, FH);

        // diagonal copper band, sliding slowly across its own width
        fctx.save();
        const tall = H > W; // phones: lift the band so it crosses the screen
        fctx.translate(FW * ((tall ? 0.62 : 0.74) + 0.09 * s(time * 0.035)), FH * ((tall ? 0.6 : 0.78) + 0.07 * c(time * 0.03)));
        fctx.rotate((tall ? -1.0 : -0.62) + 0.1 * s(time * 0.025));
        const bw = FH * (0.42 + 0.06 * s(time * 0.05));
        g = fctx.createLinearGradient(0, -bw / 2, 0, bw / 2);
        g.addColorStop(0, rgba(P.band, 0));
        g.addColorStop(0.35, rgba(P.band, 0.6));
        g.addColorStop(0.5, rgba(P.core, 0.78));
        g.addColorStop(0.65, rgba(P.band, 0.55));
        g.addColorStop(1, rgba(P.band, 0));
        fctx.fillStyle = g;
        fctx.fillRect(-FW * 1.5, -bw / 2, FW * 3, bw);
        fctx.restore();
    }

    // look at the field through the ribs
    function paintGlass(time) {
        const ribs = Math.ceil(W / RIB) + 1;
        const scaleX = FW / W;
        for (let i = 0; i < ribs; i++) {
            const dx = i * RIB;
            const centre = (dx + RIB / 2) * scaleX;
            // each flute sees a wider slice than it covers, squeezed in, nudged sideways and flipped
            const span = RIB * 2.8 * scaleX;
            const shift = Math.sin(i * 0.9 + time * 0.35) * RIB * 0.9 * scaleX;
            let sx = centre - span / 2 + shift;
            sx = Math.max(0, Math.min(FW - span, sx));
            ctx.save();
            ctx.translate(dx + RIB, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(field, sx, 0, span, FH, 0, 0, RIB, H);
            ctx.restore();
        }
        ctx.fillStyle = ribPattern;
        ctx.fillRect(0, 0, W, H);

        // a soft sheen that drifts across the glass, like light catching it
        const sweep = ((time * 0.06) % 1.6) - 0.3;
        const sxp = sweep * W;
        const sheen = ctx.createLinearGradient(sxp - W * 0.25, 0, sxp + W * 0.25, H * 0.35);
        sheen.addColorStop(0, 'rgba(255, 255, 255, 0)');
        sheen.addColorStop(0.5, `rgba(255, 255, 255, ${P.shine * 0.22})`);
        sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = sheen;
        ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'source-over';
    }

    let fade = null, fadeFor = '';
    function makeFade() {
        // the bottom 45% eases into the page background along a smoothstep curve
        const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || P.base;
        const hex = bg.replace('#', '');
        const rgb = [0, 2, 4].map(i => parseInt(hex.length === 3 ? hex[i / 2] + hex[i / 2] : hex.slice(i, i + 2), 16));
        const start = H * 0.55;
        fade = ctx.createLinearGradient(0, start, 0, H);
        for (let k = 0; k <= 16; k++) {
            const x = k / 16;
            const a = x * x * (3 - 2 * x);
            fade.addColorStop(x, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${a.toFixed(3)})`);
        }
        fadeFor = W + 'x' + H + bg;
    }

    function draw() {
        paintField(t);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        paintGlass(t);
        const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
        if (!fade || fadeFor !== W + 'x' + H + bg) makeFade();
        ctx.fillStyle = fade;
        ctx.fillRect(0, H * 0.55, W, H * 0.45 + 1);
    }

    function frame(now) {
        if (running) raf = requestAnimationFrame(frame);
        if (now - last < 32) return; // ~30 fps is plenty for slow motion, and easier on batteries
        const dt = Math.min(0.1, (now - last) / 1000 || 0);
        last = now;
        t += dt * 3;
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
    document.addEventListener('themechange', () => { P = pick(); makeRibPattern(); fade = null; draw(); });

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
