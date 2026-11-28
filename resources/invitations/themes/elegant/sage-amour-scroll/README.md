# Sage Amour — master scroll Rimba

Versi 1.0.0, schema 1, ID `sage-amour-scroll`, kategori Elegan. Mengikuti gambar `contoh template master desain elegant 3.jpg` dan panduan teknis Warm Narrative. Permintaan terbaru **scroll vertikal** menggantikan default slideshow pada panduan.

Preview lokal: http://127.0.0.1:8000/preview/sage-amour-scroll?to=Nama+Tamu

Master sudah terhubung ke katalog, admin, editor pelanggan dan undangan publik. Pelanggan memilih **Edit Undangan → Template Undangan → Sage Amour → Terapkan Template**. Data pribadi dipertahankan dan fitur mengikuti snapshot paket, bukan flag demo.

## Menjalankan dari root katalog_rimba

```powershell
php artisan serve --host=127.0.0.1 --port=8000 --no-interaction
node resources/js/build/build-renderers.mjs sage-amour-scroll
php artisan rimba:themes-sync --theme=sage-amour-scroll --no-interaction
node resources/invitations/themes/elegant/sage-amour-scroll/typecheck.mjs
node --test tests/sage-amour-renderer.test.mjs
php artisan test --compact tests/Feature/SageAmourIntegrationTest.php
```

Build memakai toolchain privat React/TypeScript/Tailwind yang sudah terpasang pada proyek. Tidak menambah dependensi. Checkout bersih masih memerlukan provisioning toolchain; saat hosting, Laravel melayani bundle di `public/assets/renderers/sage-amour-scroll` tanpa server Node atau folder digitalrimba. Musik/video demo dapat dibuat ulang dengan `node scripts/build-demo-media.mjs` dari folder master; perbarui manifest aset setelah perubahan.

Katalog/admin memakai ilustrasi Warisan dengan pasangan fiktif, rekening/alamat bertanda DEMO dan RSVP simulasi. Preview editor memakai data pelanggan saja. Respons publik baru dinyatakan tersimpan setelah server mengonfirmasi.

Dokumentasi: [desain](./docs/sage-amour-scroll.md), [aset dan prompt](./docs/ASSET_MANIFEST.md), [integrasi Laravel](./docs/LARAVEL_INTEGRATION.md), [implementasi dan QA](./docs/IMPLEMENTATION_NOTES.md).

## Pembaruan navigasi, 5 November 2026

Undangan dibaca dengan scroll vertikal dan animasi entrance, tanpa tombol pembuka wajib. Galeri menggunakan swipe kiri/kanan, drag mouse serta lightbox bersama. Preview katalog/admin menampilkan kemampuan Warisan yang didukung master; RSVP demo tidak disimpan. Hak paket/data pelanggan tetap berasal dari Laravel. Perilaku ini menggantikan keterangan slideshow/pembuka wajib sebelumnya. Rincian validasi terbaru dicatat di README root.

## Pembuka dan footer Elegan, 9 November 2026

Pembuka Laravel memakai potret dengan bingkai stationery dan eucalyptus lokal asli. Foto/palet/font pelanggan, fallback tanpa foto, readiness, cover asli dan audio tetap terhubung. Transisi 240 ms mendukung Reduced Motion serta fokus langsung. Penutup kini diikuti bar branding penuh seperti Twilight Castle melalui `_shared/components/ElegantBrandFooter.tsx` dan CSS bersama. Logo asli lokal memakai mask currentColor, mengikuti kontras `--on-accent`; footer berada dalam alur dokumen setelah teks pelanggan. Tidak ada perubahan isian, paket atau aset dekorasi asli. Validasi bersama kategori: 379 tes JS, 21 tes PHP / 604 assertions, Pint, TypeScript, dua build dan HTTP lulus; komposisi visual browser belum terverifikasi. Rincian ada pada README root.
