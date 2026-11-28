/* Geometry only: CSS owns the envelope, extraction and paper-to-reader sequence. */
(() => {
    const timing = Object.freeze({ revealDelay: 1050, finishDelay: 3100 });
    window.RimbaCherieOpening = Object.freeze({
        prepare(opening) {
            const envelope = opening?.querySelector('[data-cherie-envelope]');
            const viewport = opening?.querySelector('[data-cherie-letter-viewport]');
            const letter = opening?.querySelector('[data-cherie-letter]');
            if (!envelope || !viewport || !letter) return null;
            const width = opening.clientWidth, height = opening.clientHeight;
            const bounds = opening.getBoundingClientRect();
            const body = envelope.getBoundingClientRect();
            const paper = letter.getBoundingClientRect();
            if (![width, height, paper.width, paper.height].every(value => Number.isFinite(value) && value > 0)) return null;
            const left = (width - paper.width) / 2;
            const top = body.top - bounds.top + 14;
            const centerY = top + paper.height / 2;
            const liftScale = Math.min(1, width * .82 / paper.width, height * .62 / paper.height);
            viewport.style.top = opening.scrollTop + 'px';
            viewport.style.height = height + 'px';
            letter.style.left = left + 'px';
            letter.style.top = top + 'px';
            const values = {
                '--cr-lift-y': height * .4 - centerY + 'px',
                '--cr-lift-scale': liftScale,
                '--cr-fill-y': height / 2 - centerY + 'px',
                '--cr-approach-y': height * .1 + 'px',
                '--cr-fill-scale': Math.max(width / paper.width, height / paper.height) * 1.08,
                '--cr-paper-bottom-mask': Math.max(0, height - (body.bottom - bounds.top)) + 'px',
            };
            for (const [key, value] of Object.entries(values)) opening.style.setProperty(key, String(value));
            return timing;
        },
    });
})();
