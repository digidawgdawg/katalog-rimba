/* Measure once before unfolding. CSS carries the paper through the whole sequence. */
(() => {
    const timing = Object.freeze({ revealDelay: 1300, finishDelay: 2700 });
    window.RimbaVellumOpening = Object.freeze({
        prepare(opening) {
            const envelope = opening?.querySelector('[data-vellum-envelope]');
            const viewport = opening?.querySelector('[data-vellum-letter-viewport]');
            const letter = opening?.querySelector('[data-vellum-letter]');
            if (!envelope || !viewport || !letter) return null;
            const width = opening.clientWidth, height = opening.clientHeight;
            const bounds = opening.getBoundingClientRect(), body = envelope.getBoundingClientRect(), paper = letter.getBoundingClientRect();
            if (![width, height, body.width, paper.width, paper.height].every(value => Number.isFinite(value) && value > 0)) return null;
            const top = body.top - bounds.top + 8, centerY = top + paper.height / 2;
            const lift = height * .38 - centerY;
            viewport.style.top = opening.scrollTop + 'px';
            viewport.style.height = height + 'px';
            letter.style.left = (width - paper.width) / 2 + 'px';
            letter.style.top = top + 'px';
            const values = {
                '--vv-letter-lift': lift + 'px',
                '--vv-letter-scale': Math.min(1, body.width * .86 / paper.width, height * .62 / paper.height),
                '--vv-letter-approach': height * .12 + 'px',
                '--vv-letter-fill': Math.max(width / paper.width, height / paper.height) * 1.08,
                '--vv-pocket-mask': Math.max(0, height - (body.bottom - bounds.top)) + 'px',
            };
            for (const [key, value] of Object.entries(values)) opening.style.setProperty(key, String(value));
            return {
                ...timing,
                settleDelay: 2100,
                settle() {
                    try {
                        const hero = opening.ownerDocument?.querySelector('[data-react-frame]')?.contentDocument?.querySelector('#vv-cover');
                        for (const animation of hero?.getAnimations?.({ subtree: true }) ?? []) {
                            if (animation.id === 'rimba-master-enter') animation.finish();
                        }
                    } catch { /* The paper transition also works with a separately hosted reader. */ }
                },
            };
        },
    });
})();
