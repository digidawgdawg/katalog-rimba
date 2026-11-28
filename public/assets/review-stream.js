// Native scrolling keeps touch, text selection and keyboard reading independent of autoplay.
(() => {
    document.querySelectorAll('[data-review-stream]').forEach(viewport => {
        if (viewport.dataset.reviewReady === 'true') return;
        viewport.dataset.reviewReady = 'true';
        const track = viewport.querySelector('[data-review-track]');
        const cards = [...track.querySelectorAll('[data-review-card]')];
        if (cards.length < 2) return;
        const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
        const hoverCapable = window.matchMedia('(hover: hover) and (pointer: fine)');
        const interval = Math.max(3500, Number(viewport.dataset.reviewInterval) || 3500);
        let period = 0, positions = [], timer, scrollTimer, frame;
        let visible = !('IntersectionObserver' in window), hovered = false, pressed = false, keyboardFocus = false;
        const clear = () => { window.clearTimeout(timer); timer = undefined; };
        const stop = () => { clear(); viewport.scrollTo({ top: viewport.scrollTop, behavior: 'instant' }); };
        const schedule = () => {
            clear();
            if (period && visible && !document.hidden && !preference.matches && !hovered && !pressed && !keyboardFocus) {
                timer = window.setTimeout(() => {
                    const current = viewport.scrollTop % period;
                    const next = positions.find(position => position > current + 2) ?? period;
                    viewport.scrollTo({ top: next, behavior: 'smooth' });
                }, interval);
            }
        };
        const measure = () => {
            stop();
            window.clearTimeout(scrollTimer);
            const progress = period ? (viewport.scrollTop % period) / period : 0;
            track.querySelectorAll('[data-review-copy]').forEach(card => card.remove());
            viewport.classList.toggle('is-enhanced', !preference.matches);
            if (preference.matches) { period = 0; viewport.scrollTop = 0; return; }
            const copy = card => {
                const clone = card.cloneNode(true);
                clone.removeAttribute('data-review-card');
                clone.setAttribute('data-review-copy', '');
                clone.setAttribute('aria-hidden', 'true');
                clone.inert = true;
                return clone;
            };
            const firstCopy = copy(cards[0]);
            track.append(firstCopy);
            const start = cards[0].offsetTop;
            period = firstCopy.offsetTop - start;
            if (!period) { firstCopy.remove(); viewport.classList.remove('is-enhanced'); return; }
            positions = cards.map(card => card.offsetTop - start);
            for (let group = 0; group < Math.max(1, Math.ceil(viewport.clientHeight / period)); group++) {
                cards.forEach((card, index) => { if (group || index) track.append(copy(card)); });
            }
            viewport.scrollTop = progress * period;
            schedule();
        };
        viewport.addEventListener('scroll', () => {
            clear();
            window.clearTimeout(scrollTimer);
            scrollTimer = window.setTimeout(() => {
                if (period && viewport.scrollTop >= period) viewport.scrollTop %= period;
                schedule();
            }, 140);
        }, { passive: true });
        viewport.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse' && hoverCapable.matches) { hovered = true; stop(); } });
        viewport.addEventListener('pointerleave', () => { hovered = false; schedule(); });
        viewport.addEventListener('pointerdown', () => { pressed = true; stop(); }, { passive: true });
        const release = () => { pressed = false; schedule(); };
        window.addEventListener('pointerup', release, { passive: true });
        window.addEventListener('pointercancel', release, { passive: true });
        viewport.addEventListener('focusin', () => { keyboardFocus = true; stop(); });
        viewport.addEventListener('focusout', () => { keyboardFocus = false; schedule(); });
        document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); schedule(); });
        window.addEventListener('pagehide', () => { clear(); window.clearTimeout(scrollTimer); window.cancelAnimationFrame(frame); });
        window.addEventListener('pageshow', schedule);
        preference.addEventListener('change', measure);
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(entries => { visible = entries[0].isIntersecting; if (!visible) stop(); schedule(); }, { threshold: .05 }).observe(viewport);
        }
        if ('ResizeObserver' in window) {
            const observer = new ResizeObserver(() => {
                window.cancelAnimationFrame(frame);
                frame = window.requestAnimationFrame(measure);
            });
            observer.observe(viewport);
            cards.forEach(card => observer.observe(card));
        }
        measure();
        document.fonts?.ready.then(measure);
    });
})();
