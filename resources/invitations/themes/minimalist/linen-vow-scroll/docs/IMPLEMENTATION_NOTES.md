# Catatan implementasi — 11 November 2026

## Audit source dan keputusan

- Panduan Warm Narrative dibaca sebagai acuan kualitas, kontrak config dan keamanan, bukan perintah mengganti tema existing. Flow warm page/bridge, tipe config dan gallery diaudit. Integrasi memakai komponen platform yang sudah ada; tidak mengubah Warm Narrative.
- Instruksi slideshow horizontal dalam panduan lama disesuaikan dengan keputusan pengguna berikutnya: seluruh master memakai native scroll, galeri swipe, dan animasi section. Tidak menambah tombol lanjut/prev di setiap section.
- Validator dan tipe mengikuti kontrak presentasi v1 yang telah dipakai aplikasi, dengan ID Linen Vow sendiri. Komposisi, styling dan aset dibuat baru. Tidak memakai source/aset Insang Kencana sebagai dasar tema.
- Daftar manifest dan metadata backend awalnya memakai susunan extras generik; Linen Vow mempertahankan rundown dan turut mengundang sebagai section terpisah agar sesuai editor pelanggan.
- Renderer baru wajib didaftarkan juga pada allowlist `BundledInvitationRenderer`, selain registry katalog dan builder. Pengujian integrasi sempat gagal sebelum allowlist dilengkapi; sekarang jalur preview aktif.
- Shared reader/gallery CSS memakai `!important`; override dibatasi `.lv-master` agar spacing stationery, foto peek dan native scroll master ini konsisten tanpa mengubah tema lain.
- Artefak thumbnail memakai foto demo asli Linen Vow, ukuran 1080 × 1350. `catalog-cover.html` menggunakan CoverSection sebenarnya tanpa JavaScript, audio atau iframe.
- Warisan marketing mencantumkan layanan WhatsApp/reminder. Master ini memakai fitur berbagi WhatsApp existing; tidak mengklaim membangun scheduler reminder, gateway blast, domain khusus atau pembayaran baru.

## Pemeriksaan

Pengujian `LinenVowIntegrationTest` mencakup registrasi, preview katalog/admin Warisan, edit→draft→simpan→preview, publikasi, RSVP nyata, larangan akses undangan pengguna lain, parameter paket yang tidak menaikkan hak, galeri 35 foto dan schema editor. Pengujian JavaScript memeriksa filter hak, galeri 53 foto tanpa truncation, dua bahasa, seluruh 14 section via React server rendering, sanitasi URL/escaping teks dan media pelanggan kosong.

Typecheck memakai compiler existing tanpa dependensi baru. Build produksi scoped berhasil. Preview, renderer, CSS/JS, enam WebP, thumbnail, audio, video dan kedua font lokal mengembalikan HTTP 200 pada server lokal. Thumbnail serta aset hasil generasi diperiksa sebagai gambar lokal. Footer regression test memeriksa 17 master yang terdaftar pada test tersebut termasuk Linen Vow; ini bukan klaim bahwa jumlah seluruh tema aplikasi hanya 17.

Hasil akhir perintah yang dijalankan:

- Typecheck: 13 source TypeScript, 0 error.
- Build scoped `linen-vow-scroll`: berhasil, termasuk static cover dan thumbnail.
- Pint: lulus pada berkas PHP yang diubah.
- PHPUnit: **32 tes, 1.876 assertion**, seluruhnya lulus (`LinenVowIntegrationTest`, `MinimalisBurgundyIntegrationTest`, `InvitationOpeningTest`, `CatalogPreviewProfileTest`).
- Node: **92 tes**, seluruhnya lulus (`linen-vow-renderer`, `invitation-brand-footer`, `preview-cover-layout`, `section-photos`, `react-invitation-bridge`, `invitation-scroll-gallery`).
- Daftar ekspektasi cover regresi diperbarui untuk Linen Vow serta bentuk cover master baru lain yang sudah terdaftar; tidak mengganti desain cover tema-tema tersebut.

## Batas verifikasi

### Revisi kontrol dan entrance berdasarkan screenshot 11 November 2026

Panel Tampilan contoh dan dua kontrol play mengambang dihapus, termasuk komponen MusicControl, state palet/font demo dan CSS yang tidak digunakan. Bahasa/warna/font tetap mengikuti konfigurasi Laravel; musik tetap mengikuti gesture pembuka, dan kontrol video native di section video tidak dihapus.

Entrance sebelumnya melewatkan elemen yang sudah terlihat saat setup dan terpicu terlalu dekat tepi bawah reader. Sekarang semua elemen visual menunggu opening selesai, dua frame awal, serta posisi minimal 72 px di dalam viewport. Teks memakai 2,2 detik dan foto 2,8 detik dengan easing baru. Hidden tab/modal/video tidak menghabiskan entrance yang tertunda; callback dan frame dibersihkan saat unmount. Reduced Motion/pengaturan mati tetap statis. Pita menjadi gerak satu kali 4,8 detik agar tidak menyisakan loop dekorasi tanpa tombol jeda.

Verifikasi revisi: typecheck 13 source / 0 error, build scoped berhasil, **37 tes JavaScript** dan **4 tes PHP / 118 assertion** lulus. Pengujian baru mereproduksi panel/tombol yang menghalangi serta entrance cover, pemicu tepi viewport, pause dan cleanup. Bundle JS yang disajikan HTTP cocok dengan hash hasil build; CSS/JS HTTP 200, durasi 2,2/2,8 detik tersedia dan selector toolbar lama sudah tidak ada. Pemeriksaan visual browser revisi ini belum dilakukan.

Chrome DevTools MCP tidak tersedia. Inspector browser terdahulu timeout di CDP; percobaan peluncuran browser headless ditolak sistem persetujuan otomatis. Karena itu, screenshot viewport dan perilaku scroll/drag/fokus/gerak pada browser nyata belum dapat dinyatakan lulus. React server rendering dan HTTP 200 membuktikan komponen dan aset tersedia, bukan menggantikan QA visual desktop/mobile.

Video demo merupakan film foto 6 detik dari aset sendiri dan musik merupakan frase sintesis 24 detik. Keduanya ilustrasi lokal. Pelanggan tetap mengunggah media mereka sendiri; tidak ada data pelanggan yang diisi dengan foto/audio demo secara diam-diam.
