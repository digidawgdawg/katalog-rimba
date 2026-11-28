# Minimalis Burgundy 1.0.0

Master undangan `minimalis-burgundy`, kategori Minimalis, schema presentasi Rimba v1. Ini adalah source React/TypeScript baru, bukan perubahan pada bundle Noir Vow atau penggantian nama Modern Editorial. Referensi teknis: arsip `public/assets/renderers/noir-vow.zip` dan integrasi renderer Rimba yang tersedia. Referensi visual: gambar pengguna `contoh template master desain minimalis.jpg`.

## Preview Warisan

Buka **http://127.0.0.1:8000/preview/minimalis-burgundy?to=Nama+Tamu**. Preview juga tersedia melalui katalog dan halaman desain admin.

Katalog menampilkan contoh lengkap: amplop, hero, profil pasangan, countdown, akad/resepsi terpisah, seluruh galeri, cerita, busana dan swatch, rekening contoh, alamat kado contoh, RSVP simulasi, film lokal, musik, keluarga/rundown, penutup dan bagikan tautan. Panel **Coba warna & font** hanya muncul di katalog. Data preview bersifat ilustratif; jangan melakukan transfer atau pengiriman hadiah menggunakan data contoh.

RSVP katalog berjalan dalam memori browser dengan feedback **simulasi**, tanpa request penyimpanan. Preview editor tidak menerima respons. Pada undangan terbit, respons benar-benar disimpan melalui Laravel dan status berhasil menunggu konfirmasi server.

## Menjalankan dan membangun ulang

Dari root Laravel:

```powershell
node resources/js/build/build-renderers.mjs minimalis-burgundy
php artisan rimba:themes-sync --theme=minimalis-burgundy --no-interaction
.\Start-Rimba.ps1
```

Pemeriksaan source:

```powershell
npm --prefix resources/invitations/themes/minimalist/minimalis-burgundy run typecheck
npm --prefix resources/invitations/themes/minimalist/minimalis-burgundy run test
npm --prefix resources/invitations/themes/minimalist/minimalis-burgundy run build
php artisan test --compact tests/Feature/MinimalisBurgundyIntegrationTest.php
```

Media demo dapat dibangun ulang dengan `npm --prefix resources/invitations/themes/minimalist/minimalis-burgundy run build:demo-media`. Proses tersebut menghasilkan komposisi sintetis WAV dan film foto VP8/WebM dari gambar ilustratif lokal; tidak mengunduh rekaman lagu atau video pihak lain.

Builder/typecheck memakai toolchain yang sudah terpasang dalam runtime privat Rimba (`storage/app/private/theme-previews/npm-compatible-4dad614/.../warm-narrative/node_modules`). Tidak ada paket baru yang diinstal. Checkout bersih memerlukan toolchain tersebut sebelum build; script lint frontend khusus belum tersedia. Laravel Pint digunakan untuk PHP.

Saat hosting, hasil `public/assets/renderers/minimalis-burgundy` dilayani Laravel tanpa server Next/port tambahan, tanpa folder `digitalrimba`, dan tanpa CDN tema lama. Source tetap di `resources/invitations` untuk pemeliharaan. `/renderers/minimalis-burgundy` merupakan iframe internal yang menunggu handshake, bukan link demo mandiri.

## Source utama

- `template.manifest.json`, `invitation.schema.json`, `invitation.config.json`, `assets.manifest.json`.
- `src/components/MasterInvitation.tsx`: layout desktop/mobile, preview tampilan, bahasa dan shared slideshow.
- `src/components/Stationery.tsx`: amplop/segel, bingkai emboss dan bunga sudut.
- `src/components/sections/`: cover, countdown, gallery/lightbox, dress code, gift/shipping, RSVP, video, closing/share.
- `src/components/RenderSection.tsx`: hero, salam, profil, acara, cerita dan keluarga/rundown.
- `src/components/MusicPlayer.tsx`: audio setelah gesture, jeda untuk video dan tab tidak aktif.
- `src/lib/`: tipe, i18n, guard fitur, validator payload dan CSS tokens.
- `scripts/build-demo-media.mjs`: sumber media demonstrasi orisinal yang dapat direproduksi.

## Pengeditan pelanggan

Gunakan satu editor Laravel yang sudah ada. Warna busana adalah konten Dresscode untuk Kisah/Warisan; warna **tema** dan font mengikuti `custom_style` pada snapshot. Alamat penerima kado hanya ditawarkan pada Warisan melalui guard yang sama. Alamat yang diterbitkan akan terlihat oleh tamu; field ini bersifat opsional.

Nama folder `kenangan` hanya klasifikasi source. Seluruh paket dapat memilih tema; hak fitur berasal dari snapshot pesanan. Harga, pembayaran, masa aktif, satu undangan per akun dan larangan upgrade tidak diubah.

Dokumen lanjutan: [integrasi Laravel](./docs/INTEGRATION_LARAVEL.md), [inventaris aset](./docs/ASSET_INVENTORY.md), [hasil QA dan batasnya](./docs/QA_REPORT.md).

## Pembaruan navigasi, 5 November 2026

Undangan dibaca dengan scroll vertikal dan animasi entrance, tanpa tombol pembuka wajib. Galeri menggunakan swipe kiri/kanan, drag mouse serta lightbox bersama. Preview katalog/admin menampilkan kemampuan Warisan yang didukung master; RSVP demo tidak disimpan. Hak paket/data pelanggan tetap berasal dari Laravel. Perilaku ini menggantikan keterangan slideshow/pembuka wajib sebelumnya. Rincian validasi terbaru dicatat di README root.

## Navbar dihapus, 9 November 2026

Navbar internal berlogo Rimba dan bar demo dihilangkan agar undangan memakai tinggi layar penuh. Musik dan jeda video memakai tombol kecil di kanan bawah dengan safe area; panel tampilan preview berada di kiri bawah dan membuka ke atas. Bahasa undangan publik mengikuti konfigurasi pelanggan; pilihan bahasa untuk pengujian tetap tersedia di panel preview katalog. CSS navbar dan spacer musik kosong dihapus, sedangkan ruang bawah konten disediakan bagi kontrol media. Sebanyak 48 tes JavaScript terkait dan build renderer lulus; preview/CSS lokal merespons HTTP 200. Navigasi kembali ke katalog milik website utama tetap tersedia di luar renderer.

## Video latar dan footer, 9 November 2026

Video pengguna `Wedding _ Free Stock Footage - No Copyright videos.mp4` disalin tanpa perubahan ke `public/video/couple-film.mp4` (871.828 byte; SHA-256 `817b36619cdafe75b78c5c115598c0035d2677776317f4e34405179bf0788ef2`). Latar bawaan katalog memakai file ini; undangan publik/editor memprioritaskan video pelanggan, kemudian video bawaan apabila paket mengizinkan video. Pemutaran tetap muted, loop, playsInline, mengikuti pembuka, tab aktif, Reduced Motion, penghemat data dan tombol jeda. `demoVideo` untuk section film tetap terpisah; tidak ada perubahan struktur konfigurasi/ZIP master atau unggahan pelanggan.

Footer penutup mengikuti Noir Vow: panel putih dengan teks Dibuat oleh/Created by, logo Rimba hitam 48 px, jarak 16 px dan tinggi minimum 76 px. Aset logo asli disalin ke `public/icon.png`; URL produksi mengikuti base renderer, sehingga aset tetap berada di proyek saat hosting. Teks penutup/bagikan tetap terhubung ke data pelanggan; ruang bawah disediakan bagi kontrol musik. Kedua aset dicatat pada `assets.manifest.json`.

Validasi: 32 tes JS Burgundy/Noir, build renderer, parsing CSS/sintaks JS, kesamaan berkas sumber/hasil build serta HTTP preview/MP4/logo/CSS/JS lulus. Playback loop dan komposisi visual langsung di browser belum diverifikasi karena kendala inspector yang dicatat di README root.
