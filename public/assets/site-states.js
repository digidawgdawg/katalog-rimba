(() => {
    const root = document.documentElement;
    // This parser-blocking script runs before body paint. The deadline also
    // reveals real text if the optional letter-animation script cannot load.
    if (root.hasAttribute('data-text-morph-site') && typeof Element !== 'undefined' && Element.prototype.animate && 'IntersectionObserver' in window && window.matchMedia && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        root.dataset.textMorphBoot = 'loading';
        const revealText = () => {
            root.dataset.textMorphBoot = 'expired';
            delete root.dataset.textMorphReady;
            document.dispatchEvent(new Event('rimba:text-fallback'));
        };
        const deadline = window.setTimeout(revealText, 2500);
        document.addEventListener('rimba:text-ready', () => {
            window.clearTimeout(deadline);
            delete root.dataset.textMorphBoot;
        }, { once: true });
        window.addEventListener('error', event => {
            if ((event.target?.src || event.filename || '').includes('/assets/text-morph.js')) {
                window.clearTimeout(deadline);
                revealText();
            }
        }, true);
    }
    const shell = root.hasAttribute('data-site-shell');
    let slowTimer;
    let safetyTimer;
    let loader;
    let dismiss;
    let label;
    let bootstrapObserver;
    let initial = shell;
    const hide = () => {
        initial = false;
        window.clearTimeout(slowTimer);
        window.clearTimeout(safetyTimer);
        bootstrapObserver?.disconnect();
        delete root.dataset.sitePhase;
        if (loader) loader.hidden = true;
    };
    // The deadline also works if the rest of the application scripts fail.
    if (shell) {
        root.dataset.sitePhase = 'initial';
        safetyTimer = window.setTimeout(hide, 8000);
        // A streamed response can paint long before DOMContentLoaded. Remove the
        // real hidden attribute as soon as this component is parsed; app CSS
        // intentionally enforces [hidden] with !important.
        if ('MutationObserver' in window) {
            bootstrapObserver = new window.MutationObserver(() => {
                loader = document.querySelector('[data-site-loading]');
                if (!loader) return;
                if (initial) loader.hidden = false;
                bootstrapObserver.disconnect();
            });
            bootstrapObserver.observe(root, { childList: true, subtree: true });
        }
    }
    function ready() {
        loader = document.querySelector('[data-site-loading]');
        dismiss = document.querySelector('[data-dismiss-site-loading]');
        label = document.querySelector('[data-site-loading-label]');
        const initialLabel = label?.textContent;
        const english = root.lang === 'en';
        const show = (phase, message) => {
            if (!loader) return;
            initial = false;
            window.clearTimeout(slowTimer);
            window.clearTimeout(safetyTimer);
            loader.hidden = false;
            dismiss.hidden = true;
            label.textContent = message;
            root.dataset.sitePhase = phase;
            slowTimer = window.setTimeout(() => {
                label.textContent = english ? 'This is taking longer. Check your order status before repeating a payment.' : 'Proses lebih lama. Periksa status pesanan sebelum mengulangi pembayaran.';
                dismiss.hidden = false;
            }, 12000);
        };
        dismiss?.addEventListener('click', hide);
        if (initial && loader) {
            loader.hidden = false;
            // No minimum display time: a cached page opens immediately.
            Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise(resolve => window.setTimeout(resolve, 1200))])
                .then(() => { if (initial) hide(); });
        }
        document.addEventListener('click', event => {
            const link = event.target.closest?.('a[href]');
            if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.hasAttribute('download') || link.hasAttribute('data-no-loading') || (link.target && link.target !== '_self')) return;
            const url = new URL(link.href, window.location.href);
            if (!['http:', 'https:'].includes(url.protocol) || url.origin !== window.location.origin || (url.pathname === window.location.pathname && url.search === window.location.search)) return;
            // Let form guards, navigation handlers and editor confirmation run first.
            queueMicrotask(() => { if (!event.defaultPrevented) show('navigation', initialLabel); });
        });
        document.addEventListener('submit', event => {
            const form = event.target;
            const target = event.submitter?.formTarget || form.target;
            if (form.method === 'dialog' || (target && target !== '_self') || form.hasAttribute('data-no-loading')) return;
            queueMicrotask(() => {
                if (!event.defaultPrevented) show('submission', form.dataset.pendingLabel || (english ? 'Processing your request…' : 'Memproses permintaan Anda…'));
            });
        });
        window.addEventListener('pageshow', hide);
        // Cancelling an editor's native beforeunload prompt must not leave a loader behind.
        window.addEventListener('focus', () => { if (root.dataset.sitePhase === 'navigation') hide(); });
        const pauseMotion = () => { root.dataset.stateMotionPaused = String(document.hidden); };
        document.addEventListener('visibilitychange', pauseMotion);
        pauseMotion();
        if ('IntersectionObserver' in window) {
            const observer = new IntersectionObserver(entries => entries.forEach(entry => { entry.target.dataset.motionPaused = String(!entry.isIntersecting); }));
            document.querySelectorAll('[data-payment-art], .rimba-error-art').forEach(art => observer.observe(art));
        }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, { once: true });
    else ready();
})();
