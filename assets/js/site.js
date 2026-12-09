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

    // Hero: a field of dots drifting in a slow wave, like points on a scatter plot.
    var cv = document.querySelector('.dots');
    if (cv && cv.getContext) {
        var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = 1, t0 = performance.now(), running = false, raf = 0;
        var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
        var size = function () {
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            W = cv.clientWidth; H = cv.clientHeight;
            cv.width = W * dpr; cv.height = H * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        var draw = function (now) {
            var t = (now - t0) / 1000, gap = W < 700 ? 16 : 20;
            ctx.clearRect(0, 0, W, H);
            var x0 = W < 700 ? W * 0.3 : W * 0.48;
            for (var x = x0; x < W + gap; x += gap) {
                var k = (x - x0) / (W - x0); // 0 at the left edge of the field, 1 at the right
                for (var y = gap / 2; y < H; y += gap) {
                    var wave = Math.sin(x * 0.012 + t * 0.5) * 0.5 + Math.sin(y * 0.018 - t * 0.35 + x * 0.004) * 0.5;
                    var v = (wave + 1) / 2; // 0..1
                    var r = (0.5 + v * v * 2.2) * (0.35 + 0.65 * k);
                    ctx.globalAlpha = (0.1 + 0.6 * v * v) * (0.3 + 0.7 * k);
                    ctx.fillStyle = '#2c5a4b';
                    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
                }
            }
            ctx.globalAlpha = 1;
            if (running && !still) raf = requestAnimationFrame(draw);
        };
        var bandObs = new ResizeObserver(function () { size(); draw(performance.now()); });
        bandObs.observe(cv);
        if (!still && 'IntersectionObserver' in window) {
            var visObs = new IntersectionObserver(function (es) {
                running = es[0].isIntersecting;
                cancelAnimationFrame(raf);
                if (running) raf = requestAnimationFrame(draw);
            });
            visObs.observe(cv);
        }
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
