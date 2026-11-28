import { useLayoutEffect, useState } from 'react';
import { isOriginalThemeImageFailure } from './source-preview-notice.mjs';

declare const RIMBA_DEMO_CDN: boolean;

export default function SourceAssetNotice() {
    const [failedImages, setFailedImages] = useState(false);
    useLayoutEffect(() => {
        if (!RIMBA_DEMO_CDN) return;
        const failed = (event: Event) => {
            if (isOriginalThemeImageFailure(event.target)) setFailedImages(true);
        };
        window.addEventListener('error', failed, true);
        return () => window.removeEventListener('error', failed, true);
    }, []);
    return RIMBA_DEMO_CDN && <details hidden={!failedImages} role="status" style={{ position: 'fixed', zIndex: 1000, left: 12, bottom: 12, maxWidth: 'min(340px, calc(100vw - 90px))', padding: '10px 12px', background: 'var(--surface)', color: 'var(--text)', border: '1px solid var(--border)', fontFamily: 'var(--font-body)', fontSize: 12, lineHeight: 1.5 }}>
        <summary style={{ cursor: 'pointer' }}>Sebagian dekorasi CDN belum dimuat</summary>
        <p>Undangan memakai aset CDN asli Pavilion Romance. Jika gambarnya tidak muncul, sumber tersebut belum dapat dimuat. Tidak ada gambar pengganti.</p>
    </details>;
}
