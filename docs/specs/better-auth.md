# Better Auth untuk pelanggan Rimba

Permintaan 24 November 2026 mengganti rencana Fortify dengan Better Auth 1.7.27 yang sudah terpasang. Identitas bisnis tetap pada `users.id` Laravel; ID Better Auth adalah `rimba-{id}`. Akun admin tidak diimpor.

Better Auth berjalan melalui API server resminya dalam worker Node berumur pendek, dipanggil Laravel melalui stdin/stdout JSON, tanpa endpoint jaringan atau layanan publik baru. SQLite bawaan Node menyimpan tabel asli Better Auth di penyimpanan privat aplikasi. Pemakaian library harus nyata: `signUpEmail`, `signInEmail`, dan pembuatan sesi SDK; paket yang hanya terpasang tidak memenuhi permintaan.

Kata sandi lama tetap diverifikasi melalui hasher Laravel dari worker PHP privat. Hash pelanggan disinkronkan ke akun credential Better Auth sebelum login; ID pesanan/undangan tidak berubah. Pendaftaran Laravel dan pemanggilan signup Better Auth dikoordinasikan sebelum sesi login diberikan. Sesi SDK mengandung fingerprint hash kata sandi Laravel sehingga reset, rehash, dan pemakaian ulang ID tidak membuat sesi lama berlaku untuk akun lain.

Cookie sesi Better Auth dibungkus oleh enkripsi cookie Laravel, HttpOnly dan SameSite Lax. Setiap sesi pelanggan nyata diperiksa terhadap tabel sesi Better Auth tanpa memulai Node pada setiap halaman. Sesi lama perlu login ulang setelah pergantian. Sesi admin, CSRF, throttle, verifikasi email dan pemulihan Laravel dipertahankan. Kegagalan runtime/database tidak boleh jatuh diam-diam ke login lama.

OAuth Google tetap diverifikasi oleh callback Laravel yang sudah memakai state sekali pakai dan PKCE. Sesudah verifikasi berhasil, plugin server privat Better Auth membuat sesi pelanggan. Tidak ada API publik yang menerima klaim identitas Google tanpa verifikasi, tidak ada penggabungan akun berdasarkan email saja, dan tidak ada token Google yang disimpan.

Kriteria verifikasi: SDK terpasang benar-benar dipanggil; password lama berhasil dan password salah gagal; pengguna baru masuk melalui signup SDK; admin ditolak; sesi dibatalkan saat logout/reset; runtime gagal menolak login; akun/pesanan lama tetap sama; tampilan formulir, CSRF dan pengamanan sesi lolos regresi.

Referensi resmi: [API email/password](https://better-auth.com/docs/authentication/email-password), [SQLite Node](https://better-auth.com/docs/adapters/sqlite), [sesi](https://better-auth.com/docs/concepts/session-management), [plugin server](https://better-auth.com/docs/concepts/plugins).
