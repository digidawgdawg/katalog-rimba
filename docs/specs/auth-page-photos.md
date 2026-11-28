# Foto halaman login dan daftar

Admin mengatur foto login dan daftar secara terpisah melalui menu Pengaturan → Login & daftar, menggunakan tata letak dan komponen dashboard yang sudah ada. Setiap bagian menampilkan foto tersimpan, unggahan baru dengan pratinjau sebelum disimpan, tautan halaman publik, serta pilihan kembali ke foto bawaan. Perubahan satu halaman tidak mengubah halaman lainnya atau foto beranda.

Foto menerima JPG, PNG, WebP maksimal 2 MB, dimensi maksimal 6000 × 6000. Validasi dilakukan di server; metadata pribadi dibersihkan dengan PhotoMetadata yang sudah tersedia. File memakai nama acak di storage privat dan hanya foto yang sedang digunakan dapat disajikan lewat endpoint gambar terbatas. Penggantian/reset mempertahankan foto lama apabila penyimpanan gagal dan membersihkan file lama setelah pengaturan berhasil disimpan. Tidak ada pengubahan URL file atau path dari input browser.

Hanya sesi admin terverifikasi dengan MFA dapat mengganti/reset. Semua mutasi menggunakan CSRF dan batas unggahan yang sudah ada. Tidak ada perubahan pada alur autentikasi, foto admin, atau fitur foto undangan pelanggan. Tanpa unggahan atau ketika file tidak tersedia, halaman tetap menggunakan aset bawaan. Pengaturan berlaku pada kedua bahasa; tata letak login/daftar saat ini dipertahankan.

Verifikasi: tes unggahan/reset/validasi/otorisasi/pemisahan halaman/metadata/path/rollback, pemeriksaan formulir admin dan login/daftar di browser desktop serta ponsel, lalu tes regresi auth dan pengaturan beranda.

## Penggunaan

Buka **Dashboard admin → Pengaturan → Login & daftar** (`/admin/auth-pages`). Pilih foto pada halaman yang ingin diperbarui, periksa pratinjau lalu tekan **Simpan foto login** atau **Simpan foto daftar**. Setelah foto khusus tersimpan, tombol **Gunakan foto bawaan** tersedia pada bagian tersebut. Tidak memerlukan migrasi database baru; pengaturan memakai SiteSetting yang sudah ada.

## Hasil verifikasi, 25 November 2026

- 94 tes terkait lulus, 926 assertion: mencakup fitur baru serta regresi pengaturan beranda, navigasi admin, MFA, formulir pelanggan dan header keamanan.
- Sembilan tampilan browser pada lebar 375, 768, 1440 piksel diperiksa; pratinjau sebelum simpan, pemisahan foto, status perubahan belum disimpan dan penolakan format tidak didukung juga diuji. Browser memakai fixture hasil render aplikasi dan CSP aplikasi; penyimpanan/reset diuji lewat request Laravel dengan database/storage fixture.
- Build produksi dan Pint lulus. Bukti lokal berada pada `storage/framework/testing/auth-photos-regression-final.log`, `auth-photos-build-final.log`, serta `auth-page-photos/browser-review.json` dan screenshot di folder yang sama. Suite seluruh proyek tidak diulang untuk fitur ini; temuan UI/aset di luar lingkup dari audit sebelumnya tidak ditutup oleh hasil tersebut.
