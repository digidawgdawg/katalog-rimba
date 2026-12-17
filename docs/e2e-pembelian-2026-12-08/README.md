# Uji end-to-end pembelian undangan digital — 8 Desember 2026

Uji dijalankan dengan Playwright (Chromium headless) terhadap `http://0.0.0.0:8000` (server `php artisan serve` lokal, database MariaDB `rimba`). Database dicadangkan sebelum uji.

## Hasil singkat

Alur utama **berhasil dari awal sampai undangan terbit dan dapat dibuka tamu**. Ditemukan **1 error aplikasi** (CSP memblokir font tombol Google) dan **3 catatan UX/konfigurasi**.

| # | Langkah | Hasil | Screenshot |
|---|---|---|---|
| 1 | Buka beranda | Berhasil (HTTP 200) | `01-beranda.png` |
| 2 | Katalog → "Pilih desain" (Warm Narrative) | Berhasil, diarahkan ke `/?tema=warm-narrative#package` | `02-katalog-pilih-desain.png` |
| 3 | Pilih paket Kisah (sebagai tamu) | Berhasil, diarahkan ke halaman **Masuk** — lihat catatan B | `03-pilih-paket.png` |
| 4 | Daftar akun dummy | Berhasil; aplikasi kembali ke halaman Masuk | `04-registrasi.png` |
| 5 | Masuk sebagai pelanggan | Berhasil → `/email/verify` | `05-login-pelanggan.png` |
| 6 | Verifikasi email | Berhasil, memakai tautan bertanda tangan — lihat catatan C | `06-verifikasi-email.png` |
| 7 | Isi form checkout (mempelai, tanggal, WhatsApp, tautan) | Berhasil, pesanan dibuat | `07-form-checkout-terisi.png`, `08-form-checkout.png` |
| 8 | Halaman pembayaran transfer | Berhasil, rekening tujuan tampil | `09-siapkan-pembayaran.png` |
| 9 | Konfirmasi pembayaran dummy (nama pengirim, tanggal, unggah bukti) | Berhasil, status `awaiting_confirmation` | `10-konfirmasi-pembayaran-dummy.png` |
| 10 | Masuk admin (akun admin sementara) | Berhasil | `11-login-admin.png` |
| 11 | Admin → Pesanan → Periksa pembayaran | Berhasil, pesanan tampil "Menunggu konfirmasi admin" | `12-admin-daftar-pembayaran.png` |
| 12 | Admin menyetujui pembayaran | Berhasil, status `paid` ("Lunas") | `13-admin-setujui-pembayaran.png` |
| 13 | Dashboard pelanggan | Berhasil, editor tampil langsung di dashboard | `15-login-pelanggan-lagi.png`, `16-dashboard-pelanggan.png` |
| 14 | Edit undangan (judul, lokasi, jam, peta, salam pembuka) | Berhasil, tersimpan | `17-edit-undangan-terisi.png`, `18-edit-undangan.png` |
| 15 | Terbitkan undangan | Berhasil: "Undangan telah diterbitkan. Tautan siap dibagikan." | `19-panel-terbitkan.png`, `20-terbitkan-undangan.png` |
| 16 | Buka undangan sebagai tamu (mobile 390 px) | Berhasil (HTTP 200) | `21-undangan-publik-tamu.png`, `22-undangan-publik.png` |

Data dummy yang dipakai:

- Pelanggan: "Uji Coba E2E", email `e2e.customer.913521@rimba.test`.
- Mempelai: Raka Pratama & Kirana Larasati.
- Tanggal acara: 12 Juni 2027. WhatsApp: 081234567890.
- Paket: Kisah (Rp299.000).
- Bukti transfer: gambar contoh `hero-couple-small.webp`.

Hasil yang terbit:

- Kode pesanan: `baa2a6f1-5ced-4166-808a-6809883021b2`.
- Undangan: `http://0.0.0.0:8000/u/raka-kirana-913521`.

## Error

### A. CSP memblokir stylesheet font tombol "Lanjutkan dengan Google" (halaman Masuk dan Daftar)

Pesan dari konsol browser, muncul di `/login` dan `/register`:

```
Loading the stylesheet 'https://fonts.googleapis.com/css2?family=Google+Sans:wght@500&display=swap'
violates the following Content Security Policy directive: "style-src 'self' 'unsafe-inline'".
The action has been blocked.
```

- **Status: sudah diperbaiki.** Stylesheet kini hanya dimuat bila login Google aktif, sama dengan kondisi CSP.
- **Penyebab.** `resources/views/components/google-sign-in.blade.php` baris 3 memuat stylesheet dari `fonts.googleapis.com`. CSP di `app/Http/Middleware/SecurityHeaders.php` hanya mengizinkan `style-src 'self' 'unsafe-inline'`.
- **Dampak.** Tombol jatuh ke font Arial. Tidak ada fungsi yang rusak, tetapi browser selalu mencatat error di setiap kunjungan ke halaman Masuk dan Daftar.
- **Perbaikan yang disarankan.** Pilih salah satu:
  - Hapus `<link>` tersebut dan pakai font lokal.
  - Izinkan `https://fonts.googleapis.com` di `style-src` dan `https://fonts.gstatic.com` di `font-src`.

Screenshot: `screenshots/ERROR-csp-google-font-login.png`, `screenshots/ERROR-csp-google-font-register.png`.

![CSP Google font login](screenshots/ERROR-csp-google-font-login.png)

## Catatan (bukan error, tetapi perlu diketahui)

**B. Pembeli baru diarahkan ke halaman Masuk, bukan Daftar.**
Tamu yang mengklik "Pilih Kisah" mendarat di "Masuk ke Rimba" (`03-pilih-paket.png`). Pembeli baru harus menemukan tautan "Belum punya akun? Daftar" di bagian bawah. Setelah mendaftar, mereka dikembalikan lagi ke halaman Masuk dan harus mengetik ulang email dan kata sandi. Ini tiga layar sebelum checkout.

**C. Email verifikasi tidak terkirim di lingkungan lokal.**
`MAIL_MAILER` bernilai `array`, sehingga email verifikasi hanya disimpan di memori. Untuk uji ini, tautan verifikasi bertanda tangan dibuat dengan fungsi yang sama yang dipakai email. Di produksi, pastikan mailer asli (SMTP atau layanan email) sudah dikonfigurasi. Tanpanya pembeli tidak bisa checkout.

**D. Pesanan tidak bisa dihapus selama masih punya konfirmasi pembayaran.**
Foreign key `payment_confirmations_order_id_foreign` tidak memakai `cascade`. Ini hanya berdampak pada pembersihan data uji atau penghapusan manual, bukan pada alur pembeli.

## Kesalahan skrip uji yang sudah diperbaiki (bukan bug aplikasi)

Dua run pertama gagal karena asumsi skrip yang keliru:

1. Skrip langsung membuka tautan verifikasi tanpa masuk terlebih dahulu, padahal rute verifikasi memang mewajibkan login.
2. Skrip mencari tombol setujui di halaman detail, padahal review pembayaran tampil inline di daftar pesanan.
3. Skrip mencari halaman `/edit`, padahal editor tampil sebagai modal di dashboard.

Data dari run yang gagal sudah dihapus.

## Data uji yang masih ada

- Pelanggan `e2e.customer.913521@rimba.test`, beserta pesanan, bukti transfer, dan undangannya, sudah dihapus setelah audit keamanan (tautan `/u/raka-kirana-913521` kini 404).
- Akun admin sementara (`admin.e2e@rimba.test`) sudah dihapus.
- Cadangan database sebelum uji ada di `~/.claude/jobs/614f8150/tmp/e2e/rimba-before-e2e.sql`. Folder ini sementara: salin cadangan ke lokasi permanen jika ingin disimpan.
