# QA Minimalis Burgundy

Tanggal implementasi: 5 November 2026. Referensi visual pengguna dibuka dan ditinjau. Arsip `public/assets/renderers/noir-vow.zip` diperiksa melalui daftar entry dan metadata tanpa mengeksekusi JS atau mengekstrak path. Arsip tersebut memang berisi hasil kompilasi; source Noir Vow yang terpisah dalam repository dipakai untuk memahami kontrak renderer. Source baru disimpan pada ID baru dan tema lama tidak diganti.

## Arah desain dan batas taste-skill

Nama pasangan menjadi pusat kartu emboss yang keluar dari amplop; bunga calla wine dan lily-of-the-valley hanya berada pada sudut objek. Galeri berbentuk cetakan yang dapat dipilih, diperbesar dan digeser. Tipografi serif editorial, bidang ivory, tombol wine dan tap target minimal 44 px menjadi dasar. Referensi kolase diterjemahkan menjadi satu slide aktif, bukan tiga layar bersamaan.

Taste-skill dipakai dengan arah `name-as-monument`, mempertahankan palet/type sesuai brief. Scene city-at-night/contact marketing dari hasil draw tidak sesuai undangan dan tidak dipakai. Bingkai, emboss, garis serta bayangan digunakan untuk benda stationery yang secara eksplisit diminta pada referensi. Master ini memiliki opening, hero dan countdown terpisah, galeri carousel, swatch interaktif dan demo Warisan lengkap; bukan hanya recolor atau rename Noir Vow/Modern Editorial.

## Bukti fungsi

- PHP terfokus: 11 tes master, mencakup katalog/admin, tiga kombinasi hak paket pelanggan, preview–simpan–publikasi, RSVP, isolasi pemilik, gallery 15/25/35, penolakan shipping pada paket dasar, sanitasi data legacy dan pemulihan editor setelah input swatch salah.
- JavaScript master: 11 tes komponen/harness/SSR; simulasi RSVP tidak memanggil backend, public RSVP menunggu acknowledgement, submit ganda ditolak, galeri 35 item/swipe, swatch, guard preview warna/font, validasi config, media dan lifecycle audio.
- Shared slideshow: posisi video dan disabled flag diuji; perilaku default master lama tetap dipertahankan.
- Typecheck: 18 file TS/TSX master beserta import shared, 0 error.
- Build produksi renderer dan cover statis berhasil. Media WAV/VP8 asli diuji format dan frame melalui decoder native.
- HTTP lokal: preview, renderer, katalog halaman kedua, CSS/JS, thumbnail dan seluruh media baru diperiksa setelah build.
- Kontras token default (perhitungan warna, bukan pengukuran screenshot): teks utama/ivory 14.54:1; muted/ivory 4.87:1; teks tombol/wine 13.86:1.

Suite penuh lulus: 378 tes PHP / 3577 assertions dan 143 tes JavaScript. Laravel Pint lulus. Perintah npm untuk typecheck/build master juga berhasil. Regresi preview lama yang terungkap saat suite lengkap telah diperbaiki: identitas template kini dibaca dari registry, karena beberapa config lama belum memiliki `templateId` sebelum dinormalisasi adapter.

## Batas verifikasi yang belum selesai

Chrome headless dengan profil terisolasi dan sandbox normal gagal menjalankan GPU process (0xC0000022) dan berhenti sebelum DevTools dapat digunakan. Chrome DevTools MCP tidak tersedia. Tidak menonaktifkan sandbox dan tidak membuat screenshot palsu. Pengujian viewport nyata 360/390/412/430/768/1024 px, keyboard mobile dan playback video/audio pada perangkat nyata masih perlu dilakukan di browser yang dapat berjalan. Unit gesture/SSR tidak dianggap pengganti pemeriksaan visual tersebut.

CSS menyediakan layout mobile sampai 767 px, panel desktop 460 px, safe area, tinggi dinamis, area isi yang dapat digulir, navigasi tetap terjangkau, dan reduced motion. Ini adalah implementasi source, bukan klaim bahwa seluruh ukuran telah diperiksa dengan screenshot.

Belum ada script lint frontend khusus; tidak diinstal dependensi/linter tambahan. Pemeriksaan tipe, build, tes dan Laravel Pint digunakan. Build ulang masih memakai toolchain privat existing; bundle yang sudah dibangun dapat dilayani Laravel tanpa Node server. Infrastruktur reminder/WhatsApp/domain dan feed ucapan publik termoderasi tetap pekerjaan platform, bukan fitur yang dipalsukan oleh preview.
