# Aset, provenance dan prompt Sage Amour

`../assets.manifest.json` mencatat sembilan entri, dimensi/alpha media WebP, ukuran dan SHA-256. Tujuh media lokal disalin ke bundle; dua entri lain mencatat artwork/layout source.

| Aset | Asal | Pemakaian |
| --- | --- | --- |
| `public/images/demo-couple.webp` | Built-in imagegen, pasangan dewasa fiktif; 960×1200 | Cover dan galeri demo |
| `public/images/demo-walk.webp` | Built-in imagegen, variasi pasangan fiktif sama; 960×1200 | Cerita, galeri dan penutup demo |
| `public/images/eucalyptus.webp` | Built-in imagegen; 720×480, alpha dipertahankan | Daun cat air |
| `public/images/sage-wash.webp` | Built-in imagegen; 600×900, alpha dipertahankan | Sapuan sage agenda |
| `public/images/paper-grain.svg` | Tekstur SVG orisinal Rimba yang digunakan ulang | Butiran kertas, tanpa script/URL luar |
| `public/audio/sage-letter.wav` | Komposisi sintetis Rimba, 16 detik, urutan nada baru | Demo musik lokal |
| `public/video/garden-moments.webm` | Film VP8 dari dua foto demo, 6 detik | Contoh fitur video |
| `src/components/Ornaments.tsx` | Kit ikon garis Rimba dan komposisi eucalyptus | Monogram, heart flourish, ikon agenda/tamu |
| `src/app/globals.css` | Layout/torn edges/motion Sage Amour | Presentasi |

Gambar merupakan hasil sintetis baru, bukan foto nyata pelanggan atau salinan JPG referensi. Status generated tidak menyatakan hak eksklusif terhadap identitas manusia nyata. Rekaman lagu pihak lain, logo AreOne, nama, ayat, nomor kursi dan ketentuan acara pada gambar tidak disalin. Tidak memakai CDN tema lama. Referensi pengguna tidak disertakan sebagai aset hosting.

Font memakai berkas platform Playfair Display SC dan Mazzard. Sertakan lisensi font terkait ketika didistribusikan; Mazzard disediakan pengguna dan izin komersialnya belum diperiksa independen. Tidak mengunduh font baru.

## Prompt yang dipakai melalui built-in imagegen

1. **Foto utama:** original editorial portrait wedding photo of fictional adult Indonesian couple late twenties, seated closely on a weathered garden bench beneath airy flowering vines. Ivory linen shirt/taupe trousers, modest ivory long-sleeved silk gown and small white bouquet. Dappled morning light, eucalyptus garden, sage/cream film grading, natural skin/fabric and realistic hands, three-quarter length. No text/logo/watermark/UI/frame or real-person likeness.
2. **Variasi foto:** preserve fictional identities/clothes from the generated first photograph; stand beside vine-covered wooden arbor, bride holding groom's arm, gentle smiles, white flowers/eucalyptus/old garden gate. Portrait 4:5, soft morning light and sage/cream film grading; no text/logo/UI/collage.
3. **Eucalyptus:** original gracefully curved watercolor branch, rounded silver-dollar leaves, fine sepia stems, muted silver-sage pigment, airy gaps and translucent edges, landscape 3:2. True transparent background; no paper rectangle, flowers, vase, olive fruit, text, logo or shadow.
4. **Wash:** tall irregular pale sage watercolor pool with translucent pigment blooms, pale center for readable dark itinerary, natural deckled/torn edges and alpha around it, portrait 2:3. No leaves, flowers, objects, symbols, frame, words or shadow.

PNG asli tetap berada di generated_images Codex. WebP final sudah disalin ke folder master di workspace sehingga hosting tidak bergantung pada direktori itu. Kompresi memakai sharp existing. Tidak membuat QRIS palsu; rekening demo diberi label larangan transfer.
