# Asal-usul aset Linen Vow

Sumber kebenaran teknis: [`../assets.manifest.json`](../assets.manifest.json). Manifest berisi prompt lengkap `image_gen` bawaan, path PNG sumber, ukuran, transparansi, hash sumber/delivery dan byte. Enam gambar dibuat baru untuk master ini. Tidak mengambil foto atau dekorasi dari gambar referensi pengguna maupun template eksternal.

| Aset delivery | Fungsi | Asal/status |
|---|---|---|
| `images/linen-paper-v1.webp` | Tekstur linen ivory halus | AI generated, PNG asli di `assets/generated` |
| `images/cocoa-ribbon-v1.webp` | Pita silk cocoa, alpha transparan | AI generated, PNG asli di `assets/generated` |
| `images/linen-couple-v1.webp` | Sampul dan foto pasangan demo | AI generated; dewasa fiktif, bukan pelanggan |
| `images/linen-moment-v1.webp` | Momen landscape/cerita dan poster video demo | AI generated; pasangan fiktif yang sama |
| `images/linen-bride-v1.webp` | Portrait mempelai wanita demo | AI generated; bukan foto testimoni |
| `images/linen-groom-v1.webp` | Portrait mempelai pria demo | AI generated; bukan foto testimoni |
| `audio/linen-notes.wav` | Musik ilustratif original, 24 detik | Sintesis harmonik deterministic pada build-assets.mjs; tanpa rekaman pihak ketiga |
| `video/linen-film.webm` | Film foto ilustratif, 6 detik VP8/WebM | Foto Linen Vow sendiri; encoder finite-container mengikuti pipeline proyek yang sudah ada |
| `catalog-preview.jpg` | Foto thumbnail, 1080 × 1350 | Turunan linen-couple-v1; catalog-cover.html merender komponen cover asli |
| `catalog-thumbnail.jpg` (hasil bundler) | Thumbnail katalog/admin | Resize/fill tanpa distorsi oleh pipeline thumbnail existing |
| `icon.png` | Logo footer | Logo Rimba existing, bukan hasil generasi ulang |
| Garis benang SVG | Ornamen tipis | Path original pada Stationery.tsx, tanpa aset eksternal |
| Font judul dan body | Playfair Display SC dan Mazzard | Font lokal proyek existing; status hak pakai mengikuti dokumen proyek/pemilik |

WebP enam gambar berjumlah **310.420 byte**. Pita telah diperiksa mempunyai alpha dengan pixel transparan. PNG resolusi sumber tidak dibutuhkan browser produksi. `build-assets.mjs` dapat mereproduksi WebP, WAV, WebM serta thumbnail dari sumber lokal, tanpa unduhan eksternal dan tanpa API key. Film demo adalah montase foto, bukan rekaman pernikahan nyata; pelanggan dapat memakai video mereka melalui editor sesuai paket. Aset AI tidak dinyatakan memiliki lisensi pihak ketiga tertentu; provenance generasi dicatat apa adanya.
