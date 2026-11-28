const INTERACTIVE = 'a,button,input,textarea,select,form,iframe,video,audio,dialog,[contenteditable="true"],[role="dialog"],[role="button"],[data-slide-interactive]';

export function isSlideInteractive(target) {
    return Boolean(target?.closest?.(INTERACTIVE));
}

export function enabledSlides(manifest, config, videoUrl) {
    const known = new Map(manifest.slides.map(slide => [slide.id, slide]));
    const ids = [...new Set(config.sections.order)].filter(id => known.has(id) && id !== 'video' && config.sections.enabled[id] === true);
    if (videoUrl && known.has('video') && config.sections.enabled.video !== false) {
        const desired = config.sections.order.indexOf('video');
        const couple = config.sections.order.indexOf('couple');
        const fallback = manifest.templateId === 'jardin-reverie-scroll' ? Math.max(0, ids.indexOf('couple') + 1)
            : couple >= 0 ? ids.filter(id => config.sections.order.indexOf(id) <= couple).length
            : Math.min(ids.length, Math.max(0, ids.indexOf('cover') + 1));
        const position = desired < 0 ? fallback
            : ids.filter(id => config.sections.order.indexOf(id) < desired).length;
        ids.splice(position, 0, 'video');
    }
    return ids.map(id => known.get(id));
}

export function moveSlide(index, intent, count) {
    if (!count) return 0;
    if (intent === 'first') return 0;
    if (intent === 'last') return count - 1;
    return Math.max(0, Math.min(count - 1, index + (intent === 'next' ? 1 : -1)));
}

export function keyIntent(event) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || isSlideInteractive(event.target)) return null;
    return {ArrowRight:'next', ArrowLeft:'previous', PageDown:'next', PageUp:'previous', Home:'first', End:'last'}[event.key] ?? null;
}

export function swipeIntent(start, end, axis = 'horizontal', scrollable = false) {
    if (axis === 'vertical' && scrollable) return null;
    const distance = axis === 'vertical' ? end.y - start.y : end.x - start.x;
    const cross = axis === 'vertical' ? end.x - start.x : end.y - start.y;
    return Math.abs(distance) >= 48 && Math.abs(distance) > Math.abs(cross) * 1.5 ? (distance < 0 ? 'next' : 'previous') : null;
}

export function slideFromHash(hash, ids) {
    const match = /^#slide=([a-z][a-z0-9-]{0,39})$/.exec(hash);
    return match && ids.includes(match[1]) ? match[1] : null;
}

export function structuralShare(previous, next) {
    if (Object.is(previous, next)) return previous;
    if (!previous || !next || typeof previous !== 'object' || typeof next !== 'object' || Array.isArray(previous) !== Array.isArray(next)) return next;
    const keys = Object.keys(next);
    const result = Array.isArray(next) ? [] : {};
    let unchanged = Object.keys(previous).length === keys.length;
    for (const key of keys) {
        result[key] = structuralShare(previous[key], next[key]);
        if (result[key] !== previous[key]) unchanged = false;
    }
    return unchanged ? previous : result;
}
