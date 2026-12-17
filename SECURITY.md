# Keamanan Rimba

Panduan audit dan rilis untuk platform undangan digital Rimba. Workspace memakai Laravel 13, PHP 8.4, Better Auth untuk pelanggan, dan guard Laravel terpisah untuk admin. Konfirmasi versi dari lockfile dan paket terpasang sebelum memakai panduan framework.

## Pemeriksaan sebelum rilis

Isi setiap baris dengan **Lulus**, **Gagal**, **Belum diverifikasi**, atau **Tidak berlaku**. Catat lokasi bukti, lingkungan pemeriksaan, dan waktu verifikasi. Jelaskan alasan untuk baris yang tidak berlaku. Bukti dari kode dan konfigurasi hanya mencakup kontrol yang terlihat di workspace.

| No. | Kontrol | Yang diperiksa di Rimba |
| --- | --- | --- |
| 1 | Autentikasi | Validasi pelanggan melalui Better Auth dan pisahkan guard admin. Gunakan respons login generik. |
| 2 | Kunci API | Simpan kunci di secret store atau environment server. Periksa artefak frontend dan berkas yang disajikan publik. |
| 3 | Database dan cadangan | Batasi jaringan serta izin akun database. Uji pemulihan database bisnis, SQLite Better Auth, dan storage privat. |
| 4 | HTTPS | Pakai `APP_URL` HTTPS dan batasi `RIMBA_TRUSTED_PROXIES` pada alamat proxy yang menimpa header penerusan. Verifikasi redirect, sertifikat, dan HSTS. |
| 5 | Hash kata sandi | Gunakan hasher Laravel. Pastikan kata sandi dan hash tidak masuk respons atau log. |
| 6 | Validasi server | Batasi field, tipe, ukuran, dan nilai. Periksa aturan bisnis seperti status publikasi, status RSVP, dan batas paket di server. |
| 7 | XSS | Escape data saat merender HTML, URL, dan JSON. Validasi cover ZIP dan verifikasi CSP pada halaman Laravel serta renderer. |
| 8 | Log dan pemantauan | Pantau gagal login, perubahan hak akses, perubahan rekening tujuan, dan persetujuan pembayaran. Batasi akses log, tetapkan retensi, dan verifikasi alert. |
| 9 | Akses admin | Wajibkan role, email terverifikasi, dan aplikasi autentikator di produksi. Uji halaman, feed admin, dan tindakan pembayaran. |
| 10 | Kueri berparameter | Gunakan Eloquent atau binding. Batasi nama kolom dan arah pengurutan dinamis dengan daftar yang diizinkan. |
| 11 | Environment | Pisahkan secret dev, staging, dan produksi. Tinjau `.env.example` dan cache konfigurasi tanpa mencetak nilai rahasia. |
| 12 | Pembatasan permintaan | Verifikasi batas login, reset, registrasi, RSVP, dan upload menurut akun atau IP. Pastikan penghitung bekerja lintas instance. |
| 13 | CORS | Batasi origin, metode, dan header. Uji origin yang diizinkan dan origin asing pada hosting yang dipakai. |
| 14 | Header keamanan | Periksa CSP, `nosniff`, perlindungan penyematan, Referrer-Policy, Permissions-Policy, dan HSTS pada respons sukses serta error. |
| 15 | Cookie sesi | Periksa `Secure`, `HttpOnly`, dan `SameSite`. Verifikasi pergantian ID sesi setelah login, logout, dan pencabutan sesi lama. |
| 16 | CSRF | Lindungi form dan mutasi berbasis sesi. Untuk notifikasi Midtrans, verifikasi tanda tangan dan ulangi pemeriksaan status ke provider. |
| 17 | Reset kata sandi | Uji token sekali pakai, masa berlaku, respons generik, pengiriman email asli, serta pencabutan sesi sebelumnya. |
| 18 | Upload | Validasi tipe berdasarkan isi, ekstensi, ukuran, dimensi, dan jumlah. Simpan dengan nama acak. Periksa jenis dan batas isi ZIP serta akses file hasil upload. |
| 19 | Harga dan pembayaran | Ambil harga dari server. Untuk transfer manual, cocokkan dana masuk sebelum persetujuan. Untuk Midtrans, periksa referensi, nominal, status, mata uang, dan pemrosesan berulang. |
| 20 | Debug produksi | Gunakan `APP_ENV=production` dan `APP_DEBUG=false`. Periksa halaman error dan artefak yang disajikan. |
| 21 | Dependensi rentan | Audit lockfile Composer, npm utama, builder, dan setiap runtime preview yang akan dipublikasikan. Verifikasi ulang setelah patch atau penggantian artefak. |
| 22 | Paket tidak terpakai | Tinjau pemakaian paket dan skrip build sebelum menghapusnya. Uji entry point yang terdampak. |
| 23 | File terekspos | Gunakan document root `public/`. Pastikan log, repositori, cadangan, konfigurasi, worker auth, dan file privat berada di luar akses umum. |
| 24 | Riwayat Git | Pindai semua ref lokal dan riwayat dari repositori sumber yang relevan. Simpan ringkasan teredaksi. |
| 25 | Rotasi | Jika kunci terekspos, cabut kunci, pasang pengganti di layanan terkait, periksa log pemakaian, dan simpan bukti insiden. |
| 26 | Tinjauan akhir | Tinjau alur data, otorisasi, infrastruktur, penerima data, privasi, retensi, dan pemulihan. |
| 27 | Hasil uji dan keputusan | Catat cakupan, tes yang dijalankan, hasil, perbaikan, dan bukti yang masih terbuka untuk commit rilis. |

Untuk akun pelanggan, uji dua akun terpisah terhadap pesanan, undangan, RSVP, dan bukti transfer. Untuk undangan terbit, uji galeri dan foto bagian yang dinonaktifkan pada data publik serta penyajian file. Untuk RSVP, periksa status aktif dan tenggat pada form web dan API. Tinjau juga jalur file, tujuan redirect, URL yang diambil server, OAuth, skrip CI pihak ketiga, database, dan privasi. Catat kebijakan retensi undangan, foto, RSVP, bukti transfer, log, serta cadangan, termasuk cara meminta penghapusan.

## Pengaturan produksi

### Admin

Produksi membutuhkan kata sandi dan TOTP pada login yang sama. Untuk staging, setel `RIMBA_ADMIN_TOTP_REQUIRED=true` agar bisa menguji alur produksi. Sinkronkan jam server. Sebelum rilis, pasang atau konfirmasi autentikator untuk setiap akun admin terverifikasi yang masih memiliki akses.

```bash
php artisan rimba:admin-totp admin@example.test
```

Jalankan perintah dari terminal privat dan interaktif. Tambahkan kunci pemasangan ke aplikasi autentikator, lalu masukkan kode saat diminta. Gunakan kode berikutnya untuk login. Jika perangkat hilang, operator tepercaya dapat memasang ulang lewat perintah yang sama. Pergantian autentikator membuat sesi admin lama tidak berlaku. Kunci pemasangan hanya untuk pemilik akun dan terminal provisioning privat. [Login admin](app/Http/Controllers/AdminAuthController.php) · [Perintah pemasangan](app/Console/Commands/ConfigureAdminTotp.php)

### Akun, undangan, dan penyimpanan

- Atur pengiriman email produksi melalui SMTP atau penyedia transaksional yang dikonfigurasi. Konfigurasi failover bawaan hanya mencantumkan SMTP. Uji verifikasi, reset, dan satu kegagalan pengiriman dengan akun sintetis. [Konfigurasi email](config/mail.php)
- Cadangkan lokasi storage privat dan database bisnis. SQLite Better Auth harus persisten serta tersedia pada instance yang memverifikasi sesi pelanggan. Gunakan Node dengan modul `node:sqlite`, seperti Node 22 versi yang masih didukung. Uji login, logout, dan pemulihan sesi pada topologi hosting rilis. [Konfigurasi Better Auth](config/better_auth.php)
- Sajikan bundle undangan melalui Laravel untuk rilis utama. Default produksi membatasi renderer pada bundle lokal. `RIMBA_ALLOW_EXTERNAL_RENDERERS` hanya boleh diaktifkan untuk server preview yang sudah dipatch, diaudit, dan disetujui untuk rilis. Deploy preview Next.js secara terpisah dari artefak Laravel. [Pemilihan renderer](app/Services/ReactInvitationRenderer.php)

### Pembayaran

- Jalur transfer manual memakai harga dari snapshot paket. Admin memeriksa dana masuk sebelum menyetujui bukti. Log perubahan rekening tujuan menyimpan ID admin dan empat digit terakhir rekening. Jangan sertakan bukti transfer, nomor lengkap, atau kredensial pada laporan audit. [Pengelolaan pembayaran](app/Http/Controllers/AdminPaymentController.php)
- Jika Midtrans diaktifkan, gunakan secret tanda tangan khusus dan nonaktifkan fallback lama sesudah secret tersedia. Jalankan transaksi sandbox sebelum mengganti kredensial ke mode produksi. Metode Core API yang didukung memakai nominal IDR. Respons lama yang tidak mengirim field mata uang mengikuti kontrak metode IDR, sedangkan nilai eksplisit selain `IDR` ditolak. [Validasi pembayaran](app/Services/MidtransGateway.php) · [Kontrak status Midtrans](https://docs.midtrans.com/reference/get-transaction-status)

## Verifikasi dan keputusan rilis

Gunakan tes otomatis yang terkait dengan perubahan. Untuk uji runtime, gunakan staging atau fixture terisolasi. Jika penemuan kredensial aktif atau tanda penyusupan terkonfirmasi, cabut akses yang terdampak, amankan bukti, nilai cakupan, dan beri tahu penanggung jawab insiden sebelum meneruskan audit biasa.

```bash
composer validate
composer audit --locked
npm audit --ignore-scripts
npm audit --ignore-scripts --prefix resources/js/build
gitleaks git --redact --log-opts=--all .
php artisan route:list --no-interaction
vendor/bin/phpunit tests/Feature/PrelaunchSecurityTest.php
```

Catat hasil secara terpisah untuk kode, konfigurasi, staging, dan produksi. Tahan rilis bila ada temuan kritis atau tinggi yang berlaku. Bukti hosting, audit dependensi, otorisasi, pemulihan, dan pengujian pembayaran yang masih terbuka perlu dicantumkan pada keputusan rilis. Jika temuan sedang atau rendah ditunda, catat penerima risiko, alasan, dan tanggal tinjau ulang.
