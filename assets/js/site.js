// Shared by the homepage and the case studies. Every part checks that its elements exist first.
(function () {
    // Highlight the section you're reading in a nav list (homepage top bar, case-study "On this page").
    function spy(selector, margin) {
        var links = Array.prototype.slice.call(document.querySelectorAll(selector));
        if (!links.length || !('IntersectionObserver' in window)) return;
        var byId = {};
        links.forEach(function (a) { byId[a.getAttribute('href').split('#')[1]] = a; });
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                if (!en.isIntersecting) return;
                links.forEach(function (a) { a.classList.remove('on'); });
                var a = byId[en.target.id];
                if (!a) return;
                a.classList.add('on');
                var box = a.parentElement;
                if (box.scrollHeight > box.clientHeight &&
                    (a.offsetTop < box.scrollTop || a.offsetTop > box.scrollTop + box.clientHeight - 30)) {
                    box.scrollTop = a.offsetTop - box.clientHeight / 2;
                }
            });
        }, { rootMargin: margin });
        Object.keys(byId).forEach(function (id) {
            var el = document.getElementById(id);
            if (el) io.observe(el);
        });
    }
    spy('.toc a', '-30% 0px -60% 0px');
    spy('.topnav a', '-35% 0px -60% 0px');

    // Skills: select one to highlight every project, job or degree that used it.
    var buttons = Array.prototype.slice.call(document.querySelectorAll('[data-skill]'));
    var used = document.getElementById('used');
    var entries = Array.prototype.slice.call(document.querySelectorAll('.entry[data-skills]'));
    function clear() {
        document.body.classList.remove('filtering');
        entries.forEach(function (e) { e.classList.remove('match'); });
        buttons.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
        if (used) used.textContent = '';
    }
    buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () {
            var was = b.getAttribute('aria-pressed') === 'true';
            clear();
            if (was) return;
            var skill = b.dataset.skill, names = [];
            b.setAttribute('aria-pressed', 'true');
            document.body.classList.add('filtering');
            entries.forEach(function (e) {
                if ((' ' + e.dataset.skills + ' ').indexOf(' ' + skill + ' ') === -1) return;
                e.classList.add('match');
                names.push(e.querySelector('.entry-title').textContent);
            });
            if (used) used.innerHTML = '<strong>' + b.textContent + '</strong>: ' + names.join(', ') + ' <button type="button" class="linklike" id="clear-skill">Clear</button>';
            var c = document.getElementById('clear-skill');
            if (c) c.addEventListener('click', clear);
        });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('filtering')) clear(); });


    // Scroll-in: section labels, paragraphs and entries rise into place as they reach the screen.
    if ('IntersectionObserver' in window && document.documentElement.classList.contains('js') &&
        !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
        var revealSeen = new IntersectionObserver(function (list) {
            list.forEach(function (en) {
                if (!en.isIntersecting) return;
                en.target.classList.add('in');
                revealSeen.unobserve(en.target);
            });
        }, { rootMargin: '0px 0px -8% 0px' });
        document.querySelectorAll('.home .intro, .block').forEach(function (sec) {
            var items = sec.classList.contains('intro') ? [sec] :
                [sec.querySelector('h2')].concat(Array.prototype.slice.call(sec.querySelectorAll('.prose > p, p.prose, .hint, .entry, .skill-groups > div, .contact > div')));
            items.forEach(function (el, i) {
                if (!el) return;
                el.classList.add('reveal');
                el.style.transitionDelay = Math.min(i, 6) * 70 + 'ms';
                el.addEventListener('transitionend', function done(e) { // hand control back to the skill filter's own fades
                    if (e.propertyName !== 'transform') return;
                    el.classList.remove('reveal', 'in'); el.style.transitionDelay = '';
                    el.removeEventListener('transitionend', done);
                });
                revealSeen.observe(el);
            });
        });
    }

    // Local time next to "San Diego, CA".
    var clock = document.getElementById('clock');
    if (clock && window.Intl) {
        var fmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles' });
        var tick = function () { clock.textContent = '· ' + fmt.format(new Date()) + ' local time'; };
        tick(); setInterval(tick, 30000);
    }

    // Printing the homepage prints every entry opened, like a paper resume.
    window.addEventListener('beforeprint', function () {
        document.querySelectorAll('details.entry').forEach(function (d) { d.dataset.wasOpen = d.open; d.open = true; });
    });
    window.addEventListener('afterprint', function () {
        document.querySelectorAll('details.entry').forEach(function (d) { d.open = d.dataset.wasOpen === 'true'; });
    });
})();
