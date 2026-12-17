// One review at a time: autoplay pauses for hover, focus, hidden tabs, off-screen sections and reduced motion.
(() => {
    const start = () => document.querySelectorAll('[data-review-carousel]').forEach(carousel => {
        if (carousel.dataset.reviewReady === 'true') return;
        const slides = [...carousel.querySelectorAll('[data-review-card]')];
        const controls = carousel.querySelector('[data-review-controls]');
        if (slides.length < 2 || !controls) return;
        carousel.dataset.reviewReady = 'true';

        const current = carousel.querySelector('[data-review-current]');
        const progress = carousel.querySelector('[data-review-progress]');
        const stage = carousel.querySelector('.site-review-stage');
        const interval = Math.max(4000, Number(carousel.dataset.reviewInterval) || 7000);
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        let index = 0, timer, visible = !('IntersectionObserver' in window), hovered = false, focused = false;

        const pad = number => String(number).padStart(2, '0');
        const playing = () => visible && !document.hidden && !hovered && !focused && !reducedMotion.matches;

        const restartProgress = () => {
            if (!progress) return;
            progress.style.animation = 'none';
            void progress.offsetWidth;
            progress.style.animation = '';
            progress.style.animationDuration = interval + 'ms';
            progress.style.animationPlayState = playing() ? 'running' : 'paused';
        };

        const schedule = () => {
            window.clearTimeout(timer);
            if (progress) progress.style.animationPlayState = playing() ? 'running' : 'paused';
            if (playing()) timer = window.setTimeout(() => show(index + 1, 'next'), interval);
        };

        const show = (target, direction) => {
            const next = (target + slides.length) % slides.length;
            if (next === index) return;
            const previous = slides[index];
            carousel.dataset.direction = direction;
            previous.classList.remove('is-active');
            previous.classList.add('is-leaving');
            previous.inert = true;
            previous.setAttribute('aria-hidden', 'true');
            window.setTimeout(() => previous.classList.remove('is-leaving'), 900);
            index = next;
            const slide = slides[index];
            slide.classList.remove('is-leaving');
            slide.classList.add('is-active');
            slide.inert = false;
            slide.removeAttribute('aria-hidden');
            if (current) current.textContent = pad(index + 1);
            restartProgress();
            schedule();
        };

        slides.forEach((slide, position) => {
            if (position === 0) return;
            slide.inert = true;
            slide.setAttribute('aria-hidden', 'true');
        });
        controls.hidden = false;
        carousel.classList.add('is-enhanced');
        stage.setAttribute('aria-live', 'off');


        carousel.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') { hovered = true; schedule(); } });
        carousel.addEventListener('pointerleave', event => { if (event.pointerType === 'mouse') { hovered = false; schedule(); } });
        carousel.addEventListener('focusin', () => { focused = true; schedule(); });
        carousel.addEventListener('focusout', event => { if (!carousel.contains(event.relatedTarget)) { focused = false; schedule(); } });
        document.addEventListener('visibilitychange', schedule);
        reducedMotion.addEventListener?.('change', schedule);

        let touchStart = null;
        stage.addEventListener('pointerdown', event => { if (event.pointerType !== 'mouse') touchStart = { x: event.clientX, y: event.clientY }; });
        stage.addEventListener('pointerup', event => {
            if (!touchStart) return;
            const dx = event.clientX - touchStart.x, dy = event.clientY - touchStart.y;
            touchStart = null;
            if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) show(index + (dx < 0 ? 1 : -1), dx < 0 ? 'next' : 'prev');
        });
        stage.addEventListener('pointercancel', () => { touchStart = null; });

        if ('IntersectionObserver' in window) {
            new IntersectionObserver(entries => {
                visible = entries.some(entry => entry.isIntersecting);
                schedule();
            }, { threshold: 0.35 }).observe(carousel);
        }
        restartProgress();
        schedule();
    });

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();
