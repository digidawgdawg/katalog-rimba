# Roseraie - master floral Rimba

ID `roseraie-scroll`, versi 1.0.0, schema 1, kategori Floral. Master baru memakai taman mawar cat air, kertas ivory, aksen biru/sage dan fotografi pasangan ilustratif. Font tetap Playfair Display SC dan Mazzard lokal. Semua aset inti disimpan dalam proyek; tidak mengambil gambar, nama, rekening atau lagu dari Katsudoto.

Preview: http://127.0.0.1:8000/preview/roseraie-scroll?to=Nama+Tamu

Pelanggan: **Edit Undangan > Template Undangan > Roseraie > Terapkan Template**. Admin: **Desain Undangan > Roseraie**. Katalog/admin memakai data contoh Warisan; editor dan undangan terbit memakai data pelanggan serta snapshot paketnya.

## Perintah dari root Laravel

```powershell
node resources/invitations/themes/floral/roseraie-scroll/typecheck.mjs
node --test tests/roseraie-renderer.test.mjs
php artisan test --compact tests/Feature/RoseraieIntegrationTest.php
node resources/js/build/build-renderers.mjs roseraie-scroll
php artisan rimba:themes-sync --theme=roseraie-scroll --no-interaction
```

Build memakai dependensi privat proyek yang sudah tersedia; tidak ada dependensi baru. Saat hosting, Laravel melayani `public/assets/renderers/roseraie-scroll`; tidak memerlukan folder digitalrimba atau proses Node per pelanggan. Checkout baru tetap memerlukan provisioning toolchain sebelum build. Jangan menjalankan sync dengan restore untuk memulihkan desain yang pernah dihapus tanpa kebutuhan eksplisit.

## Fitur aktual

**Instruksi terbaru pengguna:** cover **Buka Undangan** kini berlaku pada seluruh 14 master katalog/admin dan undangan publik; aturan lama tanpa gerbang pembuka digantikan. Editor private tetap langsung terbuka. Setelah klik, isi tetap scroll/swipe. Screenshot `Screenshot 2026-11-05 160843.png` menjadi acuan komposisi kiri Roseraie: bingkai taman lebar, judul, nama pasangan, tanggal dan penerima. Tiga aset tambahan lokal: garden-panorama.webp, petal-blush.webp, leaf-sage.webp. Efek jatuh hanya pada Warisan/customStyle dengan animasi aktif (22 desktop, maksimal 12 mobile), dilengkapi jeda dan Reduced Motion. Elemen tidak menangkap pointer; tab tersembunyi menghentikan efek. Cover meminta musik dalam gestur klik tanpa menjamin autoplay pada setiap perangkat.

Koreksi arah visual terbaru: **floral penuh dekorasi**, dengan dua aset mawar transparan tambahan. Pembuka memiliki kanopi dan hamparan bunga; 12 section lain dibingkai varian arch/garden/border: rangkaian menggantung, sulur di tepi, suasana taman serta dasar bunga. Potret memakai bunga lebih besar. Area tengah disisakan untuk konten dan kontrol; artwork aria-hidden/pointer-events none. Sidebar kiri tetap nama saja. Delapan gambar dan media lain tersedia lokal pada bundle Laravel. Rincian aset dan keputusan komposisi tercatat pada dokumen master.

Penyempurnaan terbaru 5 November: desktop mulai 1024px menampilkan panel nama mempelai saja di kiri dan reader hingga 600px di kanan; mobile memakai lebar layar. Pembuka berisi foto pasangan dari galeri tersimpan dalam bingkai lengkung/ornamen mawar di atas ilustrasi taman asli, dan profil satu kolom dengan foto lebih besar. Sampul katalog menggunakan komponen/foto yang sama. Galeri swipe, acara dan RSVP vertikal. Tautan Acara/Galeri/RSVP tetap terlihat. Preview katalog memiliki **Putar animasi / Ulangi animasi**: gerak penuh dipilih eksplisit saat mode gerak tenang aktif, tanpa mengubah setelan perangkat atau preferensi undangan publik. Replay hanya mengganti subtree visual pembuka, bukan kontrol fokus/reader/form RSVP. Gerak foto 950ms, mawar 1000ms, nama 700ms, heading 650ms dan profil 850ms. Tidak ada tombol pembuka wajib. Aset dan data edit tidak diganti. Screenshot browser belum dapat diverifikasi karena koneksi CDP gagal.

Sesudah cover dibuka: scroll vertikal; entrance animation; galeri swipe/drag tanpa panah dan lightbox; bahasa ID/EN; countdown/kalender; Instagram; acara utama/resepsi dan peta terpisah; kisah; video dengan kontrol; musik dengan gesture; dresscode; rundown dan turut mengundang; amplop digital dan alamat kado; RSVP + ucapan; informasi tamu dan pesan WhatsApp Warisan; penutup terakhir.

Sukses RSVP publik menunggu konfirmasi Laravel. RSVP demo hanya simulasi; preview editor tidak mengirim respons. Daftar ucapan publik termoderasi, live streaming, filter Instagram, registry kado, blast/reminder otomatis dan mapping domain/TLS belum disediakan oleh master ini. Masa aktif, harga dan kuota tetap aturan platform.

Dokumen: [arah desain dan review](./docs/roseraie-scroll.md), [aset dan prompt](./docs/ASSET_MANIFEST.md), [integrasi](./docs/LARAVEL_INTEGRATION.md), [implementasi dan QA](./docs/IMPLEMENTATION_NOTES.md). Hasil validasi terakhir dicatat pula di README root.
