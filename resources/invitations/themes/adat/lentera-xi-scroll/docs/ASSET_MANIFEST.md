# Aset dan prompt Lentera Xi

`../assets.manifest.json` mencatat sepuluh entri dengan SHA-256/ukuran dan dimensi/alpha untuk WebP. Delapan media lokal disalin ke bundle. Dua entri lainnya mencatat source artwork/CSS.

| File | Asal dan fungsi |
| --- | --- |
| `public/images/demo-couple.webp` | Built-in imagegen; pasangan dewasa fiktif dan gerbang bulan, 960×1200; cover/galeri demo |
| `public/images/demo-garden.webp` | Built-in imagegen; pasangan fiktif sama di taman, 960×1200; cerita/penutup demo |
| `public/images/plum-blossom.webp` | Built-in imagegen; bunga plum, 500×750 dengan alpha |
| `public/images/lantern.webp` | Built-in imagegen; lampion merah tanpa lettering, 320×640 dengan alpha |
| `public/images/paper-grain.svg` | Tekstur SVG orisinal Rimba yang dipakai ulang; tanpa script/URL luar |
| `public/images/lattice.svg` | Motif geometris orisinal dalam kode SVG |
| `public/audio/lantern-serenade.wav` | Frasa sintetis orisinal Rimba 16 detik; bukan rekaman musik pihak lain |
| `public/video/moon-garden.webm` | Film VP8 lokal 6 detik dari dua foto demo |
| `src/components/Ornaments.tsx` | Kit ikon garis Rimba dan segel geometris berpasangan yang digambar dalam kode |
| `src/app/globals.css` | Layout dan motion khusus Lentera Xi |

Foto bukan dokumentasi pelanggan atau salinan foto referensi. Status generated tidak menyatakan hak eksklusif atas identitas manusia nyata. Tidak mengimpor logo, QR, kutipan, font atau lagu dari poster. Tidak bergantung pada CDN tema lama; referensi JPG pengguna tidak dijadikan aset hosting.

Font menggunakan berkas Playfair Display SC/Mazzard platform. Distribusi font perlu disertai lisensi yang berlaku; Mazzard berasal dari pengguna dan izin komersial belum diperiksa independen. Tidak mengunduh font/dependensi baru.

## Prompt built-in imagegen

1. **Foto utama:** original editorial portrait of fictional adult Chinese-Indonesian bride/groom late twenties, standing by a circular moon gate with two red paper parasols. Antique-gold long-sleeved embroidered bridal ceremonial dress; midnight navy/gold groom's ceremonial jacket. Lush bamboo garden, ivory stone, soft morning light, natural skin, realistic hands, gentle grain. Portrait 4:5, no text/Chinese lettering/logo/watermark/frame/UI/collage or copied real-person likeness.
2. **Foto kedua:** preserve generated couple's faces/clothes; seated together at stone table in courtyard garden under small red lanterns, holding hands and smiling, red parasol behind. Three-quarter portrait 4:5, natural morning light; no text/lettering/logo/UI/frame/collage.
3. **Plum:** original hand-painted watercolor branch, slender umber stem, small five-petal vermilion/coral blossoms, red buds and tiny antique-gold stamens, airy diagonal portrait 2:3. True alpha; no vase, paper rectangle, calligraphy, logo, lantern or shadow.
4. **Lampion:** original isolated round ribbed vermilion silk lantern, antique-gold cap/ribs, hanging cord and long fine gold tassel, hand-painted texture. Portrait 1:2 with true alpha. No characters, logo, flowers, frame, cast shadow or scenery; entire lantern in frame.

PNG asli tetap disimpan di generated_images Codex. Aset final sudah disalin ke workspace dan dioptimasi ke WebP dengan sharp existing; runtime tidak membutuhkan direktori Codex tersebut. Generator audio/video lokal tersedia di scripts; perbarui manifest saat aset berubah. QR pembayaran maupun QR berbagi palsu tidak dibuat; sharing aktual memakai tautan.
