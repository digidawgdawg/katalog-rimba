# Verifikasi dua langkah admin

Implementasi perbaikan T1 memakai primitif OTP dari `@better-auth/utils` yang sudah terpasang bersama Better Auth. Algoritme tidak dibuat ulang. Guard admin Laravel tetap terpisah dari pelanggan; sesi admin penuh hanya dibuat setelah password dan kode autentikator atau kode pemulihan benar.

- TOTP enam digit, periode 30 detik, toleransi satu langkah; counter terakhir disimpan di bawah row lock untuk menolak replay termasuk antar-window.
- Password tervalidasi membuat konteks tantangan lima menit yang terikat ID dan fingerprint password. Secret setup di konteks sesi dienkripsi.
- Secret pengguna dienkripsi Laravel; delapan kode pemulihan acak 128-bit disimpan sebagai hash dalam kolom terenkripsi. Kode pemulihan dikonsumsi satu kali secara atomik.
- Semua rute admin, termasuk feed read-only, mewajibkan proof MFA yang sesuai password dan secret terkini. Sesi lama tanpa MFA perlu login ulang. Pembatalan/logout tidak mematikan sesi pelanggan.
- Setup melalui browser tersedia di lokal/pengujian. Produksi tanpa secret yang diprovisi menolak login; owner memprovisi melalui terminal privat, lalu membuktikan kode di login pertama. Secret tidak dikirim ke pembuat QR eksternal.
- Kode pemulihan ditampilkan sekali setelah setup. Reset oleh operator membutuhkan akses CLI, menonaktifkan sesi MFA lama dan mengharuskan provisioning/setup kembali.
- Tes fitur bisnis menggunakan helper eksplisit untuk admin yang sudah melewati MFA. Tes autentikasi memakai kedua tahap HTTP yang sebenarnya; tidak ada bypass MFA berdasarkan environment pada middleware otorisasi.

Validasi mencakup password saja belum memberi akses, setup/konfirmasi, kode salah/kedaluwarsa/replay, kode pemulihan sekali pakai, role/password berubah, expiry tantangan, session fixation, pembatasan percobaan, produksi tanpa provisioning, serta pemisahan sesi admin/pelanggan.
