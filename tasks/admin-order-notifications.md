# Notifikasi pesanan admin

Implementasi polling 5 detik sesuai persetujuan pengguna, tanpa layanan eksternal atau proses queue tambahan.

- Simpan notifikasi per admin terverifikasi untuk pesanan baru, status menunggu pemeriksaan bukti transfer, dan pembayaran berhasil. Labeli transaksi simulasi.
- Notifikasi dan perubahan pesanan berada pada transaksi database yang sama; rollback dan callback pembayaran berulang tidak menghasilkan notifikasi palsu/duplikat.
- Lonceng dan riwayat menggunakan guard admin. Membuka notifikasi melalui POST bertoken CSRF menandainya dibaca, lalu menuju pesanan terkait. Riwayat dipaginasi.
- Feed JSON privat tidak memperpanjang sesi admin yang sedang idle. Polling tunggal berjalan saat tab terlihat, dengan timeout, backoff dan penghentian pada sesi kedaluwarsa.
- Perbarui ringkasan dan daftar pesanan melalui fragmen yang memakai query serta view yang sama. Pertahankan filter, halaman, fokus dan formulir yang sedang diisi/dibuka.
- Uji otorisasi, rollback, idempotensi, status pembayaran, isolasi status baca antar-admin, filter/paginasi dan lifecycle polling. Terapkan migrasi tabel notifikasi secara aditif, tanpa mereset data.

Selesai: migrasi lokal batch 12; 115 tes PHP terfokus dan 23 tes JavaScript lulus; build Vite dan Pint lulus. Review independen menutup risiko penulisan sesi/flash, benturan limiter dan hilangnya handler formulir dinamis. Verifikasi visual browser otomatis belum berhasil di sandbox Windows. Suite sistem penuh dan sisa 18 kasus di luar fitur dicatat pada README dan log, tanpa mengubah implementasi template/WordPress pada tugas ini.
