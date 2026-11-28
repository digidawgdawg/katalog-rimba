const galleryPhotoSupported = file => ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
    || (!file.type && /\.(?:jpe?g|png|webp)$/i.test(file.name));

document.querySelectorAll('[data-gallery-upload]').forEach(gallery => {
    const grid = gallery.querySelector('[data-gallery-grid]');
    const add = gallery.querySelector('[data-gallery-add]');
    const template = gallery.querySelector('[data-gallery-template]');
    const status = gallery.querySelector('[data-gallery-status]');
    const error = gallery.querySelector('[data-gallery-error]');
    const batch = gallery.querySelector('[data-gallery-batch]');
    const batchControl = gallery.querySelector('[data-gallery-batch-control]');
    const limit = Number(gallery.dataset.galleryLimit);
    const saved = Number(gallery.dataset.gallerySavedCount);
    const maxBytes = Number(gallery.dataset.galleryMaxBytes);
    const urls = new Map();
    const slots = () => [...grid.querySelectorAll('[data-gallery-slot]')];
    const updateStatus = () => {
        const pending = slots().filter(slot => slot.querySelector('[data-gallery-file]').files?.length).length;
        status.textContent = `${saved} foto tersimpan${pending ? ` · ${pending} foto baru siap disimpan` : ''}`;
        if (add) add.hidden = slots().length >= limit;
    };
    const release = input => {
        if (urls.has(input)) {
            URL.revokeObjectURL(urls.get(input));
            urls.delete(input);
        }
    };
    const connect = slot => {
        const input = slot.querySelector('[data-gallery-file]');
        let preview = slot.querySelector('[data-gallery-preview]');
        const placeholder = slot.querySelector('[data-gallery-placeholder]');
        const filename = slot.querySelector('[data-gallery-filename]');
        const clear = slot.querySelector('[data-gallery-clear]');
        input.addEventListener('change', () => {
            release(input);
            let file = input.files?.[0];
            let message = '';
            if (file && !galleryPhotoSupported(file)) {
                message = 'Pilih foto berformat JPG, PNG, atau WebP.';
            } else if (file && file.size > maxBytes) {
                message = `Ukuran ${file.name} melebihi ${Math.round(maxBytes / 1048576 * 100) / 100} MB. Pilih foto yang lebih kecil.`;
            }
            if (message) {
                input.value = '';
                file = undefined;
            }
            error.textContent = message;
            error.hidden = !message;
            input.setAttribute('aria-invalid', message ? 'true' : 'false');
            if (file) {
                const url = URL.createObjectURL(file);
                urls.set(input, url);
                if (!preview) {
                    preview = document.createElement('img');
                    preview.dataset.galleryPreview = '';
                    preview.alt = placeholder.dataset.previewAlt;
                    preview.width = 240;
                    preview.height = 240;
                    preview.src = url;
                    placeholder.before(preview);
                } else {
                    preview.src = url;
                }
            } else {
                preview?.remove();
                preview = null;
            }
            placeholder.hidden = Boolean(file);
            clear.hidden = !file;
            filename.textContent = file?.name ?? 'Belum dipilih';
            filename.setAttribute('title', file?.name ?? '');
            updateStatus();
        });
        clear.hidden = true;
        clear.addEventListener('click', () => {
            input.value = '';
            input.dispatchEvent(new Event('change', {bubbles: true}));
            input.focus();
        });
    };
    slots().forEach(connect);
    const createSlot = () => {
        if (slots().length >= limit || !template) return null;
        const fragment = template.content.cloneNode(true);
        const slot = fragment.firstElementChild;
        const number = saved + slots().length + 1;
        const input = slot.querySelector('[data-gallery-file]');
        input.id = `gallery-photo-${number}`;
        input.setAttribute('aria-label', `Pilih foto galeri ${number}`);
        slot.querySelector('label').htmlFor = input.id;
        slot.querySelector('[data-gallery-number]').textContent = `Foto ke-${number}`;
        slot.querySelector('[data-gallery-placeholder]').dataset.previewAlt = `Pratinjau foto galeri ${number}`;
        slot.querySelector('[data-gallery-clear]').setAttribute('aria-label', `Batalkan foto galeri ${number}`);
        grid.append(fragment);
        connect(slot);
        return input;
    };
    add?.addEventListener('click', () => {
        const input = createSlot();
        input?.focus();
        input?.click();
        updateStatus();
    });
    if (batch && batchControl && typeof DataTransfer === 'function' && limit > 0) {
        gallery.dataset.batchReady = 'true';
        batchControl.hidden = false;
        batch.addEventListener('change', () => {
            const files = Array.from(batch.files || []);
            const pending = slots().filter(slot => slot.querySelector('[data-gallery-file]').files?.length).length;
            const invalid = files.find(file => !galleryPhotoSupported(file) || file.size > maxBytes);
            const message = files.length > limit - pending ? 'Jumlah foto melampaui sisa kuota. Pilih lebih sedikit foto.'
                : invalid ? 'Gunakan foto JPG, PNG, atau WebP dengan ukuran maksimal ' + Math.round(maxBytes / 1048576 * 100) / 100 + ' MB per foto.' : '';
            error.textContent = message;error.hidden = !message;
            if (!message) {
                const empty = slots().map(slot => slot.querySelector('[data-gallery-file]')).filter(input => !input.files?.length);
                for (const file of files) {
                    const input = empty.shift() || createSlot();
                    if (!input) break;
                    const transfer = new DataTransfer();transfer.items.add(file);input.files = transfer.files;
                    input.dispatchEvent(new Event('change', {bubbles: true}));
                }
                updateStatus();
            }
            batch.value = '';
        });
    }
    window.addEventListener('pagehide', () => { for (const input of urls.keys()) release(input); });
    updateStatus();
});
