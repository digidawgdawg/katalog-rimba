# Aset Roseraie

Inventaris lengkap dengan ukuran, format, alpha, byte, checksum SHA-256, sumber, fungsi, fallback dan prompt terdapat pada [assets.manifest.json](../assets.manifest.json).

Sebelas gambar dibuat dengan **built-in image_gen**, bukan CLI. Tidak ada gambar Katsudoto, Warm Narrative atau Insang Kencana yang disalin. File final:

- `public/images/rose-garden.webp`: ilustrasi gerbang taman orisinal, 1024 x 1536.
- `public/images/rose-spray.webp`: botanical cutout dengan alpha, 700 x 1050.
- `public/images/rose-canopy.webp`: rangkaian mawar ivory/blush, delphinium biru dan sulur sage menggantung, transparan, 1500 x 500, 350.626 byte.
- `public/images/rose-meadow.webp`: hamparan mawar/hydrangea dan dedaunan untuk bagian bawah section, transparan, 1500 x 500, 377.790 byte.
- `public/images/garden-panorama.webp`: bingkai taman landscape dengan pusat tenang untuk teks desktop/cover, 1672 x 941, 272.364 byte. Komposisi terinspirasi screenshot pengguna; tidak menyalin nama atau UI pada screenshot.
- `public/images/petal-blush.webp`: satu kelopak transparan, 128 x 85, 3.628 byte.
- `public/images/leaf-sage.webp`: satu daun sage transparan, 128 x 85, 2.066 byte.
- `public/images/demo-couple.webp`: pasangan dewasa fiktif di taman, 960 x 1440.
- `public/images/demo-walk.webp`: momen kedua dari pasangan ilustratif yang sama, 960 x 1440.
- `public/images/demo-bride.webp` dan `public/images/demo-groom.webp`: potret terpisah pasangan ilustratif yang sama, 640 x 853.
- `public/audio/roseraie-reverie.wav`: frase musik sintetis 16 detik; bukan rekaman pihak lain.
- `public/video/roseraie-memories.webm`: film foto VP8 ilustratif 6 detik, bukan rekaman acara sungguhan.

PNG sumber asli dipertahankan pada direktori generated_images Codex; aplikasi hanya merujuk file WebP di workspace. Konversi/kompresi memakai sharp yang sudah terpasang. Fallback katalog JPG di `public/assets/original-previews/roseraie-scroll.jpg` merupakan turunan ilustrasi taman; thumbnail HTML memakai komponen cover asli. Tidak diperlakukan sebagai screenshot browser.

Foto demo tidak dimasukkan ke data pelanggan. Profil tanpa potret menampilkan inisial orang tersebut; foto gagal tidak diganti pasangan lain. Font mengikuti aset platform yang sudah ada dan tidak menambah binary font. Ikon garis/monogram memakai kode milik proyek; seluruh visual utama taman dan mawar baru.

Tambahan floral 5 November menggunakan dua panggilan imagegen untuk aset yang berbeda, tanpa mengubah enam gambar existing. PNG sumber berukuran 2048 x 683; final WebP dioptimalkan menjadi 1500 x 500 menggunakan sharp existing dengan alpha dipertahankan. Asset manifest memuat sourceFile, promptBrief, lisensi generated, ukuran dan SHA-256. Rangkaian digunakan ulang dengan browser cache; tidak ada permintaan CDN atau ketergantungan generated_images saat runtime/hosting.

Tambahan berikutnya memakai tiga panggilan imagegen yang terpisah untuk panorama, kelopak dan daun. Sprite kelopak/daun diperkecil untuk animasi agar tidak mengunduh PNG besar. Efek mengambil dua WebP yang sama melalui browser cache, memakai CSS transform/opacity tanpa canvas atau loop JavaScript per frame. Kelima belas entri inventaris mencakup 11 gambar, audio, video serta CSS dan Ornaments.tsx. Komponen/stylesheet pembuka platform berada di `_shared`, Blade dan `public/assets/invitation-motion.css`, digunakan seluruh master.
