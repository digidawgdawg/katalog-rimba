(() => {
    const feedback = (control, text) => {
        const region = control.closest('[data-invitation-share]')?.querySelector('[data-share-feedback]');
        if (region) region.textContent = text;
    };
    document.addEventListener('click', async event => {
        const control = event.target.closest('[data-copy-invitation], [data-copy-text], [data-native-share]');
        if (!control) return;
        const url = control.dataset.shareUrl || control.dataset.copyText || control.closest('[data-invitation-share]')?.querySelector('[data-share-url]')?.value;
        if (!url) return;
        if (control.hasAttribute('data-native-share') && navigator.share) {
            try { await navigator.share({title: control.dataset.shareTitle || 'Undangan Rimba', ...(control.dataset.shareText ? {text: control.dataset.shareText} : {url})}); feedback(control, 'Pilihan berbagi telah dibuka.'); }
            catch (error) { if (error.name !== 'AbortError') feedback(control, 'Belum bisa dibagikan. Gunakan Salin tautan.'); }
            return;
        }
        try {
            if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(url);
            else {
                const field = document.createElement('textarea'); field.value = url; field.style.position = 'fixed'; field.style.opacity = '0';
                document.body.append(field); field.select();
                const copied = document.execCommand('copy'); field.remove(); control.focus();
                if (!copied) throw new Error('Copy unavailable');
            }
            feedback(control, 'Tautan berhasil disalin.');
            const label = control.textContent; control.textContent = 'Tersalin'; setTimeout(() => { control.textContent = label; }, 2500);
        } catch { feedback(control, 'Penyalinan otomatis tidak tersedia. Pilih dan salin tautan undangan di atas.'); }
    });
})();
