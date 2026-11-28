# Lentera Xi — master scroll Rimba

Versi 1.0.0, schema 1, ID `lentera-xi-scroll`, kategori Adat. Mengikuti referensi `contoh template master desain adat.jpg`: merah/ivory/emas, lampion, bunga plum, foto gerbang bulan, agenda dan RSVP. Instruksi terbaru **scroll vertikal** diprioritaskan atas default slideshow/nama lama dalam panduan Warm Narrative.

Preview lokal: http://127.0.0.1:8000/preview/lentera-xi-scroll?to=Nama+Tamu

Sudah terhubung ke katalog, admin, editor dan undangan publik. Untuk memakai: **Edit Undangan → Template Undangan → Lentera Xi → Terapkan Template**. Hak mengikuti snapshot pesanan; data pelanggan tidak diisi foto/nama/rekening demo.

## Perintah dari root katalog_rimba

```powershell
php artisan serve --host=127.0.0.1 --port=8000 --no-interaction
node resources/js/build/build-renderers.mjs lentera-xi-scroll
php artisan rimba:themes-sync --theme=lentera-xi-scroll --no-interaction
node resources/invitations/themes/adat/lentera-xi-scroll/typecheck.mjs
node --test tests/lentera-xi-renderer.test.mjs
php artisan test --compact tests/Feature/LenteraXiIntegrationTest.php
```

Build memakai compiler React/TypeScript/Tailwind existing dalam runtime privat Warm Narrative. Tidak menambah dependensi; checkout/CI bersih masih perlu provisioning toolchain tersebut. Saat hosting, Laravel melayani bundle lokal tanpa server Next.js, folder digitalrimba atau aplikasi/database kedua. Audio/video demo dapat dibuat ulang melalui script build:demo-media; digest manifest perlu diperbarui bila aset diubah.

Katalog/admin memakai preview ilustratif Warisan dengan RSVP simulasi. Preview editor tidak mengirim RSVP; respons undangan terbit baru dianggap tersimpan setelah server mengonfirmasi. Tombol WhatsApp membuka pesan untuk dilanjutkan pengguna, bukan mengirim otomatis.

Panduan: [desain dan data](./docs/lentera-xi-scroll.md), [aset/prompt](./docs/ASSET_MANIFEST.md), [integrasi Laravel](./docs/LARAVEL_INTEGRATION.md), [QA dan batasan](./docs/IMPLEMENTATION_NOTES.md).

## Pembaruan navigasi, 5 November 2026

Undangan dibaca dengan scroll vertikal dan animasi entrance, tanpa tombol pembuka wajib. Galeri menggunakan swipe kiri/kanan, drag mouse serta lightbox bersama. Preview katalog/admin menampilkan kemampuan Warisan yang didukung master; RSVP demo tidak disimpan. Hak paket/data pelanggan tetap berasal dari Laravel. Perilaku ini menggantikan keterangan slideshow/pembuka wajib sebelumnya. Rincian validasi terbaru dicatat di README root.
