# Aset Ivory Bloom

Inventaris mesin, dimensi dan SHA-256 berada di `../assets.manifest.json`. Seluruh media contoh berada di master dan disalin ke bundle publik saat build. Foto/aset pada gambar referensi tidak disalin.

| Filename | Format / dimensi | Transparan | Byte | Fungsi dan asal |
| --- | --- | --- | ---: | --- |
| `public/images/ivory-vase.webp` | WebP, 960 x 1200 | Tidak | 46862 | Still life cover, dibuat imagegen khusus tugas ini |
| `public/images/ivory-stationery.webp` | WebP, 960 x 1200 | Tidak | 206448 | Pembatas menuju RSVP, dibuat imagegen khusus tugas ini |
| `public/images/demo-couple.webp` | WebP, 960 x 1200 | Tidak | 100652 | Varian monokrom dari foto pasangan fiktif orisinal demo Rimba |
| `public/images/demo-rings.webp` | WebP, 960 x 1200 | Tidak | 51230 | Varian monokrom dari foto detail cincin orisinal demo Rimba |
| `public/audio/ivory-waltz.wav` | PCM mono 16000 Hz, 16 detik | — | 512044 | Komposisi sintetis orisinal dari generator media Rimba; bukan lagu dari referensi |
| `public/video/paper-memories.webm` | VP8/WebM, 480 x 600, 6 detik | Tidak | 376490 | Montage yang dibangun ulang dari foto lokal monokrom master ini |
| `src/components/Ornaments.tsx` | SVG inline: bloom 130 x 180, venue 360 x 190 | Ya | Lihat manifest | Monogram, bunga garis, flourish dan sketsa arsitektur; kode orisinal |
| `src/app/globals.css` | CSS responsif | — | Lihat manifest | Kertas, photo blend, layout, tipe dan gerak; kode orisinal |

Status `generated` mencatat output imagegen/sintesis orisinal, bukan klaim lisensi stok, CC atau eksklusivitas pihak ketiga yang tidak tersedia. Ketentuan output gambar mengikuti layanan yang digunakan untuk pembuatannya. Kode geometri ditulis untuk proyek dan dicatat sebagai `owned`. Tidak ada aset, lagu atau font binaries dari Warm Narrative/Insang Kencana yang disalin.

Playfair Display SC dan Mazzard memakai berkas platform yang sudah ada (`/assets/fonts/...`); master tidak mendistribusikan salinan font baru atau mengubah asal lisensinya. Palatino/Georgia merupakan fallback sistem.

Foto demo hanya diberikan mode katalog/admin. Media pelanggan yang kosong/gagal memakai bingkai/monogram atau empty state aksesibel. Dekorasi tidak membawa identitas penting; nama, tanggal, lokasi, rekening dan ucapan tetap HTML yang dapat diedit. Gambar memiliki rasio tetap dan lazy loading; cover kritis dimuat lebih awal. Video/audio tidak dimuat sebagai autoplay.
