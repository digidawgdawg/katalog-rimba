# Bedah undangan floral Aulia & Andre

Template **Aulia**, preset **Original**. Pengukuran memakai Chromium pada viewport 390 × 844 CSS px (mobile, DPR 2) dan 1440 × 900 CSS px (desktop, DPR 1). Aset, tangkapan layar, dan frame gerak bisa dibuka dari [pratinjau lokal](preview.html). [Undangan sumber](https://aulofandre.katsudoto.id/581249)

## Aset dan komposisi

| Kelompok | Berkas | Ciri dan pemakaian |
| --- | ---: | --- |
| Ornamen dan sprite | 80 | Potongan transparan untuk pepohonan, gerbang, bunga, fauna, awan, dan siluet burung. Banyak gambar kiri dan kanan merujuk berkas yang sama. CSS memosisikan dan mencerminkan instansnya. |
| Bingkai | 5 | Bingkai cover, kutipan, potret, acara, dan kisah pasangan. Frame foto oval berwarna mawar tua. Frame kutipan lebih ringan dengan sulur dan pita. |
| Latar, mask, dan tekstur | 7 | Latar cover, mask pembuka, dan lima aset grafis dari stylesheet. Tekstur global menambah butiran pada kanvas sage. |
| Foto dan poster | 32 | 30 varian gambar untuk cover, profil, galeri, cerita, filter dan thumbnail, ditambah dua poster video. Galeri mempunyai varian tampilan dan pembesaran. |
| Font, ikon musik, audio | 28 | 26 berkas WOFF2, satu ikon piringan, dan satu MP3 cover biola *Marry You*. Imperial Script dan Halant membentuk tipografi utama. |

Ekstensi lokal mengikuti jenis konten yang benar-benar dikirim CDN. Beberapa URL sumber berakhiran .png, dengan respons berformat WebP. Semua berkas yang tersimpan dicatat di [manifest aset](manifest-aset.json) beserta URL sumber, ukuran, bagian penggunaan, dan SHA-256. Lihat [lembar bingkai dan latar](render/lembar/bingkai-latar.png), [ornamen awal](render/lembar/ornamen-01.png), dan [foto](render/lembar/foto-editorial.png).

### Pembuka

Pembuka mobile memenuhi 390 × 844 CSS px. Langit dan gunung berada di belakang. Cabang berbunga membingkai ruang kosong untuk nama. Gerbang batu berlapis bunga (Orn-28) menjadi fokus di tengah bawah. Jembatan dan danau (Orn-51), gunung (Orn-60), angsa, dan pepohonan memberi kedalaman, lalu bunga yang menyentuh tepi layar menutup batas ilustrasi. Ornamen terpisah di DOM sehingga beberapa lapisan dapat masuk dari arah berbeda.

- Nama membungkus menjadi dua baris dalam kotak 286 × 146 px pada x 52, y 137. Elemen nama memakai Imperial Script 60 px.
- Sapaan dan tombol berada di depan gradasi terang. Kotak tombol terukur 146 × 46 px pada x 122, y 695. Radius CSS 99 px.
- Ornamen pembuka menumpuk di atas isi bersama panel pembuka berposisi fixed. Judul dan tombol terpisah oleh lanskap di tengah.

### Cover dan pasangan

Cover utama berukuran 390 × 699 CSS px pada mobile dan 562 × 953 CSS px pada desktop. Latar bergambar pepohonan merentang melebihi lebar kanvas. Pada mobile, latar bg-cover terukur 602 × 549 px, dimulai di x −106. Foto potret memakai object-fit cover dan berada di dalam crop oval 265 × 337 px pada x 62, y 190. Bingkai berada di atas foto pada x 25, y 143 dan berukuran 340 × 428 px. Bunga di depan dan kupu-kupu membentuk lapisan berikutnya. Hashtag dan CTA RSVP berada di bawah potret.

Seksi profil mengulang komposisi foto dalam bingkai, dengan nama dan keterangan keluarga mengapit potret. Tanda ampersand menjadi pemisah dua profil. Lihat [render susunan lapisan](render/lembar/susunan-lapisan.png) dan [koordinat render tiap gambar](data/lapisan-terukur.json).

### Layout responsif

| Lebar CSS | Tata letak | Judul dan teks dasar |
| --- | --- | --- |
| ≤559 px | Satu kolom 100%, pembuka layar penuh, gulir di kontainer internal | 44 / 16 px |
| 560–960 px | Pembuka dan satu kolom, dengan tipografi lebih besar | 64 / 26 px |
| 961–1599 px | Panel ilustrasi tetap 61% di kiri, kolom undangan 39% di kanan | 48 / 20 px |
| ≥1600 px | Komposisi dua panel dengan tipografi lebih besar | 64 / 26 px |

Pada 1440 px, pembagian terukur **878 + 562 px**. Tamu desktop langsung melihat cover utama di kanan, dengan ilustrasi pembuka sebagai panel kiri. Pengukuran per bagian tersedia di [data layout](data/layout.json). [Render desktop](render/lembar/desktop.png)

### Palet dan tipografi

| Token terukur | Hex | Pemakaian |
| --- | --- | --- |
| Latar utama | #EAF1E6 | Sage pucat, dasar undangan |
| Latar sekunder | #F4EDDE | Krem |
| Teks primer, latar CTA utama | #723D4C | Mawar tua, judul dan tombol |
| Teks sekunder | #3B5D3B | Hijau hutan, keterangan |
| Teks CTA | #DED19D | Emas pucat |
| Latar CTA sekunder | #526F5C | Hijau redup |

Imperial Script 400 membentuk hierarki judul. Halant 400–700 dipakai untuk isi, kutipan, dan tombol. Kutipan mobile terukur 14 px, sapaan 16 px, dan nama profil 44 px. [Render palet dan tipografi](render/lembar/palet-tipografi.png)

## Alur visual per bagian

| Bagian | Komposisi yang terlihat |
| --- | --- |
| Pembuka → cover | Ilustrasi taman membuka akses ke potret dalam bingkai oval. Tombol berpindah fungsi dari membuka undangan ke menuju RSVP. |
| Kutipan → profil | Bingkai kutipan lebih ringan dan sempit. Profil kembali memakai bingkai tinggi, potret, dan susunan bunga yang menonjolkan foto. |
| Save the Date → acara | Lanskap kembali sebagai latar hitung mundur. Informasi acara dan venue dipecah menjadi kelompok waktu, lokasi, serta tautan tindakan. |
| Rundown → RSVP → siaran | Jadwal memakai blok teks yang lebih rapat. RSVP dan siaran menggunakan bingkai bunga dengan ruang lebih lapang di sekitar kontrol. |
| Galeri → kisah pasangan | Foto bervariasi ukuran, diikuti poster video. Kartu kisah menggunakan gambar, judul, dan uraian dalam komposisi yang berulang. |
| Hadiah → filter → ucapan | Seksi hadiah membingkai panel utilitas. Filter dan ucapan kembali memakai susunan judul, instruksi, dan CTA yang terpusat. |
| Terima kasih → penutup | Komposisi kembali ke lanskap dan figuratif. Nama pasangan menutup alur visual. |

[Render mobile bagian 1](render/lembar/alur-mobile-01.png) · [Render mobile bagian 2](render/lembar/alur-mobile-02.png)

## Transisi dan animasi

### Masuk halaman dan membuka undangan

| Pemicu | Timing | Hasil pengamatan |
| --- | --- | --- |
| Mulai memuat | Minimum loader dikonfigurasi 3.000 ms | Loader menutup komposisi awal sambil gambar dan font dipersiapkan. Frame awal merekam perpindahan ini. |
| Latar pembuka masuk | zoom-out 1.500 ms + jeda 900 ms | Lapisan mask menjadi dasar saat ornamen lain mulai masuk. |
| Judul dan CTA siap | 3.400 ms + jeda 2.500 ms | Nama memakai zoom-in. Sapaan dan CTA memakai fade-up. Waktu relatif terhadap AOS. |
| Tombol ditekan | Transisi deklaratif 1.800 ms, cubic-bezier(.23,.56,.38,.78) | Pembuka bergerak vertikal dari top 0 ke −120%. Sampel mencapai sekitar −491 px pada 0,49 dtk dan −779 px pada 1,04 dtk. |
| Isi utama diputar ulang | Dijadwalkan 50 ms setelah klik, lalu memakai jeda masing-masing elemen | Latar cover memakai zoom-out 2.300 ms + jeda 500 ms. Judul memakai zoom-in 2.500 ms + jeda 1.800 ms. Timing visual dipengaruhi dua lapisan yang saling menutup selama transisi. |
| Musik dan pembersihan DOM | Panggilan musik dijadwalkan 500 ms setelah klik. Pembuka dijadwalkan dihapus pada 3.000 ms. | Kontrol musik tampil setelah pembuka bergeser. Panel pembuka hilang dari DOM sekitar 3,04 dtk pada rekaman. |

Sampel DOM diambil per frame browser saat tersedia. Jarak antarsampel melebar ketika screenshot diproses, sehingga tabel membedakan interval deklaratif dari waktu yang tercatat. [Strip frame](render/lembar/urutan-pembuka.png) · [Klip pembuka 12 detik](render/motion/klik-pembuka.webm) · [Rekaman penuh, klik sekitar 00:32](render/motion/pembuka-mobile.webm) · [Sampel numerik](data/transisi-pembuka.json)

### Gulir dan gerak dekoratif

AOS menggunakan anchorPlacement top-bottom, offset 10 px, once aktif, dan mirror nonaktif. Pengaturan default adalah 400 ms dengan easing ease. Banyak elemen menetapkan durasi sendiri. Kedua potret profil boleh mengulang animasi saat tampil kembali. Ada 429 elemen beratribut AOS yang memiliki lebar terukur pada mobile setelah pembuka dihapus, termasuk instans ornamen yang dipakai ulang. [Inventaris gerak per elemen](data/gerak.json)

| Bagian atau elemen | Durasi | Jeda atribut | Bentuk gerak |
| --- | --- | --- | --- |
| Kutipan | 1.000–1.500 ms | Hingga 1.300 ms | Isi naik, sulur dan bunga membesar bergantian. |
| Profil | 1.000–2.300 ms | Hingga 2.100 ms | Nama dan foto masuk lebih dulu, lalu kelompok ornamen muncul dari beberapa arah. |
| Hitung mundur | 1.000 ms per unit | 200, 300, 400, 500 ms | Empat unit masuk diagonal dari arah berbeda. |
| Acara | 1.000–2.400 ms | Hingga 1.700 ms | Judul membesar, blok venue masuk dari bawah, lalu ornamen dari samping. |
| Galeri foto | 1.000–1.200 ms | Hingga 800 ms | Judul naik dan ornamen membesar dalam kelompok. |
| Kisah pasangan | 800–1.500 ms | Hingga 1.100 ms | Foto membesar dan judul serta isi bergerak naik. |
| Penutup | 1.000–3.500 ms | Hingga 3.000 ms | Mengulang masuk bertahap pada lanskap pembuka. |
| Bunga dan cabang | Siklus 2–7 dtk | Bergantung instans | Keyframe goyang bergantian −3° sampai +3° dengan ease-in-out. |
| Awan | Siklus 20 dtk | 0 | Bergerak horizontal linear. Opacity muncul di awal dan turun menjelang akhir lintasan. |
| Burung dan kupu-kupu | Lintasan 8 dtk, kepakan 1–3 dtk | 0 | Translasi sekali jalan dipasangkan dengan kompresi sumbu dan kepakan berulang. |

Lightbox galeri menampilkan lapisan dengan transisi opacity 150 ms. Tombol panel konfirmasi hadiah memicu pergeseran panel 400 ms dengan ease-in-out. Keduanya diuji melalui klik dalam sesi baca-saja. [Render interaksi](render/lembar/interaksi.png)

### Catatan teknis gerak

- Saat preferensi browser disetel ke prefers-reduced-motion reduce, transisi pembuka serta gerak awan, burung, dan bunga tetap aktif pada pengujian Chromium.
- Pembuka mengubah top dengan transition all. Awan juga mengubah left dalam setiap siklus. Keduanya melibatkan properti posisi di luar transform dan opacity.
- Ornamen memakai animasi yang panjang dan saling tumpang tindih. Saat nama dan tombol belum selesai masuk, komposisi ilustrasi sudah terlihat. Pengukuran menggambarkan urutan visual pada Chromium desktop dengan emulasi mobile.

## Cakupan tangkapan

PNG mobile diambil dari halaman langsung per bagian dengan animasi masuk diselesaikan agar detailnya terbaca. Frame berwaktu dan WebM mempertahankan gerak asli. Nomor rekening dan gambar rekening disamarkan pada tangkapan. Formulir tidak dikirim. Isi RSVP yang diminta lewat POST tidak dimuat dalam sesi baca-saja, sehingga render menunjukkan bingkai dan judulnya. Pemutar video eksternal direkam sebagai poster. MP3 disimpan terpisah dari rekaman layar. Lima belas ikon generik dari CSS tidak tersedia sebagai berkas lokal, sedangkan ornamen, bingkai, dan latar utama yang dirujuk template terarsip.
