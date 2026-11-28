(() => {
    const root = document.documentElement;
    if (!root || typeof document.getAnimations !== 'function') return;
    const paused = new Set();
    const originalRates = new Map();
    let frame = null;
    let disposed = false;
    const allowed = () => root.dataset.rimbaDecorations !== 'off';
    function restore() {
        for (const animation of paused) {
            if (animation.playState === 'paused') {
                try { animation.play(); } catch {}
            }
        }
        paused.clear();
    }
    function inspect() {
        frame = null;
        if (disposed) return;
        const animations = document.getAnimations();
        for (const animation of originalRates.keys()) if (!animations.includes(animation)) originalRates.delete(animation);
        for (const animation of animations) {
            if (animation.effect?.getTiming().iterations !== Infinity) continue;
            if (!originalRates.has(animation)) originalRates.set(animation, animation.playbackRate ?? 1);
            const rate = originalRates.get(animation) * 1.5;
            if (animation.playbackRate !== rate) {
                if (typeof animation.updatePlaybackRate === 'function') animation.updatePlaybackRate(rate);
                else animation.playbackRate = rate;
            }
            if (allowed() || animation.playState !== 'running') continue;
            // Finite section entrances and user-controlled video playback remain untouched.
            animation.pause();
            paused.add(animation);
        }
        if (allowed()) restore();
    }
    function schedule() {
        if (frame === null && !disposed) frame = requestAnimationFrame(inspect);
    }
    const observer = typeof MutationObserver === 'undefined' ? null : new MutationObserver(schedule);
    observer?.observe(root, { attributes: true, attributeFilter: ['data-rimba-decorations'], childList: true, subtree: true });
    document.addEventListener('animationstart', schedule, true);
    document.addEventListener('rimba-motion-assets-change', schedule);
    function cleanup(event) {
        if (event?.persisted) return;
        disposed = true;
        observer?.disconnect();
        document.removeEventListener('animationstart', schedule, true);
        document.removeEventListener('rimba-motion-assets-change', schedule);
        window.removeEventListener('pagehide', cleanup);
        if (frame !== null) cancelAnimationFrame(frame);
        restore();
        for (const [animation, rate] of originalRates) {
            if (typeof animation.updatePlaybackRate === 'function') animation.updatePlaybackRate(rate);
            else animation.playbackRate = rate;
        }
        originalRates.clear();
    }
    window.addEventListener('pagehide', cleanup);
    schedule();
})();
