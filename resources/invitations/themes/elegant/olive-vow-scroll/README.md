# Olive Vow — master scroll Rimba

Versi 1.0.0, schema 1, ID `olive-vow-scroll`. Dibuat 5 November 2026 mengikuti gambar elegan pengguna dan panduan teknis Warm Narrative. Permintaan **scroll vertikal** menggantikan slideshow horizontal dalam default panduan.

Preview lokal: http://127.0.0.1:8000/preview/olive-vow-scroll?to=Nama+Tamu

Master ini dipakai bersama oleh katalog, dashboard admin, editor pelanggan, dan undangan publik. Tidak membutuhkan folder digitalrimba, aplikasi Laravel tambahan, database baru, atau server Next.js saat hosting.

## Menjalankan dan membangun

Dari root `katalog_rimba`:

```powershell
php artisan serve --host=127.0.0.1 --port=8000 --no-interaction
node resources/js/build/build-renderers.mjs olive-vow-scroll
php artisan rimba:themes-sync --theme=olive-vow-scroll --no-interaction
node resources/invitations/themes/elegant/olive-vow-scroll/typecheck.mjs
node --test tests/olive-vow-renderer.test.mjs
php artisan test --compact tests/Feature/OliveVowIntegrationTest.php
```

Build memakai toolchain React 19/TypeScript/Tailwind 4 yang sudah terpasang di runtime privat Warm Narrative. Tidak menambah dependensi. Checkout bersih masih memerlukan penyediaan toolchain tersebut; bundle hasil build dilayani langsung Laravel. `package.json` menyediakan alias build, typecheck, test dan build:demo-media.

Preview katalog/admin memakai konfigurasi ilustratif Warisan: foto pasangan fiktif, rekening/alamat bertanda DEMO, musik sintetis orisinal dan video foto. RSVP demo tidak dikirim ke server. Preview editor memakai data pelanggan saja; RSVP aktif pada undangan yang sudah terbit.

Pelanggan memilih Olive Vow melalui **Edit Undangan → Template Undangan → Terapkan Template**. Data lama dipertahankan; hak fitur mengikuti snapshot pesanan. Admin mengelolanya di **Desain Undangan**. Sinkronisasi terpilih tidak memulihkan desain lama yang dihapus admin.

Panduan: [desain dan konfigurasi](./docs/olive-vow-scroll.md), [aset](./docs/ASSET_MANIFEST.md), [integrasi](./docs/LARAVEL_INTEGRATION.md), [hasil QA dan batasan](./docs/IMPLEMENTATION_NOTES.md).

## Pembaruan navigasi, 5 November 2026

Undangan dibaca dengan scroll vertikal dan animasi entrance, tanpa tombol pembuka wajib. Galeri menggunakan swipe kiri/kanan, drag mouse serta lightbox bersama. Preview katalog/admin menampilkan kemampuan Warisan yang didukung master; RSVP demo tidak disimpan. Hak paket/data pelanggan tetap berasal dari Laravel. Perilaku ini menggantikan keterangan slideshow/pembuka wajib sebelumnya. Rincian validasi terbaru dicatat di README root.

## Pembuka dan footer Elegan, 9 November 2026

Pembuka Laravel memakai potret dalam bingkai lengkung dan daun zaitun lokal asli. Foto/palet/font pelanggan, fallback tanpa foto, readiness, cover asli dan audio tetap terhubung. Transisi 240 ms mendukung Reduced Motion serta fokus langsung. Penutup kini diikuti bar branding penuh seperti Twilight Castle melalui `_shared/components/ElegantBrandFooter.tsx` dan CSS bersama. Logo asli lokal memakai mask currentColor, mengikuti kontras `--on-accent`; footer berada dalam alur dokumen setelah teks pelanggan. Tidak ada perubahan isian, paket atau aset dekorasi asli. Validasi bersama kategori: 379 tes JS, 21 tes PHP / 604 assertions, Pint, TypeScript, dua build dan HTTP lulus; komposisi visual browser belum terverifikasi. Rincian ada pada README root.
