// Inner pages: highlight the section you're reading in the left "On this page" list.
(function () {
    var links = Array.prototype.slice.call(document.querySelectorAll('.toc a'));
    if (!links.length || !('IntersectionObserver' in window)) return;
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
            if (!en.isIntersecting) return;
            links.forEach(function (a) { a.classList.remove('on'); });
            var a = byId[en.target.id];
            if (a) {
                a.classList.add('on');
                var toc = a.parentElement;
                if (a.offsetTop < toc.scrollTop || a.offsetTop > toc.scrollTop + toc.clientHeight - 30) {
                    toc.scrollTop = a.offsetTop - toc.clientHeight / 2;
                }
            }
        });
    }, { rootMargin: '-30% 0px -60% 0px' });
    Object.keys(byId).forEach(function (id) {
        var el = document.getElementById(id);
        if (el) spy.observe(el);
    });
})();
