# Pekerjaan Rimba

## Renderer Warm Narrative asli pada Laravel

- [x] Pakai tampilan React asli dari port 3101 untuk katalog, preview admin, editor pelanggan, dan undangan terbit.
- [x] Sinkronkan data edit sementara tanpa me-reload animasi; RSVP terhubung ke route Laravel dengan CSRF dan pemeriksaan origin/window/channel.
- [x] Tambahkan nama lengkap, orang tua, hashtag/kutipan dan penanganan tanggal/foto/peta kosong; pertahankan batas paket serta akses privat.
- [x] Typecheck runtime Next.js lulus dan endpoint renderer/katalog HTTP 200. Rincian pengujian dan startup ada di README.
- Belum diverifikasi: deployment produksi, interaksi browser menyeluruh dan terjemahan semua teks statis tema. Enam renderer lain belum diaktifkan seperti Warm Narrative.

## Integrasi koleksi digitalrimba, 3 November 2026

- [x] Hubungkan tujuh tema lokal dengan katalog, editor, preview, publikasi, data pelanggan, serta RSVP Laravel/MySQL.
- [x] Sinkronisasi melalui admin/Artisan tanpa menimpa pengaturan admin atau menggandakan desain setelah perubahan slug.
- [x] Sediakan API publik versi pertama dengan snapshot paket, penolakan draf/akses kedaluwarsa, validasi RSVP, dan rate limit pembacaan/penulisan terpisah.
- [x] Hubungkan loader, metadata, RSVP, dan router tujuh source tema React; kegagalan backend tidak memakai data demo.
- [x] 290 tes PHP / 2.242 assertion dan 200 tes JavaScript lulus; tujuh preview/sampul HTTP 200 pada MySQL lokal; Pint dan kompilasi Blade selesai.
- Batas verifikasi: adapter Blade merupakan adaptasi palet/ornamen, bukan salinan semua animasi React. Production build/typecheck/deployment React belum diperiksa. MySQL tes terisolasi belum tersedia; browser uji ditolak kebijakan persetujuan otomatis. Rincian ada di README.

Status: fondasi dan alur utama telah diimplementasikan. Situs belum dipublikasikan dan belum dinyatakan siap produksi.

## Persiapan

- [x] Periksa proyek dan baca aturan lokal.
- [x] Laravel Boost terpasang; panduan dan skill Codex terpasang/dibaca.
- [x] Siapkan Git lokal pada branch feature/rimba-platform; belum membuat remote atau push.
- [x] Konfigurasikan MySQL 8.0.30 lokal pada 127.0.0.1:3307 dengan data dan kredensial khusus proyek.
- [x] Pisahkan database rimba dan rimba_testing; jalankan migrasi serta seeder katalog.
- [x] Salin logo dan Mazzard M Regular/Medium/SemiBold ke aset lokal.
- [ ] Pasang dependensi npm, buat package-lock.json, dan jalankan build Tailwind/Vite. Unduhan tidak tersedia dari sesi agen.

## Aplikasi yang sudah diimplementasikan

- [x] Akun email, verifikasi email, pemulihan kata sandi, login/logout dan pembatasan percobaan.
- [x] Login Google dinonaktifkan sementara sesuai arahan terbaru: tombol tersembunyi dan endpoint tidak bisa dipakai, walaupun kredensial tersedia. Kode OAuth dan tes keamanannya dipertahankan untuk penggunaan opsional di masa depan.
- [x] Beranda, katalog, filter kategori/populer, pagination enam tema per halaman.
- [x] Enam varian template sementara dengan preview langsung dan pilihan tema yang dibawa ke paket/checkout.
- [x] Checkout tervalidasi, link unik, nominal dari server dan snapshot paket.
- [x] Lewati pembayaran sementara melalui konfigurasi lokal: checkout menuju dashboard, pesanan preview/pending dapat diedit pemilik, tanpa menandainya lunas atau membuat charge. Pengaktifan pembayaran kembali memulihkan kewajiban pembayaran.
- [x] Kode QRIS Midtrans, verifikasi signature dan pemeriksaan status server, webhook idempoten, status pesanan dan struk privat; diuji dengan HTTP fake, bukan transaksi sandbox nyata.
- [x] Dashboard pelanggan, editor, draf, preview privat, publikasi/unpublish dan masa aktif sejak publikasi pertama.
- [x] Galeri privat, kuota foto, unggahan musik/video sesuai paket, penghapusan file dan pembatasan akses antar akun.
- [x] Bahasa undangan ID/EN, kalender acara, countdown, rekening hadiah, cerita dan sesi resepsi sesuai paket.
- [x] Personalisasi warna/font, loading, animasi, turut mengundang dan rundown sesuai paket.
- [x] RSVP dan ucapan dengan pengelolaan oleh pemilik.
- [x] Admin paket, tema, konten beranda, FAQ, ulasan asli, kontak, pelanggan dan pesanan.
- [x] Pisahkan portal /admin/login dan /admin dari login/dashboard pelanggan, dengan guard, layout, sidebar serta logout khusus. Uji isolasi login/logout, penolakan kredensial lintas area, dan pembatasan percobaan admin.
- [x] Admin katalog musik dan pilihan musik katalog pada editor.
- [x] Perintah terminal rimba:admin untuk pembuatan/promosi admin tanpa kata sandi bawaan.
- [x] Start-Rimba.ps1 mengikuti koneksi database `.env`; nyalakan MySQL Laragon terlebih dahulu. Database aplikasi dipindahkan ke port 3306 pada 30 Oktober 2026, diverifikasi 16 tabel dengan checksum serta jumlah baris, dan endpoint publik/login merespons HTTP 200.

## Verifikasi terakhir, 30 Oktober 2026

- [x] PHPUnit setelah arahan visual terbaru dan alur pelanggan: 84 tes, 534 assertion, lulus. Beranda memakai navbar ringkas, foto hero AI dengan satu headline, benefit tanpa gambar, ulasan bergantian, pengantar katalog, dan footer hijau gelap. Checkout menampilkan validasi lokal di bawah kolom dan mempertahankan isian; dashboard tidak menawarkan pembuatan undangan tambahan.
- [x] PHPUnit MySQL pada rimba_testing: 59 tes, 292 assertion, lulus (exit code 0).
- [x] Pint dijalankan untuk file PHP yang berubah.
- [x] Pemeriksaan sintaks JavaScript melalui node --check lulus.
- [x] Jalankan workflow Taste dan bandingkan render pada desktop/tablet/mobile: 0 FAIL / 2 WARN pada inspector final dengan pengecualian yang mengikuti permintaan pengguna. Teks utama 16 px, caption minimal 13 px, tidak ada layar kosong berulang, dan indikator paket tablet tidak menampilkan NaN. Artefak serta kritik berada di storage/screenshots/taste; lint statis sumber mentah tidak disembunyikan.
- [x] Kompilasi cache Blade lulus.
- [x] Kredensial .env, konfigurasi root MySQL dan datadir tidak termasuk berkas Git.
- [ ] Build Vite: gagal karena vite/dependensi npm belum terpasang.
- [x] Review browser pada 27 kombinasi halaman/viewport: 12 halaman publik/login dan 15 render checkout/dashboard/ulasan dari fixture pengujian HTTP terisolasi. Pergantian ulasan setiap 3,5 detik, penghentian pada reduced motion, kontrol manual, pengantar katalog, ringkasan checkout, dan pencegahan submit ganda terverifikasi. Tidak ada overflow atau exception JavaScript; foto hero aktif berhasil dimuat pada semua halaman. Pembatalan permintaan gambar saat penggantian viewport dicatat terpisah dari kegagalan aset. Kontras teks footer minimal 10,09:1. Menu mobile juga diperiksa secara visual.
- [ ] Uji browser end-to-end dashboard/editor setelah login, navigasi keyboard menyeluruh, dan pemeriksaan aksesibilitas lebih lengkap. Render checkout/dashboard sudah diperiksa memakai data uji SQLite; ini tidak menggantikan pengujian login nyata. Sesi pribadi Brave tidak disalin.

## Ketergantungan dan pekerjaan sebelum peluncuran

- [ ] Konfigurasikan serta uji email transaksional nyata.
- Google OAuth ditunda dan bukan syarat peluncuran login email/kata sandi. Pengaktifan serta pengujian nyata hanya dilanjutkan jika diminta kembali.
- [ ] Daftarkan merchant perorangan, aktifkan QRIS dan uji sandbox/produksi terkontrol.
- [ ] Tetapkan penyedia dan implementasikan WhatsApp reminder/blast serta pengelolaan penerimanya untuk Warisan. Pengiriman otomatis belum dibuat/diaktifkan.
- [ ] Isi kontak layanan pelanggan dan akun media sosial.
- [ ] Verifikasi alur unggahan pada konfigurasi PHP/hosting yang nyata.
- [ ] Finalisasi batas file, refund, privasi, ketentuan layanan, upgrade dan perpanjangan.
- [ ] Pilih domain/hosting dengan biaya dan kemudahan pengelolaan yang seimbang.
- [ ] Konfigurasikan produksi HTTPS, storage, email, backup/pemulihan, scheduler/worker bila diperlukan, dan pemantauan.
- [ ] Uji seluruh alur di browser pada produksi sebelum peluncuran.

Tidak ada pembayaran nyata, akun layanan eksternal, domain, atau hosting yang dibuat. Detail konfigurasi dan cara menjalankan ada di SETUP-STATUS.md.
