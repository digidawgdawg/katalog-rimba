// Each letter follows the native text geometry. Work is bounded and temporary.
(() => {
    function mountTextMorph() {
        const root = document.documentElement;
        if (root.dataset.textMorphSite === undefined || root.dataset.textMorphBoot === 'expired' || !Element.prototype.animate || !('IntersectionObserver' in window)) return;
        const prepaint = root.dataset.textMorphBoot === 'loading';
        const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
        const tokens = getComputedStyle(root);
        const duration = (name, fallback) => Number.parseFloat(tokens.getPropertyValue(name)) || fallback;
        const candidates = 'h1,h2,h3,h4,h5,h6,p,a,button,label,legend,summary,li,dt,dd,figcaption,blockquote,th,td,caption,span,strong,b,em,small,time,output,div';
        const excluded = 'script,style,noscript,template,svg,canvas,code,pre,textarea,select,[contenteditable]:not([contenteditable="false"]),[data-text-morph-ignore],[data-site-loading],[data-invitation-loading],[aria-live],[role="alert"],[role="status"],[role="img"],.visually-hidden,.sr-only,.skip-link';
        const internal = '[data-text-morph-internal]';
        const active = new Map(), queued = new Map(), pending = new Set(), seen = new WeakSet();
        const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(root.lang, { granularity: 'grapheme' }) : null;
        const operate = !!document.querySelector('.customer-auth-body,[data-admin-shell],.customer-workspace,.dashboard-grid,.editor-layout,.payment-panel');
        const glyphBudget = 320;
        let glyphs = 0, frame, fontsSettled = false, watching = false, disabled = false;

        function requestPump() {
            if (frame !== undefined || !queued.size || !fontsSettled || document.hidden || preference.matches || disabled) return;
            frame = requestAnimationFrame(pump);
        }
        function finish(element) {
            queued.delete(element);
            const context = active.get(element);
            active.delete(element);
            if (context) {
                glyphs -= context.cost;
                context.animations.forEach(animation => animation.cancel());
                const selection = window.getSelection();
                const selected = selection?.rangeCount && !selection.isCollapsed && (element.contains(selection.anchorNode) || element.contains(selection.focusNode))
                    ? { anchor: selection.anchorNode, anchorOffset: selection.anchorOffset, focus: selection.focusNode, focusOffset: selection.focusOffset } : null;
                context.runs.forEach(({ host, text }) => { if (host.isConnected && text.parentNode === host) host.replaceWith(text); });
                if (selected?.anchor.isConnected && selected.focus.isConnected) {
                    try { selection.setBaseAndExtent(selected.anchor, selected.anchorOffset, selected.focus, selected.focusOffset); } catch { /* Content may have changed. */ }
                }
            }
            pending.delete(element);
            seen.add(element);
            element.dataset.textMorphState = 'done';
            observer.unobserve(element);
            requestPump();
        }
        function prepareLetters(element, context) {
            const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, {
                acceptNode: node => /\S/u.test(node.data) && !node.parentElement.closest(excluded + ',' + internal) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
            });
            const nodes = [];
            while (walker.nextNode()) nodes.push(walker.currentNode);
            // Read colors together, install all runs, then measure together. Glyph
            // insertion happens last so it cannot invalidate the following reads.
            const runs = nodes.map(text => ({ text, color: getComputedStyle(text.parentElement).color }));
            runs.forEach(run => {
                run.host = document.createElement('rimba-text');
                run.host.dataset.textMorphInternal = '';
                run.anchor = document.createElement('rimba-anchor');
                run.anchor.setAttribute('aria-hidden', 'true');
                run.text.replaceWith(run.host);
                run.host.append(run.anchor, run.text);
                run.fragment = document.createDocumentFragment();
                context.runs.push(run);
            });
            const measurements = [], range = document.createRange();
            runs.forEach(run => {
                const origin = run.anchor.getBoundingClientRect();
                const letters = segmenter ? [...segmenter.segment(run.text.data)].map(part => part.segment) : Array.from(run.text.data);
                let offset = 0;
                letters.forEach(letter => {
                    const end = offset + letter.length;
                    if (/\S/u.test(letter)) {
                        range.setStart(run.text, offset); range.setEnd(run.text, end);
                        const rect = range.getBoundingClientRect();
                        if (rect.width && rect.height) measurements.push({ run, letter, x: rect.left - origin.left, y: rect.top - origin.top, width: rect.width, height: rect.height });
                    }
                    offset = end;
                });
            });
            const letters = measurements.map(item => {
                const ink = document.createElement('rimba-char');
                ink.dataset.char = item.letter;
                Object.assign(ink.style, { left: item.x + 'px', top: item.y + 'px', width: item.width + 'px', height: item.height + 'px', lineHeight: item.height + 'px', color: item.run.color });
                item.run.fragment.append(ink);
                return ink;
            });
            runs.forEach(run => run.anchor.append(run.fragment));
            return letters;
        }
        function start(element, item) {
            const context = { animations: [], runs: [], cost: item.cost };
            glyphs += item.cost;
            active.set(element, context);
            pending.delete(element);
            observer.unobserve(element);
            if (!element.isConnected || preference.matches || document.hidden || element.contains(document.activeElement)) { finish(element); return; }
            const heading = /^H[1-6]$/.test(element.tagName);
            const quick = operate || element.matches('a,button,label,summary') || !!element.closest('a,button,label,summary');
            try {
                const letters = prepareLetters(element, context);
                if (!letters.length) { finish(element); return; }
                const focal = element.tagName === 'H1';
                const milliseconds = quick ? duration('--rimba-text-morph-ui', 180) : heading ? (focal ? duration('--rimba-text-morph-heading', 780) : 650) : duration('--rimba-text-morph-copy', 480);
                const spread = Math.min((letters.length - 1) * (quick ? 5 : heading ? (focal ? 28 : 22) : 14), quick ? 110 : heading ? (focal ? 1200 : 900) : 700);
                letters.forEach((letter, index) => {
                    const from = { opacity: 0, transform: 'translateY(' + (quick ? '.12em' : '.32em') + ')' };
                    const to = { opacity: 1, transform: 'translateY(0)' };
                    // Bounded blur belongs to headings; the much more numerous
                    // body letters and controls use compositor-friendly movement.
                    if (heading && !quick) { from.filter = 'blur(4px)'; to.filter = 'blur(0px)'; }
                    context.animations.push(letter.animate([from, to], {
                        duration: milliseconds, delay: index / Math.max(1, letters.length - 1) * spread,
                        easing: 'cubic-bezier(.23,1,.32,1)', fill: 'backwards',
                    }));
                });
                element.dataset.textMorphState = 'running';
                context.animations.at(-1).finished.then(() => { if (active.get(element) === context) finish(element); })
                    .catch(() => { if (active.get(element) === context) finish(element); });
            } catch { finish(element); }
        }
        function pump() {
            frame = undefined;
            if (document.hidden || preference.matches || disabled) return;
            const deadline = performance.now() + 4;
            let progressed = false;
            for (const [element, item] of queued) {
                // A long paragraph can run alone without blocking the queue forever.
                if (glyphs && glyphs + item.cost > glyphBudget) continue;
                queued.delete(element);
                start(element, item);
                progressed = true;
                if (performance.now() >= deadline) break;
            }
            if (progressed) requestPump();
        }
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                const element = entry.target;
                if (entry.isIntersecting && !seen.has(element)) {
                    seen.add(element);
                    queued.set(element, { cost: Math.max(1, element.textContent.replace(/\s/gu, '').length) });
                    requestPump();
                } else if (!entry.isIntersecting && (active.has(element) || queued.has(element))) finish(element);
            });
        }, { threshold: 0 });

        function register(scope, shallow = false, initial = false) {
            if (disabled || preference.matches || scope.closest?.(internal)) return;
            const elements = [];
            if (scope.matches?.(candidates)) elements.push(scope);
            if (!shallow) elements.push(...scope.querySelectorAll(candidates));
            elements.forEach(element => {
                if (seen.has(element) || pending.has(element) || element.closest(excluded + ',' + internal)) return;
                if (element.parentElement?.closest('[data-text-morph-state]')) return;
                if (![...element.childNodes].some(node => node.nodeType === Node.TEXT_NODE && /\S/u.test(node.textContent))) return;
                if (element.tagName === 'DIV' && [...element.children].some(child => !child.matches('span,strong,b,em,i,small,a,br'))) return;
                if (initial && !prepaint) {
                    const rect = element.getBoundingClientRect();
                    if (rect.top < window.innerHeight && rect.bottom > 0) { finish(element); return; }
                }
                element.dataset.textMorphState = 'pending';
                pending.add(element);
                observer.observe(element);
            });
        }
        const changes = new MutationObserver(records => {
            records.forEach(record => {
                const parent = record.target.nodeType === Node.TEXT_NODE ? record.target.parentElement : record.target;
                if (record.type === 'characterData') {
                    const running = parent?.closest('[data-text-morph-state="running"]');
                    if (active.has(running)) finish(running);
                    return;
                }
                if (parent?.closest(internal)) return;
                if ([...record.removedNodes].some(node => node.nodeName === 'RIMBA-TEXT')) {
                    const running = parent?.closest('[data-text-morph-state="running"]');
                    if (active.has(running)) finish(running);
                }
                record.addedNodes.forEach(node => {
                    if (node.nodeType === Node.ELEMENT_NODE) register(node);
                    else if (node.nodeType === Node.TEXT_NODE) register(record.target, true);
                });
            });
        });
        const settleActive = () => [...active.keys(), ...queued.keys()].forEach(finish);
        const settleAll = () => { settleActive(); [...pending].forEach(finish); };
        function applyPreference() {
            if (preference.matches || disabled) {
                settleAll(); observer.disconnect(); changes.disconnect(); watching = false;
                delete root.dataset.textMorphReady;
            } else if (!watching) {
                register(document.body, false, true);
                changes.observe(document.body, { childList: true, characterData: true, subtree: true });
                root.dataset.textMorphReady = 'true';
                watching = true;
                requestPump();
            }
            document.dispatchEvent(new Event('rimba:text-ready'));
        }
        Promise.race([
            document.fonts?.ready.then(() => true) ?? Promise.resolve(true),
            new Promise(resolve => setTimeout(() => resolve(document.fonts?.status !== 'loading'), 1200)),
        ]).then(ready => {
            if (!ready) { disabled = true; applyPreference(); return; }
            fontsSettled = true;
            requestPump();
        });
        preference.addEventListener('change', applyPreference);
        document.addEventListener('rimba:text-fallback', () => { disabled = true; applyPreference(); });
        document.addEventListener('visibilitychange', () => { if (document.hidden) settleActive(); else requestPump(); });
        document.addEventListener('focusin', event => {
            [...pending, ...active.keys()].forEach(element => { if (element.contains(event.target) || event.target.contains(element)) finish(element); });
        });
        document.addEventListener('keydown', event => {
            if (event.key === 'Tab' || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'f')) settleAll();
        });
        let layoutWidth = window.innerWidth;
        window.addEventListener('resize', () => { if (window.innerWidth !== layoutWidth) { layoutWidth = window.innerWidth; settleActive(); } });
        window.addEventListener('pagehide', settleActive);
        window.addEventListener('pageshow', event => { if (event.persisted) settleAll(); });
        applyPreference();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountTextMorph, { once: true });
    else mountTextMorph();
})();
