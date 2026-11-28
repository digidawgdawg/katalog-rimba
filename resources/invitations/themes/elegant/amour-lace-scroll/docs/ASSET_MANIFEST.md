# Aset Amour Lace

Manifest teknis: [`../assets.manifest.json`](../assets.manifest.json), dengan prompt lengkap, alat generasi, path PNG, dimensi, byte, status sumber dan SHA-256. Seluruh tujuh gambar dibuat memakai **image_gen bawaan**; tidak memakai CLI/API key, mengunduh gambar contoh atau menyalin aset referensi.

| Delivery (public/) | Fungsi | Sumber/status |
|---|---|---|
| `images/amour-paper-v1.webp` | Kertas cotton ivory | AI generated; PNG di `assets/generated/amour-paper-v1.png` |
| `images/amour-lace-v1.webp` | Renda sudut, alpha transparan | AI generated; PNG sumber dipertahankan |
| `images/amour-estate-v1.webp` | Sketsa manor fiktif, alpha transparan | AI generated; ornamen, bukan foto lokasi asli |
| `images/amour-couple-v1.webp` | Foto pasangan ilustratif | AI generated; dewasa fiktif, bukan klien/testimoni |
| `images/amour-moment-v1.webp` | Foto penutup/cerita/poster | AI generated, referensi identitas dari amour-couple-v1 |
| `images/amour-bride-v1.webp` | Portrait mempelai wanita demo | AI generated, referensi identitas dari amour-couple-v1 |
| `images/amour-groom-v1.webp` | Portrait mempelai pria demo | AI generated, referensi identitas dari amour-couple-v1 |
| `audio/amour-notes.wav` | Frase musik ilustratif 24 detik | Sintesis harmonik original proyek; tanpa rekaman pihak ketiga |
| `video/amour-film.webm` | Film foto 6 detik | Foto Amour Lace sendiri, finite VP8 container dari pipeline existing |
| `catalog-preview.jpg` | Foto thumbnail 1080 × 1350 | Turunan foto pasangan sendiri |
| `catalog-thumbnail.jpg` (hasil bundler) | Thumbnail katalog/admin | Pipeline resize/fill existing, tanpa distorsi |
| `icon.png` | Logo footer Rimba | Aset brand existing; tidak digenerasi ulang |
| Thread, hearts, ribbons | Ornamen SVG/CSS | Kode original di Stationery.tsx dan stylesheet |
| Font | Playfair Display SC dan Mazzard | Aset lokal existing; hak penggunaan mengikuti proyek/pemilik |

Total tujuh WebP: **927.718 byte**. Kedua gambar dekoratif transparan diperiksa alpha pada pipeline. Sumber PNG beresolusi lebih besar disimpan lokal dan tidak ikut diunduh browser. `build-assets.mjs` mereproduksi media dan thumbnail tanpa koneksi luar. Semua delivery yang dipakai produksi disalin ke `public/assets/renderers/amour-lace-scroll`; tidak ada ketergantungan ke direktori generated_images milik alat.

Status AI generated dicatat sebagai provenance, bukan klaim lisensi stock pihak ketiga tertentu. Foto, venue, rekening dan alamat preview bersifat ilustratif. Pelanggan tetap menggunakan foto/audio/video mereka sendiri melalui editor; tidak ada fallback demo tersembunyi pada media pelanggan kosong.
