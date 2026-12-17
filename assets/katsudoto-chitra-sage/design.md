# Bedah referensi: Katsudoto "Chitra" (preset Sage)

Sumber: https://chitrasandi.katsudoto.id/970223 (diambil 15 Desember 2026, layar 390×844 DPR2 dan desktop 1440×900).
Kelas body: `chitra sage preset-sage`. Template ini satu keluarga dengan preset warna lain (sky-blue, noni, red-pastel, dan seterusnya).

> **Catatan karakter.** Meski diminta sebagai kategori Floral, referensi ini **tidak punya satu pun ornamen bunga**. Semua gambar adalah foto pasangan. Unsur "floral" hanya tanaman merambat di dalam foto prewedding. Gaya aslinya *sage minimalist, berbasis foto*. Lihat bagian **Kekurangan** untuk yang perlu dibuat agar sah sebagai master Floral.

Arsip tidak memuat daftar ucapan tamu. Satu dari enam ucapan berisi tautan, kemungkinan spam. Karena itu `12-wedding_wish` (daftar) dan frame scroll 11–12 tidak disimpan; yang disimpan hanya gambar formnya.

## 1. Palet (preset sage)

| Peran | Nilai | Dipakai di |
|---|---|---|
| Primary (gelap) | `#53594A` | tombol, kartu rekening, footnote, ujung gradien |
| Secondary | `#919B8D` | section berlatar (cover, gallery, video, footer), awal gradien |
| Tertiary (latar terang) | `#EEF3F1` | latar default semua section terang |
| Quaternary | `#E7EBE9` | kartu dan bidang halus |
| Teks | `#3F3F3F` | semua heading dan body di latar terang |
| Teks di latar gelap | `#FFFFFF` | |
| Overlay foto sampul | hitam ±40% (`.highlight`) | menggelapkan foto agar teks putih terbaca |

Gradien:
- Quote: `linear-gradient(153.07deg, #919B8D 11.92%, #53594A 110.81%)`
- Kepala kartu acara (hari dan tanggal): `linear-gradient(98deg, #53594A 0, #919B8D 54.84%, #EEF3F1 99.59%)`, memudar ke kanan.
- Kartu RSVP dan rekening: sage ke primary, dengan arah serupa.

## 2. Tipografi

| Peran | Referensi | Ukuran (mobile) | Pengganti lokal Rimba |
|---|---|---|---|
| Script (nama, "The Wedding of", "Save The Date", "Saturday", "Wedding Gift/Wish") | **Creattion Demo** (font *demo*, tidak boleh untuk komersial) | 43–87px, putih atau `#3F3F3F` | **Mrs Saint Delafield** (tulisan tangan tipis miring) |
| Serif judul (nama mempelai, "Our Story", "Galery Photo", "Akad Nikah", "RSVP") | **Instrument Serif** 400 | 28–44px | **Instrument Serif** (ada di lokal, sama persis) |
| Sans (body, label, tombol, countdown) | **Visia Pro** Light/SemiBold/Bold/Heavy (komersial) dan Montserrat | 12–20px; countdown Bold 35px | **Jost** 300/500/600 |
| Eyebrow huruf renggang ("WEDDING INVITATION", "May 04th, 2024") | sans, letter-spacing ±0.2–0.3em | 14–18px | Jost 400, tracking .25em |

Tanggal ditulis "May 04<sup>th</sup>, 2024", dengan ordinal superskrip.

## 3. Layout

- **Mobile:** satu kolom penuh, lebar 390, dalam scroller `.kat-page__side-to-side` (tinggi total ±10.800px). Section bergantian antara latar terang `#EEF3F1` dan latar sage `#919B8D` (sampul, galeri, video, footer) atau gelap `#53594A` (quote, footnote).
- **Desktop** (`data/layout-desktop.json`): `.primary-pane` **fixed 878px** di kiri berisi foto sampul dengan nama besar "Hai {tamu}"; `.secondary-pane` **562px** di kanan berisi undangan yang di-scroll. Lihat `render/desktop/`.
- Kartu: radius ±16–20px, bayangan lembut. Tombol: pil radius 24–25px, garis tipis `#3F3F3F` atau isi `#53594A`.
- Tidak ada pemisah section (tanpa gelombang atau ornamen); peralihan antar section hanya lewat **pergantian warna latar**.

## 4. Pembuka (opening)

Lapisan `.top-cover` (lihat `data/lapisan-pembuka.json`):
1. Foto sampul penuh layar (`#cover-opening`, slider slick fade, autoplay 3000ms, speed 500ms, linear; berisi **1 foto**, jadi tidak berganti).
2. Overlay `.highlight` gelap: AOS `zoom-out` 1000ms.
3. Nama "Chitra & Sandi" (script putih 68px, dua baris): `zoom-out` 1200ms.
4. "Hai / {Nama tamu}" (sans renggang): `fade-up` 1000ms, delay 100ms.
5. Tombol "Open Invitation" (pil `#53594A`, teks putih): wrapper `fade-up` 1000ms, delay 400ms.

Waktu terukur (`data/pembuka-intro.json`, t dihitung dari mulai muat halaman, tombol siap ±2,5s):

| t | Nama (h1) | Sapaan | Tombol | Overlay |
|---|---|---|---|---|
| 2,55s | op .05, scale 1.19 | op 0, y+100 | op 0, y+100 | op .07, scale 1.19 |
| 2,95s | op .70, scale 1.06 | op .68, y+32 | op .09, y+90 | op .80 |
| 3,35s | op .96, scale 1.008 | op .97 | op .80, y+20 | op .99 |
| 3,76s | selesai | selesai | op .99 | selesai |

Jadi semua elemen tampil dalam ±1,2s, dengan zoom-out dari ±1.2 ke 1 dan easing `ease`.

**Transisi buka** (`data/transisi-pembuka.json`): `.top-cover` diberi kelas `hide` dengan `transition: all 1.8s cubic-bezier(.23,.56,.38,.78)` dan bergerak **naik** sampai `top` sekitar −1013px (−120%). Setelah ±3s elemen dihapus dari DOM. Ini sama dengan tirai Eleanor. Video: `render/motion/pembuka-mobile.webm`, yang hanya berisi pembuka dan sampul.

## 5. Section, desain, dan animasi

AOS global: easing `ease`, durasi default 400 (ditimpa per elemen: 1000/1200/1500/2000), sebagian besar **sekali tampil** (`once`). Hanya 2 elemen yang `once=false`, yaitu foto bulat mempelai (`zoom-in` 1000), sehingga animasi foto itu berulang setiap kali masuk layar. Ringkasan kombinasi: `data/aos-summary.json` (fade-up 64×, zoom-in 10×, zoom-out 7×, fade-left 5×, fade-down 1×, zoom-out-up 1×).

| # | Section | Latar | Isi dan desain | Animasi masuk |
|---|---|---|---|---|
| 02 | Sampul utama | foto penuh, overlay gelap, `#919B8D` | Eyebrow "WEDDING INVITATION", nama script putih 68px, tanggal renggang, tombol garis putih "E-Invitation" (buka e-ticket) | head `zoom-in` 1000; eyebrow `fade-down`; nama `fade-up` +100; tanggal +200; tombol +300 (1200); foto dan overlay `zoom-out` **2000ms** (efek mendekat pelan) |
| 03 | Couple | `#EEF3F1` | Script "The Wedding of", sapaan miring kecil; kartu putih per mempelai: **foto bulat** (200px pria, 120px wanita), nama Instrument Serif 44px, orang tua, tombol IG pil garis; "&" script 87px opacity .25 di antaranya | judul `zoom-in`; foto `zoom-in` (berulang); teks `fade-up`; "&" `zoom-in` 1500 |
| 04 | Quote | gradien sage 153° | QS Ar-Rum 21, teks putih rata tengah | `fade-up` 1000 |
| 05 | Our Story | `#EEF3F1` | Judul serif; **kartu foto 350×467 radius besar** dengan teks putih di atas foto (script "Our Memories" dan paragraf); slider fade 2 halaman, panah kiri/kanan, indikator garis; teks panjang **scroll di dalam kartu** | judul dan caption `fade-up`; navigasi `fade-up` 1200; ganti halaman fade 300ms `cubic-bezier(.77,0,.18,1)` |
| 06 | Galeri | `#919B8D` | Judul serif putih "Galery Photo", subjudul miring; foto utama 350×427 radius; **strip thumbnail** di bawah (thumbnail aktif lebih besar dan berbingkai) | judul `fade-up`; slider `fade-up` 1200; tiap thumbnail `fade-left` bertahap 0/200/400… ms; ganti foto fade 300ms `cubic-bezier(.77,0,.18,1)` |
| 07 | Video | `#919B8D` | "The Happiest Moments", video YouTube 320×180 radius, autoplay saat terlihat | judul `zoom-out-up`; kotak `zoom-in` |
| 08 | Save the Date | `#EEF3F1` | Script "Save The Date", tanggal renggang, garis tipis; **4 kotak hitung mundur** bergaris (Visia Bold 35px); tombol pil garis "+ Add to Calendar" | blok `zoom-out` 1200; judul `zoom-in`; tanggal `fade-up` +300; kotak `fade-up` 100/300/500/700 (1200); tombol +1100 |
| 09 | Acara | `#EEF3F1` | Judul serif "The Wedding Day" dan "save the date" miring; **kepala kartu bergradien** (script "Saturday" dan tanggal putih); daftar acara (Akad, Resepsi, Night Party) masing-masing dengan **pil jam bergaris**; nama dan alamat gedung; tombol "View Maps" | judul `zoom-in` 1500; kartu dan isinya `fade-up` |
| 10 | Rundown | `#EEF3F1` | Judul serif, subjudul "Resepsi"; timeline vertikal **garis putus-putus** dengan titik bulat sage; jam di kiri, kegiatan di kanan | tanpa AOS |
| 11a | RSVP | `#EEF3F1` | **E-ticket**: kartu sage berisi foto, QR code, nama tamu, detail acara, tombol "Download E-Invitation"; kotak status "Will Attend…"; tombol "Change" | judul `zoom-in` 1500; kartu `fade-up` 1200 |
| 11 | Wedding Filter | `#EEF3F1` | Judul, keterangan miring, tombol pil "Use Filter" (filter Instagram) | `fade-up` 0/200/400 (1200) |
| 11b | Wedding Gift | `#EEF3F1` | Script judul, keterangan miring; **select bank** (isi `#53594A`); kartu rekening gradien (nama bank, nomor dan ikon salin, atas nama, **QR**); **form konfirmasi** 2 langkah (nama, pemilik rekening, pesan, nominal, unggah bukti) dengan tombol Next/Confirm | judul `zoom-in` 1500; keterangan `fade-up` |
| 12 | Wedding Wish | `#EEF3F1` | Script judul; input pil dan tombol "Send" isi `#53594A`; daftar ucapan (nama Visia Heavy 20px), tombol "Show more comments" | judul, form, dan tiap ucapan `fade-up` 1200 |
| 13 | Terima kasih | `#EEF3F1` | Judul serif "Thank You" dan paragraf | tanpa AOS |
| 14 | Footnote | `#53594A` | Tanggal renggang putih, nama script besar 73px | tanggal `fade-up`; nama `fade-up` 1500 |
| 15 | Footer | `#919B8D` | "Powered by Katsudoto" (diganti logo Rimba di template kita) | — |

## 6. Transisi antar section

**Tidak ada transisi khusus.** Halaman di-scroll biasa (tanpa snap atau sticky). Perpindahan terasa lewat:
1. pergantian blok warna (terang, sage, gelap), dan
2. AOS yang terpicu saat elemen masuk layar.

## 7. Animasi ambient

- Piringan musik di kiri bawah berputar (`play-music`, rotate 360°) selama musik berbunyi.
- Slider sampul: fade autoplay 3s, tapi hanya 1 foto, jadi diam.
- tsParticles dimuat tetapi **tidak dipakai** (tidak ada instance).
- Tidak ada goyang daun, kupu-kupu, atau partikel. Semua gerak ada di AOS dan zoom-out foto.

## 8. Fitur

Sampul dengan nama tamu, musik (lagu berlisensi: Diana Ross & Westlife, **tidak boleh dipakai**), couple dan Instagram, quote, love story slider, galeri dengan thumbnail dan lightbox, video YouTube, hitung mundur dan tambah ke kalender, acara dengan peta, rundown, RSVP e-ticket QR yang bisa diunduh, filter Instagram, amplop digital dengan QR dan form konfirmasi transfer, ucapan dengan "lihat lebih banyak", terima kasih, dan footnote.

## 9. Kekurangan untuk master Floral Rimba

### Aset yang harus dibuat (referensi tidak punya)
Agar sah sebagai **Floral** dan tidak sekadar menyalin gaya minimalis, perlu set botani sage yang meneruskan tanaman merambat di foto:
1. `hanging-vine-left` / `-right`: sulur ivy atau eucalyptus menjuntai dari atas, untuk sampul, couple, dan footnote (PNG transparan, tegak ±600×1200).
2. `eucalyptus-sprig`: ranting kecil untuk pembatas judul, misalnya di bawah "The Wedding of" dan "Save The Date".
3. `portrait-wreath`: lingkaran daun tipis yang membingkai foto bulat mempelai.
4. `white-blossom-cluster`: bunga putih kecil (baby's breath atau mawar putih) untuk sudut kartu acara, rekening, dan RSVP.
5. `leaf-corner`: sudut daun untuk kartu story dan galeri.
6. `fern-divider`: daun pakis horizontal pengganti garis tipis Save the Date.
7. `floating-leaf` 1–2 lembar: untuk gerak ambient ringan (opsional).

### Foto demo yang dibutuhkan
Referensi bergantung penuh pada foto: 2 sampul tegak (≥1080×1920, latar dinding abu dan tanaman), 2 potret tunggal untuk foto bulat, 2 foto story tegak (3:4), 5+ foto galeri, 1 video. Foto demo Rimba yang ada bernuansa taman; sebaiknya dirender ulang dengan **latar studio abu-sage** agar serasi dengan palet.

### Desain dan font
- Creattion Demo (lisensi demo) dan Visia Pro (komersial) tidak boleh dipakai. Penggantinya Mrs Saint Delafield dan Jost; Instrument Serif tetap.
- Musik referensi berlisensi. Pakai audio milik Rimba.

### Fitur yang belum ada di Rimba
- **RSVP e-ticket dengan QR dan unduhan:** belum ada (QR di Rimba hanya untuk pembayaran Midtrans).
- **Filter Instagram:** belum ada.
- **Form konfirmasi transfer hadiah dari tamu** (pilih bank, unggah bukti): belum ada. Rimba hanya menampilkan rekening dan alamat kirim.
- Video YouTube, ucapan tamu, hitung mundur, kalender, dan peta **sudah didukung**.

## 10. Isi arsip

- `render/mobile/`: per section (tanpa daftar ucapan), plus `05b` slider story, `11a` RSVP, `11b` gift, dan `12` form ucapan saja.
- `render/desktop/`: pembuka dan sampul 1440×900.
- `render/scroll/`: frame scroll setiap 760px (frame 11–12 dibuang karena berisi ucapan).
- `render/motion/`: frame muat dan buka (390px), `pembuka-mobile.webm`.
- `data/`: lapisan dan transisi pembuka, intro, AOS, slider, section, layout desktop, keyframes, scroller, dan scroll-frames.
