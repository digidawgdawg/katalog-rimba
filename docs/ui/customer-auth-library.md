# Halaman masuk dan daftar: acuan library lokal

Sumber visual: `../../../Rimba/components/login-form.tsx`, halaman `../../../Rimba/app/login/page.tsx`, serta komponen `card`, `field`, `input`, dan `button` pada `../../../Rimba/components/ui/`. Library lokal memakai preset shadcn **Base Sera**.

Halaman ini membantu pelanggan masuk atau membuat akun untuk mengelola undangannya. Implementasi mengadaptasi kartu dua kolom dengan formulir di kiri dan foto di kanan, field bergaris bawah, tombol utama persegi, separator metode masuk, dan tautan berpindah antara masuk serta daftar. Maksimum kartu 896 px; foto disembunyikan di bawah 768 px dan formulir menjadi satu kolom.

Mazzard, logo, dan aksen hijau tetap berasal dari Rimba. Foto menggunakan aset proyek `public/assets/hero-couple.webp` dengan fokus pada pasangan. Placeholder gambar, akun Acme, tautan kebijakan kosong, dan provider Apple/Meta pada contoh tidak dibawa ke halaman pelanggan. Google tetap satu-satunya provider sosial yang tersedia dalam integrasi.

Ikon G mengambil path SVG dari `login-form.tsx` dan disajikan sebagai aset lokal `public/assets/google-mark.svg`, sehingga tombol tidak bergantung pada unduhan gambar pihak ketiga. Pada lebar 320 px, kolom kosong penyeimbang ikon dihapus agar label Google tetap satu baris.

CSS hanya dimuat pada halaman masuk dan daftar melalui `public/assets/customer-auth.css`. Tampilan admin, verifikasi email, pemulihan password, katalog, dan undangan memakai implementasi yang sudah ada. Tidak ada runtime React atau dependency baru untuk Blade.

Morph teks halaman dinonaktifkan pada masuk dan daftar agar judul, navigasi, label, dan tautan bantuan langsung terbaca. Kontrol password serta progres submit tetap menggunakan interaksi formulir yang sudah ada.

Nama field, action formulir, CSRF, autocomplete, kontrol tampilkan password, validasi inline, status pengiriman, bahasa, dan sesi Better Auth dipertahankan. Tombol Google terlihat dalam keadaan aktif maupun belum tersedia sesuai konfigurasi server. Pengecekan visual mencakup kedua bahasa, layar 320–1440 px, input error, fokus keyboard, serta kontrol password.
