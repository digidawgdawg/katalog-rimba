# Mengaktifkan login Google di Rimba

Integrasi memakai callback OAuth Laravel untuk memverifikasi Google, kemudian membuat sesi pelanggan melalui Better Auth. Akun, pesanan, dan undangan tetap terhubung ke ID pelanggan Laravel yang sama. Tombol **Lanjutkan dengan Google** selalu ditampilkan pada `/login` dan `/register`. Tombol aktif setelah fitur diaktifkan dan kedua kredensial terisi; sebelum itu tombol nonaktif disertai pesan untuk menggunakan email. Halaman admin tidak menyediakan login Google. Lihat juga [panduan Better Auth](better-auth.md).

## 1. Membuat OAuth Client

1. Buka [Google Cloud Console](https://console.cloud.google.com/), lalu buat atau pilih proyek Rimba.
2. Buka **Google Auth Platform → Branding**. Isi nama aplikasi Rimba, email dukungan, serta email kontak pengembang.
3. Pada **Audience**, pilih **External** jika pelanggan berasal dari luar organisasi Google Workspace Anda. Selama pengujian, tambahkan akun Google penguji pada **Test users**.
4. Pada **Clients**, pilih **Create client**, lalu tipe **Web application**.
5. Tambahkan **Authorized redirect URI** untuk pengembangan lokal:

   ```text
   http://localhost:8000/auth/google/callback
   ```

   Untuk hosting, tambahkan alamat HTTPS situs yang sebenarnya dengan akhiran `/auth/google/callback`. Skema, hostname, port, path, dan trailing slash harus sesuai. `localhost` berbeda dari `127.0.0.1`; jangan memakai alamat IP LAN sebagai pengganti callback lokal ini. Akses aplikasi melalui `http://localhost:8000` ketika menguji callback lokal di atas.

6. Simpan Client ID dan Client Secret dari Google. Jangan kirim Client Secret melalui chat, memasukkannya ke source frontend, atau menyimpannya dalam Git. Ikuti permintaan Google untuk konfigurasi/publikasi aplikasi sebelum dipakai pelanggan umum.

Alur ini memakai redirect server, bukan Google One Tap atau popup JavaScript. Authorized JavaScript origins tidak diperlukan untuk alur redirect yang diimplementasikan di sini.

## 2. Mengisi konfigurasi lokal

Isi `.env` pada folder `katalog_rimba` dengan nilai milik Anda:

```dotenv
GOOGLE_LOGIN_ENABLED=true
GOOGLE_CLIENT_ID=CLIENT_ID_DARI_GOOGLE
GOOGLE_CLIENT_SECRET=CLIENT_SECRET_DARI_GOOGLE
GOOGLE_REDIRECT_URI=http://localhost:8000/auth/google/callback
```

Ganti kedua placeholder kredensial dengan nilai asli, lalu jalankan:

```powershell
php artisan config:clear
```

Muat ulang `/login` atau `/register`. Tombol Google akan aktif ketika flag dan kedua kredensial sudah tersedia. Jika hosting menggunakan cache konfigurasi, buat ulang cache konfigurasi pada proses deployment setelah mengisi variabel lingkungan. Tidak ada migrasi database baru yang diperlukan untuk fitur ini; kolom `google_id` sudah tersedia dari migrasi proyek.

## 3. Menguji alur pengguna

Klik **Lanjutkan dengan Google**, pilih akun, dan selesaikan persetujuan. Google mengembalikan pengguna ke callback, kemudian Rimba membuka dashboard.

- Akun Google yang baru pertama kali dipakai membuat akun pelanggan, dengan email terverifikasi. Pengiriman SMTP Rimba tidak diperlukan untuk memverifikasi email yang sudah diverifikasi Google.
- Akun Google yang sudah terhubung masuk ke akun pelanggan yang sama; data pesanan dan undangannya tidak dibuat ulang.
- Jika email sudah terdaftar melalui kata sandi dan belum terhubung ke Google, akun tidak digabung otomatis. Pengguna diarahkan untuk masuk dengan kata sandi atau pemulihan akun. Fitur pertautan akun terautentikasi bukan bagian alur ini.
- Pembatalan, state tidak sesuai/kedaluwarsa, serta kegagalan koneksi Google mengembalikan pengguna ke login tanpa membuat akun.
- Login Google tidak memberikan akses ke guard admin. Password Google tidak pernah diminta atau disimpan oleh Rimba; access token hanya digunakan pada callback, dan tidak disimpan.

State dan verifier PKCE tersimpan pada sesi, dikonsumsi sekali, dan berakhir setelah 10 menit. Callback tidak dicache dan menggunakan `Referrer-Policy: no-referrer`. Ikon G pada tombol memakai SVG dari contoh login di library lokal Rimba dan disajikan melalui `public/assets/google-mark.svg`. Font tombol memakai Google Sans dengan fallback Arial bila font eksternal tidak dapat dimuat.

## Diagnosis

| Gejala | Pemeriksaan |
| --- | --- |
| Tombol Google nonaktif | Pastikan `GOOGLE_LOGIN_ENABLED=true`, Client ID dan Client Secret terisi, lalu bersihkan/buat ulang cache konfigurasi. |
| `redirect_uri_mismatch` | Samakan redirect URI di Google Cloud dan `.env`, termasuk port serta `localhost`/`127.0.0.1`. |
| Akses aplikasi ditolak Google | Periksa Audience, akun penguji, dan status publikasi aplikasi di Google Cloud. |
| Login kembali ke formulir | Mulai ulang lewat tombol Google; jangan memakai ulang callback lama. Periksa cookie sesi (`SameSite=Lax` mendukung callback GET lintas situs), hostname yang sama dari awal sampai callback, dan akses HTTPS server ke endpoint Google. |
| Email sudah terdaftar | Gunakan metode masuk akun lama. Identitas Google tidak ditautkan diam-diam berdasarkan alamat email. |

## Verifikasi pengembang

```powershell
php artisan test --compact tests/Feature/GoogleLoginTest.php tests/Feature/AuthenticationTest.php tests/Feature/EmailOnlyLoginTest.php tests/Feature/CustomerRegistrationPageTest.php
```

Tes menggunakan respons Google yang dimock dan database pengujian. Pengujian dengan akun Google nyata tetap memerlukan OAuth Client milik pemilik aplikasi; kredensial belum tersedia pada saat integrasi disiapkan.

Referensi: [OAuth web server Google](https://developers.google.com/identity/protocols/oauth2/web-server), [OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect), dan [panduan tombol Google](https://developers.google.com/identity/branding-guidelines).
