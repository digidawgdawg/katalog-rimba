# Status autentikator admin Rimba

Fitur autentikator/OTP admin telah dihapus pada 25 November 2026 atas permintaan pemilik. Admin kini masuk melalui `/admin/login` dengan email dan kata sandi, kemudian langsung menuju dashboard.

Halaman OTP dan kode pemulihan serta perintah provisioning/reset sudah tidak tersedia. Pembatasan percobaan login, role admin, status email, perlindungan sesi dan batas waktu tidak aktif tetap berlaku. Login pelanggan tetap terpisah.

Kolom MFA lama dipertahankan sebagai data kompatibilitas, tetap terenkripsi dan tersembunyi. Tantangan MFA lama di sesi dibersihkan saat login/logout. Panduan aktif ada di [dokumentasi autentikasi](better-auth.md) dan [README](../README.md).
