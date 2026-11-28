# Panduan pelanggan dari katalog sampai undangan dibagikan

Masukan penguji: belum jelas cara memesan dan mengikuti alur Rimba. Pemilik menegaskan fokus dimulai dari katalog lalu pengisian, penerbitan, dan pembagian undangan.

Perbaikan memakai identitas visual yang sudah ada. Beranda memiliki tindakan mulai yang jelas; kartu katalog membedakan melihat contoh dari memilih desain. Pilihan desain diteruskan ke bagian paket yang sudah ada. Panduan dapat ditemukan dari navigasi publik dan ruang pelanggan, serta menjelaskan hasil setiap tahap dengan tautan ke tindakan sebenarnya. Konten panduan yang telah diedit admin tetap dipertahankan.

Dashboard dan editor menyediakan panduan ringkas yang dapat dibuka sesuai kebutuhan. Langkah berikutnya mengikuti data utama dan status publikasi yang sebenarnya. Panduan menjelaskan perbedaan menyimpan, melihat pratinjau, menerbitkan, serta membagikan tautan umum/personal; tautan mengarah ke bagian editor yang tersedia pada template. Fitur tambahan tetap mengikuti hak paket. Pelanggan berpengalaman dapat langsung memakai editor tanpa melewati tur atau dialog wajib.

Alur login, privasi registrasi, verifikasi email, pembayaran, otorisasi, batas paket dan masa aktif dipertahankan. Deskripsi pembayaran mengikuti konfigurasi aktif dan tidak menjanjikan waktu persetujuan. Pengujian mencakup katalog → paket → login/verifikasi, panduan draf/terbit, tautan bagian editor, kondisi pembayaran aktif/nonaktif, bahasa, keyboard dan layar ponsel/desktop. Perbaikan harus diuji kembali oleh pengguna yang sebelumnya bingung; tes otomatis tidak membuktikan pemahaman pengguna nyata.

## Hasil implementasi, 26 November 2026

- Beranda mempunyai tombol Mulai buat undangan. Katalog membedakan Pilih desain dari melihat contoh di tab baru; desain terpilih diteruskan ke bagian paket.
- Cara memesan tersedia di navigasi publik; Panduan tersedia di dashboard/editor. Panduan menjelaskan cara memesan, menyimpan, memeriksa hasil, menerbitkan dan membagikan tautan umum/personal. Teks yang telah diatur admin tetap digunakan. Pelanggan yang sudah masuk mempunyai jalan kembali ke dashboard.
- Dashboard/editor menyediakan panduan empat langkah yang dapat dibuka dan ditutup tanpa tur wajib. Tindakan berikutnya mengikuti kelengkapan data dan status terbit; tautan bagian diuji pada template biasa dan master dengan susunan bagian berbeda.
- Efek huruf pemasaran dimatikan pada katalog, panduan, checkout dan ruang pelanggan agar label langsung terbaca. Animasi template undangan tidak diubah. Kesalahan kompilasi Blade pada panel berbagi diperbaiki agar editor undangan terbit dapat dibuka, termasuk daftar tamu personal.

## Bukti verifikasi

- 93 tes regresi lulus, 1.275 assertion; dua tes lingkup efek teks lulus, 35 assertion. Tes fitur panduan juga dijalankan kembali setelah build: 12 lulus, 112 assertion. Tidak ada penghapusan atau pelewatan tes.
- Tes ulasan yang masih memakai data beranda lama disesuaikan ke data CustomerReview berstatus approved. Ulasan pending tetap tidak ditampilkan; kasus record tanpa rating tetap diuji tersendiri pada komponen, tanpa melonggarkan aturan database atau moderasi.
- 21 tampilan hasil render diperiksa pada lebar 375, 768 dan 1440 piksel. Enam perpindahan bagian melalui panduan, penutupan lewat keyboard pada dua ukuran, serta tiga pemeriksaan tambahan lebar 320 piksel berhasil. Browser memakai fixture dari render aplikasi dengan aset/skrip aktual, bukan sesi pelanggan nyata.
- Pemeriksaan media cetak memastikan tiga jawaban bantuan tetap ikut tampil meskipun bagian pertanyaannya sedang tertutup; fitur Cetak / Simpan PDF tetap tersedia.
- Build produksi, Pint dan pemeriksaan diff lulus. Suite seluruh proyek tidak diulang; hasil ini khusus lingkup perubahan dan regresi terkait.
- Artefak berada di `storage/framework/testing/customer-guidance/`, `customer-guidance-verified.log`, `customer-guidance-text-motion.log` dan `customer-guidance-build-final.log`. Rekaman sebelum perubahan dipertahankan untuk pembandingan.

## Pengujian ulang bersama pelanggan

Minta penguji yang sebelumnya mengalami kebingungan menyelesaikan tugas berikut tanpa diberi tahu nama tombol yang harus ditekan:

1. Mulai dari katalog dan pilih desain serta paket yang diinginkan.
2. Gunakan akun uji yang sudah memiliki akses pengeditan; ubah tanggal/lokasi, simpan, lalu periksa hasil undangannya.
3. Terbitkan dan dapatkan tautan yang dapat dibuka tamu. Coba tautan umum serta satu tautan dengan nama tamu.

Catat titik berhenti, tindakan pertama yang dipilih, dan apakah penguji memahami bedanya menyimpan, pratinjau, menerbitkan, serta membagikan. Bandingkan dengan masukan awal; jangan menyimpulkan peningkatan pemahaman hanya dari tes otomatis yang lulus.
