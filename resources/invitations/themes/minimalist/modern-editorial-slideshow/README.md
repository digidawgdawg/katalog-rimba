# Modern Editorial 1.0.0

Master Rimba `modern-editorial-slideshow`, schema v1. Visual mengikuti gambar pengguna: amplop burgundy bersiegel, kartu ivory, bunga garis, foto cetak dan tipografi serif. Warm Narrative hanya menjadi acuan audit struktur/data. Tidak ada aset, musik atau implementasi Insang Kencana yang dipakai sebagai referensi.

Satu master ini dipakai bersama oleh katalog, preview admin, editor pelanggan dan undangan terbit. Konten setiap pelanggan tetap berada di database/media Laravel. Folder `kenangan` adalah klasifikasi sumber, bukan pembatas paket.

## Jalankan dari root Laravel

```powershell
node resources/js/build/build-renderers.mjs modern-editorial-slideshow
php artisan rimba:themes-sync --theme=modern-editorial-slideshow --no-interaction
.\Start-Rimba.ps1
```

Preview: `http://127.0.0.1:8000/preview/modern-editorial-slideshow?to=Nama+Tamu`.

Admin: `/admin/themes`. Pelanggan: pilih Modern Editorial pada dashboard lalu gunakan editor yang sudah ada. Undangan terbit: `/u/{slug}?to=Nama+Tamu`.

`/renderers/modern-editorial-slideshow` adalah iframe internal yang menunggu handshake Laravel, bukan URL preview mandiri. Tidak perlu menjalankan server Next atau menyalin folder per pelanggan.

## Pemeriksaan

```powershell
npm --prefix resources/invitations/themes/minimalist/modern-editorial-slideshow run typecheck
npm --prefix resources/invitations/themes/minimalist/modern-editorial-slideshow run test
npm --prefix resources/invitations/themes/minimalist/modern-editorial-slideshow run build
php artisan test --compact tests/Feature/ModernEditorialIntegrationTest.php
```

Build dan typecheck memakai toolchain yang sudah terpasang di runtime privat Warm Narrative (`storage/app/private/theme-previews/npm-compatible-4dad614/.../warm-narrative/node_modules`), mengikuti builder aplikasi. Tidak ditambahkan dependensi baru. Pada checkout baru, toolchain tersebut perlu disiapkan sebelum membangun ulang; tidak ada instalasi otomatis tersembunyi. Script lint frontend belum tersedia di proyek. PHP diperiksa dengan Laravel Pint.

Hasil produksi berada di `public/assets/renderers/modern-editorial-slideshow/`. Saat hosting, Laravel menyajikan JS/CSS/gambar ini tanpa Node server, tanpa folder `digitalrimba`, dan tanpa CDN tema lama. Simpan master di `resources/invitations` untuk pemeliharaan/build berikutnya.

## Struktur

- `template.manifest.json`: ID, versi, fitur dan slide yang dikenal registry aplikasi.
- `invitation.schema.json`: kontrak presentasi, pemetaan isian editor dan guard paket server.
- `invitation.config.json`: contoh deterministik, hanya untuk mode katalog.
- `src/components/MasterInvitation.tsx`: komposisi desktop/mobile, bahasa, musik dan shared slideshow.
- `src/components/sections/`: cover, acara, galeri/lightbox dan RSVP.
- `src/components/RenderSection.tsx`: pemetaan konten slide lainnya.
- `src/lib/`: tipe, validator boundary, URL, kalender, countdown, bahasa dan CSS variables.
- `public/images/`: tiga gambar lokal orisinal.
- `docs/`: desain, aset, integrasi dan keterbatasan.

Untuk tema berikutnya, buat ID/versi, visual dan asetnya sendiri; daftarkan path di `WorkspaceThemeCatalog`, `BundledInvitationRenderer` dan `build-renderers.mjs`; petakan kontrak datanya, buat `CoverSection` untuk thumbnail dan tambahkan tes integrasi. Gunakan engine/bridge bersama. Jangan mengganti ID master yang sudah digunakan pelanggan atau menyalin data demo ke data pelanggan.

## Pembaruan navigasi, 5 November 2026

Undangan dibaca dengan scroll vertikal dan animasi entrance, tanpa tombol pembuka wajib. Galeri menggunakan swipe kiri/kanan, drag mouse serta lightbox bersama. Preview katalog/admin menampilkan kemampuan Warisan yang didukung master; RSVP demo tidak disimpan. Hak paket/data pelanggan tetap berasal dari Laravel. Perilaku ini menggantikan keterangan slideshow/pembuka wajib sebelumnya. Rincian validasi terbaru dicatat di README root.
