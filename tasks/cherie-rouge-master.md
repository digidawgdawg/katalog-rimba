# Cherie Rouge master template

Panduan utama: ../template_undangan_digital_rimba.md (18 November 2026). Referensi visual: C:/Users/Acer/Pictures/Saved Pictures/WhatsApp Image 2026-11-18 at 16.02.43.jpeg, tangkapan proyek Behance 248863097. Halaman Behance mengembalikan 403; browser eksternal diblokir jaringan. Screenshot ini adalah bukti visual; detail gerak asli tidak dapat diamati, sehingga koreografi baru disusun dari kontrak motion Rimba, bukan diklaim sebagai rekaman motion referensi.

## Brief

- Nama: Cherie Rouge; ID cherie-rouge-scroll; kategori Elegan.
- Source: resources/invitations/themes/elegant/cherie-rouge-scroll/. Contoh kelompok warisan pada panduan tidak digunakan sebagai tingkat folder, mengikuti registry terbaru dan penataan pustaka 18 November.
- Konsep: surat cinta burgundy menjadi album pernikahan yang hidup ketika dibuka.
- Diambil dari referensi: ivory/pink/burgundy, amplop terbuka, vinyl, pasangan cutout, komposisi scrapbook, kartu palet busana dan hierarki editorial.
- Diubah: semua identitas pasangan/copy menjadi demo Indonesia dan Inggris; aset diproduksi sendiri; seluruh isi memakai kontrak backend Rimba.
- Warna: ivory #FBF7EC, burgundy #791D29, blush #EDD0CD, ink #38282A. Playfair Display SC dan Mazzard lokal, mengikuti identitas Rimba; tanpa font eksternal wajib.
- Pembuka: kartu surat HTML di dalam amplop burgundy; satu tombol Buka Undangan membuka reader. Hero isi: nama pasangan besar, portrait berlapis dan vinyl sebagai identitas, tanggal/tamu HTML.
- Signature: surat terangkat saat pembukaan, pasangan dan foto masuk belakang ke depan; vinyl berputar bersama musik, pita berayun ringan. Entrance memakai MasterMotionFrame, tanpa engine entrance kedua.
- Galeri: acuan Section foto kategori elegan.png telah dibuka; dua baris dengan tile portrait/landscape, offset antarbaris dan baris pertama mulai lebih dahulu. Seluruh foto dapat dibuka dalam lightbox; duplikat loop dekoratif tidak menerima fokus atau menambah hitungan.
- Dress code: kartu swatch cetak, nama warna terbaca, tanpa tombol/salin/pilihan warna.
- Preview Warisan lengkap; pelanggan mengikuti snapshot/entitlements asli. Media demo hanya katalog, tidak masuk sebagai fallback undangan publik.
- Scope: tema baru dan penambahan registry/adapter terpilih saja. Tidak mengubah UI/master lain.

## Aset yang direncanakan

| ID | Peran | Alpha | Gerak |
|---|---|---|---|
| rouge-envelope-v1 | amplop burgundy terbuka, kertas terpisah berupa HTML | ya | turun dan membuka pandangan ke kartu |
| rouge-vinyl-v1 | piringan hitam dengan label blush kosong | ya | rotasi pada layer tersendiri, mengikuti musik |
| rouge-bride-v1 | figur pengantin wanita terisolasi | ya | masuk bertahap dengan foto pasangan |
| rouge-groom-v1 | figur pengantin pria terisolasi | ya | masuk sebelum figur depan |
| rouge-ribbon-v1 | pita burgundy satin | ya | sway dari simpul, jeda offscreen/modal/video |

Nama, tanggal, teks, tombol dan detail pelanggan tetap HTML. Heart/rail dibuat SVG geometri untuk stroke draw, bukan gambar teks. Sumber dan turunan aset, prompt serta hash dicatat dalam assets.manifest.json.

## Pemeriksaan

Build terpilih lalu registry sync tema ini tanpa restore. Typecheck, render seluruh bagian/data kosong/URL aman, hak paket dan integrasi edit/publish/RSVP. Browser 320,390,768,1440 dan layar pendek; keyboard/touch/lightbox; data panjang; reduced motion dan animasi mati. Buka screenshot final. Catat batas akses Behance dan perangkat fisik.

## Hasil

Selesai: 43 master terdaftar; Cherie Rouge baru disinkronkan sendiri. Source kategori/id mengikuti pustaka terbaru. Tujuh PNG render asli + dua detail crop menjadi sembilan gambar; musik/video sintetis dari source lokal. Asset manifest mencatat 11 turunan dengan hash; tidak ada hotlink atau sumber runtime ke folder digitalrimba.

162 tes JavaScript lulus (89 renderer/bridge/pembukaan + 73 kontrak motion/dresscode/struktur), 16 tes PHP / 428 assertion, typecheck 24/0, Pint dan build produksi lulus. Enam skenario browser lulus tanpa console error; simulasi RSVP, galeri 0/1/2/3/53 foto, lightbox dan fokus diuji. Screenshot seluruh section utama dan viewport dibuka langsung.

Review independen menemukan fokus asli galeri yang keluar viewport, duplikat pada animasi mati, selector transisi cover yang salah, nama panjang yang bertabrakan, dress code tema/anjuran saja yang tersembunyi, dan gate palet/font pembuka yang belum mencakup tema baru. Semuanya diperbaiki; source tema lain tidak direstrukturisasi. Cover memuat CSS khusus dan memakai authored motion, reveal 500 ms/finish 1250 ms; reduced tetap 180 ms. Keyboard/return focus mengalihkan baris terkait ke scroller manual agar fokus selalu terlihat tanpa menggeser reader vertikal.

ROUND 2
Seen in one second: surat burgundy dan poster nama pasangan dengan figur serta vinyl.
Idea: surat cinta menjadi album pernikahan yang dibuka dan dibaca.
Live thing: pembukaan surat sekali klik, vinyl mengikuti musik dan galeri dua baris yang dapat dibuka.
Layout: opening=letter / cover=poster collage / couple=portraits / story=photo notes / events=printed celebration / gallery=film strips / dress=colour cards / RSVP=form / closing=photographic letter.
Scores internal untuk tema ini: design 7.5 · usability 8 · creativity 7 · content 7.5 → overall 7.6.
Caps/context: typography judul mengikuti font SC Rimba dan struktur nama undangan; garis hati/rundown adalah motif fungsional yang diminta. Preview desktop memakai frame HP yang sudah ditetapkan pengguna. Tidak mengklaim skor inspector landing page untuk isi iframe.
Tiga masalah terlihat: screenshot pembuka pertama belum memuat CSS tema; stylesheet khusus ditambahkan. Pita dress code bertabrakan dengan subjudul; dipindah ke flow. Foto asli dapat keluar viewport saat fokus kembali; mode manual memusatkan foto. Screenshot final membuktikan ketiganya sudah tertangani.

Batas: referensi adalah screenshot resolusi kecil; motion Behance tidak tersedia untuk diukur. Pemeriksaan memakai Chrome desktop/emulasi, bukan HP fisik. Preview menggunakan identitas dan data fiktif.

## Review cover 19 November 2026

Refinement dalam dunia visual yang sama, mode Experience; tidak melakukan draw ulang. Arah surat burgundy/ivory, font, isi serta backend dipertahankan. Sebelum: amplop lebih kecil daripada kartu, kanvas transparan dan cascade CSS menyulitkan proporsi pada frame HP, serta semua detail cetak masuk bersamaan. Sesudah: pembungkus lapisan amplop membatasi kanvas; kartu memiliki kedalaman lembut dan ukuran berbasis container; nama, tanggal dan stroke hati masuk bergiliran. Surat terangkat saat dibuka dan amplop turun, dengan durasi bridge yang sama. Detail hati diberi jarak dari lipatan pada layar pendek.

Seen in one second: surat ivory berisi nama pasangan keluar dari amplop burgundy.
Idea: undangan terasa seperti sepucuk surat pribadi yang dibuka tamu.
Live thing: satu tombol membuka surat dan meneruskan ke reader lengkap.
Critique internal: design 8, usability 8.5, creativity 7.5, content 8; overall 8.1. Tiga masalah utama yang diperbaiki adalah proporsi surat/amplop, overflow kanvas, dan hirarki motion teks. Satu warning taste lint dipertahankan: bayangan pada lembar surat merupakan kedalaman fisik dari benda yang mengambang di atas amplop; bukan bayangan panel generik. Tidak ada rule atau file yang disuppress.

Verifikasi: 16 tes JavaScript, 8 tes PHP / 218 assertion dan build terpilih lulus. Enam skenario browser dengan keyboard, sentuhan, nama panjang, reduced motion serta ukuran 320–1440 px lulus. Percobaan keyboard awal belum mengirim fase char Enter; pengujian diperbaiki untuk mengirim urutan native lengkap tanpa mengubah handler aplikasi. Screenshot final dibuka langsung; perangkat fisik belum diuji.

## Motion amplop tertutup

Permintaan lanjutan mengganti keadaan awal menjadi amplop tertutup. Motion thesis: lipatan dibuka, surat ditarik keluar secara fisik, lalu lembar yang sama menjadi bidang halaman undangan. Satu tombol memakai area amplop dan label; nama/tanggal/penerima berada di luar surat agar terbaca sebelum dibuka. Salinan surat di dalam layer motion bersifat dekoratif dan aria-hidden. Bidang flap native memakai tekstur amplop lokal; sisi belakang dibalik agar puncaknya mengarah ke atas setelah lipatan dibuka. Tidak memerlukan render raster atau paket baru.

0–0,8 detik: segel lepas dan lipatan terbuka. 0,8–1,9 detik: surat ditarik. 1,9–2,8 detik: bidang surat diperbesar; tinta menghilang sebelum skala penuh. Hero dimulai pada 2,2 detik, dan transisi berakhir 3,1 detik. Helper hanya menghitung geometri; CSS mengendalikan sequence tanpa loop RAF. Bridge menjaga iframe inert sampai handoff, mencegah pembukaan ganda, mengembalikan target ke hero, dan memiliki fallback 180 ms jika helper gagal atau reduced motion aktif. Mengaktifkan reduced motion di tengah sequence segera menyelesaikan handoff sekali.

Hasil: 95 tes JavaScript dan 8 tes PHP / 220 assertion lulus. Build terpilih dan Pint lulus. Enam skenario browser cover lulus; fase tertutup, buka lipatan, surat keluar, pembesaran dan hero dilihat langsung. Pemeriksaan awal menemukan sisi belakang lipatan terbalik dan ghost teks saat surat membesar; clip sisi belakang dikoreksi dan tinta dihilangkan sebelum skala penuh. Percobaan browser awal mengasumsikan ID hero `cr-cover`, sedangkan ID master sesungguhnya `cover`; assertion diperbaiki untuk membaca ID target nyata, bukan mengganti produk agar mengikuti fixture. Mode cover-only ditambahkan ke tes browser yang sudah ada, tanpa membuat runner duplikat. Tidak ada dependency atau aset raster baru. Batas: Chrome desktop/emulasi mobile, belum perangkat fisik.

### Penyempurnaan keluwesan motion

Umpan balik berikutnya meminta gerakan yang lebih natural. Penyebab kekakuan: keyframe surat menahan posisi antara ekstraksi dan pembesaran, kurva ease-out berhenti pada kedua tahap, serta hero baru berjalan mendekati akhir. Total durasi tetap 3,1 detik. Ekstraksi memakai properti translate selama 1650 ms mulai 480 ms, sedangkan pendekatan memakai transform selama 1580 ms mulai 1380 ms. Kedua gerakan menumpuk tanpa berebut properti; jumlah perpindahannya tetap tepat di tengah viewport. Rotasi kecil surat berangsur lurus. Lipatan membuka selama 920 ms dan mengikuti gerak mundur badan amplop agar tidak tampak terlepas. Segel dan alamat memudar lebih lembut.

Hero mulai dianimasikan di belakang surat pada 1050 ms; pembauran cover dimulai pada 52% sequence untuk menghilangkan jeda bidang putih. Iframe tetap inert sampai transisi berakhir agar interaksi tidak masuk terlalu dini. Reduced motion tetap menyelesaikan handoff sekali. Tes geometri ditambah untuk membuktikan penjumlahan kedua perpindahan, serta tes bridge menjaga input tetap terkunci selama hero mulai berjalan. 95 tes JavaScript dan build terpilih lulus. Runner browser cover juga memeriksa bahwa pada pertengahan transisi hero sudah dimulai, cover masih terlihat, dan input tetap terkunci.

Pemeriksaan akhir penyempurnaan: 96 tes JavaScript lulus, termasuk penggabungan bridge yang sedang diperbarui untuk Vellum di workspace; perubahan Vellum tersebut dipertahankan. Enam skenario browser cover lulus. Penyelesaian Cherie diberi guard agar timer lama tidak mencuri fokus setelah reduced motion menyelesaikan handoff lebih awal. Tidak ada pengurangan aset atau motion reader; perubahan berada pada kesinambungan cover dan awal animasi hero.
