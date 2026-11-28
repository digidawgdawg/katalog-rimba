# Linen Vow: desain dan konfigurasi

## Gagasan

Nama mempelai menjadi pusat komposisi; seutas garis menghubungkan bab kisah dan bagian undangan, seperti benang pada stationery. Kertas ivory, pita kecil cocoa dan foto linen yang hangat mengambil arah material dari referensi pengguna. Nama, wajah, teks dan ilustrasi referensi tidak disalin. Warna utama `#F4F1E8`, teks `#302820`, aksen `#603D29`; judul Playfair Display SC dan isi Mazzard disajikan lokal.

Warm Narrative menjadi acuan kualitas bridge, media dan integrasi. Komposisi ini berbeda: tidak memakai taman, karangan bunga, gorden floral, partikel kelopak, ataupun aset Warm Narrative/Insang Kencana. Galeri berbentuk lembar foto yang memperlihatkan sisi foto berikutnya, bukan kolase dekorasi. RSVP menjadi satu bidang cocoa dengan label jelas dan kontras yang dihitung terhadap aksen pelanggan.

## Urutan isi

1. Cover: judul editable, nama, foto sampul, tanggal, nama tamu.
2. Salam: judul dan pesan editable, kutipan pasangan.
3. Mempelai: foto terpisah dari galeri, nama lengkap, orang tua, Instagram `@username`.
4. Kisah kami: bab, tahun, cerita, dan foto setiap bab.
5. Akad: tanggal/jam/tempat, kalender Google, maps dan countdown zona Asia/Jakarta.
6. Resepsi: waktu, venue dan maps terpisah; data editor tetap satu kelompok acara/lokasi.
7. Dresscode: tema, deskripsi, warna bernama dan larangan busana.
8. Galeri: native swipe, drag mouse, keyboard, ketuk untuk lightbox; seluruh daftar foto terotorisasi ditampilkan.
9. Video: poster terpisah, native controls, pesan gagal dan muat ulang.
10. RSVP dan ucapan: nama, kehadiran, jumlah tamu dan pesan; hasil sukses menunggu server pada undangan publik.
11. Hadiah: rekening, salin nomor, penerima/alamat/catatan pengiriman hadiah.
12. Susunan acara: agenda akad dan resepsi, editable per baris.
13. Turut mengundang: keluarga dan catatan.
14. Penutup: foto, ucapan editable, nama, sumber/hashtag, berbagi WhatsApp pada undangan publik, logo Rimba saja.

## Pengaturan

JSON contoh bukan sumber data pelanggan. Laravel mengisi `sectionPhotos.cover`, `sectionPhotos.video`, `sectionPhotos.closing`, foto mempelai, bab cerita, media galeri, events, giftShipping dan salinan teks. `withSectionPhotos` hanya mengganti foto section terkait. Gallery tidak dipotong menjadi sejumlah foto contoh. Satu akun tetap satu undangan dan paket tidak di-upgrade oleh template.

Hak `story`, `video`, `customStyle`, `shipping`, `customMusic` serta batas foto berasal dari snapshot pesanan. Preview katalog/admin memakai Warisan lengkap. Panel **Tampilan contoh** dan kedua kontrol play mengambang dihapus sesuai review screenshot 11 November 2026. Bahasa, warna dan font tetap mengikuti data/config dari Laravel dan editor pelanggan. Nama dan teks pribadi tidak diterjemahkan otomatis.

## Gerak dan aksesibilitas

Native scroll tanpa navigasi slide atau scrollbar visual yang menghalangi. Teks masuk satu kali dengan opacity dan translate 30 px selama **2,2 detik**; foto translate 42 px/scale 0,97 selama **2,8 detik**, jeda awal 120 ms. Easing `cubic-bezier(.2,.6,.3,1)` menjaga gerakan lebih terbaca dibanding ease-out yang menyelesaikan sebagian besar perpindahan terlalu awal. Durasi ini untuk narasi yang dibaca sekali, bukan feedback tombol. Formulir, reader dan galeri tidak digerakkan sebagai ancestor.

Pita berayun ±2° selama 4,8 detik sekali, tanpa loop dekorasi tak berujung setelah kontrol jeda dihapus. Entrance menunggu opening selesai, lalu dua frame untuk memberi kesempatan kondisi awal dirender. Elemen dipicu setelah masuk sekitar 72 px dari bawah reader; cover awal juga mendapatkan entrance. Tab tersembunyi, dialog galeri dan pemutaran video tidak menghabiskan entrance section yang belum terlihat. Reduced Motion dan pengaturan animasi mati menampilkan konten statis. Frame satu kali dibatalkan saat pause/cleanup; tidak ada loop animasi JavaScript saat diam. Video tetap mempunyai kontrol native di sectionnya dan berhenti ketika keluar viewport; audio tetap mengikuti gesture opening. Kontrol lain memiliki label, focus ring, target 44 px dan input 16 px. Pengaturan warna pelanggan dihitung untuk warna teks bidang RSVP.

Review kode mencakup transform/opacity, cleanup observer/listener/frame, tidak ada scroll hijacking, dan URL aman. Review gerak/komposisi langsung pada browser desktop/mobile masih harus dilakukan; screenshot pengguna menjadi acuan persetujuan desain sebelum perubahan kontrol/timing.
