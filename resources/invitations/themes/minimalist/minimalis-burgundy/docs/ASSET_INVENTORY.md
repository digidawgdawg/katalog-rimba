# Inventaris dan asal aset

Data mesin lengkap, ukuran, dimensi, transparansi dan SHA-256 ada di `../assets.manifest.json`. Tidak ada aset, rekaman, font atau foto dari `noir-vow.zip` yang disalin. Foto dan nama pasangan pada screenshot pengguna tidak dijadikan konten pelanggan.

| Aset | Format / ukuran | Fungsi | Sumber / status |
| --- | --- | --- | --- |
| `public/images/burgundy-botanical.webp` | WebP transparan, 650 x 898, 127558 byte | Sudut bingkai dan amplop | Dibuat imagegen khusus tugas ini, 5 November 2026; `generated` |
| `public/images/demo-couple.webp` | WebP, 960 x 1200, 121974 byte | Foto pasangan ilustratif pada katalog | Aset imagegen orisinal Rimba dari tugas 4 November; `generated` |
| `public/images/demo-rings.webp` | WebP, 960 x 1200, 71820 byte | Detail ilustratif cerita/galeri | Aset imagegen orisinal Rimba; `generated` |
| `public/images/rose-backdrop.webp` | WebP, 960 x 1440, 93312 byte | Atmosfer desktop di luar panel undangan | Aset imagegen orisinal Rimba; `generated` |
| `public/audio/ivory-waltz.wav` | PCM mono, 16000 Hz, 16 detik, 512044 byte | Audio demo yang dapat diputar/jeda | Sintesis orisinal dari `build-demo-media.mjs`; bukan rekaman dari referensi; `generated` |
| `public/video/paper-memories.webm` | VP8/WebM, 480 x 600, 24 frame, 6 detik, 429516 byte | Film ilustratif lokal untuk mencoba fitur video | Montage orisinal dari dua foto demo dengan gerakan crop; `generated` |
| `src/components/Stationery.tsx` | SVG inline + HTML, seal viewBox 100 x 110 | Segel, inisial dan bingkai | Geometri source orisinal; `owned` sebagai kode aplikasi |
| `src/app/globals.css` | CSS responsif | Lipatan amplop, surat, emboss, polaroid, texture/depth dan transisi | Source orisinal; `owned` sebagai kode aplikasi |

Status generated mencatat asal, bukan klaim lisensi stok/CC atau eksklusivitas yang tidak tersedia. Output imagegen mengikuti ketentuan layanan pembuatannya. Komposisi audio dan kode montage ditulis untuk tugas ini; tidak mengambil rekaman lagu atau video pihak lain. Musik hanya mulai setelah gesture; video tidak autoplay. Foto demo selalu diberi penanda ilustratif dan tidak disalin ke media pelanggan.

File WebM dibuat tanpa menambahkan encoder/dependensi: Sharp yang sudah terpasang menghasilkan frame foto VP8 dan script membungkusnya ke container WebM. Format mengacu pada [spesifikasi container WebP](https://developers.google.com/speed/webp/docs/riff_container) dan [panduan container WebM](https://www.webmproject.org/docs/container/). Tes memeriksa struktur dan mendekode frame awal/akhir melalui decoder native; pengujian playback browser terhambat lingkungan dan tidak dinyatakan sudah selesai.

Font default memakai Georgia/Arial/fallback sistem tanpa mendistribusikan binary baru. Pilihan Playfair Display SC pada preview/editor menggunakan file lokal platform yang sudah ada. Asal/ketentuan font platform tidak diubah oleh master ini.

Fallback media pelanggan kosong/gagal adalah bingkai/monogram aksesibel, bukan foto pasangan lain. Jika dekorasi gagal, ia disembunyikan dan teks tetap tersedia. Semua gambar memiliki rasio/bingkai yang stabil; media contoh lokal disajikan dari origin Laravel.
