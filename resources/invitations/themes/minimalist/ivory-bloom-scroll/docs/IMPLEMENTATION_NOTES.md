# Implementasi dan QA

Tanggal 5 November 2026. Panduan Warm Narrative dipakai untuk struktur data, kualitas, mode preview dan integrasi; permintaan pengguna **scroll** diprioritaskan atas slideshow horizontal pada default dokumen. Nama/ID baru dipilih agar tidak menimpa Modern Editorial atau Minimalis Burgundy. Referensi gambar kedua dibuka dan diperiksa langsung.

Warm Narrative tersedia sebagai source lengkap dalam resources. Pola scroll container, halaman renderer dan dependensinya diperiksa; audit source dalam percakapan yang sama menjadi acuan tambahan. Tidak memakai Insang Kencana sebagai referensi. Tidak mengambil aset sakura, scene atau rekaman musik Warm secara harfiah. Bridge, helper presentasi dan layanan server platform digunakan ulang.

Implementasi memakai Laravel 13.39.0/PHP 8.4 dan toolchain React 19 yang sudah terpasang. Tidak menambah dependensi aplikasi. Build menggunakan compiler runtime privat existing; checkout bersih masih perlu provisioning toolchain. Saat hosting, bundle lokal dilayani Laravel tanpa server Node atau folder monorepo lama.

## Hasil pengujian

- **390 tes PHP / 3781 assertions lulus**, termasuk 12 kasus master baru untuk katalog/admin, tiga kombinasi paket, preview–simpan–publikasi, RSVP, isolasi pemilik, gallery 15/25/35, data legacy, validasi input swatch dan swatch tanpa deskripsi.
- **155 tes JavaScript lulus**, termasuk 12 tes Ivory Bloom: page scroll penuh, ID/order/rights, jangkar, progres, reveal bagian panjang dan reduced motion, teks/media aman ID/EN, galeri 35 item/lightbox, simulasi vs RSVP publik, error response, validator dan audio lifecycle.
- Typecheck 20 file TS/TSX master beserta import shared: 0 error.
- Build produksi dan cover statis berhasil. Laravel Pint lulus.
- Preview katalog nyata terdaftar melalui sync terpilih; kartu ditemukan di katalog halaman kedua pada verifikasi lokal.

Root/frame reader tidak menggunakan wheel hijacking, swipe deck atau global keyboard Arrow/PageDown/Home handlers. Form/galeri menyimpan state selama pergantian data yang tidak mengubah identitas komponen. Render konten dimemo agar update progres tidak merender ulang seluruh galeri. Reveal threshold nol menghindari galeri panjang tertahan pada opacity nol; tanpa observer/reduced motion, seluruh isi tetap terlihat.

## Batas verifikasi

Chrome headless dengan profil terisolasi dan sandbox normal gagal menjalankan GPU process (0xC0000022), lalu berhenti dengan `GPU process isn't usable`. DevTools MCP tidak tersedia. Tidak mematikan sandbox atau membuat screenshot palsu. Pengujian viewport/perangkat nyata, keyboard mobile dan playback media masih perlu dilakukan pada browser yang dapat berjalan. Tes komponen/SSR dan pemeriksaan HTTP tidak disebut sebagai pengganti pengujian visual tersebut.

CSS menyediakan header sticky, safe area, tinggi dinamis, panel desktop 460 px, layout mobile penuh dan menu yang dapat digulir. Klaim ini menjelaskan source, bukan bukti screenshot 320/390/768/1440 px. Script lint frontend khusus tidak tersedia; pemeriksaan tipe/build/tes/Pint digunakan.

## Keputusan yang perlu dipertahankan

- Preview Warisan boleh menunjukkan fitur contoh lengkap; akses undangan nyata selalu dari snapshot pesanan.
- Tidak mengganti media kosong dengan foto demo; foto vas/kertas hanya dekorasi master, bukan identitas pelanggan.
- Ilustrasi venue adalah motif arsitektur, bukan foto tempat pelanggan.
- Galeri penuh terpisah dari tiga gambar cuplikan cerita; jangan menambahkan limit lima foto.
- RSVP katalog diberi label simulasi dan tidak menyimpan respons pelanggan. Public RSVP hanya sukses setelah server mengonfirmasi.
- Harga, pembayaran, domain dan layanan otomatis berada pada platform, bukan diklaim dibuat oleh theme.

HTTP akhir: preview Ivory Bloom, renderer, CSS/JS, cover, dua font platform dan enam media baru merespons 200. Preview Warm Narrative, Minimalis Burgundy dan Noir Vow juga 200. URL lama Modern Editorial mengembalikan 404 pada data lokal; tidak dipulihkan secara otomatis, karena sinkronisasi hanya menambah master baru dan mempertahankan pilihan admin.
