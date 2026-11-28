(() => {
    const host = window, doc = document, template = doc.currentScript?.dataset.template;
    const channel = new URLSearchParams(host.location.search).get('channel') ?? '';
    let parentOrigin;
    try { parentOrigin = new URL(doc.referrer).origin; } catch { return; }
    if (host.parent === host || parentOrigin !== host.location.origin || !/^[a-zA-Z0-9]{40}$/.test(channel)) return;

    const sources = new WeakMap(), observed = new Map(), observers = new Map(), primed = new Map(), queue = [];
    let disposed = false, frame = null, active = 0;
    function customerSource(value) {
        if (typeof value !== 'string' || !value.trim()) return null;
        try {
            const url = new URL(value, host.location.href);
            return url.origin === host.location.origin && !url.username && !url.password
                && /^\/invitations\/\d+\/media\/\d+$/.test(url.pathname) ? url.href : null;
        } catch { return null; }
    }
    function pump() {
        while (!disposed && active < 3 && queue.length) {
            const url = queue.shift(), image = new host.Image();
            active++;
            const job = primed.get(url);
            job.image = image;
            let finished = false;
            const finish = () => {
                if (finished) return;
                finished = true;host.clearTimeout(job.timer);image.onload = image.onerror = null;
                job.done = true;job.image = null;active--;pump();
            };
            image.decoding = 'async';image.fetchPriority = 'high';
            image.onload = () => { Promise.resolve(image.decode?.()).catch(() => {}).finally(finish); };
            image.onerror = finish;
            job.timer = host.setTimeout(finish, 8000);
            image.src = url;
        }
    }
    function prime(config) {
        const enabled = config.sections?.enabled ?? {};
        const cover = enabled.cover !== false ? config.sectionPhotos?.cover?.[0]?.src : null;
        const firstSection = (config.sections?.order ?? Object.keys(config.sectionPhotos ?? {}))
            .filter(id => enabled[id] !== false).map(id => config.sectionPhotos?.[id]?.[0]?.src).find(source => customerSource(source));
        const first = cover || firstSection || (enabled.gallery !== false ? config.gallery?.[0]?.src : null);
        const portraits = enabled.couple !== false ? [config.couple?.bride?.photo, config.couple?.groom?.photo] : [];
        const candidates = cover ? [cover, ...portraits] : [...portraits, first];
        for (const candidate of candidates) {
            const url = customerSource(candidate);
            if (!url || primed.has(url)) continue;
            for (const [key, job] of primed) if (primed.size >= 24 && job.done) primed.delete(key);
            if (primed.size >= 24) break;
            primed.set(url, {done:false});queue.push(url);
        }
        pump();
    }
    function paneOf(image) {
        for (let node = image.parentElement; node && node !== doc.documentElement; node = node.parentElement) {
            const style = host.getComputedStyle(node);
            if (node.hasAttribute?.('data-scroll-reader') || /^(auto|scroll)$/.test(style.overflowY) && node.scrollHeight > node.clientHeight + 1) return node;
        }
        return null;
    }
    function scan() {
        frame = null;
        if (disposed || typeof host.IntersectionObserver !== 'function') return;
        for (const [image, observer] of observed) if (!doc.documentElement.contains(image)) {
            observer.unobserve(image);observed.delete(image);
        }
        for (const image of doc.querySelectorAll('img[loading="lazy"]')) {
            const source = image.getAttribute('src');
            if (!source || image.closest('dialog:not([open]),[hidden]') || sources.get(image) === source) continue;
            observed.get(image)?.unobserve(image);
            sources.set(image, source);
            const pane = paneOf(image);
            if (!observers.has(pane)) {
                const observer = new host.IntersectionObserver(entries => {
                    if (disposed) return;
                    for (const entry of entries) {
                        if (!entry.isIntersecting) continue;
                        const image = entry.target;
                        if (customerSource(image.getAttribute('src'))) image.fetchPriority = 'high';
                        image.decoding = 'async';image.loading = 'eager';
                        observer.unobserve(image);
                        observed.delete(image);
                    }
                }, {root:pane, rootMargin:'100% 50%', threshold:0});
                observers.set(pane, observer);
            }
            observers.get(pane).observe(image);
            observed.set(image, observers.get(pane));
        }
    }
    function schedule() {
        if (!disposed && frame === null) frame = host.requestAnimationFrame(scan);
    }
    function receive(event) {
        if (event.source !== host.parent || event.origin !== parentOrigin || event.data?.channel !== channel) return;
        const data = event.data;
        if (data.type !== 'RIMBA_RENDERER_CONFIG' || !['public','private','catalog'].includes(data.mode)
            || !data.config || (template && data.config.templateId !== template)) return;
        prime(data.config);schedule();
    }
    const mutation = typeof host.MutationObserver === 'function' ? new host.MutationObserver(schedule) : null;
    mutation?.observe(doc.documentElement, {childList:true, subtree:true, attributes:true, attributeFilter:['src','srcset','hidden','open']});
    host.addEventListener('message', receive);
    const cleanup = event => {
        if (event.persisted) return;
        disposed = true;mutation?.disconnect();observers.forEach(observer => observer.disconnect());
        if (frame !== null) host.cancelAnimationFrame(frame);
        for (const job of primed.values()) {
            host.clearTimeout(job.timer);
            if (job.image) job.image.onload = job.image.onerror = null;
        }
        queue.length = 0;primed.clear();observers.clear();observed.clear();
        host.removeEventListener('message', receive);host.removeEventListener('pagehide', cleanup);
    };
    host.addEventListener('pagehide', cleanup);schedule();
})();
