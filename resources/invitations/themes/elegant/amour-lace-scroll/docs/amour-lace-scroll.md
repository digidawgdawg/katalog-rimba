# Amour Lace: arah visual dan perilaku

## Konsep dan perbedaan

Kisah pasangan dipresentasikan sebagai undangan kertas pusaka: renda pada tepi, nama besar, fotografi berbingkai tipis, ilustrasi manor dan garis hati yang menghubungkan informasi hari pernikahan. Referensi pengguna mengutamakan bidang ivory/espresso serta detail kecil yang terkontrol; komposisi tidak diisi bunga taman atau efek kelopak tema lain.

Warm Narrative diaudit sebagai acuan kualitas data/preview/media, bukan sumber artwork baru. Dibanding Warm Narrative, tema ini menggunakan kalender pekan, sketsa lokasi, pita swatch, rundown bergaris melengkung, RSVP espresso dan penutup dengan foto editorial. Tidak menggunakan source atau aset Insang Kencana. Komponen form/media dan kontrak presentation v1 mengikuti konvensi aplikasi; artwork serta komposisi cover dibuat baru.

Skill yang digunakan: design, design-system, ui-ux-pro-max, imagegen, frontend-ui-engineering, design-taste-frontend, Laravel best practices dan pengujian. Direction sheet taste tersimpan privat di `storage/app/private/amour-lace-direction/direction.json`; arahan place/hero full-bleed/marquee pada hasil draw disesuaikan karena bertentangan dengan referensi stationery dan instruksi scroll pengguna. Foto menjadi ilustrasi pasangan demo, bukan bukti venue/pernikahan nyata.

## Token dan tipografi

- Ivory paper `#F5F0E7`, surface `#FCF8F0`, penyangga `#E5DCCD`.
- Teks `#302720`, teks pendamping `#6E5B4C`, aksen espresso `#38251D`.
- Hati wine `#77352E`; `--al-line` diturunkan dari warna teks.
- Token fungsi utama tetap `--bg`, `--surface`, `--text`, `--accent`, sehingga palet editor existing bekerja. `--accent-ink` dihitung untuk kontras panel RSVP.
- Playfair Display SC lokal untuk judul/nama; Mazzard untuk isi. Tidak mengunduh font baru atau Google Fonts.

## Empat belas section

| Section | Isi dan interaksi |
|---|---|
| Cover | Nama pasangan, judul, foto sampul, tanggal, nama tamu; renda di tepi |
| Salam | Judul/pesan editable, kutipan, garis hati |
| Mempelai | Portrait terpisah dari galeri, nama lengkap, orang tua, Instagram @username |
| Kisah kami | Bab, tahun, cerita dan foto per bab |
| Akad | Pekan pernikahan berpenanda tanggal, jam, venue, sketsa dekoratif, maps/kalender/countdown |
| Resepsi | Waktu, lokasi dan maps tersendiri; editor acara/lokasi tetap dikelompokkan |
| Dresscode | Tema, deskripsi, pita berwarna dengan label, busana yang dihindari |
| Galeri | Native swipe, drag mouse, keyboard, ketuk untuk lightbox; seluruh media terotorisasi |
| Video | Poster tersendiri, kontrol native, pesan gagal dan muat ulang |
| RSVP & ucapan | Nama, kehadiran, jumlah tamu, pesan dan deadline opsional |
| Hadiah | Rekening, salin nomor, penerima/alamat/catatan kado |
| Rundown | Agenda akad/resepsi pada garis melengkung, waktu dan judul editable |
| Turut mengundang | Keluarga dan catatan |
| Penutup | Ucapan/foto editable, nama, hashtag/sumber, pesan WhatsApp, logo Rimba saja |

Kalender memakai tanggal Asia/Jakarta dan pekan Senin–Minggu, termasuk jika tanggal lokal masuk tahun berikutnya. Sketsa manor adalah ornamen, bukan denah/lokasi nyata. Link maps menggunakan data pemilik. Galeri tidak dipotong menjadi dua foto demo atau sejumlah foto tertentu di frontend.

## Animasi dan aksesibilitas

Teks masuk sekali selama **2,4 detik**, translate 32 px; foto selama **3 detik**, translate 45 px dan scale 0,975 dengan jeda 120 ms. Easing `cubic-bezier(.2,.6,.3,1)`. Tombol tetap responsif 180 ms. Formulir, reader dan galeri tidak digerakkan sebagai ancestor.

`useAmourMotion` memakai `useSectionEntrance` bersama dengan atribut `data-al-*`, terpisah dari `data-lv-*` Linen Vow. Gerak menunggu opening selesai dan dua frame awal. Elemen dipicu setelah sekitar 72 px masuk viewport, sehingga entrance tidak dihabiskan saat baru menyentuh tepi layar. Hidden tab, modal galeri dan pemutaran video menunda entrance yang belum terlihat. Cleanup membatalkan frame dan melepas listener/observer; tidak ada loop JavaScript saat diam.

Reduced Motion atau pengaturan animasi mati menghasilkan isi statis. Native scroll/zoom tetap tersedia, scrollbar visual disembunyikan, input 16 px, target kontrol 44 px, label/focus ring eksplisit. Tidak ada loop dekorasi yang membutuhkan tombol jeda tambahan. Media video berhenti di luar viewport; musik mengikuti gesture Buka Undangan melalui audio provider existing.
