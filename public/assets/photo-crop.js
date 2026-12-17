(() => {
    const dialog = document.querySelector('[data-photo-crop-dialog]');
    if (typeof dialog?.showModal !== 'function' || typeof DataTransfer !== 'function') return;

    const stage = dialog.querySelector('[data-crop-stage]');
    const preview = dialog.querySelector('[data-crop-preview]');
    const controls = dialog.querySelector('[data-crop-controls]');
    const ratio = dialog.querySelector('[data-crop-ratio]');
    const zoom = dialog.querySelector('[data-crop-zoom]');
    const horizontal = dialog.querySelector('[data-crop-x]');
    const vertical = dialog.querySelector('[data-crop-y]');
    const feedback = dialog.querySelector('[data-crop-feedback]');
    const apply = dialog.querySelector('[data-crop-apply]');
    const cancel = dialog.querySelector('[data-crop-cancel]');
    const extensions = {'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp'};
    const edits = new WeakMap();
    let active;
    let drag;

    const imageType = file => {
        if (!file) return '';
        if (file.type) return Object.hasOwn(extensions, file.type) ? file.type : '';
        const extension = file.name.split('.').pop().toLowerCase().replace('jpeg', 'jpg');
        return Object.keys(extensions).find(type => extensions[type] === extension) ?? '';
    };

    const refreshTrigger = input => {
        const trigger = input.closest('[data-photo-crop-field]').querySelector('[data-photo-crop-trigger]');
        const file = input.files[0];
        const edit = edits.get(input);
        if (edit && edit.output !== file) edits.delete(input);
        trigger.hidden = !imageType(file);
        trigger.textContent = edits.has(input) ? 'Ubah pangkasan' : 'Pangkas foto';
        const label = trigger.dataset.photoCropLabel ?? input.closest('[data-gallery-slot]')?.querySelector('[data-gallery-number]').textContent;
        if (label) trigger.setAttribute('aria-label', `${trigger.textContent} · ${label}`);
    };

    const showFeedback = (message = '') => {
        feedback.textContent = message;
        feedback.hidden = !message;
    };

    const cropBounds = image => {
        const imageRatio = image.naturalWidth / image.naturalHeight;
        const [widthUnits, heightUnits] = ratio.value.split(':').map(Number);
        const frameRatio = ratio.value === 'original' ? imageRatio : widthUnits / heightUnits;
        const width = Math.min(image.naturalWidth, image.naturalHeight * frameRatio) / Number(zoom.value);
        const height = width / frameRatio;
        const roomX = Math.max(0, image.naturalWidth - width);
        const roomY = Math.max(0, image.naturalHeight - height);
        return {width, height, roomX, roomY, x: roomX * horizontal.value / 100, y: roomY * vertical.value / 100};
    };

    const draw = (canvas, image, bounds) => {
        canvas.getContext('2d').drawImage(image, bounds.x, bounds.y, bounds.width, bounds.height, 0, 0, canvas.width, canvas.height);
    };

    const render = () => {
        if (!active?.ready) return;
        const bounds = cropBounds(active.image);
        const scale = Math.min(stage.clientWidth / bounds.width, stage.clientHeight / bounds.height);
        preview.width = Math.max(1, Math.round(bounds.width * scale));
        preview.height = Math.max(1, Math.round(bounds.height * scale));
        horizontal.disabled = bounds.roomX < 1;
        vertical.disabled = bounds.roomY < 1;
        draw(preview, active.image, bounds);
    };

    const dismiss = () => {
        const trigger = active?.trigger;
        if (active) URL.revokeObjectURL(active.url);
        active = undefined;
        drag = undefined;
        dialog.close();
        trigger?.focus({preventScroll: true});
    };

    const open = async (input, trigger) => {
        const selected = input.files[0];
        if (!imageType(selected) || active) return;
        const edit = edits.get(input);
        const source = edit?.source ?? selected;
        const url = URL.createObjectURL(source);
        const image = new Image();
        const session = {input, trigger, selected, source, image, url, ready: false};
        active = session;
        ratio.value = edit?.ratio ?? input.dataset.photoCropRatio;
        zoom.value = edit?.zoom ?? '1';
        horizontal.value = edit?.horizontal ?? '50';
        vertical.value = edit?.vertical ?? '50';
        controls.disabled = true;
        apply.disabled = true;
        preview.hidden = true;
        showFeedback('Membuka foto…');
        dialog.showModal();

        try {
            image.src = url;
            await image.decode();
            if (active !== session) return;
            session.ready = true;
            controls.disabled = false;
            apply.disabled = false;
            preview.hidden = false;
            showFeedback();
            render();
        } catch {
            if (active === session) showFeedback('Foto tidak bisa dibuka. Batal lalu pilih foto lain.');
        }
    };

    const encode = async (session, bounds, maxBytes) => {
        const canvas = document.createElement('canvas');
        const type = imageType(session.source);
        let scale = Math.min(1, 6000 / Math.max(bounds.width, bounds.height));
        try {
            for (let attempt = 0; attempt < 3 && active === session; attempt++) {
                canvas.width = Math.max(1, Math.round(bounds.width * scale));
                canvas.height = Math.max(1, Math.round(bounds.height * scale));
                draw(canvas, session.image, bounds);
                const blob = await new Promise(resolve => canvas.toBlob(resolve, type, 0.92));
                if (!blob) break;
                if (blob.size <= maxBytes) return blob;
                scale *= Math.min(0.85, 0.95 * Math.sqrt(maxBytes / blob.size));
            }
            return null;
        } finally {
            canvas.width = canvas.height = 1;
        }
    };

    apply.addEventListener('click', async () => {
        const session = active;
        if (!session?.ready || apply.disabled) return;
        const {input, source, selected, image} = session;
        controls.disabled = true;
        apply.disabled = true;
        drag = undefined;
        showFeedback('Menyiapkan hasil pangkasan…');
        try {
            const maxBytes = Number(input.form?.dataset.photoMaxBytes) || 2 * 1024 * 1024;
            const blob = await encode(session, cropBounds(image), maxBytes);
            if (active !== session) return;
            if (!blob) {
                showFeedback('Hasil pangkasan tidak dapat dibuat dalam batas unggahan. Coba pangkas lebih kecil.');
                return;
            }
            if (input.files[0] !== selected) {
                dismiss();
                return;
            }
            const name = source.name.replace(/\.[^.]+$/, '');
            const output = new File([blob], `${name}.${extensions[blob.type]}`, {type: blob.type});
            const transfer = new DataTransfer();
            transfer.items.add(output);
            input.files = transfer.files;
            edits.set(input, {
                source, output: input.files[0], ratio: ratio.value,
                zoom: zoom.value, horizontal: horizontal.value, vertical: vertical.value,
            });
            input.dispatchEvent(new Event('change', {bubbles: true}));
            dismiss();
        } catch {
            if (active === session) showFeedback('Foto belum dapat dipangkas. Coba lagi atau pilih foto lain.');
        } finally {
            if (active === session) {
                controls.disabled = false;
                apply.disabled = false;
            }
        }
    });

    controls.addEventListener('input', render);
    new ResizeObserver(render).observe(stage);
    cancel.addEventListener('click', dismiss);
    dialog.addEventListener('cancel', event => {
        event.preventDefault();
        dismiss();
    });

    preview.addEventListener('pointerdown', event => {
        if (!event.isPrimary || event.button !== 0 || controls.disabled) return;
        const bounds = cropBounds(active.image);
        drag = {id: event.pointerId, x: event.clientX, y: event.clientY, horizontal: Number(horizontal.value), vertical: Number(vertical.value), bounds};
        preview.setPointerCapture(event.pointerId);
    });
    preview.addEventListener('pointermove', event => {
        if (drag?.id !== event.pointerId) return;
        const {width, height, roomX, roomY} = drag.bounds;
        if (roomX >= 1) horizontal.value = drag.horizontal - (event.clientX - drag.x) * width * 100 / (preview.clientWidth * roomX);
        if (roomY >= 1) vertical.value = drag.vertical - (event.clientY - drag.y) * height * 100 / (preview.clientHeight * roomY);
        render();
    });
    preview.addEventListener('lostpointercapture', () => { drag = undefined; });

    document.addEventListener('change', event => {
        if (event.target.matches('input[data-photo-crop-ratio]')) refreshTrigger(event.target);
    });
    document.addEventListener('click', event => {
        const trigger = event.target.closest('[data-photo-crop-trigger]');
        if (trigger) open(trigger.closest('[data-photo-crop-field]').querySelector('input[type=file]'), trigger);
    });
    document.querySelectorAll('input[data-photo-crop-ratio]').forEach(refreshTrigger);
})();
