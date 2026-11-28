# Better Auth di Rimba

Better Auth **1.7.27** kini menjadi engine autentikasi dan sesi pelanggan. Formulir masuk dan daftar tetap memakai Blade serta URL yang sama. Akun admin memakai guard terpisah. Integrasi ini tidak memakai Fortify.

## Login admin

Sejak perubahan 25 November 2026 atas permintaan pemilik, admin masuk melalui `/admin/login` menggunakan email dan kata sandi, kemudian langsung membuka `/admin`. Autentikator, OTP dan kode pemulihan telah dihentikan. Guard admin tetap memeriksa role dan status email, membatasi percobaan login, serta menolak sesi yang kedaluwarsa atau memakai kata sandi lama. Login dan sesi admin terpisah dari pelanggan dan tidak memerlukan worker Node.

Rute `/admin/two-factor` beserta perintah provisioning/reset MFA sudah dilepas. Kolom database lama tetap tersedia untuk kompatibilitas dan tetap tersembunyi/terenkripsi; data tersebut tidak menjadi syarat login. Worker Node hanya menyediakan operasi autentikasi pelanggan dan pemeriksaan SDK.

## Menyiapkan runtime

Jalankan dari `katalog_rimba`:

```powershell
npm run build:auth
php artisan rimba:auth-install
php artisan rimba:auth-check
```

`npm run build` juga membangun runtime auth setelah build frontend. Artefak server berada di `bootstrap/cache/better-auth-worker.mjs`, bukan `public/`. Jangan menyalin worker atau database auth ke folder publik. Deployment baru harus membangun artefak privat ini; file cache tidak dilacak Git.

Runtime membutuhkan Node 22.13+ dengan modul `node:sqlite`, PHP CLI yang memakai vendor Laravel proyek, ekstensi PDO SQLite pada PHP, serta izin menjalankan subprocess. Node terpasang 24.11.1 sudah diuji; SQLite pada versi tersebut masih mengeluarkan `ExperimentalWarning`. Pilihan driver native ini mengikuti dukungan [Better Auth untuk SQLite](https://better-auth.com/docs/adapters/sqlite).

Variabel opsional pada `.env`:

```dotenv
BETTER_AUTH_SECRET=
BETTER_AUTH_NODE_BINARY=node
BETTER_AUTH_PHP_BINARY=
```

Tanpa secret khusus, kunci SDK diturunkan dengan HKDF berlabel khusus dari `APP_KEY`; kunci mentah Laravel tidak dipakai langsung untuk tanda tangan SDK. Jika memakai secret independen, isi nilai acak minimal 32 karakter di server, lalu bersihkan/cache ulang konfigurasi Laravel. Jangan kirim secret melalui chat. Path PHP CLI hanya perlu diisi jika tidak terdeteksi otomatis. `APP_URL` menjadi origin yang dipercaya.

## Data dan alur pelanggan

- Login memanggil `auth.api.signInEmail`; pendaftaran memanggil `auth.api.signUpEmail`. Hasher Laravel dari worker PHP memverifikasi password sehingga pelanggan lama tidak perlu mengganti password.
- Identitas bisnis tetap `users.id`. ID auth berupa `rimba-{id}`; pesanan dan undangan tidak dipindahkan. Nama, email terverifikasi dan hash credential disinkronkan dari pengguna Laravel, bukan dari field identitas kiriman browser.
- Database SDK memakai skema native `user`, `account`, `session`, dan `verification` di `storage/app/private/better-auth/auth.sqlite`. Instalasi membuat skema SDK dan tidak menjalankan migrasi database utama.
- Sesi pelanggan lama perlu masuk ulang setelah integrasi. Remember me tetap 30 hari; tanpa opsi tersebut cookie auth berakhir ketika browser ditutup. Sesi admin tidak ikut diakhiri ketika pelanggan logout.
- Verifikasi email dan pemulihan password tetap memakai notifikasi serta broker Laravel. SMTP harus dikonfigurasi untuk pengiriman nyata; `MAIL_MAILER=array` hanya menyimpan pesan pada driver lokal. Sesudah password berubah, fingerprint sesi menolak password/session lama.
- Registrasi baru tidak mengeluarkan sesi aplikasi sebelum transaksi pengguna berhasil. Jika transaksi bisnis gagal sesudah SDK membuat identitas, identitas auth tersebut tidak dapat dipakai untuk mengakses akun aplikasi. Percobaan berikutnya menyelaraskan identitas dengan ID bisnis yang sah.

## Google

Google tetap memakai `/auth/google` dan `/auth/google/callback`, state sekali pakai dan PKCE. Setelah profil diverifikasi, controller meminta sesi melalui plugin Better Auth privat. Plugin tidak dapat dipanggil dari URL publik dan tidak menerima klaim identitas dari browser. Token akses Google tidak disimpan, dan akun password yang memakai email sama tidak digabung diam-diam. Konfigurasi OAuth Client tetap diperlukan; ikuti [panduan Google Cloud](google-login.md).

## Pengamanan dan pengoperasian

Pada Windows, worker menerima kembali variabel OS penting dari proses induk: `SystemRoot`, `WINDIR`, `ComSpec`, `PATH`, `PATHEXT`, `TEMP` dan `TMP`. Ini diperlukan karena environment bawaan Symfony dapat kehilangan variabel tersebut ketika `$_SERVER` hanya berisi konteks permintaan web. Tanpa `SystemRoot`, Node pada lingkungan ini gagal menginisialisasi CSPRNG dan keluar dengan kode 134 sebelum kode autentikasi berjalan. Perbaikan ada pada `BetterAuthService::runtimeEnvironment()` dan berlaku untuk login, pendaftaran, Google, pemasangan serta health check.

Log `rimba.auth.better_auth_process_failed` menyimpan kategori kegagalan dan exit code yang terkontrol. Input/output proses, kata sandi, token, secret dan environment lengkap tidak dicatat. Jika Node gagal, autentikasi tetap ditolak; mekanisme ini tidak mengganti pemeriksaan SDK dengan jalur yang lebih longgar.

Cookie SDK berada dalam cookie Laravel yang terenkripsi, HttpOnly, SameSite Lax, dan Secure pada produksi. Pemeriksaan sesi tidak memulai Node pada setiap halaman: PHP memeriksa tanda tangan SDK serta baris sesi, ID dan fingerprint password secara langsung. Token dicabut dari tabel SDK ketika logout. Kegagalan runtime tidak mengganti proses dengan login Laravel lama.

Tidak ada port baru, CORS baru atau REST auth publik. Stdin/stdout worker membawa data privat secara lokal; log hanya mencatat jenis operasi, durasi dan kode kegagalan. Rate limit dan CSRF pada route Laravel tetap berlaku.

Jalankan pemasangan sebagai pengguna OS aplikasi agar Node dan PHP dapat membaca database privat yang sama. SQLite auth beserta file WAL-nya harus berada pada disk persisten dan dicadangkan secara konsisten dengan database bisnis. Jangan menghapus atau membuat ulang database auth untuk membersihkan cache. Penggantian `APP_KEY` atau `BETTER_AUTH_SECRET` mengharuskan pelanggan masuk lagi.

## Pemeriksaan pengembang

```powershell
node --test tests/better-auth.test.mjs
php artisan test --compact tests/Feature/BetterAuthIntegrationTest.php tests/Feature/AuthenticationTest.php tests/Feature/GoogleLoginTest.php tests/Feature/SessionSecurityTest.php tests/Feature/AccountRecoveryTest.php
```

Tes menggunakan database sementara dan akun uji, bukan akun pelanggan asli. Login Google langsung dengan akun nyata belum dapat diverifikasi sebelum OAuth Client pemilik aplikasi tersedia. Laporan pengujian integrasi berada di `storage/framework/testing/better-auth-*.log`.
