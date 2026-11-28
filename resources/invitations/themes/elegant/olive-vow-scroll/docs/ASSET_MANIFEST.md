# Aset Olive Vow

`../assets.manifest.json` mencatat semua delapan entri dengan ukuran dan SHA-256. Enam media distribusi berada di `public/`; dua entri lainnya mencatat artwork CSS/komponen. Build menyalin media ke `public/assets/renderers/olive-vow-scroll`.

| File | Sumber dan status | Fungsi |
| --- | --- | --- |
| `public/images/demo-couple.webp` | Dibuat dengan built-in imagegen untuk Rimba, 5 November 2026; pasangan fiktif | Cover/galeri demo, 960×1200 |
| `public/images/demo-walk.webp` | Variasi pasangan fiktif yang sama lewat built-in imagegen | Cerita/penutup demo, 960×1200 |
| `public/images/olive-branch.webp` | Built-in imagegen, transparansi dipertahankan | Ornamen olive asli, 500×750 |
| `public/images/paper-grain.svg` | SVG turbulence orisinal, tanpa script/URL eksternal | Tekstur kertas |
| `public/audio/green-hour.wav` | Frasa sintetis orisinal Rimba, 16 detik, generator lokal | Musik demo, bukan lagu pada referensi |
| `public/video/paper-memories.webm` | Film VP8 lokal dari dua foto demo, 6 detik | Contoh video Warisan |
| `src/components/Ornaments.tsx` | Artwork SVG/monogram buatan Rimba | Ikon agenda/informasi tamu dan flourish |
| `src/app/globals.css` | Layout/torn edge/motion orisinal Rimba | Presentasi responsif |

Foto dan dekorasi merupakan aset sintetis, bukan foto pelanggan/testimoni nyata. Status generated bukan pernyataan izin eksklusif dari manusia di dalam foto; tidak meniru identitas nyata atau foto dalam JPG referensi. Tidak memakai CDN lama atau mengimpor aset tema terlarang. Gambar referensi pengguna tidak disertakan sebagai aset hosting.

Font memakai berkas platform yang sudah ada: `public/assets/fonts/PlayfairDisplaySC-Regular.ttf`, `PlayfairDisplaySC-Bold.ttf`, MazzardM Regular/Medium/SemiBold. Playfair berasal dari koleksi font platform; lampirkan lisensi terkait bila didistribusikan. Mazzard disediakan pengguna; izin penggunaan komersial belum diverifikasi secara independen. Tidak mengunduh font/dependensi baru.

## Prompt aset (built-in imagegen, bukan CLI)

1. **Foto utama:** original photorealistic fine-art portrait wedding photograph, fictional adult Indonesian couple late twenties, muted olive suit, ivory long-sleeved gown, cream-and-olive bouquet, touching foreheads in golden-hour rolling green meadow and distant misty hills. Natural skin, realistic hands, warm ivory/desaturated olive film grading. No text, logo, watermark, UI or recognizable real person. Output dikompresi WebP 960×1200 dengan sharp yang sudah tersedia.
2. **Foto berjalan:** reference foto utama untuk menjaga pasangan/pakaian fiktif yang sama; wider three-quarter view, holding hands and walking through the meadow, bride looking back smiling, soft film grain and golden light. No text, logo, frames, collage or other people. WebP 960×1200.
3. **Ornamen:** single original fine-art watercolor olive branch, isolated truly transparent background, slender diagonal curve, sage/olive pointed leaves, a few small olives, muted sepia-gold vein details, translucent pigment edges, no flowers/vase/paper rectangle/text/logo/shadow. WebP 500×750 dengan alpha.

PNG asli tetap berada di direktori generated_images Codex; seluruh aset yang dipakai runtime telah disalin ke workspace dan tidak bergantung pada direktori tersebut. Media sintetis dapat dibangun ulang dari `scripts/build-demo-media.mjs` dengan foto lokal; setelah mengubah aset, perbarui digest pada manifest sebelum rilis.

Tidak menyalin QRIS atau membuat QR pembayaran palsu. Amplop digital memakai rekening pelanggan yang tervalidasi; data demo jelas diberi larangan transfer.
