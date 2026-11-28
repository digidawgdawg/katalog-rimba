# Desain dan konfigurasi Olive Vow

Pada undangan ini, ranting olive menjadi penghubung antara kertas ivory, foto taman, dan agenda pada bidang olive. Warna utama `#515A3C`, ivory `#F5F0E6`, emas lembut `#C8B78C`; judul Playfair Display SC dan isi Mazzard memakai berkas lokal platform. Warna/font website utama tidak diubah.

Acuan pengguna berupa tiga kolom stationery. Untuk undangan web, kolom tersebut disusun menjadi satu alur scroll. Tidak menyalin nama Alexandra/Matthew, brand Velure, foto, QR, atau rekaman musik dalam gambar. Warm Narrative menjadi referensi kualitas/kontrak teknis, bukan sumber visual. Olive Vow memiliki cover foto dengan kartu audio, agenda berikon pada bidang olive, sobekan kertas, informasi tamu dan foto penutup lengkung. Ini berbeda dari susunan scene dan slideshow master lain.

## Alur

1. Cover: monogram, judul, nama, tanggal, sapaan tamu, tombol buka, foto pertama galeri dan kartu audio.
2. Salam dan profil: nama lengkap, orang tua, foto mempelai terpisah, Instagram.
3. Akad dan resepsi: waktu/tempat, countdown, kalender, petunjuk lokasi.
4. Agenda dan keluarga, busana, hadiah: bidang olive yang menyambung; isinya mengikuti fitur dan data yang tersedia.
5. Lokasi, cerita, galeri seluruh foto terotorisasi, video.
6. RSVP/ucapan, informasi tamu, quote dan penutup foto lengkung.

Konteks foto pelanggan tidak diisi otomatis dengan foto demo. Tanpa foto, cover menampilkan ornamen olive; tanpa lagu, kartu audio tidak dirender. Transportasi/akomodasi kosong tidak menghasilkan klaim hotel atau antar jemput. Hashtag memakai isian pelanggan yang sudah ada.

## Sumber data

`template.manifest.json` memuat identitas/capabilities/section; `invitation.schema.json` memetakan konten ke isian editor; `invitation.config.json` hanya demo katalog. Data pribadi produksi dihasilkan `InvitationThemeConfig`, setelah filter `InvitationPresentation` dan validasi `UpdateInvitationRequest`.

Tiga isian tambahan Warisan: `guest_transport` (1.000 karakter), `guest_accommodation` (1.000), `rsvp_deadline` (YYYY-MM-DD, tidak melewati tanggal acara). Deadline merupakan teks pengingat, bukan penutupan formulir otomatis. Tanggal acara harus diisi bila deadline digunakan.

`sections.order/enabled` membatasi section yang benar-benar tersedia. Reader juga memeriksa manifest, entitlement dan konten kosong. Rundown teks mengenali awalan waktu seperti `16.30 Akad`, tanpa menambahkan acara yang tidak ditulis pelanggan. Galeri tidak memakai pemotongan lima foto; batas 15/25/unlimited mengikuti snapshot server.

## Navigasi, audio dan motion

Reader bersama ada di `_shared/components/ScrollExperience.tsx`. Prefix Olive `ov`, default Ivory `iv` dipertahankan melalui export kompatibilitas. Progress mengikuti jarak scroll. Menu dialog memakai daftar section terotorisasi, jangkar, bahasa dan kontrol demo warna/font. Keyboard/wheel/swipe vertikal tidak diambil alih sebagai navigasi slide.

`AudioProvider` memiliki satu elemen audio untuk kontrol header dan kartu cover. Durasi/progres berasal dari metadata asli; tersedia play/pause, mute, seek dan mulai ulang. Musik mulai setelah klik buka/play, berhenti saat video dimainkan atau tab disembunyikan. Tidak ada tombol playlist palsu. Durasi sebelum metadata ditulis `--:--`.

Reveal memakai IntersectionObserver threshold nol agar galeri panjang tetap masuk; isi tetap terlihat tanpa observer. Gambar cover bergerak sangat pelan dan isi section masuk bertahap. Reduced motion dan mode preview editor mematikan gerakan. Focus, dialog native, target kontrol minimal 44 px, input 16 px dan panel menu yang bisa digulir tersedia dalam source.

Reader desktop maksimal 480 px dengan bidang latar olive; mobile mengisi lebar layar. Thumbnail merupakan cover statis 390×844, tidak menjalankan JavaScript atau audio. Ukuran font/nama panjang tetap perlu diuji visual pada perangkat nyata.

## Penerapan taste-skill

Direction sheet disimpan di `.taste-skill/olive-vow/direction.json`. Foto taman menjadi atmosfer sesuai arah “The place carries it”. Susunan cover bertingkat, itinerary vertikal dan bingkai foto mengikuti **referensi eksplisit pengguna**, menggantikan saran hero dua foto/drag row dari hasil undian skill. Garis monogram, itinerary, bingkai quote/audio dan torn edges dipertahankan karena merupakan elemen stationery pada referensi; bukan divider/card fitur pemasaran. Lint: 0 FAIL, sembilan WARN yang dapat dijelaskan: tujuh outline untuk kontrol/frame, dua zero-padding untuk waktu/countdown. Pengecualian lint pada stroke hamburger dicatat tepat di CSS. Tidak mengklaim lolos inspeksi visual browser.
