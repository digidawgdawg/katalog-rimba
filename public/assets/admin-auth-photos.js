document.querySelectorAll('[data-auth-photo-editor]').forEach(editor => {
    const input = editor.querySelector('[data-auth-photo-input]');
    const image = editor.querySelector('[data-auth-photo-preview]');
    const status = editor.querySelector('[data-auth-photo-status]');
    if (!input || !image || !status) return;
    const savedSource = image.getAttribute('src');
    const savedStatus = status.textContent;
    let reader;
    let revision = 0;
    const stopPreview = () => {
        if (reader?.readyState === FileReader.LOADING) reader.abort();
    };
    input.addEventListener('change', () => {
        stopPreview();
        const currentRevision = ++revision;
        image.src = savedSource;
        status.textContent = savedStatus;
        delete status.dataset.invalid;
        input.setCustomValidity('');
        const file = input.files?.[0];
        if (!file) return;
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
            const message = file.size > 2 * 1024 * 1024 ? 'Ukuran foto maksimal 2 MB. Pilih foto yang lebih kecil.' : 'Pilih foto JPG, PNG, atau WebP.';
            status.textContent = message;
            status.dataset.invalid = '';
            input.setCustomValidity(message);
            return;
        }
        reader = new FileReader();
        status.textContent = 'Menyiapkan pratinjau…';
        reader.onload = () => {
            if (currentRevision !== revision || typeof reader.result !== 'string') return;
            image.src = reader.result;
            status.textContent = 'Pratinjau foto baru — belum disimpan.';
        };
        reader.onerror = () => {
            if (currentRevision !== revision) return;
            status.textContent = 'Pratinjau belum dapat dibuka. Pilih kembali foto Anda.';
            status.dataset.invalid = '';
            input.setCustomValidity(status.textContent);
        };
        reader.readAsDataURL(file);
    });
    window.addEventListener('pagehide', stopPreview);
});
