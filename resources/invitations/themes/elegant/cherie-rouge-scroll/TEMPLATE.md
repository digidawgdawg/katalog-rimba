# Cherie Rouge

ID `cherie-rouge-scroll`, kategori Elegan, renderer scroll vertikal. Dibangun mengikuti `template_undangan_digital_rimba.md` dan screenshot proyek Behance 248863097 yang diberikan pengguna.

## Identitas dan isi

Surat burgundy, kertas ivory, blush, vinyl, pita dan kolase foto membentuk satu bahasa editorial romantis. Pembuka surat berada di Blade, terpisah dari hero dalam reader dan thumbnail 1080×1350. Nama/tanggal/tamu adalah HTML. Figur demo hanya tampil pada mode katalog/cover katalog; undangan pelanggan memakai foto mereka atau monogram tanpa foto demo.

Empat belas section: cover, greeting, couple, lovestory, akad, resepsi, extras (rundown dan turut mengundang), gallery, video, dresscode, gift, guestinfo, rsvp, closing. Seluruh konten memakai konfigurasi dan hak paket backend. Warisan preview lengkap tidak menambahkan hak ke order pelanggan. Akad/resepsi mendukung kalender, peta dan foto section; video memakai komponen YouTube/video bersama; RSVP melalui bridge Laravel. Dress code hanya referensi warna. Footer hanya logo R.

## Aset dan build

- `assets/generated/`: tujuh PNG hasil image_gen dan `prompts.json`. Figur/foto merupakan pasangan fiktif; aset tidak diambil dari Behance.
- `public/images/`: tujuh WebP dan dua detail crop foto demo. Alpha ornamen dipertahankan.
- `assets.manifest.json`: prompt, sumber relatif, dimensi, alpha dan SHA-256; mencakup 9 gambar serta musik/video demonstrasi.
- `scripts/build-assets.mjs`: memproses sumber lokal; tidak memerlukan folder generated_images eksternal.
- `scripts/build-demo-media.mjs`: instrumental sintetis asli 16 detik dan film foto VP8/WebM 6 detik dari foto tema ini, tanpa rekaman musik pihak lain.
- `public/catalog-preview.jpg`: komposisi cover nyata dalam format 4:5; builder menghasilkan `catalog-thumbnail.jpg` 1080×1350.

Bangun dengan `node resources/js/build/build-renderers.mjs cherie-rouge-scroll` dari root aplikasi. Daftarkan hanya tema ini menggunakan `php artisan rimba:themes-sync --theme=cherie-rouge-scroll --no-interaction`, tanpa `--restore`. Source mandiri ada di kategori/id, tidak memakai folder nama paket dan tidak bergantung pada digitalrimba.

## Motion dan interaksi

Reader memakai MasterMotionFrame. Resolver bersama mengatur minimum teks/link 2800 ms, foto/video 3400 ms, ornamen/garis 4200 ms dengan stagger minimal 240 ms. Tidak ada engine entrance kedua. SVG hati dan jalur rundown mengikuti progres stroke; titik mengikuti rail. Pita dan vinyl memiliki lapisan gerak terpisah; vinyl mengikuti musik. Kontrak bersama menjeda gerak offscreen, tab tersembunyi, dialog dan video.

Cover native memakai `data-cover-motion=authored` dan berawal dari amplop tertutup. Satu tombol mencakup amplop dan label Buka Undangan; identitas pasangan dan penerima tetap terbaca, sedangkan salinan surat dekoratif tersembunyi dari tampilan dan pembaca layar. `public/opening.js` hanya menghitung geometri dari viewport serta dimensi surat. CSS membuka lipatan 3D, menarik surat keluar, kemudian membesarkan bidang kertas hingga menutup viewport dan menyatu dengan hero. Aset kertas asli dipakai kembali sebagai tekstur bidang lipatan native, tanpa gambar atau dependensi baru. Belakang lipatan mempunyai geometri yang dibalik agar arah buka fisiknya benar.

Koreografi penuh berlangsung 3100 ms. Tarikan surat dan pendekatan ke layar berjalan tumpang tindih pada properti `translate` dan `transform` yang terpisah, sehingga gerak tidak berhenti lalu dimulai ulang. Kemiringan kecil surat berangsur lurus, sementara flap dan badan amplop mundur bersama. Hero mulai dianimasikan di belakang kertas pada 1050 ms; pembauran cover dimulai pada 52% sequence agar tidak ada jeda bidang putih. Input iframe baru dibuka setelah transisi selesai. Target selalu hero milik template, termasuk setelah deep link galeri. Teks surat memudar sebelum pembesaran penuh agar tidak menjadi huruf raksasa yang terpotong. Mode reduced motion/animasi mati memakai fade 180 ms; kegagalan helper juga memakai jalur aman ini. Jika reduced motion diaktifkan saat surat sedang bergerak, handoff segera diselesaikan sekali dan timer lama tidak mengambil ulang fokus. Palet/font pelanggan dipertahankan. Pembungkus gambar membatasi kanvas alpha; nama panjang memakai flow dan ukuran surat disesuaikan agar tetap berada dalam viewport sebelum membesar.

Galeri mengikuti wireframe Elegan dua baris: tile portrait/landscape, baris pertama bergerak lebih dahulu. Set duplikat hanya untuk kontinuitas visual, tidak menambah hitungan atau urutan Tab. Setelah keyboard atau pengembalian fokus dari lightbox, baris terkait menjadi scroller manual yang stabil dan foto asli dipusatkan. Pelepasan pointer di luar baris atau kehilangan fokus jendela juga membersihkan status sentuhan, sehingga navigasi keyboard berikutnya tetap bekerja. Mode animasi mati/reduced motion menyembunyikan duplikat. Semua foto tetap dapat dibuka.

## Verifikasi dan batas

Motion amplop tertutup 19 November: pemeriksaan terbaru 96 tes JavaScript dan enam skenario browser cover lulus; pemeriksaan integrasi master sebelumnya 8 tes PHP / 220 assertion lulus. Build terpilih dan Pint lulus. Browser mencakup keyboard, sentuhan amplop, nama panjang, reduced motion, overlap hero dengan input terkunci, dan target hero setelah dibuka. Geometry helper diuji pada surat panjang, viewport kecil, cover yang sudah tergulir, serta dimensi tidak valid. Helper gagal atau melempar error tidak boleh mengunci akses; pergantian reduced motion di tengah sequence menyelesaikan handoff sekali. Bukti terbaru: `storage/framework/testing/cherie-rouge/envelope-motion/`. Mode cover-only pada `tests/cherie-rouge.browser.mjs` menguji pembuka tanpa mengubah thumbnail atau mengulang pengujian galeri.

Verifikasi awal master:

9 tes renderer + 80 tes bridge/pembukaan lulus; 73 tes kontrak motion/dress code/struktur pustaka lulus. 16 tes integrasi PHP Cherie dan Vellum / 428 assertion lulus. Typecheck 24 berkas / 0 error; Pint dan build produksi lulus. Enam skenario browser meliputi 320,390,768,1440 px, layar pendek 375×640, dan reduced motion; alur galeri hingga 53 foto, fokus lightbox, data kosong dan simulasi RSVP diperiksa. Penyimpanan RSVP asli dibuktikan oleh tes integrasi Laravel.

Bukti browser berada di `storage/framework/testing/cherie-rouge/`. Pemeriksaan adalah Chrome desktop dan emulasi viewport/touch, bukan perangkat fisik. Screenshot Behance yang diberikan adalah referensi visual; motion aslinya tidak dapat diputar dari akses otomatis, sehingga koreografi mengikuti panduan Rimba dan rancangan tema ini. Tautan bantuan tidak mengarang nomor WhatsApp; laporan memakai mekanisme bersama.
