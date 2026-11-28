# Audit dan batas implementasi

Tanggal 4 November 2026. Referensi sumber adalah folder Warm Narrative lengkap di `resources/invitations/themes/adat/warm-narrative`; ZIP direktori kosong tidak digunakan. Package, config, halaman utama/preview/rimba, CSS/layout, API RSVP, pemetaan section, komponen cover/event/galeri/form/musik dan dokumentasi sumber diperiksa. Tidak menggunakan Insang Kencana sebagai referensi kode, visual, aset atau dokumentasi.

## Temuan yang menentukan implementasi

- Aplikasi sudah memiliki renderer React produksi yang dibundel ke Laravel. Master baru mengikuti alur tersebut, bukan menambah server Next pada port lain.
- Mesin Warm memakai snapping/gulir. Core slideshow bersama yang sudah ada dipakai kembali dengan tambahan props opsional untuk label ID/EN, arah transisi dan jeda opening; default lama tetap kompatibel. Bundle master lain tidak diganti.
- Warm bergantung pada sebagian aset CDN dan lagu demo. Master baru tidak menggunakannya; tiga gambar baru lokal dibuat khusus dan audio kosong secara default.
- Galeri Warm pada workspace ini sudah tidak dibatasi lima foto. Master baru juga memakai seluruh daftar yang telah disaring Laravel.
- Import bridge/shared tersedia di workspace. Tidak dibutuhkan mock fetch/RSVP yang mengembalikan sukses palsu.
- Backend sudah menyaring fitur premium dan mengelola media, RSVP, autentikasi serta publikasi. Digunakan langsung agar tidak membuat aturan paket tandingan di JavaScript.
- Root aplikasi tidak memiliki instalasi Vite/node_modules aktif. Builder existing memakai toolchain runtime privat Warm yang terpasang: Next 16.2.6, React 19.2.4, TypeScript, Tailwind 4. Paket sumber Warm mencantumkan Next 16.2.5; versi compiler yang dipakai diverifikasi dari runtime, bukan diasumsikan.
- Source/aplikasi PHP berjalan dengan PHP 8.4.15, Laravel 13.39.0. Paket/dependensi utama tidak diubah.

## Verifikasi aktual

Tes terfokus master: 8 tes PHP / 142 assertions lulus; 13 tes JavaScript master lulus. Meliputi pilih/edit/simpan/terbit untuk tiga kombinasi hak paket, RSVP, isolasi pelanggan, expired invitation, gallery 15/25/35, sanitasi URL/CSS, media kosong/gagal, label ID/EN, lightbox swipe dan acknowledgement form. Typecheck 14 file TypeScript master beserta import shared: 0 error. Build renderer produksi dan cover statis berhasil. Pemeriksaan HTTP lokal preview, katalog, renderer, thumbnail dan gambar: 200.

Suite aplikasi lengkap: 367 tes PHP / 3378 assertions dan 131 tes JavaScript lulus. Laravel Pint lulus. Semua 62 file source Warm Narrative dibandingkan dengan baseline SHA-256 awal tugas: tidak ada yang berubah. Pemeriksaan screenshot baru belum berhasil: Chrome headless dengan profil terisolasi dan sandbox normal gagal menjalankan GPU process (0xC0000022), lalu berhenti dengan `GPU process isn't usable`. Chrome DevTools MCP tidak tersedia. Tidak mematikan sandbox, tidak mengarang screenshot, dan tidak menyatakan pengujian gesture pada perangkat nyata sudah selesai. Penilaian visual akhir 320/390/768/1440 px tetap perlu dilakukan pada browser yang bisa berjalan.

Tidak ada script lint frontend existing. Pemeriksaan tipe, unit/integrasi, build, URL/aset dan Laravel Pint digunakan; tidak menambahkan linter/dependensi diam-diam. `npm run build` root tetap memerlukan instalasi Vite root yang terpisah dari builder renderer.

## Trade-off yang disengaja

- Burgundy/ivory dari visual pengguna menggantikan hijau default prompt hanya untuk master baru. Warna/font website katalog tetap dipertahankan.
- Tidak menyertakan lagu dan font binaries baru untuk menghindari asal lisensi yang tidak jelas. Font sistem memakai fallback; ini berarti bentuk huruf bisa sedikit berbeda antarperangkat.
- Gift tidak memakai nomor rekening dummy saat katalog. Slide aktif ketika pelanggan benar-benar mengisi rekening.
- Wishes merupakan kanal pesan privat ke pasangan lewat RSVP, bukan feed publik tanpa moderasi/izin.
- Schema memakai kontrak aplikasi yang nyata. Data referensi seperti nomor telepon atau diet tidak ditambahkan jika tidak ada field/validasi/penyimpanan backend.
- Edit konfigurasi publik tidak otomatis membuat hak premium. Server memutuskan data/fungsi yang dikirim menurut snapshot pesanan.
- Sesi iframe maksimal delapan jam dan transport maksimal 1 MiB bukan pengganti kuota foto. Daftar foto memuat URL, bukan file base64.

## Hosting dan pengembangan berikutnya

Unggah Laravel dan bundle `public/assets/renderers/modern-editorial-slideshow`, siapkan database/media serta environment seperti aplikasi yang sudah ada. Runtime Node privat tidak dibutuhkan untuk melayani master yang sudah dibangun. Toolchain terpasang tetap dibutuhkan bila ingin membangun ulang sumber. Jangan menempatkan credentials atau source private di document root.

Sisa pekerjaan platform yang tidak dijanjikan master: moderasi/daftar ucapan publik, mapping subdomain/custom domain, integrasi WhatsApp otomatis dan instalasi toolchain produksi yang dapat direproduksi dari checkout bersih. Pengujian visual/perangkat nyata tetap diperlukan karena keterbatasan browser di atas.
