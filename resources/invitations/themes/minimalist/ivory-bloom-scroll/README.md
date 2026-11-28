# Ivory Bloom 1.0.0

Master `ivory-bloom-scroll` menggunakan **scroll vertikal kontinu**, mengikuti gambar pengguna `contoh template master desain minimalis 2.jpg`. Panduan teknis adalah `RIMBA_PROMPT_CODEX_MASTER_TEMPLATE_DARI_WARM_NARRATIVE.md`; instruksi scroll pengguna menggantikan ketentuan slideshow horizontal dalam panduan tersebut. Modern Editorial, Minimalis Burgundy dan master lain tetap tersedia.

Preview lokal: **http://127.0.0.1:8000/preview/ivory-bloom-scroll?to=Nama+Tamu**. Master juga tersedia di katalog, admin dan pemilih template pelanggan. Pada saat integrasi, kartu berada di halaman kedua mengikuti urutan admin.

## Jalankan dari root Laravel

```powershell
node resources/js/build/build-renderers.mjs ivory-bloom-scroll
php artisan rimba:themes-sync --theme=ivory-bloom-scroll --no-interaction
.\Start-Rimba.ps1
```

Pemeriksaan dan media contoh:

```powershell
npm --prefix resources/invitations/themes/minimalist/ivory-bloom-scroll run typecheck
npm --prefix resources/invitations/themes/minimalist/ivory-bloom-scroll run test
npm --prefix resources/invitations/themes/minimalist/ivory-bloom-scroll run build
npm --prefix resources/invitations/themes/minimalist/ivory-bloom-scroll run build:demo-media
php artisan test --compact tests/Feature/IvoryBloomIntegrationTest.php
```

Builder dan typecheck memakai toolchain yang sudah terpasang dalam cache privat Rimba (`storage/app/private/theme-previews/npm-compatible-4dad614/.../warm-narrative/node_modules`). Tidak ada instalasi dependensi baru. Checkout bersih memerlukan provisioning toolchain sebelum build. Script lint frontend tersendiri belum tersedia; PHP diperiksa dengan Laravel Pint.

Hasil build berada di `public/assets/renderers/ivory-bloom-scroll`. Saat hosting, Laravel menyajikannya tanpa Node server atau folder `digitalrimba`. Tetap simpan source di `resources/invitations` untuk pemeliharaan. URL `/renderers/ivory-bloom-scroll` adalah iframe internal yang menunggu handshake, bukan link preview mandiri.

## Pengalaman dan pengeditan

Cover, salam/profil pasangan, acara/countdown, resepsi, agenda/keluarga, lokasi/peta, cerita, galeri penuh, busana, hadiah, video, RSVP dan penutup berada dalam satu alur baca. Menu membuka jangkar bagian, tanpa mengambil alih wheel/swipe atau tombol panah form. CTA Buka Undangan menggulir ke salam dan boleh memulai musik dalam gesture yang sama. Menu menyediakan bahasa ID/EN; katalog menyediakan percobaan warna/font Warisan.

Editor Laravel yang sama mengatur nama, potret, orang tua/Instagram, salam/penutup, tanggal/acara, media, cerita, swatch busana, rekening, alamat kado, rundown dan keluarga menurut hak paket. Isi draft diperbarui tanpa mengganti instance seluruh halaman; form dan posisi baca tidak sengaja di-reset oleh setiap edit. Semua foto terotorisasi ditampilkan dalam galeri, bukan dibatasi lima foto. Tiga foto pada cerita hanya cuplikan editorial; galeri penuh tetap terpisah.

Preview katalog/admin memakai contoh fitur Warisan lengkap. RSVP katalog adalah simulasi di memori, tanpa penyimpanan atau request respons pelanggan. Preview editor tidak menerima respons; undangan terbit memakai acknowledgement Laravel sebelum menampilkan sukses. Data/foto contoh tidak di-merge ke undangan pelanggan.

## Berkas utama

- `template.manifest.json`, `invitation.schema.json`, `invitation.config.json`, `assets.manifest.json`.
- `src/components/ScrollExperience.tsx`: wadah scroll, jangkar, progres baca, reveal dan reduced motion.
- `src/components/Navigation.tsx`: menu dialog, fokus, bahasa dan percobaan tampilan katalog.
- `src/components/RenderSection.tsx`, `sections/`: komposisi konten, cover, media, galeri, RSVP dan penutup.
- `src/components/Ornaments.tsx`: monogram, bunga garis, flourish dan ilustrasi arsitektur dekoratif.
- `src/lib/`: kontrak v1, validator, bahasa dan pemilihan konten terotorisasi.
- `scripts/build-demo-media.mjs`: generator audio sintetis dan montage foto orisinal lokal.

Untuk master berikutnya, gunakan ID baru, registry/path baru, manifest/schema serta asetnya sendiri. Pertahankan bridge, snapshot pesanan, validasi dan editor platform. Implementasi scroll ini dapat dipakai sebagai referensi reader; jangan menimpa ID/versi master yang sudah dipakai pelanggan. Lihat docs untuk pemetaan dan batas QA.

## Pembaruan navigasi, 5 November 2026

Undangan dibaca dengan scroll vertikal dan animasi entrance, tanpa tombol pembuka wajib. Galeri menggunakan swipe kiri/kanan, drag mouse serta lightbox bersama. Preview katalog/admin menampilkan kemampuan Warisan yang didukung master; RSVP demo tidak disimpan. Hak paket/data pelanggan tetap berasal dari Laravel. Perilaku ini menggantikan keterangan slideshow/pembuka wajib sebelumnya. Rincian validasi terbaru dicatat di README root.
