# Bedah undangan floral Jessica & William (Bloomshire)

Template **Bloomshire**, preset **Original** (Katsudoto, tier exclusive). Diukur dengan Chromium pada 390 × 844 CSS px (mobile) dan 1440 × 900 CSS px (desktop), 15 Desember 2026. [Undangan sumber](https://jessicawilliam.katsudoto.id/290200)

> Berkas aset asli tidak diarsipkan. CDN Katsudoto menolak unduhan langsung, dan aset itu milik Katsudoto. Folder ini hanya menyimpan tangkapan layar, ukuran render, dan data gerak sebagai acuan. Template Rimba yang baru harus memakai aset render sendiri.

## Arah desain

Taman dongeng bergaya *regency*: lukisan cat air bunga liar (peony, bluebell, myrtle, anemone, mawar), kupu-kupu, angsa, dan tirai, dipadu ornamen barok emas (crest bermahkota, bingkai cermin rococo, scroll). Kanvas bergantian antara **sage** dan **krem**, sehingga ritme antarsection terasa seperti halaman buku cerita.

### Palet (token CSS preset Original)

| Token | Hex | Pemakaian |
| --- | --- | --- |
| background-primary | #F5F0E0 | Krem, latar mayoritas section |
| background-secondary | #FBEEDB | Krem hangat, kartu dan panel |
| background-tertiary | #C4CE9A | Sage, pembuka, save the date, RSVP, hadiah, penutup |
| text-primary | #9D8F5B | Zaitun emas, judul script dan angka |
| text-secondary | #A69180 | Taupe, isi paragraf |
| text-tertiary | #7D4C4E | Mawar tua, nama dan judul aksen |
| button-background-primary | #B26D70 | Mawar, CTA utama |
| button-background-secondary | #A29166 | Zaitun, tombol sekunder ("Regretfully Decline") |
| button-text | #F5F0E0 / #E7E4DB | Teks tombol |

### Tipografi

- **Kapakana** 400 (script kaligrafi) untuk judul: 44 px dasar, 27–32 px pada judul section mobile.
- **Della Respira** (serif klasik bergaya ukiran) untuk isi: 16/24 px, berat 500. Angka hitung mundur 44 px.
- Ikon UI memakai Phosphor dan Font Awesome.

### Layout

- Mobile ≤960 px: satu kolom, gulir di dalam `.kat-page__side-to-side`, bukan di window.
- Desktop 1440 px: panel ilustrasi tetap **878 px** di kiri dan kolom undangan **562 px** di kanan, sama seperti template Aulia. [Desktop pembuka](render/desktop/00-opening.png) · [Desktop cover](render/desktop/01-cover.png)

## Alur section dan aset

Urutan tampil: pembuka → cover → kutipan → pasangan → save the date → acara + dresscode → RSVP → rundown → galeri foto → video → love story → live streaming → filter Instagram → amplop digital → kado (alamat + registry) → ucapan → terima kasih → penutup. Peta file ke elemen per section ada di [aset per section](data/aset-per-section.json).

| Section | Komposisi | Aset khusus |
| --- | --- | --- |
| Pembuka | Kanvas sage. Bingkai garis sudut emas di 4 sudut. Nama script di atas, foto pasangan dalam **bingkai potong kertas** sage berlapis bayangan. Dua buket bunga liar di sudut bawah, dua kupu-kupu, tombol pil mawar. [Lihat](render/motion/open-0000ms.png) | Ornamen sudut (SVG, dicerminkan 4×), mask bingkai potong (SVG 294×385), 6 batang bunga kiri dan 6 kanan, 2 kupu-kupu |
| Cover | Lukisan hutan berkabut penuh layar. Crest monogram bermahkota, cermin rococo emas berisi foto, peony dan bluebell menjalar, pita merah muda, plakat krem bernama + hashtag. [Lihat](render/mobile/02-cover.png) | bg-cover (lukisan hutan ±421×923), crest + mahkota, bingkai cermin emas (282×428) + mask foto, peony besar, pita, ivy, jamur, 3 kupu-kupu |
| Kutipan | Panggung **tirai merah muda** dengan pita, kutipan di tengah, angsa dan bunga di kaki tirai. [Lihat](render/scroll/01-y760.png) | Tirai penuh (421×631), valance, ikatan pita, angsa + bunga dasar |
| Pasangan | Garland lengkung bunga di atas judul. Potret oval dalam **bingkai berlekuk sage-mawar bertitik**, ranting bunga sakura dan peony. Nama script, divider scroll emas, kartu orang tua bergaris ganda. [Lihat](render/scroll/02-y1520.png) · [lanjutan](render/scroll/03-y2280.png) | Garland atas (391×261), bingkai potret (320×375), ranting bunga, peony, divider SVG, 2 kupu-kupu |
| Save the date | Kanvas sage berpola mahkota. Kartu krem bertepi gelombang, sudut scroll emas, mahkota kecil, **kalender bulanan** dengan tanggal dilingkari, siluet kastel samar di belakang. Buket teratai di kedua sisi. Empat kartu hitung mundur. [Lihat](render/scroll/04-y3040.png) | Watermark pola mahkota, kartu SVG + bingkai, gelombang putus-putus, siluet kastel (mask), mahkota, buket teratai kiri/kanan |
| Acara | Kanopi **dahan willow** menjuntai, judul, pil tanggal. **Lengkung bunga dengan gazebo** di taman sebagai kepala kartu acara. Ikon cincin dan mobil pengantin bergaris, garis pemisah, CTA peta. Peony dan scroll daun di kaki. [Lihat](render/scroll/05-y3800.png) · [lanjutan](render/scroll/06-y4560.png) | Dahan utama (390×260), 3 juntaian bunga, arch gazebo (437×274), lengkung bunga (463×308), 2 ikon acara SVG, peony + scroll akantus |
| Dresscode | Dua panel ikon dalam **bingkai scroll daun hijau** dengan bunga kecil, ikon jas dan gaun, lima swatch warna, catatan dalam kartu. [Lihat](render/scroll/07-y5320.png) | Bingkai scroll, peony kecil, ikon pakaian pria/wanita |
| RSVP | Garland mawar penuh lebar sebagai tepi atas section sage. Kartu krem dua langkah (status → jumlah), indikator langkah. [Lihat](render/scroll/08-y6080.png) | Garland mawar (Orn-rsvp-vine) |
| Rundown | Bingkai barok emas bergaris ganda berisi daftar jam. Peony kiri-kanan, **sepasang angsa** dan bunga di bawah. [Lihat](render/scroll/09-y6840.png) | Bingkai SVG, dasar bingkai, peony 2 varian, daun, cabang, angsa |
| Galeri foto | Judul + subjudul. Slider Swiper berpusat, **lengkung bunga dan pita** menaungi slide aktif, tombol panah bulat. [Lihat](render/scroll/10-y7600.png) | Garland lengkung (400×267), juntaian pita, bunga atas |
| Video | Judul script, pemutar YouTube (video.js), keterangan. [Lihat](render/scroll/11-y8360.png) | — |
| Love story | Foto latar penuh 390×680. **Bingkai sudut rococo emas berukir** dengan bunga di kiri atas. Kartu bab di bawah, panah dan titik bab. Fade antarslide. [Lihat](render/scroll/11-y8360.png) · [kartu](render/scroll/12-y9120.png) | Bingkai sudut (288×396), 3 kelompok bunga |
| Live streaming | Garland mawar menjuntai membingkai poster video, CTA "Open Link". [Lihat](render/scroll/12-y9120.png) | Garland mawar atas (375×130), juntaian samping |
| Filter Instagram | Pratinjau filter dengan tirai hijau, crest, kastel. Diletakkan di **padang bunga dan jamur**. [Lihat](render/scroll/13-y9880.png) | Lukisan padang (390×230), bunga depan, jamur, guci bunga, desain filter (Spark AR) |
| Amplop digital | Kanvas sage berpola mahkota. Kartu krem dengan siluet willow-kastel samar, tombol akordeon bank, formulir konfirmasi. [Lihat](render/scroll/14-y10640.png) | Pola mahkota, siluet kastel, cabang bunga kuning, bluebell + mawar sisi kanan |
| Kado | Alamat kirim + tombol salin, slider registry barang dengan status "Sold out". [Lihat](render/scroll/15-y11400.png) | Divider, foto barang |
| Ucapan | Judul, paragraf, input pil dengan tombol kirim bulat. [Lihat](render/scroll/16-y12160.png) | — |
| Terima kasih | **Pita satin zaitun** melilit kiri-kanan, ranting sakura, mawar dan teratai. [Lihat](render/scroll/16-y12160.png) | Pita kiri/kanan (233×349), ranting, buket dasar |
| Penutup | Mengulang pembuka: bingkai sudut, crest, foto dalam bingkai potong, buket bunga liar dengan tulip, mawar, dan kupu-kupu tambahan. [Lihat](render/scroll/18-y13680.png) | Varian bunga khusus penutup (tulip, mawar kiri bawah, kupu-kupu bertotol) |

## Transisi dan animasi

### Masuk halaman (pembuka)

Pembuka dirakit dalam dua tahap kelas pada `body`, sesudah loader selesai (`katLoadingDone`, atau +350 ms):

| Tahap | Waktu | Gerak |
| --- | --- | --- |
| `tc-stage-frame` | 0 ms | Bingkai foto naik dari 28 px dan scale .97 → 1. Bingkai potong +250 ms, judul nama +500 ms. |
| `tc-stage-ornaments` | +1000 ms | Sudut emas 0 / 150 / 300 / 450 ms. Batang bunga bergelombang dari dalam ke luar: myrtle 250 → bluebell 450 → batang tinggi 650 → anemone/painted lady 850 → blossom/daun 1050 → peony 1200 ms. Teks sapaan + CTA 1100 ms. Kupu-kupu 1350 dan 1500 ms. |

Semua memakai **1,6 dtk `cubic-bezier(.22,1,.36,1)`** (ease-out panjang). Buket kiri digeser −28 px, kanan +28 px, keduanya scale .95. [Data lapisan](data/lapisan-pembuka.json) · Frame muat: [0,5 dtk](render/motion/load-0500ms.png), [1,5 dtk](render/motion/load-1500ms.png), [3 dtk](render/motion/load-3000ms.png)

### Membuka undangan (pembuka → cover)

| Pemicu | Timing | Hasil |
| --- | --- | --- |
| Klik "Open Invitation" | `transition: all 1.8s cubic-bezier(.23,.56,.38,.78)` | Panel pembuka **bergeser ke atas** seperti tirai diangkat: −68 px (0,27 dtk), −633 (0,86), −804 (1,2), −940 (1,7), berhenti −1013 px (≈ −120%) pada 2,07 dtk. Dihapus dari DOM sebelum 4 dtk. |
| Cover diputar ulang | +350 ms setelah klik | Elemen `data-aos` di cover di-reset lalu dimainkan ulang. |
| `cover-stage-bg` | Saat cover siap | Lukisan hutan dan gradasi atas: opacity 0 → 1, scale .94 → 1. |
| `cover-stage-frame` | ≥1100 ms sesudahnya, menunggu foto dan mask selesai di-decode (maks. 1,8 dtk) | Bingkai cermin dan foto: scale .95 → 1, jeda .25 dtk. |
| `cover-stage-ornaments` | +1000 ms | Kaskade **240 ms per elemen**: top text 0 → crest .24 → bunga atas .48 → kupu-kupu kiri .72 → peony kanan .96 → kupu-kupu kanan 1,2 → myrtle 1,44 → bluebell 1,68 → kupu-kupu tengah 1,92 → kuncup 2,16 → peony kiri 2,4 → pita 2,64 → plakat nama 2,88 dtk. Ornamen kiri masuk dari −24 px, kanan dari +24 px. |
| `cover-frame-settled` | +2600 ms | `will-change` dilepas. |

Frame: [0](render/motion/open-0000ms.png) · [0,4 dtk](render/motion/open-0400ms.png) · [1 dtk](render/motion/open-1000ms.png) · [1,6 dtk](render/motion/open-1600ms.png) · [2,5 dtk](render/motion/open-2500ms.png) · [4 dtk](render/motion/open-4000ms.png) · [6,5 dtk](render/motion/open-6500ms.png) · [Rekaman](render/motion/pembuka-mobile.webm) · [Sampel](data/transisi-pembuka.json)

### Perpindahan antarsection (sistem reveal Bloomshire)

AOS bawaan **dimatikan** untuk section isi. Skrip template mengubah `data-aos` menjadi `data-bs-reveal` dan memakai IntersectionObserver sendiri:

1. **Pengelompokan.** Tiap kartu (`.couple-info`, `.event-item`, `.save-date-card`, `.agenda-card`, `.story-card-item`, `.hadiah-card`, palet dresscode, dll.) menjadi satu grup reveal. Sisa elemen ikut grup section.
2. **Garis pemicu.** Grup terpicu saat tepi atasnya melewati **88%** tinggi viewport (80% untuk header dan palet dresscode). Di dasar halaman semua grup tersisa langsung terpicu.
3. **Konten dulu, ornamen menyusul.** Elemen konten: jeda `160 ms × n` (maks. 480). Ornamen (kelas berisi `orn-`, `flank-`, `garland`, `butterfly`, `corner-botanical`): mulai sesudah konten, `min(80 × jumlah konten, 480) + 220 ms`, lalu `160 ms × n` (maks. 800). Section **kutipan, filter Instagram, dan galeri** kebalikannya: ornamen dulu, konten menyusul (+180 ms).
4. **Bentuk gerak.** Status awal hanya opacity 0 plus **geser 28 px** (`fade-*`, termasuk diagonal) atau scale .9 / .92 (`zoom-in*`), 1,06 (`zoom-out*`). Garland mawar mulai dari scale 1,22, garland atas 1,03. Saat terungkap: **1,6 dtk** konten, **1,8 dtk** ornamen, `cubic-bezier(.22,1,.36,1)`, properti `opacity, translate, scale` (properti individual, bukan `transform`, sehingga tidak bentrok dengan animasi goyang).
5. **Urutan khusus.** Peony dresscode masuk 450 ms sesudah bingkainya dengan scale ±.6 → 1 selama 2 dtk (`cubic-bezier(.16,1,.3,1)`). Scroll acara 900 ms. Item filter 750 + 220 n ms. Ornamen belakang filter 1700 + 240 n ms, gambar filter 2250 ms. Kartu dengan sulur agenda menambah 500 ms ke semua elemen non-sulur.
6. **Penutup.** Urutan tetap 18 langkah, jeda 0 lalu 1000 + 240 ms per langkah: bingkai → header lengkung → teks atas → crest → sudut atas → buket belakang → kupu-kupu → buket depan → sudut bawah → judul → teks bawah.
7. **Hemat daya.** Section di luar viewport ±250 px diberi `bloomshire-offscreen`, sehingga semua animasi di dalamnya `animation-play-state: paused`.

Tidak ada transisi geser atau pudar di antara section. Kesan "pindah halaman" datang dari pergantian warna kanvas sage ↔ krem dan garland atau lengkung yang menjadi tepi atas tiap section baru.

### Gerak ambien (berulang)

| Keyframe | Isi | Pemakaian |
| --- | --- | --- |
| floralSwayLeft / Right (+Flipped) | rotate −2,8° → 2,2°, 4,5–5,8 dtk, ease-in-out, alternate | Batang bunga di sisi kiri/kanan. Durasi dan jeda tiap batang dibedakan (0–1,4 dtk) agar tidak serempak. |
| floralSwaySoft | rotate ±1,8° + scale .995–1,005, 4,2–4,8 dtk | Kepala bunga besar (peony, anemone, painted lady) |
| floralSwayHanging, VineRight, Ribbon | rotate ±2,5° | Juntaian willow, sulur, pita |
| butterflyFlap Yellow/Purple/Pink/Rotated | scale sumbu (.82–1,06) + naik 1–4 px + rotate ±2°, 2,6–2,8 dtk | Kupu-kupu (kepakan di tempat) |
| fly-1 / fly-2 + flap | Lintasan diagonal dengan scaleX .8 ↔ 1 | Kupu-kupu terbang melintas |
| swanFloat | translateY 0 → −4 px, rotate ±.6° | Angsa di kutipan dan rundown |
| goyang | rotate ±3° | Ornamen kecil |

Daftar lengkap ada di [keyframes](data/keyframes.json). Komponen interaktif: galeri **Swiper** berpusat (speed 1050 ms, jarak −36 px, lightGallery fade 500 ms). Love story **Slick fade** 600 ms `cubic-bezier(.25,1,.5,1)`. Hadiah Swiper 400 ms. Akordeon bank slideToggle 300 ms. RSVP berganti langkah. Tombol musik dan bahasa tersembunyi saat menggulir turun.

### Catatan teknis

- Panel pembuka menganimasikan `top` lewat `transition: all`, bukan `transform`, sehingga memicu layout tiap frame. Di Rimba sebaiknya `translateY`.
- `prefers-reduced-motion` tidak dihormati.
- Reveal memakai `translate`/`scale` individual. Ini aman dipadukan dengan keyframe goyang yang memakai `transform`. Pola yang layak ditiru.

---

## Kebutuhan aset untuk template master Rimba baru

Daftar ini adalah slot yang harus diisi render Anda sendiri agar setara referensi. Ukuran = ukuran tampil CSS pada 390 px. Render minimal **2×**, PNG/WebP transparan kecuali disebut latar.

### A. Wajib, tidak bisa diganti CSS

| # | Aset | Ukuran tampil | Dipakai di | Catatan |
| --- | --- | --- | --- | --- |
| 1 | Lukisan latar hutan/taman berkabut, portrait | 421×923 | Cover, desktop panel kiri | Latar penuh, boleh JPG/WebP. Perlu versi lanskap untuk desktop 878×900. |
| 2 | Crest monogram bermahkota (barok emas) | 200×133 + perisai 81×84 | Cover, penutup | Perisai kosong. Monogram diisi teks. |
| 3 | Bingkai cermin rococo emas (pigura foto cover) | 282×428 | Cover | Perlu **mask** bentuk bagian dalamnya. |
| 4 | Bingkai "potong kertas" sage (outline + mask) | 294×385 | Pembuka, penutup | Idealnya SVG agar warna mengikuti tema. |
| 5 | Ornamen sudut garis emas | 194×332 | Pembuka, penutup | Satu berkas, dicerminkan 4×. SVG. |
| 6 | Batang bunga liar terpisah, **min. 8 jenis** (myrtle, bluebell, batang tinggi, anemone, blossom, painted lady, daun, peony) | 85–185 × 100–250 | Pembuka, cover, penutup | Harus **terpisah per batang** agar bisa bergoyang dan masuk bertahap. |
| 7 | Peony besar merah muda (2 sudut) | 100–200 | Cover, pasangan, rundown, acara | |
| 8 | Kupu-kupu, min. 4 warna (kuning, ungu, pink, oranye) | 25–40 | Hampir semua section | Satu pose cukup. Kepak dibuat CSS. |
| 9 | Pita satin merah muda (bow) | ±110 | Cover | |
| 10 | Panggung tirai merah muda + valance + ikatan pita | 421×631 | Kutipan | Satu lukisan utuh. |
| 11 | Sepasang angsa | ±150 | Kutipan, rundown | |
| 12 | Garland lengkung bunga (atas judul) | 391×261 | Pasangan, galeri | |
| 13 | Bingkai potret oval berlekuk bertitik | 320×375 | Pasangan | Perlu mask oval. |
| 14 | Ranting bunga sakura/liar diagonal | 260×175 | Pasangan, terima kasih | |
| 15 | Kalender: kartu bertepi gelombang + sudut scroll + siluet kastel | 338×392 | Save the date | Disarankan SVG. Siluet kastel dipakai juga sebagai mask di amplop. |
| 16 | Pola mahkota/fleur samar (tile) | tile | Save the date, amplop | |
| 17 | Buket teratai/lily kiri-kanan | 90×130 | Save the date | |
| 18 | Dahan willow menjuntai + 3 juntaian bunga | 390×260 | Acara | |
| 19 | Lengkung bunga dengan gazebo di taman | 437×274 + 463×308 | Acara | Kepala kartu acara. |
| 20 | Peony + scroll daun akantus hijau (kaki kartu acara) | 150×140 ×2 | Acara | |
| 21 | Bingkai scroll daun untuk ikon dresscode + peony kecil | 149×149 | Dresscode | |
| 22 | Garland mawar penuh lebar | 390×±140 | RSVP | Tepi atas section sage. |
| 23 | Bingkai barok emas rundown + ornamen dasar | 346×250 | Rundown | SVG. |
| 24 | Bingkai sudut rococo berukir untuk foto love story | 288×396 | Love story | Plus 3 kelompok bunga. |
| 25 | Garland mawar menjuntai untuk video | 375×130 | Live streaming/video | |
| 26 | Padang bunga dengan jamur dan guci (strip bawah) | 390×230 | Filter IG / pratinjau | |
| 27 | Pita satin zaitun melilit (kiri/kanan) | 233×349 | Terima kasih | |
| 28 | Varian bunga penutup (tulip, mawar sudut, kupu-kupu bertotol) | 80–126 | Penutup | |

### B. Bisa dibuat kode atau aset umum

- Divider scroll emas, garis putus gelombang, mahkota kecil, ornamen judul. Lebih baik dibuat sebagai SVG agar warnanya bisa diubah per preset.
- Ikon acara (cincin, mobil pengantin), ikon pakaian pria/wanita, ikon hadiah, ikon musik. Bisa memakai set ikon garis (Phosphor/Lucide) atau SVG gambar sendiri.
- Font: Kapakana dan Della Respira tersedia di Google Fonts (OFL). Keduanya perlu di-self-host sebagai WOFF2 di folder `public/fonts` template.

### C. Media contoh (demo katalog)

- Foto pasangan regency: 1 cover landscape-portrait (pasangan duduk di tepi danau), 1 pembuka (berpelukan), 1 mempelai pria, 1 mempelai wanita. Semuanya **4:5 atau 3:4**.
- Galeri min. 5 foto portrait 2:3. Love story 3 foto portrait penuh (390×680 → 9:16).
- Poster video 16:9 (atau video demo).
- Musik instrumental orkestra **berlisensi** (referensi memakai cover *A Thousand Years*; jangan dipakai ulang).
- Desain bingkai filter Instagram 9:16 jika fitur filter ikut dibuat.

### D. Selisih fitur dengan skema Rimba

Section referensi berikut **belum ada** di `sections` konfigurasi Rimba (cover, greeting, couple, lovestory, akad, resepsi, rundown, dresscode, gallery, video, rsvp, gift, turut, closing). Perlu keputusan apakah ditiru, digabung, atau dilewati:

| Referensi | Usulan |
| --- | --- |
| Kutipan (tirai) | Gabung ke `greeting`, atau tambah varian kutipan |
| Save the date + kalender + hitung mundur | Gabung ke `akad`/`resepsi` atau header acara |
| Live streaming | Belum ada field. Pakai `video` atau perlu field baru |
| Filter Instagram | Belum ada field. Butuh aset filter dan tautan |
| Registry barang (sold out) | Belum ada. `giftShipping` hanya alamat |
| Ucapan (wishes) | Cek dukungan renderer |

Sebaliknya, `turut` (turut mengundang) dan `akad` terpisah ada di Rimba tetapi tidak di referensi, sehingga perlu **ornamen tambahan** (mis. bingkai kartu nama atau garland kecil) yang tidak ada padanannya di daftar A.

## Cakupan tangkapan

Frame gulir mobile berurutan per 760 px ada di [render/scroll](render/scroll) ([indeks](data/scroll-frames.json)). Data elemen, jenis reveal, dan animasi per section ada di [sections.json](data/sections.json). Formulir RSVP, amplop, dan ucapan tidak dikirim. Nomor rekening tidak direkam. Video YouTube direkam sebagai poster.
