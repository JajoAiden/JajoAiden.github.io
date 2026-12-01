// Smooth scroll for in-page links, offset for the top bar
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        const targetId = this.getAttribute('href');
        if (targetId.length < 2) return;
        const target = document.querySelector(targetId);
        if (target) {
            e.preventDefault();
            const offset = 90;
            const targetPosition = target.getBoundingClientRect().top + window.pageYOffset - offset;
            window.scrollTo({ top: targetPosition, behavior: 'smooth' });
        }
    });
});

// Top bar: transparent over the glass, a quiet backdrop once you scroll
const topbar = document.querySelector('.topbar');
const menuBtn = document.querySelector('.topbar-menu');
if (topbar) {
    const onScroll = () => topbar.classList.toggle('is-scrolled', window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
}
// Phone menu
if (topbar && menuBtn) {
    const setOpen = open => {
        topbar.classList.toggle('is-open', open);
        menuBtn.setAttribute('aria-expanded', String(open));
        menuBtn.textContent = open ? 'Close' : 'Menu';
    };
    menuBtn.addEventListener('click', () => setOpen(!topbar.classList.contains('is-open')));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
    document.addEventListener('click', e => { if (topbar.classList.contains('is-open') && !topbar.contains(e.target)) setOpen(false); });
}

// Reveal-on-scroll: one quiet fade-and-rise per element, first time only
const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const el = entry.target;
            el.classList.add('is-visible');
            revealObserver.unobserve(el);
            // once revealed, hand the element back to its own hover transitions
            const delay = parseInt(getComputedStyle(el).getPropertyValue('--d')) || 0;
            setTimeout(() => el.classList.remove('reveal', 'is-visible'), 900 + delay);
        }
    });
}, { threshold: 0.15, rootMargin: '0px 0px -60px 0px' });
document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

// Light / dark switch: remembers the visitor's choice; the hero chart listens for 'themechange'
const themeBtn = document.querySelector('.theme-toggle');
const root = document.documentElement;
const syncThemeBtn = () => {
    const light = root.getAttribute('data-theme') === 'light';
    themeBtn.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
};
if (themeBtn) {
    syncThemeBtn();
    themeBtn.addEventListener('click', () => {
        const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        root.classList.add('theme-anim');
        root.setAttribute('data-theme', next);
        try { localStorage.setItem('theme', next); } catch (e) {}
        syncThemeBtn();
        document.dispatchEvent(new CustomEvent('themechange', { detail: next }));
        setTimeout(() => root.classList.remove('theme-anim'), 500);
    });
}
