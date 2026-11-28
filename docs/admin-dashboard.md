# Dashboard admin Rimba

Mode antarmuka: **Operate**, untuk mengelola pesanan, pelanggan, katalog dan konten website.

Acuan visual adalah komponen lokal `Rimba/components/watermelon/library-dashboard` dan komponen shadcn yang tersedia di `Rimba/components/ui`. Komposisi diterapkan ke aplikasi Laravel: sidebar putih berikon, topbar dengan pencarian, kartu ringkasan dengan permukaan netral, akses cepat dan daftar berbingkai tipis. Font Mazzard, logo dan aksen hijau tetap mengikuti Rimba. Tidak ada dependency baru atau perpindahan sistem akun.

Ringkasan menjawab **berapa pesanan dan undangan yang dikelola, serta pekerjaan mana yang perlu diperiksa**. Semua angka berasal dari `AdminOrderFeed`. Antrean pembayaran, ulasan dan verifikasi pelanggan membuka filter yang sesuai. Distribusi undangan menghitung jumlah terbit terhadap seluruh undangan dan tetap benar ketika totalnya nol. Tidak ada tren, pendapatan atau data produksi yang dikarang.

Pencarian di topbar memakai GET `/admin/orders?q=...`, sama dengan filter pesanan yang sudah ada. Nama, email dan nomor pesanan dapat dicari. Nilai tetap di-escape oleh Blade. Halaman admin dikecualikan dari animasi teks global agar data dan label langsung terbaca; notifikasi serta perlindungan perubahan formulir tetap berfungsi.

Di bawah 1024 px, menu dilipat dan dapat ditutup dengan Escape. Tabel memakai susunan responsif yang ada. Kolom ringkasan ditumpuk ketika ruang menyempit. Status nol dan keadaan tanpa pesanan tetap menampilkan angka serta tindakan yang sesuai.

Pengujian PHP memakai SQLite sementara dan tidak mengubah database pelanggan. Pemeriksaan browser memakai HTML hasil render Laravel dan aset lokal melalui server terisolasi. Laporan dan tangkapan layar tersedia di `storage/framework/testing/admin-library-refresh/`.
