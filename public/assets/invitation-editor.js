const liveInvitationPreview = document.querySelector('[data-live-invitation-preview]');
const liveInvitationForm = document.querySelector('[data-invitation-form]');
const portraitPhotoSupported = file => ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
    || (!file.type && /\.(?:jpe?g|png|webp)$/i.test(file.name));

document.querySelectorAll('[data-theme-color-editor]').forEach(editor => {
    const toggle = editor.querySelector('[data-theme-colors-toggle]');
    const options = editor.querySelector('[data-theme-color-options]');
    const colors = [...editor.querySelectorAll('[data-theme-color]')];
    const sync = () => {
        options.disabled = !toggle.checked;
        for (const input of colors) input.parentElement.querySelector('[data-theme-color-value]').value = input.value.toUpperCase();
    };
    toggle.addEventListener('change', sync);
    for (const input of colors) input.addEventListener('input', sync);
    for (const preset of editor.querySelectorAll('[data-theme-color-preset]')) preset.addEventListener('change', () => {
        if (!preset.checked) return;
        try {
            const palette = JSON.parse(preset.dataset.themeColorPreset);
            for (const input of colors) if (/^#[a-f0-9]{6}$/i.test(palette[input.dataset.themeColor] ?? '')) input.value = palette[input.dataset.themeColor];
            if (preset.value === 'original') toggle.checked = false;
            sync();
        } catch { /* Current colors remain editable if a preset cannot be read. */ }
    });
    sync();
});

document.querySelectorAll('[data-portrait-upload]').forEach(control => {
    const input = control.querySelector('[data-portrait-file]');
    let preview = control.querySelector('[data-portrait-preview]');
    const placeholder = control.querySelector('[data-portrait-placeholder]');
    const filename = control.querySelector('[data-portrait-filename]');
    const savedSource = preview?.getAttribute('src');
    let objectUrl;
    const release = () => { if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = undefined; } };
    input.addEventListener('change', () => {
        release();
        const file = input.files?.[0];
        filename.textContent = file?.name ?? '';
        if (file && portraitPhotoSupported(file)) {
            objectUrl = URL.createObjectURL(file);
            if (!preview) {
                preview = document.createElement('img');
                preview.dataset.portraitPreview = '';
                preview.alt = placeholder.dataset.previewAlt;
                preview.width = 104;
                preview.height = 136;
                preview.src = objectUrl;
                placeholder.before(preview);
            } else {
                preview.src = objectUrl;
            }
            placeholder.hidden = true;
        } else {
            if (savedSource) { preview.src = savedSource; } else { preview?.remove(); preview = null; }
            placeholder.hidden = Boolean(savedSource);
        }
    });
    window.addEventListener('pagehide', release);
});

const editorFont = document.querySelector('[data-editor-font]');
const fontSpecimen = document.querySelector('[data-font-specimen]');
if (editorFont && fontSpecimen) {
    const showFont = () => { fontSpecimen.style.fontFamily = editorFont.selectedOptions[0]?.dataset.fontFamily || 'var(--serif)'; };
    editorFont.addEventListener('change', showFont);
    showFont();
}

if (liveInvitationForm?.dataset.uploadMaxBytes) {
    const uploadFeedback = liveInvitationForm.querySelector('[data-upload-feedback]');
    const mb = 1048576;
    const sizeLabel = bytes => `${Math.round(bytes / mb * 100) / 100} MB`;
    let uploadTimer;
    liveInvitationForm.addEventListener('submit', event => {
        if (event.defaultPrevented) { return; }
        clearTimeout(uploadTimer);
        liveInvitationForm.querySelectorAll('[data-upload-field-error]').forEach(fieldError => { fieldError.hidden = true; fieldError.textContent = ''; });
        let totalBytes = 65536;
        let files = 0;
        let photos = 0;
        let error = '';
        let lastFileField = '';
        for (const [name, value] of new FormData(liveInvitationForm)) {
            if (typeof value === 'string') {
                totalBytes += new TextEncoder().encode(value).length + 1024;
                continue;
            }
            if (!value.name) { continue; }
            lastFileField = name;
            files++;
            if (name === 'photos[]') { photos++; }
            totalBytes += value.size + 1024;
            const fieldMax = name === 'music' ? 10 * mb : Number(liveInvitationForm.dataset.photoMaxBytes) || 20 * mb;
            const maxBytes = Math.min(fieldMax, Number(liveInvitationForm.dataset.uploadMaxBytes));
            if (value.size > maxBytes) { error = `${value.name} melebihi batas ${sizeLabel(maxBytes)} per file. Pilih file yang lebih kecil.`; break; }
        }
        const maxFiles = Number(liveInvitationForm.dataset.uploadMaxFiles);
        const postMax = Number(liveInvitationForm.dataset.postMaxBytes);
        if (!error && (photos > 20 || (maxFiles > 0 && files > maxFiles))) {
            error = `Terlalu banyak file. Maksimal 20 foto dan ${maxFiles || 22} file seluruhnya per penyimpanan. Unggah secara bertahap.`;
            if (photos > 20) { lastFileField = 'photos[]'; }
        }
        if (!error && postMax > 0 && totalBytes > postMax) {
            error = `Total unggahan mendekati atau melebihi batas ${sizeLabel(postMax)}. Kurangi jumlah file, lalu simpan sisanya secara bertahap.`;
        }
        uploadFeedback.textContent = error;
        uploadFeedback.hidden = !error;
        if (error) {
            event.preventDefault();
            const fieldError = liveInvitationForm.querySelector(`[data-upload-field-error="${lastFileField}"]`);
            if (fieldError) { fieldError.textContent = error; fieldError.hidden = false; }
            uploadFeedback.focus();
            uploadTimer = setTimeout(() => { uploadFeedback.hidden = true; }, 5000);
        }
    }, true);
}

if (liveInvitationPreview && liveInvitationForm && typeof window.fetch === 'function' && window.AbortController) {
    const frame = liveInvitationPreview.querySelector('iframe');
    const feedback = liveInvitationPreview.querySelector('[data-preview-status]');
    const guest = liveInvitationPreview.querySelector('[data-preview-guest]');
    let timer;
    let controller;
    let revision = 0;
    let previewScrollTop = 0;

    const refreshPreview = async requestedRevision => {
        controller = new window.AbortController();
        const payload = new URLSearchParams();
        for (const [name, value] of new FormData(liveInvitationForm)) {
            if (name !== '_method' && typeof value === 'string') {
                payload.append(name, value);
            }
        }
        const url = new URL(liveInvitationPreview.dataset.previewUrl, window.location.href);
        if (guest.value.trim()) { url.searchParams.set('to', guest.value.trim()); }
        frame.setAttribute('aria-busy', 'true');
        feedback.textContent = 'Memperbarui preview…';
        try {
            const response = await window.fetch(url.href, {
                method:'POST', body:payload, credentials:'same-origin', signal:controller.signal,
                headers:{Accept:'application/json', 'X-Requested-With':'XMLHttpRequest'},
            });
            if (requestedRevision !== revision) { return; }
            if (!response.ok || response.redirected || !response.headers.get('Content-Type')?.includes('text/html')) {
                feedback.textContent = response.status === 422
                    ? 'Periksa isian Anda untuk memperbarui preview. Preview terakhir tetap ditampilkan.'
                    : 'Preview belum dapat diperbarui. Perubahan Anda tetap ada di formulir.';
                return;
            }
            const html = await response.text();
            if (requestedRevision !== revision) { return; }
            try {
                const existing = frame.contentDocument?.getElementById('rimba-renderer-config');
                if (existing && html.includes('id="rimba-renderer-config"')) {
                    const nextDocument = new DOMParser().parseFromString(html, 'text/html');
                    const current = JSON.parse(existing.textContent);
                    const next = JSON.parse(nextDocument.getElementById('rimba-renderer-config').textContent);
                    if (current.mode === 'private' && next.origin === current.origin && next.config.templateId === current.config.templateId
                        && new URL(next.url).searchParams.get('to') === new URL(current.url).searchParams.get('to')) {
                        frame.contentWindow.postMessage({ type: 'RIMBA_EDITOR_UPDATE', channel: current.channel, settings: next }, window.location.origin);
                        feedback.textContent = 'Preview teks diperbarui. Perubahan belum disimpan.';
                        return;
                    }
                }
            } catch { /* A navigation or a different renderer needs a fresh preview document. */ }
            try { previewScrollTop = frame.contentWindow.scrollY; } catch { previewScrollTop = 0; }
            frame.srcdoc = html;
            feedback.textContent = 'Preview teks diperbarui. Perubahan belum disimpan.';
        } catch (error) {
            if (requestedRevision === revision && error.name !== 'AbortError') {
                feedback.textContent = 'Preview belum dapat diperbarui. Perubahan Anda tetap ada di formulir.';
            }
        } finally {
            if (requestedRevision === revision) { frame.setAttribute('aria-busy', 'false'); }
        }
    };
    const schedulePreview = () => {
        revision++;
        clearTimeout(timer);
        controller?.abort();
        const requestedRevision = revision;
        timer = setTimeout(() => refreshPreview(requestedRevision), 500);
    };
    frame.addEventListener('load', () => {
        try { frame.contentWindow.scrollTo(0, previewScrollTop); } catch { /* A separately opened link can leave this origin. */ }
    });
    liveInvitationForm.addEventListener('input', schedulePreview);
    liveInvitationForm.addEventListener('change', schedulePreview);
    guest.addEventListener('input', schedulePreview);
    liveInvitationForm.addEventListener('submit', () => {
        revision++;
        clearTimeout(timer);
        controller?.abort();
        frame.setAttribute('aria-busy', 'false');
    });
    if (document.querySelector('[data-invitation-editor]')?.dataset.editorUnsaved === 'true') { schedulePreview(); }
}
