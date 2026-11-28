(() => {
    const covers = [...document.querySelectorAll('[data-catalog-cover]')];
    if (!covers.length) return;
    const fit = (cover, width = cover.clientWidth) => {
        if (Number.isFinite(width) && width > 0) {
            cover.style.setProperty('--catalog-cover-scale', String(width / 390));
        }
    };
    covers.forEach(cover => fit(cover));
    covers.forEach(cover => {
        const frame = cover.querySelector('iframe');
        const inspectImages = () => {
            const status = cover.closest('.theme-card')?.querySelector('[data-catalog-cover-status]');
            if (!status) return;
            try {
                const images = [...(frame.contentDocument?.images ?? [])];
                status.hidden = !images.some(image => image.complete && !image.naturalWidth);
            } catch {}
        };
        if (frame) {
            frame.addEventListener('load', inspectImages);
            inspectImages();
        }
    });
    if ('ResizeObserver' in window) {
        const observer = new window.ResizeObserver(entries => {
            entries.forEach(entry => fit(entry.target, entry.contentRect.width));
        });
        covers.forEach(cover => observer.observe(cover));
    } else {
        window.addEventListener('resize', () => covers.forEach(cover => fit(cover)), { passive: true });
    }
})();
