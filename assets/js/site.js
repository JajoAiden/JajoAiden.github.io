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
