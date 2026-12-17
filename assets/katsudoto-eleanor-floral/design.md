# Bedah undangan floral Lilia & Marcello (Eleanor)

Template **Eleanor**, preset **Original** (Katsudoto, tier exclusive, `data-template="eleanor"`). Diukur dengan Chromium pada 390 × 844 CSS px (mobile) dan 1440 × 900 CSS px (desktop), 15 Desember 2026. [Undangan sumber](https://liliamarcello.katsudoto.id/816257)

> Berkas aset asli tidak diarsipkan. Aset dan musik itu milik Katsudoto, dan unduhan langsung dari CDN-nya ditolak. Folder ini hanya menyimpan tangkapan layar, ukuran render, dan data gerak sebagai acuan. Template Rimba yang baru harus memakai aset render sendiri.
>
> Frame daftar **ucapan tamu** sengaja tidak diarsipkan: di undangan demo itu ada komentar spam yang memuat tautan situs dewasa. Strukturnya dijelaskan dengan teks di bawah.

## Arah desain

Taman kaca (*orangery*) bergaya lukisan cat minyak impresionis: jendela lengkung tinggi, kursi santai, dan semak mawar menjadi **satu latar tetap** di belakang seluruh undangan. Di atas latar itu, bunga potong bersaturasi tinggi (lili stargazer merah muda, dahlia dan krisan burgundy, alstroemeria, tulip, magnolia, ranunculus merah, nerine kuning-merah muda) tumbuh dari tepi layar. Aksennya **hijau zaitun dan merah anggur**, jadi terasa lebih berani daripada floral pastel.

Berbeda dari Bloomshire yang berganti kanvas sage/krem per section, Eleanor **tidak punya warna section sama sekali**. Semua section transparan di atas lukisan yang sama, sehingga undangan terasa seperti satu ruangan yang digulir.

### Palet (token CSS preset Original)

| Token | Hex | Pemakaian |
| --- | --- | --- |
| background-primary | #FAF2CE | Krem mentega: kartu, footer, isian panel |
| background-secondary | #FCF7F1 | Krem putih: pusat gradasi radial di belakang teks pembuka/penutup |
| background-tertiary | #677013 | Zaitun |
| text-primary | #677013 | Zaitun: semua judul script, angka hitung mundur, label |
| text-secondary | #991432 | Merah anggur: nama mempelai, "Saturday", aksen |
| text-tertiary | #0A0A0A | Isi paragraf |
| button-background-primary | #677013 | Tombol zaitun ("Open Invitation", "View Maps", "Use Filter") |
| button-background-secondary | #991432 | Tombol merah anggur (dropdown bank, "Next", "Send") |
| button-text | #FFF8E6 / #F8F5F0 | Teks tombol |

### Tipografi

- **Niconne** 400 (script kaligrafi lembut) untuk semua judul: 44 px; angka hitung mundur 62 px; judul subbagian 27,5 px.
- **Brygada 1918** 400/700 (serif buku klasik) untuk isi: 16 px. Label kecil "Wedding Invitation" dan hashtag memakai serif yang sama.
- Ikon UI memakai Phosphor dan Font Awesome. Ikon dresscode berupa gambar garis (jas, gaun).

### Layout

- Mobile ≤960 px: satu kolom. Gulir terjadi di dalam `.kat-page__side-to-side`, bukan di window.
- Latar `section.hero` **position: fixed** 390 × 844, berisi `bg-hero` (lukisan orangery), dengan animasi `scaleAnimate` 15 dtk (scale 1,5 → 1). Semua section di atasnya transparan.
- Desktop 1440 px: panel kiri tetap **878 px** dan kolom undangan **562 px** di kanan, seperti Bloomshire. Panel kiri menampilkan **foto pasangan penuh** dengan bunga yang sama di kedua tepi. [Desktop pembuka](render/desktop/00-opening.png) · [Desktop cover](render/desktop/01-cover.png)

## Alur section dan aset

Urutan tampil: pembuka → cover → mempelai → galeri foto → video → save the date → acara + dresscode → rundown → live streaming → RSVP → love story → filter Instagram → amplop digital + kirim hadiah + rekomendasi kado → kutipan → ucapan → terima kasih → penutup → footer.

Nama file pada tabel adalah nama aset Katsudoto, dicatat hanya sebagai peta. Ukuran dan posisi render setiap file ada di [aset per section](data/aset-per-section.json).

| Section | Komposisi | Aset khusus |
| --- | --- | --- |
| Pembuka | Lukisan orangery penuh layar dengan gradasi krem radial di tengah. Bintang + label tamu ("VIP"), nama script dua baris, sapaan tamu, tombol zaitun. Dua **tiang bunga tinggi** simetris di kiri dan kanan (lili, dahlia, alstroemeria, nerine), **hamparan bunga padat** di dasar, dua kupu-kupu. [Lihat](render/mobile/00-opening.png) | bg-hero, 7 batang bunga per sisi (Orn-04, 06, 09, 12, 19, 29, 30, dicerminkan), hamparan dasar tiga potong (Orn-26 kiri, 27 tengah, 28 kanan), kupu-1 (biru), kupu-2 (merah muda) |
| Cover | Label "Wedding Invitation", nama satu baris, hashtag. Foto dalam **bingkai kapsul** bergaris zaitun tebal, dengan rangkaian dahlia, lili putih, dan alstroemeria di dasar bingkai. Tangkai daun dan kuncup di kedua sisi. [Lihat](render/mobile/03-cover.png) | frame-cover (300 × 472), Orn-01..05 (rangkaian dasar, tangkai samping) |
| Mempelai | "The Wedding of", foto **oval** per mempelai yang dirangkai dahlia merah, lili, dan daun di **satu sisi** (pria di kiri, wanita di kanan, dicerminkan). Nama script merah anggur, nama orang tua, IG bergaris bawah, "&" di antaranya. [Lihat](render/scroll/01-y760.png) · [lanjutan](render/scroll/02-y1520.png) | frame-couple (274 × 374, 2×), Orn-06..09 |
| Galeri foto | Judul + slider foto utama bersudut membulat, mawar burgundy di dua sudut bawah, **tangkai anyelir** dan lili putih di sisi. **Strip thumbnail** di bawah (Slick + lightGallery). [Lihat](render/scroll/03-y2280.png) | Orn-02, 04, 10, 11 (diulang per slide) |
| Video | "Our Footage", pemutar YouTube, keterangan. [Lihat](render/mobile/06-gallery_video.png) | — |
| Save the date | Judul, **empat kartu kaca** krem transparan bergaris zaitun (grid 2 × 2), angka Niconne 62 px, tombol "Add to Calendar". Tangkai bunga di kedua tepi, dua kupu-kupu terbang. [Lihat](render/scroll/04-y3040.png) | Orn-03, 12, 13, kupu-1, kupu-2 |
| Acara | "It's Wedding Day", hari besar merah anggur, tanggal tiga kolom dengan garis pemisah. Setiap acara ada di dalam **lengkung teralis kayu hijau** (arbor), dengan ikon cincin atau gelas, judul script, jam, tempat, alamat miring, tombol peta. Rangkaian bunga dan daun hosta di kaki teralis. [Lihat](render/scroll/05-y3800.png) · [resepsi](render/scroll/06-y4560.png) | frame-event (577 × 683, 2×), Orn-14..18, Orn-03..06, 12, 13 |
| Dresscode | Judul, tema, dua **kartu ikon bergaris zaitun** (gaun "Garden Party", jas "Garden") yang **berselang kiri-kanan**, dengan empat swatch bulat di sebelahnya, lalu catatan dalam kartu putih. [Lihat](render/scroll/07-y5320.png) | ic-dress-woman-garden-party, ic-dress-man-garden (84 × 84) |
| Rundown | Kartu krem dengan **garis waktu putus-putus vertikal** dan bulatan kosong, jam di kiri, acara di kanan. [Lihat](render/mobile/09-rundown.png) | — |
| Live streaming | Kartu bergaris zaitun berisi poster video dan tombol "Open Link". [Lihat](render/mobile/10-live_streaming.png) | — |
| RSVP | Kartu krem **bertutup lengkung** dengan rangkaian lili, dahlia, dan nerine di sepanjang lengkungnya. Status hadir, tombol "Change". [Lihat](render/scroll/09-y6840.png) | Orn-23 (garland lengkung) |
| Love story | Foto bertutup membulat, kartu bab (judul, cerita, panah bulat zaitun, "1 / 2", titik). Tangkai lili merah muda di kedua sisi foto. [Lihat](render/mobile/11-love_story.png) · [kartu](render/scroll/10-y7600.png) | Orn-04, 20, 21 |
| Filter Instagram | Teks, pratinjau filter berbentuk layar ponsel yang dibingkai tangkai bunga di dua sisi, tombol "Use Filter", kupu-kupu. [Lihat](render/mobile/12-filter_instagram.png) | Orn-06, 07, 09, 10, 22, kupu-1, kupu-2 |
| Amplop digital | Dropdown bank merah anggur, kartu QR + nomor rekening + "Copy", formulir (nama, pemilik rekening, pesan, nominal), tombol "Next", unggah bukti transfer. [Lihat](render/scroll/11-y8360.png) · [form](render/scroll/12-y9120.png) | — |
| Kirim hadiah | "Send us a gift", kartu alamat dengan **sudut bunga merah kecil**, "Copy Address". "Gift Recommendations": kartu barang (nama, foto, harga, jumlah, "Gift Details") dalam slider. [Lihat](render/scroll/13-y9880.png) | Orn-leaf / sudut bunga kecil |
| Kutipan | **Bingkai oval tinggi** bergaris zaitun tipis dengan gradasi krem, dirangkai tangkai lili, ranunculus, dan bunga kuning di kiri-kanan. Kutipan di tengah. [Lihat](render/mobile/13-quote.png) | Orn-09, 19, 24, 25 (+ oval CSS 340 × 472) |
| Ucapan | Textarea, tombol "Send" merah anggur, lalu daftar kartu ucapan krem (nama zaitun, tanggal, isi, ikon hapus) dengan paginasi. | — |
| Terima kasih | Judul + paragraf, tanpa ornamen. [Lihat](render/mobile/15-greet_thanks.png) | — |
| Penutup | Mengulang komposisi pembuka: tiang bunga, hamparan dasar, kupu-kupu. Isinya label, nama tiga baris, hashtag, tanggal. [Lihat](render/mobile/16-footnote.png) | Sama dengan pembuka |

## Transisi dan animasi

### Masuk halaman (pembuka)

Semua lapisan pembuka memakai AOS. Durasinya panjang (2,4–3 dtk, easing bawaan `ease`), dan urutannya **dari dasar ke atas**: bunga seolah tumbuh dulu, baru teks muncul. [Data lapisan](data/lapisan-pembuka.json)

| Waktu | Lapisan | Gerak |
| --- | --- | --- |
| 0 ms | Lukisan latar | `scaleAnimate` 15 dtk, scale 1,5 → 1 (zoom-out sangat pelan) |
| 500 ms | Hamparan dasar kiri dan kanan | zoom-in-right / zoom-in-left, 2,7 dtk |
| 700 ms | Hamparan dasar tengah | fade-right, 2,7 dtk |
| 800 ms | Batang bawah (Orn-09) | zoom-in-up, 2,7 dtk |
| 1000 ms | Kupu-kupu biru | zoom-in, lalu terbang |
| 1400 ms | Batang tinggi (Orn-12) | fade-up |
| 1500 ms | Kupu-kupu merah muda | zoom-in, lalu terbang |
| 1800 ms | Rumpun kecil (Orn-30) | zoom-in-right |
| 2300 ms | Batang tengah (Orn-19) | fade-up |
| 3000–3100 ms | Batang puncak (Orn-04, 06, 29) | fade-up / fade-up-right, 2,7–2,8 dtk |
| 3000 ms | Blok teks, nama, sapaan | zoom-out (blok), zoom-in (nama dan sapaan), 2,4 dtk |
| 3500 ms | Tombol "Open Invitation" | fade-up, 3 dtk |

Frame muat: [0,5 dtk](render/motion/load-0500ms.png), [1,5 dtk](render/motion/load-1500ms.png), [3 dtk](render/motion/load-3000ms.png), [5 dtk](render/motion/load-5000ms.png) · [Rekaman](render/motion/pembuka-mobile.webm)

### Membuka undangan (pembuka → cover)

Mekanismenya sama dengan Bloomshire (platform Katsudoto yang sama). Data diambil per frame. [Data](data/transisi-pembuka.json)

| Pemicu | Timing | Hasil |
| --- | --- | --- |
| Klik "Open Invitation" | `transition: all 1.8s cubic-bezier(.23,.56,.38,.78)` | Panel pembuka **naik seperti tirai**: −155 px (0,1 dtk), −580 (0,55), −816 (1,0), −936 (1,43), berhenti di **−1013 px (−120%) pada 1,86 dtk**. Dihapus dari DOM pada ±3,1 dtk. |
| Reveal cover | Mulai ±0,8 dtk setelah klik | 4 dari 13 elemen sudah tampil pada 0,8 dtk, 8 pada 1,4 dtk, dan semua pada 1,86 dtk. |
| Lukisan latar | Terus berjalan | Zoom-out 15 dtk tetap berjalan di bawah panel yang terangkat. |

### Perpindahan antarsection

**Tidak ada transisi section**: tidak ada snap, wipe, atau pergantian warna. Undangan adalah satu gulir panjang (±14.000 px di mobile) di atas latar fixed, jadi kesan "berpindah ruangan" sepenuhnya datang dari reveal elemen di setiap section.

### Reveal per section (AOS)

- AOS global: `ease`, 400 ms, offset bawaan. Setiap elemen menimpa durasinya sendiri (1–3 dtk). Transisi yang dipakai: `opacity, transform 1s ease`.
- Hampir semua reveal **hanya diputar sekali**. Hanya 2 elemen yang memakai `data-aos-once="false"` dan diputar ulang.
- Pola per section:
  - **Teks**: `fade-up` 1–1,3 dtk, delay bertahap 100–200 ms.
  - **Ornamen bunga**: `zoom-in` 1–1,5 dtk, delay 500–1100 ms. Ornamen jadi muncul **sesudah** teks dan bingkai.
  - **Cover**: kombinasi arah per lapisan: `fade-down` (label), `zoom-in` (nama), `zoom-in-up` / `zoom-in-left` / `zoom-in-down` (bunga di dasar bingkai), 2–3 dtk, delay 500–1700 ms.
  - **Save the date**: empat kartu masuk dari empat arah diagonal (`fade-down-right`, `fade-down-left`, `fade-up-right`, `fade-up-left`).
  - **Galeri**: `zoom-in` 1–1,4 dtk untuk setiap ornamen pada setiap slide.
  - **Penutup**: `fade-up` 1,2–1,6 dtk untuk batang bunga, `fade-right` / `fade-left` untuk hamparan dasar, delay 500–1000 ms.
- Ringkasan per section ada di [sections.json](data/sections.json) (kolom `reveal`, `anims`, `imgs`).

### Gerak ambien (loop)

| Animasi | Nilai | Dipakai pada |
| --- | --- | --- |
| `goyang` | rotate −3° → 3°, 4–7 dtk, ease-in-out, *alternate*, delay 0–0,8 dtk | Hampir semua batang bunga di setiap section |
| `flap` / `flap-1` | scaleX 1 → 0,8 / skew −5°, 1 dtk, infinite | Sayap kupu-kupu |
| `fly-1` / `fly-2` | Kupu-kupu masuk dari bawah-kiri atau bawah dalam 10 langkah zig-zag, 8 dtk, linear, sekali | Kupu-kupu di pembuka, save the date, acara, filter, penutup |
| `scaleAnimate` | scale 1,5 → 1, 15 dtk, ease-in-out, sekali | Lukisan latar |

Keyframe lengkap ada di [keyframes.json](data/keyframes.json). Tidak ada partikel aktif (tsParticles dimuat, tetapi tanpa kontainer).

## Fitur

Pilihan bahasa EN/ID (tombol bendera di kanan atas), musik latar (cakram berputar di kiri bawah), label tamu (VIP), hitung mundur + tambah ke kalender, peta, galeri dengan thumbnail dan lightbox, video YouTube, dresscode dengan swatch, rundown, live streaming, RSVP, love story slider, filter Instagram, amplop digital (QR, salin rekening, formulir + unggah bukti), alamat kirim hadiah, rekomendasi kado (registry dengan harga dan jumlah), kutipan, ucapan tamu (dinding ucapan berpaginasi), terima kasih.

Musik demo adalah cover saksofon lagu populer berlisensi. Musik itu tidak boleh dipakai; template Rimba memakai musik milik sendiri.
