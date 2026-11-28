# ADR-002: Better Auth untuk pelanggan

Status: diterima berdasarkan permintaan pengguna pada 24 November 2026. Menggantikan ADR-001.

Gunakan Better Auth 1.7.27 yang sudah tersedia untuk keputusan login/password, signup, dan penerbitan sesi pelanggan. Aplikasi Laravel tetap mengelola tampilan Blade, identitas bisnis, pesanan, undangan, pengiriman email, CSRF, rate limit, dan guard admin.

API server Better Auth dijalankan melalui worker Node privat dengan protokol stdio; tidak ada endpoint publik atau daemon tambahan. SQLite native Node menyimpan skema sesi/account Better Auth di `storage/app/private/better-auth/`. ID auth `rimba-{users.id}` menjaga relasi data lama. Hasher Laravel dipakai dari PHP CLI sehingga hash bcrypt/argon lama tetap bisa diverifikasi.

Cookie SDK dibungkus enkripsi Laravel. Middleware memverifikasi tanda tangan HMAC yang sesuai implementasi Better Call 1.4.6, ID pelanggan, masa berlaku dan fingerprint hash password terhadap tabel sesi SDK. Tanda tangan, token dan password tidak dicatat dalam log. Rotasi secret, reset password dan logout menolak sesi lama. Sesi pelanggan yang dibuat sebelum integrasi harus login ulang; sesi admin tetap terpisah.

Callback Google mempertahankan state sekali pakai dan PKCE yang sudah ada. Plugin server privat membuat sesi SDK hanya setelah controller memverifikasi profil Google; plugin tidak memiliki route HTTP publik. Penggabungan akun berdasarkan email saja tetap ditolak.

Konsekuensi: hosting harus menyediakan Node dengan `node:sqlite`, PHP CLI, izin subprocess, dan penyimpanan privat yang persisten. Build server auth harus disertakan pada deployment. Tidak ada migrasi tabel pengguna bisnis atau konversi massal password. Autentikasi menolak akses ketika runtime atau penyimpanan auth gagal, tanpa fallback ke alur password sebelumnya.

Referensi: [server API email/password](https://better-auth.com/docs/authentication/email-password), [SQLite](https://better-auth.com/docs/adapters/sqlite), [manajemen sesi](https://better-auth.com/docs/concepts/session-management), [plugin server](https://better-auth.com/docs/concepts/plugins). Detail operasional ada di [panduan integrasi](../better-auth.md).
