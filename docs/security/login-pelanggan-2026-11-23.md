# Audit login pelanggan Rimba

Tanggal: 23 November 2026.

**Status: perbaikan pada autentikasi Laravel aktif sudah diterapkan dan diuji. Laravel Fortify belum terpasang atau aktif.** Pengguna memilih Fortify setelah mengetahui bahwa Better Auth memerlukan server TypeScript tambahan. Pengecekan paket dan audit dependensi Composer gagal terhubung ke `repo.packagist.org:443` (`curl error 7`); paket Fortify juga tidak ada di cache lokal. `composer.json` dan `composer.lock` tidak diubah menjadi dependensi yang belum terselesaikan.

Keputusan library dan kontrak integrasinya ada di [ADR-001](../decisions/0001-customer-authentication-library.md). Pengamanan di bawah menggunakan library autentikasi, hashing, broker kata sandi, rate limiter, cookie, dan middleware bawaan Laravel yang sudah terpasang. Ini tidak boleh dilaporkan sebagai integrasi Fortify yang selesai.

## Cakupan dan bukti

Audit menelusuri formulir dan route, registrasi, login email/password, opsi ingat saya, guard pelanggan/admin, cookie dan sesi, CSRF, reset dan verifikasi email, pencabutan sesi setelah perubahan kata sandi, audit logging, serta otorisasi editor dan unggahan.

Versi dalam lockfile yang diperiksa: Laravel Framework **13.39.0**, Symfony HttpFoundation/HttpKernel/Mailer **8.1.10**. Tidak ada upgrade dependensi dalam pekerjaan ini.

Pengujian memakai database sementara dan akun fixture. Tidak ada akun pelanggan nyata yang dibuat, diubah, atau dibaca untuk pengujian. Email pemulihan diuji dengan notifikasi palsu atau transport SMTP palsu. Google tetap dinonaktifkan. Konfigurasi runtime diperiksa melalui allowlist nilai nonrahasia; secret, kata sandi, token nyata, dan kredensial koneksi tidak dicetak.

## Batas kepercayaan

- Browser mengirim email, password, checkbox ingat saya, dan token reset. Seluruhnya dianggap input tidak tepercaya; status admin tidak boleh berasal dari formulir pelanggan.
- Guard `web` memuat pelanggan melalui provider `customers`. Guard `admin` tetap terpisah.
- Broker `customers` memulihkan pelanggan. Broker umum `users` tetap tersedia untuk pemakaian internal yang terpisah dan tidak dipakai oleh endpoint reset pelanggan.
- Database menyimpan hash password dan hash token reset melalui library Laravel. Browser menerima cookie sesi/ingat saya melalui middleware cookie Laravel.
- Pengiriman email merupakan batas layanan eksternal. Kegagalannya tidak boleh membedakan respons publik berdasarkan keberadaan akun.
- Endpoint editor/media tetap memeriksa kepemilikan; berhasil login tidak memberikan hak atas data pelanggan lain.

## Temuan dan perbaikan

| Area | Bukti awal | Hasil |
| --- | --- | --- |
| Percobaan login lintas IP | Batas lama menggabungkan email dan IP, sehingga IP baru memberi kuota baru untuk email yang sama | Ditambahkan 10 percobaan/menit per email lintas IP; batas 5/menit per pasangan email-IP dan 20/menit per IP tetap berlaku. Email dinormalisasi lalu di-hash untuk kunci cache |
| Batas akun pelanggan/admin | Penyedia akun umum juga dapat menemukan admin melalui ID, remember token, dan broker reset | `CustomerUserProvider` menambahkan batas `is_admin = false` pada query kredensial, ID sesi, dan remember token. Broker pemulihan pelanggan memakai provider tersebut |
| Token admin pada reset pelanggan | Token admin yang valid dapat dipakai pada endpoint reset pelanggan sebelum perubahan | Ditolak oleh broker `customers`; hash password admin tidak berubah. Ini penguatan batas kanal, bukan klaim bypass tanpa akses email/token |
| Password bcrypt terlalu panjang | Input lebih dari 72 byte bisa dipotong oleh bcrypt atau gagal saat hashing, tergantung runtime; panjang karakter saja tidak cukup untuk Unicode | Registrasi dan password baru pada reset diperiksa berdasarkan byte. Bcrypt dibatasi 72 byte, NUL ditolak. Hash driver lain diberi batas 1.024 byte |
| Input login | Tidak ada batas ukuran password di controller | Maksimal 4.096 byte dan tanpa NUL sebelum autentikasi. Login password lama yang telah tersimpan tetap menggunakan verifikasi native Laravel; contoh legacy diuji |
| Token reset dalam isian lama | Token ikut masuk `_old_input` setelah validasi gagal | `dontFlash(['token'])` menambahkan token pada pengecualian; pengecualian password bawaan tetap berlaku |
| URL reset pada referrer | Kebijakan umum dapat mengirim URL lengkap ke resource yang berasal dari origin yang sama | Halaman dan POST reset memakai `Referrer-Policy: no-referrer`, dengan `no-store` yang sudah ada |
| Kegagalan email pemulihan | Kegagalan SMTP pada akun yang ada menghasilkan respons server yang berbeda | Respons publik tetap generik. Audit kegagalan hanya menyimpan kelas exception, tanpa isi SMTP, email, password, atau token |
| Normalisasi email | Login/daftar menggunakan lowercase; reset belum konsisten | Daftar, login, permintaan pemulihan, dan reset sama-sama memakai trim/lowercase serta batas 254 karakter |
| Cookie ingat saya | Durasi bawaan guard lebih panjang dari kebutuhan yang dipilih untuk pelanggan | Login pelanggan menetapkan 30 hari. Cookie tetap HttpOnly dan SameSite Lax; cookie Secure dipaksa pada mode production oleh middleware yang sudah ada |
| Jejak keamanan | Audit yang ada hanya mencatat kegagalan login | Ditambahkan login berhasil, logout, dan reset password. Konteks event hanya ID pengguna dan guard bila relevan |

`PasswordInput` adalah aturan validasi input, bukan implementasi hashing atau enkripsi baru. Proses verifikasi password tetap memakai provider Laravel, termasuk mekanisme timebox dan rehash bawaan. Tidak ada password atau hash pelanggan yang dimigrasikan massal.

Batas akun global bersifat sementara, bukan penguncian akun permanen. Karena berlaku per email, pihak lain tetap bisa menghabiskan kuota sementara untuk email yang diketahui. Cache harus dibagi oleh seluruh instance aplikasi agar batas ini konsisten; runtime lokal saat audit memakai cache database.

## Pengamanan yang sudah ada dan dipertahankan

- Password memakai cast `hashed` Laravel; konfigurasi lokal yang diperiksa memakai bcrypt cost **12**. Cost rendah pada PHPUnit adalah konfigurasi pengujian, bukan nilai deployment.
- Login dan logout meregenerasi sesi. Pengujian membuktikan `session()->regenerate()` juga mengganti token CSRF. Dugaan awal bahwa logout tidak merotasi CSRF tidak terbukti dan tidak dijadikan perubahan.
- Logout pelanggan tidak menghancurkan sesi admin yang terpisah pada browser yang sama.
- Perubahan password membuat sesi lama tidak berlaku melalui `EnsureSessionIsCurrent`; remember token juga diperbarui pada reset.
- Semua POST autentikasi pelanggan tetap membutuhkan CSRF ketika bypass khusus PHPUnit dimatikan.
- Verifikasi email memakai tautan bertanda tangan; token reset memiliki TTL 60 menit dan tidak bisa dipakai ulang setelah berhasil direset.
- Middleware production memaksa Secure/HttpOnly/SameSite yang sesuai, HTTPS/HSTS, menyembunyikan debug, membatasi host, dan memberi `no-store` pada halaman akun.
- Mass assignment pelanggan tidak dapat menetapkan `is_admin` atau status verifikasi email.

## Batas dan pekerjaan yang masih terbuka

1. **Fortify belum terpasang.** Composer tidak dapat mengakses registry. Tidak ada fallback yang diam-diam dilabeli Fortify, dan tidak ada route Fortify yang diaktifkan tanpa pengujian library aslinya.
2. **Audit advisory dependensi belum selesai.** `composer --no-plugins audit --locked --no-dev --format=json` juga gagal karena koneksi registry, dengan exit code 100. Ini bukan hasil audit bebas kerentanan.
3. **Pengiriman reset masih sinkron.** Respons teks/status sudah generik, tetapi latensi SMTP masih dapat berbeda antarpermintaan. Pemindahan ke antrean perlu worker yang benar-benar berjalan dan kebijakan penyimpanan payload antrean yang aman. Tidak diaktifkan diam-diam karena bisa membuat email pemulihan tertahan tanpa worker.
4. **Registrasi mempertahankan pesan email duplikat.** Dengan alur registrasi saat ini, keberadaan email dapat diketahui melalui validasi pendaftaran. Perlindungan penuh terhadap enumerasi memerlukan perubahan alur registrasi/verifikasi, bukan sekadar mengganti pesan login. Tidak ada klaim bahwa semua kanal enumerasi sudah ditutup.
5. **Google tidak aktif.** Jika fitur ini akan diaktifkan, alur OAuth khusus yang ada perlu peninjauan lanjutan untuk PKCE dan masa berlaku state, atau migrasi ke library OAuth yang sesuai. Flag tidak diubah dalam audit ini.
6. **Hosting produksi belum diperiksa langsung.** Nilai lokal: sesi database 120 menit, HttpOnly aktif, SameSite Lax, enkripsi payload sesi tidak aktif, dan cookie Secure tidak dipaksa pada HTTP lokal. Nilai tersebut tidak membuktikan konfigurasi hosting. Rahasia aplikasi, reverse proxy, izin database, backup, worker, dan konfigurasi produksi perlu diverifikasi pada lingkungan deployment.

## Pengujian

- Baseline: **46 tes autentikasi/sesi/pemulihan/admin lolos** sebelum perubahan.
- Tes serangan pertama: 10 dari 11 skenario baru gagal sebelum penguatan; skenario logout merupakan kontrol positif yang sudah lolos. Dua pengujian tambahan membuktikan kebocoran token ke old input dan kebijakan referrer yang belum sesuai.
- Setelah perbaikan: **67 tes autentikasi dan registrasi, termasuk 17 tes audit baru, lolos** dengan 524 assertion.
- Pemeriksaan lebih luas terhadap 100 tes menemukan satu assertion preview lama dan kesalahan urutan assertion Mockery pada tes audit baru. Assertion Mockery diperbaiki dan seluruh 67 tes autentikasi di atas dijalankan ulang dengan hasil lolos. Tes akses editor, pemisahan admin, cookie production, dan keamanan unggahan lainnya lolos pada pemeriksaan luas tersebut.
- Assertion preview yang tersisa berada di `SecurityHeadersTest::test_the_editor_can_still_embed_its_own_invitation_preview`. Tes mengharapkan URL iframe tanpa query, sementara `resources/views/editor.blade.php` yang sudah ada memakai `_rimba_editor=1`. Pemeriksaan CSP sebelum assertion URL tersebut lolos. View editor dan assertion lama ini tidak diubah dalam pekerjaan login.

Tes baru: `tests/Feature/CustomerAuthSecurityAuditTest.php`. Hasil diagnostik lokal disimpan di `storage/customer-auth-audit-regression.txt` dan `storage/customer-auth-dependency-audit-error.txt`; nilai konfigurasi nonrahasia ada di `storage/framework/testing/customer-auth-config.json`.

```powershell
php artisan test --compact tests/Feature/CustomerAuthSecurityAuditTest.php tests/Feature/AuthenticationTest.php tests/Feature/SessionSecurityTest.php tests/Feature/AccountRecoveryTest.php tests/Feature/EmailOnlyLoginTest.php tests/Feature/CustomerLoginPageTest.php tests/Feature/CustomerRegistrationPageTest.php tests/Feature/AdminAuthenticationTest.php
```

## Referensi

- Skill lokal: [better-auth-security-best-practices](../../.agents/skills/better-auth-security-best-practices/SKILL.md).
- [Better Auth installation](https://better-auth.com/docs/installation) menjelaskan paket TypeScript dan handler servernya.
- [Laravel authentication](https://laravel.com/framework/docs/13.x/authentication) menjelaskan guards, providers, sessions, dan password rehashing.
- [Laravel Fortify](https://github.com/laravel/fortify) adalah target library yang dipilih. API integrasinya harus diverifikasi lagi terhadap versi yang benar-benar dipasang.
