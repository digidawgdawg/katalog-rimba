# ADR-001: Library autentikasi pelanggan

## Status

**Digantikan oleh [ADR-002: Better Auth](0002-better-auth.md) pada 24 November 2026 atas permintaan pengguna untuk menerapkan Better Auth.** Isi berikut disimpan sebagai riwayat keputusan Fortify pada 23 November; bukan lagi rencana implementasi yang aktif.

## Konteks

Rimba memakai Laravel/PHP, Blade, guard sesi `web` untuk pelanggan, dan guard `admin` yang dapat hidup pada browser yang sama. Data pelanggan, undangan, serta pesanan sudah terhubung ke model pengguna Laravel. Pengguna meminta penggunaan skill Better Auth Security dan sebuah library autentikasi.

Better Auth merupakan server autentikasi TypeScript. Menggunakannya secara langsung memerlukan layanan tambahan, integrasi identitas/sesi antarlayanan, dan strategi perpindahan password. Setelah perbedaan ini dijelaskan, pengguna memilih Fortify yang sesuai dengan arsitektur Laravel.

## Keputusan

Gunakan Fortify untuk backend login pelanggan setelah paket asli tersedia, dengan provider `customers` yang sudah membatasi akun `is_admin = false`. Verifikasi password tetap dilakukan oleh guard/provider Laravel agar perilaku timebox dan rehash tidak hilang akibat callback hashing buatan.

Pertahankan URL dan tampilan login yang ada. Jangan mengaktifkan fitur/endpoint baru, passkey, atau two-factor authentication hanya karena tersedia di konfigurasi default paket. Registrasi, verifikasi, dan pemulihan harus mempertahankan kontrak yang sudah diuji sampai masing-masing integrasi library selesai diverifikasi.

## Kontrak implementasi berikutnya

1. Resolve dan pin versi Fortify yang kompatibel dengan Laravel di lockfile. Instalasi awal memakai `--no-scripts --no-plugins` untuk meninjau dependensi dan perubahan autoload sebelum mengeksekusi script proyek. Setelah peninjauan, jalankan discovery secara sengaja dan audit paket terkunci.
2. Sebelum discovery/aktivasi pada aplikasi, siapkan provider Fortify yang memanggil `Fortify::ignoreRoutes()` pada fase register. Route tetap didefinisikan satu kali oleh aplikasi sehingga route/fitur default tidak muncul tanpa sengaja.
3. Konfigurasi guard `web`, broker `customers`, username/email, normalisasi email, tujuan dashboard, limiter `login`, dan fitur yang benar-benar diperlukan. Periksa nilai API pada versi paket yang terpasang.
4. Alihkan POST login ke controller/pipeline Fortify asli. Gunakan provider `customers`; jangan menulis ulang verifikasi hash dalam `authenticateUsing` yang menghilangkan perlindungan native Laravel. Bind request/response yang mempertahankan validasi ukuran input, pesan generik, nama field, serta perilaku redirect yang sudah diuji.
5. Tetapkan durasi ingat saya 30 hari pada guard yang dipakai pipeline sebelum cookie dibuat. Pastikan provider binding Fortify selalu memakai guard `web`, termasuk setelah browser membuka halaman admin.
6. Jangan langsung memakai logout default Fortify yang menginvalidasi seluruh session store: Rimba memiliki guard admin dan pelanggan pada sesi yang sama. Pertahankan logout terpisah yang sudah diuji, atau implementasikan respons/logout yang memenuhi kontrak pemisahan guard.
7. Pertahankan broker pemulihan pelanggan, batas byte password baru, larangan flash token, dan no-referrer pada halaman reset. Pastikan pengiriman email dan kegagalan antrean tidak mengubah hasil reset yang sudah berhasil.
8. Tambahkan tes yang membuktikan POST login benar-benar melewati library Fortify, bukan sekadar paketnya tercantum di Composer. Jalankan ulang pengujian 67 kasus autentikasi/registrasi, cookie produksi/CSRF, dan kontrol akses data.
9. Aktifkan hanya setelah dependensi, pipeline, route, dan regresi lolos. Jangan menambah feature flag yang diam-diam mengganti Fortify gagal menjadi alur autentikasi lain.

## Konsekuensi

Pengguna tetap memakai akun dan hash password yang ada. Tidak diperlukan layanan Node.js untuk keputusan ini. Memasang paket saja belum memenuhi keputusan: route, provider, validasi, pembatasan, dan pemisahan sesi harus terintegrasi serta diuji.

Koneksi yang kembali tersedia adalah syarat teknis untuk melanjutkan. Pilihan Fortify sudah diberikan oleh pengguna dan tidak perlu dimintakan persetujuan ulang untuk lingkup integrasi ini.

## Referensi

- [Laporan audit dan bukti pengujian](../security/login-pelanggan-2026-11-23.md).
- [Source Fortify AuthenticatedSessionController](https://github.com/laravel/fortify/blob/1.x/src/Http/Controllers/AuthenticatedSessionController.php).
- [Manifest paket Fortify](https://github.com/laravel/fortify/blob/1.x/composer.json).
- [Dokumentasi autentikasi Laravel](https://laravel.com/framework/docs/13.x/authentication).
