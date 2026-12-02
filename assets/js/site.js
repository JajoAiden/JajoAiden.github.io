// Top bar: a hairline appears once you scroll
const topbar = document.querySelector('.topbar');
if (topbar) {
    const onScroll = () => topbar.classList.toggle('is-scrolled', window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
}

// Phone menu
const menuBtn = document.querySelector('.topbar-menu');
if (topbar && menuBtn) {
    const setOpen = open => {
        topbar.classList.toggle('is-open', open);
        menuBtn.setAttribute('aria-expanded', String(open));
        menuBtn.textContent = open ? 'Close' : 'Menu';
    };
    menuBtn.addEventListener('click', () => setOpen(!topbar.classList.contains('is-open')));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
    topbar.querySelectorAll('.topbar-panel a').forEach(a => a.addEventListener('click', () => setOpen(false)));
}

// In-page links land just below the top bar
document.querySelectorAll('a[href^="#"], a[href^="/#"]').forEach(a => {
    a.addEventListener('click', e => {
        const hash = a.getAttribute('href').replace(/^\//, '');
        if (hash.length < 2 || (a.getAttribute('href').startsWith('/') && location.pathname !== '/' && !location.pathname.endsWith('index.html'))) return;
        const target = document.querySelector(hash);
        if (!target) return;
        e.preventDefault();
        window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - 72, behavior: 'smooth' });
        history.replaceState(null, '', hash);
    });
});

// Gentle fade-in, once per element
if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    document.querySelectorAll('.reveal').forEach(el => io.observe(el));
} else {
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('is-visible'));
}

// "Live on Mizavo": daily totals from Mizavo's public, read-only stats function
(function () {
    const live = document.querySelector('.live');
    const out = document.querySelector('.live-stats');
    if (!live || !out) return;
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
            const parts = quiet
                ? [`${plural(sum('answers'), 'chat answer', 'chat answers')} in ${data.days.length} days`, plural(sum('solo'), 'daily challenge', 'daily challenges')]
                : [`${plural(today.answers, 'chat answer', 'chat answers')} today`, plural(today.solo, 'daily challenge', 'daily challenges')];
            out.replaceChildren(...parts.flatMap((p, i) => {
                const s = document.createElement('span'); s.textContent = p;
                if (!i) return [s];
                const d = document.createElement('span'); d.className = 'sep'; d.textContent = '·';
                return [d, s];
            }));
            live.hidden = false;
        } catch (e) { /* no data: the line stays hidden */ }
    }
    load();
    setInterval(() => { if (!document.hidden) load(); }, 5 * 60 * 1000);
})();

// Light / dark switch: dark by default, remembers the visitor's choice
(function () {
    const btn = document.querySelector('.theme-toggle');
    const root = document.documentElement;
    if (!btn) return;
    const sync = () => btn.setAttribute('aria-label', root.getAttribute('data-theme') === 'light' ? 'Switch to dark mode' : 'Switch to light mode');
    sync();
    btn.addEventListener('click', () => {
        const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        root.classList.add('theme-anim');
        root.setAttribute('data-theme', next);
        try { localStorage.setItem('theme', next); } catch (e) {}
        sync();
        document.dispatchEvent(new CustomEvent('themechange'));
        setTimeout(() => root.classList.remove('theme-anim'), 450);
    });
})();

/* Woven leather panel (after the intrecciato weave).
   The panel is a grid turned 45 degrees. Each cell holds one strip of
   leather, lying across or along the grid in a checkerboard, so every
   strip looks like it passes over one neighbour and under the next.
   Each strip is shaded darker toward both ends, where it tucks under,
   with a fine grain on top. A soft band of light drifts slowly across
   the weave; that is the only motion. */
(function () {
    const fig = document.querySelector('.weave');
    if (!fig) return;
    const canvas = fig.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const LEATHER = {
        dark:  { base: [70, 40, 23], high: [150, 94, 56], deep: [22, 12, 7], gap: '#0E0805' },
        light: { base: [104, 62, 36], high: [182, 122, 78], deep: [40, 22, 12], gap: '#1A0F08' }
    };
    let L, W, H, dpr, tiles = null, t = Math.random() * 10, raf = null, running = false, last = 0;
    const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
    const rgb = c => `rgb(${c[0]},${c[1]},${c[2]})`;

    // one strip, drawn once to an offscreen canvas per orientation
    function makeTiles(cell) {
        const len = cell * 1.38, wid = cell * 0.6, r = wid * 0.16;
        const make = (w, h, alongX) => {
            const c = document.createElement('canvas');
            c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
            const g = c.getContext('2d'); g.scale(dpr, dpr);
            g.beginPath(); g.roundRect(0, 0, w, h, r); g.clip();
            // darker toward both ends, where the strip goes under
            const lg = alongX ? g.createLinearGradient(0, 0, w, 0) : g.createLinearGradient(0, 0, 0, h);
            lg.addColorStop(0, rgb(L.deep)); lg.addColorStop(0.18, rgb(L.base));
            lg.addColorStop(0.5, rgb(mix(L.base, L.high, 0.55))); lg.addColorStop(0.82, rgb(L.base)); lg.addColorStop(1, rgb(L.deep));
            g.fillStyle = lg; g.fillRect(0, 0, w, h);
            // rounded across the width: a soft highlight down the middle
            const cg = alongX ? g.createLinearGradient(0, 0, 0, h) : g.createLinearGradient(0, 0, w, 0);
            cg.addColorStop(0, 'rgba(0,0,0,0.28)'); cg.addColorStop(0.45, 'rgba(255,225,190,0.10)'); cg.addColorStop(1, 'rgba(0,0,0,0.35)');
            g.fillStyle = cg; g.fillRect(0, 0, w, h);
            // pebbled grain
            for (let i = 0; i < w * h * 0.35; i++) {
                const a = Math.random() * 0.10;
                g.fillStyle = Math.random() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,220,180,${a * 0.6})`;
                g.fillRect(Math.random() * w, Math.random() * h, 1, 1);
            }
            // a thin lit edge on the leading side
            g.strokeStyle = 'rgba(214,150,96,0.2)'; g.lineWidth = 1.2;
            g.beginPath(); g.roundRect(0.5, 0.5, w - 1, h - 1, r); g.stroke();
            return c;
        };
        return { cell, len, wid, across: make(len, wid, true), along: make(wid, len, false) };
    }

    function setup() {
        L = LEATHER[document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'];
        const r = fig.getBoundingClientRect();
        W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        tiles = makeTiles(Math.max(30, Math.min(52, W / 8.5)));
    }

    function draw() {
        const { cell, len, wid, across, along } = tiles;
        ctx.fillStyle = L.gap; ctx.fillRect(0, 0, W, H);
        ctx.save();
        ctx.translate(W / 2, H / 2); ctx.rotate(Math.PI / 4);
        const n = Math.ceil(Math.hypot(W, H) / cell / 2) + 1;
        for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
            const cx = i * cell, cy = j * cell;
            if ((i + j) % 2 === 0) ctx.drawImage(across, cx - len / 2, cy - wid / 2, len, wid);
            else ctx.drawImage(along, cx - wid / 2, cy - len / 2, wid, len);
        }
        ctx.restore();
        // the drifting light
        const x = W * (0.5 + 0.55 * Math.sin(t * 0.18)), y = H * (0.35 + 0.25 * Math.cos(t * 0.13));
        const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(W, H) * 0.75);
        g.addColorStop(0, 'rgba(255, 214, 168, 0.16)'); g.addColorStop(1, 'rgba(255, 214, 168, 0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        // gentle vignette so the panel reads as one object
        const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
        v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.3)');
        ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    }
    function frame(now) {
        if (running) raf = requestAnimationFrame(frame);
        if (now - last < 50) return;
        t += Math.min(0.1, (now - last) / 1000 || 0); last = now; draw();
    }
    const start = () => { if (running || reduce) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); };
    const stop = () => { running = false; cancelAnimationFrame(raf); };

    setup(); draw();
    let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { setup(); draw(); }, 150); });
    document.addEventListener('themechange', () => { setup(); draw(); });
    if (!reduce) {
        new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop())).observe(fig);
        document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    }
})();
