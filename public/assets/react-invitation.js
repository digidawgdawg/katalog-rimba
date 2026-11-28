(() => {
    const container = document.querySelector('[data-react-invitation]');
    if (!container) return;
    const settings = JSON.parse(document.getElementById('rimba-renderer-config').textContent);
    const frame = container.querySelector('[data-react-frame]');
    const loading = container.querySelector('[data-react-loading]');
    const status = container.querySelector('[data-react-status]');
    const retry = container.querySelector('[data-react-retry]');
    const opening = container.querySelector('[data-react-opening]');
    const openButton = opening?.querySelector('[data-opening-button]');
    const effectsButton = opening?.querySelector('[data-opening-effects]');
    const desktopLayout = container.querySelector('[data-invitation-desktop-layout]');
    const hostColors = window.RimbaInvitationColors?.mount(document);
    let readerColors, readerColorDocument;
    function updateColors() {
        const style = settings.config.entitlements?.customStyle === true ? settings.style : {};
        hostColors?.update(style);
        try {
            const reader = frame.contentDocument;
            if (!reader?.body || !window.RimbaInvitationColors) return;
            if (reader !== readerColorDocument) {
                readerColors?.destroy();
                readerColorDocument = reader;
                readerColors = window.RimbaInvitationColors.mount(reader);
            }
            readerColors.update(style);
        } catch { /* Cross-origin development renderers keep their native palette support. */ }
    }
    hostColors?.update(settings.config.entitlements?.customStyle === true ? settings.style : {});
    window.addEventListener('pagehide', event => { if (!event.persisted) { hostColors?.destroy(); readerColors?.destroy(); } });
    document.addEventListener('visibilitychange', () => {
        loading.dataset.loadingHidden = document.hidden ? 'true' : 'false';
        if (opening) opening.dataset.ambientHidden = document.hidden ? 'true' : 'false';
    });
    for (const image of opening?.querySelectorAll?.('[data-minimalist-cover-art], [data-elegant-cover-art]') ?? []) {
        const showTypographyCover = () => {
            image.hidden = true;
            opening.dataset.coverHasArt = 'false';
        };
        image.addEventListener('error', showTypographyCover, { once: true });
        if (image.complete && image.naturalWidth === 0) showTypographyCover();
    }
    for (const image of desktopLayout?.querySelectorAll('[data-desktop-remote-art]') ?? []) {
        const hideFailedArtwork = () => { image.hidden = true; };
        image.addEventListener('error', hideFailedArtwork, { once: true });
        if (image.complete && image.naturalWidth === 0) hideFailedArtwork();
    }
    function revealDesktop() {
        if (!desktopLayout) return;
        desktopLayout.dataset.revealed = 'true';
        for (const panel of desktopLayout.querySelectorAll('[data-desktop-panel]')) {
            panel.inert = false;
            panel.removeAttribute('aria-hidden');
        }
    }
    function updateDesktop() {
        if (!desktopLayout) return;
        const config = settings.config;
        const english = config.locale === 'en';
        const fields = {
            bride: config.couple?.bride?.name,
            groom: config.couple?.groom?.name,
            title: config.coverTitle || (english ? 'Wedding invitation' : 'Undangan pernikahan'),
        };
        for (const [key, value] of Object.entries(fields)) {
            const field = desktopLayout.querySelector(`[data-desktop-field="${key}"]`);
            if (field && typeof value === 'string') field.textContent = value;
        }
        if (typeof config.weddingDate === 'string') {
            const field = desktopLayout.querySelector('[data-desktop-field="date"]');
            if (field) {
                const iso = config.weddingDate.match(/^\d{4}-\d{2}-\d{2}/)?.[0];
                const date = iso ? new Date(iso + 'T12:00:00Z') : null;
                if (date && !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === iso) {
                    field.textContent = new Intl.DateTimeFormat(english ? 'en-GB' : 'id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date);
                    field.setAttribute('datetime', iso);
                } else {
                    field.textContent = english ? 'Date to be announced' : 'Tanggal akan diumumkan';
                    field.removeAttribute('datetime');
                }
            }
        }
        const colors = settings.style?.palette ?? config.theme?.colors ?? {};
        for (const [property, value, fallback] of [
            ['--desktop-bg', colors.bg, '#FAF9F6'],
            ['--desktop-ink', colors.text, '#26332A'],
            ['--desktop-accent', colors.accent ?? colors.gold, '#346739'],
        ]) desktopLayout.style.setProperty(property, typeof value === 'string' && /^#[a-f0-9]{6}$/i.test(value) ? value : fallback);
        const font = settings.style?.fontFamily;
        desktopLayout.style.setProperty('--desktop-heading', typeof font === 'string' && /^[a-z0-9\s,"'-]{1,160}$/i.test(font) ? font : "'Playfair Display SC', Georgia, serif");
        desktopLayout.dataset.desktopMotion = settings.style?.animation === false ? 'reduced' : 'user';
    }
    for (const image of opening?.querySelectorAll?.('[data-opening-remote-art]') ?? []) {
        const showArtNotice = () => {
            image.hidden = true;
            const notice = opening.querySelector('[data-opening-art-notice]');
            if (notice) notice.hidden = false;
        };
        image.addEventListener('error', showArtNotice, { once: true });
        if (image.complete && image.naturalWidth === 0) showArtNotice();
    }
    let opened = !opening;
    let contentRevealed = !opening;
    if (settings.config.templateId === 'melayu') {
        desktopLayout?.addEventListener('wheel', event => {
            if (!opened || frame.inert || (opening && !opening.hidden) || event.defaultPrevented || event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
            const panel = event.target.closest?.('[data-desktop-panel]');
            if (!panel || event.target.closest?.('input, textarea, select, [contenteditable="true"], dialog')) return;
            if (panel.scrollHeight > panel.clientHeight && ((event.deltaY > 0 && panel.scrollTop + panel.clientHeight < panel.scrollHeight - 1) || (event.deltaY < 0 && panel.scrollTop > 0))) return;
            try {
                const pane = frame.contentDocument?.querySelector('[data-scroll-reader]');
                if (!pane || !Number.isFinite(event.deltaY)) return;
                const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? pane.clientHeight : 1);
                const next = Math.max(0, Math.min(pane.scrollHeight - pane.clientHeight, pane.scrollTop + delta));
                if (next === pane.scrollTop) return;
                event.preventDefault();
                pane.scrollTop = next;
            } catch {}
        }, { passive: false });
    }
    const openingMotionPreference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const zoomMasters = new Set(['warm-narrative','soft-bloom','pavilion-romance','roseraie-scroll','emerald-bloom-scroll','celeste-amour','swan-reverie-scroll','vellum-vow-scroll','fleur-de-givre','jardin-soleil','bleuet-jardin-scroll']);
    const zoomReader = !!opening && zoomMasters.has(settings.config.templateId);
    const refinedFloralCover = ['fleur-de-givre','jardin-soleil','bleuet-jardin-scroll'].includes(settings.config.templateId);
    function completeReaderZoom() {
        frame.dataset.contentMotion = 'complete';
    }
    if (zoomReader) {
        frame.addEventListener('animationstart', event => {
            if (event.target === frame && event.animationName === 'rimba-invitation-zoom' && frame.dataset.contentMotion === 'prepared') frame.dataset.contentMotion = 'zoom';
        });
        frame.addEventListener('animationend', event => {
            if (event.target === frame && event.animationName === 'rimba-invitation-zoom') completeReaderZoom();
        });
        openingMotionPreference?.addEventListener?.('change', () => {
            if (openingMotionPreference.matches && frame.dataset.contentMotion) completeReaderZoom();
        });
    }
    const decorationsAllowed = () => settings.style?.decorations === true && settings.style?.animation !== false;
    document.documentElement.dataset.rimbaDecorations = decorationsAllowed() ? 'on' : 'off';
    let ambientEnabled = decorationsAllowed() && !(openingMotionPreference?.matches ?? false);
    let motionFull = false;
    const csrf = document.querySelector('meta[name="csrf-token"]').content;
    let waiting;
    function send(message) {
        frame.contentWindow?.postMessage({ ...message, channel: settings.channel }, settings.origin);
    }
    function prepareTemplateCover() {
        if (!['linen-letter', 'vellum-vow-scroll', 'forma-vow-scroll', 'cherie-rouge-scroll'].includes(settings.config.templateId) && !opening?.dataset.adatCover && opening?.dataset.doorArt !== 'ornate' && !['elegant', 'melayu'].includes(opening?.dataset.openingStyle)) return;
        try {
            const childDocument = frame.contentDocument;
            if (!childDocument?.querySelectorAll || settings.config.sections?.enabled?.cover === false) return;
            const nodes = [...childDocument.querySelectorAll('section[id], section[data-slide-id]')];
            const target = nodes.find(node => node.dataset?.slideId === 'cover' || node.id === 'cover' || node.id?.endsWith('-cover'));
            if (!target) return;
            const pane = target.closest('[data-scroll-reader], .snap-container, .content-scroll');
            if (pane?.scrollTo && typeof target.offsetTop === 'number' && typeof pane.offsetTop === 'number') {
                const layoutTop = element => {
                    let top = 0;
                    for (let node = element; node; node = node.offsetParent) top += node.offsetTop;
                    return top;
                };
                pane.scrollTo({ top: layoutTop(target) - layoutTop(pane), behavior: 'instant' });
            } else if (pane?.scrollTo && target.getBoundingClientRect && pane.getBoundingClientRect) {
                pane.scrollTo({ top: target.getBoundingClientRect().top - pane.getBoundingClientRect().top + pane.scrollTop, behavior: 'instant' });
            } else {
                target.scrollIntoView?.({ block: 'start', behavior: 'instant' });
            }
            const id = target.id || target.dataset.slideId;
            if (id) {
                const location = frame.contentWindow.location;
                frame.contentWindow.history.replaceState(null, '', location.pathname + location.search + '#' + id);
            }
        } catch { /* Separate preview servers keep their existing message-based opening. */ }
    }
    if (opening) {
        opening.dataset.arrival = 'pending';
        const image = opening.querySelector('[data-door-frame] img');
        opening.dataset.doorReady = image && !image.complete ? 'pending' : 'ready';
        const artworkReady = () => { if (!opened) opening.dataset.doorReady = 'ready'; };
        image?.addEventListener('load', artworkReady, { once: true });
        image?.addEventListener('error', artworkReady, { once: true });
        opening.dataset.ambient = ambientEnabled ? 'on' : 'off';
    }
    if (effectsButton) {
        effectsButton.setAttribute('aria-pressed', String(ambientEnabled));
        effectsButton.addEventListener('click', () => {
            if (!decorationsAllowed()) return;
            if (opening.dataset.adatCover && (settings.style?.animation === false || openingMotionPreference?.matches)) return;
            ambientEnabled = !ambientEnabled;
            motionFull = ambientEnabled;
            opening.dataset.ambient = ambientEnabled ? 'on' : 'off';
            opening.dataset.motion = motionFull ? 'full' : 'system';
            effectsButton.setAttribute('aria-pressed', String(ambientEnabled));
        });
    }
    if (opening?.dataset.adatCover) {
        const syncAdatMotion = () => {
            const disabled = !decorationsAllowed() || !!openingMotionPreference?.matches;
            if (effectsButton) effectsButton.disabled = disabled;
            if (!disabled) return;
            ambientEnabled = false;
            motionFull = false;
            opening.dataset.ambient = 'off';
            opening.dataset.motion = 'system';
            effectsButton?.setAttribute('aria-pressed', 'false');
        };
        syncAdatMotion();
        openingMotionPreference?.addEventListener?.('change', syncAdatMotion);
    }
    openButton?.addEventListener('click', () => {
        if (opened || openButton.disabled) return;
        opened = true;
        opening.inert = true;
        opening.setAttribute('aria-hidden', 'true');
        const floralGate = opening.dataset.openingScene === 'floral-gate';
        const reverieGate = settings.config.templateId === 'jardin-reverie-scroll';
        const cherieCover = settings.config.templateId === 'cherie-rouge-scroll';
        const vellumEnvelope = settings.config.templateId === 'vellum-vow-scroll';
        const celesteEnvelope = settings.config.templateId === 'celeste-amour';
        const letterCover = cherieCover || vellumEnvelope;
        const slowBotanicalGate = ['pavilion-romance', 'emerald-bloom-scroll'].includes(settings.config.templateId);
        const formaCover = settings.config.templateId === 'forma-vow-scroll';
        const elegantCover = ['elegant', 'melayu'].includes(opening.dataset.openingStyle);
        const adatCover = !!opening.dataset.adatCover;
        let reducedOpening = settings.style?.animation === false || (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
        let letterSequence = null;
        if (letterCover && !reducedOpening) {
            try { letterSequence = (vellumEnvelope ? window.RimbaVellumOpening : window.RimbaCherieOpening)?.prepare?.(opening); }
            catch { /* Decorative geometry must never block access to the invitation. */ }
        }
        if (letterCover && !letterSequence) reducedOpening = true;
        if (zoomReader) {
            if (reducedOpening) completeReaderZoom();
            else {
                frame.dataset.contentMotion = 'prepared';
            }
        }
        opening.dataset.openingMotion = reducedOpening ? 'reduced' : 'full';
        opening.dataset.state = 'leaving';
        frame.inert = !!letterSequence || celesteEnvelope;
        if (!letterSequence && !celesteEnvelope) frame.removeAttribute('aria-hidden');
        let audioStarted = false;
        try {
            const childDocument = frame.contentDocument;
            if (childDocument && frame.contentWindow.CustomEvent) {
                childDocument.dispatchEvent(new frame.contentWindow.CustomEvent('invitation-open'));
                audioStarted = true;
            }
        } catch {}
        const revealContent = () => {
            if (contentRevealed) return;
            contentRevealed = true;
            prepareTemplateCover();
            try { frame.contentDocument.documentElement.dataset.rimbaOpening = 'open'; } catch {}
            send({ type: 'RIMBA_RENDERER_OPEN', audioStarted, ambientEnabled, motionFull });
            if (floralGate) revealDesktop();
        };
        let reduceLetterMotion, completeCelesteTransition;
        let letterSettled = false;
        const settleLetter = () => {
            if (letterSettled || typeof letterSequence?.settle !== 'function') return;
            letterSettled = true;
            try { letterSequence.settle(); }
            catch { /* A decorative handoff must never keep the reader locked. */ }
        };
        if (letterSequence?.settle) setTimeout(settleLetter, letterSequence.settleDelay);
        const finishOpening = () => {
            if ((letterCover || celesteEnvelope) && opening.hidden) return;
            revealContent();
            settleLetter();
            if (letterSequence || celesteEnvelope) {
                frame.inert = false;
                frame.removeAttribute('aria-hidden');
                frame.focus();
            }
            opening.hidden = true;
            revealDesktop();
            if (completeCelesteTransition) opening.removeEventListener('transitionend', completeCelesteTransition);
            if (reduceLetterMotion) openingMotionPreference?.removeEventListener?.('change', reduceLetterMotion);
        };
        if (celesteEnvelope && !reducedOpening) {
            completeCelesteTransition = event => {
                if (event.target === opening && event.propertyName === 'opacity') finishOpening();
            };
            opening.addEventListener('transitionend', completeCelesteTransition);
        }
        if (letterSequence || celesteEnvelope) {
            reduceLetterMotion = () => {
                if (openingMotionPreference?.matches) finishOpening();
            };
            openingMotionPreference?.addEventListener?.('change', reduceLetterMotion);
        }
        if (reverieGate && !reducedOpening) setTimeout(revealContent, 600);
        else if (refinedFloralCover && !reducedOpening) setTimeout(revealContent, 240);
        else if (formaCover && !reducedOpening) setTimeout(revealContent, 450);
        else if (letterSequence && !reducedOpening) setTimeout(revealContent, letterSequence.revealDelay);
        else if (celesteEnvelope && !reducedOpening) setTimeout(revealContent, 2400);
        else if (['pavilion-romance', 'soft-bloom'].includes(settings.config.templateId) && !reducedOpening) setTimeout(revealContent, 350);
        else if (floralGate && !reducedOpening) setTimeout(revealContent, settings.config.templateId === 'emerald-bloom-scroll' ? 180 : 620);
        else revealContent();
        if (!letterSequence && !celesteEnvelope) frame.focus();
        const coverFinishDelay = letterCover ? (letterSequence?.finishDelay ?? 180) : settings.config.templateId === 'swan-reverie-scroll' ? (reducedOpening ? 180 : 1100) : refinedFloralCover ? (reducedOpening ? 180 : 700) : reverieGate ? (reducedOpening ? 180 : 1450) : formaCover ? (reducedOpening ? 180 : 1100) : celesteEnvelope ? (reducedOpening ? 180 : 3300) : adatCover ? (reducedOpening ? 180 : 480) : (floralGate ? (reducedOpening ? 180 : slowBotanicalGate ? 1950 : 1050) : (elegantCover ? (reducedOpening ? 180 : 260) : 750));
        if (zoomReader && !reducedOpening) frame.style.setProperty('--reader-camera-delay', `${settings.config.templateId === 'soft-bloom' ? 0 : Math.max(0, coverFinishDelay - 560)}ms`);
        setTimeout(() => {
            if (zoomReader && !reducedOpening) window.requestAnimationFrame(finishOpening);
            else finishOpening();
        }, coverFinishDelay + (celesteEnvelope && !reducedOpening ? 700 : 0));
    });
    function wait() {
        clearTimeout(waiting);
        loading.hidden = false;
        loading.dataset.loadingState = 'loading';
        loading.dataset.loadingMotion = settings.style?.animation === false ? 'reduced' : 'user';
        loading.dataset.loadingHidden = document.hidden ? 'true' : 'false';
        retry.hidden = true;
        status.textContent = settings.loadingText || (settings.config.locale === 'en' ? 'Preparing your invitation…' : 'Menyiapkan undangan Anda…');
        waiting = setTimeout(() => {
            loading.dataset.loadingState = 'error';
            status.textContent = settings.config.locale === 'en' ? 'The invitation could not be loaded. Please try again.' : 'Undangan belum dapat dimuat. Silakan coba kembali.';
            retry.hidden = false;
        }, 30000);
    }
    const pending = new Set();
    window.addEventListener('message', async (event) => {
        if (settings.mode === 'private' && window.parent !== window && event.source === window.parent
            && event.origin === settings.hostOrigin && event.data?.channel === settings.channel
            && event.data.type === 'RIMBA_EDITOR_UPDATE') {
            const next = event.data.settings;
            if (next?.origin !== settings.origin || next?.mode !== 'private' || next.config?.templateId !== settings.config.templateId) return;
            settings.config = next.config;
            settings.style = next.style;
            loading.dataset.loadingMotion = settings.style?.animation === false ? 'reduced' : 'user';
            settings.videoUrl = next.videoUrl;
            if (zoomReader && settings.style?.animation === false && frame.dataset.contentMotion) completeReaderZoom();
            document.documentElement.dataset.rimbaDecorations = decorationsAllowed() ? 'on' : 'off';
            if (!decorationsAllowed()) {
                ambientEnabled = false;
                motionFull = false;
                if (opening) opening.dataset.ambient = 'off';
                effectsButton?.setAttribute('aria-pressed', 'false');
            }
            updateDesktop();
            send({ type: 'RIMBA_RENDERER_CONFIG', config: settings.config, mode: settings.mode, hasOpening: !!opening, style: settings.style, videoUrl: settings.videoUrl });
            return;
        }
        if (event.source !== frame.contentWindow || event.origin !== settings.origin || event.data?.channel !== settings.channel) return;
        if (event.data.type === 'RIMBA_RENDERER_READY') {
            send({ type: 'RIMBA_RENDERER_CONFIG', config: settings.config, mode: settings.mode, hasOpening: !!opening, style: settings.style, videoUrl: settings.videoUrl });
        }
        if (event.data.type === 'RIMBA_RENDERER_RENDERED') {
            updateColors();
            clearTimeout(waiting);
            loading.dataset.loadingState = 'ready';
            loading.hidden = true;
            if (openButton) openButton.disabled = false;
            if (opening && !opened) opening.dataset.arrival = 'ready';
            if (opened && opening && contentRevealed) send({ type: 'RIMBA_RENDERER_OPEN', audioStarted: false, ambientEnabled, motionFull });
        }
        if (event.data.type !== 'RIMBA_RSVP_SUBMIT' || !opened) return;
        const { requestId, data } = event.data;
        if (typeof requestId !== 'string' || requestId.length > 100 || pending.has(requestId)) return;
        if (!settings.rsvpEndpoint) {
            send({ type: 'RIMBA_RSVP_RESULT', requestId, ok: false, message: 'Konfirmasi tidak tersedia dalam preview.' });
            return;
        }
        pending.add(requestId);
        try {
            const response = await fetch(settings.rsvpEndpoint, {
                method: 'POST', credentials: 'same-origin', signal: AbortSignal.timeout(15000),
                headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrf },
                body: JSON.stringify({ name: data?.name, attendance: data?.attendance, guests: data?.guests, message: data?.message }),
            });
            const result = await response.json();
            const message = response.status === 422 ? Object.values(result.errors ?? {}).flat().join(' ') : result.message;
            send({ type: 'RIMBA_RSVP_RESULT', requestId, ok: response.status === 201, message: message || 'Konfirmasi belum tersimpan. Silakan coba kembali.' });
        } catch {
            send({ type: 'RIMBA_RSVP_RESULT', requestId, ok: false, message: 'Konfirmasi belum tersimpan. Periksa koneksi dan coba kembali.' });
        } finally { pending.delete(requestId); }
    });
    retry.addEventListener('click', () => {
        wait();
        frame.src = settings.url;
    });
    wait();
})();
