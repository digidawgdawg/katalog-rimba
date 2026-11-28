# Antarmuka admin Rimba

Mode: **Operate**. Acuan visual yang dipilih pengguna adalah library lokal Rimba; implementasi merujuk `Rimba/components/watermelon/library-dashboard` dan komponen shadcn di proyek tersebut. Tidak ada dependency baru atau perpindahan framework. Sistem admin Laravel tetap menjadi sumber data dan tujuan semua aksi.

Yang diadaptasi: sidebar putih berikon garis, header pencarian, permukaan datar dengan border tipis, kartu statistik netral, akses cepat, dan daftar aktivitas. Warna hijau dan font lokal Rimba dipertahankan. Aksen digunakan untuk aksi serta status; tidak ada angka tren atau grafik pendapatan yang dikarang.

Pertanyaan utama ringkasan: **berapa pesanan dan undangan yang dikelola, dan pekerjaan mana yang perlu diperiksa?** Kartu memakai total asli; antrean membuka filter yang sesuai. Jumlah draf dan terbit berasal dari satu sumber yang sama dengan total undangan. Bar distribusi menghitung rasio terbit terhadap seluruh undangan, termasuk kondisi nol.

Navigasi dikelompokkan menjadi operasional, katalog, dan pengaturan. Pencarian header mengirim GET ke pencarian pesanan yang sudah mendukung nama, email, dan nomor pesanan. Menu HP tetap memiliki tombol buka/tutup, status `aria-expanded`, dan Escape. Semua halaman admin menggunakan shell yang sama; halaman login admin tidak diubah.

Informasi admin dikecualikan dari animasi teks dekoratif agar nama menu, formulir, angka, dan notifikasi langsung terbaca. Hover dan fokus tetap memberikan umpan balik singkat. Pada HP, ringkasan menjadi satu kolom dan tabel pengelolaan tetap memakai adaptasi baris responsif yang sudah ada.

Data pengujian hanya dibuat dalam database SQLite sementara. Pemeriksaan browser memakai HTML hasil render Laravel, tidak mengubah akun, pesanan, atau undangan asli.
