# Tampilan status Rimba

Audit dan implementasi 23 November 2026. Identitas mengikuti website yang sudah ada: ivory, hijau Rimba, Playfair Display SC, Mazzard, dan wordmark Rimba asli.

## Aset

Empat ilustrasi dibuat dengan **built-in ImageGen**, bukan CLI. Prompt lengkap dan koreksi kartu loading disimpan di [prompts.json](prompts.json). Sumber PNG transparan ada di direktori ini; versi untuk website ada di `public/assets/states/`.

| File | Keadaan | Ukuran WebP |
| --- | --- | --- |
| `state-loading.webp` | Amplop terbuka: memuat halaman dan mengirim permintaan | 400 px, 19.3 KB |
| `state-payment.webp` | Amplop, lembar konfirmasi, pita, dan segel: status pembayaran | 520 px, 29.9 KB |
| `state-missing.webp` | Jalan kertas bercabang: 404 | 800 px, 71.8 KB |
| `state-server.webp` | Dua lengkung dengan sambungan terputus: 500 | 800 px, 64.2 KB |

Ilustrasi pembayaran sengaja netral. Jam, tanda jeda, dan centang merupakan SVG geometri dari kode agar dapat mengikuti status asli. Logo memakai mask aset wordmark resmi `rimba-loading-logo.webp`, berwarna hijau di permukaan ivory. Logo asli tidak diubah.

## Kontrak perilaku

- `components.layout` memuat `site-states.css`, `site-states.js`, dan `components.site-loading`. Preview undangan tetap memakai loader khusus undangan yang sudah ada.
- Pemuatan pertama selesai segera setelah DOM dan font kritis siap; font diberi batas 1.2 detik dan layar awal memiliki batas pengaman 8 detik. Tidak ada waktu tampil minimum atau progres persentase buatan.
- Navigasi dan submit asli menampilkan indikator kecil yang tidak mengunci halaman. Hash lokal, tautan eksternal, tab baru, unduhan eksplisit, dan event yang dibatalkan tidak memicunya. `data-no-loading` tersedia untuk kontrol khusus. Restore riwayat dan pembatalan navigasi editor membersihkan indikator.
- Setelah permintaan berjalan 12 detik, indikator menawarkan tombol tutup dan pengingat memeriksa pesanan sebelum mengulangi pembayaran. Menutup indikator tidak mengirim ulang permintaan atau membuka kunci tombol pembayaran.
- Form pembayaran tetap memakai `data-submit-once`; label dan spinner mengikuti submit, bukan klik yang belum lolos validasi. QRIS dan pemeriksaan status manual kini ikut memakai pengaman ini.
- Polling yang gagal tidak mengubah transaksi menjadi gagal/lunas. Koneksi terputus menghentikan visual jam dan mempertahankan pesan pemulihan. Centang dan redirect membutuhkan status `paid` beserta konfirmasi akses dari endpoint yang sudah ada.
- Dashboard menampilkan hasil pembayaran setelah redirect/flash yang sesuai dan **hanya jika pesanan milik pengguna benar-benar memenuhi `isPaid()`**. Pembayaran simulasi tetap diberi label simulasi.
- 404/500 merupakan halaman mandiri: tanpa layout aplikasi, session flash, pengaturan kontak dari database, atau bundel Vite. Kode status HTTP dan respons JSON tetap dipertahankan. Exception privat tidak dimasukkan ke tampilan produksi.
- Pemulihan 500 untuk GET menggunakan tautan muat ulang. Error setelah POST menawarkan GET ke dashboard, tanpa mengulang POST pembayaran. Halaman 500 ini menangani exception aplikasi Laravel; downtime web server/PHP memerlukan halaman cadangan di konfigurasi hosting.
- `prefers-reduced-motion` menampilkan keadaan statis yang tetap jelas. Gerak dihentikan saat dokumen tersembunyi atau ilustrasi berada di luar viewport. Animasi ilustrasi error dibatasi dua siklus; tombol dan tautan tetap berfungsi tanpa JavaScript.

## Verifikasi

Tes baru `WebsiteStatePagesTest` memeriksa 404/500 aktual, tidak adanya query pengaturan pada 404, keamanan detail error, respons JSON, pemulihan GET setelah POST, status pembayaran, dan larangan menampilkan sukses untuk pembayaran pending. Tes JavaScript mencakup pemuatan, event yang dibatalkan, restore halaman, koneksi terputus, dan settlement terverifikasi.

Fixture browser berasal dari respons integrasi dengan database sementara. `storage/check-website-states.mjs` memakai Edge Chromium terisolasi, viewport 320/390/1440, aset aplikasi saat ini, pengiriman formulir POST asli ke server fixture, mode reduced motion, dan pemuatan skrip kritis yang diperlambat. Posisi titik pada jalur diverifikasi dengan memajukan waktu animasi browser secara deterministik agar tidak bergantung pada waktu screenshot. Status submit disimpan oleh pengamat event sebelum navigasi, lalu diperiksa pada dokumen hasil; ini menghindari evaluasi CDP pada konteks lama yang sedang diganti. Tidak ada pembayaran nyata atau perubahan data pelanggan dalam QA. Screenshot dan hasil ada di `storage/screenshots/website-states/`. Seluruh 16 tes JavaScript, empat tes integrasi baru, build Vite, dan skenario interaksi browser ini lolos.

Pada pemeriksaan regresi pembayaran, 72 dari 73 tes PHP lolos. Satu kegagalan yang sudah ada adalah `PaymentPauseTest::test_checkout_goes_to_dashboard_and_unlocks_editor_without_faking_payment`: tes mengharapkan teks `Edit Undangan`, sementara dashboard sebelumnya sudah menampilkan `Lanjutkan pengisian`. Label tersebut tidak diubah dalam pekerjaan ini. Pint untuk file PHP yang dikerjakan lolos; audit seluruh working tree juga menemukan format lama di `app/Models/Order.php`, yang tidak disentuh.

Perintah terarah:

```powershell
php artisan test --compact tests/Feature/WebsiteStatePagesTest.php tests/Feature/ManualTransferPaymentTest.php tests/Feature/BankTransferPaymentTest.php tests/Feature/OrderPaymentTest.php tests/Feature/DemoPaymentTest.php tests/Feature/PaymentPauseTest.php
node --test tests/site-states.test.mjs tests/payment-status.test.mjs
npm run build
```
