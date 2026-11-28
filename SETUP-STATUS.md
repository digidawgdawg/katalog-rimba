# Pemeriksaan lingkungan

Tanggal: 29 Oktober 2026. Folder: C:/Users/Acer/Rimba/katalog_rimba.

## Kondisi awal saat folder dibuka

- Laravel 13.39.0, PHP 8.4.15, Composer 2.9.2, Node.js 24.11.1.
- Vendor Laravel sudah tersedia. Tes skeleton lulus: 2 tes, 2 assertion.
- Ekstensi pdo_mysql, mysqli, pdo_sqlite, fileinfo, mbstring, openssl tersedia.
- Aplikasi lokal masih memakai SQLite, mail log, timezone UTC, locale en, dan debug lokal aktif. Ini belum konfigurasi produksi Rimba.
- Belum ada node_modules, Git repository, atau paket Laravel Boost.
- Tidak ditemukan layanan Windows bernama mysql/maria saat pemeriksaan. Ini tidak membuktikan server MySQL lain tidak ada; konfirmasi koneksi masih diperlukan.

## Perkembangan implementasi

- Skill `design-taste-frontend` dijalankan untuk pass visual Taste: direction "The page is the object", seed 301026, dengan adaptasi terhadap susunan serta brand yang ditetapkan pengguna. Inspeksi sebelum/sesudah pada 1440, 768, dan 390 px tersimpan di storage/screenshots/taste; seluruh screenshot final dibaca. Temuan runtime turun dari 9 FAIL / 8 WARN menjadi 0 FAIL / 2 WARN setelah pengecualian eksplisit untuk penomoran, label, garis/kartu paket, palet, font, satu foto, serta carousel yang diminta pengguna. Ini bukan klaim semua aturan Taste dipenuhi tanpa pengecualian. Ukuran teks utama 13,6 → 16 px, kontrasnya 5,7:1 → 14,1:1, layar desktop hampir kosong 2 → 0. Caption minimum 13 px, crop pasangan pada tablet diperbaiki, judul hero menjelaskan undangan digital, dan indikator paket NaN pada tablet diperbaiki. Dua WARN dipertahankan untuk skala ukuran huruf brand dan 15 elemen bergerak yang sengaja dibatasi. Kritik terstruktur, alasan pengecualian, keterbatasan, dan skor internal tersimpan di storage/screenshots/taste/critique.json; lint sumber mentah tetap disimpan tanpa suppression di source-lint.json. Pemeriksaan memakai aset publik yang benar-benar dilayani, bukan build Vite yang belum tersedia. PHPUnit penuh 84 tes / 534 assertion lulus; 17 tes terkait lulus setelah penyesuaian Blade terakhir. Pemeriksaan browser 27 kombinasi juga lulus, termasuk indikator tablet numerik, autoplay ulasan, dan reduced motion.

- Arahan visual terbaru pengguna diterapkan setelah design.md: navbar empat tautan dan ikon akun, hero foto ilustrasi AI dengan satu headline, benefit tanpa gambar dengan manfaat untuk pelanggan, ulasan bergantian setiap 3,5 detik, pengantar katalog tanpa kartu tema di beranda, serta footer hijau gelap dengan teks krem. Proses, kartu paket, dan FAQ dipertahankan. Judul hero dan benefit lokal diperbarui melalui pengaturan tersimpan, dengan salinan sebelumnya di storage/app/private/backups/homepage-refinement. Konten tetap dapat diedit admin; data ulasan serta rating pelanggan tidak diganti. Ulasan yang belum memiliki rating ditandai apa adanya. Pengecekan terbaru: 84 tes / 534 assertion lulus; 27 kombinasi browser dan pemeriksaan menu mobile berhasil, termasuk autoplay/reduced motion, pemuatan foto hero aktif, serta kontras footer minimal 10,09:1. Tiga render ulasan tambahan memakai data pengujian terisolasi, bukan testimoni yang diterbitkan pada database pelanggan.

- 30 Oktober 2026: acuan `../design.md` diterapkan pada beranda dan dilanjutkan ke checkout/dashboard pelanggan. Checkout menampilkan ringkasan tema, paket, masa aktif, serta batas foto yang berubah mengikuti pilihan; pada mobile ringkasan muncul sebelum kolom dan tombol simpan setelahnya. Validasi ditampilkan di bawah kolom dengan atribut aksesibilitas serta isian lama dipertahankan. Tombol simpan mencegah submit ganda dan pulih saat kembali melalui riwayat browser. Dashboard mengutamakan edit undangan dan tidak lagi menawarkan pembuatan undangan kedua. Notifikasi kesalahan berada dalam alur halaman dan kontras footer diperbaiki. PHPUnit 83 tes / 521 assertion lulus; browser 24 kombinasi halaman/viewport tanpa overflow, exception, atau kegagalan aset. Dua belas pemeriksaan checkout/dashboard memakai HTML hasil pengujian HTTP pada SQLite terisolasi, tanpa membuat akun atau pesanan pada database pelanggan aktif. Fixture opsional dihasilkan dengan `RIMBA_VISUAL_FIXTURES=1` saat menjalankan `CustomerJourneyTest`, kemudian dipakai `tests/browser-review.mjs` dengan variabel yang sama. File berada di storage/screenshots yang diabaikan Git. Ini membuktikan render dan interaksi lokal, bukan alur login produksi menyeluruh.

- 30 Oktober 2026: database aplikasi `rimba` dipindahkan dari instance khusus port 3307 ke MySQL Laragon port 3306 yang dikelola phpMyAdmin lokal (`http://localhost/phpmyadmin/`). Datadir aktif berada di `C:/laragon/data/mysql-8`, sehingga data Rimba berada di subfolder `rimba`. Akun aplikasi khusus hanya diberi akses ke `rimba`; kata sandi tersimpan di `.env`. Seluruh 16 tabel diverifikasi dengan jumlah baris dan checksum yang cocok sebelum koneksi dialihkan. Beranda, katalog, login pelanggan, serta login admin merespons HTTP 200, dan sesi baru masuk hanya ke server 3306. Cadangan SQL dan konfigurasi sebelum pemindahan disimpan di `storage/app/private/backups/mysql-transfer-20261030-083824`, diabaikan Git. Instance lama port 3307 tetap disimpan untuk pemulihan dan pengujian terpisah `rimba_testing`; database aplikasi aktif tidak lagi menggunakan instance itu.
- Dashboard admin disederhanakan: Ringkasan terpisah dari tujuh halaman pengelolaan melalui sidebar, menu aktif ditandai, form paket/tema serta kelompok konten dapat dilipat. Daftar tema dan pelanggan kini memakai pagination; akun admin tidak masuk daftar pelanggan. Pengujian terbaru lulus pada SQLite dan MySQL: 66 tes / 374 assertion, termasuk navigasi, akses admin, pagination, penyimpanan, serta pemulihan form konten setelah validasi gagal.
- Pembayaran sementara dilewati sesuai permintaan pengguna: environment lokal RIMBA_PAYMENTS_ENABLED=false. Checkout menuju dashboard, editor dapat dibuka pemilik pesanan preview/pending, dan tidak ada transaksi pembayaran atau struk lunas palsu. Permintaan charge/sinkronisasi manual ditolak selama mode ini aktif. Default konfigurasi instalasi baru dan pengujian pembayaran tetap true; pengujian mode sementara menonaktifkannya secara eksplisit.

- Boost 2.10 telah dipasang oleh pengguna. Agen berhasil menjalankan boost:install untuk panduan dan skill Codex; AGENTS.md telah dibaca ulang.
- Proyek memiliki branch lokal feature/rimba-platform.
- MySQL 8.0.30 dari Laragon digunakan dengan datadir khusus storage/mysql, bind 127.0.0.1, port 3307. Database aplikasi rimba dan database pengujian rimba_testing dipisahkan. Kredensial acak disimpan pada .env dan storage/mysql-client.cnf yang diabaikan Git.
- Migrasi aplikasi dan seeder katalog telah dijalankan pada database rimba. Tidak ada akun pelanggan/admin contoh atau transaksi lunas palsu pada database aplikasi.
- Beranda, katalog/filter/pagination, template sementara, akun, checkout, snapshot pesanan, integrasi QRIS, struk, dashboard, editor, media privat, publikasi, RSVP, serta admin paket/tema/konten/kontak telah diimplementasikan.
- Katalog musik admin, pilihan bahasa undangan, kalender acara, countdown, dan personalisasi sesuai paket telah ditambahkan.
- Integrasi Google dan Midtrans diuji menggunakan HTTP fake; kredensial nyata belum tersedia dan layanan produksi belum diaktifkan.
- Pemeriksaan setelah pembayaran dinonaktifkan sementara: 59 tes / 292 assertion lulus pada PHPUnit cepat dan PHPUnit MySQL (exit code 0). Sesudah penyesuaian visual, PHPUnit cepat kembali lulus dengan 59 tes / 292 assertion dan cache Blade berhasil dikompilasi. Sintaks serta interaksi JavaScript carousel/menu telah diperiksa ulang.
- Review browser terpisah berhasil pada 11 kombinasi halaman/viewport (320, 390, 768, dan 1440 px): beranda, katalog, login pelanggan, login admin, dan preview undangan. Tidak ditemukan overflow halaman, exception JavaScript, atau kegagalan pemuatan aset. Menu mobile serta carousel paket diuji dengan tombol dan keyboard. Artefak berada di storage/screenshots; helper pengujian: tests/browser-review.mjs.
- Hero mobile diringkas, navigasi paket ditambahkan, kartu ulasan dirapikan, ruang katalog dipadatkan, dan tautan Buat Undangan ditambahkan pada dashboard. Tidak ada data pelanggan atau ulasan yang diubah pada review ini.

## Kendala yang masih ada

- npm install tidak berhasil mengunduh dependensi; cache offline tidak memuat @tailwindcss/vite. npm run build gagal karena executable vite belum tersedia. Stylesheet lokal menyediakan tampilan sementara; build Tailwind/Vite belum terverifikasi.
- Review halaman publik dan login menggunakan Chrome headless dengan profil uji khusus. Render checkout/dashboard juga diperiksa memakai fixture dari pengujian HTTP terisolasi. Alur login nyata menuju dashboard/editor masih memerlukan pemeriksaan browser menyeluruh; sesi Brave tidak disalin. Kontrol akses dan alurnya tercakup pengujian PHP.
- Playfair Display SC Regular/Bold sudah disalin dari folder font pengguna dan dilayani lokal bersama Mazzard. Google Fonts tidak lagi dibutuhkan; pemuatan kedua keluarga font terverifikasi di browser.
- Google OAuth dinonaktifkan sementara sesuai arahan pengguna; hanya login email/kata sandi yang tersedia. Akun Google bukan prasyarat peluncuran. Email SMTP, QRIS live, dan WhatsApp reminder/blast masih memerlukan akun/konfigurasi nyata. Pengiriman WhatsApp otomatis belum diimplementasikan karena penyedia belum dipilih.
- Domain dan hosting belum tersedia. Situs belum dipublikasikan.

## Riwayat kendala awal

AGENTS.md mengharuskan pemasangan Boost sebelum perubahan aplikasi:

> Install Laravel Boost from the application root before making application changes.

Pada awal pemeriksaan, composer require laravel/boost --dev --no-interaction gagal karena koneksi ke repo.packagist.org:443 tidak tersedia dari sesi agen. Pengguna kemudian memasang Boost dan kendala prasyarat tersebut telah terselesaikan.

Jika dijalankan dari terminal pengguna yang memiliki akses jaringan, gunakan:

```powershell
Set-Location -LiteralPath 'C:\Users\Acer\Rimba\katalog_rimba'
composer require laravel/boost --dev
php artisan boost:install
```

Setelah berhasil, baca ulang AGENTS.md yang dihasilkan dan lanjutkan tugas proyek. Jangan menghapus aturan setup atau mengklaim Boost terpasang ketika pemasangan belum berhasil.

## Berkas yang ditambahkan pada tahap ini

- CAPABILITY-MAP.md: pembagian modul.
- SPEC.md: kebutuhan dan kriteria penerimaan.
- tasks/todo.md: status pekerjaan.
- SETUP-STATUS.md: bukti pemeriksaan dan langkah membuka kendala.

Tidak ada kredensial yang disalin ke dokumentasi. Tidak ada hosting, domain, akun layanan eksternal, atau pembayaran nyata yang dibuat.

## Menjalankan lokal

1. Dari terminal di folder proyek, jalankan npm install lalu npm run build untuk mengaktifkan bundel Tailwind/Vite.
2. Nyalakan MySQL melalui Laragon, lalu jalankan .\Start-Rimba.ps1 untuk memulai server web menggunakan koneksi `.env` (database aplikasi `rimba`, port 3306). Jika server sudah aktif pada port yang dipilih, skrip menampilkan alamatnya. Gunakan -Port 8001 untuk server tambahan. Skrip tidak lagi menyalakan instance MySQL lama secara otomatis.
3. Buat admin dari terminal interaktif: php artisan rimba:admin alamat-email-anda. Nama dan kata sandi diminta tanpa memasukkannya ke riwayat perintah. Tidak ada akun admin dengan kata sandi bawaan.
4. Masuk sebagai admin di /admin/login, lalu kelola /admin. Area ini memiliki login, sidebar, dan logout sendiri. Pelanggan tetap masuk di /login; data bisnis keduanya menggunakan database yang sama.
5. Konfigurasikan email dan Midtrans melalui environment server sebelum menggunakan integrasi nyata. Pertahankan GOOGLE_LOGIN_ENABLED=false untuk login email/kata sandi saja.
6. Jalankan php artisan test --compact untuk tes cepat, atau php vendor/bin/phpunit --configuration phpunit.mysql.xml untuk tes pada MySQL lokal rimba_testing. Jangan arahkan database tes ke database aplikasi.
